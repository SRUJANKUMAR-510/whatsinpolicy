# WhatsInPolicy

An independent, zero-login web app for comparing Indian insurance policies, auditing existing policy PDFs for hidden clauses, checking IRDAI insurer claim records, and exploring public schemes—without phone-number OTP walls or telemarketing calls.

[![Live App](https://img.shields.io/badge/Live%20App-whatsinpolicy.vercel.app-2F5C42?style=flat-square)](https://whatsinpolicy.vercel.app)
[![Full-Stack CI](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci.yml/badge.svg)](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci.yml)
[![Frontend CI](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-frontend.yml/badge.svg)](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-frontend.yml)
[![Backend CI](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-backend.yml/badge.svg)](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-backend.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-B87B24?style=flat-square)](LICENSE)

> **No login · No phone number · Zero insurer commission · Works offline on 2G/low connectivity**

---

## Why This Exists

Most Indian insurance comparison portals gate quotes behind a mandatory mobile number and pass leads to call centers. Worse, policy wordings hide financially painful clauses—like 1% room-rent caps that trigger proportionate deductions across the entire hospital bill, or hydrostatic lock exclusions during monsoons.

**WhatsInPolicy** takes the opposite approach:
- **Zero-PII by schema:** Backend Pydantic request models use `extra="forbid"`, rejecting `phone_number` or `email` fields with HTTP `422`. Personal identifiers in uploaded policy text are masked in browser RAM before scanning.
- **Deterministic math first:** All rupee calculations, Indian GST breakdowns (Sept 2025 rules: `0%` on individual Health & Term Life, `18%` on General Insurance), and insurer trust scores run in deterministic Python/TypeScript—never guessed by an LLM.
- **Grounded AI extraction:** Optional Gemini enrichment runs at `temperature=0.0` behind a strict verbatim grounding gate that drops any extracted exclusion not actually present in the user's policy text.
- **Zero affiliate redirects:** Plan links go strictly to an allowlist of bare official insurer domains with `Referrer-Policy: no-referrer`.

---

## Live Deployment

| Component | Host & Region | Endpoint |
| :--- | :--- | :--- |
| **Web App (PWA)** | Vercel Edge | [https://whatsinpolicy.vercel.app](https://whatsinpolicy.vercel.app) |
| **API & Audit Engine** | Render Docker (Singapore) | [https://whatsinpolicy-api.onrender.com/docs](https://whatsinpolicy-api.onrender.com/docs) |
| **Database** | Supabase PostgreSQL (Mumbai `ap-south-1`) | Persistent community reviews, suggestions & daily-salted telemetry |

---

## Core Workspaces

| Route | What It Does | Current Verified Coverage |
| :--- | :--- | :--- |
| **`/tools/recommend`** | **Compare & Buy** across Health, Term Life, Motor & EV, Travel, Home (BGR), and Valuables/Gadgets/Cyber/Pet/Art/Hobby with zero prefilled inputs, itemized GST breakdowns, and client-side watermarked Decision PDFs | **58** IRDAI insurers · **170** public CIS plans |
| **`/tools/xray`** | **Policy X-Ray** for Health, Motor, Life/Endowment, Corporate GHI, Home, Travel, and Valuables/Cyber PDFs or pasted text—masks PII locally, checks traps with negation guards, and outputs a Hold/Port/Cancel verdict | **7** policy categories · local browser PII masking |
| **`/tools/simulators`** | **6 Rupee Calculators** (Health Room-Rent Cut, Motor Flood Lock, LIC/Endowment XIRR Exit, Office GHI Gap, Term HLV, Home BGR Under-Insurance) | Pure deterministic client + server math |
| **`/tools/insurers`** | **Indian Insurers Track Record** from IRDAI Annual Reports (NL-37 & L-39): Count CSR vs Amount Paid Ratio, denial rate, complaints per 10k, solvency, and 3-year trends | **58** retail insurers (25 General, 8 SAHI, 25 Life) |
| **`/tools/schemes`** | **Public & Govt Schemes** searchable by State/UT, pillar (Central, State, LIC, India Post PLI/RPLI, PPP), and category—with honest gaps and official portal links | **76** verified schemes · **28/28** States + **8/8** UTs |
| **`/tools/legal`** | **Court Rulings & Dispute Tools**: Supreme Court, High Court & NCDRC precedents, Claim Dispute Analyzer, 3-Tier Escalation Drafter, IRDAI Market Pulse, and Process Playbooks | **32** verified rulings · **7** process playbooks |

### Accessibility, Language & Resilience
- **Full English / Hindi (`EN ↔ हिंदी`)** translation enforced by automated key-parity tests.
- **Easy-Read Mode** (enlarged typography + reduced motion) and **Light / Dark theme** toggle.
- **Installable PWA + 0-Byte Local Mode:** Service worker caching + a 25-second client circuit breaker that falls back to an in-browser TypeScript underwriting engine if the network drops or the backend hiccups.
- **Zero-Popup PDF Generation:** Decision PDFs and Policy X-Ray reports are generated locally via `jsPDF` (works across iOS Safari, Android Chrome, Windows, and macOS).

---

## Architecture Overview

```mermaid
flowchart TD
    B["Browser / Installable PWA (Next.js 15 + React 19)"] -->|"HTTPS + HSTS"| V["Vercel Edge"]
    B -->|"Local PII Scrubbing + 25s Circuit Breaker"| OFF["Offline TypeScript Engine + jsPDF"]
    B -->|"GZip + Turnstile + Proxy-IP Rate Limit"| API["FastAPI on Render (Non-Root Docker)"]
    API -->|"Sub-ms Catalog & Graph Lookups"| LOCAL["SQLite WAL + FTS5 + NetworkX Ontology Graph"]
    API -->|"Durable Writes (5s statement timeout)"| PG["Supabase PostgreSQL (Mumbai)"]
    API -.->|"Optional Verbatim-Gated Extraction"| GEM["Google Gemini API"]
    CRON["GitHub Actions (Every 10 mins)"] -->|"/healthz + /stats/public"| API
```

### Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, `motion`, `lucide-react`, `jsPDF`, Cloudflare Turnstile.
- **Backend:** Python 3.12, FastAPI, Pydantic v2, Uvicorn (`--proxy-headers`, bounded concurrency), `pypdf`, NetworkX, SQLite WAL + FTS5, `psycopg` (Supabase Postgres), optional `google-genai` & LangGraph.
- **Infra & QA:** Vercel, Render Docker (non-root `appuser`, `/healthz` + `/readyz` probes, `GZipMiddleware`, edge `Cache-Control` on public catalogs), Supabase, GitHub Actions CI + 10-minute keep-alive, `pytest`, `ruff`, Node test runner, and load benchmark script.

---

## Running Locally

**Prerequisites:** Python 3.11+ (3.12 recommended) and Node.js 20+ (22 LTS recommended).

### 1. Backend API (Port `8000`)

**Windows PowerShell:**
```powershell
git clone https://github.com/SRUJANKUMAR-510/whatsinpolicy.git
cd whatsinpolicy
python -m venv backend\.venv
backend\.venv\Scripts\pip.exe install -r backend\requirements.txt
Set-Location backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

**macOS / Linux:**
```bash
git clone https://github.com/SRUJANKUMAR-510/whatsinpolicy.git
cd whatsinpolicy
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
cd backend && ./.venv/bin/uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Web App (Port `3000`)

```bash
cd frontend
npm ci
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). Copy `frontend/.env.example` to `frontend/.env.local` if you want to point at a custom API URL or Turnstile test key.

---

## Testing, QA & Load Benchmarking

```bash
# 1. Data quality assertions (Bronze -> Silver -> Gold)
python pipelines/data_engineering/polars_quality_pipeline.py

# 2. Backend lint + 53 unit, Zero-PII, underwriting, AI-grounding & HTTP contract tests
cd backend && ruff check app tests && pytest -v

# 3. Concurrency & latency benchmark (50 concurrent requests against local or live API)
python backend/scripts/load_test.py --concurrency 25 --requests 100

# 4. Frontend unit tests (validators, PII scrubber, EN/HI parity), typecheck, lint & build
cd frontend && npm test && npx tsc --noEmit && npm run lint && npm run build

# 5. Frontend end-to-end smoke checks (desktop + mobile routes, SSR/HTML & API wiring)
cd frontend && npm run test:e2e
```

---

## Honest Trade-Offs & Known Limitations

- **Indicative pricing, not live broker quotes:** Premium ranges are modeled deterministically from public IRDAI CIS disclosures and current GST rules. Actual quotes depend on medical underwriting and live insurer rate cards.
- **Text-based PDFs only (no server OCR):** `pypdf` extracts text cleanly from digital insurer PDFs. Photo-scanned image-only PDFs are not OCR'd on the server to stay safely inside Render's 512 MB RAM ceiling; users can paste text from a phone OCR app directly into the scanner.
- **Deterministic default on free tier:** Live Gemini extraction is optional and enabled only when `google-genai` and `GEMINI_API_KEY` are configured; otherwise the deterministic negation-guarded parser handles all 7 categories at zero API cost.
- **Free-tier uptime design:** Render Free sleeps after 15 minutes of inactivity. A 10-minute GitHub Actions keep-alive workflow (`/healthz` + `/api/v1/stats/public`) plus a 25-second browser circuit breaker keeps user-facing uptime high without paid dynos, though GitHub Actions cron jitter can occasionally add a cold start.

---

## Project Layout

```text
whatsinpolicy/
├── .github/workflows/       # Full-stack CI, frontend CI, backend CI & 10-min keep-alive
├── backend/
│   ├── app/                 # FastAPI app, Zero-PII schemas, underwriting/audit engines, graph & DB
│   ├── scripts/             # Async concurrency & latency load benchmark script
│   ├── db/                  # Supabase PostgreSQL schema
│   ├── mcp_server/          # Model Context Protocol (MCP) JSON-RPC server
│   └── tests/               # 53 pytest unit, security, AI-grounding & HTTP contract tests
├── data/
│   ├── irdai_metrics/       # 58 insurers (NL-37/L-39), 32 rulings, 76 public schemes, pulse & playbooks
│   └── policies/            # 170 public Indian CIS plans across all 58 retail insurers
├── frontend/
│   ├── public/              # Brand icon, PWA manifest & service worker (`sw.js`)
│   ├── src/app/             # Landing page, SEO metadata/sitemap/OG image & 6 tool routes
│   ├── src/components/      # Navigation, drawers, info tooltips & Turnstile widget
│   ├── src/lib/             # Dual-mode API client + circuit breaker, i18n, PII scrubber, jsPDF, validators
│   └── tests/               # Unit tests (validators, PII, EN/HI parity) & E2E route smoke tests
├── pipelines/               # Polars data quality pipeline & Airflow DAG
├── docs/                    # Architecture, data intake spec & cloud deployment guide
└── render.yaml              # Render Docker deployment blueprint
```

---

## Regulatory Disclaimer

WhatsInPolicy is an independent educational tool for Indian insurance transparency. It is **not** an IRDAI-licensed broker, corporate agent, web aggregator, or law firm. Always verify final terms in your insurer's signed Policy Wording and Customer Information Sheet (CIS) before buying, porting, or canceling a policy.
