# WhatsInPolicy — User Walkthrough & Human-Crafted Design System

## 1. End-to-End User Walkthrough

### Step 0: Instant Zero-Friction Entry (No Login, No Popups)
When a visitor opens `WhatsInPolicy` on mobile, tablet, or desktop:
- **Zero sign-in wall, zero phone number prompt, zero cookie/newsletter nags.**
- **Top Trust Strip:** A quiet, tactile verification bar:
  `Zero Login · Redacted in Your Browser · Never Shared With Insurers or Spam Callers`
- **Clear Value Statement:** Explains in one plain sentence that `WhatsInPolicy` reads every tiny clause and benchmarks policies across India so you never overpay or get shocked at claim time.
- **3 Hero Entry Cards:**
  1. **Find Best Policy for My Needs & Budget** — *"Answer 6 anonymous questions. Get the best real plans for your budget—no sales calls."*
  2. **Check My Existing / Office Policy** — *"Drop your PDF or photo. Redacted on your device. See real pros, hidden traps, and exact claim math."*
  3. **Claim & Rejection Rescue** — *"Step-by-step hospital/garage claim checklist + formal GRO, Bima Bharosa & Ombudsman dispute letters."*

---

### Flow A: Find Best Policy by Needs & Budget
1. **Quick Card Selector:** Pick who/what you're protecting (*Myself / Young Adult*, *Family & Children*, *Parents 60+*, *Office Corporate Cover Check*, *Car / Bike / EV*, *Home / Gadget / Travel*, *Shop / Business*).
2. **Needs & Budget Sliders (30–60 sec):** City tier, approximate coverage need, must-have preferences (e.g., single private room, zero co-pay, flood cover), existing corporate sum insured (if any), and comfortable yearly/monthly budget in `₹`.
3. **Transparent Match Results:**
   - **Recommended Coverage Structure** (e.g., *"Keep ₹5L Office Cover for Day-1 PEDs + Add ₹15L Personal Base / Super Top-Up within ₹9,500/yr"*).
   - **Top Matching Public Plans** ranked transparently with indicative public premium band, Clause Pros, Watchouts, and official **IRDAI Insurer Track Record** (Claim Settlement %, Amount Settlement %, Complaints per 10k claims).
   - **One-Click Download:** *"Download 2-Page Truth Sheet PDF"*.

---

### Flow B: Check Existing / Office Policy Pros & Cons
1. **Local Dropzone:** User selects a Policy Wording PDF, CIS PDF, HR booklet, or photo of an old LIC/PSU policy bond.
2. **In-Browser Redaction Proof:** Within ~1–2 seconds locally in the browser, a subtle green privacy pill confirms:
   `Masked 5 personal details on your device (Name, Phone, PAN, Policy #) · Inspect Masked Text`
3. **Interactive Policy X-Ray Dashboard:**
   - **Policy Truth Score (0–100)** + one-sentence plain-language verdict.
   - **Traffic-Light Breakdown:** Green Pros · Amber Waiting Periods/Conditions · Red Hidden Traps (each clickable to open the **Citation Drawer** showing exact PDF page number + verbatim quote).
   - **Interactive "Will My Claim Pass?" Calculator:** Pre-filled realistic claim slider (e.g., ₹4,50,000 hospital bill in a private room) showing exact insurer payout vs. out-of-pocket deductions in tabular rupees.
   - **"Am I Losing Money?" Panel (for Life/Endowment/ULIP or Renewals):** Real IRR %, 30-day Free-Look countdown check, Surrender vs. Paid-Up math, and After-Death nominee document checklist.
   - **One-Click Download:** *"Download 2-Page Truth Sheet PDF"*.

---

### Flow C: Claim & Rejection Rescue
1. Choose **Active Claim Checklist** (Cashless 1-hr / 3-hr IRDAI SLA tracker + document checklist) OR **Fight a Short-Paid / Rejected Claim**.
2. Drop rejection reason/letter (redacted locally) + policy spec → generates ready-to-send **Tier 1 GRO Email**, **Tier 2 Bima Bharosa Summary**, or **Tier 3 Insurance Ombudsman Dossier** citing exact policy clauses and IRDAI Master Circular mandates.

---

## 2. The 2-Page "WhatsInPolicy Truth Sheet" PDF Spec

Designed so that when a user downloads it for their family folder—or forwards it on WhatsApp to a parent, spouse, colleague, or insurance agent—it looks like an **authoritative financial audit sheet**:

- **Page 1 — Executive Snapshot (Single-Glance Clarity):**
  - Clean masthead: `WhatsInPolicy · Independent Clause & Budget Audit` + Date + Optional local-only user label.
  - **Overall Score & Verdict Box** (e.g., `62 / 100 — Caution: Room-Rent Cap Can Cut Hospital Claims by 40%+`).
  - **Two-Column Pros vs. Hidden Traps Table** in plain, jargon-free language.
  - **Exact Rupee Simulation Box** (tabular line-by-line math on a sample claim or Top-3 Market Plan Budget Comparison).
  - **Insurer IRDAI Reliability Strip** (CSR Count %, Amount %, Complaints/10k, Solvency).
- **Page 2 — Verbatim Clause Proof & Action Plan:**
  - **Exact Clause Evidence Table:** Every flagged item paired with `Page #`, `Section`, and `Verbatim Policy Quote` so no agent or TPA desk can dismiss it.
  - **Prioritized Action Steps** (e.g., *30-Day Free-Look Cancellation Window*, *Porting Checklist*, *Questions to Demand in Writing*).
  - Subtle footer: `Generated privately in your browser on WhatsInPolicy · Zero Login · Zero Spam · Educational Analysis Only`.

---

## 3. Human-Crafted Editorial Design Rules (Strict Anti-"AI Slop" Guide)

To ensure `WhatsInPolicy` feels crafted by a thoughtful product design studio (inspired by *Wise, Stripe Press, Zerodha, Linear*) rather than an AI template generator:

### What We Strictly Ban
- **NO** purple/violet/magenta neon gradients, glowing orbs, or generic dark-mode glassmorphism cards.
- **NO** sparkle icons (`✨`), robot mascots, or "Powered by Magic AI" marketing fluff.
- **NO** uniform 3x3 Lucide-icon feature grids with generic copy (*"Seamless, Empower, Revolutionize"*).
- **NO** chat-bubble-first wrapper UI — results render as structured, scannable financial truth sheets.

### What Defines Our Visual Craft
- **Palette (Warm Editorial Paper & Deep Ink):**
  - Surface Primary: Warm Alabaster Paper (`#FAF8F5`) and Crisp Card White (`#FFFFFF`) with hair-line warm stone borders (`#E6E2D8`).
  - Primary Ink: Deep Charcoal Slate (`#14171F`) and Muted Editorial Gray (`#525866`).
  - Brand Accent: Trustworthy Deep Forest (`#0F5132` / `#146C43`) + Warm Amber (`#B45309`) + Crisp Signal Crimson (`#B91C1C`) strictly reserved for semantic Traffic-Light verdicts.
- **Typography:**
  - Distinctive editorial serif or humanist display headings (e.g., *Instrument Serif* / *Fraunces* / *Newsreader*) paired with ultra-legible geometric/humanist body text (*Plus Jakarta Sans* / *Inter*) and **strictly tabular numerals (`font-variant-numeric: tabular-nums`)** for every rupee (`₹`), percentage, and page citation.
- **15-to-60 Universal Accessibility:**
  - **Mobile-First (`375px`+)** responsive layout + installable PWA (`manifest.json`).
  - **1-Tap Senior Mode:** Scales base type to `18px–20px`, boosts contrast, expands tap targets (`>=48px`), and turns every abstract percentage into a concrete ₹1,00,000 bill example.
  - **Regional Language + Read-Aloud Toggle:** Plain-spoken output and audio playback across English, Hindi, Kannada, Tamil, Telugu, Marathi, and Bengali.
