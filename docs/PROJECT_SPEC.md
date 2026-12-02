# WhatsInPolicy — Master Product Specification

## 1. Brand Identity & Core Thesis

- **Product Name:** `WhatsInPolicy`
- **Primary Domains:** `whatsinpolicy.com` (verified available) / `whatsinpolicy.vercel.app` (free production PWA)
- **Core Promise:** Answer *"What's actually inside this policy—and what's the best cover for my needs and budget?"* for any person in India aged **15 to 60+**, with **zero login, zero phone-number collection, local browser PII redaction, zero telemarketing spam, and a downloadable 2-page Truth Sheet PDF**.

---

## 2. Market Reality, Regulatory Safe Harbor & Competitive Gap

### 2.1 Market Tailwinds (India)
- India's insurtech market reached an estimated **\$1.50B in 2026** (projected **28.79% CAGR to \$12.05B by 2034**), with Generative AI adoption in Indian insurance growing at **38.28% CAGR**.
- Retail Health (37.6%) and Motor (18.4%) lead digital insurance volume, yet consumer trust suffers from aggressive spam-call funnels, tiny-font exclusions, and surprise 30–50% hospital/workshop claim deductions.

### 2.2 The Regulatory Wall (What WhatsInPolicy Must NEVER Do)
- Selling policies, soliciting quotes for commission, or operating a transactional lead funnel requires an **IRDAI License** (Broker, Corporate Agent, or Web Aggregator) with strict capital, audit, and principal officer requirements.
- Under the **Sabka Bima Sabki Raksha (Amendment of Insurance Laws) Act, 2025** (effective Feb 2026), statutory penalties for unlicensed/non-compliant insurance intermediation increased up to **₹10 crore** plus disgorgement of wrongful gains.
- **Compliance Boundary:** `WhatsInPolicy` operates strictly as **commission-free educational consumer software**:
  - Zero "Buy Now" affiliate links, zero lead capture, zero insurer referral fees.
  - Market policy matching relies exclusively on **publicly mandated Customer Information Sheets (CIS)**, public brochure rate bands, and official **IRDAI public disclosures**.
  - Guarantees **100% clause & arithmetic transparency** (never a legal guarantee of claim payout, which depends on truthful proposal disclosures and clinical/surveyor verification).

### 2.3 Competitive White Space

| Incumbent | What They Do | Gap WhatsInPolicy Owns |
|---|---|---|
| **Bima Sugam (IRDAI)** | Unified e-KYC marketplace & e-Bima policy locker | Requires Aadhaar/PAN login; built for transactions, not adversarial fine-print trap auditing |
| **Ditto / Beshak** | Spam-free human advisory & curated research | Centered on human calls/chats for Health & Term; not an instant anonymous auditor for any PDF or non-living asset |
| **Insurance Samadhan (Polifyx)** | Rejected-claim dispute resolution | Requires PII registration + ₹999 upfront fee + 20% (+GST) success fee |
| **Traditional Web Aggregators** | Live quote comparison & policy sales | Phone-number harvesting, relentless spam calls, commission-driven rankings |

---

## 3. Historical Indian Consumer Lifecycle (Why People Lose Money)

1. **Five Eras of Indian Insurance (1818–2026):**
   - *1818–1870:* Colonial beginnings (Oriental Life 1818; Triton 1850; Bombay Mutual 1870 covering Indian lives fairly).
   - *1912–1938:* Statutory foundation — **Insurance Act, 1938** (including **Section 45** 3-year life policy incontestability).
   - *1956–1973:* Nationalization into **LIC** (1956) and **GIC + 4 PSUs** (1972–73), creating a culture of buying blindly on neighborhood-agent/relative trust rather than reading contracts.
   - *1999–2020:* IRDAI privatization & online aggregator boom — complex sub-limits, co-pays, and phone-harvesting spam funnels.
   - *2024–2026:* IRDAI consumer reforms — mandatory >=12pt Arial **Customer Information Sheet (CIS)** (Jan 2024), universal **30-day Free-Look** across life & health, **Year-1+ Special Surrender Values** (June 2024), and strict **1-hour / 3-hour cashless SLAs**.

2. **Four Consumer Failure Stages Solved:**
   - **Buying:** Tax-saving Section 80C mis-selling (4–5% IRR endowment/money-back plans) and quote-comparison clickbait spam.
   - **Holding ("Drawer Effect"):** 60-page wordings with tiny footnotes (`*`), schedules, and duplicate riders sit unread for years.
   - **Claiming ("Billing-Desk Shock"):** Discovering proportionate room-rent deductions, consumables exclusions, PED waiting periods, or hydrostatic lock exclusions at discharge.
   - **Exiting / Surrender:** Missing the **30-day Free-Look** refund window (payable within 7 days) or surrendering at steep losses instead of converting to **Reduced Paid-Up** or porting.

---

## 4. The Three Core Product Journeys

### Journey 1: Find Best Policy by Needs & Budget (Zero-to-One + Market Benchmark + Corporate Gap)
- **Anonymous Needs & Budget Intake (5–7 questions, zero PII):** Life stage / asset type, city tier, family structure, pre-existing conditions or local asset risks (flooding, EV battery), existing employer cover, and annual/monthly budget.
- **Verified Market Matching (Zero Commissions):**
  - Scores and ranks real named Indian plans (starting with Health, Term Life, and Motor Car/Two-Wheeler) using official public CIS rules, indicative age/sum-insured brochure rate bands, and IRDAI NL-37 insurer reliability metrics.
  - Provides structured coverage & feature blueprints across all **8 Life-Stage & Asset Personas**:
    1. *School Children:* Family Floater + Parent Term + Mutual Fund (flags high-commission Child ULIP/Endowment traps).
    2. *College Students / Young Adults:* Individual Health (₹5L–₹10L) + Two-Wheeler/Gadget cover (locks low rates & clears 36m PED / 60m moratorium early).
    3. *Working Professionals:* Corporate GHI Audit + Super Top-Up / Personal Base + Pure Term.
    4. *Mid-Age Families:* ₹15L–₹25L+ Floater (no room cap, no co-pay, consumables covered) + 10–15x Term + separate Senior plan for parents + Home/Motor.
    5. *Senior Citizens (60+):* Dedicated Senior Health / Super Top-Up; audits mandatory co-pay (10–30%), cataract/knee sub-limits, and 30-day free-look rights.
    6. *Frequent Travelers:* Multi-trip travel cover verifying Schengen/US medical minimums and PED exclusions.
    7. *Non-Living Personal Assets:* Car, Bike, EV, Home/Renters, Gadgets, Jewelry (IDV accuracy, Zero-Dep, Engine/Hydrostatic Lock Protect, Return to Invoice).
    8. *Business / Commercial & Rural:* Shop/Fire, Marine, Cyber, Liability, Crop (PMFBY), Livestock — highlighting **Named Perils vs. All-Risk** and the **Under-Insurance Average Clause**.
- **Built-In Corporate / Employer GHI Gap Engine:**
  - Flags employer GHI structural limits: company ownership, instant loss on layoff/job switch, parental co-pays/room caps, and ineligibility for personal health tax deductions under **Section 126 of the Income Tax Act, 2025** (formerly Section 80D).
  - Recommends optimal pairing: retain GHI for Day-1 PED/minor bills + add deductible-matched **Personal Super Top-Up** or standalone **Base Policy**.

### Journey 2: Check Existing / Office Policy Pros & Cons ("Every-Character" X-Ray)
- **Dual-Shield Local Redaction:** Browser-side `pdf.js` + Indian PII scrubber strips personal identifiers locally before clause extraction.
- **Traffic-Light Verdict + Trap Score (0–100):** Green (Matched / Strong Pros), Amber (Waiting Periods / Conditions), Red (Hard Dealbreakers like 1% room-rent cap proportionate cuts) + `"Your Proposal Obligations"` disclosure reminder.
- **Adversarial "Will My Claim Pass?" Simulator:** Exact rupee out-of-pocket math on real scenarios (e.g., ₹4.5L knee surgery in a Bengaluru single private room; flooded underpass stall).
- **"Am I Losing Money?" & After-Death Clarity:**
  - Calculates real **IRR** on LIC/Endowment/ULIP plans vs. Pure Term + Index Fund.
  - Compares **30-day Free-Look cancellation** vs. **Year-1+ Special Surrender Value** vs. **Reduced Paid-Up** vs. Porting.
  - Extracts **After-Death / Nominee Rules**, **Section 45** 3-year incontestability status, and claim document checklist for families.
- **Insurer X-Ray:** Displays IRDAI Annual Report & **NL-37** metrics — Count CSR vs. **Amount Settlement Ratio**, **Complaints per 10,000 claims**, ICR, and Solvency Ratio.

### Journey 3: Claim & Rejection Rescue (Execution + 3-Tier Escalation)
- **Cashless & Reimbursement Checklists:** Step-by-step timelines citing **IRDAI 2024 Master Circular** rules (**1-hour** cashless decision, **3-hour** discharge authorization, pre/post-hospitalization claim windows).
- **3-Tier Legal Escalation Generator:**
  1. **Tier 1 — Insurer Grievance Redressal Officer (GRO):** Formal clause-cited representation (3-day acknowledgement, 14-day resolution SLA).
  2. **Tier 2 — IRDAI Bima Bharosa (`bimabharosa.irdai.gov.in` / `155255`):** Token-ready structured summary + document bundle checklist (~30-day resolution, no claim cap).
  3. **Tier 3 — Insurance Ombudsman (Bima Lokpal):** Complete binding dossier for claims up to **₹50 lakh** (free, within 1 year of rejection, ~90-day award, **₹5,000/day insurer penalty** after 30 days).

---

## 5. Phased Execution Roadmap

1. **Phase 0 (Completed Day 1):** Standalone `whatsinpolicy` monorepo, full specification & architecture docs, ADRs, Git + Public GitHub repository setup.
2. **Vertical Slice #1 (Week 1):** Monorepo app scaffold (Next.js PWA + FastAPI + CI) + **Journey 1 (Needs & Budget Policy Matcher + Corporate GHI Gap Calculator)** + **Browser-Generated 2-Page Truth Sheet PDF**.
3. **Wave 1 (Week 2):** Pre-index 10 real Indian Health & Motor CIS/Policy Wordings + **Journey 2 (In-Browser PII Scrubber + Docling/Gemini Policy X-Ray + Exact Rupee Claim Simulator)**.
4. **Wave 2 (Week 3):** Term Life & LIC/Endowment IRR + Surrender/Paid-Up Calculator + IRDAI NL-37 Insurer X-Ray DB + Senior Mode + Multilingual Voice/Read-Aloud (English, Hindi, Kannada, Tamil, Telugu, Marathi, Bengali).
5. **Wave 3 (Week 4):** **Journey 3 (3-Tier GRO / Bima Bharosa / Ombudsman Drafter)** + 20+ real Indian claim rejection evaluation suite (`pytest` + RAGAS + Langfuse) + Vercel & Google Cloud Run production hardening.
