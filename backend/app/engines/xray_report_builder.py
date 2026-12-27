"""Deterministic A-to-Z Policy X-Ray Report Builder (Zero-LLM Arithmetic & Zero Hallucination).

Converts a parsed `BasePolicySpec` + deterministic audit findings + verified IRDAI catalog into:
  1. Complete A-to-Z Feature & Coverage Matrix (every missing field explicitly marked 'Not stated')
  2. Real-World Emergency Walkthrough ('How this policy helps you in a difficult time')
  3. Peer Ranking & Rating Comparison against verified Indian category peers
  4. Then vs. Now Verdict ('Was it a good buy when bought?' vs. 'Is it a best buy today?')
  5. Plain-English Financial Terms Glossary (only the terms relevant to this uploaded policy)
"""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from app.domain.models import AuditFinding, BasePolicySpec
from app.integrations.lakehouse_repo import LakehouseRepository

_CATEGORY_LABELS: dict[str, str] = {
    "health": "Health Insurance",
    "motor": "Motor & EV Insurance",
    "term_life": "Pure Term Life Insurance",
    "endowment_ulip": "Endowment / Traditional / ULIP",
    "corporate_ghi": "Office Group Health (GHI)",
    "home": "Home Insurance (BGR)",
    "travel": "Travel Insurance",
    "jewellery": "Valuables, Gadgets & Cyber Insurance",
}

_CATALOG_CATEGORY_MAP: dict[str, str] = {
    "health": "health",
    "corporate_ghi": "health",
    "motor": "motor",
    "term_life": "term_life",
    "endowment_ulip": "term_life",
    "home": "home",
    "travel": "travel",
    "jewellery": "jewellery",
}


def _fmt_inr(val: float | None) -> str:
    if val is None or val <= 0:
        return "Not stated in uploaded text"
    if val >= 10_000_000:
        return f"₹{val / 10_000_000:.2f} Cr"
    if val >= 100_000:
        return f"₹{val / 100_000:.2f} Lakhs"
    return f"₹{val:,.0f}"


def _page_for(spec: BasePolicySpec, keyword: str) -> int | None:
    kw = keyword.lower()
    for c in spec.citations:
        if kw in c.section.lower() or kw in c.verbatim_quote.lower():
            return c.page_number
    return None


def build_complete_feature_matrix(
    spec: BasePolicySpec,
    *,
    effective_purchase_year: int | None = None,
) -> list[dict[str, Any]]:
    """Build an honest A-to-Z table of what this policy offers — never inventing unstated clauses."""
    rows: list[dict[str, Any]] = [
        {
            "feature": "Sum Insured / Cover Limit",
            "status": "covered" if spec.sum_insured_inr else "not_stated",
            "value": _fmt_inr(spec.sum_insured_inr),
            "plain_meaning": (
                "Maximum total amount the insurer can pay in a policy year (or on a claim)."
                if spec.sum_insured_inr
                else "Upload Page 1 (Policy Schedule) so we can verify your exact cover limit."
            ),
            "page_ref": _page_for(spec, "sum insured"),
        },
        {
            "feature": "Annual Premium",
            "status": "covered" if spec.annual_premium_inr else "not_stated",
            "value": f"₹{spec.annual_premium_inr:,.0f} / year"
            if spec.annual_premium_inr
            else "Not stated in uploaded text",
            "plain_meaning": (
                "What you pay each year to keep this policy active."
                if spec.annual_premium_inr
                else "Include your renewal notice or schedule page to run an exact price fairness check."
            ),
            "page_ref": _page_for(spec, "premium"),
        },
    ]

    if effective_purchase_year or spec.policy_term_summary:
        term_str = f" · Term: {spec.policy_term_summary}" if spec.policy_term_summary else ""
        rows.append(
            {
                "feature": "Policy Start Year & Term",
                "status": "covered",
                "value": f"{effective_purchase_year or 'Year not stated'}{term_str}",
                "plain_meaning": "Helps track waiting periods, IRDAI moratorium completion, and how your plan ages vs. newer plans.",
                "page_ref": _page_for(spec, "inception"),
            }
        )

    cat = spec.category
    if cat == "health" and spec.health is not None:
        h = spec.health
        if h.room_rent_type == "no_limit":
            rr_status, rr_val = "covered", "No Room Rent Limit"
            rr_msg = "Pick any standard hospital room without proportionate cuts on doctor or surgery bills."
        elif h.room_rent_type == "single_private":
            rr_status, rr_val = "covered", "Single Private AC Room"
            rr_msg = "Covers a Single Private AC room cleanly; avoid Deluxe/Suite upgrades to prevent bill cuts."
        elif h.room_rent_type == "pct_of_si" and h.room_rent_pct_of_si:
            daily = (
                f" (~₹{spec.sum_insured_inr * h.room_rent_pct_of_si / 100:,.0f}/day)"
                if spec.sum_insured_inr
                else ""
            )
            rr_status = "limited"
            rr_val = f"Capped at {h.room_rent_pct_of_si:g}% of cover{daily}"
            rr_msg = "Major watchout: choosing a costlier room cuts your ENTIRE hospital bill in the same ratio."
        elif h.room_rent_type == "fixed_inr" and h.room_rent_fixed_inr:
            rr_status = "limited"
            rr_val = f"Capped at ₹{h.room_rent_fixed_inr:,.0f}/day"
            rr_msg = "Choosing a room costlier than this daily limit triggers proportionate cuts across the full bill."
        else:
            rr_status, rr_val = "not_stated", "Not stated in uploaded text"
            rr_msg = "Check your Customer Information Sheet (CIS) under 'Room Rent' before assuming no cap."
        rows.append(
            {
                "feature": "Hospital Room Rent",
                "status": rr_status,
                "value": rr_val,
                "plain_meaning": rr_msg,
                "page_ref": _page_for(spec, "room"),
            }
        )

        rows.append(
            {
                "feature": "Mandatory Co-Payment",
                "status": "limited" if h.copay_pct > 0 else "covered",
                "value": f"{h.copay_pct:.0f}% paid by you" if h.copay_pct > 0 else "0% (No mandatory co-pay detected)",
                "plain_meaning": (
                    f"You pay {h.copay_pct:.0f}% of every approved hospital bill from your own pocket."
                    if h.copay_pct > 0
                    else "Insurer pays 100% of admissible hospital expenses without a percentage split."
                ),
                "page_ref": _page_for(spec, "co-pay"),
            }
        )

        rows.append(
            {
                "feature": "Consumables (Gloves, Kits, Syringes)",
                "status": (
                    "covered"
                    if h.consumables_covered is True
                    else "excluded"
                    if h.consumables_covered is False
                    else "not_stated"
                ),
                "value": (
                    "Covered (Payable)"
                    if h.consumables_covered is True
                    else "Excluded (Non-Payable)"
                    if h.consumables_covered is False
                    else "Not stated in uploaded text"
                ),
                "plain_meaning": (
                    "Saves 8%–12% of a typical surgery bill that insurers otherwise deduct at discharge."
                    if h.consumables_covered is True
                    else "Non-medical hospital items (~8%–12% of bills) come out of your pocket unless you add a consumables rider."
                ),
                "page_ref": _page_for(spec, "consumable"),
            }
        )

        rows.append(
            {
                "feature": "Pre-Existing Disease (PED) Wait",
                "status": (
                    "limited"
                    if h.ped_waiting_months and h.ped_waiting_months > 24
                    else "covered"
                    if h.ped_waiting_months is not None
                    else "not_stated"
                ),
                "value": (
                    f"{h.ped_waiting_months} months"
                    if h.ped_waiting_months is not None
                    else "Not stated (IRDAI max cap: 36 months)"
                ),
                "plain_meaning": (
                    "Waiting period before pre-existing conditions disclosed at signup become eligible for claims."
                    if (h.ped_waiting_months or 0) <= 36
                    else "Exceeds IRDAI's 2024 statutory ceiling of 36 months — request an updated CIS at renewal."
                ),
                "page_ref": _page_for(spec, "pre-existing"),
            }
        )

        rows.append(
            {
                "feature": "Disease-Wise Sub-Limits",
                "status": "limited" if h.disease_sublimits else "covered",
                "value": (
                    f"Capped: {', '.join(h.disease_sublimits[:4])}"
                    if h.disease_sublimits
                    else "None detected in uploaded text"
                ),
                "plain_meaning": (
                    "These specific surgeries are capped well below your total Sum Insured."
                    if h.disease_sublimits
                    else "No special per-disease rupee caps found in the clauses you shared."
                ),
                "page_ref": _page_for(spec, "sub-limit"),
            }
        )

        rows.append(
            {
                "feature": "Sum Insured Restoration / Refill",
                "status": "covered" if h.restoration_available else "not_stated",
                "value": "Included" if h.restoration_available else "Not stated in uploaded text",
                "plain_meaning": (
                    "Automatically refills your cover if exhausted during the same policy year."
                    if h.restoration_available
                    else "Verify in the CIS whether your cover refills after a large hospitalization."
                ),
                "page_ref": _page_for(spec, "restor"),
            }
        )

        rows.append(
            {
                "feature": "Pre & Post Hospitalization",
                "status": "covered" if h.pre_post_hosp_days else "not_stated",
                "value": h.pre_post_hosp_days or "Not stated in uploaded text",
                "plain_meaning": "Covers diagnostic scans, tests, and follow-up medicines before admission and after discharge.",
                "page_ref": None,
            }
        )

        rows.append(
            {
                "feature": "Day-Care & Modern Treatments",
                "status": (
                    "covered"
                    if h.daycare_covered or h.modern_treatments_covered
                    else "excluded"
                    if h.modern_treatments_covered is False
                    else "not_stated"
                ),
                "value": (
                    ", ".join(
                        p
                        for p in (
                            "Day-Care Covered" if h.daycare_covered else "",
                            "Modern/Robotic Covered" if h.modern_treatments_covered is True else "",
                            "Modern Treatments Excluded" if h.modern_treatments_covered is False else "",
                        )
                        if p
                    )
                    or "Not stated in uploaded text"
                ),
                "plain_meaning": "Covers <24-hour procedures (cataract, chemo, dialysis) and modern robotic/laser surgeries.",
                "page_ref": _page_for(spec, "modern") or _page_for(spec, "day"),
            }
        )

        rows.append(
            {
                "feature": "No-Claim Bonus (NCB)",
                "status": "covered" if h.ncb_bonus_pct else "not_stated",
                "value": f"Up to {h.ncb_bonus_pct:g}%" if h.ncb_bonus_pct else "Not stated in uploaded text",
                "plain_meaning": "Extra cover earned for every claim-free year to offset hospital inflation.",
                "page_ref": None,
            }
        )

        mor = spec.moratorium_months
        rows.append(
            {
                "feature": "Moratorium Protection (IRDAI)",
                "status": "covered" if (mor is None or mor <= 60) else "limited",
                "value": f"{mor} months" if mor else "60 months (IRDAI 2024 statutory rule)",
                "plain_meaning": "After 5 continuous years (60 months), claims cannot be rejected for non-disclosure except proven fraud.",
                "page_ref": _page_for(spec, "moratorium"),
            }
        )

    elif cat == "motor" and spec.motor is not None:
        m = spec.motor
        rows.extend(
            [
                {
                    "feature": "Policy Cover Type",
                    "status": "covered" if m.cover_type == "comprehensive" else "limited",
                    "value": m.cover_type.replace("_", " ").title(),
                    "plain_meaning": (
                        "Covers both damage to your own vehicle and legal third-party liability."
                        if m.cover_type == "comprehensive"
                        else "Third-party only covers others' injury/property — ₹0 payout for damage to your own vehicle."
                    ),
                    "page_ref": None,
                },
                {
                    "feature": "Zero Depreciation (Bumper-to-Bumper)",
                    "status": "covered" if m.zero_depreciation else "excluded",
                    "value": "Included" if m.zero_depreciation else "Not opted / Not found",
                    "plain_meaning": (
                        "Pays full replacement cost of plastic, rubber, nylon, and metal parts without depreciation cuts."
                        if m.zero_depreciation
                        else "Without Zero-Dep, insurers cut 30%–50% on plastic, fiber, and rubber parts on every repair."
                    ),
                    "page_ref": _page_for(spec, "depreciation"),
                },
                {
                    "feature": "Engine & Monsoon Flood Lock Protect",
                    "status": "covered" if m.engine_hydrostatic_protect else "excluded",
                    "value": "Included" if m.engine_hydrostatic_protect else "Not opted / Excluded",
                    "plain_meaning": (
                        "Covers hydrostatic engine damage if water enters the engine during monsoon waterlogging."
                        if m.engine_hydrostatic_protect
                        else "High risk: waterlogged engine seizure (₹1.5L–₹4L repair) is rejected 100% under base motor cover."
                    ),
                    "page_ref": _page_for(spec, "engine") or _page_for(spec, "hydrostatic"),
                },
                {
                    "feature": "Return to Invoice (RTI)",
                    "status": "covered" if m.return_to_invoice else "not_stated",
                    "value": "Included" if m.return_to_invoice else "Not opted / Not stated",
                    "plain_meaning": "On total loss or theft, pays original on-road invoice value (including road tax) instead of depreciated IDV.",
                    "page_ref": _page_for(spec, "invoice"),
                },
                {
                    "feature": "Consumables, RSA & Key Cover",
                    "status": (
                        "covered"
                        if (m.consumables_cover or m.roadside_assistance or m.key_replacement)
                        else "not_stated"
                    ),
                    "value": (
                        ", ".join(
                            x
                            for x in (
                                "Consumables" if m.consumables_cover else "",
                                "Roadside Assistance" if m.roadside_assistance else "",
                                "Key Replacement" if m.key_replacement else "",
                            )
                            if x
                        )
                        or "Not stated in uploaded text"
                    ),
                    "plain_meaning": "Covers engine oil/nuts/bolts during accident repairs, emergency towing, and smart-key loss.",
                    "page_ref": _page_for(spec, "consumable") or _page_for(spec, "roadside"),
                },
                {
                    "feature": "No-Claim Bonus (NCB)",
                    "status": "covered" if m.ncb_pct > 0 else "not_stated",
                    "value": f"{m.ncb_pct:.0f}%" if m.ncb_pct > 0 else "Not stated in uploaded text",
                    "plain_meaning": "Renewal discount (20%–50%) earned on Own-Damage premium for claim-free years; belongs to you even if you change cars.",
                    "page_ref": None,
                },
            ]
        )
        if m.vehicle_type == "ev":
            rows.append(
                {
                    "feature": "EV Battery & Charger Protect",
                    "status": "covered" if m.ev_battery_protect else "excluded",
                    "value": "Included" if m.ev_battery_protect else "Not opted / Missing",
                    "plain_meaning": "Covers water ingress, short-circuit, and thermal damage to the EV battery pack (40%–50% of vehicle cost).",
                    "page_ref": _page_for(spec, "battery"),
                }
            )

    elif cat in ("term_life", "endowment_ulip") and spec.life is not None:
        lf = spec.life
        rows.extend(
            [
                {
                    "feature": "Life Plan Type",
                    "status": "covered" if lf.plan_subtype == "pure_term" else "limited",
                    "value": lf.plan_subtype.replace("_", " ").title(),
                    "plain_meaning": (
                        "Pure protection: maximum cover for your family at the lowest possible premium."
                        if lf.plan_subtype == "pure_term"
                        else "Bundles insurance + savings — typically gives lower cover and 4.5%–5.8% long-term annual return."
                    ),
                    "page_ref": None,
                },
                {
                    "feature": "Policy Term / Payment Term",
                    "status": "covered" if (lf.policy_term_years or lf.premium_paying_term_years) else "not_stated",
                    "value": (
                        f"Term: {lf.policy_term_years or '?'} yrs · Pay: {lf.premium_paying_term_years or '?'} yrs"
                        if (lf.policy_term_years or lf.premium_paying_term_years)
                        else "Not stated in uploaded text"
                    ),
                    "plain_meaning": "How long your family stays covered vs. how many years you pay premiums.",
                    "page_ref": None,
                },
                {
                    "feature": "Section 45 (3-Year Incontestability)",
                    "status": "covered",
                    "value": "Protected by Insurance Act Section 45",
                    "plain_meaning": "After 3 continuous years, the insurer cannot reject a death claim on any ground — even alleged non-disclosure.",
                    "page_ref": _page_for(spec, "section 45"),
                },
                {
                    "feature": "Free-Look Cancellation Window",
                    "status": "covered",
                    "value": f"{spec.free_look_days} days from policy receipt",
                    "plain_meaning": "Under IRDAI 2024 rules, you can cancel within 30 days for a full refund (minus stamp duty & risk/medical fee).",
                    "page_ref": _page_for(spec, "free"),
                },
            ]
        )

    elif cat == "corporate_ghi" and spec.corporate_ghi is not None:
        g = spec.corporate_ghi
        rows.extend(
            [
                {
                    "feature": "Day-1 Pre-Existing Disease Cover",
                    "status": "covered",
                    "value": "Usually covered from Day 1",
                    "plain_meaning": "Employer group policies normally waive waiting periods — huge advantage while you stay employed.",
                    "page_ref": _page_for(spec, "group"),
                },
                {
                    "feature": "Job-Switch / Layoff Portability Risk",
                    "status": "limited",
                    "value": "Ends on last working day",
                    "plain_meaning": "Coverage stops immediately when you leave the company unless you also hold a personal base policy.",
                    "page_ref": None,
                },
                {
                    "feature": "Parental Cover & Co-Pay",
                    "status": "limited" if g.parental_copay_pct > 0 else ("covered" if g.covers_parents else "not_stated"),
                    "value": (
                        f"Parents covered ({g.parental_copay_pct:.0f}% co-pay)"
                        if g.covers_parents and g.parental_copay_pct > 0
                        else "Parents covered"
                        if g.covers_parents
                        else "Not stated in uploaded text"
                    ),
                    "plain_meaning": "Check whether employer shares parental bills with a 10%–30% co-pay.",
                    "page_ref": _page_for(spec, "parent"),
                },
                {
                    "feature": "Room Rent Cap",
                    "status": "limited" if g.room_rent_capped else "not_stated",
                    "value": "Capped in policy text" if g.room_rent_capped else "Not stated in uploaded text",
                    "plain_meaning": "Corporate GHI plans often cap room rent at 1%–2% of Sum Insured — check before picking a private room.",
                    "page_ref": _page_for(spec, "room"),
                },
            ]
        )

    elif cat == "home" and spec.home is not None:
        hm = spec.home
        rows.extend(
            [
                {
                    "feature": "Waiver of Under-Insurance (BGR)",
                    "status": "covered" if hm.waiver_of_underinsurance else "limited",
                    "value": "Included (IRDAI BGR Standard)" if hm.waiver_of_underinsurance else "Average Clause / Not confirmed",
                    "plain_meaning": (
                        "Even if construction costs rise, your partial claim won't be proportionally slashed."
                        if hm.waiver_of_underinsurance
                        else "Legacy home policies cut partial fire/flood claims if Sum Insured is below actual rebuild cost."
                    ),
                    "page_ref": _page_for(spec, "under"),
                },
                {
                    "feature": "Fire, Flood & Earthquake Cover",
                    "status": "covered" if hm.flood_earthquake_covered else "limited",
                    "value": "Standard Bharat Griha Raksha Perils" if hm.flood_earthquake_covered else "Verify perils schedule",
                    "plain_meaning": "Covers rebuilding cost of structure (never land market value) + declared household contents.",
                    "page_ref": None,
                },
            ]
        )

    elif cat == "travel" and spec.travel is not None:
        tr = spec.travel
        rows.extend(
            [
                {
                    "feature": "Medical Deductible (Per Claim)",
                    "status": "limited" if tr.medical_deductible_usd > 0 else "covered",
                    "value": f"USD {tr.medical_deductible_usd:g} per claim" if tr.medical_deductible_usd > 0 else "USD 0 (None detected)",
                    "plain_meaning": "First dollar amount you pay yourself on each overseas hospital or doctor claim.",
                    "page_ref": _page_for(spec, "deductible"),
                },
                {
                    "feature": "Pre-Existing Emergency Cover",
                    "status": "covered" if tr.ped_emergency_covered else "excluded",
                    "value": "Life-threatening emergency covered" if tr.ped_emergency_covered else "Excluded / Not stated",
                    "plain_meaning": "Determines whether sudden flare-ups of existing conditions (BP, heart, diabetes) are paid abroad.",
                    "page_ref": _page_for(spec, "pre-existing"),
                },
                {
                    "feature": "Schengen Visa Compliance (€30,000+)",
                    "status": "covered" if tr.schengen_compliant else "not_stated",
                    "value": "Compliant" if tr.schengen_compliant else "Not explicitly stated",
                    "plain_meaning": "Mandatory minimum €30,000 medical + repatriation cover required for European Schengen visa approval.",
                    "page_ref": _page_for(spec, "schengen"),
                },
                {
                    "feature": "Adventure Sports Cover",
                    "status": "covered" if tr.adventure_sports_covered else "excluded",
                    "value": "Included" if tr.adventure_sports_covered else "Excluded / Not stated",
                    "plain_meaning": "Base travel plans exclude skiing, scuba diving, bungee, and trekking unless explicitly opted.",
                    "page_ref": _page_for(spec, "adventure"),
                },
            ]
        )

    elif cat == "jewellery" and spec.valuables is not None:
        v = spec.valuables
        rows.extend(
            [
                {
                    "feature": "Asset Type Detected",
                    "status": "covered",
                    "value": v.asset_subtype.replace("_", " ").title(),
                    "plain_meaning": "Determines valuation basis (Agreed Value vs. Depreciated Indemnity) and claim proofs needed.",
                    "page_ref": None,
                },
                {
                    "feature": "Valuation Basis (Agreed Value)",
                    "status": "covered" if v.agreed_value_basis else "not_stated",
                    "value": "Agreed Value Basis" if v.agreed_value_basis else "Not stated (likely Market/Depreciated Value)",
                    "plain_meaning": "Agreed Value locks your payout upfront with zero depreciation; indemnity deducts age depreciation.",
                    "page_ref": _page_for(spec, "agreed"),
                },
                {
                    "feature": "Single-Article / Per-Event Cap",
                    "status": "limited" if v.single_article_sublimit_present else "covered",
                    "value": "Sub-limit clause present" if v.single_article_sublimit_present else "No cap detected",
                    "plain_meaning": "Caps maximum payout for any one single item or fraud event unless individually scheduled.",
                    "page_ref": _page_for(spec, "sub-limit") or _page_for(spec, "article"),
                },
                {
                    "feature": "Claim Reporting Window",
                    "status": "limited" if v.strict_reporting_window_hours else "not_stated",
                    "value": (
                        f"Must report within {v.strict_reporting_window_hours} hours"
                        if v.strict_reporting_window_hours
                        else "Not stated (report theft/cyber fraud immediately)"
                    ),
                    "plain_meaning": "Missing the FIR / Cyber Crime 1930 / insurer reporting deadline is the #1 reason claims fail.",
                    "page_ref": _page_for(spec, "hours") or _page_for(spec, "intimation"),
                },
            ]
        )

    return rows


def build_crisis_walkthrough(spec: BasePolicySpec, score: int) -> dict[str, Any]:
    """Explain in plain terms how THIS policy actually protects the user during a real emergency."""
    cat = spec.category

    if cat == "health" and spec.health is not None:
        h = spec.health
        si = spec.sum_insured_inr or 500_000.0
        sample_bill = min(500_000.0, max(300_000.0, si * 0.6))
        # Deterministic rupee split grounded strictly in extracted clauses
        payable = sample_bill
        reasons: list[str] = []

        # 1. Room rent proportionate cut simulation (sample ₹8,500/day metro single room vs cap)
        if h.room_rent_type == "pct_of_si" and h.room_rent_pct_of_si:
            allowed_room = si * (h.room_rent_pct_of_si / 100.0)
            if allowed_room < 8500.0:
                ratio = max(0.45, allowed_room / 8500.0)
                # Roughly 70% of hospital bill is room-linked (doctor, surgeon, OT, room)
                cut = (payable * 0.70) * (1.0 - ratio)
                payable -= cut
                reasons.append(f"Room-rent cap ({h.room_rent_pct_of_si:g}% = ₹{allowed_room:,.0f}/day) triggers proportionate bill cut (~₹{cut:,.0f})")
        elif h.room_rent_type == "fixed_inr" and h.room_rent_fixed_inr and h.room_rent_fixed_inr < 8500.0:
            ratio = max(0.45, h.room_rent_fixed_inr / 8500.0)
            cut = (payable * 0.70) * (1.0 - ratio)
            payable -= cut
            reasons.append(f"Fixed room cap (₹{h.room_rent_fixed_inr:,.0f}/day) triggers proportionate bill cut (~₹{cut:,.0f})")

        # 2. Consumables (~10% of Indian surgery bill)
        if h.consumables_covered is False:
            cons_cut = sample_bill * 0.10
            payable -= cons_cut
            reasons.append(f"Non-medical consumables excluded (~10% = ₹{cons_cut:,.0f})")

        # 3. Co-pay
        if h.copay_pct > 0:
            cp_cut = payable * (h.copay_pct / 100.0)
            payable -= cp_cut
            reasons.append(f"Mandatory {h.copay_pct:.0f}% co-pay (~₹{cp_cut:,.0f})")

        payable = round(max(0.0, min(si, payable)))
        oop = round(max(0.0, sample_bill - payable))

        return {
            "scenario_title": f"If someone is hospitalized tomorrow (Sample ₹{sample_bill:,.0f} metro surgery bill)",
            "what_policy_covers": [
                "Hospital room, ICU, doctor/surgeon fees, OT charges, and inpatient medicines up to your Sum Insured.",
                "Cashless admission at network hospitals — under IRDAI 2024 rules, insurer must decide cashless admission within 1 hour and final discharge within 3 hours.",
                "Pre- and post-hospitalization tests & follow-up medicines (as per your schedule days).",
            ],
            "estimated_claim_split": {
                "sample_bill_inr": round(sample_bill),
                "policy_pays_inr": payable,
                "you_pay_inr": oop,
                "why_shortfall": (
                    "; ".join(reasons)
                    if reasons
                    else "Minimal out-of-pocket expected (standard non-payable admin items only) if admitted in an eligible room."
                ),
            },
            "claim_day_steps": [
                "Show your Health e-Card + Photo ID at the hospital TPA/Insurance desk immediately on admission.",
                "Confirm the room category matches your policy limit BEFORE signing admission papers.",
                "For planned surgery, intimate the insurer 48 hours ahead; for emergencies, within 24 hours.",
                "If discharge approval crosses 3 hours, remind the TPA of IRDAI's 2024 Master Circular — extra hospital charges must be borne by the insurer.",
            ],
        }

    if cat == "motor" and spec.motor is not None:
        m = spec.motor
        sample_bill = 200_000.0
        if m.cover_type == "third_party_only":
            payable, oop = 0, round(sample_bill)
            why = "Third-Party Only cover pays ₹0 for damage to your own vehicle."
        else:
            payable = sample_bill - m.compulsory_deductible_inr
            reasons = [f"Compulsory deductible ₹{m.compulsory_deductible_inr:,.0f}"]
            if not m.zero_depreciation:
                dep = sample_bill * 0.30
                payable -= dep
                reasons.append(f"~30% part depreciation (₹{dep:,.0f}) without Zero-Dep")
            if not m.consumables_cover:
                cons = 8000.0
                payable -= cons
                reasons.append("Engine oil/nuts/bolts (~₹8,000) without Consumables cover")
            payable = round(max(0.0, payable))
            oop = round(max(0.0, sample_bill - payable))
            why = "; ".join(reasons)

        return {
            "scenario_title": "If your vehicle meets an accident or monsoon breakdown (Sample ₹2,00,000 garage bill)",
            "what_policy_covers": [
                "Own-damage accident repairs at cashless network garages (unless policy is Third-Party Only).",
                "Total loss / theft payout up to your Insured Declared Value (IDV) — or full Invoice Value if Return to Invoice is active.",
                "Unlimited third-party injury/death liability as mandated by the Motor Vehicles Act.",
            ],
            "estimated_claim_split": {
                "sample_bill_inr": round(sample_bill),
                "policy_pays_inr": payable,
                "you_pay_inr": oop,
                "why_shortfall": why
                + (
                    ""
                    if m.engine_hydrostatic_protect
                    else " | Warning: Waterlogged monsoon engine seizure is 0% covered without Engine Protect."
                ),
            },
            "claim_day_steps": [
                "Take clear photos/videos of damage at the spot; NEVER try to crank/restart a car stalled in floodwater.",
                "Intimate the insurer via app/helpline immediately; file an FIR immediately for theft or third-party injury.",
                "Do not authorize repairs before surveyor inspection — under IRDAI rules, surveyor must inspect promptly.",
            ],
        }

    if cat in ("term_life", "endowment_ulip"):
        is_term = cat == "term_life"
        si = spec.sum_insured_inr or (10_000_000.0 if is_term else 500_000.0)
        return {
            "scenario_title": (
                f"If the policyholder passes away unexpectedly (Cover: {_fmt_inr(si)})"
                if is_term
                else f"What your family gets on death vs. maturity (Cover: {_fmt_inr(si)})"
            ),
            "what_policy_covers": (
                [
                    f"Pays the full {_fmt_inr(si)} tax-free lump sum (or chosen monthly income) directly to your nominee.",
                    "Covers natural death, illness, and accidental death (suicide excluded only in Year 1).",
                    "After 3 continuous policy years, Section 45 legally bars the insurer from rejecting a claim for non-disclosure.",
                ]
                if is_term
                else [
                    f"Pays Sum Assured ({_fmt_inr(si)}) + accrued bonuses to your nominee on death, or maturity value at term end.",
                    "Returns on traditional endowment plans typically average 4.5%–5.8% per year — often below inflation.",
                    "After Year 1, IRDAI 2024 rules mandate Special Surrender Value if you choose to exit or make it Paid-Up.",
                ]
            ),
            "estimated_claim_split": None,
            "claim_day_steps": [
                "Tell your nominee today where this policy PDF and insurer claim number are stored.",
                "On claim, nominee submits Death Certificate + Policy Bond + Nominee KYC/Bank cancelled cheque.",
                "For accidental death, keep FIR and Post-Mortem report ready; insurer must settle undisputed claims within 15–30 days.",
            ],
        }

    if cat == "corporate_ghi":
        return {
            "scenario_title": "Emergency Hospitalization While Employed vs. During a Job Switch",
            "what_policy_covers": [
                "Covers you (and enrolled family/parents) from Day 1 with zero waiting period for pre-existing illnesses.",
                "Cashless admission using your corporate TPA e-Card — usually covers maternity too if in HR benefits.",
                "Critical gap: coverage ends the exact day you resign, retire, or face a layoff.",
            ],
            "estimated_claim_split": None,
            "claim_day_steps": [
                "Verify room-rent limit and parental co-pay on your HR portal BEFORE choosing a hospital room.",
                "Always maintain a personal base health policy (or Super Top-Up) alongside office GHI so a job change never leaves your family uninsured.",
                "If leaving a job, request group-to-individual migration at least 30 days before your last working day.",
            ],
        }

    if cat == "home":
        return {
            "scenario_title": "Fire, Flood, Cyclone, or Earthquake Damage to Your Home",
            "what_policy_covers": [
                "Pays cost of repairing or rebuilding the home structure (walls, roof, fittings) up to Sum Insured.",
                "Covers declared household furniture, appliances, and electronics against fire, flood, storm, and burglary (if opted).",
                "Does NOT cover land value — only actual reconstruction cost.",
            ],
            "estimated_claim_split": None,
            "claim_day_steps": [
                "Ensure family safety first; photograph/video all structural and content damage before clearing debris.",
                "Notify the insurer within 24–48 hours and file a Police/Fire Brigade report where applicable.",
                "Keep repair contractor estimates and original appliance invoices ready for the surveyor.",
            ],
        }

    if cat == "travel":
        return {
            "scenario_title": "Medical Emergency, Flight Delay, or Lost Passport Abroad",
            "what_policy_covers": [
                "Cashless overseas hospitalization, emergency surgery, and medical evacuation up to policy USD/EUR limit.",
                "Trip cancellation, checked-baggage loss, and passport loss assistance as per schedule sub-limits.",
                "Note: Out-of-pocket medical deductible (if any) applies per claim before insurer payout begins.",
            ],
            "estimated_claim_split": None,
            "claim_day_steps": [
                "Call the insurer's 24x7 international assistance number BEFORE paying a foreign hospital out of pocket.",
                "Collect an official airline delay certificate (for flight delays) or PIR report (for lost baggage) before leaving the airport.",
                "File a local police report within 24 hours for lost passport or theft.",
            ],
        }

    # Valuables / Gadgets / Cyber / Pet
    return {
        "scenario_title": "Theft, Accidental Damage, or Unauthorized UPI/Cyber Fraud",
        "what_policy_covers": [
            "Reimburses loss/damage to scheduled jewellery, electronics, pets, or unauthorized bank/UPI fraud up to policy sub-limits.",
            "Valuables on Agreed Value pay full declared value without depreciation; gadgets apply age depreciation + deductible.",
            "Strict reporting timelines apply — delayed reporting is the top cause of claim denial.",
        ],
        "estimated_claim_split": None,
        "claim_day_steps": [
            "For cyber/UPI fraud: freeze bank/card immediately and report on cybercrime.gov.in (1930) within 24 hours.",
            "For theft/snatching: file a Police FIR within 24 hours with exact item description / IMEI / hallmark bill.",
            "Intimate the insurer promptly and keep original GST invoices or valuation certificates ready.",
        ],
    }


def build_peer_comparison(
    spec: BasePolicySpec,
    score: int,
    insurer_analytics: dict[str, Any] | None,
    repo: LakehouseRepository,
) -> dict[str, Any]:
    """Rank this uploaded policy & its insurer honestly against verified Indian category peers."""
    cat_key = _CATALOG_CATEGORY_MAP.get(spec.category, "health")
    peer_plans = repo.list_plans(category=cat_key)
    insurers_by_id = {i["insurer_id"]: i for i in repo.list_insurers()}

    # Score each catalog peer deterministically (0-100) using its IRDAI trust + feature hygiene
    peer_scores: list[tuple[float, dict[str, Any], dict[str, Any]]] = []
    for p in peer_plans:
        ins = insurers_by_id.get(p["insurer_id"])
        if not ins:
            continue
        trust = float(ins.get("derived_analytics", {}).get("composite_trust_score", 70.0))
        pros_bonus = min(14.0, len(p.get("key_pros", [])) * 3.5)
        watch_pen = min(10.0, len(p.get("key_watchouts", [])) * 2.5)
        p_score = max(45.0, min(97.0, 0.55 * trust + 38.0 + pros_bonus - watch_pen))
        peer_scores.append((round(p_score, 1), p, ins))

    peer_scores.sort(key=lambda item: item[0], reverse=True)
    total_peers = len(peer_scores)

    # Combine user's clause score (75%) + insurer track record (25%) for peer ranking
    ins_trust = (
        float(insurer_analytics.get("derived_analytics", {}).get("composite_trust_score", score))
        if insurer_analytics
        else float(score)
    )
    blended_score = round(0.75 * float(score) + 0.25 * ins_trust, 1)

    better_peers = sum(1 for ps, _, _ in peer_scores if ps > blended_score)
    est_rank = min(total_peers + 1, better_peers + 1)
    top_pct = max(5, min(99, round((est_rank / max(total_peers + 1, 1)) * 100)))

    if score >= 88:
        grade = "A+"
    elif score >= 76:
        grade = "A"
    elif score >= 62:
        grade = "B"
    elif score >= 48:
        grade = "C"
    else:
        grade = "D"

    rating_5 = round(max(1.0, min(5.0, 1.0 + (blended_score / 100.0) * 4.0)), 1)

    percentile_label = (
        f"Top {top_pct}% of {total_peers} { _CATEGORY_LABELS.get(cat_key, 'Indian') } peers"
        if top_pct <= 50
        else f"Bottom {max(5, 100 - top_pct)}% of {total_peers} { _CATEGORY_LABELS.get(cat_key, 'Indian') } peers"
    )

    # Top 3 peer alternatives from OTHER insurers (or top 3 overall if insurer unknown)
    top_alts: list[dict[str, Any]] = []
    seen_insurers: set[str] = set()
    for ps, p, ins in peer_scores:
        if spec.insurer_id and p["insurer_id"] == spec.insurer_id:
            continue
        if p["insurer_id"] in seen_insurers:
            continue
        seen_insurers.add(p["insurer_id"])
        m = ins.get("metrics", {})
        top_alts.append(
            {
                "plan_id": p["plan_id"],
                "plan_name": p["plan_name"],
                "insurer_name": ins["display_name"],
                "uin": p.get("uin", ""),
                "peer_score": ps,
                "amount_paid_pct": m.get("amount_settlement_ratio_pct"),
                "complaints_per_10k": m.get("complaints_per_10k_claims"),
                "key_edge": (p.get("key_pros") or ["Strong IRDAI claim settlement record"])[0],
            }
        )
        if len(top_alts) >= 3:
            break

    # Insurer vs segment average
    insurer_vs_avg: dict[str, Any] | None = None
    if insurer_analytics:
        m = insurer_analytics.get("current_metrics_fy24_25", {})
        pb = insurer_analytics.get("peer_benchmarks", {})
        ins_asr = float(m.get("amount_settlement_ratio_pct", 0.0))
        avg_asr = float(pb.get("peer_avg_amount_settlement_pct", 0.0))
        ins_comp = float(m.get("complaints_per_10k_claims", 0.0))
        avg_comp = float(pb.get("peer_avg_complaints_per_10k", 0.0))
        if ins_asr >= avg_asr and ins_comp <= avg_comp:
            cmp_line = f"Above average: pays {ins_asr:.1f}% of claim value (peer avg {avg_asr:.1f}%) with fewer complaints."
        elif ins_asr < avg_asr:
            cmp_line = f"Below peer average on rupees paid ({ins_asr:.1f}% vs. peer avg {avg_asr:.1f}%) — inspect deduction clauses closely."
        else:
            cmp_line = f"Solid payout ratio ({ins_asr:.1f}% vs. peer avg {avg_asr:.1f}%), though complaint rate ({ins_comp:.1f}/10k) is above average ({avg_comp:.1f})."
        insurer_vs_avg = {
            "insurer_amount_paid_pct": ins_asr,
            "peer_avg_amount_paid_pct": avg_asr,
            "insurer_complaints_per_10k": ins_comp,
            "peer_avg_complaints_per_10k": avg_comp,
            "peer_percentile": insurer_analytics.get("derived_analytics", {}).get("peer_percentile"),
            "verdict_line": cmp_line,
        }

    return {
        "category_label": _CATEGORY_LABELS.get(spec.category, spec.category.title()),
        "policy_grade": grade,
        "rating_out_of_5": rating_5,
        "blended_score": blended_score,
        "estimated_rank": est_rank,
        "total_peers_compared": total_peers,
        "percentile_label": percentile_label,
        "insurer_vs_peer_avg": insurer_vs_avg,
        "top_peer_alternatives": top_alts,
    }


def build_buy_verdict_timeline(
    spec: BasePolicySpec,
    score: int,
    red_traps: list[AuditFinding],
    price_benchmark: dict[str, Any],
    peer_comparison: dict[str, Any],
    *,
    effective_purchase_year: int | None = None,
    purchase_year_source: str = "not_specified",
) -> dict[str, Any]:
    """Answer clearly: (1) Was it a good buy when bought? (2) Is it a best buy today?"""
    current_year = datetime.now(UTC).year
    cost_status = price_benchmark.get("status", "")
    rank_label = peer_comparison.get("percentile_label", "")
    trap_count = len(red_traps)

    # 1. THEN (At Time of Purchase)
    if effective_purchase_year is None:
        if score >= 80 and trap_count == 0:
            then_badge = "Solid Choice (Year Not Specified)"
            then_verdict = "Strong core structure whenever purchased"
            then_summary = (
                "No purchase year was found in the uploaded pages. Based on the clauses alone, "
                "this policy has clean terms. Add your purchase year above to check historical value."
            )
        elif spec.category == "endowment_ulip":
            then_badge = "Sub-Optimal Even When Bought"
            then_verdict = "Low protection + low long-term return"
            then_summary = (
                "Bundled endowment/money-back plans rarely beat inflation or give enough family cover. "
                "Enter your purchase year above to check whether Paid-Up or holding to maturity makes more sense now."
            )
        else:
            then_badge = "Mixed / Year Not Specified"
            then_verdict = "Upload Page 1 or enter purchase year for exact history"
            then_summary = (
                f"We found {trap_count} major claim-cutting clause(s) in the wording. "
                "Enter your purchase year above to see whether these limits were normal when you bought it."
            )
    else:
        years_held = max(0, current_year - effective_purchase_year)
        if spec.category == "endowment_ulip":
            then_badge = f"Weak Fit ({effective_purchase_year})"
            then_verdict = f"Bought {years_held} yr(s) ago — bundled savings trap"
            then_summary = (
                f"Even in {effective_purchase_year}, separating Pure Term Life + PPF/Index Funds beat traditional "
                "endowment returns (4.5%–5.8% IRR) with 10x higher family protection."
            )
        elif effective_purchase_year <= 2020:
            if score >= 75:
                then_badge = f"Great Buy in {effective_purchase_year}"
                then_verdict = "Ahead of its time"
                then_summary = (
                    f"Buying a clean, low-trap policy in {effective_purchase_year} was a smart move — you have already "
                    "cleared waiting periods and built strong moratorium / continuity protection."
                )
            elif trap_count <= 1 and score >= 55:
                then_badge = f"Average for {effective_purchase_year}"
                then_verdict = "Common pre-2021 standard, now dated"
                then_summary = (
                    f"In {effective_purchase_year} (before IRDAI's 2024 rules and modern zero-cap plans), caps like "
                    "4-year PED waits or room limits were widespread. It served its purpose then, but newer plans are much cleaner."
                )
            else:
                then_badge = f"Costly Clauses Even in {effective_purchase_year}"
                then_verdict = "Heavy deductions built in from Day 1"
                then_summary = (
                    f"Even in {effective_purchase_year}, combining room-rent caps, sub-limits, or high co-pays created "
                    "steep out-of-pocket risk. Because you've held it long, never cancel — port safely to keep waiting-period credits."
                )
        elif effective_purchase_year <= 2023:
            if score >= 78:
                then_badge = f"Good Buy in {effective_purchase_year}"
                then_verdict = "Strong pick with clean clauses"
                then_summary = (
                    f"A well-structured policy for {effective_purchase_year}. Continuing it preserves your accrued "
                    "waiting-period credits and no-claim bonus."
                )
            else:
                then_badge = f"Avoidable Limits in {effective_purchase_year}"
                then_verdict = "Better zero-cap peers existed then too"
                then_summary = (
                    f"By {effective_purchase_year}, modern Indian policies without room-rent caps or heavy co-pays were widely "
                    "available at similar premiums."
                )
        else:
            if score >= 80 and trap_count == 0:
                then_badge = f"Smart Recent Buy ({effective_purchase_year})"
                then_verdict = "Meets modern IRDAI 2024 standards"
                then_summary = f"Purchased in {effective_purchase_year} with clean wording and zero severe traps detected."
            else:
                then_badge = f"Weak Recent Buy ({effective_purchase_year})"
                then_verdict = "Below current IRDAI 2024 benchmarks"
                then_summary = (
                    f"For a {effective_purchase_year} purchase, {trap_count} major deduction trap(s) make this weaker than "
                    "modern zero-cap alternatives. Check if you are still inside the 30-day Free-Look window."
                )

    # 2. NOW (Today's Market Verdict)
    bullets: list[str] = []
    if score >= 82 and trap_count == 0 and cost_status != "OVERPAYING":
        now_badge = "Best Buy / Strong Keep Today"
        now_verdict = "Competitive against current Indian peers"
        now_summary = "No major deduction traps found and strong overall score — worth keeping active at renewal."
        bullets.append(f"Policy Grade {peer_comparison.get('policy_grade')} ({rank_label}).")
        bullets.append("Zero severe bill-cutting clauses found in the uploaded document.")
    elif score >= 65 and trap_count == 0:
        now_badge = "Decent — Keep & Check Add-Ons"
        now_verdict = "Usable today, with a few gaps to watch"
        now_summary = "Core coverage is workable, though newer peer plans offer stronger add-ons or better pricing."
        bullets.append(f"Policy Grade {peer_comparison.get('policy_grade')} ({rank_label}).")
        bullets.append("Review missing riders (like Consumables or Zero-Dep) before your next renewal.")
    elif spec.category == "endowment_ulip":
        lf = spec.life
        pt = lf.policy_term_years if lf else None
        yp = lf.years_paid if lf else (
            (current_year - effective_purchase_year)
            if effective_purchase_year and effective_purchase_year <= current_year
            else None
        )
        if pt and yp is not None and pt > 0 and (yp / pt) >= 0.5:
            mat_yr = (effective_purchase_year + pt) if effective_purchase_year else None
            pct_done = round((yp / pt) * 100)
            now_badge = "Do Not Buy New — Review Hold vs. Paid-Up"
            now_verdict = (
                f"Already {yp} of {pt} yrs paid ({pct_done}% done"
                + (f", matures ~{mat_yr}" if mat_yr else "")
                + ") — do NOT blindly surrender"
            )
            now_summary = (
                "Not a best buy for new buyers today. However, since you have already paid more than half the term, "
                "surrendering early can forfeit accrued & Final Additional Bonus — compare Holding to maturity vs. Reduced Paid-Up first."
            )
            bullets.append(
                "Use our LIC / Endowment Return Calculator (under ₹ Calculators) to compare Hold vs. Paid-Up XIRR."
            )
            bullets.append("Never cancel existing cover before ensuring your family has adequate pure term protection.")
        else:
            now_badge = "Not a Best Buy Today"
            now_verdict = "Do NOT buy new; review Paid-Up vs. Hold"
            now_summary = "Poor choice for new buyers today. If you already own it, calculate your exit XIRR before surrendering."
            bullets.append("Pure Term Life gives ~10x higher family protection for a fraction of the premium.")
            bullets.append("If already >50% through the term, holding or making it Paid-Up may beat early surrender loss.")
    else:
        now_badge = "Not a Best Buy Today"
        now_verdict = "Outdated / trap-heavy vs. modern peers"
        now_summary = (
            f"{trap_count} major claim-cutting trap(s) put your wallet at risk today. "
            "Do not buy this fresh; if you already own it, port 45–60 days before renewal to carry waiting-period credits."
        )
        bullets.append(f"Policy Grade {peer_comparison.get('policy_grade')} ({rank_label}).")
        if red_traps:
            bullets.append(f"Top risk: {red_traps[0].title}.")

    if cost_status == "OVERPAYING":
        bullets.append("Premium check: current cost looks high compared to zero-cap market averages.")
    elif cost_status == "GREAT_VALUE":
        bullets.append("Premium check: competitively priced compared to market averages.")

    return {
        "purchase_year": effective_purchase_year,
        "purchase_year_source": purchase_year_source,
        "at_purchase": {
            "badge": then_badge,
            "verdict": then_verdict,
            "summary": then_summary,
        },
        "today": {
            "badge": now_badge,
            "verdict": now_verdict,
            "summary": now_summary,
            "bullets": bullets[:3],
        },
    }


def build_financial_terms_glossary(
    spec: BasePolicySpec,
    red_traps: list[AuditFinding],
    watchouts: list[AuditFinding],
    pros: list[AuditFinding],
) -> list[dict[str, str]]:
    """Return ONLY the 4–6 plain-English financial terms actually relevant to THIS policy."""
    terms: list[dict[str, str]] = []
    codes = {f.code for f in (red_traps + watchouts + pros)}

    def _add(term: str, meaning: str) -> None:
        if all(t["term"] != term for t in terms):
            terms.append({"term": term, "meaning": meaning})

    _add("Sum Insured / IDV", "The maximum rupee amount the insurer will pay for covered claims in a policy year.")

    if spec.category in ("health", "corporate_ghi"):
        if "ROOM_RENT_PROPORTIONATE_TRAP" in codes or "SINGLE_PRIVATE_ROOM_CAP" in codes or spec.health:
            _add(
                "Proportionate Deduction",
                "If your hospital room costs more than your policy limit, the insurer cuts doctor, surgeon, and OT bills by the same percentage.",
            )
        if any("COPAY" in c for c in codes):
            _add(
                "Co-Payment (Co-Pay)",
                "A fixed percentage of every approved claim that you must pay from your own pocket.",
            )
        _add(
            "PED Waiting Period",
            "Number of months you must wait before illnesses you already had at signup are covered (capped at 36 months by IRDAI).",
        )
        _add(
            "Consumables",
            "Single-use hospital items like gloves, syringes, PPE kits, and dressings — usually 8%–12% of a surgery bill.",
        )
        _add(
            "Moratorium (60 Months)",
            "After 5 continuous years of coverage, an insurer cannot reject a claim for non-disclosure unless fraud is proven.",
        )
    elif spec.category == "motor":
        _add(
            "IDV (Insured Declared Value)",
            "Current market value of your vehicle — the maximum payout if your vehicle is stolen or totaled.",
        )
        _add(
            "Zero Depreciation",
            "Add-on that stops insurers from cutting 30%–50% off plastic, rubber, and metal part replacement bills.",
        )
        _add(
            "Hydrostatic Engine Lock",
            "Engine failure caused by water entering the engine during floods — rejected unless you have Engine Protect.",
        )
        _add(
            "NCB (No-Claim Bonus)",
            "20%–50% renewal discount on Own-Damage premium earned for every claim-free year.",
        )
    elif spec.category in ("term_life", "endowment_ulip"):
        _add(
            "Section 45 (3-Year Rule)",
            "Indian law preventing life insurers from rejecting a death claim after 3 continuous years on any ground.",
        )
        _add(
            "Free-Look Period (30 Days)",
            "Statutory 30-day window after receiving your policy to cancel and get a refund if you change your mind.",
        )
        if spec.category == "endowment_ulip":
            _add(
                "XIRR (True Annual Return)",
                "Your real yearly percentage return after accounting for every premium paid over time — comparable to FD or mutual funds.",
            )
            _add(
                "Reduced Paid-Up",
                "Stopping future premiums while keeping a reduced cover and maturity payout intact instead of surrendering at a loss.",
            )
    elif spec.category == "home":
        _add(
            "Waiver of Under-Insurance",
            "IRDAI Bharat Griha Raksha rule stopping insurers from cutting partial fire/flood claims if rebuild costs rise.",
        )
        _add(
            "Rebuild Cost vs. Market Price",
            "Home insurance covers only construction cost of the building — never the price of the land.",
        )
    elif spec.category == "travel":
        _add(
            "Deductible",
            "Fixed dollar amount (e.g. $50–$100) you pay first on each claim before the insurer starts paying.",
        )
        _add(
            "Cashless Evacuation",
            "Emergency transport to the nearest equipped hospital or back to India paid directly by the insurer.",
        )
    else:
        _add(
            "Agreed Value Basis",
            "Pre-approved item value paid in full on total loss with zero age depreciation.",
        )
        _add(
            "Single-Article Sub-Limit",
            "Maximum payout cap on any one individual item unless declared separately on the policy schedule.",
        )

    return terms[:6]
