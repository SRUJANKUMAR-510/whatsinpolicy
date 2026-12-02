# WhatsInPolicy — System Architecture

## 1. Architectural Principles

1. **Dual-Shield Client-First Privacy:** Personal identifiers never leave the user's browser unredacted, user uploads are never persisted to any database, and downloadable PDF Truth Sheets are compiled 100% client-side.
2. **Strict Separation of AI Understanding and Math Execution:** LLMs parse complex insurance language into structured JSON (`PolicySpec`), while **pure deterministic Python** executes all arithmetic, scoring, and threshold checks. LLMs never perform mental math.
3. **Mandatory Verbatim Citation Guardrail:** Every flagged trap, pro, con, or rejection rebuttal must carry an exact `page_number` and verbatim `source_quote`. Assertions lacking source evidence are rejected before reaching the UI.
4. **Universal Base Schema (70%) + Modular Category Plugins (30%):** Enables day-one reading of any Indian insurance document while adding deep mathematical simulators per category in clean waves.

---

## 2. End-to-End System Data Flow

```mermaid
sequenceDiagram
    participant User as Anonymous User (Browser PWA)
    participant Shield as Client PII Shield & PDF Builder (Web)
    participant API as FastAPI + LangGraph (Cloud Run)
    participant Engine as Deterministic Python Engines
    participant Store as Supabase (pgvector + JSONB) & Redis

    alt Journey 1: Needs & Budget Match
        User->>Shield: Enters anonymous needs, asset/family profile & budget
        Shield->>API: POST /api/v1/match (Zero PII payload)
        API->>Store: Fetch verified public CIS specs + IRDAI NL-37 insurer metrics
        API->>Engine: Score budget fit, clause quality & Corporate GHI gaps
        Engine-->>API: Ranked plans + exact ₹ structure + citations
        API-->>Shield: Structured JSON response
        Shield-->>User: Interactive UI + 1-click local 2-Page Truth Sheet PDF
    else Journey 2: Existing Policy Audit
        User->>Shield: Drops Policy PDF / Image
        Shield->>Shield: Local pdf.js text extraction + Indian PII regex/NER masking
        User->>Shield: Optional: Views "Inspect Masked Text" proof drawer
        Shield->>API: POST /api/v1/audit (Anonymized text / layout blocks only)
        API->>Store: Check Redis policy-hash cache (no PII)
        API->>API: Docling + Gemini Multimodal -> Strict Pydantic PolicySpec
        API->>Engine: Run Traffic-Light audit, Claim ₹ Simulator & IRR/Surrender math
        API->>API: CitationGuardrail verifies verbatim quotes & page numbers
        API-->>Shield: Verified audit JSON (0 DB writes of user upload)
        Shield-->>User: Pros/Cons, Trap Score & local 2-Page Truth Sheet PDF
    end
```

---

## 3. Client-Side Privacy & Local PDF Engine (`frontend/src/lib/`)

### 3.1 Browser PII Redaction Layer (`pii-scrubber.ts`)
Runs entirely inside browser memory using `pdf.js` + deterministic Indian pattern recognizers + lightweight local heuristics before any network call:
- **Redacted Entities:**
  - Aadhaar (`[REDACTED_AADHAAR]`) — 12-digit Verhoeff-aware & spaced patterns
  - PAN (`[REDACTED_PAN]`) — `[A-Z]{5}[0-9]{4}[A-Z]`
  - Indian Mobile & Landline Numbers (`[REDACTED_PHONE]`)
  - Email Addresses (`[REDACTED_EMAIL]`)
  - Policy / Proposal / UIN / Member / Employee IDs (`[REDACTED_POLICY_ID]`)
  - Indian Vehicle Registration Numbers (`[REDACTED_VEHICLE_NO]`)
  - Bank Account / IFSC Numbers & Policyholder Name/Address blocks on Schedule pages
- **Transparency UX:** Displays a live counter (`"6 personal identifiers masked locally · 0 bytes saved on server"`) alongside an expandable **"Inspect Masked Text"** drawer showing the exact payload before/during analysis.

### 3.2 Client-Side 2-Page Truth Sheet Generator (`truth-sheet-pdf.ts`)
Generates crisp vector PDFs directly in the browser (using `@react-pdf/renderer` or `jsPDF` + custom vector layout primitives):
- Allows users to optionally type a personal label (e.g., *"Dad's Star Health Renewal — Dec 2026"*) directly onto the exported PDF **locally** without that label ever leaving their device.

---

## 4. Backend Two-Layer Architecture (`backend/app/`)

### 4.1 Universal Schema + Category Plugins (`app/schemas/`)
- **`BasePolicySpec` (70% Shared DNA):**
  - `insurer_name`, `product_name`, `uin`, `category`, `sum_insured`, `annual_premium_band`, `free_look_days`, `deductible_amount`, `co_pay_pct`, `waiting_periods[]`, `key_exclusions[]`, `proposal_obligations[]`, `citations: list[ClauseCitation]`.
- **`CategoryPlugin` Extensions (30% Specialized):**
  - `HealthPlugin`: `room_rent_limit_type` (`none` | `single_private` | `pct_of_si` | `rupee_cap`), `proportionate_deduction_applies`, `ped_waiting_months`, `specific_disease_waiting_months`, `consumables_covered`, `disease_sub_limits[]`, `restoration_benefit`, `is_corporate_ghi`.
  - `MotorPlugin`: `idv_amount`, `zero_dep_included`, `engine_protect_included`, `consumables_addon`, `return_to_invoice`, `compulsory_deductible`, `tyre_battery_protect`.
  - `LifeEndowmentPlugin`: `policy_subtype` (`pure_term` | `endowment` | `money_back` | `ulip`), `death_benefit`, `maturity_benefit_illustrative`, `premium_paying_term`, `policy_term`, `surrender_value_factors`, `section_45_months_elapsed`.
  - `CommercialPropertyPlugin`: `coverage_basis` (`named_perils` | `all_risk`), `under_insurance_average_clause`, `per_event_deductible`, `surveyor_threshold`.

### 4.2 Pure Python Deterministic Math Engines (`app/engines/`)
Zero arithmetic is delegated to the LLM:
- **`coverage_mapper.py`:** Computes ideal sum insured, emergency/term multipliers, budget allocation, real market CIS plan fit scores, and Corporate GHI + Super Top-Up deductible matching (factoring in **Section 126, Income Tax Act 2025** tax treatment).
- **`claim_simulator.py`:**
  - *Health Proportionate Deduction Formula:* When `actual_room_rent > allowed_room_rent_cap` and `proportionate_deduction_applies == True`, scales eligible associated medical charges (surgeon, OT, nursing, diagnostics — excluding pharmacy/implants per IRDAI norms) by `allowed_room_rent_cap / actual_room_rent`, then applies `co_pay_pct`, `consumables` exclusion, and `deductible`.
  - *Motor Claim Formula:* Computes part-wise IRDAI depreciation (rubber/nylon/plastic 50%, fiberglass 30%, glass 0%, metal age-wise 5–50%) unless `zero_dep_included == True`, plus hydrostatic lock eligibility and compulsory deductible.
- **`surrender_calc.py`:** Solves exact cash-flow `XIRR / IRR` on endowment/money-back/ULIP policies, compares against `Pure Term + Index Fund` opportunity cost, checks 30-day Free-Look eligibility, and compares **Special Surrender Value** vs. **Reduced Paid-Up** conversion.

### 4.3 LangGraph Orchestration (`app/agents/`)
- **`RouterNode`** → Classifies intent (`MarketMatch`, `PolicyAudit`, `ClaimSim`, `DisputeDraft`) and insurance category.
- **`ClauseExtractorNode`** → Hybrid retrieval (`pgvector` dense embeddings + PostgreSQL `tsvector` BM25 keyword search) + Gemini structured extraction.
- **`DeterministicMathNode`** → Invokes pure Python engines in `app/engines/`.
- **`DisputeDrafterNode`** → Synthesizes Tier 1 (GRO), Tier 2 (Bima Bharosa), or Tier 3 (Ombudsman) formal representations grounded in IRDAI 2024 Master Circular rules.
- **`CitationGuardrailNode`** → Verifies every claim references a valid `ClauseCitation(page_number, section_heading, verbatim_quote)`.

---

## 5. Infrastructure, Security & CI/CD

- **Stateless Memory Discipline:** User-uploaded document chunks live only in request scope (and optional anonymized SHA-256 content-hash cache in Upstash Redis with 15-minute TTL). Raw user uploads never touch disk or PostgreSQL.
- **Automated Quality Gates (`.github/workflows/`):**
  - `ci-backend.yml`: `ruff check`, `ruff format --check`, `pytest` (100% deterministic math formula coverage + citation guardrail tests), and `RAGAS` faithfulness benchmarks on PRs.
  - `ci-frontend.yml`: `tsc --noEmit`, `eslint`, unit tests for `pii-scrubber.ts`, and production Next.js PWA build verification.
