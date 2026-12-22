# WhatsInPolicy

**India's Zero-Login, 0-Spam Insurance Truth Engine & Consumer Co-Pilot.**

[![Live App](https://img.shields.io/badge/Live%20App-whatsinpolicy.vercel.app-2F5C42?style=flat-square)](https://whatsinpolicy.vercel.app)
[![Full-Stack CI](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci.yml/badge.svg)](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci.yml)
[![Frontend CI](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-frontend.yml/badge.svg)](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-frontend.yml)
[![Backend CI](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-backend.yml/badge.svg)](https://github.com/SRUJANKUMAR-510/whatsinpolicy/actions/workflows/ci-backend.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-B87B24?style=flat-square)](LICENSE)

> **No Login · No Phone Number · Zero Insurer Commission · 0 Spam Calls & 0 Spam Emails Guaranteed**

**WhatsInPolicy** ([https://whatsinpolicy.vercel.app](https://whatsinpolicy.vercel.app)) is a free, privacy-first web app and installable PWA built for Indian policyholders and families. Unlike lead-generation aggregators that lock comparisons behind phone OTP walls and sell your contact details to call centers, **WhatsInPolicy** never asks for your phone number, email, or login—and accepts **₹0 commission** from any insurance company or broker.

---

## Live Production Deployment

| Service | Platform & Region | Live Endpoint |
|---|---|---|
| **Web App (PWA)** | Vercel Global Edge | [https://whatsinpolicy.vercel.app](https://whatsinpolicy.vercel.app) |
| **API & Knowledge Engine** | Render Docker (Singapore) | [https://whatsinpolicy-api.onrender.com/docs](https://whatsinpolicy-api.onrender.com/docs) |
| **Cloud Database** | Supabase PostgreSQL + `pgvector` (Mumbai `ap-south-1`) | Live community reviews, feature requests & IRDAI catalogs |

---

## What You Can Do on WhatsInPolicy (6 Core Workspaces)

### 1. Compare & Buy (`/tools/recommend`)
- **6 Indian Insurance Categories:** Health & Medical, Life & Pure Term, Motor & EV, Travel, Home (*Bharat Griha Raksha*), and **Valuables, Gadgets & Misc** (6 IRDAI sub-assets: Jewellery/Watches, Art/Antiques, Laptops/Phones/Cameras, Personal Cyber/UPI Fraud, Pets, and Bicycles/Musical/Sports Gear).
- **Authentic Indian IRDAI Underwriting Intake:**
  - Real **IRDAI Health Pricing Zones** (Zone 1: Delhi NCR / Mumbai MMR / Gujarat Metros · Zone 2: Bengaluru / Hyderabad / Chennai / Pune / Kolkata · Zone 3: Rest of India).
  - Supports **decimal Lakhs** (`7.5`, `3.5`, etc.) for target cover, office GHI, and personal cover, plus **Alcohol Use**, **BMI Category**, and **Medical Implants / Stents / Plates / Prosthetics** disclosures.
  - **Unrestricted positive budget range** (`> ₹0`) and user-selectable result count (`Top 5`, `Top 10`, or `All Available`).
- **Deliberate Safe Confirmation Gate:** Download a crisp, zero-popup **Decision PDF** directly in your browser and open the verified bare official insurer website (`Referrer-Policy: no-referrer`, 0 bytes of your data sent).

### 2. Existing & Office Policy X-Ray (`/tools/xray`)
- Upload any Health, Motor, LIC/Endowment, or Corporate Group Health (GHI) PDF/TXT—or paste your Customer Information Sheet (CIS).
- **On-Device Browser Privacy Shield:** Automatically masks **Name, Aadhaar, PAN, Mobile, Email, Policy Number, and Vehicle Number** inside your browser RAM with a live *Before/After Masking Preview* before scanning.
- Exposes hidden 1% room-rent caps, proportionate surgery deductions, mandatory co-pays, monsoon hydrostatic exclusions, and low-IRR endowment traps—complete with Hold / Port / Exit guidance and a downloadable **Policy Report PDF**.

### 3. Six Interactive ₹ Simulators (`/tools/simulators`)
1. **Health Room-Rent Cut** — Calculates exact proportionate surgeon/OT deductions, consumables, and co-pay out-of-pocket costs.
2. **Motor & Flood Lock** — Models IMT part depreciation slabs, Zero-Dep savings, and monsoon hydrostatic engine-lock rejection traps.
3. **LIC / Endowment IRR Exit** — Computes true annual return (XIRR), 30-day Free-Look refund eligibility, and IRDAI Year-1+ Special Surrender Value vs. Pure Term + Index Fund.
4. **Office GHI Gap** — Designs the right Personal Base + aggregate-deductible Super Top-Up around your employer health cover.
5. **Ideal Term Cover (HLV)** — Calculates recommended additional pure term cover using age-adjusted income multiplier + loans − existing cover & liquid savings.
6. **Home Rebuilding (BGR)** — Compares IRDAI *Bharat Griha Raksha*'s mandatory Waiver of Under-Insurance against legacy fire-policy average-clause deductions.

### 4. Indian Insurers Track Record (`/tools/insurers`)
- Benchmarks **58 active retail IRDAI-licensed General (25), Standalone Health (8), and Life (25) insurers** — covering ~100% of India's active retail insurance providers — from public **IRDAI Annual Reports (NL-37 & L-39)**.
- Look past headline Count CSR: inspect **Amount Paid Ratio**, **Denial/Repudiation Rate**, **Complaints per 10,000 Claims**, **Solvency Ratio**, and **3-year trends**, and compare up to 3 insurers side by side.

### 5. Public & Govt Insurance Schemes (`/tools/schemes`)
- Dedicated searchable directory of **76 verified schemes** across **5 pillars** and **7 category filters**, covering **100% of India (all 28 States + all 8 Union Territories)**:
  1. **Central Government Schemes (21)** *(PM-JAY, Ayushman Vaya Vandana 70+ Universal Senior Cover, Niramaya PwD, Rashtriya Arogya Nidhi, CGHS, ESIC, ECHS Defence, Ayushman CAPF, Indian Railways RELHS, JSSK & JSY Maternal/Newborn, PMMVY, PM-RAHAT ₹1.5L Cashless Road Accident Victims Scheme, Hit & Run Compensation, PMJJBY, PMSBY, EPFO EDLI ₹7L, APY, PM-SYM, PMMSY Fishers GAIS, PMFBY Crop, and NLM Pashudhan Livestock)*
  2. **All 28 States & 8 Union Territories (43)** *(Every single Indian State & UT — including universal covers like J&K SEHAT, Uttarakhand AAUY, Meghalaya MHIS, Goa DDSSY, West Bengal Swasthya Sathi, Rajasthan MAA ₹25L, Delhi ₹10L PM-JAY + DAK, Andhra NTR Vaidya Seva ₹25L, Jharkhand Abua ₹15L, Haryana Chirayu, plus State Employee/Pensioner schemes like Kerala MEDISEP, Rajasthan RGHS, Karnataka Jyothi Sanjeevini, TN NHIS, AP/TS EHS & WBHS)*
  3. **LIC Public & Social-Security Schemes (4)**
  4. **India Post Insurance — PLI & RPLI (4)**
  5. **Public-Private Partnerships — PPP (4)** *(Bima Vistaar / Bima Trinity, PM-JAY Hybrid Empanelment, PMJDY RuPay Accident, RWBCIS)*
- Includes honest coverage gaps, smart pairing advice, and direct official government portal links.

### 6. Court Rulings, Claim Dispute Analyzer & IRDAI Playbooks (`/tools/legal`)
- **20+ Landmark Rulings:** Search Supreme Court, High Court, NCDRC, and Ombudsman precedents with **Hottest Landmark Rulings** active by default and one-click Popular Search chips.
- **Claim Dispute Analyzer:** Brief your claim rejection and available proofs to check case strength, insurer historical denial patterns, and India's fastest free resolution path (**GRO 14d → IRDAI Bima Bharosa 30d → Free Binding Ombudsman up to ₹50L**).
- **3-Tier Dispute Drafter:** Generates copy-ready, clause-cited escalation notices (including IRDAI's 3-hour cashless discharge penalty rule).
- **IRDAI Market Pulse & Process Playbooks:** Plain-English regulatory updates and step-by-step checklists for health portability, cashless discharge delays, motor NCB transfers, and Ombudsman filing.

---

## Accessibility, Language & Cross-Device Experience

- **100% Bilingual (`English ↔ हिंदी`):** Complete translation across every page, tab, form, disclaimer, FAQ, and modal.
- **Easy-Read Mode (Reading Glasses Icon):** Enlarges typography and pauses decorative motion for comfortable reading across all ages.
- **Editorial Paper Daylight & Warm Obsidian Dark Themes:** Smooth radial light-beam theme transition with crisp serif/sans/monospace editorial typography.
- **Universal Zero-Popup PDF Downloads:** Powered by `jsPDF`—works reliably on iOS Safari, Android Chrome, Windows, and macOS with zero pop-up blockers.
- **Responsive Across All Screens & Browsers:** iOS auto-zoom prevention (`16px` mobile inputs), safe-area drawer insets, collapsible mobile filters, `Ctrl+K` Spotlight search, `ESC` modal dismissal/back navigation, and trackpad scroll protection on numeric inputs.
- **0-Byte Local Offline Mode:** Toggle **0-Byte Local** in the header to run all core calculators, catalogs, and policy checks strictly inside your browser with zero network calls.

---

## System Architecture

```mermaid
flowchart LR
    U["User Browser / Installable PWA (iOS, Android, Desktop)"] --> P["Browser Privacy Shield (Local Indian PII Masking + Zero-Popup jsPDF Exporter)"]
    P -->|Anonymized Clauses / Needs Only| API["FastAPI Backend (Render Docker · Python 3.12)"]
    API --> ENG["Deterministic IRDAI Math & Underwriting Engines"]
    API --> AG["Policy Audit & Dispute Analyzer (Cyclic LangGraph + NetworkX Ontology GraphRAG)"]
    API --> DB["Supabase PostgreSQL + pgvector (Mumbai) / Local SQLite WAL + FTS5"]
    ENG --> P
    AG --> P
    DB --> P
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend & PWA** | Next.js 15.5 (App Router), React 19, TypeScript, Tailwind CSS, Motion, Lucide Icons, `jsPDF`, self-hosted `next/font` |
| **Backend & Agents** | Python 3.12, FastAPI, Pydantic v2 (`extra="forbid"` Zero-PII contracts), NetworkX Knowledge Graph, LangGraph, MCP Server |
| **Database & Search** | Supabase PostgreSQL + `pgvector` (Production), SQLite WAL + FTS5 + Hybrid Vector Search (Local Zero-Install Mode) |
| **Data Engineering & QA** | Polars / Columnar Medallion Quality Pipeline, Airflow DAG, MLflow Golden Agent Evaluation Suite, Pytest, Ruff, ESLint, GitHub Actions |
| **Hosting & SEO** | Vercel (Frontend + Dynamic OG Image + JSON-LD + `sitemap.xml`), Render (Docker API), Supabase (Mumbai) |

---

## Local Development Quickstart

### Prerequisites
- **Python 3.11+** (3.12 recommended)
- **Node.js 20+** (22 LTS recommended)

### 1. Clone & Start the Backend API (Port `8000`)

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

### 2. Start the Frontend Web App (Port `3000`)

In a second terminal:
```bash
cd frontend
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. *(Optional: copy `frontend/.env.example` to `frontend/.env.local` to customize `NEXT_PUBLIC_API_URL`.)*

---

## Running Automated Tests & Quality Gates

```bash
# 1. Bronze -> Silver -> Gold Data Quality Gate (6 assertions)
python pipelines/data_engineering/polars_quality_pipeline.py

# 2. Backend Linter, Full Unit/API/Zero-PII Suite (34 tests) & Golden Agent Eval (5 cases)
cd backend && ruff check app tests && pytest -v
python databricks/evals/mlflow_agent_eval.py

# 3. Frontend Validators, Local PII Scrubber, 9-Section EN/HI Parity, Typecheck, Lint & Build
cd frontend && npm test && npx tsc --noEmit && npm run lint && npm run build
```

---

## Repository Structure

```text
whatsinpolicy/
├── .github/workflows/          # Full-Stack CI, Frontend CI & Backend/AI Quality Gate CI
├── backend/
│   ├── app/                    # FastAPI routes, Pydantic Zero-PII schemas, math engines, GraphRAG & DB stores
│   ├── db/                     # Supabase PostgreSQL + pgvector schema (`schema_supabase.sql`)
│   ├── mcp_server/             # WhatsInPolicy Model Context Protocol (MCP) JSON-RPC server
│   └── tests/                  # 34 automated unit, boundary, Zero-PII & HTTP contract tests
├── data/
│   ├── irdai_metrics/          # Public IRDAI NL-37/L-39 insurer metrics, 20+ rulings, 34+ schemes, pulse & playbooks
│   └── policies/               # 170+ public Indian Customer Information Sheet (CIS) plans across all 58 retail insurers
├── databricks/                 # Lakehouse pipelines & MLflow Golden Indian Insurance Agent Eval suite
├── pipelines/                  # Polars data quality pipeline & Apache Airflow Medallion DAG
├── frontend/
│   ├── public/                 # Brand crest `icon.svg`, PWA `manifest.json`, `robots.txt`
│   ├── src/app/                # Landing, OpenGraph image, Sitemap & all 6 tool workspaces
│   ├── src/components/         # Glass navbar, sidebar, spotlight search, logo crest & drawers
│   ├── src/lib/                # Bilingual EN/HI i18n, local PII scrubber, zero-popup jsPDF exporter & validators
│   └── tests/                  # Automated frontend validator, PII & EN/HI key-parity unit tests
├── docs/                       # Product spec, architecture, data intake spec & cloud deployment guide
├── render.yaml                 # Render Docker API deployment blueprint
└── README.md
```

---

## Documentation Index

- **[Data Intake & Anti-Hallucination Specification](docs/DATA_INTAKE_AND_ANTI_HALLUCINATION_SPEC.md)**
- **[Cloud Deployment Guide (Supabase + Render + Vercel)](docs/CLOUD_DEPLOYMENT_GUIDE.md)**
- **[Master Product Specification](docs/PROJECT_SPEC.md)**
- **[System Architecture](docs/ARCHITECTURE.md)**
- **[UX & Design Walkthrough](docs/WALKTHROUGH_UX.md)**

---

## Contributing

Contributions that improve Indian insurance transparency—such as updated public IRDAI annual metrics, newly verified State/Central/PPP schemes, landmark consumer rulings, or regional language translations—are welcome. Please ensure all automated tests (`pytest`, `ruff`, `npm test`, `npm run lint`, `npm run build`) pass and never include any real personal data in test fixtures.

---

## Regulatory Disclaimer

**WhatsInPolicy** is an independent, educational consumer software utility for Indian insurance transparency. It is **not** an IRDAI-licensed insurance broker, corporate agent, web aggregator, or legal firm. Indicative premiums and simulator outputs are educational illustrations built from public Customer Information Sheets (CIS) and IRDAI disclosures—not binding insurer quotes or formal legal representation. Always review your insurer's official signed Policy Wording and CIS before purchasing or modifying any policy.
