"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, FileSearch, BarChart3, Scale, CheckCircle2, Lock } from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";

const STEPS = [
  {
    id: 0,
    eyebrow: "STEP 01 · ZERO-PII LOCAL SHIELD",
    title: "Your personal details never leave your browser.",
    desc: "Before any policy PDF or underwriting profile is analyzed, Name, PAN, Aadhaar, Mobile, and Policy Number are scrubbed inside local browser RAM.",
    icon: ShieldCheck,
  },
  {
    id: 1,
    eyebrow: "STEP 02 · CYCLIC POLICY X-RAY",
    title: "Scans every clause with verbatim page citations.",
    desc: "Our 8-node reflective LangGraph catches 1% room-rent caps, proportionate surgery cuts, mandatory co-pays, and monsoon hydrostatic exclusions—zero hallucination.",
    icon: FileSearch,
  },
  {
    id: 2,
    eyebrow: "STEP 03 · INDIAN INSURER TRACK RECORD",
    title: "Count CSR vs Amount CSR—exposed side by side.",
    desc: "Don't trust headline claim percentages. Inspect Amount Settlement Ratio, Complaints per 10,000 claims, Solvency, and 3-year YoY trends across 10+ insurers.",
    icon: BarChart3,
  },
  {
    id: 3,
    eyebrow: "STEP 04 · DISPUTE THINKING GRAPH",
    title: "Win rightful claims without years in civil court.",
    desc: "Traverse our Indian Insurance Knowledge Graph to audit proofs, match Supreme Court rulings, and trigger the free binding Ombudsman route (up to ₹50L).",
    icon: Scale,
  },
];

export function HowItWorksShowcase() {
  const { seniorMode } = useAppShell();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (seniorMode) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [seniorMode]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="editorial-eyebrow">How WhatsInPolicy Works</span>
          <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Four calm steps from fine-print anxiety to verified clarity.
          </h2>
        </div>
        <span className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px] text-muted">
          0 Login · 0 Phone OTP · 0 Insurer Commission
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
                  <div className="editorial-eyebrow">{step.eyebrow}</div>
                  <div
                    className={`mt-0.5 text-sm font-semibold transition ${
                      isActive ? "text-sage" : "text-ink"
                    }`}
                  >
                    {step.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{step.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Interactive Stationery Visual Preview */}
        <div className="paper-grain bento-card relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[22px] bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <span className="editorial-eyebrow">{STEPS[active].eyebrow}</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-sage">
              <Lock className="h-3 w-3" /> Local Privacy Verified
            </span>
          </div>

          <div key={active} className="wf-fade my-auto py-5">
            {active === 0 && (
              <div className="space-y-3 rounded-2xl border border-hairline bg-elevated p-5 shadow-specular">
                <div className="editorial-eyebrow">Browser RAM Redaction Pass</div>
                <div className="space-y-2 font-mono text-xs">
                  <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                    <span className="text-muted">Policyholder Phone / Email / PAN</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-verdict-green">
                      <CheckCircle2 className="h-3.5 w-3.5" /> [REDACTED_LOCALLY]
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                    <span className="text-muted">Policy Schedule Number &amp; Aadhaar</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-verdict-green">
                      <CheckCircle2 className="h-3.5 w-3.5" /> [STRIPPED_IN_RAM]
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3.5 py-2.5">
                    <span className="text-muted">Medical Clauses &amp; Exclusions Only</span>
                    <span className="font-semibold text-sage">READY FOR AUDIT</span>
                  </div>
                </div>
              </div>
            )}

            {active === 1 && (
              <div className="relative overflow-hidden rounded-2xl border border-hairline bg-elevated p-5">
                <div className="mark-scan-line pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-sage/15 via-sage/5 to-transparent" />
                <div className="editorial-eyebrow">Clause Scanner · Page 14 of Policy Wording</div>
                <p className="mt-2 font-serif text-lg text-ink">
                  &ldquo;Room rent restricted to 1% of Sum Insured per day; proportionate deductions apply to associate medical charges.&rdquo;
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full border border-verdict-red/30 bg-verdict-red/10 px-3 py-1 font-mono text-[11px] font-semibold text-verdict-red">
                    RED TRAP · PROPORTIONATE CUT
                  </span>
                  <span className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px] text-muted">
                    VERBATIM CITATION VERIFIED 100%
                  </span>
                </div>
              </div>
            )}

            {active === 2 && (
              <div className="space-y-4 rounded-2xl border border-hairline bg-elevated p-5">
                <div className="editorial-eyebrow">IRDAI NL-37 Count CSR vs Amount Settlement Ratio</div>
                {[
                  { label: "Claims Settled (by Count)", pct: 97.4, color: "bg-sage" },
                  { label: "Rupees Actually Paid (Amount CSR)", pct: 86.2, color: "bg-copper" },
                  { label: "30-Day Fast Turnaround Rate", pct: 94.8, color: "bg-verdict-green" },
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
                <div className="editorial-eyebrow">GraphRAG Reasoning · Zero-Court Resolution</div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded-lg border border-hairline bg-surface px-2.5 py-1 text-ink">
                    Denial Pattern
                  </span>
                  <span className="text-subtle">→</span>
                  <span className="rounded-lg border border-sage/30 bg-sage/10 px-2.5 py-1 text-sage">
                    IRDAI 60m Moratorium
                  </span>
                  <span className="text-subtle">→</span>
                  <span className="rounded-lg border border-copper/40 bg-copper/10 px-2.5 py-1 text-copper">
                    SC Manmohan Nanda (2021)
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Escalate free via Tier 1 GRO (14d) → Bima Bharosa (30d) → Binding Ombudsman up to ₹50L (₹5,000/day insurer delay penalty) instead of multi-year civil courts.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-hairline pt-3 text-xs text-muted">
            <span>Illustrative product workflow · Zero synthetic user profiles stored</span>
            <div className="flex gap-1.5">
              {STEPS.map((s) => (
                <button
                  key={s.id}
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
