# WhatsInPolicy

**India's Zero-Login, Spam-Free Insurance Truth Engine & Consumer Co-Pilot.**

> **0 Login · 0 Phone Number · Browser-Redacted Privacy · 0 Spam Calls · Pure Deterministic Math**

`WhatsInPolicy` (`whatsinpolicy.com` / `whatsinpolicy.vercel.app`) is an open, privacy-first Progressive Web App (PWA) designed for Indian consumers aged **15 to 60+** across **Living** (Health, Term Life, Endowment/ULIP, Personal Accident, Travel), **Non-Living** (Car, Two-Wheeler, EV, Home/Renters, Gadgets), and **Commercial** insurance.

Unlike lead-generation aggregators that harvest phone numbers for telemarketing spam—or dense 60-page policy wordings buried in tiny footnotes—`WhatsInPolicy` acts strictly as an **independent, zero-commission consumer truth layer**: before you buy, while you hold a policy, and when you need to claim or fight an unfair rejection.

---

## Three Core Walkthrough Journeys

1. **Find Best Policy by Needs & Budget**
   - Answer 5–7 anonymous questions (age bracket, family/asset profile, existing employer cover, budget) with **zero contact details**.
   - Ranks real Indian policies using official public **Customer Information Sheets (CIS)**, public indicative premium bands, and official **IRDAI NL-37** insurer track records (Claim Settlement Ratio, Amount Settlement Ratio, Complaints per 10,000 claims) — with **zero affiliate links or sales commissions**.
   - Includes a dedicated **Corporate / Employer Group Health (GHI) Gap Calculator** advising whether to pair office cover with a deductible-matched Super Top-Up or standalone Base Policy.

2. **Check Existing / Office Policy Pros & Cons ("Every-Character" X-Ray)**
   - Drop any digital Policy Wording, CIS PDF, HR benefit booklet, or scanned vintage LIC/PSU bond.
   - **Dual-Shield Browser Privacy:** `pdf.js` + a client-side Indian PII scrubber masks Names, Phone Numbers, Emails, Aadhaar, PAN, Policy Numbers, and Vehicle Numbers **inside your browser** (with a live *"Inspect Masked Text"* drawer) before anonymized clause text is analyzed. Zero user documents are stored in any database.
   - Outputs a **Traffic-Light Audit** (Green Pros, Amber Conditions, Red Hidden Traps), **Exact Rupee Claim Simulation** (room-rent proportionate cuts, co-pay, consumables, motor depreciation), and **"Am I Losing Money?" Exit Math** (Endowment/ULIP real IRR, 30-day Free-Look refund, Year-1+ Special Surrender Value vs. Reduced Paid-Up).

3. **Claim & Rejection Rescue (3-Tier Escalation Co-Pilot)**
   - Plain-language Cashless & Reimbursement execution checklists backed by **IRDAI 2024 Master Circular SLAs** (1-hour cashless decision, 3-hour discharge clearance, 14-day grievance resolution).
   - Generates clause-cited legal drafts across **Tier 1 (Insurer GRO)** → **Tier 2 (IRDAI Bima Bharosa `155255`)** → **Tier 3 (Insurance Ombudsman / Bima Lokpal, binding awards up to ₹50 lakh)**.

### Shareable 2-Page "WhatsInPolicy Truth Sheet" PDF
Every audit or market recommendation can be exported **100% inside the browser** as a crisp, print- and WhatsApp-ready **2-Page Truth Sheet PDF** (Page 1: Score, Pros/Cons, Exact ₹ Claim Math & Budget Match; Page 2: Verbatim Page/Clause Citations & Action Checklist).

---

## System Architecture Snapshot

```mermaid
flowchart LR
    U["Anonymous User (Mobile/Desktop PWA)"] --> B["Browser Privacy Shield (Local PDF.js + Indian PII Redactor + Local 2-Page PDF Exporter)"]
    B -->|Anonymized Clauses / Needs Only| API["FastAPI + LangGraph Orchestrator"]
    API --> EXT["Docling + Gemini Multimodal -> Strict Pydantic PolicySpec"]
    EXT --> DET["Pure Python Deterministic Math Engine (Zero LLM Arithmetic)"]
    API --> DB["Supabase (Postgres + pgvector + Public CIS & IRDAI NL-37 JSONB) + Upstash Redis"]
    DET --> GUARD["Citation Guardrail (Requires Verbatim Quote + Page #)"]
    DB --> GUARD
    GUARD --> B
```

---

## Production Tech Stack

| Layer | Stack | Engineering Purpose |
|---|---|---|
| **Frontend & Privacy** | Next.js (App Router, TypeScript), Tailwind CSS, `pdf.js`, Client PDF Generator | Mobile-first installable PWA (`375px`+), tactile human-crafted editorial UI, local PII redaction & 2-page PDF export |
| **Backend & Agents** | Python 3.11+, FastAPI, LangGraph, Pydantic v2 | Stateless APIs, multi-agent routing, strict schema enforcement |
| **OCR & Table Parsing** | Docling + Gemini Vision API | Multi-column exclusion table extraction & tiny-font scanned policy bond OCR |
| **Deterministic Math** | Pure Python (`engines/`) | Zero-hallucination arithmetic for proportionate deductions, co-pay, depreciation, IRR & surrender values |
| **Data & Hybrid RAG** | Supabase (`PostgreSQL` + `pgvector` + `JSONB`) + Upstash Redis | BM25 + vector hybrid clause search, public CIS & IRDAI NL-37 metrics store, policy-hash caching |
| **Observability & CI** | Langfuse, RAGAS, `pytest`, `ruff`, GitHub Actions | Token/latency tracing & automated faithfulness/citation regression checks |
| **Cloud Hosting** | Vercel (Frontend) + Google Cloud Run Docker (Backend) | Scale-to-zero deployment |

---

## Repository Structure

```text
whatsinpolicy/
├── .github/workflows/          # Automated CI pipelines (backend pytest/ruff + frontend tsc/eslint/build)
├── docs/
│   ├── PROJECT_SPEC.md         # Master product scope, regulatory boundaries & category roadmap
│   ├── ARCHITECTURE.md         # Privacy boundary, two-layer AI/Python split, schemas & RAG design
│   ├── WALKTHROUGH_UX.md       # End-to-end UX flows, 2-page PDF Truth Sheet & anti-AI-slop design rules
│   └── ADRs/                   # Architecture Decision Records
├── data/
│   ├── policies/               # Public Indian CIS & Policy Wordings (zero user PII)
│   ├── irdai_metrics/          # Official IRDAI NL-37 CSR, Amount Settlement, ICR & Complaint datasets
│   └── eval_cases/             # Golden suite of real-world Indian claim & fine-print test cases
├── backend/                    # Python FastAPI + LangGraph + Deterministic Engines
├── frontend/                   # Next.js TypeScript PWA + Local PII Scrubber + Truth Sheet PDF Builder
├── .env.example                # Safe environment variable template
└── README.md
```

---

## Documentation Index

- **[Master Product Specification](docs/PROJECT_SPEC.md)** — Market thesis, Indian regulatory compliance, historical context, 3 hero journeys, and phased rollout.
- **[System Architecture](docs/ARCHITECTURE.md)** — Data flow, client-side PII redaction, Pydantic `BasePolicySpec` + Category Plugins, and deterministic math engines.
- **[User Walkthrough & Human-Crafted Design System](docs/WALKTHROUGH_UX.md)** — Screen-by-screen flow, 2-page Truth Sheet PDF layout, accessibility (ages 15–60+), and editorial UI standards.
- **[ADR-001: Dual-Shield Privacy & Client-Side PDF](docs/ADRs/001-dual-shield-privacy-and-local-pdf.md)**
- **[ADR-002: Deterministic Math & IRDAI Regulatory Safe Harbor](docs/ADRs/002-deterministic-math-and-irdai-safe-harbor.md)**

---

## Regulatory Disclaimer

`WhatsInPolicy` is an independent, educational policy-clause analysis and mathematical simulation tool. It is **not** an IRDAI-licensed insurance broker, corporate agent, web aggregator, or legal advisor. It does not solicit insurance sales, generate binding insurer quotes, or accept referral commissions.
