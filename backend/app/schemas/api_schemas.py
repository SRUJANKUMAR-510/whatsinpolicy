"""Strict Pydantic v2 request/response contracts for WhatsInPolicy API.

ZERO-PII CONTRACT: Notice that NO intake schema accepts phone number, email,
full name, Aadhaar, PAN, or residential address. `extra='forbid'` actively
rejects accidental PII keys at the API boundary.
"""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


class ZeroPIIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


# ---------------------------------------------------------------------------
# Pillar 1: New Insurance Plan Recommender (Needs & Budget -> Top 10 Plans)
# ---------------------------------------------------------------------------
class HealthNeedsRequest(ZeroPIIModel):
    category: Literal["health"] = "health"
    age: int = Field(..., ge=18, le=85, description="Primary applicant age (years)")
    family_size: int = Field(1, ge=1, le=8, description="Total members to cover")
    covers_seniors_60plus: bool = Field(
        False, description="Whether any covered member is aged 60+"
    )
    city_tier: Literal["metro", "tier1", "tier2"] = "metro"
    target_sum_insured_lakhs: int = Field(10, ge=5, le=100)
    annual_budget_inr: int = Field(18000, ge=3000, le=500000)
    pre_existing_conditions: list[
        Literal["none", "diabetes", "hypertension", "thyroid", "asthma", "cardiac", "other"]
    ] = Field(default_factory=lambda: ["none"])
    room_preference: Literal["single_private", "any_room", "shared"] = "single_private"
    wants_consumables_cover: bool = True
    existing_corporate_cover_lakhs: int = Field(0, ge=0, le=50)
    top_n: int = Field(10, ge=1, le=12, description="Number of diverse insurers to rank")


class MotorNeedsRequest(ZeroPIIModel):
    category: Literal["motor"] = "motor"
    vehicle_type: Literal["car", "two_wheeler", "ev"] = "car"
    vehicle_age_years: float = Field(2.0, ge=0.0, le=20.0)
    idv_inr: int = Field(700000, ge=25000, le=15000000)
    city_tier: Literal["metro", "tier1", "tier2"] = "metro"
    flood_prone_city: bool = True
    ncb_pct: int = Field(20, ge=0, le=50)
    annual_budget_inr: int = Field(22000, ge=1000, le=300000)
    wants_zero_dep: bool = True
    wants_engine_protect: bool = True
    wants_rti: bool = False
    top_n: int = Field(10, ge=1, le=10)


class TermLifeNeedsRequest(ZeroPIIModel):
    category: Literal["term_life"] = "term_life"
    age: int = Field(30, ge=18, le=65)
    annual_income_inr: int = Field(1200000, ge=200000, le=100000000)
    dependents_count: int = Field(2, ge=0, le=10)
    existing_loans_inr: int = Field(0, ge=0, le=200000000)
    is_smoker: bool = False
    target_cover_crores: float | None = Field(
        None, ge=0.25, le=25.0, description="Optional override; computed deterministically if omitted"
    )
    annual_budget_inr: int = Field(18000, ge=3000, le=500000)
    top_n: int = Field(10, ge=1, le=10)


class HomeNeedsRequest(ZeroPIIModel):
    category: Literal["home"] = "home"
    ownership: Literal["owner", "renter"] = "owner"
    rebuild_value_inr: int = Field(5000000, ge=500000, le=200000000)
    contents_value_inr: int = Field(1000000, ge=100000, le=50000000)
    flood_or_quake_zone: bool = True
    annual_budget_inr: int = Field(6000, ge=500, le=100000)
    top_n: int = Field(10, ge=1, le=10)


class TravelNeedsRequest(ZeroPIIModel):
    category: Literal["travel"] = "travel"
    destination_region: Literal[
        "schengen_europe", "us_canada", "asia_middle_east", "worldwide", "domestic"
    ] = "schengen_europe"
    trip_days: int = Field(10, ge=1, le=365)
    traveller_age: int = Field(30, ge=1, le=85)
    travellers_count: int = Field(1, ge=1, le=10)
    wants_ped_cover: bool = False
    wants_adventure_sports: bool = False
    annual_budget_inr: int = Field(3500, ge=300, le=100000)
    top_n: int = Field(10, ge=1, le=10)


class JewelleryNeedsRequest(ZeroPIIModel):
    category: Literal["jewellery"] = "jewellery"
    jewellery_value_inr: int = Field(500000, ge=50000, le=50000000)
    worn_outside_home: bool = True
    international_travel_needed: bool = False
    annual_budget_inr: int = Field(7000, ge=500, le=500000)
    top_n: int = Field(10, ge=1, le=10)


class DecisionConfirmRequest(ZeroPIIModel):
    confirmed_plan_id: str = Field(..., min_length=3, max_length=80)
    compared_plan_ids: list[str] = Field(default_factory=list, max_length=5)
    anonymous_goal_summary: str | None = Field(None, max_length=240)
    estimated_budget_inr: int | None = Field(None, ge=300, le=1000000)


class CommunityReviewRequest(ZeroPIIModel):
    display_alias: str = Field(..., min_length=2, max_length=40)
    role_label: str = Field("Policyholder", min_length=2, max_length=60)
    category: Literal["health", "term_life", "motor", "travel", "home", "jewellery", "corporate_ghi", "general"] = "general"
    rating: int = Field(..., ge=1, le=5)
    comment: str = Field(..., min_length=12, max_length=800)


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
        "auto", "health", "motor", "term_life", "endowment_ulip", "corporate_ghi", "home"
    ] = "auto"
    user_room_preference: Literal["single_private", "shared", "any"] = "single_private"
    user_age: int | None = Field(None, ge=15, le=90)
    simulation_question: str | None = Field(
        None,
        max_length=500,
        description="Optional natural-language question to run through Hybrid BM25+Vector RAG",
    )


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
    monthly_salary_inr: int | None = Field(None, ge=0)
    is_central_govt_employee_or_pensioner: bool = False
    is_low_income_secc_eligible: bool = False
    has_parents_70plus: bool = False
    has_bank_account: bool = True


# ---------------------------------------------------------------------------
# Pillar 4: Claim Rescue & 3-Tier Dispute Escalation Dossier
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


class GenericJSONResponse(BaseModel):
    status: str = "ok"
    data: dict[str, Any]
