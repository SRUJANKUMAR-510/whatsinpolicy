"""FastAPI Application Entrypoint for WhatsInPolicy Backend."""

from __future__ import annotations

import logging
import time
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.analytics.telemetry import get_telemetry_store
from app.api.v1.router import router as v1_router
from app.config import settings
from app.integrations.lakehouse_repo import get_lakehouse_repo
from app.security.hardening import (
    SECURITY_HEADERS,
    DailySaltedRateLimiter,
    PIISafeLogFilter,
)

logging.getLogger().addFilter(PIISafeLogFilter())


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        description=(
            "India's Zero-Login, Spam-Free Agentic AI Insurance Truth Engine, Knowledge Graph & Analytics API.\n\n"
            "**Zero-PII Guarantee:** No phone numbers, emails, Aadhaar, PAN, tracking cookies, "
            "or user policy documents are stored. Traffic metrics use rotating daily HMAC salts."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
    )

    rate_limiter = DailySaltedRateLimiter(
        max_requests=settings.rate_limit_per_minute, window_seconds=60
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.allowed_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Operator-Key"],
    )

    @app.middleware("http")
    async def security_rate_limit_and_telemetry(request: Request, call_next: Any) -> Response:
        started = time.perf_counter()
        client_ip = request.client.host if request.client else "anonymous"
        user_agent = request.headers.get("user-agent", "unknown")

        if request.url.path != "/health":
            allowed, remaining = rate_limiter.check_allowed(client_ip, user_agent)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please wait a minute and retry."},
                    headers={**SECURITY_HEADERS, "X-RateLimit-Remaining": "0"},
                )
        else:
            remaining = settings.rate_limit_per_minute

        response: Response = await call_next(request)
        latency_ms = round((time.perf_counter() - started) * 1000.0, 2)

        for hdr, val in SECURITY_HEADERS.items():
            response.headers[hdr] = val
        if request.url.path in ("/docs", "/redoc", "/docs/oauth2-redirect"):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; "
                "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "img-src 'self' data: https://fastapi.tiangolo.com; "
                "frame-ancestors 'none'; object-src 'none'"
            )
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        response.headers["X-Response-Time-Ms"] = str(latency_ms)

        if request.url.path.startswith(settings.api_prefix) and request.method == "GET":
            get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
                client_ip=client_ip,
                user_agent=user_agent,
                event_type="api_read",
                tool_name=request.url.path.replace(settings.api_prefix, "").strip("/") or "root",
                category="general",
                latency_ms=latency_ms,
                status_code=response.status_code,
            )

        return response

    @app.get("/health", tags=["System"])
    def health_check() -> dict[str, Any]:
        repo = get_lakehouse_repo()
        kg = repo.get_knowledge_graph().get_summary()
        db_health = repo.db.get_db_health()
        return {
            "status": "healthy",
            "service": settings.app_name,
            "version": __version__,
            "environment": settings.app_env,
            "lakehouse_source": repo.backend_source,
            "vector_backend": repo.vector_store.active_backend,
            "database": db_health,
            "knowledge_graph": {
                "engine": kg["graph_engine"],
                "nodes": kg["total_nodes"],
                "edges": kg["total_edges"],
            },
            "insurers_indexed": len(repo.list_insurers()),
            "plans_indexed": len(repo.list_plans()),
            "rulings_indexed": len(repo.list_court_rulings()),
            "schemes_indexed": len(repo.list_govt_schemes()),
            "ai_extraction_mode": (
                f"gemini_structured+{settings.gemini_fast_model}"
                if settings.gemini_enabled
                else "deterministic_cyclic_langgraph_parser"
            ),
            "zero_pii_storage": True,
            "dpdp_2023_compliant": True,
            "turnstile_bot_protection_enabled": settings.turnstile_enabled,
        }

    app.include_router(v1_router, prefix=settings.api_prefix)
    return app


app = create_app()
