"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  FileSearch,
  BarChart3,
  Scale,
  CheckCircle2,
  Lock,
  Info,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";

const STEPS = [
  {
    id: 0,
    short: "Privacy Shield",
    shortHi: "प्राइवेसी शील्ड",
    route: "whatsinpolicy / policy-xray",
    href: "/tools/xray",
    cta: "Try Policy X-Ray",
    ctaHi: "पॉलिसी एक्स-रे आज़माएँ",
    eyebrow: "STEP 01 · ON-DEVICE MASKING",
    eyebrowHi: "कदम 01 · डिवाइस पर गोपनीयता",
    title: "Your personal details never leave your device.",
    titleHi: "आपकी निजी जानकारी कभी आपके डिवाइस से बाहर नहीं जाती।",
    desc: "Name, PAN, Aadhaar, Mobile, Email, and Policy Number are masked automatically inside your browser before scanning.",
    descHi: "पॉलिसी जांच से पहले नाम, पैन, आधार, मोबाइल, ईमेल और पॉलिसी नंबर आपके ब्राउज़र में ही छिपा दिए जाते हैं।",
    icon: ShieldCheck,
  },
  {
    id: 1,
    short: "Clause X-Ray",
    shortHi: "शर्त एक्स-रे",
    route: "whatsinpolicy / clause-audit",
    href: "/tools/xray",
    cta: "Scan Your Policy",
    ctaHi: "पॉलिसी स्कैन करें",
    eyebrow: "STEP 02 · CLAUSE-BY-CLAUSE CHECK",
    eyebrowHi: "कदम 02 · हर शर्त की गहरी जांच",
    title: "Exposes hidden caps with exact rupee impact.",
    titleHi: "छिपी शर्तों और कटौतियों को स्पष्ट रुपये में दिखाता है।",
    desc: "Spots 1% room-rent caps, proportionate surgery deductions, mandatory co-pays, and monsoon flood exclusions before claim time.",
    descHi: "1% रूम-रेंट सीमा, आनुपातिक अस्पताल कटौती, को-पे और मानसून इंजन-लॉक जैसी शर्तों को क्लेम से पहले पकड़ता है।",
    icon: FileSearch,
  },
  {
    id: 2,
    short: "Insurer Record",
    shortHi: "कंपनी रिकॉर्ड",
    route: "whatsinpolicy / insurers",
    href: "/tools/insurers",
    cta: "Inspect 26+ Insurers",
    ctaHi: "बीमा कंपनियों का रिकॉर्ड देखें",
    eyebrow: "STEP 03 · IRDAI NL-37 & L-39",
    eyebrowHi: "कदम 03 · आधिकारिक IRDAI रिकॉर्ड",
    title: "Claims settled by count vs. rupees actually paid.",
    titleHi: "सिर्फ़ संख्या नहीं—असली रुपये का भुगतान रिकॉर्ड देखें।",
    desc: "Look past marketing CSR claims. Inspect Amount Paid Ratio, Complaints per 10,000 claims, Solvency, and 3-year trends side by side.",
    descHi: "विज्ञापन से आगे देखें। अमाउंट सेटलमेंट रेशियो, शिकायत दर, सॉल्वेंसी और 3 साल का IRDAI रुझान साथ देखें।",
    icon: BarChart3,
  },
  {
    id: 3,
    short: "Ombudsman Path",
    shortHi: "लोकपाल समाधान",
    route: "whatsinpolicy / dispute-resolution",
    href: "/tools/legal",
    cta: "Open Dispute Tools",
    ctaHi: "विवाद समाधान खोलें",
    eyebrow: "STEP 04 · ZERO-COURT ESCALATION",
    eyebrowHi: "कदम 04 · मुफ़्त कानूनी समाधान",
    title: "Resolve rightful claims without years in court.",
    titleHi: "बिना सालों अदालत के चक्कर लगाए सही क्लेम पाएं।",
    desc: "Verify your proofs, cite matching Supreme Court rulings, and draft free Tier 1 GRO → Bima Bharosa → Binding Ombudsman notices.",
    descHi: "दस्तावेज़ जांचें, सुप्रीम कोर्ट फैसले जोड़ें और मुफ़्त GRO → बीमा भरोसा → ₹50 लाख तक बाध्यकारी लोकपाल नोटिस बनाएँ।",
    icon: Scale,
  },
];

export function HowItWorksShowcase() {
  const { seniorMode, saveData, lang, t } = useAppShell();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (seniorMode || saveData || paused) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [seniorMode, saveData, paused]);

  const currentStep = STEPS[active];

  return (
    <section
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-7 text-center">
        <span className="editorial-eyebrow text-sage">{t.landing.howEyebrow}</span>
        <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.landing.howHeading}
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted">
          {lang === "hi"
            ? "किसी भी चरण पर टैप करें और देखें कि WhatsInPolicy बिना किसी लॉगिन या स्पैम के हर पॉलिसी को कैसे जांचता है।"
            : "Tap any step below to preview how WhatsInPolicy checks every Indian policy—with zero login and zero spam calls."}
        </p>
      </div>

      {/* Interactive Step Pills Linked by Arrows (Clean Wrap on Mobile, Single Row on Desktop) */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isActive = active === step.id;
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => {
                  setActive(step.id);
                  setPaused(true);
                }}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition duration-150 sm:px-4 ${
                  isActive
                    ? "border-sage bg-sage/12 text-sage shadow-sm ring-1 ring-sage/25"
                    : "border-hairline bg-elevated text-muted hover:border-sage/35 hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{lang === "hi" ? step.shortHi : step.short}</span>
              </button>
              {idx < STEPS.length - 1 && (
                <span aria-hidden="true" className="hidden text-xs text-subtle md:inline">
                  →
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Framed Interactive Live Browser Window Mockup */}
      <div className="relative overflow-hidden rounded-[28px] border border-hairline bg-gradient-to-br from-sage/12 via-surface to-copper/12 p-3 shadow-editorial sm:p-6">
        <div className="overflow-hidden rounded-[20px] border border-hairline bg-elevated shadow-pill">
          {/* Browser Window Top Chrome */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface/90 px-4 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-verdict-red/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-verdict-amber/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-verdict-green/60" />
            </div>

            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1 font-mono text-[11px] text-muted">
              <Lock className="h-3 w-3 shrink-0 text-sage" />
              <span className="truncate">{currentStep.route}</span>
            </div>

            <Link
              href={currentStep.href}
              className="hidden items-center gap-1 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-canvas transition hover:opacity-90 sm:inline-flex"
            >
              {lang === "hi" ? currentStep.ctaHi : currentStep.cta}
              <ArrowRight className="h-3 w-3 text-copper" />
            </Link>
          </div>

          {/* Interactive 2-Pane Preview Body */}
          <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:items-center">
            {/* Left Step Narrative */}
            <div key={`copy-${active}`} className="wf-fade space-y-3 lg:col-span-5">
              <span className="editorial-eyebrow text-sage">
                {lang === "hi" ? currentStep.eyebrowHi : currentStep.eyebrow}
              </span>
              <h3 className="font-serif text-2xl font-medium leading-snug text-ink sm:text-[26px]">
                {lang === "hi" ? currentStep.titleHi : currentStep.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                {lang === "hi" ? currentStep.descHi : currentStep.desc}
              </p>
              <div className="pt-1">
                <Link
                  href={currentStep.href}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-canvas transition hover:opacity-90"
                >
                  {lang === "hi" ? currentStep.ctaHi : currentStep.cta}
                  <ArrowRight className="h-3.5 w-3.5 text-copper" />
                </Link>
              </div>
            </div>

            {/* Right Live Interactive UI Card */}
            <div key={`viz-${active}`} className="wf-fade lg:col-span-7">
              {active === 0 && (
                <div className="space-y-2.5 rounded-2xl border border-hairline bg-canvas p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="editorial-eyebrow">
                      {lang === "hi" ? "ब्राउज़र में निजी सुरक्षा जांच" : "On-Device Personal-ID Masking"}
                    </span>
                    <span className="rounded-full bg-verdict-green/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-verdict-green">
                      0 Bytes Sent
                    </span>
                  </div>
                  <div className="space-y-2 font-mono text-xs">
                    {[
                      {
                        field: lang === "hi" ? "फ़ोन नंबर / ईमेल / PAN" : "Mobile / Email / PAN",
                        status: lang === "hi" ? "ब्राउज़र में छिपाया गया" : "MASKED LOCALLY",
                        ok: true,
                      },
                      {
                        field: lang === "hi" ? "पॉलिसी नंबर व आधार" : "Policy No. & Aadhaar",
                        status: lang === "hi" ? "डिवाइस पर सुरक्षित" : "REMOVED IN RAM",
                        ok: true,
                      },
                      {
                        field: lang === "hi" ? "केवल पॉलिसी की शर्तें" : "Policy Clauses Only",
                        status: lang === "hi" ? "जांच के लिए तैयार" : "READY TO SCAN",
                        ok: false,
                      },
                    ].map((row) => (
                      <div
                        key={row.field}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-elevated px-3.5 py-2.5"
                      >
                        <span className="text-muted">{row.field}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            row.ok ? "text-verdict-green" : "text-sage"
                          }`}
                        >
                          {row.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {active === 1 && (
                <div className="relative overflow-hidden rounded-2xl border border-hairline bg-canvas p-4 sm:p-5">
                  <div className="mark-scan-line pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-sage/18 via-sage/5 to-transparent" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="editorial-eyebrow">
                      {lang === "hi" ? "पॉलिसी शर्त स्कैनर · पृष्ठ 14" : "Clause Scanner · Sample Wording"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-verdict-red/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-verdict-red">
                      <AlertTriangle className="h-3 w-3" />
                      {lang === "hi" ? "बड़ा जोखिम मिला" : "RED TRAP FLAGGED"}
                    </span>
                  </div>
                  <p className="mt-2.5 font-serif text-base leading-relaxed text-ink sm:text-lg">
                    {lang === "hi"
                      ? "“रूम रेंट सम इंश्योर्ड के 1% प्रतिदिन तक सीमित है; अधिक किराए वाले कमरे पर संबंधित मेडिकल खर्चों में आनुपातिक कटौती लागू होगी।”"
                      : "“Room rent restricted to 1% of Sum Insured per day; proportionate deductions apply to associate medical charges.”"}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-verdict-red/30 bg-verdict-red/10 px-3 py-1 font-mono text-[11px] font-semibold text-verdict-red">
                      {lang === "hi" ? "संभावित कटौती: ₹1.9L तक" : "POTENTIAL BILL CUT: UP TO ₹1.9L"}
                    </span>
                    <span className="rounded-full border border-hairline bg-elevated px-3 py-1 font-mono text-[11px] text-muted">
                      {lang === "hi" ? "सीधी शर्त उद्धृत" : "VERBATIM CLAUSE CITED"}
                    </span>
                  </div>
                </div>
              )}

              {active === 2 && (
                <div className="space-y-3.5 rounded-2xl border border-hairline bg-canvas p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="editorial-eyebrow">
                      {lang === "hi"
                        ? "काउंट CSR बनाम अमाउंट सेटलमेंट"
                        : "Count CSR vs. Rupees Actually Paid"}
                    </span>
                    <span className="rounded-full border border-copper/35 bg-copper/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-copper">
                      11.2% Gap Flagged
                    </span>
                  </div>
                  {[
                    {
                      label: lang === "hi" ? "निपटाए गए क्लेम (संख्या)" : "Claims Settled (by Count)",
                      pct: 97.4,
                      color: "bg-sage",
                    },
                    {
                      label: lang === "hi" ? "वास्तव में चुकाई राशि (Amount CSR)" : "Rupees Actually Paid (Amount CSR)",
                      pct: 86.2,
                      color: "bg-copper",
                    },
                    {
                      label: lang === "hi" ? "30 दिन में तेज़ निपटान" : "30-Day Fast Turnaround",
                      pct: 94.8,
                      color: "bg-verdict-green",
                    },
                  ].map((bar) => (
                    <div key={bar.label} className="space-y-1.5">
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="text-muted">{bar.label}</span>
                        <span className="font-mono font-semibold tabular-nums text-ink">
                          {bar.pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
                        <div
                          className={`bar-grow h-full rounded-full ${bar.color}`}
                          style={{ width: `${bar.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {active === 3 && (
                <div className="space-y-3 rounded-2xl border border-hairline bg-canvas p-4 sm:p-5">
                  <div className="editorial-eyebrow">
                    {lang === "hi" ? "मुफ़्त और तेज़ क्लेम समाधान मार्ग" : "Fastest Free Statutory Escalation Ladder"}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {[
                      {
                        step: "Tier 1 · 14 Days",
                        label: lang === "hi" ? "कंपनी GRO नोटिस" : "Insurer GRO Notice",
                        accent: "border-hairline bg-elevated text-ink",
                      },
                      {
                        step: "Tier 2 · 30 Days",
                        label: lang === "hi" ? "IRDAI बीमा भरोसा" : "IRDAI Bima Bharosa",
                        accent: "border-sage/35 bg-sage/10 text-sage",
                      },
                      {
                        step: "Tier 3 · ₹0 Fee",
                        label: lang === "hi" ? "बाध्यकारी लोकपाल (₹50L)" : "Binding Ombudsman (₹50L)",
                        accent: "border-copper/40 bg-copper/10 text-copper",
                      },
                    ].map((tier) => (
                      <div
                        key={tier.step}
                        className={`rounded-xl border px-3 py-2.5 ${tier.accent}`}
                      >
                        <div className="font-mono text-[10px] uppercase opacity-75">{tier.step}</div>
                        <div className="mt-0.5 text-xs font-semibold">{tier.label}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {lang === "hi"
                      ? "सुप्रीम कोर्ट के Manmohan Nanda (2021) व IRDAI 60-माह सुरक्षा नियम के साथ तैयार नोटिस—सालों कोर्ट जाने से बचें।"
                      : "Backed by SC Manmohan Nanda (2021) & IRDAI's 60-month moratorium + ₹5,000/day insurer delay penalty."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Bar Inside Browser Mockup */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-surface/80 px-4 py-2.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0 text-sage" />
              {t.landing.howDisclaimer}
            </span>
            <div className="flex items-center gap-1.5">
              {STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActive(s.id);
                    setPaused(true);
                  }}
                  aria-label={`Step ${s.id + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    active === s.id ? "w-6 bg-sage" : "w-1.5 bg-hairline"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
