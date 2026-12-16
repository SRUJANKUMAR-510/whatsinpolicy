# WhatsInPolicy — IRDAI Data Intake, Anti-Hallucination & Cloud Launch Specification

> **Purpose:** Definitive engineering & actuarial reference confirming (1) every data point required to match a new Indian consumer to the right insurance plan across all categories, (2) how existing policy documents must be parsed & processed with **0% hallucination**, and (3) what remains before production cloud hosting & public launch.

---

## 1. Complete Data & Info Required to Recommend a New Indian Insurance Plan (Zero-PII)

Per Indian IRDAI underwriting norms, **no legal name, phone number, email, Aadhaar, PAN, or street address** is needed to accurately estimate indicative premiums and rank 10+ distinct insurers. Any optional display label for PDF personalization stays strictly in local browser RAM.

| Insurance Category | Mandatory Underwriting Inputs | High-Impact Optional Inputs | Why the Engine Needs Them |
| :--- | :--- | :--- | :--- |
| **Health & Medical** *(Individual / Floater / Senior / Super Top-Up)* | Primary Age (18–85), Members Covered (1–8), City/Hospital Zone (`Metro Zone A` / `Tier-1` / `Tier-2`), Target Sum Insured (`₹5L–₹1Cr`), Annual Budget Range (`₹min–₹max`) | 60+ Senior Parents flag, Occupation Risk Class, Pre-Existing Diseases (Diabetes, BP, Thyroid, Asthma, Cardiac, Other), Recent Surgeries (2 yrs), Tobacco/Smoking, Existing Corporate GHI & Personal Cover (`₹L`), Must-haves (Consumables, Zero Co-pay, OPD, Maternity) | Computes age-band & zone multipliers, detects when **Senior Parents need a separate policy**, recommends **Personal Base vs Aggregate Super Top-Up**, and penalizes plans with room-rent caps or high PED waits. |
| **Life & Pure Term** | Age (18–65), Gender (mortality table), Annual Income (`₹`), Annual Budget Range (`₹min–₹max`) | Occupation Class, Education Level (underwriting tier), Financial Dependents, Existing Loans (`₹`), Existing Life Cover (`₹`), Tobacco/Smoker status, Health History, Cover-Till-Age (45–85), Payout Mode, Riders (Critical Illness, ADB, Waiver of Premium) | Computes deterministic **IRDAI Human Life Value** (`12× income + loans − existing life cover`), checks graduate/ITR eligibility vs **Saral Jeevan Bima**, and applies smoker/term/rider loading accurately. |
| **Motor & EV** *(Private Car / 2-Wheeler / EV)* | Vehicle Class (`Car / 2W / EV`), Vehicle IDV / Ex-Showroom Value (`₹`), Annual Budget Range (`₹min–₹max`) | Fuel Type (`Petrol/Diesel/CNG/EV`), Vehicle Age (yrs), RTO Zone (`Zone A Metro / Zone B`), Cover Type (`Comprehensive / OD / TP`), Existing NCB (`0–50%`), Claim Made Last Year (GR-27 reset), Flood-Prone City, Add-ons (`Zero Dep`, `Engine/Hydrostatic Lock`, `EV Battery Protect`, `RTI`, `RSA`, `Consumables`) | Separates statutory IRDAI Third-Party (incl. 15% EV discount) from Own-Damage + NCB, enforces **GR-27 NCB reset** if claimed last year, and prioritizes **EV Battery** & **Hydrostatic Lock** plans. |
| **Travel Insurance** | Destination Region (`Schengen / US-Canada / Asia / Worldwide / Domestic`), Eldest Traveller Age, Trip Duration (days), Budget Range (`₹min–₹max`) | Trip Type (`Single / Multi-Trip / Student`), Travellers Count, PED Life-Threatening Emergency, Adventure Sports, Flight Delay, Gadget/Baggage Protect | Enforces **Schengen €30,000 mandatory medical floor**, warns on US/Canada `$250k+` ER risk, and filters for PED-compliant travel policies. |
| **Home Insurance (Bharat Griha Raksha)** | Ownership (`Owner / Tenant`), Building Rebuilding Value (`₹`) and/or Contents Value (`₹`), Budget Range (`₹min–₹max`) | Property Type (`Apartment / Independent House / Villa`), Carpet Area (`sq.ft.`), Tenure (`1–10 yrs` multi-year discount), Flood/Earthquake Zone, Burglary, Alternate Accommodation | Calculates **Reinstatement Value** (construction cost, not land value), applies multi-year BGR discounts, and prioritizes IRDAI **Waiver of Under-Insurance**. |
| **Jewellery & High-Value Non-Living Assets** | Total Declared Value (`₹50k+`), Storage Pattern (`Frequent Wear / Home Safe / Bank Locker`), Budget Range (`₹min–₹max`) | Asset Types (`Gold / Diamond / Watches / Art`), Govt Valuation Certificate available (required > `₹5L`), Worn Outside Home (All-Risk), International Travel Extension | Distinguishes **Home-only BGR gold cover** vs **All-Risk Outside-Home & Worldwide Valuables** plans and flags valuation certificate requirements. |

---

## 2. Existing Policy Scanning Pipeline — Zero-Hallucination Architecture

When a user uploads an existing policy PDF (Policy Wording, Schedule, Customer Information Sheet / CIS, HR GHI Benefit Sheet, or LIC Bond), **why generic LLMs hallucinate** is that they mix extraction, arithmetic, and summarization in one opaque prompt.

WhatsInPolicy eliminates hallucination via an **8-Node Cyclic Reflective Pipeline** where **no LLM ever performs arithmetic or invents clauses**:

1. **What Data Must Be Extracted From an Existing Policy Document:**
   - **Document Metadata:** Policy Category (`health / motor / term_life / endowment_ulip / corporate_ghi / home`), Insurer Alias (mapped to IRDAI Reg # & NL-37 metrics), Plan Name, UIN, Sum Insured / IDV, Annual Premium.
   - **Critical Financial Traps (with Negation Awareness):**
     - *Health:* Room-rent limit (`1% SI`, `Single Private`, `No Limit`), Proportionate Deduction trigger, Mandatory Co-Pay %, Non-Payable Consumables List I–IV, PED Waiting Period (`<=36m` IRDAI cap vs legacy `48m`), Disease Sub-Limits (cataract/knee/modern treatments), Restoration/Refill rules.
     - *Motor:* Zero-Depreciation status (*explicitly checks negation phrases like `"Zero depreciation not opted"`*), Engine/Hydrostatic Lock inclusion/exclusion, Consumables, RTI, Compulsory/Voluntary Deductible.
     - *Life / Endowment:* Free-Look window (`30 days`), Premium Paying Term, Policy Term, Guaranteed/Expected Maturity, Section 45 3-Year shield.
   - **Verbatim Source Span:** Every extracted attribute stores `{page_number, section, verbatim_quote}` directly from the page-indexed text.

2. **How It Flows Through the 8-Node Zero-Hallucination Pipeline:**
   - **Node 1 (`PrivacyGuardNode`):** Strips Name, Aadhaar, PAN, Mobile, Email, Policy#, Vehicle# locally in browser RAM + defense-in-depth on backend (`0` post-scan PII leaks verified).
   - **Node 2 (`PageIndexerAndRouterNode`):** Preserves exact `[PAGE N]` boundaries from in-memory `pypdf` extraction (rejecting active-JS/malicious PDFs via magic-byte validation).
   - **Node 3 (`StructuredClauseExtractorNode`):** Extracts strict typed `BasePolicySpec` + negation-aware clause flags.
   - **Node 4 (`HybridRAGRetrieverNode`):** Runs **BM25 + Cosine Vector Reciprocal Rank Fusion (RRF)** over 90-word overlapping chunks so exact Indian terms (`Section 45`, `1% of SI`, `GR-27`) and plain queries both resolve to exact page excerpts.
   - **Node 5 (`DeterministicAuditMathNode`):** 100% pure-Python deterministic scoring (`0–100`), Traffic-Light verdict (`Green / Amber / Red`), Overpayment Benchmark vs peer CIS plans, and live IRDAI NL-37 Insurer Track Record side-view.
   - **Node 6 (`CitationGuardrailJudgeNode`):** Verifies that every finding's `verbatim_quote` exists verbatim on the cited source page (`citation_faithfulness_pct`).
   - **Node 7a (`CitationRepairReflectionNode` — Cyclic Self-Correction Edge):** If faithfulness `< 100%`, loops back automatically to re-ground any weak quote directly from Hybrid RAG source spans and re-judges.
   - **Node 7b (`TruthSheetSynthesizerNode`):** Compiles the downloadable **2-Page Browser-Only Truth Sheet PDF** (`0` server files stored).

---

## 3. Pre-Cloud-Launch Production Readiness Checklist (Next Stage)

Before hosting on cloud (`Vercel` + `Render / Railway / Google Cloud Run` + `Supabase`) and launching publicly on `whatsinpolicy.in`:

1. **Security Patch:** Upgrade `next` & `eslint-config-next` in `frontend/package.json` past `15.1.6` (`CVE-2025-66478`) during cloud-deploy prep.
2. **Production Database Switch:** Provision **Supabase PostgreSQL + `pgvector`** and apply `backend/db/schema_supabase.sql`; set `DATABASE_URL` in backend environment variables (falls back cleanly to SQLite locally).
3. **CORS & Environment Locking:** Set `APP_ENV=production`, `ALLOWED_ORIGINS=https://whatsinpolicy.in,https://www.whatsinpolicy.in`, `NEXT_PUBLIC_API_URL=https://api.whatsinpolicy.in`, and a strong `OPERATOR_API_KEY`.
4. **SEO & Discoverability:** Add `frontend/public/robots.txt`, dynamic `sitemap.ts`, OpenGraph social preview card, and verified custom domain SSL + HSTS on Vercel.
5. **CI/CD & Monitoring:** Wire GitHub Actions to run `unittest` + `polars_quality_pipeline.py` + `tsc --noEmit` + `next build` on every push to `main`, plus UptimeRobot ping on `/health`.
6. **Scheduled Data Refresh:** Schedule `pipelines/airflow/dags/whatsinpolicy_medallion_dag.py` (or GitHub Actions cron) monthly/quarterly to refresh IRDAI NL-37 metrics, CIS brochures, and Supreme Court/Ombudsman rulings.
