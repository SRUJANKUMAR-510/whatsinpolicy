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
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";

const STEPS = [
  {
    id: 0,
    short: "1. Hide Private Info",
    shortHi: "1. निजी जानकारी छिपाएं",
    route: "whatsinpolicy / policy-xray",
    href: "/tools/xray",
    cta: "Try Policy X-Ray",
    ctaHi: "पॉलिसी स्कैन करें",
    title: "Your personal info stays on your device.",
    titleHi: "आपकी निजी जानकारी आपके डिवाइस पर रहती है।",
    desc: "Phone, PAN, Aadhaar, and policy number are masked automatically in your browser before checking.",
    descHi: "जांच से पहले फ़ोन, पैन, आधार और पॉलिसी नंबर आपके ब्राउज़र में ही छिप जाते हैं।",
    icon: ShieldCheck,
  },
  {
    id: 1,
    short: "2. Spot Hidden Traps",
    shortHi: "2. छिपी शर्तें पकड़ें",
    route: "whatsinpolicy / clause-check",
    href: "/tools/xray",
    cta: "Scan My Policy",
    ctaHi: "मेरी पॉलिसी जांचें",
    title: "Catch costly clauses before hospital day.",
    titleHi: "अस्पताल जाने से पहले छिपी कटौतियाँ जानें।",
    desc: "Flags 1% room-rent caps, mandatory co-pays, and flood exclusions with clear rupee impact.",
    descHi: "1% रूम-रेंट सीमा, अनिवार्य को-पे और फ्लड कटौती को साफ़ शब्दों में दिखाता है।",
    icon: FileSearch,
  },
  {
    id: 2,
    short: "3. Check Real Payouts",
    shortHi: "3. असली भुगतान देखें",
    route: "whatsinpolicy / insurers",
    href: "/tools/insurers",
    cta: "Compare 26+ Insurers",
    ctaHi: "बीमा कंपनियाँ देखें",
    title: "See who actually pays full claims.",
    titleHi: "जानें कौन सी कंपनी सच में पूरा क्लेम देती है।",
    desc: "Compare Claims Settled vs. Rupees Actually Paid, complaint counts, and 3-year IRDAI history.",
    descHi: "क्लेम संख्या बनाम असली भुगतान, शिकायत दर और 3 साल का IRDAI रिकॉर्ड देखें।",
    icon: BarChart3,
  },
  {
    id: 3,
    short: "4. Fight Wrong Denials",
    shortHi: "4. गलत रिजेक्शन से लड़ें",
    route: "whatsinpolicy / court-claims",
    href: "/tools/legal",
    cta: "Open Claim Help",
    ctaHi: "क्लेम मदद खोलें",
    title: "Resolve disputes without years in court.",
    titleHi: "सालों कोर्ट जाए बिना अपना क्लेम पाएं।",
    desc: "Match Supreme Court rulings and escalate free via Company GRO → Bima Bharosa → Ombudsman (₹50L).",
    descHi: "सुप्रीम कोर्ट फैसले जोड़ें और मुफ़्त GRO → बीमा भरोसा → लोकपाल (₹50L) तक जाएं।",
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
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mb-6 text-center">
        <h2 className="font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.landing.howHeading}
        </h2>
        <p className="mx-auto mt-1.5 max-w-xl text-sm text-muted">
          {lang === "hi"
            ? "किसी भी चरण पर क्लिक करें और लाइव प्रीव्यू देखें।"
            : "Click any step to preview how it works."}
        </p>
      </div>

      {/* Clear Clickable Step Buttons */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        {STEPS.map((step) => {
          const Icon = step.icon;
          const isActive = active === step.id;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => {
                setActive(step.id);
                setPaused(true);
              }}
              className={isActive ? "btn-primary-sm" : "btn-secondary-sm"}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{lang === "hi" ? step.shortHi : step.short}</span>
            </button>
          );
        })}
      </div>

      {/* Clean Framed Live Browser Preview */}
      <div className="overflow-hidden rounded-[24px] border border-hairline bg-elevated shadow-editorial">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-verdict-red/55" />
            <span className="h-2.5 w-2.5 rounded-full bg-verdict-amber/55" />
            <span className="h-2.5 w-2.5 rounded-full bg-verdict-green/55" />
          </div>

          <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1 font-mono text-[11px] text-muted">
            <Lock className="h-3 w-3 shrink-0 text-sage" />
            <span className="truncate">{currentStep.route}</span>
          </div>

          <Link href={currentStep.href} className="btn-primary-sm hidden sm:inline-flex">
            {lang === "hi" ? currentStep.ctaHi : currentStep.cta}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
          {/* Left Concise Narrative */}
          <div key={`copy-${active}`} className="wf-fade space-y-3 lg:col-span-5">
            <h3 className="font-serif text-2xl font-medium leading-snug text-ink sm:text-[26px]">
              {lang === "hi" ? currentStep.titleHi : currentStep.title}
            </h3>
            <p className="text-sm leading-relaxed text-muted">
              {lang === "hi" ? currentStep.descHi : currentStep.desc}
            </p>
            <div className="pt-2">
              <Link href={currentStep.href} className="btn-primary text-xs sm:text-sm">
                {lang === "hi" ? currentStep.ctaHi : currentStep.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Live Visual Preview */}
          <div key={`viz-${active}`} className="wf-fade lg:col-span-7">
            {active === 0 && (
              <div className="space-y-2.5 rounded-2xl border border-hairline bg-canvas p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-ink">
                  <span>{lang === "hi" ? "डिवाइस पर प्राइवेसी सुरक्षा" : "Hidden Automatically on Your Device"}</span>
                  <span className="rounded-full bg-verdict-green/12 px-2.5 py-0.5 font-mono text-[11px] text-verdict-green">
                    0 Bytes Sent
                  </span>
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    {
                      field: lang === "hi" ? "फ़ोन, ईमेल और PAN" : "Phone, Email & PAN",
                      status: lang === "hi" ? "छिपाया गया" : "Hidden",
                      ok: true,
                    },
                    {
                      field: lang === "hi" ? "आधार व पॉलिसी नंबर" : "Aadhaar & Policy No.",
                      status: lang === "hi" ? "छिपाया गया" : "Hidden",
                      ok: true,
                    },
                    {
                      field: lang === "hi" ? "पॉलिसी की शर्तें" : "Policy Rules Only",
                      status: lang === "hi" ? "जांच के लिए तैयार" : "Ready to Scan",
                      ok: false,
                    },
                  ].map((row) => (
                    <div
                      key={row.field}
                      className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-elevated px-3.5 py-2.5"
                    >
                      <span className="font-medium text-muted">{row.field}</span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono font-semibold ${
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
                  <span className="text-xs font-semibold text-muted">
                    {lang === "hi" ? "उदाहरण पॉलिसी शर्त" : "Sample Policy Clause"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-verdict-red/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-verdict-red">
                    <AlertTriangle className="h-3 w-3" />
                    {lang === "hi" ? "छिपी कटौती मिली" : "Trap Found"}
                  </span>
                </div>
                <p className="mt-2.5 font-serif text-base leading-relaxed text-ink sm:text-lg">
                  {lang === "hi"
                    ? "“रूम रेंट 1% तक सीमित है — बड़ा कमरा लेने पर पूरा सर्जरी बिल उसी अनुपात में कटेगा।”"
                    : "“Room rent is capped at 1% — picking a private room cuts your entire surgery payout too.”"}
                </p>
                <div className="mt-3.5 inline-flex rounded-full border border-verdict-red/30 bg-verdict-red/10 px-3 py-1 font-mono text-[11px] font-semibold text-verdict-red">
                  {lang === "hi" ? "संभावित नुकसान: ₹1.9 लाख तक" : "Possible out-of-pocket hit: ₹1.9 Lakh"}
                </div>
              </div>
            )}

            {active === 2 && (
              <div className="space-y-3.5 rounded-2xl border border-hairline bg-canvas p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    {lang === "hi" ? "क्लेम संख्या बनाम असली भुगतान" : "Claims Settled vs. Rupees Paid"}
                  </span>
                  <span className="rounded-full bg-copper/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-copper">
                    11.2% Gap
                  </span>
                </div>
                {[
                  {
                    label: lang === "hi" ? "क्लेम संख्या (Count CSR)" : "Claims Settled (Count)",
                    pct: 97.4,
                    color: "bg-sage",
                  },
                  {
                    label: lang === "hi" ? "असली भुगतान (Amount Paid)" : "Rupees Actually Paid",
                    pct: 86.2,
                    color: "bg-copper",
                  },
                  {
                    label: lang === "hi" ? "30 दिन में भुगतान" : "Paid Within 30 Days",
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
                <div className="text-xs font-semibold text-ink">
                  {lang === "hi" ? "मुफ़्त शिकायत की 3 सीढ़ियाँ" : "3-Step Free Complaint Path"}
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    {
                      step: "1 · 14 Days",
                      label: lang === "hi" ? "कंपनी GRO" : "Company GRO",
                      accent: "border-hairline bg-elevated text-ink",
                    },
                    {
                      step: "2 · 30 Days",
                      label: lang === "hi" ? "IRDAI बीमा भरोसा" : "Bima Bharosa",
                      accent: "border-sage/35 bg-sage/10 text-sage",
                    },
                    {
                      step: "3 · ₹0 Fee",
                      label: lang === "hi" ? "बीमा लोकपाल (₹50L)" : "Ombudsman (₹50L)",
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
                <p className="text-xs text-muted">
                  {lang === "hi"
                    ? "सुप्रीम कोर्ट के फैसलों के साथ तैयार पत्र कॉपी करें।"
                    : "Copy a ready letter backed by Supreme Court rulings—no lawyer needed."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
