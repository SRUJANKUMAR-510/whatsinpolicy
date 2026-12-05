"""Pure-Python Corporate Group Health (GHI) Gap & Indian Govt Insurance Scheme Engine."""

from __future__ import annotations

from typing import Any

from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo


def analyze_corporate_ghi_gap(payload: dict[str, Any]) -> dict[str, Any]:
    """Audit corporate GHI vulnerabilities & compute exact Super Top-Up vs Base strategy."""
    age = int(payload.get("employee_age", 29))
    city_tier = str(payload.get("city_tier", "metro"))
    ghi_lakhs = float(payload.get("employer_ghi_cover_lakhs", 5.0))
    covers_parents = bool(payload.get("covers_parents", False))
    parental_copay = float(payload.get("parental_copay_pct", 0.0))
    room_rent_capped = bool(payload.get("room_rent_capped", True))
    has_personal_base = bool(payload.get("has_personal_base_policy", False))
    personal_base_lakhs = float(payload.get("personal_base_cover_lakhs", 0.0))
    family_count = int(payload.get("family_members_count", 2))
    has_ped = bool(payload.get("has_pre_existing_conditions", False))
    job_switch_soon = bool(payload.get("job_switch_planned_within_2yrs", False))

    # Recommended total health cover target based on city & family size
    base_target = {"metro": 15.0, "tier1": 10.0, "tier2": 7.5}.get(city_tier, 15.0)
    if family_count >= 3:
        base_target += 5.0
    if covers_parents:
        base_target += 5.0
    recommended_total_lakhs = min(50.0, base_target)

    current_owned_lakhs = personal_base_lakhs if has_personal_base else 0.0
    cover_gap_lakhs = max(0.0, recommended_total_lakhs - max(ghi_lakhs, current_owned_lakhs))

    risk_flags: list[dict[str, str]] = [
        {
            "severity": "red" if (not has_personal_base or job_switch_soon) else "amber",
            "title": "Zero Portability & Job-Switch Gap",
            "detail": (
                "Employer GHI terminates the day you resign, switch jobs, or face a layoff. "
                + (
                    "Because you plan a switch within 2 years, building independent personal cover now is critical."
                    if job_switch_soon
                    else "Relying solely on employer cover risks rejection if a chronic condition appears later."
                )
            ),
        },
        {
            "severity": "amber",
            "title": "Zero Personal Tax Benefit Under Section 126 (Income Tax Act, 2025 / ex-80D)",
            "detail": (
                "Employer-paid GHI premiums do NOT qualify for your personal health insurance tax deduction "
                "(only personal policies paid by you qualify under old-regime health deductions)."
            ),
        },
    ]

    if room_rent_capped:
        risk_flags.append(
            {
                "severity": "red",
                "title": "Corporate Room-Rent Cap Proportionate Deduction Risk",
                "detail": "Many corporate GHI policies cap rooms at ₹5,000/day or 1% of SI, triggering 25%–45% hospital deductions.",
            }
        )
    if covers_parents and parental_copay > 0:
        risk_flags.append(
            {
                "severity": "amber",
                "title": f"Parental Co-Pay Burden ({parental_copay:.0f}%)",
                "detail": f"Your HR policy deducts {parental_copay:.0f}% on every parental hospital bill.",
            }
        )

    # Determine optimal architecture
    if not has_personal_base:
        strategy_code = "PERSONAL_BASE_PLUS_SUPER_TOPUP" if ghi_lakhs < 10 else "PERSONAL_BASE_FIRST"
        recommended_base_lakhs = 10.0 if city_tier == "metro" else 5.0
        super_topup_deductible = ghi_lakhs if ghi_lakhs >= 3.0 else recommended_base_lakhs
        super_topup_cover = max(15.0, recommended_total_lakhs - super_topup_deductible)
        est_super_topup_inr = int(round((2800 + max(0, age - 25) * 90) / 100.0) * 100)
        headline = (
            f"Keep ₹{ghi_lakhs:g}L Office Cover for Day-1 Claims + Start a ₹{recommended_base_lakhs:g}L Personal Base "
            f"(or ₹{super_topup_cover:g}L Super Top-Up with ₹{super_topup_deductible:g}L Deductible)"
        )
    else:
        strategy_code = "DEDUCTIBLE_MATCHED_SUPER_TOPUP"
        recommended_base_lakhs = personal_base_lakhs
        super_topup_deductible = max(personal_base_lakhs, ghi_lakhs)
        super_topup_cover = max(15.0, recommended_total_lakhs - super_topup_deductible)
        est_super_topup_inr = int(round((2200 + max(0, age - 25) * 75) / 100.0) * 100)
        headline = (
            f"Great Start! Pair your ₹{personal_base_lakhs:g}L Personal Base with a low-cost "
            f"₹{super_topup_cover:g}L Super Top-Up (₹{super_topup_deductible:g}L Deductible)"
        )

    vulnerability_score = 30
    if not has_personal_base:
        vulnerability_score += 35
    if ghi_lakhs <= 5.0:
        vulnerability_score += 15
    if room_rent_capped:
        vulnerability_score += 10
    if job_switch_soon:
        vulnerability_score += 10
    vulnerability_score = min(100, vulnerability_score)

    return {
        "vulnerability_score_0_to_100": vulnerability_score,
        "risk_level": "HIGH" if vulnerability_score >= 70 else ("MODERATE" if vulnerability_score >= 45 else "LOW"),
        "strategy_code": strategy_code,
        "headline": headline,
        "numbers": {
            "employer_ghi_cover_lakhs": ghi_lakhs,
            "current_personal_owned_lakhs": current_owned_lakhs,
            "recommended_total_family_cover_lakhs": recommended_total_lakhs,
            "uncovered_gap_lakhs": round(cover_gap_lakhs, 1),
            "suggested_personal_base_lakhs": recommended_base_lakhs,
            "suggested_super_topup_cover_lakhs": super_topup_cover,
            "suggested_super_topup_deductible_lakhs": super_topup_deductible,
            "indicative_super_topup_annual_cost_inr": est_super_topup_inr,
        },
        "risk_flags": risk_flags,
        "action_plan": [
            "Keep using employer GHI as your first-loss layer for minor & Day-1 PED claims (do not drop it!).",
            (
                "Since you have pre-existing conditions, start a personal base policy immediately so the 36-month PED clock and 60-month IRDAI moratorium start ticking while you are employed."
                if has_ped
                else "Buy a personal Base policy (zero room cap, zero co-pay) while healthy to lock low premiums and clear waiting periods early."
            ),
            "Ensure any Super Top-Up is a true AGGREGATE deductible Super Top-Up (counts cumulative annual bills, not per-hospitalization Top-Up).",
        ],
    }


def check_govt_insurance_schemes(
    payload: dict[str, Any],
    repo: LakehouseRepository | None = None,
) -> dict[str, Any]:
    """Match user profile against India's major government insurance schemes & expose hidden gaps."""
    repo = repo or get_lakehouse_repo()
    all_schemes = repo.list_govt_schemes()

    age = int(payload.get("age", 35))
    salary = payload.get("monthly_salary_inr")
    is_cg = bool(payload.get("is_central_govt_employee_or_pensioner", False))
    is_secc = bool(payload.get("is_low_income_secc_eligible", False))
    has_parents_70plus = bool(payload.get("has_parents_70plus", False))
    has_bank = bool(payload.get("has_bank_account", True))

    eligible: list[dict[str, Any]] = []
    not_applicable: list[dict[str, str]] = []

    for scheme in all_schemes:
        sid = scheme["scheme_id"]
        matched = False
        reason = ""

        if sid == "pmjay_ayushman_bharat":
            if is_secc:
                matched = True
                reason = "Eligible under SECC-2011 / state priority household criteria (₹5L/yr free family cover)."
        elif sid == "ayushman_vaya_vandana_70plus":
            if age >= 70 or has_parents_70plus:
                matched = True
                reason = (
                    "Universal eligibility for all Indian citizens aged 70+ regardless of income (₹5L/yr free cover)."
                )
        elif sid == "cghs":
            if is_cg:
                matched = True
                reason = "Eligible as Central Government employee / pensioner."
        elif sid == "esic":
            if salary is not None and 0 < int(salary) <= 21000:
                matched = True
                reason = f"Monthly wage ₹{int(salary):,} is within the ₹21,000 ESIC threshold."
        elif sid == "pmjjby":
            if has_bank and 18 <= age <= 50:
                matched = True
                reason = "Eligible as bank account holder aged 18–50 (₹2L life cover for ₹436/yr)."
        elif sid == "pmsby":
            if has_bank and 18 <= age <= 70:
                matched = True
                reason = "Eligible as bank account holder aged 18–70 (₹2L accident cover for ₹20/yr)."

        if matched:
            entry = dict(scheme)
            entry["eligibility_match_reason"] = reason
            eligible.append(entry)
        else:
            not_applicable.append({"scheme_id": sid, "name": scheme["name"]})

    return {
        "eligible_schemes_count": len(eligible),
        "eligible_schemes": eligible,
        "other_schemes_not_matched": not_applicable,
        "universal_govt_cover_truth": (
            "Government schemes are powerful zero/low-cost safety nets for Day-1 coverage, "
            "but private corporate hospitals, OPD bills, and high-value >₹5L treatments require "
            "a personal health/term layer on top."
        ),
    }
