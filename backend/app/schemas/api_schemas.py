"""Strict Pydantic v2 request/response contracts for WhatsInPolicy API.

ZERO-PII CONTRACT: Notice that NO intake schema accepts phone number, email,
full legal name, Aadhaar, PAN, or residential address. `extra='forbid'` actively
rejects accidental PII keys at the API boundary.
"""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ZeroPIIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


# ---------------------------------------------------------------------------
# Pillar 1: Compare & Buy — Full IRDAI Underwriting Intake -> 10+ Ranked Plans
# ---------------------------------------------------------------------------
class HealthNeedsRequest(ZeroPIIModel):
    category: Literal["health"] = "health"
    buyer_profile: Literal[
        "self_individual",
        "married_couple",
        "nuclear_family",
        "parent_with_child",
        "family_floater",
        "single_parent",
        "both_parents",
        "family_with_parents",
        "includes_siblings",
    ] = "self_individual"
    gender: Literal["male", "female", "other"] = "male"
    age: int = Field(..., ge=18, le=85, description="Primary applicant age (years)")
    eldest_member_age: int | None = Field(
        None, ge=18, le=90, description="Eldest covered member age (prices Indian family floaters)"
    )
    family_size: int = Field(1, ge=1, le=8, description="Total members to cover")
    includes_siblings: bool = False
    covers_seniors_60plus: bool = Field(
        False, description="Whether any covered member is aged 60+"
    )
    city_tier: Literal["zone_1", "zone_2", "zone_3", "metro", "tier1", "tier2"] = "zone_1"
    occupation_risk: Literal[
        "desk_salaried", "self_employed", "field_travel", "hazardous_industrial", "homemaker_retired"
    ] = "desk_salaried"
    target_sum_insured_lakhs: float = Field(10.0, gt=0, le=500.0)
    annual_budget_inr: float = Field(18000.0, gt=0, le=100000000.0)
    budget_min_inr: float | None = Field(None, gt=0, le=100000000.0)
    budget_max_inr: float | None = Field(None, gt=0, le=100000000.0)
    pre_existing_conditions: list[
        Literal["none", "diabetes", "hypertension", "thyroid", "asthma", "cardiac", "other"]
    ] = Field(default_factory=lambda: ["none"])
    recent_surgeries_2yrs: bool = False
    has_implants_or_stents: bool = False
    is_smoker_or_tobacco: bool = False
    alcohol_use: Literal["none", "occasional", "regular"] = "none"
    bmi_category: Literal["underweight", "normal", "overweight", "obese"] = "normal"
    room_preference: Literal["single_private", "any_room", "shared"] = "single_private"
    wants_consumables_cover: bool = True
    wants_opd_cover: bool = False
    wants_maternity_cover: bool = False
    wants_zero_copay: bool = True
    existing_corporate_cover_lakhs: float = Field(0.0, ge=0.0, le=500.0)
    existing_individual_cover_lakhs: float = Field(0.0, ge=0.0, le=500.0)
    top_n: int = Field(10, ge=1, le=35, description="Number of distinct insurers to rank")

    @model_validator(mode="after")
    def _validate_eldest_age(self) -> HealthNeedsRequest:
        if self.eldest_member_age is not None and self.eldest_member_age < self.age:
            raise ValueError("eldest_member_age cannot be less than primary applicant age")
        return self


class MotorNeedsRequest(ZeroPIIModel):
    category: Literal["motor"] = "motor"
    vehicle_type: Literal["car", "two_wheeler", "ev"] = "car"
    fuel_type: Literal["petrol", "diesel", "cng", "ev"] = "petrol"
    engine_power_slab: Literal[
        "small_under_1000cc_150cc_30kw",
        "mid_1000_1500cc_350cc_65kw",
        "large_above_1500cc_65kw",
    ] = "mid_1000_1500cc_350cc_65kw"
    cng_kit_type: Literal["none", "oem_factory", "retrofitted"] = "none"
    usage_mode: Literal["private_personal", "commercial_cab_delivery"] = "private_personal"
    annual_mileage_band: Literal["under_5000km", "5000_15000km", "above_15000km"] = "5000_15000km"
    vehicle_age_years: float = Field(2.0, ge=0.0, le=25.0)
    is_new_vehicle: bool = False
    idv_inr: float = Field(700000.0, gt=0, le=50000000.0)
    city_tier: Literal["zone_1", "zone_2", "zone_3", "metro", "tier1", "tier2"] = "metro"
    rto_zone: Literal["zone_a_metro", "zone_b_rest"] = "zone_a_metro"
    parking_type: Literal["covered", "open_street"] = "covered"
    policy_cover_type: Literal["comprehensive", "own_damage_only", "third_party_only"] = "comprehensive"
    flood_prone_city: bool = True
    ncb_pct: int = Field(20, ge=0, le=50)
    claim_made_last_year: bool = False
    needs_cpa_owner_driver: bool = True
    has_bank_hypothecation: bool = False
    annual_budget_inr: float = Field(22000.0, gt=0, le=100000000.0)
    budget_min_inr: float | None = Field(None, gt=0, le=100000000.0)
    budget_max_inr: float | None = Field(None, gt=0, le=100000000.0)
    wants_zero_dep: bool = True
    wants_engine_protect: bool = True
    wants_ev_battery_protect: bool = False
    wants_rti: bool = False
    wants_rsa: bool = False
    wants_consumables: bool = True
    wants_key_tyre_protect: bool = False
    wants_passenger_pa: bool = False
    top_n: int = Field(10, ge=1, le=35)


class TermLifeNeedsRequest(ZeroPIIModel):
    category: Literal["term_life"] = "term_life"
    age: int = Field(30, ge=18, le=65)
    gender: Literal["male", "female", "other"] = "male"
    annual_income_inr: float = Field(1200000.0, ge=0, le=500000000.0)
    household_income_inr: float = Field(0.0, ge=0, le=500000000.0)
    occupation_class: Literal[
        "salaried", "self_employed", "professional", "homemaker_or_other", "retired_parent"
    ] = "salaried"
    occupation_hazard: Literal["standard_desk", "field_travel", "hazardous_high_risk"] = "standard_desk"
    education_level: Literal["graduate_plus", "diploma_12th", "other"] = "graduate_plus"
    dependents_count: int = Field(2, ge=0, le=15)
    existing_loans_inr: float = Field(0.0, ge=0.0, le=500000000.0)
    existing_life_cover_inr: float = Field(0.0, ge=0.0, le=500000000.0)
    is_smoker: bool = False
    alcohol_use: Literal["none", "occasional", "regular"] = "none"
    family_medical_history: Literal[
        "none", "lifestyle_diabetes_bp", "early_cardiac_cancer"
    ] = "none"
    has_health_history: bool = False
    has_implants_or_stents: bool = False
    cover_till_age: int = Field(65, ge=25, le=85)
    premium_payment_term: Literal["regular_pay", "limited_pay_10_15yr"] = "regular_pay"
    payout_mode: Literal["lump_sum", "monthly_income", "combo"] = "lump_sum"
    wants_mwp_act: bool = False
    wants_special_exit_value: bool = False
    wants_ci_rider: bool = False
    wants_adb_rider: bool = False
    wants_waiver_of_premium: bool = False
    target_cover_crores: float | None = Field(
        None, gt=0, le=50.0, description="Optional override; computed deterministically if omitted"
    )
    annual_budget_inr: float = Field(18000.0, gt=0, le=100000000.0)
    budget_min_inr: float | None = Field(None, gt=0, le=100000000.0)
    budget_max_inr: float | None = Field(None, gt=0, le=100000000.0)
    top_n: int = Field(10, ge=1, le=35)

    @model_validator(mode="after")
    def _validate_income_for_occupation(self) -> TermLifeNeedsRequest:
        if self.occupation_class not in ("homemaker_or_other", "retired_parent") and self.annual_income_inr <= 0:
            raise ValueError("annual_income_inr must be greater than 0 for earning occupations")
        return self


class HomeNeedsRequest(ZeroPIIModel):
    category: Literal["home"] = "home"
    home_coverage_profile: Literal[
        "homeowner_full", "tenant_contents", "landlord_rented", "home_loan_property"
    ] = "homeowner_full"
    ownership: Literal["owner", "renter"] = "owner"
    property_type: Literal["apartment", "independent_house", "villa"] = "apartment"
    construction_class: Literal["class_a_rcc", "class_b_metal_brick", "class_c_wood_thatch"] = "class_a_rcc"
    building_age_band: Literal["under_5y", "5_15y", "15_30y", "above_30y"] = "5_15y"
    completion_status: Literal["completed_occupied", "under_construction"] = "completed_occupied"
    carpet_area_sqft: float = Field(1200.0, gt=0, le=100000.0)
    rebuild_value_inr: float = Field(5000000.0, ge=0, le=500000000.0)
    contents_value_inr: float = Field(1000000.0, ge=0, le=100000000.0)
    tenure_years: int = Field(1, ge=1, le=10)
    flood_or_quake_zone: bool = True
    wants_burglary_cover: bool = True
    wants_alternate_accommodation: bool = False
    has_home_loan_hypothecation: bool = False
    wants_appliance_breakdown: bool = False
    wants_valuable_contents_addon: bool = False
    annual_budget_inr: float = Field(6000.0, gt=0, le=100000000.0)
    budget_min_inr: float | None = Field(None, gt=0, le=100000000.0)
    budget_max_inr: float | None = Field(None, gt=0, le=100000000.0)
    top_n: int = Field(10, ge=1, le=35)

    @model_validator(mode="after")
    def _validate_home_values(self) -> HomeNeedsRequest:
        if self.home_coverage_profile == "tenant_contents" or self.ownership == "renter":
            if self.contents_value_inr <= 0:
                raise ValueError("contents_value_inr must be greater than 0 for Tenant / Contents-Only cover")
        elif self.rebuild_value_inr <= 0 and self.contents_value_inr <= 0:
            raise ValueError("Either rebuild_value_inr or contents_value_inr must be greater than 0")
        return self


class TravelNeedsRequest(ZeroPIIModel):
    category: Literal["travel"] = "travel"
    destination_region: Literal[
        "schengen_europe", "us_canada", "asia_middle_east", "worldwide", "domestic"
    ] = "schengen_europe"
    trip_type: Literal["single_leisure", "business_multi_trip", "student_abroad"] = "single_leisure"
    traveller_profile: Literal[
        "individual", "family_floater", "family", "group_friends", "senior_parent", "student_abroad"
    ] = "individual"
    visa_purpose: Literal[
        "tourist_leisure", "schengen_mandatory", "business_work", "student_university", "family_visit"
    ] = "tourist_leisure"
    target_medical_cover_usd: Literal["usd_50k_eur_30k", "usd_100k", "usd_250k", "usd_500k"] = "usd_100k"
    trip_days: int = Field(10, ge=1, le=365)
    traveller_age: int = Field(30, ge=1, le=85)
    youngest_traveller_age: int | None = Field(None, ge=1, le=85)
    travellers_count: int = Field(1, ge=1, le=15)
    wants_ped_cover: bool = False
    wants_adventure_sports: bool = False
    wants_flight_delay_cover: bool = True
    wants_gadget_baggage_cover: bool = False
    wants_zero_deductible: bool = False
    wants_trip_cancellation: bool = True
    wants_home_burglary_cover: bool = False
    annual_budget_inr: float = Field(3500.0, gt=0, le=100000000.0)
    budget_min_inr: float | None = Field(None, gt=0, le=100000000.0)
    budget_max_inr: float | None = Field(None, gt=0, le=100000000.0)
    top_n: int = Field(10, ge=1, le=35)

    @model_validator(mode="after")
    def _validate_travel_ages(self) -> TravelNeedsRequest:
        if self.youngest_traveller_age is not None and self.youngest_traveller_age > self.traveller_age:
            raise ValueError("youngest_traveller_age cannot exceed eldest traveller_age")
        return self


class JewelleryNeedsRequest(ZeroPIIModel):
    """Valuables, Gadgets & Misc IRDAI Underwriting Request (6 Sub-Assets).

    Backward-compatible with existing `category="jewellery"` clients: defaults to
    `asset_subtype="jewellery_watches"`.
    """

    category: Literal["jewellery"] = "jewellery"
    asset_subtype: Literal[
        "jewellery_watches",
        "art_antiques",
        "gadgets_electronics",
        "personal_cyber",
        "pet",
        "bicycle_hobby",
    ] = "jewellery_watches"
    # Shared declared / cover value (jewellery_value_inr kept for 100% backward compatibility)
    jewellery_value_inr: float = Field(500000.0, gt=0, le=500000000.0)
    asset_types: list[Literal["gold", "diamond", "luxury_watches", "silver_art"]] = Field(
        default_factory=lambda: ["gold"]
    )
    # 1. Jewellery, Silverware & Luxury Watches
    jewellery_composition: Literal["gold_diamond", "luxury_watches", "silverware", "mixed"] = "gold_diamond"
    single_highest_item_inr: float | None = Field(None, gt=0, le=500000000.0)
    storage_mode: Literal["home_safe", "bank_locker", "frequent_wear"] = "frequent_wear"
    has_valuation_certificate: bool = False
    worn_outside_home: bool = True
    international_travel_needed: bool = False
    # 2. Fine Art, Paintings, Antiques & Collectibles
    art_type: Literal["paintings", "antiques", "sculptures", "silverware"] = "paintings"
    itemized_pieces_count: int = Field(1, ge=1, le=500)
    premises_occupancy: Literal["primary_occupied", "unoccupied_30d", "private_gallery"] = "primary_occupied"
    security_level: Literal["standard_lock", "cctv_alarm", "vault_guarded"] = "cctv_alarm"
    wants_transit_exhibition: bool = False
    wants_burglary_accidental: bool = True
    # 3. Portable Electronics & Gadgets
    device_type: Literal["laptop", "smartphone_tablet", "camera_lenses", "drone_creator", "multi_gadget"] = "laptop"
    device_age_months: Literal["0_6", "6_12", "12_24", "24_plus"] = "0_6"
    gadget_usage_mode: Literal["personal_only", "commercial_freelance"] = "personal_only"
    has_gst_invoice: bool = True
    wants_liquid_accidental: bool = True
    wants_theft_outside: bool = True
    wants_post_warranty_breakdown: bool = False
    # 4. Personal Cyber & Digital Fraud
    cyber_scope: Literal["individual", "family"] = "individual"
    cyber_risk_focus: Literal["upi_banking", "all_in_one", "cards_investments"] = "all_in_one"
    linked_accounts_band: Literal["1_3", "4_6", "7_plus"] = "1_3"
    wants_upi_phishing: bool = True
    wants_identity_legal: bool = True
    wants_social_extortion: bool = False
    wants_malware_bricking: bool = False
    wants_cyber_bullying_counseling: bool = False
    wants_ecommerce_fraud: bool = False
    # 5. Household Pets (Dogs & Cats)
    pet_species: Literal["dog", "cat"] = "dog"
    pet_age_years: float = Field(2.0, ge=0.2, le=15.0)
    pet_breed_size: Literal["small", "medium", "large"] = "medium"
    pet_medical_history: Literal["healthy_none", "prior_condition_surgery"] = "healthy_none"
    pet_ownership_use: Literal["domestic_pet", "breeding_working"] = "domestic_pet"
    pet_vaccinated: bool = True
    pet_microchipped: bool = False
    wants_pet_opd: bool = False
    wants_pet_liability: bool = True
    wants_pet_mortality: bool = True
    # 6. High-Value Bicycles, E-Bikes, Musical & Sports Gear
    hobby_type: Literal["bicycle", "ebike", "musical_instrument", "sports_gear"] = "bicycle"
    asset_age_band: Literal["under_1y", "1_3y", "3_plus"] = "under_1y"
    hobby_usage_mode: Literal["personal_amateur", "racing_commercial"] = "personal_amateur"
    hobby_storage_security: Literal["locked_indoors", "gated_approved_lock", "open_public_rack"] = "locked_indoors"
    wants_rider_liability: bool = True
    # Budget & Result Cap
    annual_budget_inr: float = Field(7000.0, gt=0, le=100000000.0)
    budget_min_inr: float | None = Field(None, gt=0, le=100000000.0)
    budget_max_inr: float | None = Field(None, gt=0, le=100000000.0)
    top_n: int = Field(10, ge=1, le=35)


class DecisionConfirmRequest(ZeroPIIModel):
    confirmed_plan_id: str = Field(..., min_length=3, max_length=80)
    compared_plan_ids: list[str] = Field(default_factory=list, max_length=5)
    anonymous_goal_summary: str | None = Field(None, max_length=240)
    estimated_budget_inr: float | None = Field(None, gt=0, le=100000000.0)
    asset_subtype: str | None = Field(None, max_length=40)


class CommunityReviewRequest(ZeroPIIModel):
    display_alias: str = Field(..., min_length=2, max_length=40)
    role_label: str = Field("Policyholder", min_length=2, max_length=60)
    category: Literal["health", "term_life", "motor", "travel", "home", "jewellery", "corporate_ghi", "general"] = "general"
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=12, max_length=800)
    turnstile_token: str | None = Field(None, max_length=2048)


class FeatureSuggestionRequest(ZeroPIIModel):
    display_alias: str = Field(..., min_length=2, max_length=40)
    suggestion_type: Literal["feature", "change_request", "bug_fix", "new_instrument"] = "feature"
    category: Literal["health", "term_life", "motor", "travel", "home", "jewellery", "legal", "bonds_safety_haven", "general"] = "general"
    title: str = Field(..., min_length=5, max_length=120)
    description: str = Field(..., min_length=12, max_length=1000)
    turnstile_token: str | None = Field(None, max_length=2048)


# ---------------------------------------------------------------------------
# Pillar 2: Existing Insurance Policy X-Ray & Claim / Exit Simulators
# ---------------------------------------------------------------------------
class PolicyTextAuditRequest(ZeroPIIModel):
    policy_text: str = Field(
        ...,
        min_length=40,
        max_length=400000,
        description="Anonymized or raw policy text (scrubbed in-memory before processing)",
    )
    category_hint: Literal[
        "auto", "health", "motor", "term_life", "endowment_ulip", "corporate_ghi", "home", "travel", "jewellery"
    ] = "auto"
    user_room_preference: Literal["single_private", "shared", "any"] = "single_private"
    user_age: int | None = Field(None, ge=15, le=90)
    purchase_year: int | None = Field(None, ge=1970, le=2030)
    simulation_question: str | None = Field(
        None,
        max_length=500,
        description="Optional natural-language question to run through Hybrid BM25+Vector RAG",
    )


class PolicyCopilotTurn(ZeroPIIModel):
    role: Literal["user", "assistant"]
    text: str = Field(..., min_length=1, max_length=3000)


class PolicyCopilotAuditSummary(ZeroPIIModel):
    plan_name: str | None = Field(None, max_length=160)
    insurer_name: str | None = Field(None, max_length=160)
    category: str | None = Field(None, max_length=40)
    transparency_score: float | None = Field(None, ge=0, le=100)
    overall_traffic_light: Literal["green", "amber", "red"] | None = None
    verdict_headline: str | None = Field(None, max_length=260)
    red_traps: list[str] = Field(default_factory=list, max_length=10)
    watchouts: list[str] = Field(default_factory=list, max_length=10)
    pros: list[str] = Field(default_factory=list, max_length=10)


class PolicyCopilotRequest(ZeroPIIModel):
    policy_text: str = Field(
        ...,
        min_length=40,
        max_length=120000,
        description="Anonymized policy text (scrubbed again server-side before Gemini)",
    )
    question: str = Field(
        ...,
        min_length=3,
        max_length=600,
        description="Follow-up question about the scanned policy wording",
    )
    history: list[PolicyCopilotTurn] = Field(
        default_factory=list,
        max_length=10,
        description="Stateless prior turns for zero-retention multi-turn follow-ups",
    )
    language: Literal["en", "hi"] = "en"
    category_hint: Literal[
        "auto", "health", "motor", "term_life", "endowment_ulip", "corporate_ghi", "home", "travel", "jewellery"
    ] = "auto"
    audit_summary: PolicyCopilotAuditSummary | None = None


class HealthClaimSimRequest(ZeroPIIModel):
    sum_insured_inr: float = Field(..., gt=0)
    total_hospital_bill_inr: float = Field(..., gt=0)
    days_admitted: int = Field(4, ge=1, le=120)
    actual_room_rent_per_day_inr: float = Field(..., gt=0)
    room_rent_limit_type: Literal["no_limit", "pct_of_si", "fixed_inr", "single_private"] = (
        "pct_of_si"
    )
    room_rent_pct_of_si: float = Field(1.0, ge=0.0, le=10.0)
    room_rent_fixed_limit_inr: float | None = Field(None, gt=0)
    copay_pct: float = Field(0.0, ge=0.0, le=50.0)
    deductible_inr: float = Field(0.0, ge=0.0)
    consumables_covered: bool = False
    consumables_bill_inr: float | None = Field(
        None, ge=0.0, description="Defaults to 10% of hospital bill if omitted"
    )
    pharmacy_and_implants_inr: float | None = Field(
        None, ge=0.0, description="Fixed-cost items immune to room-rent proportionate cuts"
    )
    disease_sublimit_inr: float | None = Field(None, gt=0)


class MotorClaimSimRequest(ZeroPIIModel):
    vehicle_type: Literal["car", "two_wheeler", "ev"] = "car"
    vehicle_age_years: float = Field(3.0, ge=0.0, le=20.0)
    idv_inr: float = Field(700000, gt=0)
    total_repair_estimate_inr: float = Field(..., gt=0)
    scenario: Literal["accident_repair", "flood_hydrostatic_lock", "total_loss_theft"] = (
        "accident_repair"
    )
    zero_depreciation: bool = False
    engine_hydrostatic_protect: bool = False
    return_to_invoice: bool = False
    invoice_price_inr: float | None = Field(None, gt=0)
    consumables_cover: bool = False
    compulsory_deductible_inr: float = Field(1000.0, ge=0.0)
    voluntary_deductible_inr: float = Field(0.0, ge=0.0)
    metal_parts_share_pct: float = Field(45.0, ge=0.0, le=100.0)
    plastic_rubber_share_pct: float = Field(30.0, ge=0.0, le=100.0)
    glass_share_pct: float = Field(5.0, ge=0.0, le=100.0)
    labor_paint_share_pct: float = Field(20.0, ge=0.0, le=100.0)


class EndowmentExitRequest(ZeroPIIModel):
    plan_name: str = Field("Traditional Endowment / LIC Plan", max_length=120)
    annual_premium_inr: float = Field(..., gt=0)
    premium_paying_term_years: int = Field(..., ge=1, le=50)
    policy_term_years: int = Field(..., ge=5, le=60)
    years_already_paid: int = Field(..., ge=0, le=50)
    policy_age_days: int | None = Field(
        None, ge=0, description="If <=30 days, triggers IRDAI 30-day Free-Look full refund check"
    )
    expected_maturity_payout_inr: float = Field(..., gt=0)
    quoted_surrender_value_inr: float | None = Field(
        None, ge=0, description="Estimated via IRDAI 2024 Year-1+ SSV rules if omitted"
    )
    alternative_investment_cagr_pct: float = Field(11.0, ge=4.0, le=18.0)


# ---------------------------------------------------------------------------
# Pillar 3: Corporate GHI & Government Schemes Gap Analyzer
# ---------------------------------------------------------------------------
class CorporateGHIGapRequest(ZeroPIIModel):
    employee_age: int = Field(29, ge=18, le=65)
    city_tier: Literal["metro", "tier1", "tier2"] = "metro"
    employer_ghi_cover_lakhs: float = Field(5.0, ge=0.0, le=50.0)
    covers_parents: bool = False
    parental_copay_pct: float = Field(0.0, ge=0.0, le=50.0)
    room_rent_capped: bool = True
    has_personal_base_policy: bool = False
    personal_base_cover_lakhs: float = Field(0.0, ge=0.0, le=100.0)
    family_members_count: int = Field(2, ge=1, le=8)
    has_pre_existing_conditions: bool = False
    job_switch_planned_within_2yrs: bool = False


class GovtSchemeCheckRequest(ZeroPIIModel):
    age: int = Field(35, ge=1, le=100)
    state_code: str = Field("ALL_INDIA", max_length=16)
    monthly_salary_inr: int | None = Field(None, ge=0)
    is_central_govt_employee_or_pensioner: bool = False
    is_low_income_secc_eligible: bool = False
    has_parents_70plus: bool = False
    has_bank_account: bool = True


# ---------------------------------------------------------------------------
# Pillar 4: Claim Rescue, GraphRAG Dispute Thinking Engine & Escalation Drafter
# ---------------------------------------------------------------------------
class DisputeDossierRequest(ZeroPIIModel):
    insurer_name: str = Field(..., min_length=2, max_length=120)
    policy_category: Literal["health", "motor", "life", "home"] = "health"
    claim_amount_inr: float = Field(..., gt=0)
    rejection_or_deduction_reason: str = Field(..., min_length=10, max_length=1000)
    dispute_tier: Literal["tier1_gro", "tier2_bima_bharosa", "tier3_ombudsman"] = "tier1_gro"
    cited_policy_clause: str | None = Field(None, max_length=500)
    days_since_rejection: int = Field(10, ge=0, le=1000)
    discharge_delay_hours: float | None = Field(None, ge=0.0)


class DisputeThinkRequest(ZeroPIIModel):
    insurer_name: str = Field(..., min_length=2, max_length=120)
    policy_category: Literal["health", "motor", "life", "term_life", "home", "travel", "jewellery"] = "health"
    situation_summary: str = Field(..., min_length=15, max_length=1500)
    what_insurer_did_wrong: str = Field(..., min_length=10, max_length=1200)
    proofs_available: list[
        Literal[
            "policy_copy_cis",
            "rejection_letter",
            "bills_and_records",
            "written_communication",
            "proposal_form",
        ]
    ] = Field(default_factory=list)
    claim_amount_inr: float = Field(..., gt=0)
    policy_years_continuous: float = Field(1.0, ge=0.0, le=40.0)
    days_since_rejection: int = Field(10, ge=0, le=2000)


class GenericJSONResponse(BaseModel):
    status: str = "ok"
    data: dict[str, Any]
