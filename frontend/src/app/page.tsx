"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
  Landmark,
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
import { TURNSTILE_SITE_KEY, TurnstileWidget } from "@/components/ui/TurnstileWidget";
import {
  BUNDLED_DATA,
  fetchPublicStats,
  fetchReviewsAPI,
  fetchSuggestionsAPI,
  submitReviewAPI,
  submitSuggestionAPI,
  upvoteSuggestionAPI,
} from "@/lib/api";
import { DONATE_REDIRECT_URL, SPONSOR_REDIRECT_URL } from "@/lib/siteConfig";

const CATEGORIES = [
  {
    key: "health",
    label: "Health & Medical",
    labelHi: "हेल्थ और मेडिकल",
    sub: "Family · 60+ Parents · Super Top-Up",
    subHi: "परिवार · 60+ माता-पिता · सुपर टॉप-अप",
    icon: HeartPulse,
    href: "/tools/recommend?category=health",
  },
  {
    key: "term_life",
    label: "Term Life",
    labelHi: "टर्म लाइफ",
    sub: "Pure Term · LIC Return Check",
    subHi: "प्योर टर्म · LIC रिटर्न जांच",
    icon: ShieldCheck,
    href: "/tools/recommend?category=term_life",
  },
  {
    key: "motor",
    label: "Car, Bike & EV",
    labelHi: "कार, बाइक और EV",
    sub: "Zero-Dep · Flood Lock · EV Battery",
    subHi: "ज़ीरो-डेप · फ्लड लॉक · EV बैटरी",
    icon: Car,
    href: "/tools/recommend?category=motor",
  },
  {
    key: "travel",
    label: "Travel",
    labelHi: "ट्रैवल बीमा",
    sub: "Visa Cover · Abroad · Senior Parents",
    subHi: "वीज़ा कवर · विदेश यात्रा · वरिष्ठ अभिभावक",
    icon: Plane,
    href: "/tools/recommend?category=travel",
  },
  {
    key: "home",
    label: "Home (BGR)",
    labelHi: "होम बीमा",
    sub: "Owner & Tenant · Rebuild Cost",
    subHi: "मकान मालिक व किरायेदार · निर्माण लागत",
    icon: Home,
    href: "/tools/recommend?category=home",
  },
  {
    key: "jewellery",
    label: "Valuables, Gadgets & Misc",
    labelHi: "कीमती सामान, गैजेट व अन्य",
    sub: "Jewellery, Art, Gadgets, Cyber, Pets & Cycles",
    subHi: "आभूषण, कला, गैजेट, साइबर, पालतू पशु व साइकिल",
    icon: Gem,
    href: "/tools/recommend?category=jewellery",
  },
];

const WORKFLOW_TILES = [
  {
    title: "Compare Plans",
    titleHi: "प्लान तुलना करें",
    desc: "Match plans to your age, needs, and budget — with real pros & cons.",
    descHi: "अपनी उम्र और बजट के अनुसार सही प्लान और उनकी असली कमियाँ देखें।",
    href: "/tools/recommend?category=health",
    icon: ShieldCheck,
    spanClass: "lg:col-span-2",
  },
  {
    title: "Scan My Policy PDF",
    titleHi: "पॉलिसी PDF स्कैन करें",
    desc: "Spot room-rent caps & co-pays privately. Your ID stays on your device.",
    descHi: "रूम-रेंट सीमा और को-पे पकड़ें। निजी जानकारी आपके डिवाइस पर सुरक्षित रहती है।",
    href: "/tools/xray",
    icon: FileSearch,
    spanClass: "lg:col-span-2",
  },
  {
    title: "Insurer Track Records",
    titleHi: "बीमा कंपनियों का रिकॉर्ड",
    desc: "See how much each company actually pays, complaints, and 3-year trends.",
    descHi: "जानें कौन सी कंपनी सच में पूरा क्लेम देती है और किस पर ज़्यादा शिकायतें हैं।",
    href: "/tools/insurers",
    icon: Building2,
    spanClass: "lg:col-span-2",
  },
  {
    title: "Govt, LIC & India Post Schemes",
    titleHi: "सरकारी, LIC और डाक योजनाएँ",
    desc: "Central, State, LIC, India Post (PLI/RPLI) & PPP schemes with official links.",
    descHi: "केंद्र, राज्य, LIC, India Post और PPP योजनाएँ—सीमाओं और लिंक के साथ।",
    href: "/tools/schemes",
    icon: Landmark,
    spanClass: "lg:col-span-3",
  },
  {
    title: "Court Rulings & Claim Help",
    titleHi: "कोर्ट फैसले व क्लेम मदद",
    desc: "Find Supreme Court rulings, check rejected claims, and copy Ombudsman letters.",
    descHi: "सुप्रीम कोर्ट फैसले खोजें, रिजेक्ट क्लेम जांचें और शिकायत पत्र कॉपी करें।",
    href: "/tools/legal",
    icon: Scale,
    spanClass: "lg:col-span-3",
  },
];

const FAQS = [
  {
    q: "How do you guarantee 0 spam calls and emails?",
    qHi: "आप 0 स्पैम कॉल और ईमेल की गारंटी कैसे देते हैं?",
    a: "We never ask for your phone number, email, or login, and we take ₹0 from insurers. When you pick a plan, we send you straight to the insurer's official website with zero tracking.",
    aHi: "हम कभी फ़ोन नंबर, ईमेल या लॉगिन नहीं माँगते और ₹0 कमीशन लेते हैं। प्लान चुनने पर आप बिना किसी ट्रैकिंग के सीधे कंपनी की आधिकारिक वेबसाइट पर जाते हैं।",
  },
  {
    q: "How is this better than broker apps or ChatGPT?",
    qHi: "यह ब्रोकर ऐप्स या ChatGPT से बेहतर क्यों है?",
    a: "Broker apps hide bad clauses to close a sale, and chatbots often guess Indian insurance rules wrongly. We use real IRDAI data, exact rupee formulas, and keep your PDF private on your device.",
    aHi: "ब्रोकर ऐप्स बिक्री के लिए कठिन शर्तें छिपाते हैं और चैटबॉट नियम गलत बता सकते हैं। हम असली IRDAI आंकड़ों, सटीक गणना और डिवाइस-प्राइवेसी का उपयोग करते हैं।",
  },
  {
    q: "I already have office health insurance. Do I still need this?",
    qHi: "मेरे पास ऑफ़िस का हेल्थ बीमा है। क्या मुझे इसकी ज़रूरत है?",
    a: "Yes. Office cover stops the day you change jobs or retire, and often has hidden room-rent limits or parent co-pays. Use our calculator to check gaps and plan an affordable backup.",
    aHi: "हाँ। नौकरी बदलने या रिटायर होने पर ऑफ़िस बीमा बंद हो जाता है और इसमें अक्सर रूम-रेंट सीमा या को-पे होता है। हमारे कैलकुलेटर से कमी जांचें।",
  },
  {
    q: "Is my policy PDF safe to upload?",
    qHi: "क्या मेरी पॉलिसी PDF अपलोड करना सुरक्षित है?",
    a: "Yes. Your Name, Phone, Email, PAN, Aadhaar, and Policy Number are masked automatically inside your browser before scanning—nothing personal is ever stored.",
    aHi: "हाँ। आपका नाम, फ़ोन, ईमेल, पैन, आधार और पॉलिसी नंबर स्कैन से पहले ही ब्राउज़र में छिप जाते हैं—कुछ भी सेव नहीं होता।",
  },
  {
    q: "My claim was wrongly rejected. Can this help without court?",
    qHi: "मेरा क्लेम गलत तरीके से रिजेक्ट हुआ। क्या बिना कोर्ट मदद मिलेगी?",
    a: "Yes. Check your case under Court & Claims, match relevant Supreme Court rulings, and escalate free via Company GRO (14 days) → IRDAI Bima Bharosa → Insurance Ombudsman (up to ₹50 Lakh).",
    aHi: "हाँ। 'कोर्ट व क्लेम मदद' में अपना केस जांचें, सुप्रीम कोर्ट फैसले जोड़ें और मुफ़्त GRO → बीमा भरोसा → बीमा लोकपाल (₹50 लाख तक) में शिकायत करें।",
  },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function HomePage() {
  const { setSpotlightOpen, triggerInstallPWA, setInfoModal, airGappedMode, theme, lang, t } =
    useAppShell();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [stats, setStats] = useState({
    insurers: BUNDLED_DATA.insurers.length,
    plans: BUNDLED_DATA.plans.length,
    rulings: BUNDLED_DATA.rulings.length,
    schemes: BUNDLED_DATA.govtSchemes.length,
  });

  // Live Community Reviews & Feature Suggestions (Zero Fake/Prefilled Data)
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
  const [revTurnstileToken, setRevTurnstileToken] = useState("");
  const [revTurnstileReset, setRevTurnstileReset] = useState(0);

  const [sugAlias, setSugAlias] = useState("");
  const [sugType, setSugType] = useState("feature");
  const [sugCategory, setSugCategory] = useState("general");
  const [sugTitle, setSugTitle] = useState("");
  const [sugDesc, setSugDesc] = useState("");
  const [sugSubmitting, setSugSubmitting] = useState(false);
  const [sugNotice, setSugNotice] = useState("");
  const [sugTurnstileToken, setSugTurnstileToken] = useState("");
  const [sugTurnstileReset, setSugTurnstileReset] = useState(0);

  useEffect(() => {
    fetchPublicStats(airGappedMode).then(({ data }) => {
      if (data?.verified_catalog_coverage) {
        setStats({
          insurers: Math.max(
            data.verified_catalog_coverage.irdai_insurers_benchmarked,
            BUNDLED_DATA.insurers.length
          ),
          plans: Math.max(
            data.verified_catalog_coverage.public_cis_plans_indexed,
            BUNDLED_DATA.plans.length
          ),
          rulings: Math.max(
            data.verified_catalog_coverage.supreme_court_rulings_indexed,
            BUNDLED_DATA.rulings.length
          ),
          schemes: Math.max(
            (data.verified_catalog_coverage as any).public_govt_schemes_indexed || 0,
            BUNDLED_DATA.govtSchemes.length
          ),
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
      setRevNotice(
        lang === "hi"
          ? "कृपया एक छोटा नाम (कम से कम 2 अक्षर) और अनुभव (कम से कम 12 अक्षर) लिखें।"
          : "Please enter a short alias (2+ chars) and review (12+ chars)."
      );
      return;
    }
    const requireTurnstile =
      Boolean(TURNSTILE_SITE_KEY) &&
      !airGappedMode &&
      (typeof navigator === "undefined" || navigator.onLine !== false);
    if (requireTurnstile && !revTurnstileToken) {
      setRevNotice(
        lang === "hi"
          ? "कृपया सबमिट करने से पहले Cloudflare मानव जांच पूरी करें।"
          : "Please complete the Cloudflare human check before publishing."
      );
      return;
    }
    setRevSubmitting(true);
    setRevNotice("");
    const { data, error } = await submitReviewAPI(
      {
        display_alias: revAlias.trim(),
        role_label: revRole.trim() || (lang === "hi" ? "पॉलिसीधारक" : "Policyholder"),
        category: revCategory,
        rating: revRating,
        comment: revComment.trim(),
        ...(revTurnstileToken ? { turnstile_token: revTurnstileToken } : {}),
      },
      airGappedMode
    );
    setRevSubmitting(false);
    setRevTurnstileToken("");
    setRevTurnstileReset((k) => k + 1);
    if (error || !data) {
      setRevNotice(
        error ||
          (lang === "hi"
            ? "सत्यापन विफल रहा। कृपया पुनः प्रयास करें।"
            : "Verification failed. Please try again.")
      );
      return;
    }
    setReviews((prev) => [data, ...prev]);
    setRevAlias("");
    setRevRole("");
    setRevComment("");
    setRevRating(5);
    setShowReviewForm(false);
    setRevNotice(
      lang === "hi"
        ? "धन्यवाद! आपका सुरक्षित रिव्यू प्रकाशित हो गया है।"
        : "Thank you! Your review has been published."
    );
  };

  const handleSubmitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sugAlias.trim().length < 2 || sugTitle.trim().length < 5 || sugDesc.trim().length < 12) {
      setSugNotice(
        lang === "hi"
          ? "कृपया नाम, छोटा शीर्षक (5+ अक्षर) और विवरण (12+ अक्षर) भरें।"
          : "Please fill alias, concise title (5+ chars), and details (12+ chars)."
      );
      return;
    }
    const requireTurnstile =
      Boolean(TURNSTILE_SITE_KEY) &&
      !airGappedMode &&
      (typeof navigator === "undefined" || navigator.onLine !== false);
    if (requireTurnstile && !sugTurnstileToken) {
      setSugNotice(
        lang === "hi"
          ? "कृपया सबमिट करने से पहले Cloudflare मानव जांच पूरी करें।"
          : "Please complete the Cloudflare human check before submitting."
      );
      return;
    }
    setSugSubmitting(true);
    setSugNotice("");
    const { data, error } = await submitSuggestionAPI(
      {
        display_alias: sugAlias.trim(),
        suggestion_type: sugType,
        category: sugCategory,
        title: sugTitle.trim(),
        description: sugDesc.trim(),
        ...(sugTurnstileToken ? { turnstile_token: sugTurnstileToken } : {}),
      },
      airGappedMode
    );
    setSugSubmitting(false);
    setSugTurnstileToken("");
    setSugTurnstileReset((k) => k + 1);
    if (error || !data) {
      setSugNotice(
        error ||
          (lang === "hi"
            ? "सत्यापन विफल रहा। कृपया पुनः प्रयास करें।"
            : "Verification failed. Please try again.")
      );
      return;
    }
    setSuggestions((prev) => [data, ...prev]);
    setSugAlias("");
    setSugTitle("");
    setSugDesc("");
    setShowSuggestionForm(false);
    setSugNotice(
      lang === "hi"
        ? "धन्यवाद! आपका सुझाव समुदाय सूची में जुड़ गया है।"
        : "Thank you! Your suggestion has been added to our community list."
    );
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
          HERO — Clean Editorial Paper Daylight / Warm Obsidian Dark Canvas
         ===================================================================== */}
      <section className="relative isolate w-full overflow-hidden border-b border-hairline bg-canvas">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none"
          style={{
            background:
              theme === "dark"
                ? "radial-gradient(ellipse 75% 55% at 50% 0%, rgba(77,154,116,0.10) 0%, transparent 70%)"
                : "radial-gradient(ellipse 75% 55% at 50% 0%, rgba(25,77,51,0.06) 0%, transparent 70%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 pb-12 pt-10 text-center sm:px-6 sm:pb-16 sm:pt-16">
          {/* Sleek Mobile-Safe Security-First Capsule */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex max-w-full items-center justify-center gap-2 rounded-full border border-sage/35 bg-elevated px-3.5 py-1.5 text-xs font-semibold text-ink shadow-pill sm:gap-2.5 sm:px-5 sm:py-2 sm:text-sm"
          >
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage/15 text-sage sm:h-7 sm:w-7">
              <Lock className="security-lock-blink h-3.5 w-3.5 stroke-[2.3] sm:h-4 sm:w-4" />
            </span>
            <span className="leading-snug">{t.hero.securityCapsule}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-5 max-w-[320px] font-serif text-[32px] font-medium leading-[1.12] tracking-tight text-ink sm:mt-6 sm:max-w-3xl sm:text-5xl lg:text-6xl"
          >
            {t.hero.headlinePrefix}{" "}
            <em className="italic text-sage">{t.hero.headlineEm}</em>{" "}
            {t.hero.headlineSuffix}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-4 max-w-[300px] text-[15px] font-normal leading-relaxed text-muted sm:mt-5 sm:max-w-xl sm:text-lg"
          >
            {t.hero.subtitle}
          </motion.p>

          {/* Unmistakable Primary Theme Buttons (100% Solid High-Contrast Backgrounds!) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.13, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-7 flex max-w-md flex-col items-stretch justify-center gap-3 sm:mt-8 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
          >
            <Link
              href="/tools/recommend?category=health"
              className="btn-primary text-sm sm:px-7 sm:py-3.5 sm:text-[15px]"
            >
              {t.hero.ctaCompare}
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/tools/xray"
              className="btn-secondary bg-elevated text-sm shadow-pill sm:px-6 sm:py-3.5 sm:text-[15px]"
            >
              <FileSearch className="h-4 w-4" />
              {t.hero.ctaAudit}
            </Link>

            <button
              type="button"
              onClick={() => setSpotlightOpen(true)}
              className="hidden items-center justify-center gap-2 rounded-full border border-sage/35 bg-elevated px-4 py-3 text-xs font-semibold text-ink shadow-pill transition hover:border-sage hover:text-sage sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5 text-sage" />
              {t.hero.ctaSearch}
            </button>
          </motion.div>

          {/* Clean 4-Number Coverage Bar (100% Solid Opaque Cards — WCAG AAA Contrast!) */}
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-2.5 sm:mt-14 sm:grid-cols-4 sm:gap-3">
            {[
              {
                label: t.hero.statInsurers,
                val: `${stats.insurers}+`,
              },
              {
                label: t.hero.statPlans,
                val: `${stats.plans}+`,
              },
              {
                label: t.hero.statRulings,
                val: `${stats.rulings}+`,
              },
              {
                label: t.hero.statSchemes,
                val: `${stats.schemes}+`,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-hairline bg-elevated px-3.5 py-3 text-center shadow-pill sm:px-4"
              >
                <div className="font-mono text-xl font-bold tabular-nums text-sage sm:text-2xl">
                  {item.val}
                </div>
                <div className="mt-0.5 text-xs font-medium text-ink/80">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          CORE TOOLS — Short, Scannable Cards with Clear Clickable Buttons
         ===================================================================== */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-3xl font-medium text-ink sm:text-4xl">
            {t.landing.startHeading}
          </h2>
          <Link href="/tools/simulators" className="btn-secondary-sm">
            <Calculator className="h-3.5 w-3.5" />
            {t.landing.simLink}
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {WORKFLOW_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.title}
                href={tile.href}
                className={`bento-card group flex flex-col justify-between rounded-[20px] p-5 sm:p-6 ${tile.spanClass}`}
              >
                <div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage/10 text-sage">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3.5 font-serif text-2xl font-medium text-ink transition group-hover:text-sage">
                    {lang === "hi" ? tile.titleHi : tile.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {lang === "hi" ? tile.descHi : tile.desc}
                  </p>
                </div>
                <div className="mt-5">
                  <span className="btn-secondary-sm group-hover:border-sage group-hover:bg-sage group-hover:text-[rgb(var(--accent-sage-ink))]">
                    {t.landing.openWorkspace}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Compare by Insurance Type — Clean Compact Grid */}
        <div className="mt-12">
          <div className="mb-4">
            <h3 className="font-serif text-2xl font-medium text-ink sm:text-3xl">
              {t.landing.catEyebrow}
            </h3>
            <p className="mt-1 text-sm text-muted">{t.landing.catSub}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <Link
                  key={c.key}
                  href={c.href}
                  className="bento-card group flex items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage/10 text-sage">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-ink transition group-hover:text-sage">
                        {lang === "hi" ? c.labelHi : c.label}
                      </div>
                      <div className="truncate text-xs text-muted">
                        {lang === "hi" ? c.subHi : c.sub}
                      </div>
                    </div>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage/10 text-sage transition group-hover:bg-sage group-hover:text-[rgb(var(--accent-sage-ink))]">
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Live Browser Showcase */}
      <HowItWorksShowcase />

      {/* =====================================================================
          CENTERPIECE ARTWORK — Full Uncropped Fit Across Both Mobile & Laptop
         ===================================================================== */}
      <section className="relative overflow-hidden bg-canvas pt-10 sm:pt-14">
        {/* Header & Primary CTA Positioned Cleanly ABOVE the Artwork (Zero Lens Overlap!) */}
        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-5 text-center">
          <span className="inline-block rounded-full border border-sage/25 bg-elevated px-3.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-sage shadow-sm">
            {lang === "hi" ? "हर भारतीय परिवार का निष्पक्ष साथी" : "BUILT FOR EVERY INDIAN FAMILY"}
          </span>
          <h2 className="mt-3.5 font-serif text-[30px] font-medium italic leading-[1.12] tracking-tight text-ink sm:text-5xl">
            {lang === "hi"
              ? "क्लेम के दिन से पहले हर पॉलिसी के भीतर का सच देखें।"
              : "see what's really inside every page—before claim day."}
          </h2>
          <div className="mt-5">
            <Link
              href="/tools/recommend?category=health"
              className="btn-primary text-sm sm:px-7 sm:py-3.5"
            >
              {lang === "hi" ? "निःशुल्क तुलना शुरू करें" : "Compare Plans Free"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Full Uncropped 16:9 Magnifying-Glass Painting (All 5 Icons & Handle Visible on Every Screen!) */}
        <div className="relative mx-auto -mt-6 w-full max-w-5xl px-2 sm:-mt-16 sm:px-6 lg:-mt-24">
          <div className="relative overflow-hidden rounded-3xl">
            <Image
              src="/art/policy-clarity.jpg"
              alt="Brass magnifying glass clearing fine-print fog over insurance policy folders into clear icons for home, car, shield, travel, and jewellery"
              width={1600}
              height={900}
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 1024px"
              className={`h-auto w-full object-contain transition-opacity duration-500 ${
                theme === "dark" ? "opacity-85 brightness-90" : "opacity-100"
              }`}
            />
            {/* Soft seamless edge blends into page canvas */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-canvas to-transparent sm:h-28"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-canvas to-transparent sm:h-16"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-16 bg-gradient-to-r from-canvas to-transparent sm:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-16 bg-gradient-to-l from-canvas to-transparent sm:block"
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          COMMUNITY REVIEWS & FEATURE SUGGESTIONS (100% Bilingual, Zero Version Jargon)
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
              className="btn-primary-sm"
            >
              <Star className="h-3.5 w-3.5" />
              {t.landing.leaveReview}
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedbackTab("suggestions");
                setShowSuggestionForm((v) => !v);
                setShowReviewForm(false);
              }}
              className="btn-secondary-sm"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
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
            {t.landing.reviewsTab} ({reviews.length})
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
            {t.landing.suggestionsTab} ({suggestions.length})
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
              <label className="editorial-eyebrow">
                {lang === "hi" ? "डिस्प्ले नाम (असली नाम ज़रूरी नहीं)" : "Display Alias (No Real Name Needed)"}
              </label>
              <input
                value={revAlias}
                onChange={(e) => setRevAlias(e.target.value)}
                placeholder={lang === "hi" ? "जैसे: BengaluruReader" : "e.g. BengaluruReader"}
                className="field-input"
                required
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "शहर / संदर्भ (वैकल्पिक)" : "City / Context (Optional)"}
              </label>
              <input
                value={revRole}
                onChange={(e) => setRevRole(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "जैसे: माता-पिता की हेल्थ पॉलिसी जांची"
                    : "e.g. Checked Parents' Health Policy"
                }
                className="field-input"
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">{lang === "hi" ? "श्रेणी" : "Category"}</label>
              <select
                value={revCategory}
                onChange={(e) => setRevCategory(e.target.value)}
                className="field-input"
              >
                <option value="health">{t.nav.catHealth}</option>
                <option value="term_life">{t.nav.catTerm}</option>
                <option value="motor">{t.nav.catMotor}</option>
                <option value="travel">{t.nav.catTravel}</option>
                <option value="home">{t.nav.catHome}</option>
                <option value="jewellery">{t.nav.catJewellery}</option>
                <option value="corporate_ghi">
                  {lang === "hi" ? "कॉर्पोरेट GHI" : "Corporate GHI"}
                </option>
                <option value="general">
                  {lang === "hi" ? "सामान्य अनुभव" : "General Experience"}
                </option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "रेटिंग (1–5)" : "Rating (1–5)"}
              </label>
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
              <label className="editorial-eyebrow">
                {lang === "hi"
                  ? "आपका ईमानदार अनुभव (निजी जानकारी स्वतः छिप जाती है)"
                  : "Your Honest Review (Personal IDs Masked Automatically)"}
              </label>
              <textarea
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "बताएं क्या उपयोगी लगा, कौन सी छिपी शर्त पकड़ी गई, या क्या बेहतर हो सकता है..."
                    : "Share what worked well, what clause trap you caught, or what felt helpful..."
                }
                className="field-input"
                required
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
              <TurnstileWidget
                onVerify={setRevTurnstileToken}
                onExpire={() => setRevTurnstileToken("")}
                onError={() => setRevTurnstileToken("")}
                resetKey={revTurnstileReset}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewForm(false);
                    setRevTurnstileToken("");
                  }}
                  className="rounded-full border border-hairline px-4 py-2 text-xs text-muted hover:text-ink"
                >
                  {lang === "hi" ? "रद्द करें" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={revSubmitting}
                  className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas"
                >
                  {revSubmitting
                    ? lang === "hi"
                      ? "सहेजा जा रहा है..."
                      : "Saving..."
                    : lang === "hi"
                    ? "रिव्यू प्रकाशित करें"
                    : "Publish Review"}
                </button>
              </div>
            </div>
          </form>
        )}

        {showSuggestionForm && (
          <form
            onSubmit={handleSubmitSuggestion}
            className="bento-card wf-fade mt-5 grid gap-4 rounded-3xl p-6 sm:grid-cols-2"
          >
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "डिस्प्ले नाम" : "Display Alias"}
              </label>
              <input
                value={sugAlias}
                onChange={(e) => setSugAlias(e.target.value)}
                placeholder={lang === "hi" ? "जैसे: ReaderIN" : "e.g. ReaderIN"}
                className="field-input"
                required
              />
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">{lang === "hi" ? "प्रकार" : "Type"}</label>
              <select
                value={sugType}
                onChange={(e) => setSugType(e.target.value)}
                className="field-input"
              >
                <option value="feature">
                  {lang === "hi" ? "नया फीचर विचार" : "New Feature Idea"}
                </option>
                <option value="new_instrument">
                  {lang === "hi"
                    ? "नया सुरक्षा विकल्प (बॉन्ड / एन्युटी / ग्रुप)"
                    : "New Safety-Haven Plan (Bonds / Annuities / Group)"}
                </option>
                <option value="change_request">
                  {lang === "hi" ? "डिज़ाइन या उपयोगिता सुधार" : "UI / Workflow Improvement"}
                </option>
                <option value="bug_fix">
                  {lang === "hi" ? "त्रुटि या डेटा सुधार" : "Bug / Data Correction"}
                </option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">{lang === "hi" ? "क्षेत्र" : "Area"}</label>
              <select
                value={sugCategory}
                onChange={(e) => setSugCategory(e.target.value)}
                className="field-input"
              >
                <option value="general">{lang === "hi" ? "सामान्य" : "General"}</option>
                <option value="bonds_safety_haven">
                  {lang === "hi" ? "बॉन्ड व सुरक्षा योजनाएँ" : "Bonds & Safety-Haven Plans"}
                </option>
                <option value="health">{t.nav.catHealth}</option>
                <option value="term_life">{t.nav.catTerm}</option>
                <option value="motor">{t.nav.catMotor}</option>
                <option value="legal">{t.nav.rulingsDisputes}</option>
              </select>
            </div>
            <div className="form-field">
              <label className="editorial-eyebrow">
                {lang === "hi" ? "संक्षिप्त शीर्षक" : "Short Title"}
              </label>
              <input
                value={sugTitle}
                onChange={(e) => setSugTitle(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "जैसे: सॉवरेन बॉन्ड और एन्युटी तुलना जोड़ें"
                    : "e.g. Add Sovereign Bond & Annuity comparator"
                }
                className="field-input"
                required
              />
            </div>
            <div className="form-field sm:col-span-2">
              <label className="editorial-eyebrow">{lang === "hi" ? "विवरण" : "Details"}</label>
              <textarea
                rows={3}
                value={sugDesc}
                onChange={(e) => setSugDesc(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "बताएं आप कौन सी समस्या हल करवाना चाहते हैं या क्या नया फीचर जोड़ना चाहिए..."
                    : "Describe the problem you want solved or the feature you would like added..."
                }
                className="field-input"
                required
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
              <TurnstileWidget
                onVerify={setSugTurnstileToken}
                onExpire={() => setSugTurnstileToken("")}
                onError={() => setSugTurnstileToken("")}
                resetKey={sugTurnstileReset}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSuggestionForm(false);
                    setSugTurnstileToken("");
                  }}
                  className="rounded-full border border-hairline px-4 py-2 text-xs text-muted hover:text-ink"
                >
                  {lang === "hi" ? "रद्द करें" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={sugSubmitting}
                  className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas"
                >
                  {sugSubmitting
                    ? lang === "hi"
                      ? "सहेजा जा रहा है..."
                      : "Saving..."
                    : lang === "hi"
                    ? "सुझाव सबमिट करें"
                    : "Submit Suggestion"}
                </button>
              </div>
            </div>
          </form>
        )}

        {feedbackTab === "reviews" ? (
          reviews.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-dashed border-hairline bg-surface/65 px-6 py-10 text-center">
              <Sparkles className="mx-auto h-6 w-6 text-sage" />
              <h3 className="mt-2 font-serif text-xl font-medium text-ink">
                {t.landing.emptyReviewsTitle}
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
                {t.landing.emptyReviewsBody}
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
              {t.landing.emptySugTitle}
            </h3>
            <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-muted">
              {t.landing.emptySugBody}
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
                    {lang === "hi" ? "सुझावकर्ता:" : "Submitted by"} {s.display_alias} · {s.category}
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
          HIGH-TRUST FAQS + FREE BANNER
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

        {/* Unified Independent Sponsor Slot + Free-Forever Editorial Banner */}
        <div className="bento-card mt-10 rounded-[24px] border border-dashed border-hairline bg-surface/95 p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sage/30 bg-sage/10 px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] text-sage">
                <Megaphone className="h-3 w-3 shrink-0" />
                <span>
                  {lang === "hi"
                    ? "स्वतंत्र स्पॉन्सर स्लॉट · 0 बीमा विज्ञापन"
                    : "Independent Sponsor Slot · Zero Insurer Ads"}
                </span>
              </span>
              <h3 className="mt-2.5 font-serif text-2xl font-medium text-ink">
                {t.landing.freeTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {lang === "hi"
                  ? "WhatsInPolicy किसी भी बीमा कंपनी या ब्रोकर से ₹0 कमीशन लेता है। इसे हर भारतीय परिवार के लिए मुफ़्त रखने हेतु आप ऐप इंस्टॉल कर सकते हैं, स्वैच्छिक सहयोग कर सकते हैं, या नैतिक गैर-बीमा ब्रांड के रूप में यह स्टेटिक ज़ीरो-ट्रैकिंग स्लॉट बुक कर सकते हैं।"
                  : "WhatsInPolicy takes ₹0 from insurance companies or brokers. Help keep every tool free for Indian families—install it as an app, support us directly, or reserve this static, zero-tracking placement for an ethical non-insurance brand."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 lg:shrink-0">
              <button
                type="button"
                onClick={triggerInstallPWA}
                className="btn-secondary-sm"
              >
                <Download className="h-3.5 w-3.5" /> {t.nav.installApp}
              </button>
              <a
                href={SPONSOR_REDIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary-sm"
              >
                <Megaphone className="h-3.5 w-3.5" />
                {lang === "hi" ? "स्पॉन्सर स्लॉट ↗" : "Sponsor a Slot ↗"}
              </a>
              <a
                href={DONATE_REDIRECT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary-sm"
              >
                <HeartHandshake className="h-3.5 w-3.5" />
                {lang === "hi" ? "सहयोग करें ↗" : "Donate · Keep Free ↗"}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          EDITORIAL FOOTER — Strikethrough Manifesto + 4-Col (2x2 Mobile) Grid
         ===================================================================== */}
      <footer className="paper-grain border-t border-hairline bg-surface/85 pb-8 pt-12 sm:pt-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Top Signature Strikethrough Manifesto ("Claim insurance protected. / stressed") */}
          <div className="mb-10 flex flex-col justify-between gap-6 border-b border-hairline pb-10 sm:flex-row sm:items-end">
            <div className="flex flex-wrap items-start gap-x-3 font-serif text-3xl font-medium tracking-tight text-ink sm:text-5xl">
              <span>{lang === "hi" ? "बीमा चुनें" : "Claim insurance"}</span>
              <span className="inline-flex flex-col leading-[1.05]">
                <span className="italic text-sage">
                  {lang === "hi" ? "भरोसे से।" : "protected."}
                </span>
                <span className="text-2xl text-subtle/60 line-through decoration-verdict-red/50 decoration-2 sm:text-4xl">
                  {lang === "hi" ? "उलझन में" : "stressed"}
                </span>
              </span>
            </div>

            <div className="max-w-xs text-xs leading-relaxed text-muted">
              {t.landing.footerAboutBody}
            </div>
          </div>

          {/* 4 Balanced Link Columns — Clean 2x2 Grid on Mobile, 4 Columns on Desktop */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 pb-10 sm:grid-cols-4">
            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "मुख्य उपकरण" : "Products"}
              </div>
              <div>
                <Link href="/tools/recommend?category=health" className="text-muted transition hover:text-sage">
                  {t.nav.compareBuy}
                </Link>
              </div>
              <div>
                <Link href="/tools/xray" className="text-muted transition hover:text-sage">
                  {t.nav.policyXray}
                </Link>
              </div>
              <div>
                <Link href="/tools/simulators" className="text-muted transition hover:text-sage">
                  {t.nav.simulators}
                </Link>
              </div>
              <div>
                <Link href="/tools/insurers" className="text-muted transition hover:text-sage">
                  {t.nav.insurers}
                </Link>
              </div>
              <div>
                <Link href="/tools/schemes" className="text-muted transition hover:text-sage">
                  {t.nav.publicSchemes}
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "उपभोक्ता गाइड" : "Guides"}
              </div>
              <div>
                <Link href="/tools/simulators" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "रूम-रेंट कटौती गाइड" : "Room-Rent Deduction Guide"}
                </Link>
              </div>
              <div>
                <Link href="/tools/recommend?category=motor" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "मोटर NCB व फ्लड गाइड" : "Motor NCB & Flood Guide"}
                </Link>
              </div>
              <div>
                <Link href="/tools/recommend?category=health" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "वरिष्ठ माता-पिता बीमा गाइड" : "Parents & Seniors Health"}
                </Link>
              </div>
              <div>
                <Link href="/tools/legal" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "IRDAI पोर्टेबिलिटी प्लेबुक" : "IRDAI Portability Playbook"}
                </Link>
              </div>
              <div>
                <Link href="/tools/legal" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "बीमा लोकपाल 3-चरणीय गाइड" : "Ombudsman 3-Tier Guide"}
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "पारदर्शिता" : "Transparency"}
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setInfoModal("install")}
                  className="text-left text-muted transition hover:text-sage"
                >
                  {t.nav.installApp}
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setInfoModal("sponsor")}
                  className="text-left text-muted transition hover:text-sage"
                >
                  {t.nav.sponsorSlot}
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => setInfoModal("donate")}
                  className="text-left text-muted transition hover:text-sage"
                >
                  {t.nav.donateFree}
                </button>
              </div>
              <div>
                <Link href="/tools/insurers" className="text-muted transition hover:text-sage">
                  {lang === "hi" ? "IRDAI NL-37 व L-39 डेटा" : "IRDAI NL-37 & L-39 Data"}
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="editorial-eyebrow mb-2 text-ink">
                {lang === "hi" ? "संपर्क व समुदाय" : "Connect"}
              </div>
              <div>
                <a
                  href="https://github.com/SRUJANKUMAR-510/whatsinpolicy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  GitHub Open Source ↗
                </a>
              </div>
              <div>
                <a
                  href={SPONSOR_REDIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  {lang === "hi" ? "स्पॉन्सर पूछताछ ↗" : "Sponsor Inquiry ↗"}
                </a>
              </div>
              <div>
                <a
                  href={DONATE_REDIRECT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  {lang === "hi" ? "समुदाय सहयोग ↗" : "GitHub Sponsors ↗"}
                </a>
              </div>
              <div>
                <a
                  href="https://github.com/SRUJANKUMAR-510/whatsinpolicy/issues/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted transition hover:text-sage"
                >
                  {lang === "hi" ? "सुझाव / बग रिपोर्ट ↗" : "Report an Issue ↗"}
                </a>
              </div>
            </div>
          </div>

          <div className="select-none overflow-hidden border-t border-hairline pt-6 text-center">
            <div className="font-serif text-4xl font-medium tracking-tight text-ink/15 sm:text-7xl md:text-8xl">
              WhatsInPolicy
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-subtle">
              <span>{lang === "hi" ? "कोई लॉगिन नहीं" : "No Login"}</span>
              <span>{lang === "hi" ? "0 कुकीज़" : "0 Cookies"}</span>
              <span>{lang === "hi" ? "कोई फ़ोन नंबर नहीं" : "No Phone Number"}</span>
              <span>{lang === "hi" ? "0 स्पैम कॉल" : "0 Spam Calls"}</span>
              <span>{lang === "hi" ? "0% कमीशन" : "0% Commission"}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
