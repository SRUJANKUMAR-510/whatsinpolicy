"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Scale,
  Newspaper,
  Landmark,
  FileWarning,
  BookOpen,
  Copy,
  Check,
  Search,
  Flame,
  BrainCircuit,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RotateCcw,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import {
  BUNDLED_DATA,
  runDisputeThinkingAPI,
  searchRulingsAPI,
  searchSchemesAPI,
} from "@/lib/api";
import { formatINR } from "@/lib/localPrivacy";

type LegalTab = "rulings" | "govt" | "think" | "dispute" | "pulse" | "guides";

const INDIAN_STATES = [
  { code: "all", label: "All States & All-India Schemes" },
  { code: "KA", label: "Karnataka (AB-ArK)" },
  { code: "TN", label: "Tamil Nadu (CMCHIS)" },
  { code: "MH", label: "Maharashtra (MJPJAY)" },
  { code: "AP", label: "Andhra Pradesh (NTR Vaidya Seva)" },
  { code: "TS", label: "Telangana (Rajiv Aarogyasri)" },
  { code: "KL", label: "Kerala (KASP)" },
  { code: "RJ", label: "Rajasthan (MAA / Chiranjeevi)" },
  { code: "GJ", label: "Gujarat (PMJAY-MA)" },
  { code: "WB", label: "West Bengal (Swasthya Sathi)" },
  { code: "OD", label: "Odisha (GJAY)" },
  { code: "DL", label: "Delhi (DAK / Farishtey)" },
  { code: "UP", label: "Uttar Pradesh (PM-JAY / Setu)" },
  { code: "PB", label: "Punjab (Sarbat Sehat)" },
  { code: "MP", label: "Madhya Pradesh (Niramayam)" },
];

const HOT_RULING_CHIPS = [
  "Pre-existing disease",
  "Hidden exclusion",
  "Delayed intimation",
  "Discharge voucher",
  "Surveyor report",
  "Robotic surgery",
  "Death claim burden",
];

const PROOF_OPTIONS = [
  { code: "policy_copy_cis", label: "Policy Schedule & Customer Information Sheet (CIS)" },
  { code: "rejection_letter", label: "Written Rejection / Partial Deduction Letter" },
  { code: "bills_and_records", label: "Hospital Final Bill + Discharge Summary / Surveyor Report" },
  { code: "written_communication", label: "Email / Portal Escalation Trail with Dates" },
  { code: "proposal_form", label: "Signed Proposal Form / Continuity Renewal Copies" },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function LegalHubPage() {
  const searchParams = useSearchParams();
  const { airGappedMode, pushHistory } = useAppShell();
  const initialTab = (searchParams?.get("tab") as LegalTab) || "rulings";
  const [tab, setTab] = useState<LegalTab>(
    ["rulings", "govt", "think", "dispute", "pulse", "guides"].includes(initialTab)
      ? initialTab
      : "rulings"
  );

  // 1. Searchable Jurisprudence State (Hybrid FTS5 + Vector Search)
  const [rulingQuery, setRulingQuery] = useState("");
  const [rulingCat, setRulingCat] = useState("all");
  const [rulingCourt, setRulingCourt] = useState("all");
  const [hotOnly, setHotOnly] = useState(false);
  const [rulings, setRulings] = useState<any[]>(BUNDLED_DATA.rulings);
  const [rulingBackend, setRulingBackend] = useState("");

  // 2. Central / State / LIC / India Post Schemes Search State
  const [schemeQuery, setSchemeQuery] = useState("");
  const [schemeGroup, setSchemeGroup] = useState("all");
  const [stateCode, setStateCode] = useState("all");
  const [schemes, setSchemes] = useState<any[]>(BUNDLED_DATA.govtSchemes);

  // 3. C2 GraphRAG Dispute Thinking Engine State (Clean Blank Initial Inputs — A3!)
  const [thinkInsurer, setThinkInsurer] = useState("");
  const [thinkCategory, setThinkCategory] = useState("health");
  const [thinkAmount, setThinkAmount] = useState("");
  const [thinkYears, setThinkYears] = useState("");
  const [thinkDays, setThinkDays] = useState("");
  const [thinkSituation, setThinkSituation] = useState("");
  const [thinkWrong, setThinkWrong] = useState("");
  const [thinkProofs, setThinkProofs] = useState<string[]>([]);
  const [thinkResult, setThinkResult] = useState<any>(null);
  const [thinkLoading, setThinkLoading] = useState(false);
  const [thinkError, setThinkError] = useState("");

  // 4. 3-Tier Dispute Escalation Drafter State (Clean Blank Initial Inputs — A3!)
  const [insurerName, setInsurerName] = useState("");
  const [claimAmountStr, setClaimAmountStr] = useState("");
  const [tier, setTier] = useState<"tier1_gro" | "tier2_bima_bharosa" | "tier3_ombudsman">(
    "tier1_gro"
  );
  const [delayHoursStr, setDelayHoursStr] = useState("");
  const [reason, setReason] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const q = searchParams?.get("tab") as LegalTab | null;
    if (q && ["rulings", "govt", "think", "dispute", "pulse", "guides"].includes(q)) {
      setTab(q);
    }
  }, [searchParams]);

  // Live Hybrid FTS5+Vector Search on Rulings
  useEffect(() => {
    const timer = setTimeout(() => {
      searchRulingsAPI(
        { q: rulingQuery, category: rulingCat, court: rulingCourt, hotOnly },
        airGappedMode
      ).then(({ data }) => {
        setRulings(data?.rulings || []);
        setRulingBackend(data?.search_backend || "");
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [rulingQuery, rulingCat, rulingCourt, hotOnly, airGappedMode]);

  // Live Hybrid FTS5+Vector Search on Central / State / LIC / India Post Schemes
  useEffect(() => {
    const timer = setTimeout(() => {
      searchSchemesAPI(
        { q: schemeQuery, group: schemeGroup, state: stateCode },
        airGappedMode
      ).then(({ data }) => {
        setSchemes(data?.schemes || []);
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [schemeQuery, schemeGroup, stateCode, airGappedMode]);

  const toggleProof = (code: string) => {
    setThinkProofs((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  };

  const runDisputeThink = async (e: React.FormEvent) => {
    e.preventDefault();
    setThinkError("");
    const amt = Number(thinkAmount);
    if (!thinkInsurer.trim() || !amt || thinkSituation.trim().length < 15 || thinkWrong.trim().length < 10) {
      setThinkError(
        "Please enter the Insurer Name, Claim Amount (₹), a brief summary of what happened (15+ chars), and what the insurer did wrong (10+ chars)."
      );
      return;
    }
    setThinkLoading(true);
    const { data } = await runDisputeThinkingAPI(
      {
        insurer_name: thinkInsurer.trim(),
        policy_category: thinkCategory,
        situation_summary: thinkSituation.trim(),
        what_insurer_did_wrong: thinkWrong.trim(),
        proofs_available: thinkProofs,
        claim_amount_inr: amt,
        policy_years_continuous: Number(thinkYears || 1),
        days_since_rejection: Number(thinkDays || 10),
      },
      airGappedMode
    );
    setThinkResult(data);
    setThinkLoading(false);
    pushHistory(`Dispute Engine · ${thinkInsurer.trim()}`, "/tools/legal?tab=think");
  };

  const sendToDrafter = () => {
    setInsurerName(thinkInsurer);
    setClaimAmountStr(thinkAmount);
    setReason(`${thinkSituation} — Insurer action: ${thinkWrong}`);
    setTab("dispute");
  };

  // Drafter letter builder (only renders when user enters details)
  const claimAmount = Number(claimAmountStr || 0);
  const delayHours = Number(delayHoursStr || 0);
  const drafterReady = insurerName.trim().length >= 2 && claimAmount > 0 && reason.trim().length >= 10;

  const authorityLabel =
    tier === "tier1_gro"
      ? `Grievance Redressal Officer (GRO) — ${insurerName} (14-Day IRDAI SLA)`
      : tier === "tier2_bima_bharosa"
      ? "IRDAI Bima Bharosa Portal (bimabharosa.irdai.gov.in · Toll-Free 155255)"
      : "Office of the Insurance Ombudsman / Bima Lokpal (cioins.co.in · Free, Binding up to ₹50L)";

  const dischargePenaltyLine =
    delayHours > 3
      ? `\n- STATUTORY DISCHARGE PENALTY TRIGGERED: Final discharge was delayed ${delayHours} hours (> 3-hour IRDAI May 2024 Master Circular limit). Extra hospital overstay charges MUST be borne by the insurer from shareholder funds.`
      : "";

  const generatedLetter = drafterReady
    ? `To,
${authorityLabel}

Subject: Formal Reconsideration / Grievance — Unjustified Claim Deduction/Rejection of ${formatINR(claimAmount)} (Policy: [INSERT_POLICY_NO] / Claim: [INSERT_CLAIM_NO])

Dear Sir / Madam,

I formally contest the rejection / partial deduction of my claim amounting to ${formatINR(claimAmount)} against ${insurerName}.

1. DISPUTED REASON CITED BY INSURER/TPA:
"${reason}"

2. STATUTORY & SUPREME COURT GROUNDS:
- IRDAI (Protection of Policyholders' Interests) Regulations, 2024 & Master Circular on Health Insurance Business (May 2024: 1-hr cashless pre-auth, 3-hr final discharge clearance, 60-month moratorium cap).${dischargePenaltyLine}
- Supreme Court Precedents: Texco Marketing v. TATA AIG (2022) (uncommunicated exclusions unenforceable), Gurmel Singh v. National Insurance (2022) (no hyper-technical rejections), Manmohan Nanda v. United India (2021) (contra proferentem rule).

3. RELIEF SOUGHT:
Settle the legitimate claim of ${formatINR(claimAmount)} in full within statutory timelines or provide an itemized clause-cited justification before escalation to IRDAI Bima Bharosa (155255) & the Insurance Ombudsman (₹5,000/day insurer award delay penalty).

Yours faithfully,
[INSERT_NAME_LOCALLY_BEFORE_SENDING]
Policy No.: [INSERT_POLICY_NO] | Claim No.: [INSERT_CLAIM_NO]`
    : "";

  const copyLetter = async () => {
    if (!generatedLetter) return;
    await navigator.clipboard.writeText(generatedLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">
          Hybrid Vector Search · Knowledge Graph · Indian Insurance Law &amp; Public Schemes
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Supreme Court Rulings, Public Schemes &amp; Dispute Thinking Engine
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Search landmark Supreme Court, High Court &amp; NCDRC insurance rulings, explore Central,
          State, LIC &amp; India Post schemes, or analyze a claim dispute with our GraphRAG
          Thinking Engine to resolve without years in civil court.
        </p>
      </div>

      {/* Navigation Tabs (Dynamic — Zero Hardcoded "7 Rulings" or "6 Schemes"!) */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: "rulings", l: "Supreme Court & Court Rulings", i: Scale },
          { k: "govt", l: "Central, State, LIC & Post Schemes", i: Landmark },
          { k: "think", l: "Dispute Thinking Engine (GraphRAG)", i: BrainCircuit },
          { k: "dispute", l: "3-Tier Dispute Drafter", i: FileWarning },
          { k: "pulse", l: "IRDAI Market Pulse", i: Newspaper },
          { k: "guides", l: "IRDAI Process Playbooks", i: BookOpen },
        ].map((item) => {
          const Icon = item.i;
          const active = tab === item.k;
          return (
            <button
              key={item.k}
              onClick={() => setTab(item.k as LegalTab)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "border-ink bg-ink text-canvas shadow-pill"
                  : "border-hairline bg-elevated text-muted hover:border-sage/40 hover:text-ink"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? "text-copper" : "text-sage"}`} />
              {item.l}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TAB 1: SEARCHABLE SUPREME COURT, HIGH COURT, NCDRC & IRDAI RULINGS
         ===================================================================== */}
      {tab === "rulings" && (
        <div className="space-y-5">
          <div className="bento-card rounded-[20px] bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[260px] flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-sage" />
                <input
                  value={rulingQuery}
                  onChange={(e) => setRulingQuery(e.target.value)}
                  placeholder="Search Supreme Court rulings by issue (e.g. pre-existing diabetes, delayed theft, room rent, robotic surgery)..."
                  className="field-input pl-10"
                />
              </div>
              <select
                value={rulingCourt}
                onChange={(e) => setRulingCourt(e.target.value)}
                className="field-input w-auto"
              >
                <option value="all">All Courts &amp; Tribunals</option>
                <option value="supreme_court">Supreme Court of India</option>
                <option value="high_court">High Courts</option>
                <option value="ncdrc">NCDRC</option>
                <option value="ombudsman">IRDAI / Ombudsman</option>
              </select>
              <select
                value={rulingCat}
                onChange={(e) => setRulingCat(e.target.value)}
                className="field-input w-auto"
              >
                <option value="all">All Insurance Categories</option>
                <option value="health">Health</option>
                <option value="motor">Motor &amp; EV</option>
                <option value="term_life">Term / Life</option>
                <option value="home">Home</option>
                <option value="travel">Travel</option>
                <option value="jewellery">Jewellery</option>
              </select>
              <button
                type="button"
                onClick={() => setHotOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                  hotOnly
                    ? "border-copper bg-copper/15 text-copper"
                    : "border-hairline bg-elevated text-muted hover:text-ink"
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Hottest Landmark Rulings
              </button>
            </div>

            {/* Quick Hottest Topic Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="editorial-eyebrow mr-1">Popular Searches:</span>
              {HOT_RULING_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setRulingQuery(chip)}
                  className="rounded-full border border-hairline bg-elevated px-2.5 py-1 text-[11px] text-muted transition hover:border-sage/50 hover:text-sage"
                >
                  {chip}
                </button>
              ))}
              {rulingQuery && (
                <button
                  type="button"
                  onClick={() => setRulingQuery("")}
                  className="ml-1 text-[11px] font-semibold text-verdict-red hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between px-1 font-mono text-xs text-muted">
            <span>
              Showing <strong className="text-ink">{rulings.length}</strong> verified Indian insurance rulings
            </span>
            {rulingBackend && <span>Search Engine: {rulingBackend}</span>}
          </div>

          <div className="editorial-feed divide-y divide-hairline">
            {rulings.map((r) => (
              <article key={r.ruling_id} className="editorial-row p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.is_hot && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-copper/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-copper">
                          <Flame className="h-3 w-3" /> HOTTEST PRECEDENT
                        </span>
                      )}
                      <span className="font-mono text-[10.5px] uppercase tracking-wider text-sage">
                        {r.court} · {r.year}
                      </span>
                      {r.citation_ref && (
                        <span className="font-mono text-[10.5px] text-subtle">
                          {r.citation_ref}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-serif text-xl font-medium text-ink">
                      {r.case_name}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                      r.stance === "policyholder_protection"
                        ? "bg-verdict-green/12 text-verdict-green"
                        : "bg-verdict-amber/12 text-verdict-amber"
                    }`}
                  >
                    {r.stance === "policyholder_protection"
                      ? "Policyholder Shield"
                      : "Policyholder Warning"}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{r.holding_plain_english}</p>
                <div className="mt-3 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs text-ink">
                  <strong className="text-sage">How to cite in your dispute:</strong>{" "}
                  {r.how_to_use_in_dispute}
                </div>
              </article>
            ))}
            {rulings.length === 0 && (
              <div className="p-8 text-center text-sm text-muted">
                No rulings matched &ldquo;{rulingQuery}&rdquo;. Try broader terms like &ldquo;pre-existing&rdquo;, &ldquo;surveyor&rdquo;, or &ldquo;delay&rdquo;.
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: CENTRAL, STATE (BY STATE SELECTOR), LIC & INDIA POST SCHEMES
         ===================================================================== */}
      {tab === "govt" && (
        <div className="space-y-5">
          <div className="bento-card rounded-[20px] bg-surface p-5 space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-sage" />
                <input
                  value={schemeQuery}
                  onChange={(e) => setSchemeQuery(e.target.value)}
                  placeholder="Search PM-JAY, PLI Santosh, Arogya Karnataka, LIC..."
                  className="field-input pl-10"
                />
              </div>
              <select
                value={schemeGroup}
                onChange={(e) => setSchemeGroup(e.target.value)}
                className="field-input"
              >
                <option value="all">All Public Pillars (Central + State + LIC + Post)</option>
                <option value="central_govt">Central Government Schemes</option>
                <option value="state_govt">State Government Insurance Schemes</option>
                <option value="lic_public">LIC Public &amp; Social-Security Schemes</option>
                <option value="india_post">India Post Insurance (PLI &amp; RPLI)</option>
              </select>
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="field-input"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="px-1 font-mono text-xs text-muted">
            Showing <strong className="text-ink">{schemes.length}</strong> verified public schemes
            {stateCode !== "all" ? ` tailored for state ${stateCode}` : ""}
          </div>

          <div className="editorial-feed divide-y divide-hairline">
            {schemes.map((s) => (
              <article key={s.scheme_id} className="editorial-row p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-sage/30 bg-sage/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-sage">
                        {String(s.scheme_group || "central_govt").replace("_", " ")}
                      </span>
                      {s.state_name && (
                        <span className="font-mono text-[10.5px] text-subtle">{s.state_name}</span>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-serif text-xl font-medium text-ink">{s.name}</h2>
                    <p className="mt-1 text-xs text-muted">{s.eligibility}</p>
                  </div>
                  <div className="text-right font-mono text-xs">
                    <div className="font-semibold text-ink">
                      {s.cover_amount_inr > 0
                        ? `Up to ${formatINR(s.cover_amount_inr)}`
                        : s.cover_note || "Comprehensive"}
                    </div>
                    <div className="text-sage">
                      {s.annual_premium_inr === 0
                        ? "₹0 / Free or Subsidized"
                        : `~${formatINR(s.annual_premium_inr)}/yr`}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid gap-3 text-xs md:grid-cols-2">
                  <div className="space-y-1">
                    <div className="editorial-eyebrow text-verdict-green">What Is Covered</div>
                    {(s.what_is_covered || []).map((w: string) => (
                      <div key={w} className="flex items-start gap-1.5 text-muted">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-green" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <div className="editorial-eyebrow text-verdict-amber">Honest Gaps &amp; Watchouts</div>
                    {(s.critical_gaps_and_watchouts || []).map((g: string) => (
                      <div key={g} className="flex items-start gap-1.5 text-muted">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
                        <span>{g}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs">
                  <span className="text-ink">
                    <strong className="text-sage">Smart Pairing Advice:</strong>{" "}
                    {s.smart_pairing_advice}
                  </span>
                  {s.official_portal && (
                    <a
                      href={s.official_portal}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      referrerPolicy="no-referrer"
                      className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-sage hover:underline"
                    >
                      Official Portal <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: C2 GRAPHRAG DISPUTE THINKING ENGINE (ZERO PREFILLED DATA!)
         ===================================================================== */}
      {tab === "think" && (
        <div className="space-y-5">
          <form onSubmit={runDisputeThink} className="paper-grain bento-card rounded-[22px] bg-surface p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <span className="editorial-eyebrow text-sage">
                  C2 GraphRAG Thinking Engine · Resolve Without Multi-Year Civil Courts
                </span>
                <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
                  Brief Your Situation → Audit Proofs, Insurer History &amp; Supreme Court Shield
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setThinkInsurer("");
                  setThinkAmount("");
                  setThinkYears("");
                  setThinkDays("");
                  setThinkSituation("");
                  setThinkWrong("");
                  setThinkProofs([]);
                  setThinkResult(null);
                  setThinkError("");
                }}
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3 py-1 text-[11px] text-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" /> Clear
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="editorial-eyebrow">Insurance Company *</label>
                <input
                  value={thinkInsurer}
                  onChange={(e) => setThinkInsurer(e.target.value)}
                  placeholder="e.g. Star Health, HDFC ERGO, ICICI Lombard, LIC"
                  className="field-input mt-1.5"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Policy Type</label>
                <select
                  value={thinkCategory}
                  onChange={(e) => setThinkCategory(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="health">Health</option>
                  <option value="motor">Motor / EV</option>
                  <option value="term_life">Term / Life</option>
                  <option value="home">Home</option>
                  <option value="travel">Travel</option>
                  <option value="jewellery">Jewellery</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Disputed Amount (₹) *</label>
                <input
                  type="number"
                  value={thinkAmount}
                  onChange={(e) => setThinkAmount(e.target.value)}
                  placeholder="e.g. 380000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Continuous Renewal Years</label>
                <input
                  type="number"
                  step={0.5}
                  value={thinkYears}
                  onChange={(e) => setThinkYears(e.target.value)}
                  placeholder="e.g. 6"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="editorial-eyebrow">1. What Happened? (Your Situation) *</label>
                <textarea
                  rows={3}
                  value={thinkSituation}
                  onChange={(e) => setThinkSituation(e.target.value)}
                  placeholder="Briefly describe the hospitalization, accident, or claim event (without sharing Aadhaar/PAN/mobile)..."
                  className="field-input mt-1.5"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">2. What Did the Insurer / TPA Do Wrong? *</label>
                <textarea
                  rows={3}
                  value={thinkWrong}
                  onChange={(e) => setThinkWrong(e.target.value)}
                  placeholder="e.g. Rejected cashless citing unrelated old BP checkup, slashed 40% citing reasonable & customary, or delayed discharge by 6 hours..."
                  className="field-input mt-1.5"
                />
              </div>
            </div>

            <div>
              <label className="editorial-eyebrow">3. Check Which Proofs You Currently Have</label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PROOF_OPTIONS.map((p) => (
                  <label
                    key={p.code}
                    className="flex items-center gap-2 rounded-xl border border-hairline bg-elevated px-3 py-2 text-xs text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={thinkProofs.includes(p.code)}
                      onChange={() => toggleProof(p.code)}
                      className="accent-sage"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {thinkError && (
              <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 px-4 py-2.5 text-xs font-medium text-verdict-red">
                {thinkError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="w-48">
                <label className="editorial-eyebrow">Days Since Rejection</label>
                <input
                  type="number"
                  value={thinkDays}
                  onChange={(e) => setThinkDays(e.target.value)}
                  placeholder="e.g. 14"
                  className="field-input mt-1 font-mono text-xs"
                />
              </div>
              <span className="wip-cta-ring">
                <button
                  type="submit"
                  disabled={thinkLoading}
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-xs font-semibold text-canvas"
                >
                  <BrainCircuit className="h-4 w-4 text-copper" />
                  {thinkLoading ? "Traversing Insurance Knowledge Graph..." : "Run Dispute Thinking Engine"}
                </button>
              </span>
            </div>
          </form>

          {/* GraphRAG Thinking Output */}
          {thinkResult && (
            <div className="wf-fade space-y-5">
              <div className="bento-card rounded-[22px] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
                  <div>
                    <span className="editorial-eyebrow text-sage">{thinkResult.engine}</span>
                    <h3 className="mt-1 font-serif text-2xl font-medium text-ink">
                      {thinkResult.case_strength_verdict}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(thinkResult.detected_issue_traps || []).map((t: string) => (
                        <span
                          key={t}
                          className="rounded-full border border-copper/40 bg-copper/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-copper"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl border border-sage/35 bg-sage/10 px-4 py-2 text-center">
                      <div className="font-mono text-2xl font-bold text-sage">
                        {thinkResult.case_strength_score_0_to_100}/100
                      </div>
                      <div className="font-mono text-[10px] uppercase text-muted">Case Strength</div>
                    </div>
                    <button
                      type="button"
                      onClick={sendToDrafter}
                      className="rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas"
                    >
                      Draft Escalation Notice →
                    </button>
                  </div>
                </div>

                {/* Fastest Zero-Court Justice Path */}
                <div>
                  <div className="editorial-eyebrow mb-2.5">
                    Fastest Zero-Court Justice Path (Avoid Years of Civil Litigation)
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {(thinkResult.fastest_zero_court_justice_path || []).map((st: any) => (
                      <div key={st.step} className="rounded-2xl border border-hairline bg-surface p-4">
                        <div className="flex items-center justify-between font-mono text-[10.5px] text-sage">
                          <span>STAGE 0{st.step}</span>
                          <span>{st.cost_inr === 0 ? "₹0 FREE" : formatINR(st.cost_inr)}</span>
                        </div>
                        <div className="mt-1 font-semibold text-sm text-ink">{st.stage}</div>
                        <div className="font-mono text-[11px] text-copper">{st.timeline}</div>
                        <p className="mt-2 text-xs leading-relaxed text-muted">{st.why_no_court}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Insurer Historical Pattern + Missing Proofs */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">Insurer Past Pattern &amp; Litigation Check</div>
                    {thinkResult.insurer_historical_pattern?.metrics_snapshot ? (
                      <div className="mt-2 space-y-2 text-xs">
                        <p className="font-semibold text-ink">
                          {thinkResult.insurer_historical_pattern.insurer_display_name} ·{" "}
                          {thinkResult.insurer_historical_pattern.metrics_snapshot.trust_tier}
                        </p>
                        <div className="font-mono text-[11px] text-muted">
                          Amount Settled:{" "}
                          {thinkResult.insurer_historical_pattern.metrics_snapshot.amount_settlement_ratio_pct}% ·
                          Complaints/10k:{" "}
                          {thinkResult.insurer_historical_pattern.metrics_snapshot.complaints_per_10k_claims}
                        </div>
                        {thinkResult.insurer_historical_pattern.matching_past_denial_patterns?.length > 0 && (
                          <div className="rounded-xl border border-verdict-amber/30 bg-verdict-amber/10 p-2.5 text-ink">
                            <strong>Historical Pattern Confirmed:</strong>{" "}
                            {thinkResult.insurer_historical_pattern.matching_past_denial_patterns
                              .map((x: any) => x.irdai_pattern)
                              .join(" · ")}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted">
                        Standard IRDAI statutory rules apply even when insurer is outside our core NL-37 top-26 alias table.
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">
                      Proof Audit ({thinkResult.proof_audit?.proofs_confirmed_count}/
                      {thinkResult.proof_audit?.total_essential_proofs} Ready)
                    </div>
                    {thinkResult.proof_audit?.missing_proofs_to_collect_immediately?.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs text-muted">
                        {thinkResult.proof_audit.missing_proofs_to_collect_immediately.map(
                          (m: any) => (
                            <li key={m.code} className="flex items-start gap-1.5">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
                              <span>Collect: {m.label}</span>
                            </li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs font-medium text-verdict-green">
                        All 5 essential documentary proofs confirmed—ready to file GRO / Bima Bharosa immediately!
                      </p>
                    )}
                  </div>
                </div>

                {/* Matched Precedents from GraphRAG */}
                {thinkResult.matched_court_precedents?.length > 0 && (
                  <div>
                    <div className="editorial-eyebrow mb-2">
                      Matched Supreme Court / High Court / NCDRC Precedents (From Knowledge Graph)
                    </div>
                    <div className="editorial-feed divide-y divide-hairline">
                      {thinkResult.matched_court_precedents.map((r: any) => (
                        <div key={r.ruling_id} className="p-4">
                          <div className="font-serif text-lg font-medium text-ink">
                            {r.case_name}{" "}
                            <span className="font-mono text-[11px] text-sage">
                              ({r.court}, {r.year})
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">{r.holding_plain_english}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 4: 3-TIER DISPUTE ESCALATION DRAFTER (CLEAN BLANK INPUTS — A3)
         ===================================================================== */}
      {tab === "dispute" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-5">
            <span className="editorial-eyebrow">Enter Your Dispute Details (Zero PII Stored)</span>
            <div>
              <label className="editorial-eyebrow">Insurance Company *</label>
              <input
                value={insurerName}
                onChange={(e) => setInsurerName(e.target.value)}
                placeholder="e.g. HDFC ERGO / Star Health / ICICI Lombard"
                className="field-input mt-1.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="editorial-eyebrow">Claim Amount (₹) *</label>
                <input
                  type="number"
                  value={claimAmountStr}
                  onChange={(e) => setClaimAmountStr(e.target.value)}
                  placeholder="e.g. 320000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Discharge Delay (Hours)</label>
                <input
                  type="number"
                  value={delayHoursStr}
                  onChange={(e) => setDelayHoursStr(e.target.value)}
                  placeholder="e.g. 5 (0 if N/A)"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="editorial-eyebrow">Escalation Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as any)}
                className="field-input mt-1.5"
              >
                <option value="tier1_gro">Tier 1 — Insurer GRO (14-Day SLA)</option>
                <option value="tier2_bima_bharosa">Tier 2 — IRDAI Bima Bharosa (155255)</option>
                <option value="tier3_ombudsman">Tier 3 — Free Binding Ombudsman (≤ ₹50L)</option>
              </select>
            </div>
            <div>
              <label className="editorial-eyebrow">Reason Cited by Insurer / TPA *</label>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Paste the rejection or deduction reason from your insurer letter..."
                className="field-input mt-1.5"
              />
            </div>
          </div>

          <div className="bento-card flex flex-col justify-between rounded-[20px] p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <span className="editorial-eyebrow">Generated Clause-Cited Statutory Notice</span>
              {drafterReady && (
                <button
                  onClick={copyLetter}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-canvas"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-copper" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied!" : "Copy Draft"}
                </button>
              )}
            </div>
            {!drafterReady ? (
              <div className="my-auto py-12 text-center">
                <FileWarning className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  Fill insurer name, claim amount, and rejection reason on the left to generate your legal notice.
                </p>
              </div>
            ) : (
              <pre className="mt-4 whitespace-pre-wrap rounded-2xl border border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed text-ink">
                {generatedLetter}
              </pre>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: MARKET PULSE & TAB 6: IRDAI PROCESS PLAYBOOKS
         ===================================================================== */}
      {tab === "pulse" && (
        <div className="editorial-feed divide-y divide-hairline">
          {BUNDLED_DATA.marketPulse.map((u) => (
            <article key={u.id} className="editorial-row p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-sage/30 bg-sage/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-sage">
                  {u.impact_badge} · {u.regulator}
                </span>
                <span className="font-mono text-[10.5px] text-subtle">
                  Effective {u.effective_date}
                </span>
              </div>
              <h2 className="mt-2 font-serif text-xl font-medium text-ink">{u.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{u.summary}</p>
              <div className="mt-3 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs text-ink">
                <strong className="text-sage">What to do:</strong> {u.action_for_consumer}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "guides" && (
        <div className="editorial-feed divide-y divide-hairline">
          {BUNDLED_DATA.guides.map((g) => (
            <article key={g.slug} className="editorial-row p-5">
              <span className="editorial-eyebrow text-sage">
                {g.category} Playbook · ~{g.estimated_minutes} min
              </span>
              <h2 className="mt-1 font-serif text-xl font-medium text-ink">{g.title}</h2>
              <p className="mt-1 text-xs text-muted">{g.legal_anchor}</p>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-ink">
                {g.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
