"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, Search, BarChart3, Check, ArrowRight } from "lucide-react";
import { getOfflineInsurers, getOfflineInsurerSideview } from "@/lib/api";
import { InsurerSideSheet } from "@/components/tools/InsurerSideSheet";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function InsurersPage() {
  const searchParams = useSearchParams();
  const focusId = searchParams?.get("focus");
  const [segment, setSegment] = useState("all");
  const [query, setQuery] = useState("");
  // Clean empty initial comparison selection (zero prefilled comparison selections — A3)
  const [compareIds, setCompareIds] = useState<string[]>([]);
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
        i.short_name.toLowerCase().includes(q) ||
        (i.categories_served || []).join(" ").toLowerCase().includes(q)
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
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-3)
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">
          IRDAI Annual Report · Public Disclosures NL-37 &amp; L-39
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Indian Insurers&rsquo; Track Record &amp; Side-by-Side Analytics
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Check any Indian insurer&rsquo;s claim-payment track record first—Count CSR vs. Amount
          Settled, Complaints per 10,000 claims, Solvency, and 3-year trends—then inspect its
          plans, features, and estimated premiums.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { k: "all", l: "All Insurers in India" },
            { k: "general", l: "General Insurers" },
            { k: "standalone_health", l: "Standalone Health" },
            { k: "life", l: "Life Insurers" },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setSegment(t.k)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                segment === t.k
                  ? "border-ink bg-ink text-canvas"
                  : "border-hairline bg-elevated text-muted hover:border-sage/40 hover:text-ink"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search HDFC, ICICI, Kotak, LIC, Star..."
            className="field-input pl-9"
          />
        </div>
      </div>

      {/* Live Side-by-Side Comparison Matrix (appears when user selects insurers) */}
      {comparedItems.length > 0 && (
        <div className="bento-card wf-fade overflow-x-auto rounded-[20px] bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="editorial-eyebrow text-sage">
              Side-by-Side Track Record Comparison ({comparedItems.length}/3 Selected)
            </span>
            <button
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-muted hover:text-ink"
            >
              Clear Selection
            </button>
          </div>
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-hairline text-subtle">
                <th className="py-2 pr-4 font-mono uppercase">Metric (FY24–25)</th>
                {comparedItems.map((c) => (
                  <th key={c.insurer_id} className="px-3 py-2 font-serif text-base font-medium text-ink">
                    {c.short_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline font-mono tabular-nums">
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">Composite Trust Score</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 font-semibold text-sage">
                    {c.derived_analytics.composite_trust_score}/100
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">Count CSR %</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.claim_settlement_ratio_count_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">Amount Settled %</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 font-semibold text-verdict-green">
                    {c.current_metrics_fy24_25.amount_settlement_ratio_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">Denial / Repudiation %</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.repudiation_denial_rate_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">Complaints / 10,000 Claims</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.complaints_per_10k_claims}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">Solvency Ratio (Min 1.50x)</td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.solvency_ratio}x
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Unified Rounded Hairline Directory (myjobb.ai Style) */}
      <div className="editorial-feed divide-y divide-hairline">
        {insurers.map((ins) => {
          const isCompared = compareIds.includes(ins.insurer_id);
          const primaryCategory =
            ins.segment === "life" ? "term_life" : ins.categories_served?.[0] || "health";
          return (
            <div
              key={ins.insurer_id}
              className="editorial-row group flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Building2 className="h-4 w-4 text-sage" />
                  <button
                    onClick={() => setActiveSideview(getOfflineInsurerSideview(ins.insurer_id))}
                    className="font-serif text-xl font-medium text-ink transition group-hover:text-sage text-left"
                  >
                    {ins.display_name}
                  </button>
                  <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[10px] uppercase text-muted">
                    {ins.segment.replace("_", " ")}
                  </span>
                  <span className="font-mono text-[10.5px] text-subtle">
                    IRDAI Reg. {ins.irdai_reg_no}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs tabular-nums text-muted">
                  <span>
                    Trust{" "}
                    <strong className="text-sage">
                      {ins.derived_analytics.composite_trust_score}/100
                    </strong>
                  </span>
                  <span>
                    Count CSR{" "}
                    <strong className="text-ink">
                      {ins.metrics.claim_settlement_ratio_count_pct}%
                    </strong>
                  </span>
                  <span>
                    Amount Paid{" "}
                    <strong className="text-verdict-green">
                      {ins.metrics.amount_settlement_ratio_pct}%
                    </strong>
                  </span>
                  <span>
                    Complaints/10k{" "}
                    <strong className="text-ink">{ins.metrics.complaints_per_10k_claims}</strong>
                  </span>
                  <span>
                    Solvency <strong className="text-ink">{ins.metrics.solvency_ratio}x</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => toggleCompare(ins.insurer_id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    isCompared
                      ? "border-sage bg-sage/15 text-sage"
                      : "border-hairline bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {isCompared && <Check className="h-3 w-3" />}
                  {isCompared ? "Comparing" : "+ Compare"}
                </button>
                <button
                  onClick={() => setActiveSideview(getOfflineInsurerSideview(ins.insurer_id))}
                  className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:border-sage hover:text-sage"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-sage" />
                  3-Yr Analytics &amp; Plans
                </button>
                <Link
                  href={`/tools/recommend?category=${primaryCategory}`}
                  className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-canvas hover:opacity-90"
                >
                  Compare Plans
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <InsurerSideSheet insurer={activeSideview} onClose={() => setActiveSideview(null)} />
    </div>
  );
}
