# WhatsInPolicy Backend (FastAPI + 7-Node Agentic AI + Deterministic Math + Databricks Lakehouse)

## Architecture Overview

Built on **Hexagonal / Clean Architecture** so the pure-Python deterministic math, Indian PII redactor, hybrid BM25+Vector RRF retriever, and IRDAI scoring logic run identically inside **FastAPI** and **Databricks PySpark / MLflow** jobs:

- **Pillar 1 — New Plan Recommender + Insurer Analytics Side-View:**
  - `POST /api/v1/recommend/{health|motor|term-life|home}` (Zero-PII intake; `extra="forbid"` rejects phone/email/Aadhaar keys)
  - `GET /api/v1/insurers` · `GET /api/v1/insurers/{insurer_id}/analytics` · `GET /api/v1/insurers/compare`
- **Pillar 2 — Existing Policy X-Ray ("All-in-One") & Deterministic Simulators:**
  - `POST /api/v1/audit/text` · `POST /api/v1/audit/pdf` (7-node LangGraph-compatible pipeline + Verbatim Citation Guardrail)
  - `POST /api/v1/simulate/{health-claim|motor-claim|endowment-exit}`
- **Pillar 3 — Corporate GHI & Indian Government Schemes:**
  - `POST /api/v1/corporate/ghi-gap` · `POST /api/v1/govt-schemes/check` · `GET /api/v1/govt-schemes`
- **Pillar 4 — Market Pulse & 3-Tier Claim Dispute Rescue:**
  - `GET /api/v1/market-pulse` · `POST /api/v1/dispute/dossier`

## Quick Start (Local)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
# Optional production integrations:
# pip install -e ".[ai,databricks]"

# Run unit & integration tests
pytest

# Run live FastAPI Swagger UI at http://localhost:8000/docs
uvicorn app.main:app --reload --port 8000
```
