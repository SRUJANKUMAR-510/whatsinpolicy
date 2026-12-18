"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, Search, BarChart3, Check, ArrowRight, Info, X } from "lucide-react";
import { getOfflineInsurers, getOfflineInsurerSideview } from "@/lib/api";
import { InsurerSideSheet } from "@/components/tools/InsurerSideSheet";
import { useAppShell } from "@/components/shell/AppContext";

const SEGMENT_SEARCH_ALIASES: Record<string, string> = {
  general: "general insurance general insurer non life motor car ev travel home jewellery health",
  standalone_health: "standalone health insurance medical mediclaim health insurer sahi",
  life: "life insurance life insurer term life endowment lic",
};

const SEGMENT_LABELS: Record<string, { en: string; hi: string }> = {
  general: { en: "General Insurance", hi: "जनरल इंश्योरेंस" },
  standalone_health: { en: "Standalone Health", hi: "स्टैंडअलोन हेल्थ" },
  life: { en: "Life Insurance", hi: "लाइफ इंश्योरेंस" },
};

function normalizeQuery(str: string): string {
  return str.toLowerCase().replace(/[-_/.,()]+/g, " ").replace(/\s+/g, " ").trim();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function InsurersPage() {
  const { lang, t } = useAppShell();
  const searchParams = useSearchParams();
  const focusId = searchParams?.get("focus");
  const [segment, setSegment] = useState("all");
  const [query, setQuery] = useState("");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [activeSideview, setActiveSideview] = useState<any>(null);

  useEffect(() => {
    if (focusId) {
      setActiveSideview(getOfflineInsurerSideview(focusId));
    }
  }, [focusId]);

  const insurers = useMemo(() => {
    const base = getOfflineInsurers(segment);
    const tokens = normalizeQuery(query).split(" ").filter(Boolean);
    if (tokens.length === 0) return base;
    return base.filter((i) => {
      const segAlias = SEGMENT_SEARCH_ALIASES[i.segment] || i.segment || "";
      const hay = normalizeQuery(
        `${i.display_name} ${i.short_name} ${i.insurer_id} ${i.irdai_reg_no || ""} ${
          i.segment
        } ${segAlias} ${(i.categories_served || []).join(" ")}`
      );
      return tokens.every((tok) => hay.includes(tok));
    });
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
        <span className="editorial-eyebrow text-sage">{t.insurers.eyebrow}</span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.insurers.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{t.insurers.sub}</p>
      </div>

      {/* Filter & Case-Insensitive Search Bar (Clean Icon Alignment — No Overlap) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { k: "all", l: t.insurers.allBtn },
            { k: "general", l: t.insurers.generalBtn },
            { k: "standalone_health", l: t.insurers.standaloneBtn },
            { k: "life", l: t.insurers.lifeBtn },
          ].map((item) => (
            <button
              key={item.k}
              type="button"
              onClick={() => setSegment(item.k)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                segment === item.k
                  ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                  : "border-sage/30 bg-sage/[0.06] text-sage hover:bg-sage/15"
              }`}
            >
              {item.l}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.insurers.searchPlaceholder}
            className="field-input search-input pr-9"
            aria-label={t.insurers.searchPlaceholder}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-hoverwash hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Side-by-Side Comparison Matrix */}
      {comparedItems.length > 0 && (
        <div className="bento-card wf-fade overflow-x-auto rounded-[20px] bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="editorial-eyebrow text-sage">
              {t.insurers.compareHeader} ({comparedItems.length}/3)
            </span>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-muted hover:text-ink"
            >
              {t.insurers.clearSel}
            </button>
          </div>
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr className="border-b border-hairline text-subtle">
                <th className="py-2 pr-4 font-mono uppercase">
                  {lang === "hi" ? "मापदंड (FY24–25)" : "Metric (FY24–25)"}
                </th>
                {comparedItems.map((c) => (
                  <th
                    key={c.insurer_id}
                    className="px-3 py-2 font-serif text-base font-medium text-ink"
                  >
                    {c.short_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline font-mono tabular-nums">
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">
                  {lang === "hi" ? "समग्र विश्वास स्कोर" : "Composite Trust Score"}
                </td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 font-semibold text-sage">
                    {c.derived_analytics.composite_trust_score}/100
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">
                  {lang === "hi" ? "काउंट CSR %" : "Count CSR %"}
                </td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.claim_settlement_ratio_count_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">
                  {lang === "hi" ? "अमाउंट सेटलमेंट %" : "Amount Paid %"}
                </td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 font-semibold text-verdict-green">
                    {c.current_metrics_fy24_25.amount_settlement_ratio_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">
                  {lang === "hi" ? "क्लेम अस्वीकृति %" : "Denial / Repudiation %"}
                </td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.repudiation_denial_rate_pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">
                  {lang === "hi" ? "शिकायतें / 10,000 क्लेम" : "Complaints / 10,000 Claims"}
                </td>
                {comparedItems.map((c) => (
                  <td key={c.insurer_id} className="px-3 py-2.5 text-ink">
                    {c.current_metrics_fy24_25.complaints_per_10k_claims}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-sans text-muted">
                  {lang === "hi" ? "सॉल्वेंसी अनुपात (न्यूनतम 1.50x)" : "Solvency Ratio (Min 1.50x)"}
                </td>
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

      {/* Insurers Directory */}
      <div className="editorial-feed divide-y divide-hairline">
        {insurers.map((ins) => {
          const isCompared = compareIds.includes(ins.insurer_id);
          const primaryCategory =
            ins.segment === "life" ? "term_life" : ins.categories_served?.[0] || "health";
          const segLabelObj = SEGMENT_LABELS[ins.segment];
          const segLabel = segLabelObj
            ? lang === "hi"
              ? segLabelObj.hi
              : segLabelObj.en
            : ins.segment.replace("_", " ");
          return (
            <div
              key={ins.insurer_id}
              className="editorial-row group flex flex-col gap-3.5 px-5 py-4 xl:flex-row xl:items-center xl:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <Building2 className="h-4 w-4 shrink-0 text-sage" />
                  <button
                    type="button"
                    onClick={() => setActiveSideview(getOfflineInsurerSideview(ins.insurer_id))}
                    className="text-left font-serif text-xl font-medium text-ink transition group-hover:text-sage"
                  >
                    {ins.display_name}
                  </button>
                  <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 font-mono text-[10.5px] uppercase text-muted">
                    {segLabel}
                  </span>
                  <span className="font-mono text-[11px] text-subtle">
                    IRDAI Reg. {ins.irdai_reg_no}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs tabular-nums text-muted">
                  <span>
                    {lang === "hi" ? "स्कोर" : "Trust"}{" "}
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
                  type="button"
                  onClick={() => toggleCompare(ins.insurer_id)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    isCompared
                      ? "border-sage bg-sage/15 text-sage"
                      : "border-hairline bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {isCompared && <Check className="h-3 w-3" />}
                  {isCompared ? t.insurers.comparingBtn : t.insurers.compareBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSideview(getOfflineInsurerSideview(ins.insurer_id))}
                  className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:border-sage hover:text-sage"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-sage" />
                  {t.insurers.analyticsBtn}
                </button>
                <Link
                  href={`/tools/recommend?category=${primaryCategory}`}
                  className="inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-canvas hover:opacity-90"
                >
                  {t.insurers.comparePlansBtn}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          );
        })}

        {insurers.length === 0 && (
          <div className="p-10 text-center text-sm text-muted">
            <p>{t.insurers.noMatch}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSegment("all");
              }}
              className="mt-3 rounded-full border border-hairline bg-elevated px-4 py-1.5 text-xs font-semibold text-sage"
            >
              {t.insurers.allBtn}
            </button>
          </div>
        )}
      </div>

      {/* Transparent Data Source Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-hairline bg-surface/85 px-4 py-3 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
        <span>{t.insurers.dataDisclaimer}</span>
      </div>

      <InsurerSideSheet insurer={activeSideview} onClose={() => setActiveSideview(null)} />
    </div>
  );
}
