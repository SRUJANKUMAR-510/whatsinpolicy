"""Pure-Python Deterministic Motor & EV Claim Simulator (IRDAI Indian Motor Tariff)."""

from __future__ import annotations

from typing import Any


def _metal_depreciation_rate(vehicle_age_years: float) -> float:
    """Statutory IRDAI IMT metal depreciation schedule."""
    if vehicle_age_years < 0.5:
        return 0.0
    if vehicle_age_years < 1.0:
        return 0.05
    if vehicle_age_years < 2.0:
        return 0.10
    if vehicle_age_years < 3.0:
        return 0.15
    if vehicle_age_years < 4.0:
        return 0.25
    if vehicle_age_years < 5.0:
        return 0.35
    if vehicle_age_years < 10.0:
        return 0.40
    return 0.50


def simulate_motor_claim(
    *,
    vehicle_type: str,
    vehicle_age_years: float,
    idv_inr: float,
    total_repair_estimate_inr: float,
    scenario: str = "accident_repair",
    zero_depreciation: bool = False,
    engine_hydrostatic_protect: bool = False,
    return_to_invoice: bool = False,
    invoice_price_inr: float | None = None,
    consumables_cover: bool = False,
    compulsory_deductible_inr: float = 1000.0,
    voluntary_deductible_inr: float = 0.0,
    metal_parts_share_pct: float = 45.0,
    plastic_rubber_share_pct: float = 30.0,
    glass_share_pct: float = 5.0,
    labor_paint_share_pct: float = 20.0,
) -> dict[str, Any]:
    """Compute exact motor/EV claim settlement vs. workshop out-of-pocket."""
    deductions: list[dict[str, Any]] = []
    warnings: list[str] = []

    if scenario == "flood_hydrostatic_lock" and not engine_hydrostatic_protect:
        return {
            "scenario": scenario,
            "total_repair_estimate_inr": round(total_repair_estimate_inr, 2),
            "insurer_pays_inr": 0.0,
            "user_out_of_pocket_inr": round(total_repair_estimate_inr, 2),
            "out_of_pocket_pct": 100.0,
            "shock_level": "TOTAL_REJECTION_TRAP",
            "deduction_breakdown": [
                {
                    "reason": "Consequential Engine / Hydrostatic Lock Exclusion",
                    "amount_inr": round(total_repair_estimate_inr, 2),
                    "explanation": (
                        "Standard Comprehensive policies exclude engine/gearbox hydrostatic lock "
                        "damage (water ingression) as 'consequential loss' unless Engine Protect is active."
                    ),
                }
            ],
            "actionable_warnings": [
                "NEVER crank or restart a car/EV stalled in a waterlogged underpass — cranking converts a towable incident into a ₹2L–₹5L rejected engine claim.",
                "Add Engine & Gearbox Protect (or EV Battery Protect) at your very next renewal.",
            ],
            "plain_english_summary": (
                f"CRITICAL REJECTION TRAP: Without Engine / Hydrostatic Lock Protect, a "
                f"₹{total_repair_estimate_inr:,.0f} flood engine repair is typically 100% rejected."
            ),
        }

    if scenario == "total_loss_theft":
        target_value = (
            invoice_price_inr if (return_to_invoice and invoice_price_inr) else idv_inr
        )
        total_deductible = compulsory_deductible_inr + voluntary_deductible_inr
        insurer_pays = round(max(0.0, target_value - total_deductible), 2)
        baseline_price = invoice_price_inr or round(idv_inr * 1.22, 2)
        gap_without_rti = round(max(0.0, baseline_price - insurer_pays), 2)
        deductions.append(
            {
                "reason": "Compulsory + Voluntary Deductible",
                "amount_inr": round(total_deductible, 2),
                "explanation": "Standard policy excess deducted on settlement.",
            }
        )
        if not return_to_invoice and gap_without_rti > total_deductible:
            warnings.append(
                f"Without Return-to-Invoice (RTI), you lose ~₹{gap_without_rti:,.0f} vs on-road replacement cost."
            )
        return {
            "scenario": scenario,
            "total_repair_estimate_inr": round(baseline_price, 2),
            "insurer_pays_inr": insurer_pays,
            "user_out_of_pocket_inr": gap_without_rti,
            "out_of_pocket_pct": round((gap_without_rti / max(baseline_price, 1.0)) * 100.0, 1),
            "shock_level": "CLEAN_PROTECTION" if return_to_invoice else "MODERATE_LEAKAGE",
            "deduction_breakdown": deductions,
            "actionable_warnings": warnings,
            "plain_english_summary": (
                f"On Total Loss / Theft, insurer settles ₹{insurer_pays:,.0f} "
                f"({'Return-to-Invoice' if return_to_invoice else 'IDV basis'})."
            ),
        }

    # Standard accident / covered flood repair math
    total_share = max(
        1.0,
        metal_parts_share_pct + plastic_rubber_share_pct + glass_share_pct + labor_paint_share_pct,
    )
    metal_cost = total_repair_estimate_inr * (metal_parts_share_pct / total_share)
    plastic_cost = total_repair_estimate_inr * (plastic_rubber_share_pct / total_share)
    consumables_cost = round(total_repair_estimate_inr * 0.05, 2)

    metal_dep_rate = 0.0 if zero_depreciation else _metal_depreciation_rate(vehicle_age_years)
    plastic_dep_rate = 0.0 if zero_depreciation else 0.50

    metal_dep = round(metal_cost * metal_dep_rate, 2)
    plastic_dep = round(plastic_cost * plastic_dep_rate, 2)
    consumables_ded = 0.0 if consumables_cover else consumables_cost
    total_deductible = round(compulsory_deductible_inr + voluntary_deductible_inr, 2)

    if metal_dep > 0:
        deductions.append(
            {
                "reason": f"Metal Parts Depreciation ({metal_dep_rate * 100:.0f}% for {vehicle_age_years:.1f} yr vehicle)",
                "amount_inr": metal_dep,
                "explanation": "IRDAI IMT age-based depreciation applies without Zero-Depreciation cover.",
            }
        )
    if plastic_dep > 0:
        deductions.append(
            {
                "reason": "Plastic / Rubber / Nylon Parts Depreciation (50%)",
                "amount_inr": plastic_dep,
                "explanation": "Bumpers, headlamp housings, and rubber parts face 50% deduction without Zero-Dep.",
            }
        )
    if consumables_ded > 0:
        deductions.append(
            {
                "reason": "Workshop Consumables (Oil, Coolant, Nuts/Bolts)",
                "amount_inr": consumables_ded,
                "explanation": "Excluded unless Consumables Cover add-on is present.",
            }
        )
    if total_deductible > 0:
        deductions.append(
            {
                "reason": "Compulsory + Voluntary Deductible",
                "amount_inr": total_deductible,
                "explanation": f"Compulsory ₹{compulsory_deductible_inr:,.0f} + Voluntary ₹{voluntary_deductible_inr:,.0f}.",
            }
        )

    total_deductions = round(metal_dep + plastic_dep + consumables_ded + total_deductible, 2)
    insurer_pays = round(min(idv_inr, max(0.0, total_repair_estimate_inr - total_deductions)), 2)
    user_oop = round(total_repair_estimate_inr - insurer_pays, 2)
    oop_pct = round((user_oop / total_repair_estimate_inr) * 100.0, 1)

    if vehicle_type == "ev":
        warnings.append(
            "EV Reminder: Battery pack replacement costs 35–45% of vehicle price — verify EV Battery & Charger Protect endorsement."
        )
    if not zero_depreciation and vehicle_age_years <= 5:
        warnings.append(
            f"Adding Zero-Depreciation would have saved you ₹{metal_dep + plastic_dep:,.0f} on this single claim."
        )

    shock_level = (
        "HIGH_SHOCK" if oop_pct >= 25 else ("MODERATE_LEAKAGE" if oop_pct >= 10 else "CLEAN_PROTECTION")
    )
    return {
        "scenario": scenario,
        "vehicle_type": vehicle_type,
        "total_repair_estimate_inr": round(total_repair_estimate_inr, 2),
        "insurer_pays_inr": insurer_pays,
        "user_out_of_pocket_inr": user_oop,
        "out_of_pocket_pct": oop_pct,
        "shock_level": shock_level,
        "deduction_breakdown": deductions,
        "actionable_warnings": warnings,
        "plain_english_summary": (
            f"On a ₹{total_repair_estimate_inr:,.0f} workshop bill, insurer pays ₹{insurer_pays:,.0f} "
            f"and you pay ₹{user_oop:,.0f} ({oop_pct}%)."
        ),
    }
