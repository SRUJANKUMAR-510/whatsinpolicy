"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, FileSearch, BarChart3, Scale, CheckCircle2, Lock, Info } from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";

const STEPS = [
  {
    id: 0,
    eyebrow: "STEP 01 · PRIVATE BROWSER SHIELD",
    eyebrowHi: "कदम 01 · ब्राउज़र में गोपनीयता सुरक्षा",
    title: "Your personal details never leave your device.",
    titleHi: "आपकी निजी जानकारी कभी आपके डिवाइस से बाहर नहीं जाती।",
    desc: "Before your policy PDF or requirements are checked, Name, PAN, Aadhaar, Mobile, Email, and Policy Number are masked automatically inside your browser.",
    descHi: "पॉलिसी जांच से पहले आपका नाम, पैन, आधार, मोबाइल, ईमेल और पॉलिसी नंबर आपके ब्राउज़र में ही स्वतः छिपा दिए जाते हैं।",
    icon: ShieldCheck,
  },
  {
    id: 1,
    eyebrow: "STEP 02 · CLAUSE-BY-CLAUSE POLICY CHECK",
    eyebrowHi: "कदम 02 · हर शर्त की गहरी जांच",
    title: "Exposes hidden caps with clear wording highlights.",
    titleHi: "छिपी शर्तों और कटौतियों को स्पष्ट शब्दों में दिखाता है।",
    desc: "Spots 1% room-rent caps, proportionate hospital bill deductions, mandatory co-pays, and monsoon engine-lock exclusions—so nothing surprises you at claim time.",
    descHi: "1% रूम-रेंट सीमा, आनुपातिक अस्पताल कटौती, अनिवार्य को-पे और मानसून इंजन-लॉक जैसी शर्तों को क्लेम से पहले ही पकड़ता है।",
    icon: FileSearch,
  },
  {
    id: 2,
    eyebrow: "STEP 03 · INDIAN INSURER TRACK RECORD",
    eyebrowHi: "कदम 03 · भारतीय बीमा कंपनी का असली रिकॉर्ड",
    title: "Claims settled by count vs. rupees actually paid.",
    titleHi: "सिर्फ़ संख्या नहीं—असली रुपये का भुगतान रिकॉर्ड देखें।",
    desc: "Look past headline marketing percentages. Inspect Amount Paid Ratio, Complaints per 10,000 claims, Solvency, and 3-year IRDAI trends side by side.",
    descHi: "विज्ञापन के बड़े नंबरों से आगे देखें। अमाउंट सेटलमेंट रेशियो, प्रति 10,000 क्लेम शिकायत दर, सॉल्वेंसी और 3 साल का IRDAI रुझान साथ देखें।",
    icon: BarChart3,
  },
  {
    id: 3,
    eyebrow: "STEP 04 · CLAIM DISPUTE & OMBUDSMAN PATH",
    eyebrowHi: "कदम 04 · क्लेम विवाद व लोकपाल समाधान",
    title: "Resolve rightful claims without years in court.",
    titleHi: "बिना सालों अदालत के चक्कर लगाए सही क्लेम पाएं।",
    desc: "Check your supporting proofs, cite matching Supreme Court rulings, and follow India's free statutory path: GRO → Bima Bharosa → Binding Ombudsman up to ₹50L.",
    descHi: "अपने दस्तावेज़ जांचें, सुप्रीम कोर्ट के फैसलों का हवाला दें, और मुफ़्त कानूनी रास्ता अपनाएं: GRO → बीमा भरोसा → ₹50 लाख तक बाध्यकारी लोकपाल।",
    icon: Scale,
  },
];

export function HowItWorksShowcase() {
  const { seniorMode, lang, t } = useAppShell();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (seniorMode) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [seniorMode]);

  const currentStep = STEPS[active];

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="editorial-eyebrow">{t.landing.howEyebrow}</span>
          <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            {t.landing.howHeading}
          </h2>
        </div>
        <span className="rounded-full border border-hairline bg-surface px-3.5 py-1.5 font-mono text-xs text-muted">
          {t.landing.howBadge}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Step Selector */}
        <div className="editorial-feed divide-y divide-hairline lg:col-span-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const isActive = active === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActive(step.id)}
                className={`editorial-row flex w-full items-start gap-3.5 px-5 py-4 text-left ${
                  isActive ? "bg-surface" : ""
                }`}
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
                    isActive
                      ? "border-sage/40 bg-sage/12 text-sage"
                      : "border-hairline bg-canvas text-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="editorial-eyebrow">
                    {lang === "hi" ? step.eyebrowHi : step.eyebrow}
                  </div>
                  <div
                    className={`mt-0.5 text-sm font-semibold transition ${
                      isActive ? "text-sage" : "text-ink"
                    }`}
                  >
                    {lang === "hi" ? step.titleHi : step.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {lang === "hi" ? step.descHi : step.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Interactive Stationery Visual Preview */}
        <div className="paper-grain bento-card relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[22px] bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <span className="editorial-eyebrow">
              {lang === "hi" ? currentStep.eyebrowHi : currentStep.eyebrow}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-sage">
              <Lock className="h-3 w-3" />{" "}
              {lang === "hi" ? "स्थानीय गोपनीयता सत्यापित" : "Local Privacy Verified"}
            </span>
          </div>

          <div key={active} className="wf-fade my-auto py-5">
            {active === 0 && (
              <div className="space-y-3 rounded-2xl border border-hairline bg-elevated p-5 shadow-specular">
                <div className="editorial-eyebrow">
                  {lang === "hi" ? "ब्राउज़र में निजी विवरण सुरक्षा जांच" : "On-Device Personal-ID Masking"}
                </div>
                <div className="space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                    <span className="text-muted">
                      {lang === "hi" ? "फ़ोन नंबर / ईमेल / पैन" : "Phone Number / Email / PAN"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-verdict-green">
                      <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                      {lang === "hi" ? "ब्राउज़र में छिपाया गया" : "MASKED LOCALLY"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                    <span className="text-muted">
                      {lang === "hi" ? "पॉलिसी नंबर व आधार संख्या" : "Policy Schedule Number & Aadhaar"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-verdict-green">
                      <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                      {lang === "hi" ? "डिवाइस पर सुरक्षित" : "REMOVED ON DEVICE"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                    <span className="text-muted">
                      {lang === "hi" ? "केवल पॉलिसी की शर्तें व सीमाएँ" : "Policy Clauses & Exclusions Only"}
                    </span>
                    <span className="font-semibold text-sage">
                      {lang === "hi" ? "जांच के लिए तैयार" : "READY TO CHECK"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {active === 1 && (
              <div className="relative overflow-hidden rounded-2xl border border-hairline bg-elevated p-5">
                <div className="mark-scan-line pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-sage/15 via-sage/5 to-transparent" />
                <div className="editorial-eyebrow">
                  {lang === "hi" ? "पॉलिसी शर्त स्कैनर · उदाहरण पृष्ठ 14" : "Clause Scanner · Sample Policy Wording"}
                </div>
                <p className="mt-2 font-serif text-lg text-ink">
                  {lang === "hi"
                    ? "“रूम रेंट सम इंश्योर्ड के 1% प्रतिदिन तक सीमित है; अधिक किराए वाले कमरे पर संबंधित मेडिकल खर्चों में आनुपातिक कटौती लागू होगी।”"
                    : "“Room rent restricted to 1% of Sum Insured per day; proportionate deductions apply to associate medical charges.”"}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-verdict-red/30 bg-verdict-red/10 px-3 py-1 font-mono text-[11px] font-semibold text-verdict-red">
                    {lang === "hi" ? "बड़ा जोखिम · आनुपातिक बिल कटौती" : "MAJOR TRAP · PROPORTIONATE BILL CUT"}
                  </span>
                  <span className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px] text-muted">
                    {lang === "hi" ? "सीधी शर्त उद्धृत" : "EXACT CLAUSE HIGHLIGHTED"}
                  </span>
                </div>
              </div>
            )}

            {active === 2 && (
              <div className="space-y-4 rounded-2xl border border-hairline bg-elevated p-5">
                <div className="editorial-eyebrow">
                  {lang === "hi"
                    ? "IRDAI NL-37 काउंट CSR बनाम अमाउंट सेटलमेंट"
                    : "IRDAI NL-37 Count CSR vs. Amount Paid Ratio"}
                </div>
                {[
                  {
                    label: lang === "hi" ? "निपटाए गए क्लेम (संख्या के अनुसार)" : "Claims Settled (by Count)",
                    pct: 97.4,
                    color: "bg-sage",
                  },
                  {
                    label: lang === "hi" ? "वास्तव में चुकाई गई राशि (Amount CSR)" : "Rupees Actually Paid (Amount CSR)",
                    pct: 86.2,
                    color: "bg-copper",
                  },
                  {
                    label: lang === "hi" ? "30 दिन के भीतर तेज़ निपटान" : "30-Day Fast Turnaround Rate",
                    pct: 94.8,
                    color: "bg-verdict-green",
                  },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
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
              <div className="space-y-3 rounded-2xl border border-hairline bg-elevated p-5">
                <div className="editorial-eyebrow">
                  {lang === "hi" ? "मुफ़्त और तेज़ क्लेम समाधान मार्ग" : "Fastest Free Statutory Resolution Path"}
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded-lg border border-hairline bg-surface px-2.5 py-1 text-ink">
                    {lang === "hi" ? "अस्वीकृति कारण" : "Denial Reason"}
                  </span>
                  <span className="text-subtle">→</span>
                  <span className="rounded-lg border border-sage/30 bg-sage/10 px-2.5 py-1 text-sage">
                    {lang === "hi" ? "IRDAI 60-माह सुरक्षा" : "IRDAI 60m Moratorium"}
                  </span>
                  <span className="text-subtle">→</span>
                  <span className="rounded-lg border border-copper/40 bg-copper/10 px-2.5 py-1 text-copper">
                    SC Manmohan Nanda (2021)
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  {lang === "hi"
                    ? "सालों दीवानी अदालत में उलझने के बजाय मुफ़्त रास्ता अपनाएं: स्तर 1 GRO (14 दिन) → बीमा भरोसा (30 दिन) → ₹50 लाख तक बाध्यकारी बीमा लोकपाल।"
                    : "Escalate free via Tier 1 GRO (14 days) → Bima Bharosa (30 days) → Binding Insurance Ombudsman up to ₹50L (₹5,000/day insurer delay penalty) instead of multi-year court battles."}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0 text-sage" />
              {t.landing.howDisclaimer}
            </span>
            <div className="flex gap-1.5">
              {STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActive(s.id)}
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
