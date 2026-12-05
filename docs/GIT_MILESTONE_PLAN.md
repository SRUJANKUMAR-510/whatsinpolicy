# WhatsInPolicy — Corporate-Styled Git Milestone Commit Strategy

To keep `SRUJANKUMAR-510/whatsinpolicy` reading like a senior production engineering team's repository, changes are committed in **8 atomic, Conventional-Commit milestones** rather than one giant dump:

| # | Commit Message | Scope Included |
|---|---|---|
| 1 | `feat(data): add 26-insurer IRDAI NL-37 analytics, 64 CIS plans, SC rulings, and IRDAI process guides` | `data/irdai_metrics/`, `data/policies/` |
| 2 | `feat(security): add Indian PII scrubber, PDF safety validator, official URL registry, and OWASP/DPDP hardening` | `backend/app/config.py`, `backend/app/domain/`, `backend/app/ingestion/`, `backend/app/security/` |
| 3 | `feat(engines): implement deterministic health, motor/EV, LIC IRR exit, corporate GHI, and 6-category Top-10 recommenders` | `backend/app/integrations/`, `backend/app/engines/` (math, auditor, recommender, corporate/govt, market pulse) |
| 4 | `feat(agents): implement 7-node LangGraph policy auditor, BM25+Vector RRF RAG, and verbatim citation guardrail` | `backend/app/retrieval/`, `backend/app/agents/` |
| 5 | `feat(analytics): add DPDP-safe cookie-less traffic telemetry, trust counters, reviews, and zero-data confirmation gate` | `backend/app/analytics/`, `backend/app/engines/decision_engine.py` |
| 6 | `feat(databricks): add Medallion Bronze/Silver/Gold Lakehouse pipelines, Asset Bundle, and MLflow agent eval gate` | `databricks/` |
| 7 | `feat(api): wire FastAPI v1 routes, Supabase pgvector schema, Cloud Run Dockerfile, and CI quality gates` | `backend/app/schemas/`, `backend/app/api/`, `backend/app/main.py`, `backend/db/`, `backend/Dockerfile`, `backend/docker-compose.yml`, `backend/pyproject.toml`, `backend/requirements.txt`, `backend/README.md`, `.github/workflows/ci-backend.yml` |
| 8 | `test(backend): add exhaustive unit, security, telemetry, decision-gate, and FastAPI HTTP contract test suites` | `backend/tests/`, `docs/GIT_MILESTONE_PLAN.md`, `scripts/sync_and_commit_milestones.ps1` |
