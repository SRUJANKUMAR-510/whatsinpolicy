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
  PhoneOff,
  MailX,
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
    labelHi: "हेल्थ और मेडिकल बीमा",
    sub: "Individual · Family Floater · Super Top-Up · 60+ Parents",
    badge: "10+ Insurers",
    icon: HeartPulse,
    href: "/tools/recommend?category=health",
  },
  {
    key: "term_life",
    label: "Life & Pure Term",
    labelHi: "लाइफ और प्योर टर्म बीमा",
    sub: "IRDAI HLV Term Match · LIC & Endowment IRR Check",
    badge: "10+ Insurers",
    icon: ShieldCheck,
    href: "/tools/recommend?category=term_life",
  },
  {
    key: "motor",
    label: "Motor & EV",
    labelHi: "मोटर और ईवी बीमा",
    sub: "Car · 2-Wheeler · EV Battery · Monsoon Hydrostatic Lock",
    badge: "10+ Insurers",
    icon: Car,
    href: "/tools/recommend?category=motor",
  },
  {
    key: "travel",
    label: "Travel Insurance",
    labelHi: "ट्रैवल बीमा",
    sub: "Schengen €30k Mandate · US/Canada · Student · Multi-Trip",
    badge: "10+ Insurers",
    icon: Plane,
    href: "/tools/recommend?category=travel",
  },
  {
    key: "home",
    label: "Home (Bharat Griha Raksha)",
    labelHi: "होम बीमा (भारत गृह रक्षा)",
    sub: "Owner & Tenant · Mandatory Waiver of Under-Insurance",
    badge: "10+ Insurers",
    icon: Home,
    href: "/tools/recommend?category=home",
  },
  {
    key: "jewellery",
    label: "Jewellery & Valuables",
    labelHi: "ज्वेलरी और कीमती सामान",
    sub: "All-Risk Gold & Diamond · Locker vs Frequent Wear",
    badge: "10+ Insurers",
    icon: Gem,
    href: "/tools/recommend?category=jewellery",
  },
];

const WORKFLOW_TILES = [
  {
    title: "Compare & Buy (IRDAI Underwriting Intake)",
    titleHi: "तुलना करें और चुनें (IRDAI अंडरराइटिंग)",
    desc: "Enter real Indian underwriting details & your budget range. Our engine ranks 10+ distinct insurers with pros, watchouts & Amount CSR before you ever visit a checkout page.",
    tag: "COMPARE FIRST · THEN BUY",
    href: "/tools/recommend?category=health",
    icon: ShieldCheck,
  },
  {
    title: "Existing Policy X-Ray",
    titleHi: "मौजूदा पॉलिसी एक्स-रे",
    desc: "Drop any health, motor, office GHI, or LIC PDF. Scrubbed locally in your browser. Exposes room-rent caps, co-pay traps, overpayment, and Hold/Port/Surrender verdicts.",
    tag: "8-NODE CYCLIC LANGGRAPH",
    href: "/tools/xray",
    icon: FileSearch,
  },
  {
    title: "Indian Insurers Track Record",
    titleHi: "भारतीय बीमा कंपनियों का ट्रैक रिकॉर्ड",
    desc: "Inspect any Indian insurer's real IRDAI NL-37 history—Count CSR vs Amount Paid, Denials, Complaints/10k, Solvency & 3-year trends—and jump straight to their plans.",
    tag: "IRDAI NL-37 ANALYTICS",
    href: "/tools/insurers",
    icon: Building2,
  },
  {
    title: "Rulings, Schemes & Dispute Thinking Engine",
    titleHi: "कोर्ट फैसले, योजनाएँ व विवाद समाधान इंजन",
    desc: "Search 20+ Supreme Court, High Court & NCDRC rulings, 30+ Central/State/LIC/India Post schemes, and run our GraphRAG Dispute Thinking Engine to win without years in court.",
    tag: "GRAPHRAG + VECTOR SEARCH",
    href: "/tools/legal",
    icon: Scale,
  },
];

// C1 + v3: High-Trust Consumer FAQs led by our 0-Spam Calls & Emails Guarantee
const FAQS = [
  {
    q: "How can WhatsInPolicy guarantee 0 telemarketing calls and 0 spam emails—what makes it special?",
    qHi: "WhatsInPolicy 0 स्पैम कॉल और 0 स्पैम ईमेल की गारंटी कैसे देता है—इसमें क्या खास है?",
    a: "Traditional insurance portals and brokers make money by capturing your mobile number behind mandatory OTP walls and selling your lead to call centers for 15%–35% commissions. WhatsInPolicy is architecturally incapable of spamming you: our API strictly blocks phone, email, and name fields (HTTP 422 Zero-PII contract), accepts ₹0 insurer commission, strips personal IDs from uploaded PDFs inside your browser RAM, and opens verified bare official insurer URLs with Referrer-Policy: no-referrer.",
    aHi: "अन्य बीमा पोर्टल OTP के ज़रिए आपका फ़ोन नंबर लेकर कॉल-सेंटर को बेचते हैं। WhatsInPolicy में फ़ोन, ईमेल या लॉगिन कभी माँगा ही नहीं जाता—हमारा API किसी भी निजी नंबर को स्वतः अस्वीकार करता है, हम ₹0 कमीशन लेते हैं, और आपकी PDF की निजी जानकारी आपके ब्राउज़र में ही छिपा दी जाती है।",
  },
  {
    q: "How is WhatsInPolicy better and safer than other insurance apps and generic AI tools?",
    qHi: "यह अन्य बीमा ऐप्स और सामान्य AI चैटबॉट (जैसे ChatGPT) से बेहतर और सुरक्षित क्यों है?",
    a: "Broker apps hide unfavorable clauses behind sales pitches, while generic AI chatbots frequently hallucinate Indian clauses, miscalculate proportionate room-rent deductions & LIC IRR, lack live IRDAI Count-vs-Amount CSR datasets, and upload your unredacted private PDFs to cloud servers. WhatsInPolicy combines deterministic actuarial math, local browser PII scrubbing, verified IRDAI NL-37 data, and a legal Knowledge Graph—100% free and commission-free.",
    aHi: "सामान्य AI चैटबॉट भारतीय बीमा शर्तों का गलत अनुमान लगा सकते हैं और आपकी निजी PDF क्लाउड पर भेजते हैं। WhatsInPolicy में 100% शुद्ध गणितीय गणना, स्थानीय ब्राउज़र PII सुरक्षा, असली IRDAI NL-37 डेटा और सुप्रीम कोर्ट नॉलेज ग्राफ़ एक साथ मिलता है।",
  },
  {
    q: "Most salaried employees already have employer-provided health insurance—why is this tool still needed?",
    qHi: "अधिकांश कर्मचारियों के पास ऑफ़िस का हेल्थ बीमा होता है—फिर भी इस टूल की ज़रूरत क्यों है?",
    a: "Corporate Group Health Insurance (GHI) terminates the day you resign, switch jobs, or face a layoff—often right after a chronic illness is diagnosed. Many HR policies also carry hidden 1% room-rent caps, 20%–30% parental co-pays, and zero personal health tax deduction. WhatsInPolicy audits your HR benefit sheet, helps you use your 30–45 day IRDAI migration right, and designs the cheapest Personal Base + aggregate Super Top-Up architecture.",
    aHi: "नौकरी बदलने या छंटनी होते ही कॉर्पोरेट बीमा खत्म हो जाता है, और कई HR पॉलिसियों में रूम-रेंट कैप व पैरेंट्स को-पे छिपा होता है। WhatsInPolicy आपको सही समय पर पर्सनल बेस या सुपर टॉप-अप चुनने में मदद करता है।",
  },
  {
    q: "Why should anyone use WhatsInPolicy before buying, renewing, or disputing a policy?",
    qHi: "कोई भी पॉलिसी खरीदने, रिन्यू करने या विवाद से पहले WhatsInPolicy का उपयोग क्यों करे?",
    a: "It is an all-in-one truth engine built solely for Indian policyholders: scan your entire policy wording for hidden clauses, inspect an insurer's multi-year claim-settlement & complaint track record, detect premium overpayment vs peer plans, and verify 20+ Supreme Court, High Court, NCDRC & Ombudsman rulings tied to that insurer and dispute type—all in one zero-spam workspace.",
    aHi: "यह एक ऑल-इन-वन प्लेटफॉर्म है जहाँ आप पूरी पॉलिसी की छिपी शर्तें स्कैन कर सकते हैं, कंपनी का क्लेम व शिकायत रिकॉर्ड देख सकते हैं, प्रीमियम की सही कीमत जांच सकते हैं और सुप्रीम कोर्ट के फैसले देख सकते हैं।",
  },
  {
    q: "Does my policy PDF stay safe under India's DPDP Act?",
    qHi: "क्या मेरी पॉलिसी PDF भारत के DPDP कानून के तहत सुरक्षित है?",
    a: "Yes. Personal identifiers (Name, Aadhaar, PAN, Mobile, Email, Policy#, Vehicle#) are redacted locally inside your browser RAM first. You can also toggle '0-Byte Local' mode in the top bar so literally zero bytes leave your computer, and every 2-Page / 3-Page PDF report is generated 100% locally in your browser.",
    aHi: "हाँ। आपका नाम, आधार, पैन, मोबाइल, ईमेल और पॉलिसी नंबर पहले आपके ब्राउज़र में ही छिपा दिया जाता है। आप टॉप बार में '0-बाइट लोकल' मोड भी चालू कर सकते हैं।",
  },
  {
    q: "How can I contest a wrongful claim rejection without spending years in civil court?",
    qHi: "बिना सालों कोर्ट के चक्कर लगाए गलत क्लेम रिजेक्शन के खिलाफ न्याय कैसे पाएं?",
    a: "Our GraphRAG Dispute Thinking Engine audits your documentary proofs, checks if the insurer has a past pattern of that exact rejection, maps binding IRDAI circulars (60-month moratorium, 3-hour discharge SLA, Section 45) & Supreme Court precedents, and routes you through India's fastest free statutory path: Tier 1 GRO (14 days) → IRDAI Bima Bharosa (30 days) → Free Binding Insurance Ombudsman up to ₹50 Lakh (₹5,000/day insurer delay penalty).",
    aHi: "हमारा विवाद समाधान इंजन आपके सबूतों की जांच कर IRDAI नियमों व सुप्रीम कोर्ट के फैसलों के साथ सबसे तेज़ और मुफ़्त रास्ता (GRO → बीमा भरोसा → ₹50 लाख तक बाध्यकारी बीमा लोकपाल) तैयार करता है।",
  },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function HomePage() {
  const { setSpotlightOpen, triggerInstallPWA, setInfoModal, airGappedMode, lang, t } =
    useAppShell();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [stats, setStats] = useState({
    insurers: BUNDLED_DATA.insurers.length,
    plans: BUNDLED_DATA.plans.length,
    rulings: BUNDLED_DATA.rulings.length,
    schemes: BUNDLED_DATA.govtSchemes.length,
  });

  // Live DB-backed Reviews & Feature Suggestions (Zero Fake/Prefilled Data!)
  const [reviews, setReviews] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [feedbackTab, setFeedbackTab] = useState<"reviews" | "suggestions">("reviews");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showSuggestionForm, setShowSuggestionForm] = useState(false);

  const [revAlias, setRevAlias] = useState("");
  const [revRole, setRevRole] = useState("");
  const [revCategory, setRevCategory] = useState("health");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revSubmitting, setRevSubmitting] = useState(false);
  const [revNotice, setRevNotice] = useState("");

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
    setSugNotice("Saved to the live roadmap database! Thank you for helping shape future versions.");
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
          HERO — Larger Blinking Security Capsule + 0-Spam Guarantee + Open `+` Stats
         ===================================================================== */}
      <section className="paper-grain relative overflow-hidden border-b border-hairline bg-surface/65">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 text-center sm:px-6 sm:pb-16 sm:pt-16">
          {/* Larger Security-First Capsule with Blinking Lock Emblem */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border-2 border-sage/35 bg-elevated px-5 py-2.5 text-sm font-semibold text-ink shadow-pill sm:px-6 sm:text-[15px]"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sage/15 text-sage">
              <Lock className="security-lock-blink h-4.5 w-4.5 stroke-[2.3]" />
            </span>
            <span>{t.hero.securityCapsule}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-4xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl"
          >
            {t.hero.headlinePrefix}{" "}
            <em className="italic text-sage">{t.hero.headlineEm}</em>{" "}
            {t.hero.headlineSuffix}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg"
          >
            {t.hero.subtitle}
          </motion.p>

          {/* 0 Spam Calls & 0 Spam Emails Explicit Guarantee Banner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-3xl rounded-2xl border border-sage/30 bg-elevated/95 px-4 py-3.5 text-left shadow-specular sm:px-5"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3.5">
              <div className="flex shrink-0 items-center gap-2 text-sage">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage/12">
                  <PhoneOff className="h-4.5 w-4.5" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage/12">
                  <MailX className="h-4.5 w-4.5" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-sage">{t.hero.spamGuaranteeTitle}</div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted sm:text-[13px]">
                  {t.hero.spamGuaranteeBody}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Primary Focal CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 flex flex-wrap items-center justify-center gap-3.5"
          >
            <span className="wip-cta-ring">
              <Link
                href="/tools/recommend?category=health"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-canvas transition hover:opacity-95"
              >
                {t.hero.ctaCompare}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </span>

            <Link
              href="/tools/xray"
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-elevated px-6 py-3 text-sm font-semibold text-ink shadow-specular transition hover:border-sage/40 hover:text-sage"
            >
              <FileSearch className="h-4 w-4 text-sage" />
              {t.hero.ctaAudit}
            </Link>

            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas/90 px-4 py-3 text-xs font-medium text-muted transition hover:border-sage/40 hover:text-ink"
            >
              <Search className="h-3.5 w-3.5" />
              {t.hero.ctaSearch}
              <kbd className="hidden rounded border border-hairline bg-elevated px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                Ctrl K
              </kbd>
            </button>
          </motion.div>

          {/* Open-Ended `+` Verified Coverage Strip (26+ IRDAI, 64+ Plans, 20+ Rulings, 30+ Schemes) */}
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: t.hero.statInsurers, val: `${stats.insurers}+ IRDAI` },
              { label: t.hero.statPlans, val: `${stats.plans}+ Plans` },
              { label: t.hero.statRulings, val: `${stats.rulings}+ Rulings` },
              { label: t.hero.statSchemes, val: `${stats.schemes}+ Schemes` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-hairline bg-elevated/95 px-4 py-3.5 text-left shadow-specular"
              >
                <div className="font-mono text-xl font-semibold tabular-nums text-sage">
                  {item.val}
                </div>
                <div className="mt-0.5 text-xs text-muted">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          UNIFIED EDITORIAL WORKSPACE DIRECTORY
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="editorial-eyebrow">{t.landing.startEyebrow}</span>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-ink sm:text-4xl">
              {t.landing.startHeading}
            </h2>
          </div>
          <Link
            href="/tools/simulators"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage hover:underline"
          >
            <Calculator className="h-4 w-4" />
            {t.landing.simLink}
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
                    {lang === "hi" ? tile.titleHi : tile.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{tile.desc}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-sage">
                  {t.landing.openWorkspace}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Category Directory */}
        <div className="mt-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="editorial-eyebrow">{t.landing.catEyebrow}</span>
            <span className="font-mono text-xs text-subtle">{t.landing.catSub}</span>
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
                      <div className="text-[15.5px] font-medium text-ink transition group-hover:text-sage">
                        {lang === "hi" ? c.labelHi : c.label}
                      </div>
                      <div className="truncate text-xs text-muted">{c.sub}</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden rounded-full border border-hairline bg-surface px-2.5 py-1 font-mono text-xs tabular-nums text-muted sm:inline">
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

      {/* Auto-Advancing 4-Step Showcase */}
      <HowItWorksShowcase />

      {/* =====================================================================
          LIVE DATABASE REVIEWS & FEATURE SUGGESTIONS (Uniform Aligned Forms)
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="editorial-eyebrow">{t.landing.reviewsEyebrow}</span>
            <h2 className="mt-1.5 font-serif text-3xl font-medium text-ink sm:text-4xl">
              {t.landing.reviewsHeading}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted">{t.landing.reviewsSub}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setFeedbackTab("reviews");
                setShowReviewForm((v) => !v);
                setShowSuggestionForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-90"
            >
              <Star className="h-3.5 w-3.5 text-copper" />
              {t.landing.leaveReview}
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedbackTab("suggestions");
                setShowSuggestionForm((v) => !v);
                setShowReviewForm(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-sage/50 hover:text-sage"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-sage" />
              {t.landing.suggestFeature}
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
          <button
            type="button"
            onClick={() => setFeedbackTab("reviews")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              feedbackTab === "reviews"
                ? "bg-ink text-canvas"
                : "text-muted hover:bg-hoverwash hover:text-ink"
            }`}
          >
            Reviews ({reviews.length})
          </button>
          <button
            type="button"
            onClick={() => setFeedbackTab("suggestions")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              feedbackTab === "suggestions"
                ? "bg-ink text-canvas"
                : "text-muted hover:bg-hoverwash hover:text-ink"
            }`}
          >
            Feature &amp; v3 Suggestions ({suggestions.length})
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

        {showReviewForm && (
          <form
            onSubmit={handleSubmitReview}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div className="form-field">
              <label className="editorial-eyebrow">Display Alias (No Real Name Needed)</label>
              <input
                value={revAlias}
                onChange={(e) => setRevAlias(e.target.value)}
                placeholder="e.g. BengaluruTester"
                className="field-input"
                required
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">City / Context (Optional)</label>
              <input
                value={revRole}
                onChange={(e) => setRevRole(e.target.value)}
                placeholder="e.g. Checked Parents' Health Policy"
                className="field-input"
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">Category</label>
              <select
                value={revCategory}
                onChange={(e) => setRevCategory(e.target.value)}
                className="field-input"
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
            <div className="form-field">
              <label className="editorial-eyebrow">Rating (1–5)</label>
              <div className="flex h-11 items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setRevRating(n)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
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
            <div className="form-field sm:col-span-2">
              <label className="editorial-eyebrow">Your Honest Review (Auto-Scrubbed of PII)</label>
              <textarea
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share what worked well, what clause trap you caught, or what felt smooth..."
                className="field-input"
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

        {showSuggestionForm && (
          <form
            onSubmit={handleSubmitSuggestion}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div className="form-field">
              <label className="editorial-eyebrow">Display Alias</label>
              <input
                value={sugAlias}
                onChange={(e) => setSugAlias(e.target.value)}
                placeholder="e.g. FirstUser"
                className="field-input"
                required
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">Type</label>
              <select
                value={sugType}
                onChange={(e) => setSugType(e.target.value)}
                className="field-input"
              >
                <option value="feature">New Feature Idea</option>
                <option value="new_instrument">New Safety-Haven Instrument (Bonds / Annuities / Group)</option>
                <option value="change_request">UI / Workflow Improvement</option>
                <option value="bug_fix">Bug / Data Correction</option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">Area</label>
              <select
                value={sugCategory}
                onChange={(e) => setSugCategory(e.target.value)}
                className="field-input"
              >
                <option value="general">General</option>
                <option value="bonds_safety_haven">Bonds &amp; Safety-Haven Plans</option>
                <option value="health">Health Insurance</option>
                <option value="term_life">Term / Life</option>
                <option value="motor">Motor / EV</option>
                <option value="legal">Court Rulings &amp; Disputes</option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">Short Title</label>
              <input
                value={sugTitle}
                onChange={(e) => setSugTitle(e.target.value)}
                placeholder="e.g. Add Sovereign Bond & Annuity safety comparator"
                className="field-input"
                required
              />
            </div>
            <div className="form-field sm:col-span-2">
              <label className="editorial-eyebrow">Details</label>
              <textarea
                rows={3}
                value={sugDesc}
                onChange={(e) => setSugDesc(e.target.value)}
                placeholder="Describe the problem you want solved or change needed in upcoming versions..."
                className="field-input"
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

        {feedbackTab === "reviews" ? (
          reviews.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-hairline bg-surface/65 px-6 py-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-sage" />
              <h3 className="mt-2 font-serif text-xl font-medium text-ink">
                No prefilled or fake reviews—the database starts completely clean.
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
                Test Compare &amp; Buy, Policy X-Ray, Indian Insurers, or the Dispute Thinking
                Engine and post the very first verified review live into SQLite.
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
                  <div className="mt-1.5 font-mono text-[11px] text-subtle">
                    Submitted by {s.display_alias} · {s.category}
                  </div>
                </div>
                <button
                  type="button"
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
          C1 + v3: HIGH-TRUST FAQS (LED BY 0-SPAM GUARANTEE) + FREE BANNER
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="editorial-eyebrow">{t.landing.faqEyebrow}</span>
            <h2 className="mt-2 font-serif text-3xl font-medium text-ink sm:text-4xl">
              {t.landing.faqHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.landing.faqSub}</p>
          </div>
          <div className="editorial-feed divide-y divide-hairline lg:col-span-8">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="editorial-row">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span
                      className={`text-[15px] font-semibold transition ${
                        open ? "text-sage" : "text-ink"
                      }`}
                    >
                      {lang === "hi" ? item.qHi : item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform duration-150 ${
                        open ? "rotate-180 text-sage" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-5 text-sm leading-relaxed text-muted">
                      {lang === "hi" ? item.aHi : item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bento-card mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-surface p-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-base font-semibold text-ink">
              <HeartHandshake className="h-4.5 w-4.5 text-copper" />
              {t.landing.freeTitle}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t.landing.freeBody}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={triggerInstallPWA}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink transition hover:border-sage/50"
            >
              <Download className="h-3.5 w-3.5" /> {t.nav.installApp}
            </button>
            <button
              type="button"
              onClick={() => setInfoModal("sponsor")}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-4 py-2 text-xs font-semibold text-ink transition hover:border-sage/50"
            >
              <Megaphone className="h-3.5 w-3.5" /> {t.nav.sponsorSlot}
            </button>
            <button
              type="button"
              onClick={() => setInfoModal("donate")}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
            >
              <HeartHandshake className="h-3.5 w-3.5 text-copper" /> Donate
            </button>
          </div>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="paper-grain border-t border-hairline bg-surface/80 pb-8 pt-12">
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
            <div className="space-y-2 text-sm">
              <div className="editorial-eyebrow mb-2">Core Workspaces</div>
              <div>
                <Link href="/tools/recommend?category=health" className="text-muted hover:text-sage">
                  {t.nav.compareBuy} (10+ Insurers) ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/xray" className="text-muted hover:text-sage">
                  {t.nav.policyXray} ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/simulators" className="text-muted hover:text-sage">
                  {t.nav.simulators} ↗
                </Link>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="editorial-eyebrow mb-2">Intelligence &amp; Law</div>
              <div>
                <Link href="/tools/insurers" className="text-muted hover:text-sage">
                  {t.nav.insurers} ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/legal?tab=rulings" className="text-muted hover:text-sage">
                  20+ Supreme Court &amp; Ombudsman Rulings ↗
                </Link>
              </div>
              <div>
                <Link href="/tools/legal?tab=govt" className="text-muted hover:text-sage">
                  30+ Central, State, LIC &amp; India Post Schemes ↗
                </Link>
              </div>
            </div>
          </div>

          <div className="select-none overflow-hidden border-t border-hairline pt-6 text-center">
            <div className="font-serif text-5xl font-medium tracking-tight text-ink/15 sm:text-7xl md:text-8xl">
              whatsinpolicy.in
            </div>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-subtle">
              {t.landing.footerTagline}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
