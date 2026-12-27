"""Core pure-Python domain models (Hexagonal Architecture).

Keeping domain models free of web framework dependencies ensures identical
deterministic math, policy schemas, and citation structures run natively inside
both the FastAPI backend and Databricks PySpark/MLflow jobs.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any


@dataclass
class ClauseCitation:
    """Mandatory verbatim evidence backing every finding (Zero-Hallucination Guardrail)."""

    page_number: int
    section: str
    verbatim_quote: str
    verified: bool = False


@dataclass
class RedactionFinding:
    entity_type: str
    count: int
    placeholder: str


@dataclass
class RedactionReport:
    redacted_text: str
    total_redactions: int
    findings: list[RedactionFinding]
    document_sha256_post_redaction: str
    pii_leak_detected_post_scan: bool = False

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class HealthPolicyPlugin:
    room_rent_type: str = "unknown"  # no_limit | single_private | pct_of_si | fixed_inr | unknown
    room_rent_pct_of_si: float | None = None
    room_rent_fixed_inr: float | None = None
    copay_pct: float = 0.0
    deductible_inr: float = 0.0
    ped_waiting_months: int | None = None
    specific_illness_waiting_months: int | None = None
    initial_waiting_days: int = 30
    consumables_covered: bool | None = None
    restoration_available: bool | None = None
    disease_sublimits: list[str] = field(default_factory=list)
    maternity_covered: bool | None = None
    zone_copay_clause: bool = False
    daycare_covered: bool | None = None
    pre_post_hosp_days: str | None = None
    ncb_bonus_pct: float | None = None
    modern_treatments_covered: bool | None = None


@dataclass
class MotorPolicyPlugin:
    vehicle_type: str = "car"  # car | two_wheeler | ev
    cover_type: str = "comprehensive"  # comprehensive | third_party_only | standalone_od
    idv_inr: float | None = None
    vehicle_age_years: float | None = None
    zero_depreciation: bool = False
    engine_hydrostatic_protect: bool = False
    return_to_invoice: bool = False
    consumables_cover: bool = False
    ev_battery_protect: bool = False
    roadside_assistance: bool = False
    key_replacement: bool = False
    compulsory_deductible_inr: float = 1000.0
    voluntary_deductible_inr: float = 0.0
    ncb_pct: float = 0.0


@dataclass
class LifeEndowmentPlugin:
    plan_subtype: str = "unknown"  # pure_term | endowment | money_back | ulip | whole_life
    annual_premium_inr: float | None = None
    premium_paying_term_years: int | None = None
    policy_term_years: int | None = None
    years_paid: int | None = None
    guaranteed_maturity_inr: float | None = None
    estimated_bonus_inr: float = 0.0
    current_surrender_value_inr: float | None = None
    policy_age_days: int | None = None
    nominee_registered: bool | None = None
    section_45_protected: bool = False


@dataclass
class CorporateGHIPlugin:
    employer_sum_insured_inr: float | None = None
    covers_parents: bool = False
    parental_copay_pct: float = 0.0
    room_rent_capped: bool = False
    day1_ped_covered: bool = True
    maternity_limit_inr: float | None = None


@dataclass
class HomeCommercialPlugin:
    property_type: str = "home"  # home | rented_contents | shop_sme | commercial
    sum_insured_inr: float | None = None
    actual_rebuild_or_stock_value_inr: float | None = None
    waiver_of_underinsurance: bool = False
    flood_earthquake_covered: bool = True
    named_perils_only: bool = True


@dataclass
class TravelPolicyPlugin:
    destination_region: str = "international"
    medical_deductible_usd: float = 0.0
    ped_emergency_covered: bool = False
    schengen_compliant: bool = False
    adventure_sports_covered: bool = False
    cashless_network: bool = True


@dataclass
class ValuablesMiscPolicyPlugin:
    asset_subtype: str = "valuables_general"  # jewellery_watches | gadgets_electronics | personal_cyber | pet | art_antiques | bicycle_hobby
    agreed_value_basis: bool = False
    single_article_sublimit_present: bool = False
    worldwide_all_risk: bool = False
    compulsory_deductible_pct: float = 0.0
    strict_reporting_window_hours: int | None = None


@dataclass
class BasePolicySpec:
    """Universal Base Schema (70%) + Modular Category Plugin (30%)."""

    category: str  # health | motor | term_life | endowment_ulip | corporate_ghi | home | travel | jewellery | unknown
    insurer_name: str = "Unknown Insurer"
    insurer_id: str | None = None
    plan_name: str = "Uploaded Policy Document"
    uin: str | None = None
    sum_insured_inr: float | None = None
    annual_premium_inr: float | None = None
    purchase_year: int | None = None
    policy_term_summary: str | None = None
    free_look_days: int = 30
    moratorium_months: int | None = None
    extraction_mode: str = "deterministic_parser"
    health: HealthPolicyPlugin | None = None
    motor: MotorPolicyPlugin | None = None
    life: LifeEndowmentPlugin | None = None
    corporate_ghi: CorporateGHIPlugin | None = None
    home: HomeCommercialPlugin | None = None
    travel: TravelPolicyPlugin | None = None
    valuables: ValuablesMiscPolicyPlugin | None = None
    citations: list[ClauseCitation] = field(default_factory=list)
    raw_exclusions_found: list[str] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class AuditFinding:
    """Single Traffic-Light finding backed by verbatim clause citation."""

    severity: str  # green | amber | red
    code: str
    title: str
    plain_english_explanation: str
    financial_impact_hint: str
    citation: ClauseCitation


@dataclass
class HoldOrExitVerdict:
    action: str  # HOLD | HOLD_WITH_TOPUP | PORT_OR_UPGRADE | FREE_LOOK_CANCEL | CONVERT_TO_PAID_UP | SURRENDER_AND_REINVEST
    headline: str
    confidence: str  # high | medium
    reasoning: list[str]
    next_steps: list[str]


@dataclass
class PolicyAuditResult:
    policy_spec: BasePolicySpec
    transparency_score: int  # 0-100
    overall_traffic_light: str  # green | amber | red
    pros: list[AuditFinding]
    watchouts: list[AuditFinding]
    red_traps: list[AuditFinding]
    hold_or_exit: HoldOrExitVerdict
    proposal_obligations: list[str]
    insurer_analytics: dict[str, Any] | None = None
    price_benchmark: dict[str, Any] = field(default_factory=dict)
    matched_court_rulings: list[dict[str, Any]] = field(default_factory=list)
    grounding_report: dict[str, Any] = field(default_factory=dict)
    redaction_summary: dict[str, Any] = field(default_factory=dict)
    truth_sheet_pdf_payload: dict[str, Any] = field(default_factory=dict)
    agent_trace: list[dict[str, Any]] = field(default_factory=list)
    complete_feature_matrix: list[dict[str, Any]] = field(default_factory=list)
    crisis_walkthrough: dict[str, Any] = field(default_factory=dict)
    peer_comparison: dict[str, Any] = field(default_factory=dict)
    buy_verdict_timeline: dict[str, Any] = field(default_factory=dict)
    financial_terms_glossary: list[dict[str, str]] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)
