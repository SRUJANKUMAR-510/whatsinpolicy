"""Pure-Python Deterministic Top-10 Diverse-Insurer Recommender & Insurer Analytics Engine.

Strictly commission-free & IRDAI Safe-Harbor compliant:
- Estimates indicative annual premium bands from public brochure parameters (NOT binding quotes).
- Guarantees insurer diversity (max 1 top plan per insurer -> up to 10 distinct insurers).
- Attaches full IRDAI Annual Report + NL-37 analytics side-view for every insurer
  (Count CSR vs Amount Settlement Ratio, Denial Rate, Complaints/10k, ICR, Solvency, YoY trends).
"""

from __future__ import annotations

from typing import Any

from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo


def _estimate_health_premium(
    plan: dict[str, Any],
    *,
    age: int,
    family_size: int,
    covers_seniors_60plus: bool,
    city_tier: str,
    target_si_lakhs: int,
    pre_existing_conditions: list[str],
) -> tuple[int, int]:
    """Deterministic indicative annual premium range (low, high) in INR."""
    base = float(plan.get("indicative_annual_premium_10l_age30_metro", 12500))

    # Age factor
    if age <= 25:
        age_mult = 0.85
    elif age <= 35:
        age_mult = 1.0
    elif age <= 45:
        age_mult = 1.38
    elif age <= 55:
        age_mult = 1.95
    elif age <= 65:
        age_mult = 2.85
    else:
        age_mult = 3.80

    # Family floater scaling
    family_mult = 1.0 + max(0, family_size - 1) * 0.42
    if covers_seniors_60plus and age < 60:
        family_mult += 1.25

    # Sum Insured scaling (non-linear — doubling SI adds ~35-45% premium, not 100%)
    si_ratio = max(5, target_si_lakhs) / 10.0
    si_mult = si_ratio**0.55

    # City zone multiplier
    tier_mult = {"metro": 1.0, "tier1": 0.90, "tier2": 0.82}.get(city_tier, 1.0)

    # PED underwriting loading
    active_peds = [c for c in pre_existing_conditions if c != "none"]
    ped_mult = 1.0 + min(0.30, len(active_peds) * 0.08)

    est = base * age_mult * family_mult * si_mult * tier_mult * ped_mult
    low = int(round((est * 0.92) / 100.0) * 100)
    high = int(round((est * 1.12) / 100.0) * 100)
    return max(4000, low), max(5000, high)


def _estimate_motor_premium(
    plan: dict[str, Any],
    *,
    vehicle_type: str,
    idv_inr: int,
    ncb_pct: int,
    wants_zero_dep: bool,
    wants_engine_protect: bool,
    wants_rti: bool,
) -> tuple[int, int]:
    rate_pct = float(plan.get("indicative_annual_premium_base_rate_pct_idv", 2.2))
    if vehicle_type == "two_wheeler":
        rate_pct *= 0.85
        tp_statutory = 750
    elif vehicle_type == "ev":
        rate_pct *= 0.92  # IRDAI 15% TP discount on EVs
        tp_statutory = 2900
    else:
        tp_statutory = 3416

    od_base = idv_inr * (rate_pct / 100.0)
    od_after_ncb = od_base * (1.0 - min(50, max(0, ncb_pct)) / 100.0)
    addons = 0.0
    if wants_zero_dep:
        addons += idv_inr * 0.0045
    if wants_engine_protect:
        addons += idv_inr * 0.0020
    if wants_rti:
        addons += idv_inr * 0.0025

    subtotal = (od_after_ncb + addons + tp_statutory) * 1.18  # incl 18% GST
    low = int(round((subtotal * 0.92) / 100.0) * 100)
    high = int(round((subtotal * 1.10) / 100.0) * 100)
    return max(1200, low), max(1600, high)


def _estimate_term_premium(
    plan: dict[str, Any],
    *,
    age: int,
    cover_crores: float,
    is_smoker: bool,
) -> tuple[int, int]:
    base = float(plan.get("indicative_annual_premium_1cr_age30_nonsmoker", 12000))
    age_mult = max(0.75, 1.0 + (age - 30) * 0.055) if age >= 30 else max(0.70, 1.0 - (30 - age) * 0.025)
    smoker_mult = 1.48 if is_smoker else 1.0
    cover_mult = max(0.35, cover_crores**0.92)
    est = base * age_mult * smoker_mult * cover_mult
    low = int(round((est * 0.93) / 100.0) * 100)
    high = int(round((est * 1.10) / 100.0) * 100)
    return max(4500, low), max(5500, high)


def _estimate_home_premium(
    plan: dict[str, Any],
    *,
    ownership: str,
    rebuild_value_inr: int,
    contents_value_inr: int,
    flood_or_quake_zone: bool,
) -> tuple[int, int]:
    rate_per_lakh = float(plan.get("indicative_annual_premium_per_lakh_inr", 58))
    insured_lakhs = (
        (rebuild_value_inr + contents_value_inr) / 100000.0
        if ownership == "owner"
        else contents_value_inr / 100000.0
    )
    zone_mult = 1.12 if flood_or_quake_zone else 1.0
    est = insured_lakhs * rate_per_lakh * zone_mult * 1.18
    low = int(round((est * 0.90) / 50.0) * 50)
    high = int(round((est * 1.12) / 50.0) * 50)
    return max(600, low), max(900, high)


def _estimate_travel_premium(
    plan: dict[str, Any],
    *,
    destination_region: str,
    trip_days: int,
    traveller_age: int,
    travellers_count: int,
    wants_ped_cover: bool,
) -> tuple[int, int]:
    base_7d = float(plan.get("indicative_7day_premium_usd100k_age30", 1250))
    region_mult = {
        "us_canada": 1.65,
        "schengen_europe": 1.15,
        "asia_middle_east": 0.78,
        "worldwide": 1.45,
        "domestic": 0.35,
    }.get(destination_region, 1.15)
    duration_mult = max(0.65, (max(1, trip_days) / 7.0) ** 0.78)
    age_mult = 1.0 if traveller_age <= 40 else (1.45 if traveller_age <= 60 else 2.40)
    ped_mult = 1.25 if wants_ped_cover else 1.0
    est = base_7d * region_mult * duration_mult * age_mult * ped_mult * max(1, travellers_count)
    low = int(round((est * 0.90) / 50.0) * 50)
    high = int(round((est * 1.14) / 50.0) * 50)
    return max(350, low), max(500, high)


def _estimate_jewellery_premium(
    plan: dict[str, Any],
    *,
    jewellery_value_inr: int,
    worn_outside_home: bool,
    international_travel_needed: bool,
) -> tuple[int, int]:
    rate_pct = float(plan.get("indicative_annual_rate_pct_value", 0.95))
    scope_mult = 1.0 if worn_outside_home else 0.72
    if international_travel_needed:
        scope_mult *= 1.22
    est = jewellery_value_inr * (rate_pct / 100.0) * scope_mult * 1.18
    low = int(round((est * 0.90) / 100.0) * 100)
    high = int(round((est * 1.15) / 100.0) * 100)
    return max(800, low), max(1100, high)


def recommend_policies(
    payload: dict[str, Any],
    repo: LakehouseRepository | None = None,
) -> dict[str, Any]:
    """Rank up to Top 10 diverse-insurer plans with embedded IRDAI analytics & budget fit."""
    repo = repo or get_lakehouse_repo()
    category = payload["category"]
    top_n = int(payload.get("top_n", 10))
    budget = int(payload.get("annual_budget_inr", 20000))

    plans = repo.list_plans(category=category)
    scored_results: list[dict[str, Any]] = []
    seen_insurers: set[str] = set()

    # Smart actuarial recommendations to display alongside the Top 10 list
    actuarial_guidance: list[str] = []
    if category == "health":
        if payload.get("covers_seniors_60plus") and payload.get("age", 30) < 55:
            actuarial_guidance.append(
                "Pro Tip: Keep Senior Parents (60+) on a SEPARATE Senior policy instead of your family floater — floater premiums are priced on the oldest member's age."
            )
        if payload.get("existing_corporate_cover_lakhs", 0) > 0:
            actuarial_guidance.append(
                f"You already have ₹{payload['existing_corporate_cover_lakhs']}L corporate cover — consider pairing with a ₹15L–₹25L deductible-matched Personal Super Top-Up or standalone Base plan."
            )
        if payload.get("city_tier") == "metro" and payload.get("target_sum_insured_lakhs", 10) < 10:
            actuarial_guidance.append(
                "Metro Medical Inflation Alert: Target at least ₹10L–₹15L cover in metros where a single ICU/surgery bill often crosses ₹7L–₹12L."
            )
    elif category == "term_life":
        recommended_cover_inr = (
            payload.get("annual_income_inr", 1200000) * 12 + payload.get("existing_loans_inr", 0)
        )
        recommended_crores = round(max(0.5, recommended_cover_inr / 10000000.0), 2)
        cover_crores = float(payload.get("target_cover_crores") or recommended_crores)
        actuarial_guidance.append(
            f"Recommended Pure Term Cover: ~₹{recommended_crores:.2f} Cr (12× annual income + existing loans). Never mix Term Life with Return-of-Premium or Endowment riders."
        )
        if payload.get("dependents_count", 1) == 0 and payload.get("existing_loans_inr", 0) == 0:
            actuarial_guidance.append(
                "Zero Dependents Check: If nobody depends on your income and you have no co-signed loans, you may not need Term Life yet — prioritize Health Insurance first."
            )
    elif category == "motor":
        if payload.get("flood_prone_city"):
            actuarial_guidance.append(
                "Monsoon Safety: Always include Engine / Hydrostatic Lock Protect in flood-prone Indian cities."
            )
        if payload.get("vehicle_type") == "ev":
            actuarial_guidance.append(
                "EV Specific: Confirm explicit EV Battery & Charger Protect endorsement (battery accounts for ~40% of vehicle cost)."
            )
    elif category == "home":
        actuarial_guidance.append(
            "Always pick IRDAI-standard Bharat Griha Raksha (BGR) — it carries a mandatory Waiver of Under-Insurance so partial claims aren't cut."
        )
    elif category == "travel":
        region = str(payload.get("destination_region", "schengen_europe"))
        if region == "schengen_europe":
            actuarial_guidance.append(
                "Schengen Visa Mandate: Minimum €30,000 (~$35K–$50K) medical + repatriation cover required with zero sub-limit exceptions."
            )
        elif region == "us_canada":
            actuarial_guidance.append(
                "US/Canada Healthcare Alert: Target at least $250,000–$500,000 medical cover — a single US ER/hospital stay can exceed $50,000."
            )
        actuarial_guidance.append(
            "Baggage Trap Warning: Standard travel baggage cover imposes tiny single-item caps — never pack uninsured gold or luxury jewellery in checked bags."
        )
    elif category == "jewellery":
        actuarial_guidance.append(
            "Critical Distinction: Standard Bharat Griha Raksha covers gold ONLY inside home premises. If worn at weddings or carried during travel, choose an All-Risk / Worldwide Valuables plan."
        )
        actuarial_guidance.append(
            "Valuation Rule: Many insurers waive a formal valuation certificate up to ₹5 Lakh total (with no single item > ₹1 Lakh); always keep hallmark invoices & photos."
        )

    for plan in plans:
        ins_id = plan["insurer_id"]
        if ins_id in seen_insurers:
            continue
        insurer = repo.get_insurer(ins_id)
        if not insurer:
            continue

        trust_score = float(insurer["derived_analytics"]["composite_trust_score"])
        clause_score = 72.0
        match_reasons: list[str] = []

        if category == "health":
            est_low, est_high = _estimate_health_premium(
                plan,
                age=int(payload.get("age", 30)),
                family_size=int(payload.get("family_size", 1)),
                covers_seniors_60plus=bool(payload.get("covers_seniors_60plus", False)),
                city_tier=str(payload.get("city_tier", "metro")),
                target_si_lakhs=int(payload.get("target_sum_insured_lakhs", 10)),
                pre_existing_conditions=list(payload.get("pre_existing_conditions", ["none"])),
            )
            if plan.get("room_rent_limit") == "no_limit":
                clause_score += 12
                match_reasons.append("Zero room-rent cap")
            if plan.get("copay_pct", 0) == 0:
                clause_score += 6
            if payload.get("wants_consumables_cover") and plan.get("consumables_covered"):
                clause_score += 8
                match_reasons.append("Consumables covered")
            elif payload.get("wants_consumables_cover") and not plan.get("consumables_covered"):
                clause_score -= 10
            if plan.get("ped_waiting_months", 36) <= 24:
                clause_score += 5
                match_reasons.append(f"Shorter {plan['ped_waiting_months']}m PED wait")
            if payload.get("covers_seniors_60plus") and not plan.get("senior_friendly", True):
                clause_score -= 15
        elif category == "motor":
            est_low, est_high = _estimate_motor_premium(
                plan,
                vehicle_type=str(payload.get("vehicle_type", "car")),
                idv_inr=int(payload.get("idv_inr", 700000)),
                ncb_pct=int(payload.get("ncb_pct", 20)),
                wants_zero_dep=bool(payload.get("wants_zero_dep", True)),
                wants_engine_protect=bool(payload.get("wants_engine_protect", True)),
                wants_rti=bool(payload.get("wants_rti", False)),
            )
            if payload.get("wants_zero_dep") and plan.get("zero_dep_available"):
                clause_score += 10
                match_reasons.append("Zero-Dep available")
            if payload.get("wants_engine_protect") and plan.get("engine_hydrostatic_protect"):
                clause_score += 10
                match_reasons.append("Engine/Hydrostatic Protect")
            if payload.get("vehicle_type") == "ev":
                if plan.get("ev_battery_protect"):
                    clause_score += 10
                    match_reasons.append("EV Battery Protect")
                else:
                    clause_score -= 14
            if plan.get("consumables_covered"):
                clause_score += 4
        elif category == "term_life":
            recommended_crores = round(
                max(
                    0.5,
                    (
                        int(payload.get("annual_income_inr", 1200000)) * 12
                        + int(payload.get("existing_loans_inr", 0))
                    )
                    / 10000000.0,
                ),
                2,
            )
            cover_crores = float(payload.get("target_cover_crores") or recommended_crores)
            est_low, est_high = _estimate_term_premium(
                plan,
                age=int(payload.get("age", 30)),
                cover_crores=cover_crores,
                is_smoker=bool(payload.get("is_smoker", False)),
            )
            if plan.get("terminal_illness_built_in"):
                clause_score += 8
                match_reasons.append("Built-in Terminal Illness")
            if plan.get("special_exit_value"):
                clause_score += 7
                match_reasons.append("Zero-cost Special Exit Value")
            if plan.get("critical_illness_rider"):
                clause_score += 5
        elif category == "home":
            est_low, est_high = _estimate_home_premium(
                plan,
                ownership=str(payload.get("ownership", "owner")),
                rebuild_value_inr=int(payload.get("rebuild_value_inr", 5000000)),
                contents_value_inr=int(payload.get("contents_value_inr", 1000000)),
                flood_or_quake_zone=bool(payload.get("flood_or_quake_zone", True)),
            )
            if plan.get("waiver_of_underinsurance"):
                clause_score += 16
                match_reasons.append("Waiver of Under-Insurance (BGR)")
        elif category == "travel":
            est_low, est_high = _estimate_travel_premium(
                plan,
                destination_region=str(payload.get("destination_region", "schengen_europe")),
                trip_days=int(payload.get("trip_days", 7)),
                traveller_age=int(payload.get("traveller_age", 30)),
                travellers_count=int(payload.get("travellers_count", 1)),
                wants_ped_cover=bool(payload.get("wants_ped_cover", False)),
            )
            if plan.get("schengen_compliant"):
                clause_score += 8
                match_reasons.append("Schengen / Global Visa Compliant")
            if payload.get("wants_ped_cover") and plan.get("ped_life_threatening_covered"):
                clause_score += 10
                match_reasons.append("PED Life-Threatening Emergency Covered")
            elif payload.get("wants_ped_cover") and not plan.get("ped_life_threatening_covered"):
                clause_score -= 14
            if payload.get("wants_adventure_sports") and plan.get("adventure_sports_addon"):
                clause_score += 6
                match_reasons.append("Adventure Sports Covered")
        else:  # jewellery
            est_low, est_high = _estimate_jewellery_premium(
                plan,
                jewellery_value_inr=int(payload.get("jewellery_value_inr", 500000)),
                worn_outside_home=bool(payload.get("worn_outside_home", True)),
                international_travel_needed=bool(payload.get("international_travel_needed", False)),
            )
            if payload.get("worn_outside_home") and plan.get("all_risk_outside_home"):
                clause_score += 14
                match_reasons.append("All-Risk Worn Outside Home")
            elif payload.get("worn_outside_home") and not plan.get("all_risk_outside_home"):
                clause_score -= 18
            if payload.get("international_travel_needed") and plan.get("worldwide_travel_extension"):
                clause_score += 8
                match_reasons.append("Worldwide Travel Extension")
            elif payload.get("international_travel_needed") and not plan.get("worldwide_travel_extension"):
                clause_score -= 10

        clause_score = max(30.0, min(100.0, clause_score))

        # Budget fit score (0-100)
        est_mid = (est_low + est_high) / 2.0
        if est_mid <= budget:
            budget_status = "WITHIN_BUDGET"
            budget_score = 100.0
        elif est_low <= budget * 1.15:
            budget_status = "SLIGHT_STRETCH"
            budget_score = 78.0
        else:
            budget_status = "ABOVE_BUDGET"
            overshoot = min(1.0, (est_mid - budget) / max(budget, 1.0))
            budget_score = max(35.0, 75.0 - overshoot * 45.0)

        # Weighted transparent composite match score:
        # 45% Clause Quality + 35% IRDAI Insurer Track Record + 20% Budget Fit
        overall_match = round(clause_score * 0.45 + trust_score * 0.35 + budget_score * 0.20, 1)

        seen_insurers.add(ins_id)
        scored_results.append(
            {
                "plan_id": plan["plan_id"],
                "plan_name": plan["plan_name"],
                "uin": plan["uin"],
                "insurer_id": ins_id,
                "insurer_name": insurer["display_name"],
                "insurer_short_name": insurer["short_name"],
                "overall_match_score": overall_match,
                "score_breakdown": {
                    "clause_quality_score": round(clause_score, 1),
                    "irdai_insurer_trust_score": trust_score,
                    "budget_fit_score": round(budget_score, 1),
                },
                "indicative_annual_premium_inr": {
                    "low": est_low,
                    "high": est_high,
                    "budget_status": budget_status,
                },
                "match_highlights": match_reasons,
                "key_pros": plan.get("key_pros", []),
                "key_watchouts": plan.get("key_watchouts", []),
                "cis_clause_ref": plan.get("cis_clause_ref", ""),
                "cis_verified_date": plan.get("cis_verified_date", "2026-12-01"),
                "riders_to_verify_at_checkout": plan.get("riders_to_verify_at_checkout", []),
                "confirm_endpoint": "/api/v1/decision/confirm",
                "insurer_analytics_snapshot": {
                    "claim_settlement_ratio_count_pct": insurer["metrics"][
                        "claim_settlement_ratio_count_pct"
                    ],
                    "amount_settlement_ratio_pct": insurer["metrics"][
                        "amount_settlement_ratio_pct"
                    ],
                    "repudiation_denial_rate_pct": insurer["metrics"][
                        "repudiation_denial_rate_pct"
                    ],
                    "complaints_per_10k_claims": insurer["metrics"]["complaints_per_10k_claims"],
                    "incurred_claim_ratio_pct": insurer["metrics"].get("incurred_claim_ratio_pct"),
                    "solvency_ratio": insurer["metrics"]["solvency_ratio"],
                    "settlement_within_30d_pct": insurer["metrics"]["settlement_within_30d_pct"],
                    "trust_tier": insurer["derived_analytics"]["trust_tier"],
                    "peer_percentile": insurer["derived_analytics"]["peer_percentile"],
                    "analytics_sideview_endpoint": f"/api/v1/insurers/{ins_id}/analytics",
                },
            }
        )

    scored_results.sort(key=lambda r: r["overall_match_score"], reverse=True)
    ranked = scored_results[:top_n]
    for idx, item in enumerate(ranked, start=1):
        item["rank"] = idx

    return {
        "category": category,
        "zero_pii_guarantee": "No phone number, email, name, or login collected. Zero affiliate links or commissions.",
        "data_source": repo.backend_source,
        "total_distinct_insurers_ranked": len(ranked),
        "actuarial_guidance": actuarial_guidance,
        "relevant_court_rulings": repo.list_court_rulings(category=category)[:3],
        "recommendations": ranked,
        "disclaimer": (
            "Indicative public CIS & IRDAI NL-37 educational ranking only. Not a binding insurer quote or IRDAI solicitation."
        ),
    }


def get_insurer_analytics_sideview(
    insurer_id: str,
    repo: LakehouseRepository | None = None,
) -> dict[str, Any] | None:
    """Return full Insurer Analytics Side-View (HDFC ERGO, ICICI Lombard, Kotak, LIC, etc.)."""
    repo = repo or get_lakehouse_repo()
    insurer = repo.get_insurer(insurer_id)
    if not insurer:
        return None

    segment_group = "life" if insurer["segment"] == "life" else "non_life"
    peers = repo.list_insurers(segment=segment_group)
    peer_avg_csr = round(
        sum(p["metrics"]["claim_settlement_ratio_count_pct"] for p in peers) / max(len(peers), 1),
        2,
    )
    peer_avg_asr = round(
        sum(p["metrics"]["amount_settlement_ratio_pct"] for p in peers) / max(len(peers), 1),
        2,
    )
    peer_avg_complaints = round(
        sum(p["metrics"]["complaints_per_10k_claims"] for p in peers) / max(len(peers), 1),
        2,
    )
    peer_avg_denial = round(
        sum(p["metrics"]["repudiation_denial_rate_pct"] for p in peers) / max(len(peers), 1),
        2,
    )

    # Plans offered by this insurer in our public CIS catalog
    insurer_plans = [
        {
            "plan_id": p["plan_id"],
            "plan_name": p["plan_name"],
            "category": p["category"],
            "uin": p["uin"],
        }
        for p in repo.list_plans()
        if p["insurer_id"] == insurer["insurer_id"]
    ]

    return {
        "insurer_id": insurer["insurer_id"],
        "display_name": insurer["display_name"],
        "short_name": insurer["short_name"],
        "segment": insurer["segment"],
        "ownership": insurer["ownership"],
        "irdai_reg_no": insurer["irdai_reg_no"],
        "categories_served": insurer["categories_served"],
        "data_source": insurer.get("data_source", repo.backend_source),
        "current_metrics_fy24_25": insurer["metrics"],
        "derived_analytics": insurer["derived_analytics"],
        "peer_benchmarks": {
            "segment_compared": segment_group,
            "peer_count": len(peers),
            "peer_avg_csr_count_pct": peer_avg_csr,
            "peer_avg_amount_settlement_pct": peer_avg_asr,
            "peer_avg_repudiation_denial_pct": peer_avg_denial,
            "peer_avg_complaints_per_10k": peer_avg_complaints,
        },
        "yoy_trend_3yr": insurer["yoy_history"],
        "top_denial_reasons": insurer["top_denial_reasons"],
        "strengths": insurer["strengths"],
        "watchouts": insurer["watchouts"],
        "indexed_public_plans": insurer_plans,
    }
