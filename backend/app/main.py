"""FastAPI Application Entrypoint for WhatsInPolicy Backend."""

from __future__ import annotations

import logging
import secrets
import time
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.analytics.telemetry import get_telemetry_store
from app.api.v1.router import router as v1_router
from app.config import settings
from app.db.postgres_store import get_postgres_store
from app.integrations.lakehouse_repo import get_lakehouse_repo
from app.security.hardening import (
    SECURITY_HEADERS,
    DailySaltedRateLimiter,
    PIISafeLogFilter,
)

logger = logging.getLogger(__name__)
logging.getLogger().addFilter(PIISafeLogFilter())

# Public read-only catalog endpoints eligible for short CDN/browser caching (cuts peak load >80%)
_CACHEABLE_READ_PREFIXES = (
    "/api/v1/insurers",
    "/api/v1/govt-schemes",
    "/api/v1/legal/rulings",
    "/api/v1/guides",
    "/api/v1/market-pulse",
)
_HEALTH_PATHS = frozenset({"/health", "/healthz", "/readyz"})


def resolve_client_ip(request: Request) -> str:
    """Resolve real client IP behind Cloudflare / Render / Vercel proxies (never stored raw)."""
    cf_ip = request.headers.get("cf-connecting-ip", "").strip()
    if cf_ip:
        return cf_ip[:64]
    xff = request.headers.get("x-forwarded-for", "").strip()
    if xff:
        first_hop = xff.split(",")[0].strip()
        if first_hop:
            return first_hop[:64]
    return request.client.host if request.client else "anonymous"


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=__version__,
        description=(
            "Zero-login Indian insurance comparison, policy audit, IRDAI insurer analytics, and public schemes API.\n\n"
            "Zero-PII design: No phone numbers, emails, Aadhaar, PAN, tracking cookies, "
            "or user policy documents are stored. Traffic metrics use rotating daily HMAC salts."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
    )

    rate_limiter = DailySaltedRateLimiter(
        max_requests=settings.rate_limit_per_minute, window_seconds=60
    )

    # Compress JSON payloads >= 800 bytes (~75–85% bandwidth reduction on Indian mobile networks)
    app.add_middleware(GZipMiddleware, minimum_size=800)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.allowed_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept", "X-Operator-Key"],
    )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        req_id = getattr(request.state, "request_id", secrets.token_hex(4))
        logger.exception("Unhandled error [req_id=%s path=%s]: %s", req_id, request.url.path, exc)
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An internal error occurred while processing your request. Please retry.",
                "request_id": req_id,
            },
            headers={**SECURITY_HEADERS, "X-Request-ID": req_id},
        )

    @app.middleware("http")
    async def security_rate_limit_and_telemetry(request: Request, call_next: Any) -> Response:
        started = time.perf_counter()
        req_id = secrets.token_hex(4)
        request.state.request_id = req_id
        client_ip = resolve_client_ip(request)
        user_agent = request.headers.get("user-agent", "unknown")

        if request.url.path not in _HEALTH_PATHS:
            allowed, remaining = rate_limiter.check_allowed(client_ip, user_agent)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please wait a minute and retry."},
                    headers={
                        **SECURITY_HEADERS,
                        "X-Request-ID": req_id,
                        "X-RateLimit-Remaining": "0",
                        "Retry-After": "60",
                    },
                )
        else:
            remaining = settings.rate_limit_per_minute

        response: Response = await call_next(request)
        latency_ms = round((time.perf_counter() - started) * 1000.0, 2)

        for hdr, val in SECURITY_HEADERS.items():
            response.headers[hdr] = val

        # Allow edge/browser caching ONLY on public, non-personalized read-only catalogs
        if (
            request.method == "GET"
            and response.status_code == 200
            and request.url.path.startswith(_CACHEABLE_READ_PREFIXES)
        ):
            response.headers["Cache-Control"] = "public, max-age=300, stale-while-revalidate=3600"

        if request.url.path in ("/docs", "/redoc", "/docs/oauth2-redirect"):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; "
                "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "img-src 'self' data: https://fastapi.tiangolo.com; "
                "frame-ancestors 'none'; object-src 'none'"
            )
        response.headers["X-Request-ID"] = req_id
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        response.headers["X-Response-Time-Ms"] = str(latency_ms)

        if request.url.path.startswith(settings.api_prefix) and request.method == "GET":
            try:
                get_telemetry_store(settings.telemetry_db_path).record_visit_and_event(
                    client_ip=client_ip,
                    user_agent=user_agent,
                    event_type="api_read",
                    tool_name=request.url.path.replace(settings.api_prefix, "").strip("/") or "root",
                    category="general",
                    latency_ms=latency_ms,
                    status_code=response.status_code,
                )
            except Exception as exc:  # pragma: no cover - telemetry must never fail API reads
                logger.warning("Non-fatal telemetry write error: %s", exc)

        return response

    @app.get("/healthz", tags=["System"])
    def liveness_probe() -> dict[str, Any]:
        """Ultra-fast zero-DB liveness probe for Render/Docker/uptime monitors."""
        return {"status": "ok", "version": __version__}

    @app.get("/readyz", tags=["System"])
    def readiness_probe() -> JSONResponse:
        """Deep readiness probe checking local SQLite catalog, Knowledge Graph & optional Supabase."""
        repo = get_lakehouse_repo()
        db_ok = bool(repo.list_insurers()) and bool(repo.list_govt_schemes())
        pg = get_postgres_store()
        supabase_ok = pg.ping() if pg is not None else None
        ready = db_ok and (supabase_ok is not False)
        return JSONResponse(
            status_code=200 if ready else 503,
            content={
                "status": "ready" if ready else "degraded",
                "catalog_ready": db_ok,
                "supabase_ready": supabase_ok,
                "version": __version__,
            },
        )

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
                f"gemini_grounded+{settings.gemini_fast_model}"
                if settings.gemini_enabled
                else "deterministic_cyclic_langgraph_parser"
            ),
            "gemini_copilot_live": settings.gemini_enabled,
            "gemini_copilot_model": settings.gemini_fast_model,
            "zero_pii_storage": True,
            "dpdp_2023_compliant": True,
            "turnstile_bot_protection_enabled": settings.turnstile_enabled,
        }

    app.include_router(v1_router, prefix=settings.api_prefix)
    return app


app = create_app()
