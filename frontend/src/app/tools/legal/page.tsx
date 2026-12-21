"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Scale,
  Newspaper,
  FileWarning,
  BookOpen,
  Copy,
  Check,
  Search,
  Flame,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Info,
  X,
  ExternalLink,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { BUNDLED_DATA, runDisputeThinkingAPI } from "@/lib/api";
import { formatINR } from "@/lib/localPrivacy";

type LegalTab = "rulings" | "think" | "dispute" | "pulse" | "guides";

const HOT_RULING_CHIPS = [
  { label: "Pre-existing disease", labelHi: "पुरानी बीमारी (PED)", query: "pre-existing" },
  { label: "Hidden exclusion", labelHi: "छिपी शर्तें", query: "hidden exclusion" },
  { label: "Delayed intimation", labelHi: "सूचना में देरी", query: "delayed intimation" },
  { label: "Discharge voucher", labelHi: "डिस्चार्ज वाउचर", query: "discharge voucher" },
  { label: "Surveyor report", labelHi: "सर्वेयर रिपोर्ट", query: "surveyor report" },
  { label: "Robotic surgery", labelHi: "रोबोटिक सर्जरी", query: "robotic surgery" },
  { label: "Death claim burden", labelHi: "डेथ क्लेम प्रमाण", query: "death claim burden" },
];

const PROOF_OPTIONS = [
  {
    code: "policy_copy_cis",
    label: "Policy Schedule & Customer Information Sheet (CIS)",
    labelHi: "पॉलिसी शेड्यूल और कस्टमर इंफ़ॉर्मेशन शीट (CIS)",
  },
  {
    code: "rejection_letter",
    label: "Written Rejection / Partial Deduction Letter",
    labelHi: "लिखित क्लेम अस्वीकृति या कटौती पत्र",
  },
  {
    code: "bills_and_records",
    label: "Hospital Final Bill + Discharge Summary / Surveyor Report",
    labelHi: "अस्पताल का अंतिम बिल + डिस्चार्ज समरी / सर्वेयर रिपोर्ट",
  },
  {
    code: "written_communication",
    label: "Email / Portal Escalation Trail with Dates",
    labelHi: "तारीखों सहित ईमेल या पोर्टल शिकायत रिकॉर्ड",
  },
  {
    code: "proposal_form",
    label: "Signed Proposal Form / Continuity Renewal Copies",
    labelHi: "हस्ताक्षरित प्रपोज़ल फ़ॉर्म / पिछली रिन्यूअल कॉपियाँ",
  },
];

function normalizeSearchText(str: string): string {
  return str.toLowerCase().replace(/[-_/.,()]+/g, " ").replace(/\s+/g, " ").trim();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function LegalHubPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { airGappedMode, pushHistory, lang, t } = useAppShell();

  const rawTabParam = searchParams?.get("tab") || "rulings";
  const initialTab: LegalTab = ["rulings", "think", "dispute", "pulse", "guides"].includes(
    rawTabParam
  )
    ? (rawTabParam as LegalTab)
    : "rulings";

  const [tab, setTab] = useState<LegalTab>(initialTab);

  // Redirect legacy ?tab=govt bookmarks directly to the new dedicated Public Schemes engine
  useEffect(() => {
    if (rawTabParam === "govt") {
      router.replace("/tools/schemes");
      return;
    }
    if (["rulings", "think", "dispute", "pulse", "guides"].includes(rawTabParam)) {
      setTab(rawTabParam as LegalTab);
    }
  }, [rawTabParam, router]);

  // 1. Court Rulings Filters — Hottest Landmark Rulings ON by default!
  const [rulingQuery, setRulingQuery] = useState("");
  const [rulingCat, setRulingCat] = useState("all");
  const [rulingCourt, setRulingCourt] = useState("all");
  const [hotOnly, setHotOnly] = useState(true);

  // 2. Claim Dispute Analyzer State (Zero Prefilled Inputs)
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

  // 3. 3-Tier Dispute Escalation Drafter State (Zero Prefilled Inputs)
  const [insurerName, setInsurerName] = useState("");
  const [claimAmountStr, setClaimAmountStr] = useState("");
  const [tier, setTier] = useState<"tier1_gro" | "tier2_bima_bharosa" | "tier3_ombudsman">(
    "tier1_gro"
  );
  const [delayHoursStr, setDelayHoursStr] = useState("");
  const [reason, setReason] = useState("");
  const [copied, setCopied] = useState(false);

  // Instant, deterministic, zero-race-condition Court Rulings filtering
  const filteredRulings = useMemo(() => {
    const tokens = normalizeSearchText(rulingQuery).split(" ").filter(Boolean);
    return (BUNDLED_DATA.rulings as any[]).filter((r) => {
      if (hotOnly && !r.is_hot) return false;
      if (rulingCat !== "all" && !(r.categories || []).includes(rulingCat)) {
        return false;
      }
      if (rulingCourt !== "all") {
        const c = (r.court || "").toLowerCase();
        if (rulingCourt === "supreme_court" && !c.includes("supreme court")) return false;
        if (rulingCourt === "high_court" && !c.includes("high court")) return false;
        if (rulingCourt === "ncdrc" && !c.includes("ncdrc")) return false;
        if (
          rulingCourt === "ombudsman" &&
          !c.includes("ombudsman") &&
          !c.includes("irdai") &&
          !c.includes("lokpal")
        ) {
          return false;
        }
      }
      if (tokens.length > 0) {
        const hay = normalizeSearchText(
          `${r.case_name} ${r.court} ${r.year} ${r.citation_ref || ""} ${
            r.holding_plain_english || ""
          } ${r.how_to_use_in_dispute || ""} ${(r.topic_tags || []).join(" ")} ${(
            r.trap_codes || []
          ).join(" ")} ${(r.insurers_named || []).join(" ")}`
        );
        return tokens.every((tok) => hay.includes(tok));
      }
      return true;
    });
  }, [rulingQuery, rulingCat, rulingCourt, hotOnly]);

  const toggleProof = (code: string) => {
    setThinkProofs((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  };

  const runDisputeThink = async (e: React.FormEvent) => {
    e.preventDefault();
    setThinkError("");
    const amt = Number(thinkAmount);
    const yrs = thinkYears.trim() === "" ? 1 : Number(thinkYears);
    const days = thinkDays.trim() === "" ? 10 : Number(thinkDays);

    if (!thinkInsurer.trim() || thinkInsurer.trim().length < 2) {
      setThinkError(
        lang === "hi"
          ? "कृपया बीमा कंपनी का नाम लिखें।"
          : "Please enter the insurance company name."
      );
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setThinkError(
        lang === "hi"
          ? "विवादित क्लेम राशि ₹0 से अधिक होनी चाहिए (कोई ऋणात्मक संख्या नहीं)।"
          : "Disputed claim amount must be a positive number greater than ₹0."
      );
      return;
    }
    if (!Number.isFinite(yrs) || yrs < 0 || !Number.isFinite(days) || days < 0) {
      setThinkError(
        lang === "hi"
          ? "रिन्यूअल वर्ष और दिन 0 या उससे अधिक होने चाहिए।"
          : "Continuous renewal years and days since rejection cannot be negative."
      );
      return;
    }
    if (thinkSituation.trim().length < 15 || thinkWrong.trim().length < 10) {
      setThinkError(
        lang === "hi"
          ? "कृपया क्या हुआ (कम से कम 15 अक्षर) और कंपनी ने क्या गलत किया (कम से कम 10 अक्षर) संक्षेप में लिखें।"
          : "Please describe what happened (15+ chars) and what the insurer did wrong (10+ chars)."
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
        policy_years_continuous: yrs,
        days_since_rejection: Math.round(days),
      },
      airGappedMode
    );
    setThinkResult(data);
    setThinkLoading(false);
    pushHistory(`Dispute Check · ${thinkInsurer.trim()}`, "/tools/legal?tab=think");
  };

  const sendToDrafter = () => {
    setInsurerName(thinkInsurer);
    setClaimAmountStr(thinkAmount);
    setReason(`${thinkSituation} — Insurer action: ${thinkWrong}`);
    setTab("dispute");
  };

  // Drafter letter builder with strict positive amount validation
  const claimAmount = Number(claimAmountStr || 0);
  const delayHours = Math.max(0, Number(delayHoursStr || 0));
  const drafterReady =
    insurerName.trim().length >= 2 &&
    Number.isFinite(claimAmount) &&
    claimAmount > 0 &&
    reason.trim().length >= 10;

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

  const tabItems: { k: LegalTab; l: string; i: React.ElementType }[] = [
    { k: "rulings", l: t.legal.tabRulings, i: Scale },
    { k: "think", l: t.legal.tabThink, i: ShieldCheck },
    { k: "dispute", l: t.legal.tabDrafter, i: FileWarning },
    { k: "pulse", l: t.legal.tabPulse, i: Newspaper },
    { k: "guides", l: t.legal.tabGuides, i: BookOpen },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Clean Single-Focus Header (Public Schemes is already in top nav & sidebar) */}
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">{t.legal.eyebrow}</span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.legal.title}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{t.legal.sub}</p>
      </div>

      {/* Navigation Tabs — Clean Single-Row Horizontal Scroll on Mobile, Wrapped on Desktop */}
      <div className="relative">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 pr-6 sm:flex-wrap sm:overflow-visible sm:pr-0">
          {tabItems.map((item) => {
            const Icon = item.i;
            const active = tab === item.k;
            return (
              <button
                key={item.k}
                type="button"
                onClick={() => setTab(item.k)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                    : "border-sage/30 bg-sage/[0.06] text-sage hover:bg-sage/15"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"}`} />
                {item.l}
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent sm:hidden"
        />
      </div>

      {/* =====================================================================
          TAB 1: COURT RULINGS (Hottest Landmark Rulings ON by Default!)
         ===================================================================== */}
      {tab === "rulings" && (
        <div className="space-y-5">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-5">
            {/* Row 1: Full-width clean search box + dedicated 2-col filter row so selects never clip */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
                <input
                  type="text"
                  value={rulingQuery}
                  onChange={(e) => setRulingQuery(e.target.value)}
                  placeholder={t.legal.searchPlaceholder}
                  className="field-input search-input pr-9"
                  aria-label={t.legal.searchPlaceholder}
                />
                {rulingQuery && (
                  <button
                    type="button"
                    onClick={() => setRulingQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-hoverwash hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={rulingCourt}
                  onChange={(e) => setRulingCourt(e.target.value)}
                  className="field-input"
                  aria-label={t.legal.allCourts}
                >
                  <option value="all">{t.legal.allCourts}</option>
                  <option value="supreme_court">
                    {lang === "hi" ? "भारत का सर्वोच्च न्यायालय" : "Supreme Court of India"}
                  </option>
                  <option value="high_court">{lang === "hi" ? "उच्च न्यायालय" : "High Courts"}</option>
                  <option value="ncdrc">NCDRC</option>
                  <option value="ombudsman">
                    {lang === "hi" ? "IRDAI / बीमा लोकपाल" : "IRDAI / Ombudsman"}
                  </option>
                </select>

                <select
                  value={rulingCat}
                  onChange={(e) => setRulingCat(e.target.value)}
                  className="field-input"
                  aria-label={t.legal.allCategories}
                >
                  <option value="all">{t.legal.allCategories}</option>
                  <option value="health">{t.nav.catHealth}</option>
                  <option value="motor">{t.nav.catMotor}</option>
                  <option value="term_life">{t.nav.catTerm}</option>
                  <option value="home">{t.nav.catHome}</option>
                  <option value="travel">{t.nav.catTravel}</option>
                  <option value="jewellery">{t.nav.catJewellery}</option>
                </select>
              </div>
            </div>

            {/* Row 2: Hottest Landmark Rulings Toggle (Clean active/inactive state — no ON/OFF badge inside) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <button
                type="button"
                onClick={() => setHotOnly((v) => !v)}
                aria-pressed={hotOnly}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  hotOnly
                    ? "border-copper bg-copper/15 text-copper shadow-specular"
                    : "border-hairline bg-elevated text-muted hover:border-sage/40 hover:text-ink"
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>{t.legal.hottestBtn}</span>
              </button>

              {(rulingQuery || rulingCourt !== "all" || rulingCat !== "all" || !hotOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setRulingQuery("");
                    setRulingCourt("all");
                    setRulingCat("all");
                    setHotOnly(true);
                  }}
                  className="text-xs font-semibold text-verdict-red hover:underline"
                >
                  {lang === "hi" ? "फ़िल्टर रीसेट करें" : "Reset Filters"}
                </button>
              )}
            </div>

            {/* Row 3: Popular Searches on its own clean dedicated line */}
            <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3.5">
              <span className="editorial-eyebrow mr-1 shrink-0">{t.legal.popularSearches}</span>
              {HOT_RULING_CHIPS.map((chip) => {
                const chipActive =
                  normalizeSearchText(rulingQuery) === normalizeSearchText(chip.query);
                return (
                  <button
                    key={chip.query}
                    type="button"
                    onClick={() => setRulingQuery(chipActive ? "" : chip.query)}
                    className={`rounded-full border px-3 py-1.5 text-xs leading-none transition ${
                      chipActive
                        ? "border-sage bg-sage/15 font-semibold text-sage"
                        : "border-hairline bg-elevated text-muted hover:border-sage/50 hover:text-sage"
                    }`}
                  >
                    {lang === "hi" ? chip.labelHi : chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean Results Summary */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 font-mono text-xs text-muted">
            <span>
              <strong className="text-ink">{filteredRulings.length}</strong> {t.legal.showingRulings}
              {hotOnly
                ? lang === "hi"
                  ? " (सबसे प्रमुख ऐतिहासिक फैसले)"
                  : " (Hottest Landmark Rulings)"
                : lang === "hi"
                ? " (सभी न्यायालय)"
                : " (All Rulings)"}
            </span>
            {hotOnly && (
              <button
                type="button"
                onClick={() => setHotOnly(false)}
                className="font-sans text-xs font-semibold text-sage hover:underline"
              >
                {lang === "hi"
                  ? `सभी ${BUNDLED_DATA.rulings.length} फैसले देखें →`
                  : `View all ${BUNDLED_DATA.rulings.length} rulings →`}
              </button>
            )}
          </div>

          <div className="editorial-feed divide-y divide-hairline">
            {filteredRulings.map((r) => (
              <article key={r.ruling_id} className="editorial-row p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.is_hot && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-copper/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-copper">
                          <Flame className="h-3 w-3" />{" "}
                          {lang === "hi" ? "प्रमुख ऐतिहासिक फैसला" : "LANDMARK RULING"}
                        </span>
                      )}
                      <span className="font-mono text-[11px] uppercase tracking-wider text-sage">
                        {r.court} · {r.year}
                      </span>
                      {r.citation_ref && (
                        <span className="font-mono text-[11px] text-subtle">{r.citation_ref}</span>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-serif text-xl font-medium text-ink">{r.case_name}</h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                      r.stance === "policyholder_protection"
                        ? "bg-verdict-green/15 text-verdict-green"
                        : "bg-verdict-amber/15 text-verdict-amber"
                    }`}
                  >
                    {r.stance === "policyholder_protection"
                      ? t.legal.shieldBadge
                      : t.legal.warningBadge}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{r.holding_plain_english}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs text-ink">
                  <div className="min-w-0 flex-1">
                    <strong className="text-sage">{t.legal.howToCite}</strong> {r.how_to_use_in_dispute}
                  </div>
                  <a
                    href={
                      r.source_url ||
                      `https://indiankanoon.org/search/?formInput=${encodeURIComponent(
                        `${r.case_name} ${r.citation_ref || ""}`
                      )}`
                    }
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    referrerPolicy="no-referrer"
                    className="btn-secondary-sm shrink-0 whitespace-nowrap"
                  >
                    {lang === "hi" ? "पूरा फैसला / स्रोत पढ़ें" : "Read Full Judgment / Source"}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              </article>
            ))}

            {filteredRulings.length === 0 && (
              <div className="p-10 text-center text-sm text-muted">
                <p>
                  {lang === "hi"
                    ? `"${rulingQuery || rulingCourt}" के लिए वर्तमान फ़िल्टर में कोई फैसला नहीं मिला।`
                    : `No rulings matched your current filter${rulingQuery ? ` for "${rulingQuery}"` : ""}.`}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  {hotOnly && (
                    <button
                      type="button"
                      onClick={() => setHotOnly(false)}
                      className="rounded-full border border-sage/40 bg-sage/10 px-4 py-1.5 text-xs font-semibold text-sage"
                    >
                      {lang === "hi" ? "सभी फैसले शामिल करें" : "Include All Non-Hot Rulings"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRulingQuery("");
                      setRulingCourt("all");
                      setRulingCat("all");
                      setHotOnly(false);
                    }}
                    className="rounded-full border border-hairline bg-elevated px-4 py-1.5 text-xs font-semibold text-ink"
                  >
                    {lang === "hi" ? "सभी फ़िल्टर हटाएं" : "Show All Rulings"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: CLAIM DISPUTE ANALYZER (Zero Tech / GraphRAG Jargon!)
         ===================================================================== */}
      {tab === "think" && (
        <div className="space-y-5">
          <form
            onSubmit={runDisputeThink}
            className="paper-grain bento-card space-y-4 rounded-[22px] bg-surface p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <span className="editorial-eyebrow text-sage">{t.legal.tabThink}</span>
                <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
                  {t.legal.thinkTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">{t.legal.thinkSub}</p>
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
                className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3 py-1.5 text-xs text-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" /> {lang === "hi" ? "साफ़ करें" : "Clear"}
              </button>
            </div>

            <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="form-field lg:col-span-2">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "बीमा कंपनी का नाम *" : "Insurance Company *"}
                </label>
                <input
                  value={thinkInsurer}
                  onChange={(e) => setThinkInsurer(e.target.value)}
                  placeholder="e.g. Star Health, HDFC ERGO, ICICI Lombard, LIC"
                  className="field-input"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पॉलिसी का प्रकार" : "Policy Type"}
                </label>
                <select
                  value={thinkCategory}
                  onChange={(e) => setThinkCategory(e.target.value)}
                  className="field-input"
                >
                  <option value="health">{t.nav.catHealth}</option>
                  <option value="motor">{t.nav.catMotor}</option>
                  <option value="term_life">{t.nav.catTerm}</option>
                  <option value="home">{t.nav.catHome}</option>
                  <option value="travel">{t.nav.catTravel}</option>
                  <option value="jewellery">{t.nav.catJewellery}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "विवादित राशि (₹) *" : "Disputed Amount (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={thinkAmount}
                  onChange={(e) => setThinkAmount(e.target.value)}
                  placeholder="e.g. 380000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लगातार रिन्यूअल वर्ष" : "Continuous Renewal Years"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={thinkYears}
                  onChange={(e) => setThinkYears(e.target.value)}
                  placeholder="e.g. 6"
                  className="field-input font-mono"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "1. क्या हुआ? (आपकी स्थिति)\u00A0*" : "1. What Happened? (Situation)\u00A0*"}
                </label>
                <textarea
                  rows={4}
                  value={thinkSituation}
                  onChange={(e) => setThinkSituation(e.target.value)}
                  placeholder={
                    lang === "hi"
                      ? "अस्पताल भर्ती या क्लेम घटना संक्षेप में लिखें (आधार/पैन/फ़ोन न लिखें)..."
                      : "Briefly describe the claim event (without Aadhaar/PAN/mobile)..."
                  }
                  className="field-input"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi"
                    ? "2. बीमा कंपनी / TPA ने क्या गलत किया?\u00A0*"
                    : "2. What Did the Insurer / TPA Do Wrong?\u00A0*"}
                </label>
                <textarea
                  rows={4}
                  value={thinkWrong}
                  onChange={(e) => setThinkWrong(e.target.value)}
                  placeholder={
                    lang === "hi"
                      ? "जैसे: कैशलेस रोका, मनमानी कटौती की, या डिस्चार्ज 6 घंटे टाला..."
                      : "e.g. Rejected cashless citing old BP, slashed 40%, or delayed discharge..."
                  }
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <label className="editorial-eyebrow">
                {lang === "hi"
                  ? "3. आपके पास कौन से दस्तावेज़ / सबूत उपलब्ध हैं?"
                  : "3. Check Which Proofs You Currently Have"}
              </label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {PROOF_OPTIONS.map((p) => (
                  <label
                    key={p.code}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-hairline bg-elevated px-3 py-2.5 text-xs text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={thinkProofs.includes(p.code)}
                      onChange={() => toggleProof(p.code)}
                      className="accent-sage"
                    />
                    <span>{lang === "hi" ? p.labelHi : p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {thinkError && (
              <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 px-4 py-2.5 text-xs font-medium text-verdict-red">
                {thinkError}
              </div>
            )}

            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="form-field w-52">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अस्वीकृति के कितने दिन हुए?" : "Days Since Rejection"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={thinkDays}
                  onChange={(e) => setThinkDays(e.target.value)}
                  placeholder="e.g. 14"
                  className="field-input font-mono text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={thinkLoading}
                className="btn-primary text-xs sm:text-sm"
              >
                <ShieldCheck className="h-4 w-4" />
                {thinkLoading ? t.legal.thinkRunning : t.legal.thinkBtn}
              </button>
            </div>
          </form>

          {/* Clean Consumer Resolution Output */}
          {thinkResult && (
            <div className="wf-fade space-y-5">
              <div className="bento-card space-y-5 rounded-[22px] p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
                  <div>
                    <span className="editorial-eyebrow text-sage">
                      {lang === "hi" ? "क्लेम विवाद मूल्यांकन" : "Claim Dispute Assessment"}
                    </span>
                    <h3 className="mt-1 font-serif text-2xl font-medium text-ink">
                      {thinkResult.case_strength_verdict}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(thinkResult.detected_issue_traps || []).map((trap: string) => (
                        <span
                          key={trap}
                          className="rounded-full border border-copper/40 bg-copper/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-copper"
                        >
                          {trap.replace(/_/g, " ")}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="rounded-2xl border border-sage/35 bg-sage/10 px-4 py-2 text-center">
                      <div className="font-mono text-2xl font-bold text-sage">
                        {thinkResult.case_strength_score_0_to_100}/100
                      </div>
                      <div className="font-mono text-[10px] uppercase text-muted">
                        {lang === "hi" ? "केस मजबूती" : "Case Strength"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={sendToDrafter}
                      className="btn-primary-sm"
                    >
                      {lang === "hi" ? "शिकायत पत्र बनाएं →" : "Draft Escalation Notice →"}
                    </button>
                  </div>
                </div>

                {/* Fastest Free Statutory Resolution Path */}
                <div>
                  <div className="editorial-eyebrow mb-2.5">
                    {lang === "hi"
                      ? "बिना सालों कोर्ट जाए सबसे तेज़ मुफ़्त समाधान रास्ता"
                      : "Fastest Free Statutory Path (Avoid Years in Civil Court)"}
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    {(thinkResult.fastest_zero_court_justice_path || []).map((st: any) => (
                      <div key={st.step} className="rounded-2xl border border-hairline bg-surface p-4">
                        <div className="flex items-center justify-between font-mono text-[10.5px] text-sage">
                          <span>
                            {lang === "hi" ? `चरण 0${st.step}` : `STAGE 0${st.step}`}
                          </span>
                          <span>
                            {st.cost_inr === 0
                              ? lang === "hi"
                                ? "₹0 मुफ़्त"
                                : "₹0 FREE"
                              : formatINR(st.cost_inr)}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-ink">{st.stage}</div>
                        <div className="font-mono text-[11px] text-copper">{st.timeline}</div>
                        <p className="mt-2 text-xs leading-relaxed text-muted">{st.why_no_court}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Insurer Historical Pattern + Missing Proofs */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">
                      {lang === "hi"
                        ? "कंपनी का पिछला रिकॉर्ड व शिकायत इतिहास"
                        : "Insurer Past Record & Pattern Check"}
                    </div>
                    {thinkResult.insurer_historical_pattern?.metrics_snapshot ? (
                      <div className="mt-2 space-y-2 text-xs">
                        <p className="font-semibold text-ink">
                          {thinkResult.insurer_historical_pattern.insurer_display_name} ·{" "}
                          {thinkResult.insurer_historical_pattern.metrics_snapshot.trust_tier}
                        </p>
                        <div className="font-mono text-[11px] text-muted">
                          {lang === "hi" ? "असली भुगतान:" : "Amount Paid:"}{" "}
                          {
                            thinkResult.insurer_historical_pattern.metrics_snapshot
                              .amount_settlement_ratio_pct
                          }
                          % · {lang === "hi" ? "शिकायतें/10k:" : "Complaints/10k:"}{" "}
                          {
                            thinkResult.insurer_historical_pattern.metrics_snapshot
                              .complaints_per_10k_claims
                          }
                        </div>
                        {thinkResult.insurer_historical_pattern.matching_past_denial_patterns
                          ?.length > 0 && (
                          <div className="rounded-xl border border-verdict-amber/30 bg-verdict-amber/10 p-2.5 text-ink">
                            <strong>
                              {lang === "hi" ? "पिछला पैटर्न मिला:" : "Past Pattern Noted:"}
                            </strong>{" "}
                            {thinkResult.insurer_historical_pattern.matching_past_denial_patterns
                              .map((x: any) => x.irdai_pattern)
                              .join(" · ")}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted">
                        {lang === "hi"
                          ? "सभी IRDAI पंजीकृत भारतीय बीमा कंपनियों पर यही बाध्यकारी नियम और लोकपाल अधिकार लागू होते हैं।"
                          : "Binding IRDAI statutory rules and Insurance Ombudsman protections apply uniformly across every licensed Indian insurer."}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">
                      {lang === "hi" ? "दस्तावेज़ जांच" : "Proof Checklist"} (
                      {thinkResult.proof_audit?.proofs_confirmed_count}/
                      {thinkResult.proof_audit?.total_essential_proofs}{" "}
                      {lang === "hi" ? "तैयार" : "Ready"})
                    </div>
                    {thinkResult.proof_audit?.missing_proofs_to_collect_immediately?.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 text-xs text-muted">
                        {thinkResult.proof_audit.missing_proofs_to_collect_immediately.map(
                          (m: any) => (
                            <li key={m.code} className="flex items-start gap-1.5">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
                              <span>
                                {lang === "hi" ? "जुटायें:" : "Collect:"} {m.label}
                              </span>
                            </li>
                          )
                        )}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs font-medium text-verdict-green">
                        {lang === "hi"
                          ? "सभी 5 ज़रूरी दस्तावेज़ तैयार हैं—आप तुरंत GRO / बीमा भरोसा में शिकायत दर्ज कर सकते हैं!"
                          : "All 5 essential documentary proofs confirmed—ready to file with GRO / Bima Bharosa right away."}
                      </p>
                    )}
                  </div>
                </div>

                {/* Matching Court Precedents */}
                {thinkResult.matched_court_precedents?.length > 0 && (
                  <div>
                    <div className="editorial-eyebrow mb-2">
                      {lang === "hi"
                        ? "आपके मामले से जुड़े प्रमुख अदालती फैसले"
                        : "Matching Supreme Court, High Court & Consumer Commission Rulings"}
                    </div>
                    <div className="editorial-feed divide-y divide-hairline">
                      {thinkResult.matched_court_precedents.map((r: any) => (
                        <div key={r.ruling_id} className="p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-serif text-lg font-medium text-ink">
                              {r.case_name}{" "}
                              <span className="font-mono text-[11px] text-sage">
                                ({r.court}, {r.year})
                              </span>
                            </div>
                            <a
                              href={
                                r.source_url ||
                                `https://indiankanoon.org/search/?formInput=${encodeURIComponent(
                                  `${r.case_name} ${r.citation_ref || ""}`
                                )}`
                              }
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              referrerPolicy="no-referrer"
                              className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-sage hover:underline"
                            >
                              {lang === "hi" ? "पूरा फैसला पढ़ें" : "Read Full Judgment"}{" "}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-muted">
                            {r.holding_plain_english}
                          </p>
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
          TAB 3: 3-TIER DISPUTE ESCALATION DRAFTER
         ===================================================================== */}
      {tab === "dispute" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-4 sm:p-6 lg:col-span-5">
            <span className="editorial-eyebrow">{t.legal.drafterTitle}</span>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "बीमा कंपनी\u00A0*" : "Insurance Company\u00A0*"}
              </label>
              <input
                value={insurerName}
                onChange={(e) => setInsurerName(e.target.value)}
                placeholder="e.g. HDFC ERGO, Star Health, LIC"
                className="field-input"
              />
            </div>
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "क्लेम राशि (₹)\u00A0*" : "Claim Amount (₹)\u00A0*"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={claimAmountStr}
                  onChange={(e) => setClaimAmountStr(e.target.value)}
                  placeholder="e.g. 320000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "डिस्चार्ज देरी (घंटे)" : "Discharge Delay (Hours)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={delayHoursStr}
                  onChange={(e) => setDelayHoursStr(e.target.value)}
                  placeholder="e.g. 5 (or 0)"
                  className="field-input font-mono"
                />
              </div>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "शिकायत स्तर चुनें" : "Escalation Tier"}
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as any)}
                className="field-input"
              >
                <option value="tier1_gro">
                  {lang === "hi"
                    ? "स्तर 1 — कंपनी GRO (14 दिन समय-सीमा)"
                    : "Tier 1 — Insurer GRO (14-Day SLA)"}
                </option>
                <option value="tier2_bima_bharosa">
                  {lang === "hi"
                    ? "स्तर 2 — IRDAI बीमा भरोसा (155255)"
                    : "Tier 2 — IRDAI Bima Bharosa (155255)"}
                </option>
                <option value="tier3_ombudsman">
                  {lang === "hi"
                    ? "स्तर 3 — मुफ़्त बाध्यकारी बीमा लोकपाल (≤ ₹50L)"
                    : "Tier 3 — Free Binding Ombudsman (≤ ₹50L)"}
                </option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "कंपनी / TPA द्वारा दिया गया कारण *" : "Reason Cited by Insurer / TPA *"}
              </label>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "बीमा कंपनी के अस्वीकृति या कटौती पत्र में लिखा कारण यहाँ पेस्ट करें..."
                    : "Paste the rejection or deduction reason from your insurer letter..."
                }
                className="field-input"
              />
            </div>
          </div>

          <div className="bento-card flex flex-col justify-between rounded-[20px] p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <span className="editorial-eyebrow">{t.legal.draftNoticeTitle}</span>
              {drafterReady && (
                <button
                  type="button"
                  onClick={copyLetter}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-canvas"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-copper" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? t.legal.copied : t.legal.copyDraft}
                </button>
              )}
            </div>
            {!drafterReady ? (
              <div className="my-auto py-12 text-center">
                <FileWarning className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "अपना शिकायत पत्र तैयार करने के लिए बाईं ओर कंपनी का नाम, क्लेम राशि (> ₹0) और कारण भरें।"
                    : "Fill insurer name, positive claim amount, and rejection reason on the left to generate your notice."}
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
          TAB 4: IRDAI MARKET PULSE (With Clear Human Explanation & Disclaimer)
         ===================================================================== */}
      {tab === "pulse" && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-sage/25 bg-surface px-5 py-4">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-sage" />
            <div>
              <div className="text-sm font-semibold text-ink">{t.legal.pulseDisclaimerTitle}</div>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {t.legal.pulseDisclaimerBody}
              </p>
            </div>
          </div>

          <div className="editorial-feed divide-y divide-hairline">
            {BUNDLED_DATA.marketPulse.map((u) => (
              <article key={u.id} className="editorial-row p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-sage/30 bg-sage/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-sage">
                    {u.impact_badge} · {u.regulator}
                  </span>
                  <span className="font-mono text-[11px] text-subtle">
                    {lang === "hi" ? "प्रभावी तिथि:" : "Effective"} {u.effective_date}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-xl font-medium text-ink">{u.title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">{u.summary}</p>
                <div className="mt-3 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs text-ink">
                  <strong className="text-sage">
                    {lang === "hi" ? "पॉलिसीधारक क्या करें:" : "What you should do:"}
                  </strong>{" "}
                  {u.action_for_consumer}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: IRDAI PROCESS PLAYBOOKS (With Clear Intro & How-It-Works Banner)
         ===================================================================== */}
      {tab === "guides" && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-sage/25 bg-surface px-5 py-4">
            <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-sage" />
            <div>
              <div className="text-sm font-semibold text-ink">{t.legal.guidesDisclaimerTitle}</div>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {t.legal.guidesDisclaimerBody}
              </p>
            </div>
          </div>

          <div className="editorial-feed divide-y divide-hairline">
            {BUNDLED_DATA.guides.map((g) => (
              <article key={g.slug} className="editorial-row p-5">
                <span className="editorial-eyebrow text-sage">
                  {g.category} {lang === "hi" ? "प्लेबुक" : "Playbook"} · ~{g.estimated_minutes}{" "}
                  {lang === "hi" ? "मिनट" : "min"}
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
        </div>
      )}
    </div>
  );
}
