"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Search,
  HeartPulse,
  ShieldCheck,
  Car,
  Plane,
  Gem,
  Home,
  FileSearch,
  Building2,
  Scale,
  ArrowRight,
  Lock,
  Download,
  Megaphone,
  HeartHandshake,
  ChevronDown,
  Star,
  MessageSquarePlus,
  ThumbsUp,
  Sparkles,
  Calculator,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { HowItWorksShowcase } from "@/components/landing/HowItWorksShowcase";
import {
  BUNDLED_DATA,
  fetchPublicStats,
  fetchReviewsAPI,
  fetchSuggestionsAPI,
  submitReviewAPI,
  submitSuggestionAPI,
  upvoteSuggestionAPI,
} from "@/lib/api";

const CATEGORIES = [
  {
    key: "health",
    label: "Health & Medical",
    sub: "Individual · Family Floater · Super Top-Up · 60+ Parents",
    badge: "10+ Insurers",
    icon: HeartPulse,
    href: "/tools/recommend?category=health",
  },
  {
    key: "term_life",
    label: "Life & Pure Term",
    sub: "IRDAI HLV Term Match · LIC & Endowment IRR Check",
    badge: "10+ Insurers",
    icon: ShieldCheck,
    href: "/tools/recommend?category=term_life",
  },
  {
    key: "motor",
    label: "Motor & EV",
    sub: "Car · 2-Wheeler · EV Battery · Monsoon Hydrostatic Lock",
    badge: "10+ Insurers",
    icon: Car,
    href: "/tools/recommend?category=motor",
  },
  {
    key: "travel",
    label: "Travel Insurance",
    sub: "Schengen €30k Mandate · US/Canada · Student · Multi-Trip",
    badge: "10+ Insurers",
    icon: Plane,
    href: "/tools/recommend?category=travel",
  },
  {
    key: "home",
    label: "Home (Bharat Griha Raksha)",
    sub: "Owner & Tenant · Mandatory Waiver of Under-Insurance",
    badge: "10+ Insurers",
    icon: Home,
    href: "/tools/recommend?category=home",
  },
  {
    key: "jewellery",
    label: "Jewellery & Valuables",
    sub: "All-Risk Gold & Diamond · Locker vs Frequent Wear",
    badge: "10+ Insurers",
    icon: Gem,
    href: "/tools/recommend?category=jewellery",
  },
];

const WORKFLOW_TILES = [
  {
    title: "Compare & Buy (IRDAI Underwriting Intake)",
    desc: "Enter real Indian underwriting details & your budget range. Our engine ranks 10+ distinct insurers with pros, watchouts & Amount CSR before you ever visit a checkout page.",
    tag: "COMPARE FIRST · THEN BUY",
    href: "/tools/recommend?category=health",
    icon: ShieldCheck,
  },
  {
    title: "Existing Policy X-Ray",
    desc: "Drop any health, motor, office GHI, or LIC PDF. Scrubbed locally in your browser. Exposes room-rent caps, co-pay traps, overpayment, and Hold/Port/Surrender verdicts.",
    tag: "8-NODE CYCLIC LANGGRAPH",
    href: "/tools/xray",
    icon: FileSearch,
  },
  {
    title: "Indian Insurers Track Record",
    desc: "Inspect any Indian insurer's real IRDAI NL-37 history—Count CSR vs Amount Paid, Denials, Complaints/10k, Solvency & 3-year trends—and jump straight to their plans.",
    tag: "IRDAI NL-37 ANALYTICS",
    href: "/tools/insurers",
    icon: Building2,
  },
  {
    title: "Rulings, Schemes & Dispute Thinking Engine",
    desc: "Search Supreme Court, High Court & NCDRC rulings, Central/State/LIC/India Post schemes, and run our GraphRAG Dispute Thinking Engine to win without years in court.",
    tag: "GRAPHRAG + VECTOR SEARCH",
    href: "/tools/legal",
    icon: Scale,
  },
];

// C1: Comprehensive, High-Trust Consumer FAQs
const FAQS = [
  {
    q: "How is WhatsInPolicy better and safer than other insurance apps and generic AI tools?",
    a: "Insurance aggregators and broker apps earn 15%–35% commissions, hide fine print behind mandatory phone-OTP walls, and trigger relentless telemarketing calls. Generic AI chatbots hallucinate Indian clauses, miscalculate proportionate room-rent deductions & LIC IRR, lack live IRDAI Count-vs-Amount CSR tables, and send your unredacted personal PDFs to cloud servers. WhatsInPolicy combines deterministic actuarial math, local browser PII scrubbing, verified IRDAI NL-37 data, and a legal Knowledge Graph—with ₹0 commission and zero login.",
  },
  {
    q: "Most salaried employees already have employer-provided health insurance—why is this tool still needed?",
    a: "Corporate Group Health Insurance (GHI) disappears the moment you resign, switch jobs, or face a layoff—often right after a chronic illness is diagnosed. Many HR policies also enforce hidden 1% room-rent caps, 20%–30% parental co-pays, and offer zero personal health tax deduction. WhatsInPolicy helps you inspect your HR sheet, exercise your 30–45 day IRDAI migration right, and decide the cheapest Personal Base + aggregate Super Top-Up architecture.",
  },
  {
    q: "Why should anyone use WhatsInPolicy before buying, renewing, or disputing a policy?",
    a: "It is an all-in-one truth engine built strictly for policyholders: scan your entire policy wording for hidden clauses, check an insurer's real multi-year claim settlement & complaint track record, verify whether you are overpaying compared to peer plans, and inspect real Supreme Court, High Court, NCDRC, and Ombudsman rulings linked to that insurer and dispute type—all in one zero-spam workspace.",
  },
  {
    q: "Does my policy PDF stay safe under India's DPDP Act?",
    a: "Yes. Personal identifiers (Name, Aadhaar, PAN, Mobile, Email, Policy#, Vehicle#) are redacted locally inside your browser RAM first. You can also toggle '0-Byte Local' mode in the top bar so literally zero bytes leave your computer, and every 2-Page / 3-Page PDF report is generated 100% locally in your browser.",
  },
  {
    q: "Are you an IRDAI broker? What happens when I confirm a plan?",
    a: "No—we are strictly commission-free educational software operating outside IRDAI intermediary licensing. Only after you compare 10+ options and deliberately confirm your chosen plan do we compile your personal 3-Page Decision PDF and provide a verified, bare official HTTPS insurer link with zero affiliate IDs, zero UTM trackers, and Referrer-Policy: no-referrer.",
  },
  {
    q: "How can I contest a wrongful claim rejection without spending years in civil court?",
    a: "Our GraphRAG Dispute Thinking Engine audits your proofs, checks if the insurer has a past pattern of that exact rejection, maps binding IRDAI circulars (60-month moratorium, 3-hour discharge SLA, Section 45) & Supreme Court precedents, and routes you through India's fastest free statutory path: Tier 1 GRO (14 days) → IRDAI Bima Bharosa (30 days) → Free Binding Insurance Ombudsman up to ₹50 Lakh (₹5,000/day insurer delay penalty).",
  },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function HomePage() {
  const { setSpotlightOpen, triggerInstallPWA, setInfoModal, airGappedMode } = useAppShell();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [stats, setStats] = useState({
    insurers: BUNDLED_DATA.insurers.length,
    plans: BUNDLED_DATA.plans.length,
    rulings: BUNDLED_DATA.rulings.length,
    schemes: BUNDLED_DATA.govtSchemes.length,
  });

  // Live DB-backed Reviews & Feature Suggestions (Starts Clean Empty — Zero Fake Reviews!)
  const [reviews, setReviews] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [feedbackTab, setFeedbackTab] = useState<"reviews" | "suggestions">("reviews");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showSuggestionForm, setShowSuggestionForm] = useState(false);

  // Blank Review Form state
  const [revAlias, setRevAlias] = useState("");
  const [revRole, setRevRole] = useState("");
  const [revCategory, setRevCategory] = useState("health");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revNotice, setRevNotice] = useState("");

  // Blank Feature Suggestion Form state
  const [sugAlias, setSugAlias] = useState("");
  const [sugType, setSugType] = useState("feature");
  const [sugCategory, setSugCategory] = useState("general");
  const [sugTitle, setSugTitle] = useState("");
  const [sugDesc, setSugDesc] = useState("");
  const [sugSubmitting, setSugSubmitting] = useState(false);
  const [sugNotice, setSugNotice] = useState("");

  useEffect(() => {
    fetchPublicStats(airGappedMode).then(({ data }) => {
      if (data?.verified_catalog_coverage) {
        setStats({
          insurers: data.verified_catalog_coverage.irdai_insurers_benchmarked,
          plans: data.verified_catalog_coverage.public_cis_plans_indexed,
          rulings: data.verified_catalog_coverage.supreme_court_rulings_indexed,
          schemes:
            (data.verified_catalog_coverage as any).public_govt_schemes_indexed ||
            BUNDLED_DATA.govtSchemes.length,
        });
      }
    });
    fetchReviewsAPI(airGappedMode).then(({ data }) => {
      setReviews(data?.reviews || []);
    });
    fetchSuggestionsAPI(airGappedMode).then(({ data }) => {
      setSuggestions(data?.suggestions || []);
    });
  }, [airGappedMode]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (revAlias.trim().length < 2 || revComment.trim().length < 12) {
      setRevNotice("Please enter a short alias (2+ chars) and review (12+ chars).");
      return;
    }
    setRevSubmitting(true);
    setRevNotice("");
    const { data } = await submitReviewAPI(
      {
        display_alias: revAlias.trim(),
        role_label: revRole.trim() || "Policyholder",
        category: revCategory,
        rating: revRating,
        comment: revComment.trim(),
      },
      airGappedMode
    );
    setReviews((prev) => [data, ...prev]);
    setRevAlias("");
    setRevRole("");
    setRevComment("");
    setRevRating(5);
    setRevSubmitting(false);
    setShowReviewForm(false);
    setRevNotice("Thank you! Your PII-scrubbed review is saved live in the database.");
  };

  const handleSubmitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sugAlias.trim().length < 2 || sugTitle.trim().length < 5 || sugDesc.trim().length < 12) {
      setSugNotice("Please fill alias, concise title (5+ chars), and details (12+ chars).");
      return;
    }
    setSugSubmitting(true);
    setSugNotice("");
    const { data } = await submitSuggestionAPI(
      {
        display_alias: sugAlias.trim(),
        suggestion_type: sugType,
        category: sugCategory,
        title: sugTitle.trim(),
        description: sugDesc.trim(),
      },
      airGappedMode
    );
    setSuggestions((prev) => [data, ...prev]);
    setSugAlias("");
    setSugTitle("");
    setSugDesc("");
    setSugSubmitting(false);
    setShowSuggestionForm(false);
    setSugNotice("Saved to the live roadmap database! Thank you for helping shape v2.");
  };

  const handleUpvote = async (id: number) => {
    const { data } = await upvoteSuggestionAPI(id, airGappedMode);
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, upvotes: data?.upvotes ?? s.upvotes + 1 } : s))
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* =====================================================================
          HERO — Warm Editorial Stationery Canvas + Forest Sage + Rotating Ring CTA
         ===================================================================== */}
      <section className="paper-grain relative overflow-hidden border-b border-hairline bg-surface/65">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:px-6 sm:pt-20">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs text-muted shadow-specular"
          >
            <Lock className="h-3.5 w-3.5 text-sage" />
            <span>Zero Login · Zero Phone Number · Zero Insurer Commission · DPDP 2023 Ready</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-4xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-6xl"
          >
            Read every Indian insurance policy{" "}
            <em className="italic text-sage">without</em> the fine-print trap.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg"
          >
            Compare 10+ IRDAI insurers tailored to your real underwriting needs &amp; budget, audit
            existing health, motor, or LIC policies locally in your browser, and back claim disputes
            with Supreme Court precedents.
          </motion.p>

          {/* Primary Focal CTAs (Signature Rotating Amber Ring on Primary CTA Only) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
          >
            <span className="wip-cta-ring">
              <Link
                href="/tools/recommend?category=health"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-canvas transition hover:opacity-95"
              >
                Compare &amp; Buy (10+ Insurers)
                <ArrowRight className="h-4 w-4" />
              </Link>
            </span>

            <Link
              href="/tools/xray"
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-6 py-3 text-sm font-semibold text-ink shadow-specular transition hover:border-sage/40 hover:text-sage"
            >
              <FileSearch className="h-4 w-4 text-sage" />
              Audit Existing Policy X-Ray
            </Link>

            <button
              onClick={() => setSpotlightOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas/90 px-4 py-3 text-xs font-medium text-muted transition hover:border-sage/40 hover:text-ink"
            >
              <Search className="h-3.5 w-3.5" />
              Search Plans, Rulings &amp; Schemes
              <kbd className="rounded border border-hairline bg-elevated px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>
          </motion.div>

          {/* Clean Live Verified Coverage Strip (Dynamic — Zero Hardcoded Counts!) */}
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Indian Insurers Tracked", val: `${stats.insurers} IRDAI` },
              { label: "Public CIS Plans", val: `${stats.plans} Plans` },
              { label: "Court & Ombudsman Law", val: `${stats.rulings} Rulings` },
              { label: "Central / State / LIC / Post", val: `${stats.schemes} Schemes` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-hairline bg-elevated/90 px-4 py-3 text-left shadow-specular"
              >
                <div className="font-mono text-lg font-semibold tabular-nums text-sage">
                  {item.val}
                </div>
                <div className="mt-0.5 text-[11px] text-muted">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          UNIFIED EDITORIAL WORKSPACE DIRECTORY (4 Core Pillars)
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="editorial-eyebrow">Choose Where To Start</span>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-ink sm:text-4xl">
              Every Indian insurance truth tool—under one roof.
            </h2>
          </div>
          <Link
            href="/tools/simulators"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage hover:underline"
          >
            <Calculator className="h-3.5 w-3.5" />
            Open ₹ Claim &amp; LIC IRR Simulators →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {WORKFLOW_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.title}
                href={tile.href}
                className="bento-card group flex flex-col justify-between rounded-[20px] p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface text-sage">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="editorial-eyebrow rounded-full border border-hairline bg-surface px-2.5 py-1">
                      {tile.tag}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-medium text-ink transition group-hover:text-sage">
                    {tile.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{tile.desc}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                  Open Workspace
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Unified Hairline Category Directory (myjobb.ai Browse Style) */}
        <div className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <span className="editorial-eyebrow">Compare &amp; Buy by Insurance Category</span>
            <span className="font-mono text-[11px] text-subtle">
              IRDAI Underwriting Intake · 10+ Distinct Insurers Each
            </span>
          </div>
          <div className="editorial-feed divide-y divide-hairline">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <Link
                  key={c.key}
                  href={c.href}
                  className="editorial-row group flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface text-sage">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-medium text-ink transition group-hover:text-sage">
                        {c.label}
                      </div>
                      <div className="truncate text-xs text-muted">{c.sub}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden rounded-full border border-hairline bg-surface px-2.5 py-1 font-mono text-[11px] tabular-nums text-muted sm:inline">
                      {c.badge}
                    </span>
                    <ArrowRight className="h-4 w-4 text-subtle transition-transform duration-150 group-hover:translate-x-1 group-hover:text-sage" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          AUTO-ADVANCING 4-STEP SHOWCASE (myjobb.ai Inspired)
         ===================================================================== */}
      <HowItWorksShowcase />

      {/* =====================================================================
          C2 + A3: LIVE DATABASE REVIEWS & FEATURE SUGGESTIONS (ZERO FAKE DATA!)
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="editorial-eyebrow">Live Community &amp; Roadmap (Zero Fake Reviews)</span>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-ink sm:text-4xl">
              Real policyholder reviews &amp; v2 feature requests.
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted">
              Stored in our live local SQLite database with automatic Indian PII scrubbing. Tell us
              what helped—or suggest safety-haven instruments (bonds, annuities, corporate protection)
              for the next release.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setFeedbackTab("reviews");
                setShowReviewForm((v) => !v);
                setShowSuggestionForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
            >
              <Star className="h-3.5 w-3.5 text-copper" />
              Leave a Review
            </button>
            <button
              onClick={() => {
                setFeedbackTab("suggestions");
                setShowSuggestionForm((v) => !v);
                setShowReviewForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink transition hover:border-sage/50 hover:text-sage"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-sage" />
              Suggest a Feature / Change
            </button>
          </div>
        </div>

        {/* Switcher */}
        <div className="mt-6 flex items-center gap-2 border-b border-hairline pb-3">
          <button
            onClick={() => setFeedbackTab("reviews")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              feedbackTab === "reviews"
                ? "bg-ink text-canvas"
                : "text-muted hover:bg-hoverwash hover:text-ink"
            }`}
          >
            Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setFeedbackTab("suggestions")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              feedbackTab === "suggestions"
                ? "bg-ink text-canvas"
                : "text-muted hover:bg-hoverwash hover:text-ink"
            }`}
          >
            Feature &amp; v2 Instrument Suggestions ({suggestions.length})
          </button>
        </div>

        {revNotice && (
          <div className="mt-4 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-xs font-medium text-sage">
            {revNotice}
          </div>
        )}
        {sugNotice && (
          <div className="mt-4 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-xs font-medium text-sage">
            {sugNotice}
          </div>
        )}

        {/* Inline Live Review Form (Blank by Default) */}
        {showReviewForm && (
          <form
            onSubmit={handleSubmitReview}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div>
              <label className="editorial-eyebrow">Display Alias (Zero Real Name Needed)</label>
              <input
                value={revAlias}
                onChange={(e) => setRevAlias(e.target.value)}
                placeholder="e.g. BengaluruTester"
                className="field-input mt-1.5"
                required
              />
            </div>
            <div>
              <label className="editorial-eyebrow">City / Context (Optional)</label>
              <input
                value={revRole}
                onChange={(e) => setRevRole(e.target.value)}
                placeholder="e.g. Checked Parents' Health Policy"
                className="field-input mt-1.5"
              />
            </div>
            <div>
              <label className="editorial-eyebrow">Category</label>
              <select
                value={revCategory}
                onChange={(e) => setRevCategory(e.target.value)}
                className="field-input mt-1.5"
              >
                <option value="health">Health &amp; Medical</option>
                <option value="term_life">Life &amp; Pure Term</option>
                <option value="motor">Motor &amp; EV</option>
                <option value="travel">Travel</option>
                <option value="home">Home (BGR)</option>
                <option value="jewellery">Jewellery</option>
                <option value="corporate_ghi">Corporate GHI</option>
                <option value="general">General Experience</option>
              </select>
            </div>
            <div>
              <label className="editorial-eyebrow">Rating (1–5)</label>
              <div className="mt-2 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setRevRating(n)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                      revRating >= n
                        ? "border-copper bg-copper/15 text-copper"
                        : "border-hairline bg-canvas text-muted"
                    }`}
                  >
                    {n} ★
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="editorial-eyebrow">Your Honest Review (Auto-Scrubbed of PII)</label>
              <textarea
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share what worked well, what clause trap you caught, or what felt smooth..."
                className="field-input mt-1.5"
                required
              />
            </div>
            <div className="flex items-center justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowReviewForm(false)}
                className="rounded-full border border-hairline px-4 py-2 text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={revSubmitting}
                className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas"
              >
                {revSubmitting ? "Saving..." : "Publish Review to Live DB"}
              </button>
            </div>
          </form>
        )}

        {/* Inline Live Feature Suggestion Form (Blank by Default) */}
        {showSuggestionForm && (
          <form
            onSubmit={handleSubmitSuggestion}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div>
              <label className="editorial-eyebrow">Display Alias</label>
              <input
                value={sugAlias}
                onChange={(e) => setSugAlias(e.target.value)}
                placeholder="e.g. FirstUser"
                className="field-input mt-1.5"
                required
              />
            </div>
            <div>
              <label className="editorial-eyebrow">Type</label>
              <select
                value={sugType}
                onChange={(e) => setSugType(e.target.value)}
                className="field-input mt-1.5"
              >
                <option value="feature">New Feature Idea</option>
                <option value="new_instrument">New Safety-Haven Instrument (Bonds / Annuities / Group)</option>
                <option value="change_request">UI / Workflow Improvement</option>
                <option value="bug_fix">Bug / Data Correction</option>
              </select>
            </div>
            <div>
              <label className="editorial-eyebrow">Area</label>
              <select
                value={sugCategory}
                onChange={(e) => setSugCategory(e.target.value)}
                className="field-input mt-1.5"
              >
                <option value="general">General</option>
                <option value="bonds_safety_haven">Bonds &amp; Safety-Haven Plans (v2)</option>
                <option value="health">Health Insurance</option>
                <option value="term_life">Term / Life</option>
                <option value="motor">Motor / EV</option>
                <option value="legal">Court Rulings &amp; Disputes</option>
              </select>
            </div>
            <div>
              <label className="editorial-eyebrow">Short Title</label>
              <input
                value={sugTitle}
                onChange={(e) => setSugTitle(e.target.value)}
                placeholder="e.g. Add Sovereign Bond & Annuity safety comparator"
                className="field-input mt-1.5"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <label className="editorial-eyebrow">Details</label>
              <textarea
                rows={3}
                value={sugDesc}
                onChange={(e) => setSugDesc(e.target.value)}
                placeholder="Describe the problem you want solved or change needed in the next version..."
                className="field-input mt-1.5"
                required
              />
            </div>
            <div className="flex items-center justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowSuggestionForm(false)}
                className="rounded-full border border-hairline px-4 py-2 text-xs text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sugSubmitting}
                className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas"
              >
                {sugSubmitting ? "Saving..." : "Submit Suggestion to Live DB"}
              </button>
            </div>
          </form>
        )}

        {/* Live Reviews List OR Clean Empty State */}
        {feedbackTab === "reviews" ? (
          reviews.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-hairline bg-surface/65 px-6 py-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-sage" />
              <h3 className="mt-2 font-serif text-xl font-medium text-ink">
                No prefilled or fake reviews—the database starts completely clean.
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
                As our first live user, test Compare &amp; Buy, Policy X-Ray, Indian Insurers, or
                the Dispute Thinking Engine and post the very first verified review into SQLite.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {reviews.map((r) => (
                <div key={r.id} className="bento-card rounded-[20px] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-copper">
                      {"★".repeat(r.rating)}
                      {"☆".repeat(Math.max(0, 5 - r.rating))}
                    </span>
                    <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                      {r.category}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink">&ldquo;{r.comment}&rdquo;</p>
                  <div className="mt-4 border-t border-hairline pt-3">
                    <div className="text-xs font-semibold text-ink">{r.display_alias}</div>
                    <div className="text-[11px] text-muted">{r.role_label}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : suggestions.length === 0 ? (
          <div className="mt-6 rounded-[20px] border border-dashed border-hairline bg-surface/65 px-6 py-10 text-center">
            <MessageSquarePlus className="mx-auto h-6 w-6 text-sage" />
            <h3 className="mt-2 font-serif text-xl font-medium text-ink">
              No feature requests yet—shape what we build next.
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
              Want us to expand into Sovereign Bonds, Corporate/Group Safety-Haven Plans, or add
              new IRDAI calculators? Submit the first live roadmap item above.
            </p>
          </div>
        ) : (
          <div className="editorial-feed mt-6 divide-y divide-hairline">
            {suggestions.map((s) => (
              <div
                key={s.id}
                className="editorial-row flex flex-wrap items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{s.title}</span>
                    <span className="rounded-full border border-hairline bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-muted">
                      {s.suggestion_type.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{s.description}</p>
                  <div className="mt-1.5 font-mono text-[10.5px] text-subtle">
                    Submitted by {s.display_alias} · {s.category}
                  </div>
                </div>
                <button
                  onClick={() => handleUpvote(s.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-sage transition hover:border-sage"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {s.upvotes}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* =====================================================================
          C1: HIGH-TRUST FREQUENTLY ASKED QUESTIONS + FREE UTILITY BANNER
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="editorial-eyebrow">Honest Answers</span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Plain-English answers on why WhatsInPolicy beats commission aggregators &amp; generic
              chatbots, why salaried employees still need it, and how zero-data redirects protect
              your privacy.
            </p>
          </div>
          <div className="editorial-feed divide-y divide-hairline lg:col-span-8">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="editorial-row">
                  <button
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span
                      className={`text-sm font-semibold transition ${
                        open ? "text-sage" : "text-ink"
                      }`}
                    >
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                        open ? "rotate-180 text-sage" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-5 text-sm leading-relaxed text-muted">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Every tool stays free strip */}
        <div className="bento-card mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <HeartHandshake className="h-4 w-4 text-copper" />
              Every tool here stays free
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              No insurance commissions, no sign-up walls, no phone harvesting, no catch. If
              WhatsInPolicy saved your family from a hidden clause trap, install it as an app or
              help keep it independent.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={triggerInstallPWA}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink transition hover:border-sage/50"
            >
              <Download className="h-3.5 w-3.5" /> Install App
            </button>
            <button
              onClick={() => setInfoModal("sponsor")}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink transition hover:border-sage/50"
            >
              <Megaphone className="h-3.5 w-3.5" /> Sponsor a Slot
            </button>
            <button
              onClick={() => setInfoModal("donate")}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
            >
              <HeartHandshake className="h-3.5 w-3.5 text-copper" /> Donate
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          EDITORIAL FOOTER WITH OVERSIZED SERIF WATERMARK (myjobb.ai Inspired)
         ===================================================================== */}
      <footer className="paper-grain border-t border-hairline bg-surface/80 pt-12 pb-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 pb-10 sm:grid-cols-3">
            <div>
              <span className="editorial-eyebrow">Independent Consumer Utility</span>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Educational software for Indian insurance transparency. Not an IRDAI broker, agent,
                or intermediary. Always read the official insurer Customer Information Sheet (CIS)
                before purchasing.
              </p>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="editorial-eyebrow mb-2">Core Workspaces</div>
              <div>
                <Link href="/tools/recommend?category=health" className="text-muted hover:text-sage">
                  Compare &amp; Buy (10+ Insurers) ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/xray" className="text-muted hover:text-sage">
                  Existing Policy X-Ray ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/simulators" className="text-muted hover:text-sage">
                  ₹ Claim &amp; LIC IRR Simulators ↗
                </Link>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="editorial-eyebrow mb-2">Intelligence &amp; Law</div>
              <div>
                <Link href="/tools/insurers" className="text-muted hover:text-sage">
                  Indian Insurers Track Record ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/legal?tab=rulings" className="text-muted hover:text-sage">
                  Supreme Court &amp; Ombudsman Rulings ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/legal?tab=govt" className="text-muted hover:text-sage">
                  Central, State, LIC &amp; India Post Schemes ↗
                </Link>
              </div>
            </div>
          </div>

          <div className="select-none overflow-hidden border-t border-hairline pt-6 text-center">
            <div className="font-serif text-5xl font-medium tracking-tight text-ink/15 sm:text-7xl md:text-8xl">
              whatsinpolicy.in
            </div>
            <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[0.14em] text-subtle">
              Zero Login · Zero Cookies · Zero Phone Number · Zero Affiliate Links
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
