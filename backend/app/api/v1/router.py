"""WhatsInPolicy v1 REST API Router covering all 5 Indian Insurance Categories,
Insurer Analytics Side-View, 7-Node Policy X-Ray, Deliberate Zero-Data Confirmation Gate,
Indian Court Rulings & IRDAI Guides, and DPDP-Safe Traffic/Trust Telemetry.
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, File, Form, Header, HTTPException, Query, Request, UploadFile

from app.agents.orchestrator import PolicyAuditOrchestrator
from app.analytics.telemetry import get_telemetry_store
from app.config import settings
from app.engines.claim_simulator import simulate_health_claim
from app.engines.corporate_gov_engine import (
    analyze_corporate_ghi_gap,
    check_govt_insurance_schemes,
)
from app.engines.decision_engine import build_final_decision_dossier
from app.engines.exit_analyzer import analyze_endowment_exit
from app.engines.market_pulse_engine import (
    generate_dispute_escalation_dossier,
    get_market_pulse_feed,
)
from app.engines.motor_simulator import simulate_motor_claim
from app.engines.policy_recommender import (
    get_insurer_analytics_sideview,
    recommend_policies,
)
from app.ingestion.pdf_extractor import extract_pages_from_pdf_bytes
from app.ingestion.pii_scrubber import scrub_indian_pii
from app.integrations.lakehouse_repo import get_lakehouse_repo
from app.schemas.api_schemas import (
    CommunityReviewRequest,
    CorporateGHIGapRequest,
    DecisionConfirmRequest,
    DisputeDossierRequest,
    EndowmentExitRequest,
    GovtSchemeCheckRequest,
    HealthClaimSimRequest,
    HealthNeedsRequest,
    HomeNeedsRequest,
    JewelleryNeedsRequest,
    MotorClaimSimRequest,
    MotorNeedsRequest,
    PolicyTextAuditRequest,
    TermLifeNeedsRequest,
    TravelNeedsRequest,
)
from app.security.hardening import validate_pdf_upload

router = APIRouter()


def _client_meta(request: Request) -> tuple[str, str]:
    ip = request.client.host if request.client else "anonymous"
    ua = request.headers.get("user-agent", "unknown")
    return ip, ua


# ===========================================================================
# Pillar 1: New Insurance Plan Recommender (Zero-PII -> Top 10 Distinct Insurers)
# ===========================================================================
@router.post("/recommend/health", tags=["Pillar 1: New Plan Recommender"])
def recommend_health_plans(req: HealthNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_health", category="health"
    )
    return res


@router.post("/recommend/motor", tags=["Pillar 1: New Plan Recommender"])
def recommend_motor_plans(req: MotorNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_motor", category="motor"
    )
    return res


@router.post("/recommend/term-life", tags=["Pillar 1: New Plan Recommender"])
def recommend_term_life_plans(req: TermLifeNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_term_life", category="term_life"
    )
    return res


@router.post("/recommend/home", tags=["Pillar 1: New Plan Recommender"])
def recommend_home_plans(req: HomeNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_home", category="home"
    )
    return res


@router.post("/recommend/travel", tags=["Pillar 1: New Plan Recommender"])
def recommend_travel_plans(req: TravelNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_travel", category="travel"
    )
    return res


@router.post("/recommend/jewellery", tags=["Pillar 1: New Plan Recommender"])
def recommend_jewellery_plans(req: JewelleryNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_jewellery", category="jewellery"
    )
    return res


@router.post("/decision/confirm", tags=["Pillar 1: Deliberate Plan Confirmation Gate"])
def confirm_final_plan_choice(req: DecisionConfirmRequest, request: Request) -> dict[str, Any]:
    """Compile 3-Page Personal Decision PDF payload + Verified Zero-Data Official Insurer Redirect."""
    try:
        dossier = build_final_decision_dossier(
            confirmed_plan_id=req.confirmed_plan_id,
            compared_plan_ids=req.compared_plan_ids,
            anonymous_goal_summary=req.anonymous_goal_summary,
            estimated_budget_inr=req.estimated_budget_inr,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    ip, ua = _client_meta(request)
    cat = dossier["decision_sheet_pdf_3page"]["page_1_confirmed_choice_and_alternatives"]["category"]
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="decision_confirm",
        tool_name="decision_confirm",
        category=cat,
    )
    return dossier


# ===========================================================================
# Insurer Analytics Side-View (26 IRDAI-Licensed Insurers)
# ===========================================================================
@router.get("/insurers", tags=["Insurer Analytics Side-View"])
def list_insurers(
    segment: str | None = Query(
        None,
        description="Filter by segment: general, standalone_health, life, or non_life",
    ),
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    items = repo.list_insurers(segment=segment)
    items.sort(
        key=lambda x: x["derived_analytics"]["composite_trust_score"],
        reverse=True,
    )
    return {
        "data_source": repo.backend_source,
        "count": len(items),
        "insurers": items,
    }


@router.get("/insurers/compare", tags=["Insurer Analytics Side-View"])
def compare_insurers(
    ids: str = Query(
        ...,
        description="Comma-separated insurer IDs (e.g. hdfc_ergo,icici_lombard,zurich_kotak_general)",
    ),
) -> dict[str, Any]:
    insurer_ids = [i.strip() for i in ids.split(",") if i.strip()][:6]
    if not insurer_ids:
        raise HTTPException(status_code=400, detail="Provide at least one insurer ID.")
    compared = []
    missing = []
    for ins_id in insurer_ids:
        sideview = get_insurer_analytics_sideview(ins_id)
        if sideview:
            compared.append(sideview)
        else:
            missing.append(ins_id)
    if not compared:
        raise HTTPException(status_code=404, detail=f"No matching insurers found for: {missing}")
    return {"compared_count": len(compared), "missing_ids": missing, "insurers": compared}


@router.get("/insurers/{insurer_id}/analytics", tags=["Insurer Analytics Side-View"])
def insurer_analytics_sideview(insurer_id: str) -> dict[str, Any]:
    sideview = get_insurer_analytics_sideview(insurer_id)
    if not sideview:
        raise HTTPException(
            status_code=404,
            detail=f"Insurer '{insurer_id}' not found. Call GET /api/v1/insurers for valid IDs.",
        )
    return sideview


# ===========================================================================
# Pillar 2: Existing Insurance Policy X-Ray ("All-in-One") & Simulators
# ===========================================================================
@router.post("/audit/text", tags=["Pillar 2: Existing Policy X-Ray"])
def audit_existing_policy_text(req: PolicyTextAuditRequest, request: Request) -> dict[str, Any]:
    orchestrator = PolicyAuditOrchestrator()
    result = orchestrator.run(
        policy_text=req.policy_text,
        category_hint=req.category_hint,
        user_room_preference=req.user_room_preference,
        user_age=req.user_age,
        simulation_question=req.simulation_question,
    )
    ip, ua = _client_meta(request)
    savings = float(result.price_benchmark.get("estimated_annual_savings_inr", 0.0))
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="policy_audit",
        tool_name="audit_text",
        category=result.policy_spec.category,
        traps_found=len(result.red_traps),
        savings_flagged_inr=savings,
    )
    return result.to_dict()


@router.post("/audit/pdf", tags=["Pillar 2: Existing Policy X-Ray"])
async def audit_existing_policy_pdf(
    request: Request,
    file: UploadFile = File(..., description="Policy Wording or CIS PDF (processed 100% in-memory)"),
    category_hint: str = Form("auto"),
    user_room_preference: str = Form("single_private"),
    user_age: int | None = Form(None),
    simulation_question: str | None = Form(None),
) -> dict[str, Any]:
    pdf_bytes = await file.read()
    try:
        validate_pdf_upload(file.filename or "", pdf_bytes, settings.max_upload_bytes)
    except ValueError as exc:
        status = 413 if "exceeds maximum" in str(exc).lower() else 400
        raise HTTPException(status_code=status, detail=str(exc)) from exc

    try:
        extracted = extract_pages_from_pdf_bytes(pdf_bytes)
    except RuntimeError as exc:
        raise HTTPException(status_code=501, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Unable to parse PDF: {exc}") from exc

    if extracted.is_scanned_image_pdf or not extracted.full_text.strip():
        raise HTTPException(
            status_code=422,
            detail=(
                "This PDF appears to be an image-only scan (e.g., vintage LIC/PSU bond). "
                "Use client-side browser OCR + canvas schedule redaction before analyzing."
            ),
        )

    orchestrator = PolicyAuditOrchestrator()
    result = orchestrator.run(
        policy_text=extracted.full_text,
        category_hint=category_hint,
        user_room_preference=user_room_preference,
        user_age=user_age,
        simulation_question=simulation_question,
    )
    ip, ua = _client_meta(request)
    savings = float(result.price_benchmark.get("estimated_annual_savings_inr", 0.0))
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="policy_audit",
        tool_name="audit_pdf",
        category=result.policy_spec.category,
        traps_found=len(result.red_traps),
        savings_flagged_inr=savings,
    )
    return result.to_dict()


@router.post("/privacy/redact-preview", tags=["Pillar 2: Existing Policy X-Ray"])
def redact_preview(payload: PolicyTextAuditRequest) -> dict[str, Any]:
    """Verify Indian PII redaction before running full analysis."""
    return scrub_indian_pii(payload.policy_text).to_dict()


@router.post("/simulate/health-claim", tags=["Pillar 2: Deterministic Math Simulators"])
def simulate_health_claim_endpoint(req: HealthClaimSimRequest, request: Request) -> dict[str, Any]:
    res = simulate_health_claim(**req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="simulation",
        tool_name="simulate_health_claim",
        category="health",
        traps_found=1 if res["proportionate_deduction_triggered"] else 0,
        savings_flagged_inr=float(res["user_out_of_pocket_inr"]),
    )
    return res


@router.post("/simulate/motor-claim", tags=["Pillar 2: Deterministic Math Simulators"])
def simulate_motor_claim_endpoint(req: MotorClaimSimRequest, request: Request) -> dict[str, Any]:
    res = simulate_motor_claim(**req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="simulation",
        tool_name="simulate_motor_claim",
        category="motor",
        traps_found=1 if res["shock_level"] in ("TOTAL_REJECTION_TRAP", "HIGH_SHOCK") else 0,
        savings_flagged_inr=float(res["user_out_of_pocket_inr"]),
    )
    return res


@router.post("/simulate/endowment-exit", tags=["Pillar 2: Deterministic Math Simulators"])
def simulate_endowment_exit_endpoint(req: EndowmentExitRequest, request: Request) -> dict[str, Any]:
    res = analyze_endowment_exit(**req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="simulation",
        tool_name="simulate_endowment_exit",
        category="endowment_ulip",
        traps_found=1 if res["decision"] != "HOLD_TO_MATURITY" else 0,
    )
    return res


# ===========================================================================
# Pillar 3: Corporate GHI & Indian Government Schemes
# ===========================================================================
@router.post("/corporate/ghi-gap", tags=["Pillar 3: Corporate & Govt Cover"])
def corporate_ghi_gap(req: CorporateGHIGapRequest, request: Request) -> dict[str, Any]:
    res = analyze_corporate_ghi_gap(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="simulation", tool_name="corporate_ghi_gap", category="corporate_ghi"
    )
    return res


@router.post("/govt-schemes/check", tags=["Pillar 3: Corporate & Govt Cover"])
def check_govt_schemes(req: GovtSchemeCheckRequest, request: Request) -> dict[str, Any]:
    res = check_govt_insurance_schemes(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="govt_schemes_check", category="govt_scheme"
    )
    return res


@router.get("/govt-schemes", tags=["Pillar 3: Corporate & Govt Cover"])
def list_govt_schemes() -> dict[str, Any]:
    repo = get_lakehouse_repo()
    schemes = repo.list_govt_schemes()
    return {"count": len(schemes), "schemes": schemes}


# ===========================================================================
# Pillar 4: Market Pulse, Indian Court Rulings, IRDAI Guides & Dispute Rescue
# ===========================================================================
@router.get("/market-pulse", tags=["Pillar 4: Legal, IRDAI & Claim Rescue"])
def market_pulse(
    category: str = Query("all", description="Filter by category: all, health, life, govt_scheme"),
) -> dict[str, Any]:
    return get_market_pulse_feed(category=category)


@router.get("/legal/rulings", tags=["Pillar 4: Legal, IRDAI & Claim Rescue"])
def list_supreme_court_rulings(
    category: str = Query("all", description="Filter by category: all, health, motor, term_life, home, travel, jewellery"),
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    rulings = repo.list_court_rulings(category=category)
    return {"category_filter": category, "count": len(rulings), "rulings": rulings}


@router.get("/guides", tags=["Pillar 4: Legal, IRDAI & Claim Rescue"])
def list_irdai_guides(
    category: str = Query("all", description="Filter by category"),
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    guides = repo.list_process_guides(category=category)
    return {"category_filter": category, "count": len(guides), "guides": guides}


@router.get("/guides/{slug}", tags=["Pillar 4: Legal, IRDAI & Claim Rescue"])
def get_irdai_guide_detail(slug: str) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    guide = repo.get_process_guide(slug)
    if not guide:
        raise HTTPException(status_code=404, detail=f"Guide '{slug}' not found.")
    return guide


@router.post("/dispute/dossier", tags=["Pillar 4: Legal, IRDAI & Claim Rescue"])
def generate_dispute_dossier(req: DisputeDossierRequest, request: Request) -> dict[str, Any]:
    res = generate_dispute_escalation_dossier(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="dispute_dossier",
        tool_name="dispute_dossier",
        category=req.policy_category,
    )
    return res


# ===========================================================================
# Pillar 5: DPDP-Safe Public Trust Strip, Operator Traffic Analytics & Reviews
# ===========================================================================
@router.get("/stats/public", tags=["Trust, Popularity & Zero-PII Analytics"])
def get_public_trust_strip() -> dict[str, Any]:
    """Powers homepage Trust Seal & Live Usage Counters without cookies or fake numbers."""
    repo = get_lakehouse_repo()
    store = get_telemetry_store(settings.telemetry_db_path)
    return store.get_public_trust_stats(
        insurers_indexed=len(repo.list_insurers()),
        plans_indexed=len(repo.list_plans()),
        court_rulings_indexed=len(repo.list_court_rulings()),
    )


@router.get("/stats/operator", tags=["Trust, Popularity & Zero-PII Analytics"])
def get_operator_traffic_dashboard(
    x_operator_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Operator-only aggregate traffic, DAU, tool popularity & latency p50/p95 dashboard (zero PII)."""
    if settings.operator_api_key and x_operator_key != settings.operator_api_key:
        raise HTTPException(status_code=401, detail="Valid X-Operator-Key header required.")
    return get_telemetry_store(settings.telemetry_db_path).get_operator_analytics()


@router.get("/reviews", tags=["Trust, Popularity & Zero-PII Analytics"])
def list_community_reviews(
    category: str = Query("all"),
    limit: int = Query(20, ge=1, le=100),
) -> dict[str, Any]:
    return get_telemetry_store(settings.telemetry_db_path).list_reviews(
        category=category, limit=limit
    )


@router.post("/reviews", tags=["Trust, Popularity & Zero-PII Analytics"])
def submit_community_review(req: CommunityReviewRequest) -> dict[str, Any]:
    """Accept an anonymous community review (automatically scrubbed of any accidental Indian PII)."""
    return get_telemetry_store(settings.telemetry_db_path).add_review(**req.model_dump())
