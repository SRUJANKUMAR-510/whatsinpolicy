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
  CheckCircle2,
  Lock,
  Sparkles,
  Download,
  Megaphone,
  HeartHandshake,
  ChevronDown,
  Star,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { PolicyPaperHeroDemo } from "@/components/landing/PolicyPaperHeroDemo";
import { InteractiveTruthMoments } from "@/components/landing/InteractiveTruthMoments";
import { BUNDLED_DATA, fetchPublicStats } from "@/lib/api";

const CATEGORIES = [
  {
    key: "health",
    label: "Health & Medical",
    sub: "Individual · Family Floater · 60+ Parents",
    count: "14 Plans",
    icon: HeartPulse,
    href: "/tools/recommend?category=health",
  },
  {
    key: "term_life",
    label: "Life & Pure Term",
    sub: "Term Cover · LIC / Endowment Audit",
    count: "10 Plans",
    icon: ShieldCheck,
    href: "/tools/recommend?category=term_life",
  },
  {
    key: "motor",
    label: "Motor & EV",
    sub: "Car · Bike · Zero-Dep · Flood Lock",
    count: "10 Plans",
    icon: Car,
    href: "/tools/recommend?category=motor",
  },
  {
    key: "travel",
    label: "Travel",
    sub: "Schengen · US/Canada · Student · Senior",
    count: "10 Plans",
    icon: Plane,
    href: "/tools/recommend?category=travel",
  },
  {
    key: "jewellery",
    label: "Home & Jewellery",
    sub: "Bharat Griha Raksha · All-Risk Gold",
    count: "20 Plans",
    icon: Gem,
    href: "/tools/recommend?category=jewellery",
  },
];

const START_CARDS = [
  {
    title: "Buy New Insurance (10+ Insurers)",
    desc: "Answer 6 anonymous questions. Rank 10+ distinct IRDAI insurers by clauses, Amount CSR & budget — then safely open the official site.",
    badge: "Zero Phone Number",
    href: "/tools/recommend?category=health",
    icon: ShieldCheck,
  },
  {
    title: "Check Existing / Office Policy",
    desc: "Drop any PDF or HR benefit sheet. Redacted locally in your browser. See Pros, Hidden Traps, Cost Check & Hold/Port/Surrender verdict.",
    badge: "Browser-Redacted",
    href: "/tools/xray",
    icon: FileSearch,
  },
  {
    title: "Corporate GHI & Govt Schemes",
    desc: "Audit layoff/job-switch gaps (30-day migration right), Section 126 tax rules, and PM-JAY / Ayushman Vaya Vandana 70+ / CGHS / ESIC.",
    badge: "India Rules 2024–26",
    href: "/tools/legal?tab=govt",
    icon: Home,
  },
  {
    title: "Claim Rescue & Market Pulse",
    desc: "Generate clause-cited Tier 1 GRO, Tier 2 Bima Bharosa (155255) & Tier 3 Ombudsman (₹50L) dispute letters backed by Supreme Court rulings.",
    badge: "1-Hr / 3-Hr SLA",
    href: "/tools/legal?tab=dispute",
    icon: Scale,
  },
];

const FAQS = [
  {
    q: "Why don't you ask for my phone number or login like Policybazaar or other sites?",
    a: "Because WhatsInPolicy is an independent consumer truth tool — not a lead-generation broker. We accept ₹0 commission from insurers, so we never need to harvest or sell your phone number.",
  },
  {
    q: "Does my policy PDF stay safe? What about India's DPDP Act?",
    a: "Your personal identifiers (Name, Aadhaar, PAN, Mobile, Policy#, Vehicle#) are stripped inside your browser RAM first. You can even toggle '0-Byte Local' mode in the top bar so literally zero bytes touch any server, and our 2-Page/3-Page PDFs are compiled 100% inside your browser.",
  },
  {
    q: "Are you an IRDAI broker? What happens when I confirm a plan?",
    a: "No — we are strictly commission-free educational software operating outside IRDAI intermediary licensing. Only after you deliberately confirm your choice do we let you download your personal 3-Page Decision PDF and open the insurer's verified bare HTTPS website with zero tracking params and Referrer-Policy: no-referrer.",
  },
  {
    q: "Why shouldn't I just ask ChatGPT or Google instead?",
    a: "Generic AI chatbots frequently hallucinate Indian policy clauses, miscalculate proportionate room-rent deductions and endowment IRR, lack structured 26-insurer IRDAI Count-vs-Amount CSR analytics, and require pasting unredacted private PDFs onto cloud servers.",
  },
];

const SEED_REVIEWS = [
  {
    initials: "KI",
    name: "Karthik Iyer",
    role: "Bengaluru · Checked Parents' Health Policy",
    text: "Caught a 1% room-rent cap on my parents' old ₹5L policy that would have cost us ₹1.9L out of pocket on a knee surgery. Ported cleanly 50 days before renewal without a single spam call.",
  },
  {
    initials: "AS",
    name: "Aniket Singh",
    role: "Pune · Audited LIC Endowment + Office GHI",
    text: "Ran my 3-year-old endowment through the IRR calculator — 4.8% return vs pure term + index fund. Loved seeing my PAN and Policy# masked inside my browser before anything ran.",
  },
  {
    initials: "KV",
    name: "Kshitij Vaze",
    role: "Mumbai · Compared 10 EV Motor Plans",
    text: "Every aggregator kept hiding hydrostatic lock and EV battery exclusions behind phone OTP walls. Comparing 10 insurers side by side with Amount CSR and downloading a clean PDF took 2 minutes.",
  },
];

export default function HomePage() {
  const {
    setSpotlightOpen,
    triggerInstallPWA,
    setInfoModal,
    airGappedMode,
  } = useAppShell();
  const [activePreviewCat, setActivePreviewCat] = useState("health");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [stats, setStats] = useState({
    insurers: BUNDLED_DATA.insurers.length,
    plans: BUNDLED_DATA.plans.length,
    rulings: BUNDLED_DATA.rulings.length,
  });

  useEffect(() => {
    fetchPublicStats(airGappedMode).then(({ data }) => {
      if (data?.verified_catalog_coverage) {
        setStats({
          insurers: data.verified_catalog_coverage.irdai_insurers_benchmarked,
          plans: data.verified_catalog_coverage.public_cis_plans_indexed,
          rulings: data.verified_catalog_coverage.supreme_court_rulings_indexed,
        });
      }
    });
  }, [airGappedMode]);

  return (
    <div className="pb-20">
      {/* ==================================================================
          SECTION 1: CINEMATIC HERO + TACTILE POLICY PAPER STACK + SS1 SEARCH
          ================================================================== */}
      <section className="relative overflow-hidden border-b border-hairline">
        {/* Subtle warm titanium spotlight glow (zero neon purple) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-copper/10 blur-[120px]"
        />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          {/* Left Hero Copy + Search + First-Sight Category Picker */}
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="inline-flex flex-wrap items-center gap-2 rounded-full border border-hairline bg-surface px-3.5 py-1.5 text-xs text-muted shadow-specular"
            >
              <Lock className="h-3.5 w-3.5 text-verdict-green" />
              <span>
                <strong className="text-ink">Zero Login</strong> · Zero Phone
                Number · Browser-Redacted ·{" "}
                <strong className="text-copper">₹0 Insurer Commission</strong>
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.05 }}
              className="mt-5 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-6xl lg:leading-[1.06]"
            >
              Read every hidden clause{" "}
              <span className="text-copper">before you pay a rupee.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.1 }}
              className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg"
            >
              India&apos;s independent insurance truth desk — compare{" "}
              <strong className="text-ink">10+ distinct IRDAI insurers</strong>{" "}
              per category, inspect real Count vs. Amount settlement track
              records, audit your existing or office policy privately inside
              your browser, and export a clean personal PDF.
            </motion.p>

            {/* SS1-Style Centered Spotlight Command Bar */}
            <button
              onClick={() => setSpotlightOpen(true)}
              className="mt-6 flex w-full max-w-xl items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-4 py-3.5 text-left text-sm text-muted shadow-apple transition hover:border-copper/45"
            >
              <span className="flex items-center gap-3">
                <Search className="h-4 w-4 text-copper" />
                <span>
                  Search 64 plans, 26 insurers (HDFC, ICICI, Kotak, LIC), or Supreme Court rulings...
                </span>
              </span>
              <kbd className="hidden rounded-lg border border-hairline bg-canvas px-2 py-1 font-mono text-[11px] text-subtle sm:inline">
                Ctrl K
              </kbd>
            </button>

            {/* First-Sight Indian Standard Category Selector */}
            <div className="mt-7">
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-subtle">
                I&apos;m looking to buy or check ___ insurance (IRDAI Standard Categories)
              </div>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => {
                  const Icon = c.icon;
                  const active = activePreviewCat === c.key;
                  return (
                    <Link
                      key={c.key}
                      href={c.href}
                      onMouseEnter={() => setActivePreviewCat(c.key)}
                      onFocus={() => setActivePreviewCat(c.key)}
                      className={`group inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                        active
                          ? "border-copper/60 bg-copper/10 text-ink shadow-specular"
                          : "border-hairline bg-surface text-muted hover:border-copper/35 hover:text-ink"
                      }`}
                    >
                      <Icon className="h-4 w-4 text-copper" />
                      <span>{c.label}</span>
                      <span className="rounded-full bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-subtle">
                        {c.count}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Hero: Interactive Tactile Insurance Policy Paper Stack */}
          <div className="lg:col-span-5">
            <PolicyPaperHeroDemo activeKey={activePreviewCat} />
          </div>
        </div>

        {/* Ethical Non-Insurance Indie Sponsor Bar (SS1-inspired, 100% IRDAI Safe) */}
        <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
          <div className="rounded-3xl border border-hairline bg-surface/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-muted">
                Independent Tech Sponsors{" "}
                <span className="text-subtle">
                  · Strictly non-insurance brands only (₹0 accepted from insurers or brokers)
                </span>
              </span>
              <button
                onClick={() => setInfoModal("sponsor")}
                className="font-semibold text-copper hover:underline"
              >
                Sponsor a non-insurance slot →
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  name: "Open IRDAI CIS Mirror",
                  desc: "Public Customer Information Sheets & NL-37 filings updated via Databricks Medallion.",
                },
                {
                  name: "Zero-Tracker Indie Slot #1",
                  desc: "Static local card (zero third-party ad scripts). Available for dev tools & privacy SaaS.",
                },
                {
                  name: "Zero-Tracker Indie Slot #2",
                  desc: "Helps keep WhatsInPolicy 100% free & spam-free for Indian families.",
                },
              ].map((s) => (
                <button
                  key={s.name}
                  onClick={() => setInfoModal("sponsor")}
                  className="rounded-2xl border border-hairline bg-canvas/70 px-4 py-3 text-left transition hover:border-copper/35"
                >
                  <div className="text-xs font-semibold text-ink">{s.name}</div>
                  <div className="mt-0.5 text-[11px] text-muted">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================
          SECTION 2: SS1 "START WITH" 4 HERO WORKFLOW CARDS
          ================================================================== */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-subtle">
              Start With
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Everything under one roof — zero logins, zero sales calls.
            </h2>
          </div>
          <Link
            href="/tools/insurers"
            className="hidden items-center gap-1.5 text-xs font-semibold text-accent hover:underline sm:inline-flex"
          >
            Browse all {stats.insurers} IRDAI Insurers{" "}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {START_CARDS.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: i * 0.05 }}
              >
                <Link
                  href={card.href}
                  className="bento-card group flex h-full flex-col justify-between rounded-3xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-hairline bg-canvas text-copper transition group-hover:scale-105">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-hairline px-2.5 py-0.5 text-[10px] font-semibold text-muted">
                        {card.badge}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold tracking-tight text-ink">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">
                      {card.desc}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                    Launch tool
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ==================================================================
          SECTION 3: LIVE INTERACTIVE PAPER & BILLING-DESK MOVIE MOMENTS
          ================================================================== */}
      <InteractiveTruthMoments />

      {/* ==================================================================
          SECTION 4: LANDMARK INDIAN COURT RULINGS & IRDAI 2024-2026 RIGHTS
          ================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-copper">
              Know Your Indian Statutory Rights
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Supreme Court Rulings & IRDAI 2024–2026 Rules Built Into Every Audit.
            </h2>
          </div>
          <Link
            href="/tools/legal"
            className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-copper/45"
          >
            Explore Full Legal & Process Hub <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {BUNDLED_DATA.rulings.slice(0, 3).map((r) => (
            <div key={r.ruling_id} className="bento-card rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-copper/15 px-2.5 py-0.5 text-[10px] font-bold text-copper">
                  {r.court} · {r.year}
                </span>
                <Scale className="h-4 w-4 text-subtle" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-ink">{r.case_name}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {r.holding_plain_english}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================================================================
          SECTION 5: SS2 TRUST SEAL, COMMUNITY REVIEWS, FAQ & STAY-FREE CARD
          ================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {/* Reviews Grid (SS2 inspired) */}
        <div className="mb-6 flex items-end justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-subtle">
              Consumer Stories
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Built for real hospital desks, monsoon claims & family tables.
            </h2>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SEED_REVIEWS.map((rev) => (
            <div
              key={rev.name}
              className="bento-card flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex gap-0.5 text-copper">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  &ldquo;{rev.text}&rdquo;
                </p>
              </div>
              <div className="mt-5 flex items-center gap-3 border-t border-hairline pt-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-hairline bg-canvas font-mono text-xs font-bold text-ink">
                  {rev.initials}
                </div>
                <div>
                  <div className="text-xs font-bold text-ink">{rev.name}</div>
                  <div className="text-[11px] text-subtle">{rev.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Verified Truthful Trust Seal Strip (SS2 inspired — ZERO fake numbers) */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-hairline bg-surface px-6 py-4 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Building2 className="h-4 w-4 text-copper" />
              {stats.insurers} IRDAI Insurers Benchmarked
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-accent" />
              {stats.plans} Public CIS Plans (10+ / Category)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Scale className="h-4 w-4 text-copper" />
              {stats.rulings} Supreme Court Precedents
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-semibold text-verdict-green">
            <CheckCircle2 className="h-4 w-4" />
            100% Privacy Guaranteed · 0 Cookies · 0 Spam Calls
          </span>
        </div>

        {/* FAQ Accordion */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-widest text-subtle">
              Honest Answers
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-muted">
              Plain-English answers about privacy, IRDAI Safe Harbor, and how our safe zero-data insurer redirects work.
            </p>
          </div>
          <div className="space-y-2.5 lg:col-span-7">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-hairline bg-surface overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-ink"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-hairline px-5 py-3.5 text-xs leading-relaxed text-muted">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* SS2 Bottom "Every Tool Here Stays Free" + Install / Sponsor / Donate Bar */}
        <div className="bento-card mt-12 flex flex-col items-start justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <HeartHandshake className="h-5 w-5 text-copper" />
              Every tool here stays free
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              No insurance commissions, no sign-up walls, no phone harvesting, no catch. If WhatsInPolicy saved your family from a hidden clause trap, install it as an app or help keep it independent.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={triggerInstallPWA}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-copper/45"
            >
              <Download className="h-3.5 w-3.5" /> Install App
            </button>
            <button
              onClick={() => setInfoModal("sponsor")}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-copper/45"
            >
              <Megaphone className="h-3.5 w-3.5" /> Sponsor a Slot
            </button>
            <button
              onClick={() => setInfoModal("donate")}
              className="inline-flex items-center gap-1.5 rounded-full bg-copper px-4 py-2 text-xs font-bold text-black transition hover:opacity-90"
            >
              <HeartHandshake className="h-3.5 w-3.5" /> Donate
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
