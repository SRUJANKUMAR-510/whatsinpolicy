"""Pure-Python Deterministic Life / LIC / Endowment / ULIP Exit & Hold Analyzer.

Answers the #1 Indian policyholder question: "Am I losing money in this endowment/ULIP
plan — should I Cancel (30-Day Free-Look), Surrender (IRDAI 2024 Year-1+ SSV),
Convert to Reduced Paid-Up, or Hold to Maturity?"

Uses pure Python bisection IRR solver (zero numpy/scipy dependency, exact to 1e-6).
"""

from __future__ import annotations

from typing import Any


def compute_annual_irr(cashflows: list[float]) -> float:
    """Compute annual Internal Rate of Return (as percentage) for equally-spaced yearly cashflows."""
    # Cashflows: negative = premium paid, positive = payout received
    def npv(rate: float) -> float:
        total = 0.0
        for t, cf in enumerate(cashflows):
            total += cf / ((1.0 + rate) ** t)
        return total

    low, high = -0.95, 1.50
    f_low, f_high = npv(low), npv(high)
    if f_low * f_high > 0:
        return 0.0

    for _ in range(100):
        mid = (low + high) / 2.0
        f_mid = npv(mid)
        if abs(f_mid) < 1e-7:
            return round(mid * 100.0, 2)
        if f_low * f_mid < 0:
            high = mid
        else:
            low = mid
            f_low = f_mid
    return round(((low + high) / 2.0) * 100.0, 2)


def _future_value_annuity_due(annual_payment: float, annual_rate_pct: float, years: int) -> float:
    """Future value of investing `annual_payment` at start of each year for `years`."""
    if years <= 0 or annual_payment <= 0:
        return 0.0
    r = annual_rate_pct / 100.0
    if r == 0:
        return annual_payment * years
    return annual_payment * (((1.0 + r) ** years - 1.0) / r) * (1.0 + r)


def analyze_endowment_exit(
    *,
    plan_name: str,
    annual_premium_inr: float,
    premium_paying_term_years: int,
    policy_term_years: int,
    years_already_paid: int,
    expected_maturity_payout_inr: float,
    policy_age_days: int | None = None,
    quoted_surrender_value_inr: float | None = None,
    alternative_investment_cagr_pct: float = 11.0,
) -> dict[str, Any]:
    """Compare Full-Term IRR, 30-Day Free-Look, Surrender + Reinvest, Reduced Paid-Up, and Hold."""
    # 1. Full-policy IRR from Year 0
    full_cfs = [0.0] * (policy_term_years + 1)
    for yr in range(premium_paying_term_years):
        full_cfs[yr] -= annual_premium_inr
    full_cfs[policy_term_years] += expected_maturity_payout_inr
    full_policy_irr_pct = compute_annual_irr(full_cfs)

    total_premium_committed = round(annual_premium_inr * premium_paying_term_years, 2)
    total_paid_so_far = round(annual_premium_inr * years_already_paid, 2)
    remaining_payment_years = max(0, premium_paying_term_years - years_already_paid)
    remaining_term_years = max(1, policy_term_years - years_already_paid)

    # 2. Check IRDAI 2024 Universal 30-Day Free-Look Window
    if policy_age_days is not None and policy_age_days <= 30:
        estimated_refund = round(annual_premium_inr * 0.97, 2)
        return {
            "plan_name": plan_name,
            "decision": "FREE_LOOK_CANCEL",
            "headline": "30-Day IRDAI Free-Look Window Active — You Can Exit With ~97% Refund!",
            "full_policy_irr_pct": full_policy_irr_pct,
            "estimated_free_look_refund_inr": estimated_refund,
            "section_45_incontestability_active": False,
            "reasoning": [
                f"Policy is only {policy_age_days} days old (within IRDAI's mandatory 30-day Free-Look period).",
                f"Full-term projected IRR is {full_policy_irr_pct:.2f}% p.a. vs {alternative_investment_cagr_pct:.1f}% long-term index benchmark.",
                "Insurer must refund premium (minus nominal pro-rata risk, medical & stamp duty) within 7 days of written request.",
            ],
            "comparison_table": {
                "hold_to_maturity_value_inr": round(expected_maturity_payout_inr, 2),
                "free_look_refund_inr": estimated_refund,
                "reinvest_all_premiums_fv_inr": round(
                    _future_value_annuity_due(
                        annual_premium_inr,
                        alternative_investment_cagr_pct,
                        premium_paying_term_years,
                    )
                    * (
                        (1 + alternative_investment_cagr_pct / 100.0)
                        ** max(0, policy_term_years - premium_paying_term_years)
                    ),
                    2,
                ),
            },
        }

    # 3. Estimate Surrender Value under IRDAI June 2024 Year-1+ SSV Rules if not provided
    if quoted_surrender_value_inr is not None:
        surrender_value = round(quoted_surrender_value_inr, 2)
        surrender_source = "user_quoted"
    else:
        if years_already_paid == 0:
            surrender_value = 0.0
        elif years_already_paid == 1:
            # IRDAI June 2024 Special Surrender Value after Year 1 (~30–40% of paid premium)
            surrender_value = round(total_paid_so_far * 0.35, 2)
        elif years_already_paid == 2:
            surrender_value = round(total_paid_so_far * 0.45, 2)
        elif years_already_paid <= 4:
            surrender_value = round(total_paid_so_far * 0.55, 2)
        else:
            progress = min(0.85, 0.55 + (years_already_paid - 4) * 0.04)
            surrender_value = round(total_paid_so_far * progress, 2)
        surrender_source = "estimated_irdai_2024_ssv"

    # 4. Option A: Continue Paying to Maturity
    option_hold_maturity_fv = round(expected_maturity_payout_inr, 2)

    # 5. Option B: Surrender Now & Invest (Surrender Value + Future Saved Premiums) at Alternative CAGR
    r_alt = alternative_investment_cagr_pct / 100.0
    fv_surrender_lumpsum = surrender_value * ((1.0 + r_alt) ** remaining_term_years)
    fv_future_premiums_end_of_ppt = _future_value_annuity_due(
        annual_premium_inr, alternative_investment_cagr_pct, remaining_payment_years
    )
    post_ppt_growth_years = max(0, remaining_term_years - remaining_payment_years)
    fv_future_premiums_at_maturity = fv_future_premiums_end_of_ppt * (
        (1.0 + r_alt) ** post_ppt_growth_years
    )
    option_surrender_reinvest_fv = round(fv_surrender_lumpsum + fv_future_premiums_at_maturity, 2)

    # 6. Option C: Convert to Reduced Paid-Up (stop paying, let proportionate maturity sit, invest future premiums)
    paid_up_ratio = min(1.0, years_already_paid / max(1, premium_paying_term_years))
    reduced_paid_up_maturity = round(expected_maturity_payout_inr * paid_up_ratio * 0.88, 2)
    option_paid_up_plus_invest_fv = round(
        reduced_paid_up_maturity + fv_future_premiums_at_maturity, 2
    )

    # 7. Marginal IRR of continuing from today (ignoring sunk cost)
    marginal_cfs = [0.0] * (remaining_term_years + 1)
    marginal_cfs[0] -= surrender_value
    for yr in range(remaining_payment_years):
        marginal_cfs[yr] -= annual_premium_inr
    marginal_cfs[remaining_term_years] += expected_maturity_payout_inr
    marginal_continue_irr_pct = compute_annual_irr(marginal_cfs)

    best_fv = max(
        option_hold_maturity_fv, option_surrender_reinvest_fv, option_paid_up_plus_invest_fv
    )
    if option_surrender_reinvest_fv == best_fv and option_surrender_reinvest_fv > option_hold_maturity_fv * 1.05:
        decision = "SURRENDER_AND_REINVEST"
        headline = (
            f"Surrendering & Reinvesting Beats Holding by ₹{option_surrender_reinvest_fv - option_hold_maturity_fv:,.0f}"
        )
    elif option_paid_up_plus_invest_fv == best_fv and remaining_payment_years > 0:
        decision = "CONVERT_TO_PAID_UP"
        headline = (
            f"Make Policy Reduced Paid-Up & Redirect Future Premiums (+₹{option_paid_up_plus_invest_fv - option_hold_maturity_fv:,.0f})"
        )
    else:
        decision = "HOLD_TO_MATURITY"
        headline = (
            f"Hold to Maturity — Remaining Marginal Return ({marginal_continue_irr_pct:.2f}%) Beats Exiting Late"
        )

    section_45_active = years_already_paid >= 3
    return {
        "plan_name": plan_name,
        "decision": decision,
        "headline": headline,
        "full_policy_irr_pct": full_policy_irr_pct,
        "marginal_continue_irr_pct": marginal_continue_irr_pct,
        "total_premium_committed_inr": total_premium_committed,
        "total_paid_so_far_inr": total_paid_so_far,
        "surrender_value_used_inr": surrender_value,
        "surrender_value_source": surrender_source,
        "section_45_incontestability_active": section_45_active,
        "section_45_note": (
            "Section 45 Active (3+ years completed): Insurer cannot contest life claim on any ground."
            if section_45_active
            else "Policy under 3 years old: Ensure all proposal health/income disclosures are 100% accurate."
        ),
        "comparison_table": {
            "option_a_continue_to_maturity_inr": option_hold_maturity_fv,
            "option_b_surrender_and_reinvest_inr": option_surrender_reinvest_fv,
            "option_c_reduced_paid_up_plus_reinvest_inr": option_paid_up_plus_invest_fv,
            "reduced_paid_up_policy_maturity_component_inr": reduced_paid_up_maturity,
            "alternative_cagr_assumed_pct": alternative_investment_cagr_pct,
        },
        "reasoning": [
            f"Full-term IRR of this policy is {full_policy_irr_pct:.2f}% p.a. (traditional Indian endowments average 4.5%–5.8%).",
            f"Looking forward without sunk-cost bias, continuing from today yields {marginal_continue_irr_pct:.2f}% p.a. on remaining cashflows.",
            f"Under IRDAI June 2024 rules, Special Surrender Value is available after completing 1 full policy year (estimated/quoted: ₹{surrender_value:,.0f}).",
            "Before exiting any life policy, ensure you first secure an independent Pure Term Life plan if you have financial dependents.",
        ],
    }
