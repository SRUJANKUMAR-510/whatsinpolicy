"""Pure-Python Deterministic Health Claim Simulator.

Models Indian health insurance billing rules with exact rupee arithmetic:
1. Room-Rent Proportionate Deduction (applies to associate medical charges such
   as surgeon, OT, anaesthetist, doctor visits, diagnostics — properly exempts
   fixed-price pharmacy & implants per IRDAI guidelines).
2. Non-Medical Consumables exclusion (~10% default if omitted).
3. Disease-wise Sub-Limit cap.
4. Policy Deductible (e.g., Super Top-Up threshold).
5. Mandatory Co-Pay %.
6. Sum Insured ceiling.
"""

from __future__ import annotations

from typing import Any


def simulate_health_claim(
    *,
    sum_insured_inr: float,
    total_hospital_bill_inr: float,
    days_admitted: int,
    actual_room_rent_per_day_inr: float,
    room_rent_limit_type: str = "pct_of_si",
    room_rent_pct_of_si: float = 1.0,
    room_rent_fixed_limit_inr: float | None = None,
    copay_pct: float = 0.0,
    deductible_inr: float = 0.0,
    consumables_covered: bool = False,
    consumables_bill_inr: float | None = None,
    pharmacy_and_implants_inr: float | None = None,
    disease_sublimit_inr: float | None = None,
) -> dict[str, Any]:
    """Compute exact insurer payout vs. user out-of-pocket breakdown in INR."""
    total_room_charges = round(actual_room_rent_per_day_inr * days_admitted, 2)
    consumables = (
        round(consumables_bill_inr, 2)
        if consumables_bill_inr is not None
        else round(total_hospital_bill_inr * 0.10, 2)
    )
    pharmacy_implants = (
        round(pharmacy_and_implants_inr, 2)
        if pharmacy_and_implants_inr is not None
        else round(total_hospital_bill_inr * 0.25, 2)
    )

    # Ensure bill components reconcile safely if user entered extreme room rent
    non_room_bill = max(0.0, total_hospital_bill_inr - total_room_charges)
    if consumables + pharmacy_implants > non_room_bill:
        scale = non_room_bill / max(consumables + pharmacy_implants, 1.0)
        consumables = round(consumables * scale, 2)
        pharmacy_implants = round(pharmacy_implants * scale, 2)

    associate_medical_charges = round(
        max(0.0, total_hospital_bill_inr - total_room_charges - consumables - pharmacy_implants),
        2,
    )

    # 1. Eligible Room Rent Limit
    eligible_room_per_day: float | None = None
    if room_rent_limit_type == "pct_of_si":
        eligible_room_per_day = round(sum_insured_inr * (room_rent_pct_of_si / 100.0), 2)
    elif room_rent_limit_type == "fixed_inr" and room_rent_fixed_limit_inr is not None:
        eligible_room_per_day = round(room_rent_fixed_limit_inr, 2)

    deduction_breakdown: list[dict[str, Any]] = []
    proportionate_ratio = 1.0
    room_excess_deduction = 0.0
    proportionate_associate_deduction = 0.0

    if eligible_room_per_day is not None and actual_room_rent_per_day_inr > eligible_room_per_day:
        proportionate_ratio = eligible_room_per_day / actual_room_rent_per_day_inr
        room_excess_deduction = round(
            (actual_room_rent_per_day_inr - eligible_room_per_day) * days_admitted, 2
        )
        proportionate_associate_deduction = round(
            associate_medical_charges * (1.0 - proportionate_ratio), 2
        )
        deduction_breakdown.append(
            {
                "reason": "Direct Room-Rent Excess",
                "amount_inr": room_excess_deduction,
                "explanation": (
                    f"Room rent ₹{actual_room_rent_per_day_inr:,.0f}/day exceeds policy limit "
                    f"₹{eligible_room_per_day:,.0f}/day for {days_admitted} days."
                ),
            }
        )
        deduction_breakdown.append(
            {
                "reason": "Proportionate Deduction on Associate Medical Charges",
                "amount_inr": proportionate_associate_deduction,
                "explanation": (
                    f"Because room exceeded limit, insurer applies {(1 - proportionate_ratio) * 100:.1f}% "
                    f"proportionate cut on ₹{associate_medical_charges:,.0f} of surgeon/doctor/OT/diagnostics "
                    f"(pharmacy & implants ₹{pharmacy_implants:,.0f} remain protected)."
                ),
            }
        )

    # 2. Non-Medical Consumables Deduction
    consumables_deduction = 0.0 if consumables_covered else consumables
    if consumables_deduction > 0:
        deduction_breakdown.append(
            {
                "reason": "Non-Medical Consumables Excluded",
                "amount_inr": consumables_deduction,
                "explanation": (
                    "Gloves, PPE, syringes, cotton, and admission/admin fees are excluded "
                    "without a Consumables / Claim Protector add-on."
                ),
            }
        )

    admissible_before_caps = round(
        max(
            0.0,
            total_hospital_bill_inr
            - room_excess_deduction
            - proportionate_associate_deduction
            - consumables_deduction,
        ),
        2,
    )

    # 3. Disease-wise Sub-Limit
    sublimit_deduction = 0.0
    if disease_sublimit_inr is not None and admissible_before_caps > disease_sublimit_inr:
        sublimit_deduction = round(admissible_before_caps - disease_sublimit_inr, 2)
        admissible_before_caps = round(disease_sublimit_inr, 2)
        deduction_breakdown.append(
            {
                "reason": "Disease-Wise Sub-Limit Cap",
                "amount_inr": sublimit_deduction,
                "explanation": f"Procedure capped at ₹{disease_sublimit_inr:,.0f} sub-limit.",
            }
        )

    # 4. Deductible
    deductible_applied = round(min(admissible_before_caps, max(0.0, deductible_inr)), 2)
    after_deductible = round(admissible_before_caps - deductible_applied, 2)
    if deductible_applied > 0:
        deduction_breakdown.append(
            {
                "reason": "Policy Deductible",
                "amount_inr": deductible_applied,
                "explanation": f"First ₹{deductible_inr:,.0f} is borne by policyholder/base cover.",
            }
        )

    # 5. Mandatory Co-Pay
    copay_deduction = round(after_deductible * (max(0.0, copay_pct) / 100.0), 2)
    after_copay = round(after_deductible - copay_deduction, 2)
    if copay_deduction > 0:
        deduction_breakdown.append(
            {
                "reason": f"Mandatory Co-Pay ({copay_pct:.0f}%)",
                "amount_inr": copay_deduction,
                "explanation": f"Policyholder pays {copay_pct:.0f}% of admissible claim amount.",
            }
        )

    # 6. Sum Insured Cap
    si_excess = 0.0
    insurer_pays = after_copay
    if insurer_pays > sum_insured_inr:
        si_excess = round(insurer_pays - sum_insured_inr, 2)
        insurer_pays = round(sum_insured_inr, 2)
        deduction_breakdown.append(
            {
                "reason": "Sum Insured Exhausted",
                "amount_inr": si_excess,
                "explanation": f"Bill exceeds available Sum Insured of ₹{sum_insured_inr:,.0f}.",
            }
        )

    user_oop = round(total_hospital_bill_inr - insurer_pays, 2)
    oop_pct = round((user_oop / total_hospital_bill_inr) * 100.0, 1)

    if oop_pct >= 30:
        shock_level = "HIGH_SHOCK"
        summary = (
            f"Billing-Desk Shock Warning: On a ₹{total_hospital_bill_inr:,.0f} bill, you would pay "
            f"₹{user_oop:,.0f} ({oop_pct}%) out of pocket despite having ₹{sum_insured_inr:,.0f} cover."
        )
    elif oop_pct >= 12:
        shock_level = "MODERATE_LEAKAGE"
        summary = (
            f"Moderate Out-of-Pocket Leakage: You pay ₹{user_oop:,.0f} ({oop_pct}%), mainly due to "
            f"consumables/co-pay/deductibles; insurer covers ₹{insurer_pays:,.0f}."
        )
    else:
        shock_level = "CLEAN_PROTECTION"
        summary = (
            f"Strong Claim Protection: Insurer pays ₹{insurer_pays:,.0f} ({100 - oop_pct:.1f}%) "
            f"with minimal out-of-pocket exposure (₹{user_oop:,.0f})."
        )

    return {
        "total_hospital_bill_inr": round(total_hospital_bill_inr, 2),
        "insurer_pays_inr": round(insurer_pays, 2),
        "user_out_of_pocket_inr": user_oop,
        "out_of_pocket_pct": oop_pct,
        "shock_level": shock_level,
        "proportionate_deduction_triggered": proportionate_ratio < 1.0,
        "eligible_room_rent_per_day_inr": eligible_room_per_day,
        "bill_head_assumptions": {
            "room_charges_inr": total_room_charges,
            "associate_medical_charges_inr": associate_medical_charges,
            "pharmacy_and_implants_inr": pharmacy_implants,
            "consumables_inr": consumables,
        },
        "deduction_breakdown": deduction_breakdown,
        "plain_english_summary": summary,
    }
