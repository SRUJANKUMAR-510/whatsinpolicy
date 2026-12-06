"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Building2, Search, BarChart3, Check } from "lucide-react";
import { getOfflineInsurers, getOfflineInsurerSideview } from "@/lib/api";
import { InsurerSideSheet } from "@/components/tools/InsurerSideSheet";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function InsurersPage() {
  const searchParams = useSearchParams();
  const focusId = searchParams?.get("focus");
  const [segment, setSegment] = useState("all");
  const [query, setQuery] = useState("");
  const [compareIds, setCompareIds] = useState<string[]>([
    "hdfc_ergo",
    "icici_lombard",
    "zurich_kotak_general",
  ]);
  const [activeSideview, setActiveSideview] = useState<any>(null);

  useEffect(() => {
    if (focusId) {
      setActiveSideview(getOfflineInsurerSideview(focusId));
    }
  }, [focusId]);

  const insurers = useMemo(() => {
    const base = getOfflineInsurers(segment);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (i) =>
        i.display_name.toLowerCase().includes(q) ||
        i.short_name.toLowerCase().includes(q)
    );
  }, [segment, query]);

  const comparedItems = useMemo(
    () =>
      compareIds
        .map((id) => getOfflineInsurerSideview(id))
        .filter(Boolean) as any[],
    [compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id].slice(-3)
    );
  };

  return (
    <div className="space-y-6 pb-16">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-copper">
          IRDAI Annual Report & Form NL-37 / L-39 Analytics
        </span>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          26 Indian Insurers — Track Record & Side-by-Side Analytics
        </h1>
        <p className="mt-1 text-sm text-muted">
          Click any insurer to open its full 3-year trend side-sheet, or toggle up to 3 insurers to compare Count CSR vs. Amount Settlement Ratio directly.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { k: "all", l: "All 26 Insurers" },
            { k: "general", l: "General (12)" },
            { k: "standalone_health", l: "Standalone Health (5)" },
            { k: "life", l: "Life (9)" },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setSegment(t.k)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                segment === t.k
                  ? "border-copper bg-copper/15 text-ink"
                  : "border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter HDFC, ICICI, Kotak, LIC..."
            className="field-input pl-9"
          />
        </div>
      </div>

      {/* Live Side-by-Side Comparison Matrix */}
      {comparedItems.length > 0 && (
        <div className="bento-card overflow-x-auto rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-copper">
              Side-by-Side Insurer Comparison ({comparedItems.length}/3 Selected)
            </span>
            <button
              onClick={() => setCompareIds([])}
              className="text-xs text-subtle hover:text-ink"
            >
              Clear
            </button>
          </div>
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-hairline text-subtle">
                <th className="py-2 pr-4">Metric (FY24-25)</th>
                {comparedItems.map((c) => (
                  <th key={c.insurer_id} className="py-2 px-3 font-bold text-ink">
                    {c.short_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline font-mono tabular-nums">
              <tr>
                <td className="py-2 pr-4 font-sans text-muted">Composite Trust Score</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="py-2 px-3 font-bold text-copper">
                    {c.derived_analytics.composite_trust_score}/100
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-muted">Count CSR %</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="py-2 px-3 text-ink">
                    {c.current_metrics_fy24_25.claim_settlement_ratio_count_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-muted">Amount Settled %</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="py-2 px-3 font-bold text-verdict-green">
                    {c.current_metrics_fy24_25.amount_settlement_ratio_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-muted">Denial / Repudiation %</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="py-2 px-3 text-ink">
                    {c.current_metrics_fy24_25.repudiation_denial_rate_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-muted">Complaints / 10k</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="py-2 px-3 text-ink">
                    {c.current_metrics_fy24_25.complaints_per_10k_claims}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans text-muted">Solvency Ratio (Min 1.5x)</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="py-2 px-3 text-ink">
                    {c.current_metrics_fy24_25.solvency_ratio}x
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* 26 Insurer Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {insurers.map((ins) => {
          const isCompared = compareIds.includes(ins.insurer_id);
          return (
            <div
              key={ins.insurer_id}
              className="bento-card flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-copper" />
                    <span className="text-[10px] font-mono uppercase text-subtle">
                      IRDAI #{ins.irdai_reg_no} · {ins.segment.replace("_", " ")}
                    </span>
                  </div>
                  <span className="rounded-full bg-copper/15 px-2.5 py-0.5 font-mono text-xs font-extrabold text-copper">
                    {ins.derived_analytics.composite_trust_score}
                  </span>
                </div>
                <h2 className="mt-2 text-base font-bold text-ink">
                  {ins.display_name}
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl border border-hairline bg-canvas p-2.5 text-center font-mono text-xs tabular-nums">
                  <div>
                    <div className="text-[9px] uppercase text-subtle">Count</div>
                    <div className="font-bold text-ink">
                      {ins.metrics.claim_settlement_ratio_count_pct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-subtle">Amount</div>
                    <div className="font-bold text-verdict-green">
                      {ins.metrics.amount_settlement_ratio_pct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase text-subtle">Compl/10k</div>
                    <div className="font-bold text-ink">
                      {ins.metrics.complaints_per_10k_claims}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-hairline pt-3">
                <button
                  onClick={() => toggleCompare(ins.insurer_id)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    isCompared
                      ? "border-copper bg-copper/15 text-copper"
                      : "border-hairline bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {isCompared && <Check className="h-3 w-3" />}
                  {isCompared ? "Comparing" : "+ Compare"}
                </button>
                <button
                  onClick={() =>
                    setActiveSideview(getOfflineInsurerSideview(ins.insurer_id))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                >
                  <BarChart3 className="h-3.5 w-3.5" /> Full Analytics
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <InsurerSideSheet
        insurer={activeSideview}
        onClose={() => setActiveSideview(null)}
      />
    </div>
  );
}
