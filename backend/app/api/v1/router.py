"""WhatsInPolicy v2 REST API Router covering:
- Pillar 1: Compare & Buy (Full IRDAI Underwriting Intake -> 10+ Ranked Insurer Plans)
- Insurer Analytics Side-View (Indian Insurers' Track Record & Side-by-Side Analytics)
- Pillar 2: 7-Node Cyclic Reflective Policy X-Ray + Deterministic ₹ Simulators
- Pillar 3: Corporate GHI Gap + Searchable Central, State, LIC & India Post Schemes
- Pillar 4: Searchable Supreme Court / HC / NCDRC / Ombudsman Rulings + GraphRAG Dispute Thinking Engine
- Pillar 5: Live SQLite-Backed Zero-PII Reviews, Feature Suggestions & Operator Telemetry
"""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, File, Form, Header, HTTPException, Query, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse

from app.agents.orchestrator import PolicyAuditOrchestrator
from app.analytics.telemetry import get_telemetry_store
from app.config import settings
from app.db.postgres_store import get_postgres_store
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
from app.engines.policy_copilot import (
    ask_policy_copilot,
    format_sse_event,
    stream_policy_copilot_events,
)
from app.engines.policy_recommender import (
    get_insurer_analytics_sideview,
    recommend_policies,
)
from app.ingestion.pdf_extractor import (
    PdfPasswordRequiredError,
    extract_pages_from_docx_bytes,
    extract_pages_from_pdf_bytes,
)
from app.ingestion.pii_scrubber import scrub_indian_pii
from app.integrations.lakehouse_repo import get_lakehouse_repo
from app.schemas.api_schemas import (
    CommunityReviewRequest,
    CorporateGHIGapRequest,
    DecisionConfirmRequest,
    DisputeDossierRequest,
    DisputeThinkRequest,
    EndowmentExitRequest,
    FeatureSuggestionRequest,
    GovtSchemeCheckRequest,
    HealthClaimSimRequest,
    HealthNeedsRequest,
    HomeNeedsRequest,
    JewelleryNeedsRequest,
    MotorClaimSimRequest,
    MotorNeedsRequest,
    PolicyCopilotRequest,
    PolicyTextAuditRequest,
    TermLifeNeedsRequest,
    TravelNeedsRequest,
)
from app.security.hardening import validate_docx_upload, validate_pdf_upload
from app.security.turnstile import verify_turnstile_token

router = APIRouter()


def _client_meta(request: Request) -> tuple[str, str]:
    cf_ip = request.headers.get("cf-connecting-ip", "").strip()
    xff = request.headers.get("x-forwarded-for", "").strip()
    ip = cf_ip or (xff.split(",")[0].strip() if xff else "") or (request.client.host if request.client else "anonymous")
    ua = request.headers.get("user-agent", "unknown")
    return ip[:64], ua


# ===========================================================================
# Pillar 1: Compare & Buy (Zero-PII IRDAI Underwriting -> 10+ Ranked Plans)
# ===========================================================================
@router.post("/recommend/health", tags=["Pillar 1: Compare & Buy Plan Matcher"])
def recommend_health_plans(req: HealthNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_health", category="health"
    )
    return res


@router.post("/recommend/motor", tags=["Pillar 1: Compare & Buy Plan Matcher"])
def recommend_motor_plans(req: MotorNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_motor", category="motor"
    )
    return res


@router.post("/recommend/term-life", tags=["Pillar 1: Compare & Buy Plan Matcher"])
def recommend_term_life_plans(req: TermLifeNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_term_life", category="term_life"
    )
    return res


@router.post("/recommend/home", tags=["Pillar 1: Compare & Buy Plan Matcher"])
def recommend_home_plans(req: HomeNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_home", category="home"
    )
    return res


@router.post("/recommend/travel", tags=["Pillar 1: Compare & Buy Plan Matcher"])
def recommend_travel_plans(req: TravelNeedsRequest, request: Request) -> dict[str, Any]:
    res = recommend_policies(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="recommend_travel", category="travel"
    )
    return res


@router.post("/recommend/jewellery", tags=["Pillar 1: Compare & Buy Plan Matcher"])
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
            asset_subtype=req.asset_subtype,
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
# Indian Insurers Track Record & Side-by-Side Analytics
# ===========================================================================
@router.get("/insurers", tags=["Indian Insurers Track Record"])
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


@router.get("/insurers/compare", tags=["Indian Insurers Track Record"])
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


@router.get("/insurers/{insurer_id}/analytics", tags=["Indian Insurers Track Record"])
def insurer_analytics_sideview(insurer_id: str) -> dict[str, Any]:
    sideview = get_insurer_analytics_sideview(insurer_id)
    if not sideview:
        raise HTTPException(
            status_code=404,
            detail=f"Insurer '{insurer_id}' not found. Call GET /api/v1/insurers for valid IDs.",
        )
    return sideview


# ===========================================================================
# Pillar 2: Existing Policy X-Ray (Cyclic LangGraph) & ₹ Simulators
# ===========================================================================
@router.post("/audit/text", tags=["Pillar 2: Existing Policy X-Ray"])
def audit_existing_policy_text(req: PolicyTextAuditRequest, request: Request) -> dict[str, Any]:
    orchestrator = PolicyAuditOrchestrator()
    result = orchestrator.run(
        policy_text=req.policy_text,
        category_hint=req.category_hint,
        user_room_preference=req.user_room_preference,
        user_age=req.user_age,
        purchase_year=req.purchase_year,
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
    purchase_year: int | None = Form(None),
    pdf_password: str | None = Form(None),
    simulation_question: str | None = Form(None),
) -> dict[str, Any]:
    file_bytes = await file.read()
    fname = (file.filename or "").strip()
    is_docx = fname.lower().endswith(".docx")
    try:
        if is_docx:
            validate_docx_upload(fname, file_bytes, settings.max_upload_bytes)
        else:
            validate_pdf_upload(fname, file_bytes, settings.max_upload_bytes)
    except ValueError as exc:
        status = 413 if "exceeds maximum" in str(exc).lower() else 400
        raise HTTPException(status_code=status, detail=str(exc)) from exc

    try:
        if is_docx:
            extracted = await run_in_threadpool(extract_pages_from_docx_bytes, file_bytes)
        else:
            extracted = await run_in_threadpool(
                extract_pages_from_pdf_bytes, file_bytes, password=pdf_password
            )
    except PdfPasswordRequiredError as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "code": "PDF_PASSWORD_REQUIRED",
                "message": str(exc),
            },
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=501, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail={
                "code": "PDF_PARSE_ERROR",
                "message": f"Could not read this PDF file directly ({exc}). Trying local browser scan instead.",
            },
        ) from exc

    if extracted.is_scanned_image_pdf or not extracted.full_text.strip():
        raise HTTPException(
            status_code=422,
            detail={
                "code": "SCANNED_IMAGE_PDF",
                "message": (
                    "This PDF contains scanned page images rather than selectable text. "
                    "WhatsInPolicy can read it privately inside your browser."
                ),
            },
        )

    orchestrator = PolicyAuditOrchestrator()
    result = await run_in_threadpool(
        orchestrator.run,
        policy_text=extracted.full_text,
        category_hint=category_hint,
        user_room_preference=user_room_preference,
        user_age=user_age,
        purchase_year=purchase_year,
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


@router.post("/audit/ask", tags=["Pillar 2: Existing Policy X-Ray"])
def ask_policy_copilot_endpoint(req: PolicyCopilotRequest, request: Request) -> dict[str, Any]:
    """Zero-PII, zero-retention Policy Co-Pilot powered by Gemini Interactions API (`gemini-helium`)."""
    res = ask_policy_copilot(
        policy_text=req.policy_text,
        question=req.question,
        history=[t.model_dump() for t in req.history],
        language=req.language,
        category_hint=req.category_hint,
        audit_summary=req.audit_summary.model_dump() if req.audit_summary else None,
    )
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="policy_copilot",
        tool_name="audit_ask",
        category=req.category_hint,
    )
    return res


@router.post("/audit/ask/stream", tags=["Pillar 2: Existing Policy X-Ray"])
def stream_policy_copilot_endpoint(req: PolicyCopilotRequest, request: Request) -> StreamingResponse:
    """Real-time SSE streaming Policy Co-Pilot powered by Gemini Interactions API (`gemini-helium`)."""
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="policy_copilot",
        tool_name="audit_ask_stream",
        category=req.category_hint,
    )

    history_dicts = [t.model_dump() for t in req.history]
    summary_dict = req.audit_summary.model_dump() if req.audit_summary else None

    def _event_generator():
        for ev in stream_policy_copilot_events(
            policy_text=req.policy_text,
            question=req.question,
            history=history_dicts,
            language=req.language,
            category_hint=req.category_hint,
            audit_summary=summary_dict,
        ):
            yield format_sse_event(ev["event"], ev["data"])

    return StreamingResponse(
        _event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-store",
            "X-Accel-Buffering": "no",
        },
    )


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
# Pillar 3: Corporate GHI & Central / State / LIC / India Post Schemes
# ===========================================================================
@router.post("/corporate/ghi-gap", tags=["Pillar 3: Corporate & Public Schemes"])
def corporate_ghi_gap(req: CorporateGHIGapRequest, request: Request) -> dict[str, Any]:
    res = analyze_corporate_ghi_gap(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="simulation", tool_name="corporate_ghi_gap", category="corporate_ghi"
    )
    return res


@router.post("/govt-schemes/check", tags=["Pillar 3: Corporate & Public Schemes"])
def check_govt_schemes(req: GovtSchemeCheckRequest, request: Request) -> dict[str, Any]:
    res = check_govt_insurance_schemes(req.model_dump())
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip, user_agent=ua, event_type="recommendation", tool_name="govt_schemes_check", category="govt_scheme"
    )
    return res


@router.get("/govt-schemes", tags=["Pillar 3: Corporate & Public Schemes"])
def list_govt_schemes(
    q: str = Query("", description="Hybrid FTS5 + Vector search query"),
    group: str = Query("all", description="Filter: all, central_govt, state_govt, lic_public, india_post"),
    state: str = Query("all", description="State code filter (e.g. KA, TN, MH, AP, TS, KL, RJ, GJ, WB, OD, DL, UP, PB, MP)"),
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    schemes = repo.search_govt_schemes(query=q, scheme_group=group, state_code=state)
    return {
        "search_backend": repo.vector_store.active_backend,
        "group_filter": group,
        "state_filter": state,
        "query": q,
        "count": len(schemes),
        "schemes": schemes,
    }


# ===========================================================================
# Pillar 4: Market Pulse, Searchable Indian Rulings, GraphRAG Dispute Engine
# ===========================================================================
@router.get("/market-pulse", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
def market_pulse(
    category: str = Query("all", description="Filter by category: all, health, life, govt_scheme"),
) -> dict[str, Any]:
    return get_market_pulse_feed(category=category)


@router.get("/legal/rulings", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
def list_supreme_court_rulings(
    q: str = Query("", description="Hybrid FTS5 + Vector search query across SC/HC/NCDRC/Ombudsman rulings"),
    category: str = Query("all", description="Filter by category: all, health, motor, term_life, home, travel, jewellery"),
    court: str = Query("all", description="Filter: all, supreme_court, high_court, ncdrc, ombudsman"),
    hot_only: bool = Query(False, description="Show only hottest/most-cited landmark rulings"),
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    rulings = repo.search_court_rulings(
        query=q,
        category=category,
        court_filter=court,
        hot_only=hot_only,
    )
    return {
        "search_backend": repo.vector_store.active_backend,
        "query": q,
        "category_filter": category,
        "court_filter": court,
        "hot_only": hot_only,
        "count": len(rulings),
        "rulings": rulings,
    }


@router.get("/guides", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
def list_irdai_guides(
    category: str = Query("all", description="Filter by category"),
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    guides = repo.list_process_guides(category=category)
    return {"category_filter": category, "count": len(guides), "guides": guides}


@router.get("/guides/{slug}", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
def get_irdai_guide_detail(slug: str) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    guide = repo.get_process_guide(slug)
    if not guide:
        raise HTTPException(status_code=404, detail=f"Guide '{slug}' not found.")
    return guide


@router.post("/dispute/dossier", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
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


@router.post("/dispute/think", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
def run_dispute_thinking_engine(req: DisputeThinkRequest, request: Request) -> dict[str, Any]:
    """C2 GraphRAG Dispute Thinking Engine: audits proofs, insurer patterns, IRDAI rules & SC precedents."""
    repo = get_lakehouse_repo()
    kg = repo.get_knowledge_graph()
    res = kg.run_dispute_thinking_graph(
        insurer_name=req.insurer_name,
        policy_category=req.policy_category,
        situation_summary=req.situation_summary,
        what_insurer_did_wrong=req.what_insurer_did_wrong,
        proofs_available=req.proofs_available,
        claim_amount_inr=req.claim_amount_inr,
        policy_years_continuous=req.policy_years_continuous,
        days_since_rejection=req.days_since_rejection,
    )
    ip, ua = _client_meta(request)
    get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
        client_ip=ip,
        user_agent=ua,
        event_type="dispute_think",
        tool_name="dispute_thinking_graphrag",
        category=req.policy_category,
    )
    return res


@router.get("/knowledge/graph-summary", tags=["Pillar 4: Legal, IRDAI & Dispute Thinking"])
def knowledge_graph_summary() -> dict[str, Any]:
    """Expose live Indian Insurance Knowledge Graph & Ontology node/edge statistics."""
    repo = get_lakehouse_repo()
    return {
        "knowledge_graph": repo.get_knowledge_graph().get_summary(),
        "database_health": repo.db.get_db_health(),
        "vector_backend": repo.vector_store.active_backend,
    }


# ===========================================================================
# Pillar 5: Live DB Reviews, Feature Suggestions & DPDP-Safe Trust Telemetry
# ===========================================================================
@router.get("/stats/public", tags=["Trust, Reviews & Zero-PII Analytics"])
def get_public_trust_strip() -> dict[str, Any]:
    """Powers homepage Trust Seal & Live Usage Counters without cookies or fake numbers."""
    repo = get_lakehouse_repo()
    store = get_telemetry_store(settings.telemetry_db_path)
    stats = store.get_public_trust_stats(
        insurers_indexed=len(repo.list_insurers()),
        plans_indexed=len(repo.list_plans()),
        court_rulings_indexed=len(repo.list_court_rulings()),
    )
    stats["verified_catalog_coverage"]["public_govt_schemes_indexed"] = len(repo.list_govt_schemes())
    stats["verified_catalog_coverage"]["knowledge_graph_nodes"] = repo.get_knowledge_graph().get_summary()["total_nodes"]
    return stats


@router.get("/stats/operator", tags=["Trust, Reviews & Zero-PII Analytics"])
def get_operator_traffic_dashboard(
    x_operator_key: str | None = Header(default=None),
) -> dict[str, Any]:
    if settings.operator_api_key and x_operator_key != settings.operator_api_key:
        raise HTTPException(status_code=401, detail="Valid X-Operator-Key header required.")
    return get_telemetry_store(settings.telemetry_db_path).get_operator_analytics()


@router.get("/reviews", tags=["Trust, Reviews & Zero-PII Analytics"])
def list_community_reviews(
    category: str = Query("all"),
    limit: int = Query(20, ge=1, le=100),
) -> dict[str, Any]:
    pg = get_postgres_store()
    if pg is not None:
        try:
            return pg.list_reviews(category=category, limit=limit)
        except Exception:
            pass
    return get_telemetry_store(settings.telemetry_db_path).list_reviews(
        category=category, limit=limit
    )


@router.post("/reviews", tags=["Trust, Reviews & Zero-PII Analytics"])
def submit_community_review(req: CommunityReviewRequest, request: Request) -> dict[str, Any]:
    """Persist an anonymous community review in Supabase Postgres (if set) or local SQLite."""
    ip, _ = _client_meta(request)
    ok, reason = verify_turnstile_token(req.turnstile_token, remote_ip=ip)
    if not ok:
        raise HTTPException(status_code=400, detail=reason)
    review_data = req.model_dump(exclude={"turnstile_token"})
    pg = get_postgres_store()
    if pg is not None:
        try:
            return pg.add_review(**review_data)
        except Exception:
            pass
    return get_telemetry_store(settings.telemetry_db_path).add_review(**review_data)


@router.get("/suggestions", tags=["Trust, Reviews & Zero-PII Analytics"])
def list_feature_suggestions(limit: int = Query(30, ge=1, le=100)) -> dict[str, Any]:
    pg = get_postgres_store()
    if pg is not None:
        try:
            return pg.list_feature_suggestions(limit=limit)
        except Exception:
            pass
    repo = get_lakehouse_repo()
    return repo.db.list_feature_suggestions(limit=limit)


@router.post("/suggestions", tags=["Trust, Reviews & Zero-PII Analytics"])
def submit_feature_suggestion(req: FeatureSuggestionRequest, request: Request) -> dict[str, Any]:
    """Persist a user feature suggestion / change request in Supabase Postgres or local SQLite."""
    ip, _ = _client_meta(request)
    ok, reason = verify_turnstile_token(req.turnstile_token, remote_ip=ip)
    if not ok:
        raise HTTPException(status_code=400, detail=reason)
    suggestion_data = req.model_dump(exclude={"turnstile_token"})
    pg = get_postgres_store()
    if pg is not None:
        try:
            return pg.add_feature_suggestion(**suggestion_data)
        except Exception:
            pass
    repo = get_lakehouse_repo()
    return repo.db.add_feature_suggestion(**suggestion_data)


@router.post("/suggestions/{suggestion_id}/upvote", tags=["Trust, Reviews & Zero-PII Analytics"])
def upvote_feature_suggestion(suggestion_id: int) -> dict[str, Any]:
    pg = get_postgres_store()
    if pg is not None:
        try:
            updated = pg.upvote_feature_suggestion(suggestion_id)
            if not updated:
                raise HTTPException(status_code=404, detail=f"Suggestion #{suggestion_id} not found.")
            return updated
        except HTTPException:
            raise
        except Exception:
            pass
    repo = get_lakehouse_repo()
    updated = repo.db.upvote_feature_suggestion(suggestion_id)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Suggestion #{suggestion_id} not found.")
    return updated
