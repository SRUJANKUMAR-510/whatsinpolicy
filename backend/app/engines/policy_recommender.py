"""Pure-Python Deterministic Top-10+ Diverse-Insurer Recommender & Insurer Analytics Engine.

Strictly commission-free & IRDAI Safe-Harbor compliant:
- Incorporates full Indian IRDAI underwriting parameters across all 6 insurance categories
  (Health, Term Life, Motor & EV, Travel, Home BGR, Jewellery / Non-Living Assets).
- Evaluates Min–Max Annual Budget Range (`budget_min_inr` – `budget_max_inr`) so users can
  tweak cover, riders, and budget live across 10+ distinct insurers.
- Attaches full IRDAI Annual Report + NL-37 analytics side-view for every insurer.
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
    target_si_lakhs: float,
    pre_existing_conditions: list[str],
    occupation_risk: str = "desk_salaried",
    recent_surgeries_2yrs: bool = False,
    has_implants_or_stents: bool = False,
    is_smoker_or_tobacco: bool = False,
    alcohol_use: str = "none",
    bmi_category: str = "normal",
    wants_opd_cover: bool = False,
    wants_maternity_cover: bool = False,
    existing_cover_lakhs: float = 0.0,
) -> tuple[int, int]:
    """Deterministic indicative annual premium range (low, high) in INR."""
    base = float(plan.get("indicative_annual_premium_10l_age30_metro", 12500))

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

    family_mult = 1.0 + max(0, family_size - 1) * 0.42
    if covers_seniors_60plus and age < 60:
        family_mult += 1.25

    si_ratio = max(1.0, float(target_si_lakhs)) / 10.0
    si_mult = si_ratio**0.55

    # Accurate IRDAI Indian Health Insurance Zones (Zone 1/2/3 + backwards-compatible aliases)
    tier_mult = {
        "zone_1": 1.08,   # Delhi NCR, Mumbai MMR, Gujarat Metros
        "zone_2": 0.98,   # Bengaluru, Hyderabad, Chennai, Pune, Kolkata
        "zone_3": 0.84,   # Rest of India (Tier-2 / Tier-3)
        "metro": 1.0,
        "tier1": 0.90,
        "tier2": 0.82,
    }.get(city_tier, 1.0)
    occ_mult = {
        "desk_salaried": 1.0,
        "self_employed": 1.02,
        "field_travel": 1.06,
        "hazardous_industrial": 1.14,
    }.get(occupation_risk, 1.0)

    active_peds = [c for c in pre_existing_conditions if c != "none"]
    ped_mult = 1.0 + min(0.32, len(active_peds) * 0.08)
    if recent_surgeries_2yrs:
        ped_mult += 0.10
    if has_implants_or_stents:
        ped_mult += 0.14
    if is_smoker_or_tobacco:
        ped_mult += 0.12
    if alcohol_use == "regular":
        ped_mult += 0.10
    elif alcohol_use == "occasional":
        ped_mult += 0.03
    if bmi_category == "obese":
        ped_mult += 0.12
    elif bmi_category == "overweight":
        ped_mult += 0.04

    rider_mult = 1.0
    if wants_opd_cover:
        rider_mult += 0.14
    if wants_maternity_cover:
        rider_mult += 0.16

    est = base * age_mult * family_mult * si_mult * tier_mult * occ_mult * ped_mult * rider_mult
    if existing_cover_lakhs >= 10.0 and target_si_lakhs >= 20.0:
        est *= 0.88

    low = int(round((est * 0.92) / 100.0) * 100)
    high = int(round((est * 1.12) / 100.0) * 100)
    return max(2500, low), max(3500, high)


def _estimate_motor_premium(
    plan: dict[str, Any],
    *,
    vehicle_type: str,
    fuel_type: str,
    idv_inr: int,
    ncb_pct: int,
    rto_zone: str,
    policy_cover_type: str,
    claim_made_last_year: bool,
    wants_zero_dep: bool,
    wants_engine_protect: bool,
    wants_ev_battery_protect: bool,
    wants_rti: bool,
    wants_rsa: bool,
    wants_consumables: bool,
) -> tuple[int, int]:
    rate_pct = float(plan.get("indicative_annual_premium_base_rate_pct_idv", 2.2))
    if vehicle_type == "two_wheeler":
        rate_pct *= 0.85
        tp_statutory = 750
    elif vehicle_type == "ev" or fuel_type == "ev":
        rate_pct *= 0.92
        tp_statutory = 2900
    else:
        tp_statutory = 3416

    if rto_zone == "zone_b_rest":
        rate_pct *= 0.92

    effective_ncb = 0 if claim_made_last_year else min(50, max(0, ncb_pct))

    if policy_cover_type == "third_party_only":
        subtotal = tp_statutory * 1.18
        low = int(round((subtotal * 0.95) / 50.0) * 50)
        high = int(round((subtotal * 1.05) / 50.0) * 50)
        return max(850, low), max(1000, high)

    od_base = idv_inr * (rate_pct / 100.0)
    od_after_ncb = od_base * (1.0 - effective_ncb / 100.0)
    addons = 0.0
    if wants_zero_dep:
        addons += idv_inr * 0.0045
    if wants_engine_protect:
        addons += idv_inr * 0.0020
    if wants_ev_battery_protect or vehicle_type == "ev":
        addons += idv_inr * 0.0028
    if wants_rti:
        addons += idv_inr * 0.0025
    if wants_consumables:
        addons += idv_inr * 0.0012
    if wants_rsa:
        addons += 450.0

    tp_part = 0.0 if policy_cover_type == "own_damage_only" else tp_statutory
    subtotal = (od_after_ncb + addons + tp_part) * 1.18
    low = int(round((subtotal * 0.92) / 100.0) * 100)
    high = int(round((subtotal * 1.10) / 100.0) * 100)
    return max(1200, low), max(1600, high)


def _estimate_term_premium(
    plan: dict[str, Any],
    *,
    age: int,
    gender: str,
    cover_crores: float,
    is_smoker: bool,
    has_health_history: bool,
    cover_till_age: int,
    wants_ci_rider: bool,
    wants_adb_rider: bool,
    wants_waiver_of_premium: bool,
) -> tuple[int, int]:
    base = float(plan.get("indicative_annual_premium_1cr_age30_nonsmoker", 12000))
    age_mult = max(0.75, 1.0 + (age - 30) * 0.055) if age >= 30 else max(0.70, 1.0 - (30 - age) * 0.025)
    gender_mult = 0.87 if gender == "female" else 1.0
    smoker_mult = 1.48 if is_smoker else 1.0
    health_mult = 1.15 if has_health_history else 1.0
    term_years = max(15, cover_till_age - age)
    term_mult = 1.0 + max(0, term_years - 30) * 0.015
    cover_mult = max(0.35, cover_crores**0.92)
    rider_mult = 1.0
    if wants_ci_rider:
        rider_mult += 0.22
    if wants_adb_rider:
        rider_mult += 0.08
    if wants_waiver_of_premium:
        rider_mult += 0.06

    est = base * age_mult * gender_mult * smoker_mult * health_mult * term_mult * cover_mult * rider_mult
    low = int(round((est * 0.93) / 100.0) * 100)
    high = int(round((est * 1.10) / 100.0) * 100)
    return max(4200, low), max(5200, high)


def _estimate_home_premium(
    plan: dict[str, Any],
    *,
    ownership: str,
    rebuild_value_inr: int,
    contents_value_inr: int,
    flood_or_quake_zone: bool,
    tenure_years: int,
    wants_burglary_cover: bool,
    wants_alternate_accommodation: bool,
) -> tuple[int, int]:
    rate_per_lakh = float(plan.get("indicative_annual_premium_per_lakh_inr", 58))
    insured_lakhs = (
        (rebuild_value_inr + contents_value_inr) / 100000.0
        if ownership == "owner"
        else contents_value_inr / 100000.0
    )
    zone_mult = 1.12 if flood_or_quake_zone else 1.0
    addon_mult = 1.0 + (0.08 if wants_burglary_cover else 0.0) + (0.06 if wants_alternate_accommodation else 0.0)
    # Multi-year BGR discount (annualized)
    tenure_disc = 0.88 if tenure_years >= 5 else (0.94 if tenure_years >= 3 else 1.0)
    est = insured_lakhs * rate_per_lakh * zone_mult * addon_mult * tenure_disc * 1.18
    low = int(round((est * 0.90) / 50.0) * 50)
    high = int(round((est * 1.12) / 50.0) * 50)
    return max(600, low), max(900, high)


def _estimate_travel_premium(
    plan: dict[str, Any],
    *,
    destination_region: str,
    trip_type: str,
    trip_days: int,
    traveller_age: int,
    travellers_count: int,
    wants_ped_cover: bool,
    wants_adventure_sports: bool,
    wants_gadget_baggage_cover: bool,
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
    if trip_type == "business_multi_trip":
        duration_mult = max(duration_mult, 2.4)
    age_mult = 1.0 if traveller_age <= 40 else (1.45 if traveller_age <= 60 else 2.40)
    addon_mult = (
        (1.25 if wants_ped_cover else 1.0)
        * (1.15 if wants_adventure_sports else 1.0)
        * (1.10 if wants_gadget_baggage_cover else 1.0)
    )
    est = base_7d * region_mult * duration_mult * age_mult * addon_mult * max(1, travellers_count)
    low = int(round((est * 0.90) / 50.0) * 50)
    high = int(round((est * 1.14) / 50.0) * 50)
    return max(350, low), max(500, high)


def _estimate_valuables_misc_premium(
    plan: dict[str, Any],
    *,
    asset_subtype: str,
    payload: dict[str, Any],
) -> tuple[int, int]:
    """Deterministic IRDAI actuarial estimator across all 6 Valuables, Gadgets & Misc sub-assets."""
    declared_value = max(1000.0, float(payload.get("jewellery_value_inr", 500000)))

    if asset_subtype == "personal_cyber":
        base_5l = float(plan.get("indicative_annual_premium_5l_cyber", 2100))
        si_ratio = max(0.2, declared_value / 500000.0)
        si_mult = si_ratio**0.62
        scope_mult = 1.32 if payload.get("cyber_scope") == "family" else 1.0
        acct_mult = {"1_3": 1.0, "4_6": 1.06, "7_plus": 1.14}.get(
            str(payload.get("linked_accounts_band", "1_3")), 1.0
        )
        addon_mult = (
            (1.10 if payload.get("wants_social_extortion") else 1.0)
            * (1.08 if payload.get("wants_malware_bricking") else 1.0)
            * (1.05 if payload.get("wants_cyber_bullying_counseling") else 1.0)
            * (1.04 if payload.get("wants_ecommerce_fraud") else 1.0)
        )
        est = base_5l * si_mult * scope_mult * acct_mult * addon_mult
        low = int(round((est * 0.90) / 50.0) * 50)
        high = int(round((est * 1.15) / 50.0) * 50)
        return max(450, low), max(650, high)

    if asset_subtype == "pet":
        base_1l = float(plan.get("indicative_annual_premium_1l_pet", 5800))
        si_ratio = max(0.3, declared_value / 100000.0)
        si_mult = si_ratio**0.72
        age = float(payload.get("pet_age_years", 2.0))
        age_mult = 0.92 if age < 2 else (1.0 if age <= 5 else (1.28 if age <= 7 else 1.55))
        breed_mult = {"small": 0.90, "medium": 1.0, "large": 1.24}.get(
            str(payload.get("pet_breed_size", "medium")), 1.0
        )
        species_mult = 0.88 if payload.get("pet_species") == "cat" else 1.0
        med_mult = 1.15 if payload.get("pet_medical_history") == "prior_condition_surgery" else 1.0
        addon_mult = (
            (1.22 if payload.get("wants_pet_opd") else 1.0)
            * (1.10 if payload.get("wants_pet_liability") else 1.0)
            * (1.12 if payload.get("wants_pet_mortality") else 1.0)
            * (0.95 if payload.get("pet_microchipped") else 1.0)
        )
        est = base_1l * si_mult * age_mult * breed_mult * species_mult * med_mult * addon_mult
        low = int(round((est * 0.90) / 100.0) * 100)
        high = int(round((est * 1.15) / 100.0) * 100)
        return max(1500, low), max(2100, high)

    if asset_subtype == "gadgets_electronics":
        rate_pct = float(plan.get("indicative_annual_rate_pct_value", 3.6))
        dev_mult = {
            "laptop": 1.0,
            "smartphone_tablet": 1.22,
            "camera_lenses": 1.08,
            "drone_creator": 1.45,
            "multi_gadget": 0.95,
        }.get(str(payload.get("device_type", "laptop")), 1.0)
        age_dep_mult = {"0_6": 1.0, "6_12": 0.94, "12_24": 0.86, "24_plus": 0.78}.get(
            str(payload.get("device_age_months", "0_6")), 1.0
        )
        usage_mult = 1.28 if payload.get("gadget_usage_mode") == "commercial_freelance" else 1.0
        scope_mult = (
            (1.12 if payload.get("wants_liquid_accidental", True) else 0.88)
            * (1.14 if payload.get("wants_theft_outside", True) else 0.86)
            * (1.10 if payload.get("wants_post_warranty_breakdown") else 1.0)
            * (1.18 if payload.get("international_travel_needed", False) else 1.0)
        )
        est = declared_value * (rate_pct / 100.0) * dev_mult * age_dep_mult * usage_mult * scope_mult * 1.18
        low = int(round((est * 0.90) / 100.0) * 100)
        high = int(round((est * 1.15) / 100.0) * 100)
        return max(600, low), max(900, high)

    if asset_subtype == "bicycle_hobby":
        rate_pct = float(plan.get("indicative_annual_rate_pct_value", 2.9))
        hobby_mult = {
            "bicycle": 1.0,
            "ebike": 1.22,
            "musical_instrument": 0.95,
            "sports_gear": 1.05,
        }.get(str(payload.get("hobby_type", "bicycle")), 1.0)
        age_mult = {"under_1y": 1.0, "1_3y": 0.92, "3_plus": 0.84}.get(
            str(payload.get("asset_age_band", "under_1y")), 1.0
        )
        sec_mult = {"locked_indoors": 0.94, "gated_approved_lock": 1.0, "open_public_rack": 1.18}.get(
            str(payload.get("hobby_storage_security", "locked_indoors")), 1.0
        )
        scope_mult = (
            (1.10 if payload.get("worn_outside_home", True) else 0.82)
            * (1.12 if payload.get("wants_rider_liability", True) else 1.0)
            * (1.16 if payload.get("international_travel_needed", False) else 1.0)
        )
        est = declared_value * (rate_pct / 100.0) * hobby_mult * age_mult * sec_mult * scope_mult * 1.18
        low = int(round((est * 0.90) / 100.0) * 100)
        high = int(round((est * 1.15) / 100.0) * 100)
        return max(500, low), max(750, high)

    if asset_subtype == "art_antiques":
        rate_pct = float(plan.get("indicative_annual_rate_pct_value", 1.05))
        sec_mult = {"standard_lock": 1.12, "cctv_alarm": 0.96, "vault_guarded": 0.84}.get(
            str(payload.get("security_level", "cctv_alarm")), 1.0
        )
        occ_mult = {"primary_occupied": 1.0, "unoccupied_30d": 1.22, "private_gallery": 1.14}.get(
            str(payload.get("premises_occupancy", "primary_occupied")), 1.0
        )
        transit_mult = 1.25 if payload.get("wants_transit_exhibition") else 0.88
        burglary_mult = 1.10 if payload.get("wants_burglary_accidental", True) else 0.92
        est = declared_value * (rate_pct / 100.0) * sec_mult * occ_mult * transit_mult * burglary_mult * 1.18
        low = int(round((est * 0.90) / 100.0) * 100)
        high = int(round((est * 1.15) / 100.0) * 100)
        return max(900, low), max(1200, high)

    # Default: jewellery_watches (Agreed Value)
    rate_pct = float(plan.get("indicative_annual_rate_pct_value", 0.95))
    worn_outside_home = bool(payload.get("worn_outside_home", True))
    storage_mode = str(payload.get("storage_mode", "frequent_wear"))
    international_travel_needed = bool(payload.get("international_travel_needed", False))
    comp_mult = {"gold_diamond": 1.0, "luxury_watches": 1.08, "silverware": 0.90, "mixed": 1.04}.get(
        str(payload.get("jewellery_composition", "gold_diamond")), 1.0
    )
    scope_mult = 1.0 if worn_outside_home else 0.72
    if storage_mode == "bank_locker":
        scope_mult *= 0.80
    elif storage_mode == "frequent_wear":
        scope_mult *= 1.08
    if international_travel_needed:
        scope_mult *= 1.22
    est = declared_value * (rate_pct / 100.0) * comp_mult * scope_mult * 1.18
    low = int(round((est * 0.90) / 100.0) * 100)
    high = int(round((est * 1.15) / 100.0) * 100)
    return max(800, low), max(1100, high)


def recommend_policies(
    payload: dict[str, Any],
    repo: LakehouseRepository | None = None,
) -> dict[str, Any]:
    """Rank 10+ diverse-insurer plans using full IRDAI underwriting rules & budget range."""
    repo = repo or get_lakehouse_repo()
    category = payload["category"]
    top_n = int(payload.get("top_n", 10))

    # Support any positive Min-Max budget range (zero artificial floor/ceiling traps)
    budget_max = float(payload.get("budget_max_inr") or payload.get("annual_budget_inr", 20000))
    budget_min = float(payload.get("budget_min_inr") or max(1.0, budget_max * 0.45))
    if budget_min > budget_max:
        budget_min, budget_max = budget_max, budget_min

    plans = repo.list_plans(category=category)
    asset_subtype = str(payload.get("asset_subtype") or "jewellery_watches")
    if category == "jewellery":
        plans = [
            p
            for p in plans
            if asset_subtype in (p.get("asset_subtypes") or ["jewellery_watches"])
        ]
    scored_results: list[dict[str, Any]] = []
    seen_insurers: set[str] = set()

    # Smart actuarial & IRDAI underwriting guidance
    actuarial_guidance: list[str] = []
    underwriting_flags: list[str] = []

    if category == "health":
        buyer_profile = str(payload.get("buyer_profile", "self_individual"))
        existing_corp = float(payload.get("existing_corporate_cover_lakhs", 0.0))
        existing_ind = float(payload.get("existing_individual_cover_lakhs", 0.0))
        if buyer_profile in ("single_parent", "both_parents"):
            actuarial_guidance.append(
                "Parent / Senior Buyer Guide: No personal income is required for Health Insurance — eligibility depends only on age, city zone, and truthful medical history. Buying a dedicated parent policy (separate from your own) prevents young-member premiums from jumping to senior slabs and unlocks a separate Section 80D deduction (up to ₹50,000 for 60+ parents)."
            )
        if payload.get("covers_seniors_60plus") and payload.get("age", 30) < 55 and buyer_profile not in ("single_parent", "both_parents"):
            actuarial_guidance.append(
                "Separate Senior Policy Tip: Keep 60+ parents on a separate policy rather than your young family floater — floater premiums price on the oldest member."
            )
        if existing_corp > 0 or existing_ind > 0:
            total_existing = round(existing_corp + existing_ind, 2)
            actuarial_guidance.append(
                f"Top-Up Architecture: Since you already hold ₹{total_existing:g}L existing cover, consider pairing with an aggregate-deductible Personal Super Top-Up (₹{min(10, total_existing):g}L deductible) or an independent no-cap Base plan."
            )
        if payload.get("recent_surgeries_2yrs"):
            underwriting_flags.append(
                "Recent Surgery Disclosure: Declare exact discharge summary & histopathology reports upfront; insurers may apply a 24–36 month specific waiting period or medical loading."
            )
        if payload.get("has_implants_or_stents"):
            underwriting_flags.append(
                "Medical Implants / Stents / Prosthetics Disclosure: Any metallic plates, cardiac stents, pacemakers, artificial valves, or orthopaedic implants MUST be disclosed on the proposal form with operative notes — non-disclosure voids claims under Rekhaben Rathod (SC 2019)."
            )
        if payload.get("alcohol_use") == "regular":
            underwriting_flags.append(
                "Alcohol Consumption Disclosure: Regular alcohol use triggers liver/cardiac medical underwriting and 10%–25% premium loading; truthful declaration prevents claim repudiation."
            )
        if payload.get("bmi_category") == "obese":
            underwriting_flags.append(
                "BMI Underwriting Note: High BMI (≥ 30) often requires pre-policy medical checkups (HbA1c, lipid profile, ECG) and modest underwriting loading."
            )
        if payload.get("wants_opd_cover"):
            actuarial_guidance.append(
                "OPD Reality Check: Standalone OPD riders raise annual premiums by 12%–20% and often cap per-visit claims. Verify if cashless pharmacy/diagnostics match your actual annual spend."
            )
        if payload.get("city_tier") in ("zone_1", "zone_2", "metro") and float(payload.get("target_sum_insured_lakhs", 10)) < 10:
            actuarial_guidance.append(
                "Zone 1 / Zone 2 Metro Hospital Inflation Alert: Target at least ₹10L–₹15L cover in metros where a single ICU/surgery bill often exceeds ₹7L–₹12L."
            )
    elif category == "term_life":
        existing_life = int(payload.get("existing_life_cover_inr", 0))
        occ_class = str(payload.get("occupation_class", "salaried"))
        personal_inc = int(payload.get("annual_income_inr", 0))
        household_inc = int(payload.get("household_income_inr", 0))
        effective_inc = personal_inc if personal_inc > 0 else int(household_inc * 0.5)

        if occ_class == "retired_parent" or (personal_inc == 0 and int(payload.get("age", 30)) >= 55):
            underwriting_flags.append(
                "Retired / Non-Earning Parent Guidance: Pure Term Life is designed to replace earned income. Insurers generally do not issue new high-cover Term Life without active income proof (or charge steep premiums). Prioritize dedicated Senior Health Insurance + sovereign savings (SCSS / India Post) over costly endowment/ULIP plans."
            )
        elif occ_class == "homemaker_or_other" and personal_inc == 0:
            actuarial_guidance.append(
                "Independent Homemaker Term Cover: Even with ₹0 personal income, leading Indian insurers offer ₹50L–₹1 Cr independent homemaker term cover based on spouse/household income (typically up to 50% of spouse's cover)."
            )

        gross_need = max(5000000, effective_inc * 12 + int(payload.get("existing_loans_inr", 0)))
        net_need = max(2500000, gross_need - existing_life)
        recommended_crores = round(net_need / 10000000.0, 2)
        actuarial_guidance.append(
            f"IRDAI Human Life Value Target: ~₹{recommended_crores:.2f} Cr net pure term cover (12× income + loans − existing cover). Avoid Return-of-Premium or Endowment mixes."
        )
        if payload.get("payout_mode") == "monthly_income":
            actuarial_guidance.append(
                "Nominee Payout Mode Note: Monthly Income splits the claim over 10–15 years (good if dependents are unfamiliar with managing large lump sums); Combo pays 50% upfront for immediate loans + monthly income."
            )
        if payload.get("education_level") != "graduate_plus" or occ_class == "homemaker_or_other":
            underwriting_flags.append(
                "Eligibility Note: High-cover private term plans often require graduate/ITR proof; if restricted, IRDAI's standardized Saral Jeevan Bima guarantees universal eligibility up to ₹25L."
            )
        if payload.get("dependents_count", 1) == 0 and payload.get("existing_loans_inr", 0) == 0:
            actuarial_guidance.append(
                "Zero Dependents Check: If nobody relies on your income and you have zero loans, prioritize comprehensive Health Insurance first."
            )
    elif category == "motor":
        if payload.get("is_new_vehicle") or float(payload.get("vehicle_age_years", 1)) == 0:
            actuarial_guidance.append(
                "Brand-New Vehicle Tip: No-Claim Bonus (NCB) always starts at 0% on a new vehicle. Prioritize Return to Invoice (RTI) + Zero-Dep in Years 1–3 so theft/total loss pays full on-road invoice value."
            )
        if payload.get("parking_type") == "open_street" and payload.get("flood_prone_city"):
            actuarial_guidance.append(
                "Open-Street / Flood-Zone Parking: Engine Hydrostatic Lock Protect + Consumables + Zero-Dep are strongly recommended."
            )
        if payload.get("claim_made_last_year"):
            underwriting_flags.append(
                "GR-27 NCB Reset: A claim in the expiring year resets No-Claim Bonus (NCB) to 0% unless you held an NCB Protector endorsement — declare accurately to avoid claim rejection."
            )
        if payload.get("flood_prone_city"):
            actuarial_guidance.append(
                "Monsoon Safety: Always include Engine / Hydrostatic Lock Protect in flood-prone Indian cities."
            )
        if payload.get("vehicle_type") == "ev" or payload.get("fuel_type") == "ev":
            actuarial_guidance.append(
                "EV Specific: Confirm explicit EV Battery, Motor & Charger Protect endorsement (battery pack is ~40% of EV replacement cost)."
            )
    elif category == "home":
        actuarial_guidance.append(
            "IRDAI Bharat Griha Raksha (BGR): Carries a mandatory Waiver of Under-Insurance so partial fire/flood claims aren't slashed proportionately."
        )
    elif category == "travel":
        region = str(payload.get("destination_region", "schengen_europe"))
        if payload.get("traveller_profile") == "senior_parent" or int(payload.get("traveller_age", 30)) >= 60:
            actuarial_guidance.append(
                "Senior Parent Abroad Tip: Choose plans with explicit Pre-Existing Disease (PED) life-threatening emergency cover, cashless hospitalization, and zero per-illness sub-limits."
            )
        if region == "schengen_europe":
            actuarial_guidance.append(
                "Schengen Mandate: Minimum €30,000 (~$35K–$50K) medical + repatriation cover with zero sub-limit exceptions is mandatory for visa issuance."
            )
        elif region == "us_canada":
            actuarial_guidance.append(
                "US/Canada Healthcare Alert: Select $250K–$500K medical cover — a single US emergency surgery can exceed $50,000."
            )
    elif category == "jewellery":
        val_inr = int(payload.get("jewellery_value_inr", 500000))
        if asset_subtype == "jewellery_watches":
            actuarial_guidance.append(
                "IRDAI Agreed Value Rule: Standard Home (BGR) covers gold/silverware ONLY inside home premises. For wedding/daily wear or luxury watches, select an All-Risk Valuables endorsement."
            )
            single_max = float(payload.get("single_highest_item_inr") or 0)
            if single_max >= 100000:
                underwriting_flags.append(
                    f"Single-Article Sub-Limit Alert: Your highest individual piece (₹{int(single_max):,}) exceeds ₹1L — insurers mandate explicit itemized scheduling & valuation/GST proof per piece above ₹1L–₹2L."
                )
            if not payload.get("has_valuation_certificate") and val_inr > 300000:
                underwriting_flags.append(
                    "Valuation Certificate Alert: For jewellery/watches above ₹3L–₹5L total, Indian insurers require a certified jeweller valuation report or GST hallmark bills before claim settlement."
                )
            if payload.get("jewellery_composition") == "luxury_watches":
                actuarial_guidance.append(
                    "Luxury Watch Clause Check: Record exact brand, model reference, and case serial number on the policy schedule (mechanical servicing wear is excluded)."
                )
        elif asset_subtype == "art_antiques":
            actuarial_guidance.append(
                "IRDAI BGR Optional Valuable Contents: Fine art, paintings, antiques & collectibles are insured strictly on an Agreed Value Basis — total loss pays full agreed sum insured with zero depreciation."
            )
            if not payload.get("has_valuation_certificate"):
                underwriting_flags.append(
                    "Mandatory Appraisal Warning: Insurers will NOT honor Agreed Value for art/antiques without a qualified valuer's Appraisal Certificate reviewed and accepted BEFORE policy issuance."
                )
            if payload.get("premises_occupancy") == "unoccupied_30d":
                underwriting_flags.append(
                    "Unoccupied Premises Exclusion: Standard Indian home & valuables covers suspend burglary/theft protection if the residence remains unoccupied for more than 30 consecutive days — request an explicit Unoccupancy Endorsement."
                )
            if int(payload.get("itemized_pieces_count", 1)) > 1:
                actuarial_guidance.append(
                    f"Itemized Schedule Required: Declare all {int(payload.get('itemized_pieces_count', 1))} pieces individually with distinct agreed values rather than a single lump sum."
                )
            if payload.get("wants_transit_exhibition"):
                actuarial_guidance.append(
                    "Transit / Exhibition Endorsement: Standard home covers exclude movement outside insured premises — explicitly add Nail-to-Nail Transit / Exhibition cover."
                )
        elif asset_subtype == "gadgets_electronics":
            actuarial_guidance.append(
                "Indemnity & Depreciation Basis: Portable electronics policies apply age-based depreciation + a 5%–10% compulsory deductible."
            )
            if payload.get("gadget_usage_mode") == "commercial_freelance":
                underwriting_flags.append(
                    "Commercial / Freelance Usage Exclusion: Retail Portable Equipment policies strictly cover PERSONAL use only. Wedding photography, commercial shoots, or rental gear requires a Commercial All-Risk Equipment policy."
                )
            if not payload.get("has_gst_invoice"):
                underwriting_flags.append(
                    "GST Invoice Required: Indian insurers require the original GST purchase invoice with exact IMEI/Serial Number to establish ownership and sum insured."
                )
            if payload.get("device_age_months") == "24_plus":
                underwriting_flags.append(
                    "24+ Month Device Warning: Devices older than 24 months face 40%–50% depreciation + compulsory deductible, and several insurers cap eligibility at 12–24 months from purchase."
                )
            if payload.get("device_type") == "drone_creator":
                underwriting_flags.append(
                    "Drone Compliance Note: Drones must hold valid DGCA UIN registration; mid-air crash/fly-away requires an explicit aviation/drone endorsement beyond standard theft/ground damage."
                )
        elif asset_subtype == "personal_cyber":
            actuarial_guidance.append(
                "IRDAI Individual Cyber Model: Covers unauthorized UPI/bank/card fraud, phishing, identity theft, cyber-bullying counseling, and cyber-extortion. Check per-section sub-limits (often 25%–50% of Sum Insured for fund transfers)."
            )
            if payload.get("linked_accounts_band") == "7_plus":
                actuarial_guidance.append(
                    "High Digital Footprint Tip: With 7+ linked bank/card/UPI accounts, verify that your per-event Unauthorized Fund Transfer sub-limit covers your highest daily transfer limit."
                )
            underwriting_flags.append(
                "Strict 24–72 Hour Reporting Window: To protect claim validity, immediately freeze your bank/card, raise a bank dispute ticket, and file on cybercrime.gov.in (1930 helpline) within 24–72 hours."
            )
        elif asset_subtype == "pet":
            actuarial_guidance.append(
                "IRDAI Retail Pet Underwriting: Covers vet hospitalization, surgery, optional OPD & third-party bite liability. Routine vaccinations, grooming, neutering, and pre-existing illnesses are excluded."
            )
            if payload.get("pet_ownership_use") == "breeding_working":
                underwriting_flags.append(
                    "Non-Commercial Domestic Pet Rule: Retail Indian pet policies strictly exclude commercial breeding, guard, racing, or working animals."
                )
            if payload.get("pet_medical_history") == "prior_condition_surgery":
                underwriting_flags.append(
                    "Pre-Existing Condition Exclusion: Prior illnesses, chronic disorders, and congenital breed defects must be disclosed upfront and are excluded under standard retail pet plans."
                )
            if not payload.get("pet_vaccinated"):
                underwriting_flags.append(
                    "Vaccination Mandate: Insurers deny claims for preventable viral diseases (Parvo, Distemper, Rabies) if an up-to-date registered vet vaccination card is missing."
                )
            if float(payload.get("pet_age_years", 2.0)) > 7.0:
                underwriting_flags.append(
                    "Senior Pet Entry Limit: Most Indian pet insurers cap fresh entry at 7–8 years and apply a 10%–20% mandatory co-pay on senior pets."
                )
            if payload.get("pet_species") == "cat":
                actuarial_guidance.append(
                    "Cat Coverage Filter: Several Indian pet plans cover dogs only — plans supporting both Dogs & Cats are ranked first."
                )
        elif asset_subtype == "bicycle_hobby":
            actuarial_guidance.append(
                "Hobby, Cycle & Musical All-Risk: Covers accidental breakage, fire, and theft (when secured with an approved lock). Normal wear-and-tear is excluded."
            )
            if payload.get("hobby_usage_mode") == "racing_commercial":
                underwriting_flags.append(
                    "Racing & Commercial Rental Exclusion: Standard retail Pedal Cycle & Hobby Equipment policies exclude competitive racing events and commercial rental usage."
                )
            if payload.get("hobby_storage_security") == "open_public_rack":
                underwriting_flags.append(
                    "Approved Lock Mandate: Theft of cycles left unlocked or unattended on open public racks is a top rejection trigger — always use an approved lock and file a police FIR immediately."
                )
            if payload.get("hobby_type") == "ebike":
                underwriting_flags.append(
                    "E-Bike Regulatory Boundary: Low-speed e-bikes (<=250W, <=25 km/h) qualify under Pedal Cycle insurance; higher-powered electric two-wheelers require mandatory Motor Third-Party insurance under the MV Act."
                )
            if not payload.get("has_gst_invoice"):
                underwriting_flags.append(
                    "Ownership Proof Needed: Keep original purchase bill or certified valuation (for vintage musical instruments) ready to avoid claim valuation disputes."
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
                city_tier=str(payload.get("city_tier", "zone_1")),
                target_si_lakhs=float(payload.get("target_sum_insured_lakhs", 10.0)),
                pre_existing_conditions=list(payload.get("pre_existing_conditions", ["none"])),
                occupation_risk=str(payload.get("occupation_risk", "desk_salaried")),
                recent_surgeries_2yrs=bool(payload.get("recent_surgeries_2yrs", False)),
                has_implants_or_stents=bool(payload.get("has_implants_or_stents", False)),
                is_smoker_or_tobacco=bool(payload.get("is_smoker_or_tobacco", False)),
                alcohol_use=str(payload.get("alcohol_use", "none")),
                bmi_category=str(payload.get("bmi_category", "normal")),
                wants_opd_cover=bool(payload.get("wants_opd_cover", False)),
                wants_maternity_cover=bool(payload.get("wants_maternity_cover", False)),
                existing_cover_lakhs=float(payload.get("existing_corporate_cover_lakhs", 0.0))
                + float(payload.get("existing_individual_cover_lakhs", 0.0)),
            )
            if plan.get("room_rent_limit") == "no_limit":
                clause_score += 14 if payload.get("room_preference") == "any_room" else 12
                match_reasons.append("Zero room-rent cap")
            if plan.get("copay_pct", 0) == 0:
                clause_score += 6
                if payload.get("wants_zero_copay", True):
                    match_reasons.append("0% Co-pay")
            elif payload.get("wants_zero_copay", True):
                clause_score -= 10
            if payload.get("wants_consumables_cover") and plan.get("consumables_covered"):
                clause_score += 8
                match_reasons.append("Consumables covered")
            elif payload.get("wants_consumables_cover") and not plan.get("consumables_covered"):
                clause_score -= 10
            if plan.get("ped_waiting_months", 36) <= 24:
                is_parent_profile = payload.get("buyer_profile") in ("single_parent", "both_parents")
                clause_score += 9 if is_parent_profile else 5
                match_reasons.append(f"Shorter {plan['ped_waiting_months']}m PED wait")
            if (payload.get("covers_seniors_60plus") or payload.get("buyer_profile") in ("single_parent", "both_parents")) and not plan.get("senior_friendly", True):
                clause_score -= 15
        elif category == "motor":
            effective_ncb = 0 if payload.get("is_new_vehicle") else int(payload.get("ncb_pct", 20))
            est_low, est_high = _estimate_motor_premium(
                plan,
                vehicle_type=str(payload.get("vehicle_type", "car")),
                fuel_type=str(payload.get("fuel_type", "petrol")),
                idv_inr=int(payload.get("idv_inr", 700000)),
                ncb_pct=effective_ncb,
                rto_zone=str(payload.get("rto_zone", "zone_a_metro")),
                policy_cover_type=str(payload.get("policy_cover_type", "comprehensive")),
                claim_made_last_year=bool(payload.get("claim_made_last_year", False)),
                wants_zero_dep=bool(payload.get("wants_zero_dep", True)),
                wants_engine_protect=bool(payload.get("wants_engine_protect", True)),
                wants_ev_battery_protect=bool(payload.get("wants_ev_battery_protect", False)),
                wants_rti=bool(payload.get("wants_rti", False)),
                wants_rsa=bool(payload.get("wants_rsa", False)),
                wants_consumables=bool(payload.get("wants_consumables", True)),
            )
            if payload.get("wants_zero_dep") and plan.get("zero_dep_available"):
                clause_score += 10
                match_reasons.append("Zero-Dep available")
            if payload.get("wants_engine_protect") and plan.get("engine_hydrostatic_protect"):
                clause_score += 10
                match_reasons.append("Engine/Hydrostatic Protect")
            if payload.get("vehicle_type") == "ev" or payload.get("wants_ev_battery_protect"):
                if plan.get("ev_battery_protect"):
                    clause_score += 10
                    match_reasons.append("EV Battery Protect")
                else:
                    clause_score -= 14
            if plan.get("consumables_covered"):
                clause_score += 4
        elif category == "term_life":
            existing_life = float(payload.get("existing_life_cover_inr", 0))
            personal_inc = float(payload.get("annual_income_inr", 0))
            household_inc = float(payload.get("household_income_inr", 0))
            effective_inc = personal_inc if personal_inc > 0 else household_inc * 0.5
            recommended_crores = round(
                max(
                    0.25,
                    (
                        effective_inc * 12
                        + float(payload.get("existing_loans_inr", 0))
                        - existing_life
                    )
                    / 10000000.0,
                ),
                2,
            )
            cover_crores = float(payload.get("target_cover_crores") or recommended_crores)
            est_low, est_high = _estimate_term_premium(
                plan,
                age=int(payload.get("age", 30)),
                gender=str(payload.get("gender", "male")),
                cover_crores=cover_crores,
                is_smoker=bool(payload.get("is_smoker", False)),
                has_health_history=bool(payload.get("has_health_history", False))
                or bool(payload.get("has_implants_or_stents", False))
                or str(payload.get("alcohol_use", "none")) == "regular",
                cover_till_age=int(payload.get("cover_till_age", 65)),
                wants_ci_rider=bool(payload.get("wants_ci_rider", False)),
                wants_adb_rider=bool(payload.get("wants_adb_rider", False)),
                wants_waiver_of_premium=bool(payload.get("wants_waiver_of_premium", False)),
            )
            if plan.get("terminal_illness_built_in"):
                clause_score += 8
                match_reasons.append("Built-in Terminal Illness")
            if plan.get("special_exit_value"):
                clause_score += 7
                match_reasons.append("Zero-cost Special Exit Value")
            if payload.get("wants_ci_rider") and plan.get("critical_illness_rider"):
                clause_score += 6
                match_reasons.append("Critical Illness Rider")
        elif category == "home":
            est_low, est_high = _estimate_home_premium(
                plan,
                ownership=str(payload.get("ownership", "owner")),
                rebuild_value_inr=int(payload.get("rebuild_value_inr", 5000000)),
                contents_value_inr=int(payload.get("contents_value_inr", 1000000)),
                flood_or_quake_zone=bool(payload.get("flood_or_quake_zone", True)),
                tenure_years=int(payload.get("tenure_years", 1)),
                wants_burglary_cover=bool(payload.get("wants_burglary_cover", True)),
                wants_alternate_accommodation=bool(payload.get("wants_alternate_accommodation", False)),
            )
            if plan.get("waiver_of_underinsurance"):
                clause_score += 16
                match_reasons.append("Waiver of Under-Insurance (BGR)")
        elif category == "travel":
            est_low, est_high = _estimate_travel_premium(
                plan,
                destination_region=str(payload.get("destination_region", "schengen_europe")),
                trip_type=str(payload.get("trip_type", "single_leisure")),
                trip_days=int(payload.get("trip_days", 7)),
                traveller_age=int(payload.get("traveller_age", 30)),
                travellers_count=int(payload.get("travellers_count", 1)),
                wants_ped_cover=bool(payload.get("wants_ped_cover", False)),
                wants_adventure_sports=bool(payload.get("wants_adventure_sports", False)),
                wants_gadget_baggage_cover=bool(payload.get("wants_gadget_baggage_cover", False)),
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
        else:  # jewellery / valuables_gadgets_misc (6 IRDAI sub-assets)
            est_low, est_high = _estimate_valuables_misc_premium(
                plan,
                asset_subtype=asset_subtype,
                payload=payload,
            )
            if asset_subtype == "jewellery_watches":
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
            elif asset_subtype == "art_antiques":
                if plan.get("agreed_value_basis", True):
                    clause_score += 12
                    match_reasons.append("Agreed Value Basis (Zero Depreciation)")
                if payload.get("wants_transit_exhibition") and plan.get("worldwide_travel_extension"):
                    clause_score += 10
                    match_reasons.append("Transit & Exhibition Extension")
                elif payload.get("wants_transit_exhibition") and not plan.get("worldwide_travel_extension"):
                    clause_score -= 12
                if int(payload.get("jewellery_value_inr", 0)) <= int(plan.get("valuation_waiver_limit_inr", 200000)):
                    clause_score += 6
                    match_reasons.append("Within Valuation Waiver Cap")
            elif asset_subtype == "gadgets_electronics":
                if payload.get("wants_liquid_accidental", True) and plan.get("liquid_accidental_covered"):
                    clause_score += 12
                    match_reasons.append("Accidental & Liquid Damage Covered")
                if payload.get("wants_theft_outside", True) and plan.get("all_risk_outside_home"):
                    clause_score += 10
                    match_reasons.append("Outside-Home Snatching / Theft")
                if payload.get("international_travel_needed") and plan.get("worldwide_travel_extension"):
                    clause_score += 8
                    match_reasons.append("Worldwide Transit Cover")
                elif payload.get("international_travel_needed") and not plan.get("worldwide_travel_extension"):
                    clause_score -= 12
                age_map = {"0_6": 6, "6_12": 12, "12_24": 24, "24_plus": 30}
                dev_m = age_map.get(str(payload.get("device_age_months", "0_6")), 6)
                if dev_m > int(plan.get("max_device_age_months", 24)):
                    clause_score -= 16
                else:
                    match_reasons.append(f"Eligible up to {plan.get('max_device_age_months', 24)}m device age")
                if int(plan.get("compulsory_deductible_pct", 5)) <= 5:
                    clause_score += 4
            elif asset_subtype == "personal_cyber":
                if payload.get("wants_upi_phishing", True) and plan.get("upi_phishing_covered"):
                    clause_score += 12
                    match_reasons.append("UPI / Bank / Card Phishing Covered")
                if payload.get("cyber_scope") == "family":
                    if plan.get("family_floater_available"):
                        clause_score += 12
                        match_reasons.append("Family Floater Available")
                    else:
                        clause_score -= 16
                if payload.get("wants_social_extortion") and plan.get("social_extortion_covered"):
                    clause_score += 6
                    match_reasons.append("Cyber-Extortion & Social Spoofing")
                if payload.get("wants_malware_bricking") and plan.get("malware_bricking_covered"):
                    clause_score += 8
                    match_reasons.append("Malware & Device Bricking Recovery")
                elif payload.get("wants_malware_bricking") and not plan.get("malware_bricking_covered"):
                    clause_score -= 8
                if int(plan.get("reporting_window_hours", 72)) >= 72:
                    clause_score += 4
                    match_reasons.append("72-Hr Reporting Window")
            elif asset_subtype == "pet":
                if payload.get("pet_species") == "cat":
                    if plan.get("cats_covered"):
                        clause_score += 16
                        match_reasons.append("Covers Both Dogs & Cats")
                    else:
                        clause_score -= 28
                else:
                    clause_score += 6
                    match_reasons.append("Dog Vet Hospitalization & Surgery")
                if payload.get("wants_pet_opd"):
                    if plan.get("pet_opd_available"):
                        clause_score += 10
                        match_reasons.append("OPD Consultations Included")
                    else:
                        clause_score -= 10
                if payload.get("wants_pet_liability") and plan.get("pet_third_party_liability"):
                    clause_score += 8
                    match_reasons.append("Third-Party Bite Liability")
                if not payload.get("pet_microchipped") and not plan.get("microchip_required"):
                    clause_score += 6
                    match_reasons.append("No Mandatory Microchip Forced")
                if float(payload.get("pet_age_years", 2.0)) > int(plan.get("max_entry_age_years", 7)):
                    clause_score -= 15
            elif asset_subtype == "bicycle_hobby":
                hobby = str(payload.get("hobby_type", "bicycle"))
                if hobby == "ebike":
                    if plan.get("ebike_supported"):
                        clause_score += 12
                        match_reasons.append("E-Bike Frame & Battery Supported")
                    else:
                        clause_score -= 18
                elif hobby in ("musical_instrument", "sports_gear"):
                    if plan.get("musical_sports_supported"):
                        clause_score += 14
                        match_reasons.append("Musical & Sports Gear All-Risk")
                    else:
                        clause_score -= 22
                if payload.get("wants_rider_liability") and plan.get("rider_pa_and_liability"):
                    clause_score += 8
                    match_reasons.append("Third-Party Liability & Rider PA")
                if payload.get("international_travel_needed"):
                    if plan.get("worldwide_travel_extension"):
                        clause_score += 8
                        match_reasons.append("Worldwide Transit Cover")
                    else:
                        clause_score -= 10
                elif plan.get("worldwide_travel_extension"):
                    clause_score += 4
                    match_reasons.append("Worldwide Transit Cover")

        clause_score = max(30.0, min(100.0, clause_score))

        # Budget range fit score (0-100)
        est_mid = (est_low + est_high) / 2.0
        if budget_min <= est_mid <= budget_max:
            budget_status = "WITHIN_BUDGET"
            budget_score = 100.0
        elif est_mid < budget_min:
            budget_status = "UNDER_BUDGET_VALUE"
            budget_score = 94.0
        elif est_low <= budget_max * 1.15:
            budget_status = "SLIGHT_STRETCH"
            budget_score = 78.0
        else:
            budget_status = "ABOVE_BUDGET"
            overshoot = min(1.0, (est_mid - budget_max) / max(budget_max, 1.0))
            budget_score = max(35.0, 75.0 - overshoot * 45.0)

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
                    "claim_settlement_ratio_count_pct": insurer["metrics"]["claim_settlement_ratio_count_pct"],
                    "amount_settlement_ratio_pct": insurer["metrics"]["amount_settlement_ratio_pct"],
                    "repudiation_denial_rate_pct": insurer["metrics"]["repudiation_denial_rate_pct"],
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
        "asset_subtype": asset_subtype if category == "jewellery" else None,
        "budget_range_evaluated_inr": {"min": budget_min, "max": budget_max},
        "zero_pii_guarantee": "No phone number, email, legal name, or login collected. Zero affiliate links or commissions.",
        "data_source": repo.backend_source,
        "total_distinct_insurers_ranked": len(ranked),
        "actuarial_guidance": actuarial_guidance,
        "underwriting_flags": underwriting_flags,
        "relevant_court_rulings": repo.list_court_rulings(category=category)[:4],
        "recommendations": ranked,
        "disclaimer": (
            "Educational IRDAI underwriting & public CIS benchmark only. Indicative premium ranges are deterministic estimates "
            "and NOT binding insurer quotes or IRDAI solicitation."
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

    insurer_plans = [
        {
            "plan_id": p["plan_id"],
            "plan_name": p["plan_name"],
            "category": p["category"],
            "uin": p["uin"],
            "key_pros": p.get("key_pros", [])[:2],
            "key_watchouts": p.get("key_watchouts", [])[:2],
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
