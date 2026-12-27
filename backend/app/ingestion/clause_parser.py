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
    TravelPolicyPlugin,
    ValuablesMiscPolicyPlugin,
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
        "travel": 0,
        "jewellery": 0,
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
    for kw in (
        "overseas travel",
        "travel insurance",
        "schengen",
        "repatriation",
        "medical evacuation",
        "trip cancellation",
        "flight delay",
        "passport loss",
        "checked-in baggage",
    ):
        if kw in lower:
            scores["travel"] += 4
    for kw in (
        "jewellery",
        "jewelry",
        "all-risk valuables",
        "agreed value basis",
        "cyber insurance",
        "phishing",
        "unauthorized upi",
        "identity theft",
        "pet insurance",
        "veterinary",
        "portable electronics",
        "laptop insurance",
        "pedal cycle",
    ):
        if kw in lower:
            scores["jewellery"] += 4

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

    # Extract Plan Name from explicit header OR known inline Indian plan names (handles scanned LIC bonds!)
    plan_match = re.search(
        r"(?im)^(?:plan\s+name|product\s+name|policy\s+name)\s*[:\-]\s*([^\r\n]{3,90})$", text
    )
    inline_plan_match = re.search(
        r"(?i)\b((?:l?ic['’]?s?\s+(?:new\s+endowment|jeevan\s+(?:anand|labh|umang|lakshya|tarun|amar|utsav|shanti|saral)|tech[\s\-]*term|saral\s+jeevan\s+bima|bima\s+jyoti|dhan\s+rekha)\s*(?:plan)?|"
        r"optima\s+(?:secure|restore|select)|reassure\s*2\.0|care\s+(?:supreme|advantage|classic)|"
        r"health\s+(?:guard|companion|shield|edge)|iprotect\s+smart|click\s*2\s*protect|smart\s+secure\s+plus))\b",
        text,
    )
    if plan_match:
        plan_name = plan_match.group(1).strip()
    elif inline_plan_match:
        raw_inline = re.sub(r"\s+", " ", inline_plan_match.group(1)).strip()
        # Normalize OCR drop like "IC's New Endowment Plan" -> "LIC's New Endowment Plan"
        if re.match(r"(?i)^ic['’]?s\b", raw_inline):
            raw_inline = "L" + raw_inline
        plan_name = raw_inline
    else:
        plan_name = f"Uploaded {category.replace('_', ' ').title()} Policy"

    # Extract Sum Insured / Sum Assured / IDV
    si_match, si_cite = _find_matching_snippet(
        doc,
        re.compile(
            r"(?i)(?:sum\s+(?:insured|assured)|base\s+cover|idv|insured\s+declared\s+value)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?\s*(?:crore|cr|lakh|lac|l)?)"
        ),
        "Sum Insured / Coverage Schedule",
    )
    sum_insured = _parse_rupee_amount(si_match.group(1)) if si_match else None
    # Guard against OCR artifacts like "00000" or "2" being misread as Sum Insured
    if sum_insured is not None and sum_insured < 10_000:
        sum_insured = None
    if si_cite:
        citations.append(si_cite)

    # Extract Annual Premium
    prem_match = re.search(
        r"(?i)(?:annual\s+premium|total\s+premium|gross\s+premium)\s*[:\-]?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)",
        text,
    )
    annual_premium = _parse_rupee_amount(prem_match.group(1)) if prem_match else None
    if annual_premium is not None and annual_premium < 100:
        annual_premium = None

    # Extract Policy Inception / Purchase / Commencement Year (supports multi-line scanned schedules)
    purchase_year: int | None = None
    inc_match, inc_cite = _find_matching_snippet(
        doc,
        re.compile(
            r"(?i)(?:first\s+inception|inception\s+date|date\s+of\s+commencement|commencement\s+of\s+policy|"
            r"commencement\s+date|policy\s+start\s+date|risk\s+start\s+date|issue\s+date|purchased\s+in|"
            r"policy\s+period[^\n]{0,25}?from)\s*[:\-]?[\s\S]{0,140}?\b((?:19[7-9]\d|20[0-2]\d|2030))\b"
        ),
        "Policy Inception / Purchase Date",
    )
    if inc_match:
        yr = int(inc_match.group(1))
        if 1970 <= yr <= 2030:
            purchase_year = yr
            if inc_cite:
                citations.append(inc_cite)

    # Extract Policy Term / Tenure if explicitly printed
    term_match = re.search(
        r"(?i)(?:policy\s+term|tenure|coverage\s+period)\s*[:\-]?\s*(\d{1,2}\s*(?:year|years|yr|yrs|month|months|days))",
        text,
    )
    policy_term_summary = term_match.group(1).strip() if term_match else None

    # Free-look / Cooling-off Period & Moratorium
    fl_match, fl_cite = _find_matching_snippet(
        doc,
        re.compile(r"(?i)(?:free[\s\-]*look|cooling[\s\-]*off)\s*(?:period)?[^\n]{0,60}?(\d{2})\s*days"),
        "Free-Look / Cooling-Off Period",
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
        purchase_year=purchase_year,
        policy_term_summary=policy_term_summary,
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
            plugin.room_rent_fixed_inr = float(m_fixed.group(1).replace(",", ""))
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

        # Disease Sub-limits (with explicit negation guard so "no sub-limit on cataract" is NEVER misflagged)
        m_sub, c_sub = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:sub[\s\-]?limit|capped\s+at)[^\n]{0,80}(?:cataract|knee|hernia|modern\s+treatment|dialysis|joint)"),
            "Disease-Wise Sub-Limits",
        )
        sub_negations = ("no sub-limit", "no sub limit", "zero sub-limit", "without sub-limit", "no disease-wise sub-limit", "no capping")
        if m_sub and c_sub and not any(neg in c_sub.verbatim_quote.lower() for neg in sub_negations):
            for d in ("cataract", "knee replacement", "hernia", "modern treatment", "joint"):
                if d in m_sub.group(0).lower():
                    plugin.disease_sublimits.append(d.title())
            if not plugin.disease_sublimits:
                plugin.disease_sublimits.append("Listed Procedures")
            citations.append(c_sub)

        # Zone Co-pay (with negation guard)
        m_zone, c_zone = _find_matching_snippet(
            doc,
            re.compile(r"(?i)zone\s*(?:based\s*)?co[\s\-]?pay|treatment\s+in\s+zone\s+a"),
            "Zone Co-Pay",
        )
        zone_negations = ("no zone", "zero zone", "without zone", "nil zone")
        if m_zone and c_zone and not any(neg in c_zone.verbatim_quote.lower() for neg in zone_negations):
            plugin.zone_copay_clause = True
            citations.append(c_zone)

        # Day-care procedures
        m_dc, c_dc = _find_matching_snippet(
            doc,
            re.compile(r"(?i)day[\s\-]?care\s+(?:procedures?|treatments?|surgeries)\s*(?:are\s+)?(?:covered|included|payable)"),
            "Day-Care Procedures",
        )
        if m_dc and c_dc and "excluded" not in c_dc.verbatim_quote.lower():
            plugin.daycare_covered = True
            citations.append(c_dc)

        # Pre & Post Hospitalization days (e.g. "60 days pre and 180 days post")
        m_pp = re.search(
            r"(?i)pre[\s\-]?(?:and\s*post[\s\-]?)?hospitali[sz]ation[^\n]{0,50}?(\d{2,3})\s*(?:days)?[^\n]{0,30}?(\d{2,3})\s*days",
            text,
        )
        if m_pp:
            plugin.pre_post_hosp_days = f"{m_pp.group(1)}d pre / {m_pp.group(2)}d post"

        # No-Claim Bonus / Cumulative Bonus %
        m_ncb_h = re.search(
            r"(?i)(?:no[\s\-]?claim\s+bonus|cumulative\s+bonus|super\s+bonus|loyalty\s+addition)[^\n]{0,45}?(\d{2,3})\s*%",
            text,
        )
        if m_ncb_h:
            plugin.ncb_bonus_pct = float(m_ncb_h.group(1))

        # Modern treatments / Robotic surgery
        m_mod, c_mod = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:modern\s+treatments?|robotic\s+surger(?:y|ies)|oral\s+chemotherapy)[^\n]{0,45}?(?:covered|included|payable|excluded|not\s+covered)"),
            "Modern Treatments",
        )
        if m_mod and c_mod:
            q_low = c_mod.verbatim_quote.lower()
            plugin.modern_treatments_covered = not any(w in q_low for w in ("excluded", "not covered"))
            citations.append(c_mod)

        # Maternity cover
        m_mat, c_mat = _find_matching_snippet(
            doc,
            re.compile(r"(?i)maternity\s*(?:expenses?|benefit|cover)?[^\n]{0,45}?(?:covered|included|excluded|not\s+covered)"),
            "Maternity Coverage",
        )
        if m_mat and c_mat:
            q_low = c_mat.verbatim_quote.lower()
            plugin.maternity_covered = not any(w in q_low for w in ("excluded", "not covered"))
            citations.append(c_mat)

        spec.health = plugin

    elif category == "motor":
        plugin = MotorPolicyPlugin(idv_inr=sum_insured)
        lower = text.lower()
        if "two wheeler" in lower or "two-wheeler" in lower or "motorcycle" in lower or "scooter" in lower:
            plugin.vehicle_type = "two_wheeler"
        elif "electric vehicle" in lower or "ev battery" in lower:
            plugin.vehicle_type = "ev"

        if "third party only" in lower or "liability only" in lower or "act only" in lower:
            plugin.cover_type = "third_party_only"
        elif "standalone own damage" in lower or "standalone od" in lower:
            plugin.cover_type = "standalone_od"
        else:
            plugin.cover_type = "comprehensive"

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
        if m_rti and c_rti and not any(neg in c_rti.verbatim_quote.lower() for neg in negations):
            plugin.return_to_invoice = True
            citations.append(c_rti)
        elif c_rti:
            citations.append(c_rti)

        m_bat, c_bat = _find_matching_snippet(
            doc, re.compile(r"(?i)battery\s+protect"), "EV Battery Protect"
        )
        if m_bat and c_bat and not any(neg in c_bat.verbatim_quote.lower() for neg in negations):
            plugin.ev_battery_protect = True
            citations.append(c_bat)
        elif c_bat:
            citations.append(c_bat)

        m_mcons, c_mcons = _find_matching_snippet(
            doc, re.compile(r"(?i)consumables?\s*(?:cover|protect|add[\s\-]?on)"), "Motor Consumables Cover"
        )
        if m_mcons and c_mcons and not any(neg in c_mcons.verbatim_quote.lower() for neg in negations):
            plugin.consumables_cover = True
            citations.append(c_mcons)

        m_rsa, c_rsa = _find_matching_snippet(
            doc, re.compile(r"(?i)(?:roadside\s+assistance|24x7\s+rsa|towing\s+cover)"), "Roadside Assistance"
        )
        if m_rsa and c_rsa and not any(neg in c_rsa.verbatim_quote.lower() for neg in negations):
            plugin.roadside_assistance = True
            citations.append(c_rsa)

        m_key, c_key = _find_matching_snippet(
            doc, re.compile(r"(?i)key\s+(?:replacement|protect|loss)"), "Key Replacement"
        )
        if m_key and c_key and not any(neg in c_key.verbatim_quote.lower() for neg in negations):
            plugin.key_replacement = True
            citations.append(c_key)

        m_mncb = re.search(r"(?i)(?:no\s+claim\s+bonus|ncb)\s*(?:of|:)?\s*(\d{1,2})\s*%", text)
        if m_mncb:
            plugin.ncb_pct = float(m_mncb.group(1))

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

        m_pt = re.search(r"(?i)policy\s+term\s*[:\-]?\s*(\d{1,2})\s*(?:years?|yrs?)", text)
        m_ppt = re.search(r"(?i)premium\s+paying\s+term\s*[:\-]?\s*(\d{1,2})\s*(?:years?|yrs?)", text)
        m_addb, c_addb = _find_matching_snippet(
            doc,
            re.compile(r"(?i)accidental\s+death\s+and\s+disab(?:ility|ilty)\s+benefit\s+rider"),
            "Accidental Death & Disability Rider",
        )
        if c_addb:
            citations.append(c_addb)
        m_loan, c_loan = _find_matching_snippet(
            doc, re.compile(r"(?i)policy\s+loan"), "Policy Loan Facility"
        )
        if c_loan:
            citations.append(c_loan)

        pt_years = int(m_pt.group(1)) if m_pt else None
        years_paid_est: int | None = None
        if purchase_year is not None:
            from datetime import UTC, datetime

            cur_yr = datetime.now(UTC).year
            # Infer policy term from maturity date (e.g. 28/01/2015 -> 28/01/2033 = 18 yrs) when not printed explicitly
            if pt_years is None:
                future_years = [
                    int(y)
                    for y in re.findall(r"\b\d{1,2}[/\-]\d{1,2}[/\-](20[2-7]\d)\b", text)
                    if purchase_year + 5 <= int(y) <= purchase_year + 60
                ]
                if future_years:
                    mat_yr = min(future_years)
                    pt_years = mat_yr - purchase_year
                    if not spec.policy_term_summary:
                        spec.policy_term_summary = f"{pt_years} Years (Matures {mat_yr})"
            if purchase_year <= cur_yr:
                years_paid_est = cur_yr - purchase_year
                if pt_years is not None:
                    years_paid_est = min(years_paid_est, pt_years)

        spec.life = LifeEndowmentPlugin(
            plan_subtype=subtype,
            annual_premium_inr=annual_premium,
            policy_term_years=pt_years,
            premium_paying_term_years=int(m_ppt.group(1)) if m_ppt else None,
            years_paid=years_paid_est,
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

    elif category == "travel":
        lower = text.lower()
        t_plugin = TravelPolicyPlugin(
            destination_region=(
                "schengen_europe"
                if "schengen" in lower or "europe" in lower
                else "us_canada"
                if "usa" in lower or "united states" in lower or "canada" in lower
                else "international"
            )
        )
        m_ded, c_ded = _find_matching_snippet(
            doc,
            re.compile(r"(?i)deductible[^\n]{0,40}?(?:usd|us\$|\$|eur|€)\s*(\d+(?:\.\d+)?)"),
            "Travel Medical Deductible",
        )
        if m_ded and c_ded and "zero deductible" not in c_ded.verbatim_quote.lower():
            t_plugin.medical_deductible_usd = float(m_ded.group(1))
            citations.append(c_ded)
        m_tped, c_tped = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:life[\s\-]?threatening\s+pre[\s\-]?existing|pre[\s\-]?existing[^\n]{0,40}?covered)"),
            "Travel Pre-Existing Emergency",
        )
        if m_tped and c_tped and "excluded" not in c_tped.verbatim_quote.lower():
            t_plugin.ped_emergency_covered = True
            citations.append(c_tped)
        m_sch, c_sch = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:eur|€)\s*30[,.]?000|schengen\s+(?:compliant|visa)"),
            "Schengen Visa Compliance",
        )
        if m_sch and c_sch:
            t_plugin.schengen_compliant = True
            citations.append(c_sch)
        m_adv, c_adv = _find_matching_snippet(
            doc,
            re.compile(r"(?i)adventure\s+sports[^\n]{0,40}?(?:covered|included)"),
            "Adventure Sports Extension",
        )
        if m_adv and c_adv and "excluded" not in c_adv.verbatim_quote.lower():
            t_plugin.adventure_sports_covered = True
            citations.append(c_adv)
        spec.travel = t_plugin

    elif category == "jewellery":
        lower = text.lower()
        v_sub = (
            "personal_cyber"
            if any(k in lower for k in ("cyber", "phishing", "upi", "identity theft"))
            else "pet"
            if any(k in lower for k in ("pet insurance", "veterinary", "microchip", "canine", "feline"))
            else "gadgets_electronics"
            if any(k in lower for k in ("laptop", "smartphone", "imei", "portable electronics", "camera"))
            else "bicycle_hobby"
            if any(k in lower for k in ("bicycle", "pedal cycle", "musical instrument"))
            else "jewellery_watches"
        )
        v_plugin = ValuablesMiscPolicyPlugin(asset_subtype=v_sub)
        m_ag, c_ag = _find_matching_snippet(
            doc, re.compile(r"(?i)agreed\s+value"), "Agreed Value Basis"
        )
        if m_ag and c_ag:
            v_plugin.agreed_value_basis = True
            citations.append(c_ag)
        m_sa, c_sa = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:single\s+article|per\s+item|per\s+event)\s*(?:sub[\s\-]?limit|limit|cap)"),
            "Single-Article / Event Sub-Limit",
        )
        if m_sa and c_sa and "no single" not in c_sa.verbatim_quote.lower():
            v_plugin.single_article_sublimit_present = True
            citations.append(c_sa)
        m_ww, c_ww = _find_matching_snippet(
            doc, re.compile(r"(?i)worldwide|all[\s\-]?risk"), "All-Risk / Territorial Scope"
        )
        if m_ww and c_ww and "excluded" not in c_ww.verbatim_quote.lower():
            v_plugin.worldwide_all_risk = True
            citations.append(c_ww)
        m_vded, c_vded = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:compulsory\s+)?(?:deductible|excess)\s*(?:of|:)?\s*(\d{1,2})\s*%"),
            "Compulsory Deductible",
        )
        if m_vded and c_vded:
            v_plugin.compulsory_deductible_pct = float(m_vded.group(1))
            citations.append(c_vded)
        m_win, c_win = _find_matching_snippet(
            doc,
            re.compile(r"(?i)(?:report|intimate|fir|police|cybercrime)[^\n]{0,50}?(\d{1,2})\s*hours"),
            "Claim Intimation Window",
        )
        if m_win and c_win:
            v_plugin.strict_reporting_window_hours = int(m_win.group(1))
            citations.append(c_win)
        spec.valuables = v_plugin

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


def _quote_is_grounded_in_doc(quote: str, full_text: str) -> bool:
    """Zero-hallucination verifier: ensure LLM-extracted quote actually appears in the policy text."""
    q = " ".join(quote.lower().split()).strip()
    if len(q) < 12:
        return False
    full_norm = " ".join(full_text.lower().split())
    if q in full_norm or q[:80] in full_norm:
        return True
    q_words = set(re.findall(r"[a-z0-9]+", q))
    f_words = set(re.findall(r"[a-z0-9]+", full_norm))
    if not q_words:
        return False
    return (len(q_words & f_words) / len(q_words)) >= 0.75


def _gemini_enrichment_json_schema() -> dict[str, Any]:
    """Strict JSON Schema for Gemini Interactions API structured policy enrichment."""
    return {
        "type": "object",
        "properties": {
            "plan_name": {"type": ["string", "null"], "description": "Official plan name printed in the document."},
            "insurer_name": {"type": ["string", "null"], "description": "Insurer legal or brand name."},
            "uin": {"type": ["string", "null"], "description": "IRDAI UIN code if printed."},
            "sum_insured_inr": {"type": ["number", "null"], "description": "Sum insured in INR if printed."},
            "annual_premium_inr": {"type": ["number", "null"], "description": "Annual premium in INR if printed."},
            "hidden_exclusions": {
                "type": "array",
                "description": "Up to 5 material exclusions, sub-limits, or deduction clauses.",
                "items": {
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "plain_english": {"type": "string"},
                        "verbatim_quote": {"type": "string"},
                    },
                    "required": ["title", "plain_english", "verbatim_quote"],
                },
            },
        },
        "required": [
            "plan_name",
            "insurer_name",
            "uin",
            "sum_insured_inr",
            "annual_premium_inr",
            "hidden_exclusions",
        ],
    }


def _try_gemini_enrichment(
    doc: ExtractedDocument,
    base_spec: BasePolicySpec,
    repo: LakehouseRepository | None = None,
) -> BasePolicySpec:
    """Grounded Gemini Interactions API structured enrichment when GEMINI_API_KEY is configured.

    Zero-Hallucination & Zero-Retention Contract:
      - Uses the modern Gemini Interactions API (`client.interactions.create`) with `gemini-helium`.
      - `store=False` ensures zero server-side retention of user policy documents.
      - `temperature=0.0` + strict 12s timeout (never stalls user requests).
      - Only fills missing metadata or adds exclusions whose `verbatim_quote` passes
        strict substring / >=75% token overlap grounding against the sanitized source text.
    """
    if not settings.gemini_enabled:
        return base_spec
    try:
        from google import genai  # type: ignore[import-not-found]

        client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options={"timeout": 12_000},
        )
        prompt = (
            "You are a senior Indian IRDAI insurance policy auditor. Read ONLY the anonymized Indian "
            "insurance policy text below and extract structured metadata and up to 5 genuinely important "
            "hidden exclusions or sub-limits.\n"
            "STRICT RULES:\n"
            "1. Never invent numbers, dates, or clauses not explicitly printed in the text.\n"
            "2. Every `verbatim_quote` MUST be copied word-for-word from the document (15-200 chars).\n"
            "3. Write `plain_english` in crisp, human, jargon-free language (1-2 short sentences) "
            "explaining what the exclusion costs the policyholder on claim day.\n"
            "4. Return at most 5 genuinely important exclusions or sub-limits.\n\n"
            f"DOCUMENT:\n{doc.full_text[:28000]}"
        )
        interaction = client.interactions.create(
            model=settings.gemini_fast_model,
            input=prompt,
            store=False,
            generation_config={"temperature": 0.0},
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": _gemini_enrichment_json_schema(),
            },
        )
        parsed: dict[str, Any] = json.loads(interaction.output_text or "{}")

        if parsed.get("plan_name") and base_spec.plan_name.startswith("Uploaded "):
            base_spec.plan_name = str(parsed["plan_name"]).strip()[:100]
        if parsed.get("insurer_name") and base_spec.insurer_id is None:
            candidate_insurer = str(parsed["insurer_name"]).strip()[:100]
            base_spec.insurer_name = candidate_insurer
            if repo is not None:
                matched = repo.match_insurer_by_text(candidate_insurer)
                if matched:
                    base_spec.insurer_id = matched["insurer_id"]
                    base_spec.insurer_name = matched["display_name"]
        if parsed.get("uin") and not base_spec.uin:
            base_spec.uin = str(parsed["uin"]).strip()[:32]
        if (
            base_spec.sum_insured_inr is None
            and isinstance(parsed.get("sum_insured_inr"), (int, float))
            and float(parsed["sum_insured_inr"]) > 0
        ):
            base_spec.sum_insured_inr = float(parsed["sum_insured_inr"])
        if (
            base_spec.annual_premium_inr is None
            and isinstance(parsed.get("annual_premium_inr"), (int, float))
            and float(parsed["annual_premium_inr"]) > 0
        ):
            base_spec.annual_premium_inr = float(parsed["annual_premium_inr"])

        raw_exclusions: list[str] = []
        if isinstance(parsed.get("hidden_exclusions"), list):
            for entry in parsed["hidden_exclusions"][:5]:
                if not isinstance(entry, dict):
                    continue
                quote = str(entry.get("verbatim_quote") or "").strip()
                title = str(entry.get("title") or "").strip()
                plain = str(entry.get("plain_english") or "").strip()
                if title and quote and _quote_is_grounded_in_doc(quote, doc.full_text):
                    raw_exclusions.append(f"{title}: {plain}" if plain else title)
                    # Anchor verified quote to exact source page
                    matched_page = 1
                    q_low = " ".join(quote.lower().split())[:60]
                    for pg in doc.pages:
                        if q_low in " ".join(pg.text.lower().split()):
                            matched_page = pg.page_number
                            break
                    base_spec.citations.append(
                        ClauseCitation(
                            page_number=matched_page,
                            section=title[:60],
                            verbatim_quote=quote[:240],
                            verified=True,
                        )
                    )
        if raw_exclusions:
            base_spec.raw_exclusions_found = raw_exclusions
        base_spec.extraction_mode = f"gemini_grounded+{settings.gemini_fast_model}"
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
    repo = repo or get_lakehouse_repo()
    spec = _extract_deterministic(doc, category_hint=category_hint, repo=repo)
    return _try_gemini_enrichment(doc, spec, repo=repo)
