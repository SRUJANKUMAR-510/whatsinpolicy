"""Universal Policy Clause Parser (Gemini Structured Outputs + Deterministic Parser).

Parses ANY sanitized Indian insurance document (Health, Motor/EV, Term Life,
Endowment/ULIP, Corporate GHI, Home/Commercial) into a strict `BasePolicySpec`
with exact `ClauseCitation(page_number, section, verbatim_quote)` anchors.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any

from app.config import settings
from app.domain.models import (
    BasePolicySpec,
    ClauseCitation,
    CorporateGHIPlugin,
    HealthPolicyPlugin,
    HomeCommercialPlugin,
    LifeEndowmentPlugin,
    MotorPolicyPlugin,
)
from app.ingestion.pdf_extractor import ExtractedDocument
from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo

logger = logging.getLogger(__name__)


def detect_policy_category(text: str, category_hint: str = "auto") -> str:
    """Classify sanitized policy document into one of our canonical Indian insurance categories."""
    if category_hint != "auto":
        return category_hint

    lower = text.lower()
    scores: dict[str, int] = {
        "corporate_ghi": 0,
        "health": 0,
        "motor": 0,
        "endowment_ulip": 0,
        "term_life": 0,
        "home": 0,
    }

    for kw in ("group health", "employer", "employee benefit", "corporate floater", "hr benefit", "ghi"):
        if kw in lower:
            scores["corporate_ghi"] += 3
    for kw in (
        "hospitalization",
        "room rent",
        "pre-existing disease",
        "cashless",
        "mediclaim",
        "tpa",
        "domiciliary",
        "moratorium",
        "consumables",
    ):
        if kw in lower:
            scores["health"] += 2
    for kw in (
        "insured declared value",
        "idv",
        "own damage",
        "third party",
        "zero depreciation",
        "hydrostatic lock",
        "no claim bonus",
        "motor",
        "private car",
        "two wheeler",
        "ev battery",
    ):
        if kw in lower:
            scores["motor"] += 3
    for kw in (
        "endowment",
        "money back",
        "surrender value",
        "paid-up",
        "bonus",
        "ulip",
        "fund value",
        "jeevan",
        "maturity benefit",
    ):
        if kw in lower:
            scores["endowment_ulip"] += 3
    for kw in (
        "pure term",
        "term plan",
        "term assurance",
        "death benefit",
        "sum assured on death",
        "section 45",
        "life assured",
    ):
        if kw in lower:
            scores["term_life"] += 2
    for kw in (
        "bharat griha raksha",
        "home shield",
        "building structure",
        "home contents",
        "average clause",
        "under-insurance",
        "fire and special perils",
    ):
        if kw in lower:
            scores["home"] += 3

    best_cat = max(scores, key=lambda k: scores[k])
    if scores[best_cat] == 0:
        return "health"
    return best_cat


def _find_matching_snippet(
    doc: ExtractedDocument, pattern: re.Pattern[str], section_label: str
) -> tuple[re.Match[str] | None, ClauseCitation | None]:
    for page in doc.pages:
        match = pattern.search(page.text)
        if match:
            start = max(0, match.start() - 60)
            end = min(len(page.text), match.end() + 140)
            snippet = " ".join(page.text[start:end].split())
            return match, ClauseCitation(
                page_number=page.page_number,
                section=section_label,
                verbatim_quote=snippet,
                verified=True,
            )
    return None, None


def _parse_rupee_amount(raw: str) -> float | None:
    cleaned = raw.replace(",", "").strip().lower()
    m = re.search(r"(\d+(?:\.\d+)?)\s*(crore|cr|lakh|lac|l)?", cleaned)
    if not m:
        return None
    val = float(m.group(1))
    unit = m.group(2)
    if unit in ("crore", "cr"):
        return val * 10_000_000.0
    if unit in ("lakh", "lac", "l"):
        return val * 100_000.0
    return val


def _extract_deterministic(
    doc: ExtractedDocument,
    *,
    category_hint: str = "auto",
    repo: LakehouseRepository | None = None,
) -> BasePolicySpec:
    repo = repo or get_lakehouse_repo()
    text = doc.full_text
    category = detect_policy_category(text, category_hint=category_hint)
    citations: list[ClauseCitation] = []

    insurer_match = repo.match_insurer_by_text(text)
    insurer_name = insurer_match["display_name"] if insurer_match else "Detected / Custom Insurer"
    insurer_id = insurer_match["insurer_id"] if insurer_match else None

    # Extract UIN if present
    uin_match = re.search(
        r"\b(?:UIN\s*[:\-]?\s*)?([A-Z]{3,6}[A-Z0-9]{6,18}V\d{2,6}|\d{3}[A-Z]\d{3}V\d{2})\b",
        text,
    )
    uin = uin_match.group(1) if uin_match else None

    # Extract Plan Name from header lines
    plan_match = re.search(
        r"(?im)^(?:plan\s+name|product\s+name|policy\s+name)\s*[:\-]\s*([^\r\n]{3,90})$", text
    )
    plan_name = plan_match.group(1).strip() if plan_match else f"Uploaded {category.replace('_', ' ').title()} Policy"

    # Extract Sum Insured / Sum Assured / IDV
    si_match, si_cite = _find_matching_snippet(
        doc,
        re.compile(
            r"(?i)(?:sum\s+(?:insured|assured)|base\s+cover|idv|insured\s+declared\s+value)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?\s*(?:crore|cr|lakh|lac|l)?)"
        ),
        "Sum Insured / Coverage Schedule",
    )
    sum_insured = _parse_rupee_amount(si_match.group(1)) if si_match else None
    if si_cite:
        citations.append(si_cite)

    # Extract Annual Premium
    prem_match = re.search(
        r"(?i)(?:annual\s+premium|total\s+premium|gross\s+premium)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)",
        text,
    )
    annual_premium = _parse_rupee_amount(prem_match.group(1)) if prem_match else None

    # Free-look & Moratorium
    fl_match, fl_cite = _find_matching_snippet(
        doc, re.compile(r"(?i)free[\s\-]*look\s*(?:period)?[^\n]{0,40}?(\d{2})\s*days"), "Free-Look Period"
    )
    free_look_days = int(fl_match.group(1)) if fl_match else 30
    if fl_cite:
        citations.append(fl_cite)

    mor_match, mor_cite = _find_matching_snippet(
        doc, re.compile(r"(?i)moratorium[^\n]{0,50}?(60|96|5\s*years|8\s*years)"), "Moratorium Clause"
    )
    moratorium_months: int | None = None
    if mor_match:
        val = mor_match.group(1).lower()
        moratorium_months = 60 if ("60" in val or "5" in val) else 96
        if mor_cite:
            citations.append(mor_cite)

    spec = BasePolicySpec(
        category=category,
        insurer_name=insurer_name,
        insurer_id=insurer_id,
        plan_name=plan_name,
        uin=uin,
        sum_insured_inr=sum_insured,
        annual_premium_inr=annual_premium,
        free_look_days=free_look_days,
        moratorium_months=moratorium_months,
        extraction_mode="deterministic_clause_parser",
    )

    # ------------------------------------------------------------------
    # Category-specific plugin extraction
    # ------------------------------------------------------------------
    if category == "health":
        plugin = HealthPolicyPlugin()
        # Room Rent
        m_pct, c_pct = _find_matching_snippet(
            doc,
            re.compile(r"(?i)room\s*rent[^\n]{0,60}?(\d+(?:\.\d+)?)\s*%\s*(?:of\s*)?(?:sum\s*insured|si)"),
            "Room Rent Limit",
        )
        m_nolim, c_nolim = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:no\s+(?:room\s*rent\s*)?(?:cap|limit|capping)|any\s+room(?:\s+except\s+suite)?|at\s+actuals\s*room)"),
            "Room Rent Limit",
        )
        m_single, c_single = _find_matching_snippet(
            doc,
            re.compile(r"(?i)single\s+private\s*(?:a\.?c\.?)?\s*room"),
            "Room Rent Limit",
        )
        m_fixed, c_fixed = _find_matching_snippet(
            doc,
            re.compile(r"(?i)room\s*rent[^\n]{0,50}?(?:rs\.?|inr|₹)\s*([\d,]+)\s*(?:per\s*day|/day)"),
            "Room Rent Limit",
        )
        if m_pct:
            plugin.room_rent_type = "pct_of_si"
            plugin.room_rent_pct_of_si = float(m_pct.group(1))
            if c_pct:
                citations.append(c_pct)
        elif m_fixed:
            plugin.room_rent_type = "fixed_inr"
            plugin.room_rent_fixed_limit_inr = float(m_fixed.group(1).replace(",", ""))
            if c_fixed:
                citations.append(c_fixed)
        elif m_nolim:
            plugin.room_rent_type = "no_limit"
            if c_nolim:
                citations.append(c_nolim)
        elif m_single:
            plugin.room_rent_type = "single_private"
            if c_single:
                citations.append(c_single)

        # Co-pay
        m_copay, c_copay = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:co[\s\-]?pay(?:ment)?)\s*(?:of|:|is)?\s*(\d{1,2})\s*%"),
            "Co-Payment Clause",
        )
        m_zero_copay, c_zcopay = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:zero|nil|no)\s+(?:mandatory\s+)?co[\s\-]?pay"),
            "Co-Payment Clause",
        )
        if m_zero_copay:
            plugin.copay_pct = 0.0
            if c_zcopay:
                citations.append(c_zcopay)
        elif m_copay:
            plugin.copay_pct = float(m_copay.group(1))
            if c_copay:
                citations.append(c_copay)

        # PED waiting period
        m_ped, c_ped = _find_matching_snippet(
            doc,
            re.compile(r"(?i)pre[\s\-]?existing\s*(?:disease|condition|illness)?[^\n]{0,60}?(\d{1,2})\s*(months|years)"),
            "Pre-Existing Disease Waiting Period",
        )
        if m_ped:
            qty = int(m_ped.group(1))
            unit = m_ped.group(2).lower()
            plugin.ped_waiting_months = qty * 12 if "year" in unit else qty
            if c_ped:
                citations.append(c_ped)

        # Consumables
        m_cons_yes, c_cyes = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:consumables?\s*(?:covered|included|payable)|claim\s+(?:shield|protector)|protect\s+benefit|safeguard\+?)"),
            "Consumables Coverage",
        )
        m_cons_no, c_cno = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:consumables?\s*(?:are\s+)?(?:excluded|not\s+covered|non[\s\-]?payable)|non[\s\-]?medical\s+items?\s+excluded)"),
            "Non-Payable Consumables Exclusion",
        )
        if m_cons_no:
            plugin.consumables_covered = False
            if c_cno:
                citations.append(c_cno)
        elif m_cons_yes:
            plugin.consumables_covered = True
            if c_cyes:
                citations.append(c_cyes)

        # Restoration
        m_rest, c_rest = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:restoration|re[\s\-]?fill|reassure|super\s+reload|automatic\s+restore)"),
            "Restoration Benefit",
        )
        if m_rest:
            plugin.restoration_available = True
            if c_rest:
                citations.append(c_rest)

        # Disease Sub-limits
        m_sub, c_sub = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:sub[\s\-]?limit|capped\s+at)[^\n]{0,80}(?:cataract|knee|hernia|modern\s+treatment|dialysis|joint)"),
            "Disease-Wise Sub-Limits",
        )
        if m_sub:
            for d in ("cataract", "knee replacement", "hernia", "modern treatment", "joint"):
                if d in m_sub.group(0).lower():
                    plugin.disease_sublimits.append(d.title())
            if not plugin.disease_sublimits:
                plugin.disease_sublimits.append("Listed Procedures")
            if c_sub:
                citations.append(c_sub)

        # Zone Co-pay
        m_zone, c_zone = _find_matching_snippet(
            doc,
            re.compile(r"(?i)zone\s*(?:based\s*)?co[\s\-]?pay|treatment\s+in\s+zone\s+a"),
            "Zone Co-Pay",
        )
        if m_zone:
            plugin.zone_copay_clause = True
            if c_zone:
                citations.append(c_zone)

        spec.health = plugin

    elif category == "motor":
        plugin = MotorPolicyPlugin(idv_inr=sum_insured)
        lower = text.lower()
        if "two wheeler" in lower or "two-wheeler" in lower or "motorcycle" in lower or "scooter" in lower:
            plugin.vehicle_type = "two_wheeler"
        elif "electric vehicle" in lower or "ev battery" in lower:
            plugin.vehicle_type = "ev"

        m_zd, c_zd = _find_matching_snippet(
            doc, re.compile(r"(?i)(?:zero\s+dep|nil\s+dep|bumper[\s\-]+to[\s\-]+bumper)"), "Zero Depreciation Cover"
        )
        negations = ("not opted", "not covered", "excluded", "not included", "without zero", "no zero", "declined")
        if m_zd and c_zd and not any(neg in c_zd.verbatim_quote.lower() for neg in negations):
            plugin.zero_depreciation = True
            citations.append(c_zd)
        elif c_zd:
            citations.append(c_zd)

        m_eng, c_eng = _find_matching_snippet(
            doc, re.compile(r"(?i)(?:engine\s*(?:and\s*gearbox\s*)?protect|hydrostatic\s+lock)"), "Engine & Hydrostatic Lock Protect"
        )
        if m_eng and c_eng and not any(neg in c_eng.verbatim_quote.lower() for neg in negations):
            plugin.engine_hydrostatic_protect = True
            citations.append(c_eng)
        elif c_eng:
            citations.append(c_eng)

        m_rti, c_rti = _find_matching_snippet(
            doc, re.compile(r"(?i)return\s+to\s+invoice"), "Return to Invoice"
        )
        if m_rti:
            plugin.return_to_invoice = True
            if c_rti:
                citations.append(c_rti)

        m_bat, c_bat = _find_matching_snippet(
            doc, re.compile(r"(?i)battery\s+protect"), "EV Battery Protect"
        )
        if m_bat:
            plugin.ev_battery_protect = True
            if c_bat:
                citations.append(c_bat)

        spec.motor = plugin

    elif category in ("term_life", "endowment_ulip"):
        subtype = "endowment" if category == "endowment_ulip" else "pure_term"
        if "ulip" in text.lower() or "unit linked" in text.lower():
            subtype = "ulip"
        elif "money back" in text.lower():
            subtype = "money_back"

        m_s45, c_s45 = _find_matching_snippet(
            doc, re.compile(r"(?i)section\s*45"), "Section 45 Incontestability"
        )
        if c_s45:
            citations.append(c_s45)
        m_sur, c_sur = _find_matching_snippet(
            doc, re.compile(r"(?i)(?:surrender\s+value|reduced\s+paid[\s\-]?up|maturity\s+benefit)"), "Surrender & Maturity Clauses"
        )
        if c_sur:
            citations.append(c_sur)

        spec.life = LifeEndowmentPlugin(
            plan_subtype=subtype,
            annual_premium_inr=annual_premium,
            section_45_protected=bool(m_s45),
        )

    elif category == "corporate_ghi":
        m_copay, c_copay = _find_matching_snippet(
            doc, re.compile(r"(?i)parent(?:al|s)?[^\n]{0,40}?(\d{1,2})\s*%\s*co[\s\-]?pay"), "Parental Co-Pay"
        )
        if c_copay:
            citations.append(c_copay)
        m_grp, c_grp = _find_matching_snippet(
            doc, re.compile(r"(?i)group\s+health|employer|corporate\s+(?:floater|mediclaim)"), "Group Health Coverage"
        )
        if c_grp:
            citations.append(c_grp)
        spec.corporate_ghi = CorporateGHIPlugin(
            employer_sum_insured_inr=sum_insured,
            covers_parents="parent" in text.lower(),
            parental_copay_pct=float(m_copay.group(1)) if m_copay else 0.0,
            room_rent_capped=bool(re.search(r"(?i)room\s*rent\s*(?:cap|limit|1%|2%)", text)),
            day1_ped_covered=True,
        )

    elif category == "home":
        m_waiver, c_waiver = _find_matching_snippet(
            doc, re.compile(r"(?i)waiver\s+of\s+under[\s\-]?insurance|bharat\s+griha\s+raksha"), "Waiver of Under-Insurance"
        )
        if c_waiver:
            citations.append(c_waiver)
        m_avg, c_avg = _find_matching_snippet(
            doc, re.compile(r"(?i)average\s+clause|under[\s\-]?insurance\s+deduction"), "Average Clause"
        )
        if c_avg:
            citations.append(c_avg)
        spec.home = HomeCommercialPlugin(
            sum_insured_inr=sum_insured,
            waiver_of_underinsurance=bool(m_waiver) and not bool(m_avg),
        )

    # Guarantee at least one page-anchored citation exists
    if not citations and doc.pages:
        first_page = doc.pages[0]
        citations.append(
            ClauseCitation(
                page_number=first_page.page_number,
                section="Policy Summary Excerpt",
                verbatim_quote=" ".join(first_page.text[:200].split()),
                verified=True,
            )
        )

    spec.citations = citations
    return spec


def _try_gemini_enrichment(doc: ExtractedDocument, base_spec: BasePolicySpec) -> BasePolicySpec:
    """Optional Gemini Structured Outputs enrichment when GEMINI_API_KEY is configured."""
    if not settings.gemini_enabled:
        return base_spec
    try:
        from google import genai  # type: ignore[import-not-found]
        from google.genai import types  # type: ignore[import-not-found]

        client = genai.Client(api_key=settings.gemini_api_key)
        prompt = (
            "You are an Indian IRDAI policy clause extractor. Extract ONLY factual clauses present "
            "in the anonymized policy text below as strict JSON with keys: "
            "plan_name, insurer_name, sum_insured_inr, raw_exclusions_found (list of strings). "
            "Never invent numbers.\n\n"
            f"DOCUMENT:\n{doc.full_text[:24000]}"
        )
        resp = client.models.generate_content(
            model=settings.gemini_fast_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.0,
            ),
        )
        parsed: dict[str, Any] = json.loads(resp.text or "{}")
        if parsed.get("plan_name"):
            base_spec.plan_name = str(parsed["plan_name"])
        if parsed.get("insurer_name") and base_spec.insurer_id is None:
            base_spec.insurer_name = str(parsed["insurer_name"])
        if isinstance(parsed.get("raw_exclusions_found"), list):
            base_spec.raw_exclusions_found = [str(x) for x in parsed["raw_exclusions_found"][:12]]
        base_spec.extraction_mode = f"gemini_structured+{settings.gemini_fast_model}"
    except Exception as exc:  # pragma: no cover - graceful offline fallback
        logger.info("Skipping Gemini enrichment (using deterministic parser): %s", exc)
    return base_spec


def parse_policy_document(
    doc: ExtractedDocument,
    *,
    category_hint: str = "auto",
    repo: LakehouseRepository | None = None,
) -> BasePolicySpec:
    """Parse sanitized ExtractedDocument into universal BasePolicySpec + Category Plugin."""
    spec = _extract_deterministic(doc, category_hint=category_hint, repo=repo)
    return _try_gemini_enrichment(doc, spec)
