"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  Building2,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function InsurerSideSheet({
  insurer,
  onClose,
}: {
  insurer: any | null;
  onClose: () => void;
}) {
  // Close side sheet cleanly on ESC before global navigation runs
  useEffect(() => {
    if (!insurer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [insurer, onClose]);

  return (
    <AnimatePresence>
      {insurer && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="apple-glass flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-hairline p-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-copper">
                  <Building2 className="h-4 w-4" />
                  <span>IRDAI Reg #{insurer.irdai_reg_no} · {insurer.ownership?.toUpperCase()}</span>
                </div>
                <h3 className="mt-1 font-serif text-2xl font-medium tracking-tight text-ink">
                  {insurer.display_name}
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Trust Tier: <strong className="text-ink">{insurer.derived_analytics?.trust_tier}</strong> · Composite Score{" "}
                  <strong className="font-mono text-copper">
                    {insurer.derived_analytics?.composite_trust_score}/100
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-full border border-hairline bg-surface p-2 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 6 Core IRDAI NL-37 / L-39 Metrics */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                {
                  label: "Count CSR",
                  val: `${insurer.current_metrics_fy24_25?.claim_settlement_ratio_count_pct}%`,
                  sub: `Peer avg ${insurer.peer_benchmarks?.peer_avg_csr_count_pct}%`,
                },
                {
                  label: "Amount Settled",
                  val: `${insurer.current_metrics_fy24_25?.amount_settlement_ratio_pct}%`,
                  sub: `Gap: ${insurer.derived_analytics?.count_vs_amount_csr_gap_pct}%`,
                },
                {
                  label: "Denial / Repudiation",
                  val: `${insurer.current_metrics_fy24_25?.repudiation_denial_rate_pct}%`,
                  sub: `Peer avg ${insurer.peer_benchmarks?.peer_avg_repudiation_denial_pct}%`,
                },
                {
                  label: "Complaints / 10k",
                  val: `${insurer.current_metrics_fy24_25?.complaints_per_10k_claims}`,
                  sub: `Peer avg ${insurer.peer_benchmarks?.peer_avg_complaints_per_10k}`,
                },
                {
                  label: "Solvency Ratio",
                  val: `${insurer.current_metrics_fy24_25?.solvency_ratio}x`,
                  sub: "IRDAI min 1.50x",
                },
                {
                  label: "< 30-Day Speed",
                  val: `${insurer.current_metrics_fy24_25?.settlement_within_30d_pct}%`,
                  sub: insurer.current_metrics_fy24_25?.cashless_hospitals
                    ? `${insurer.current_metrics_fy24_25.cashless_hospitals.toLocaleString("en-IN")} Hospitals`
                    : "Direct Claim Track",
                },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-2xl border border-hairline bg-surface p-3"
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-subtle">
                    {m.label}
                  </div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-ink">
                    {m.val}
                  </div>
                  <div className="text-[10px] text-muted">{m.sub}</div>
                </div>
              ))}
            </div>

            {/* Count vs Amount CSR Gap Alert */}
            <div
              className={`mt-4 rounded-2xl border p-3.5 text-xs ${
                (insurer.derived_analytics?.count_vs_amount_csr_gap_pct || 0) >= 6
                  ? "border-verdict-amber/35 bg-verdict-amber/10 text-ink"
                  : "border-verdict-green/30 bg-verdict-green/10 text-ink"
              }`}
            >
              <strong className="block font-semibold">
                Count CSR vs. Amount Settlement Analysis:
              </strong>
              <span className="text-muted">
                {insurer.derived_analytics?.csr_gap_interpretation}
              </span>
            </div>

            {/* 3-Year YoY Visual Trend Bars */}
            <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-ink">
                <TrendingUp className="h-4 w-4 text-copper" />
                3-Year Settlement & Grievance Trend (FY22-23 → FY24-25)
              </div>
              <div className="mt-3 space-y-2.5">
                {(insurer.yoy_trend_3yr || []).map((row: any) => (
                  <div key={row.fy} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono tabular-nums">
                      <span className="font-semibold text-ink">{row.fy}</span>
                      <span className="text-muted">
                        Count {row.csr_count_pct}% · Amount {row.asr_amount_pct}% ·{" "}
                        {row.complaints_per_10k}/10k complaints
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className="bar-grow h-full rounded-full bg-gradient-to-r from-copper to-sage"
                        style={{ width: `${Math.min(100, row.asr_amount_pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Denial Reasons */}
            <div className="mt-4 rounded-2xl border border-hairline bg-surface p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-verdict-red">
                <AlertTriangle className="h-4 w-4" />
                Most Common Claim Denial / Deduction Triggers
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-muted">
                {(insurer.top_denial_reasons || []).map((d: string) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
            </div>

            {/* Strengths & Watchouts */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-hairline bg-surface p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-verdict-green">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Strengths
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  {(insurer.strengths || []).map((s: string) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-hairline bg-surface p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-verdict-amber">
                  <ShieldCheck className="h-3.5 w-3.5" /> Watchouts
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  {(insurer.watchouts || []).map((w: string) => (
                    <li key={w}>• {w}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Indexed Public Plans by this Insurer (C3 Seamless Company -> Plans flow) */}
            {insurer.indexed_public_plans?.length > 0 && (
              <div className="mt-4 rounded-2xl border border-hairline bg-surface p-4">
                <div className="editorial-eyebrow text-sage">
                  Indexed Public CIS Plans ({insurer.indexed_public_plans.length})
                </div>
                <div className="mt-2.5 space-y-2">
                  {insurer.indexed_public_plans.map((pl: any) => (
                    <a
                      key={pl.plan_id}
                      href={`/tools/recommend?category=${pl.category}`}
                      className="flex items-center justify-between rounded-xl border border-hairline bg-elevated px-3 py-2 text-xs transition hover:border-sage/50"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-ink">{pl.plan_name}</div>
                        <div className="font-mono text-[10px] text-subtle">
                          {String(pl.category).toUpperCase()} · UIN {pl.uin}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-sage">
                        Compare →
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
