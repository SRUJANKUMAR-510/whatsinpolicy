"use client";

import React, { useMemo, useState } from "react";
import {
  Landmark,
  Search,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Info,
  X,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { BUNDLED_DATA } from "@/lib/api";
import { formatINR } from "@/lib/localPrivacy";

type SchemeGroup =
  | "central_govt"
  | "state_govt"
  | "lic_public"
  | "india_post"
  | "ppp_scheme"
  | "all";

const INDIAN_STATES = [
  { code: "all", label: "All States", labelHi: "सभी राज्य" },
  { code: "KA", label: "Karnataka (AB-ArK)", labelHi: "कर्नाटक (AB-ArK)" },
  { code: "TN", label: "Tamil Nadu (CMCHIS)", labelHi: "तमिलनाडु (CMCHIS)" },
  { code: "MH", label: "Maharashtra (MJPJAY)", labelHi: "महाराष्ट्र (MJPJAY)" },
  { code: "AP", label: "Andhra Pradesh (NTR Vaidya Seva)", labelHi: "आंध्र प्रदेश (NTR वैद्य सेवा)" },
  { code: "TS", label: "Telangana (Rajiv Aarogyasri)", labelHi: "तेलंगाना (राजीव आरोग्यश्री)" },
  { code: "KL", label: "Kerala (KASP)", labelHi: "केरल (KASP)" },
  { code: "RJ", label: "Rajasthan (MAA / Chiranjeevi)", labelHi: "राजस्थान (MAA / चिरंजीवी)" },
  { code: "GJ", label: "Gujarat (PMJAY-MA)", labelHi: "गुजरात (PMJAY-MA)" },
  { code: "WB", label: "West Bengal (Swasthya Sathi)", labelHi: "पश्चिम बंगाल (स्वास्थ्य साथी)" },
  { code: "OD", label: "Odisha (GJAY)", labelHi: "ओडिशा (GJAY)" },
  { code: "DL", label: "Delhi (DAK / Farishtey)", labelHi: "दिल्ली (DAK / फ़रिश्ते)" },
  { code: "UP", label: "Uttar Pradesh (PM-JAY / Setu)", labelHi: "उत्तर प्रदेश (PM-JAY / सेतु)" },
  { code: "PB", label: "Punjab (Sarbat Sehat)", labelHi: "पंजाब (सरबत सेहत)" },
  { code: "MP", label: "Madhya Pradesh (Niramayam)", labelHi: "मध्य प्रदेश (निरामयम)" },
];

const GROUP_BADGE_LABELS: Record<string, { en: string; hi: string }> = {
  central_govt: { en: "Central Govt", hi: "केंद्र सरकार" },
  state_govt: { en: "State Govt", hi: "राज्य सरकार" },
  lic_public: { en: "LIC Public", hi: "LIC पब्लिक" },
  india_post: { en: "India Post (PLI / RPLI)", hi: "भारतीय डाक (PLI / RPLI)" },
  ppp_scheme: { en: "Public-Private (PPP)", hi: "पब्लिक-प्राइवेट (PPP)" },
};

function normalizeSearchText(str: string): string {
  return str.toLowerCase().replace(/[-_/.,()]+/g, " ").replace(/\s+/g, " ").trim();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PublicSchemesPage() {
  const { lang, t } = useAppShell();

  // Default to All Schemes (placed first, right beside Central Govt) so every scheme + official redirect is immediately accessible
  const [schemeGroup, setSchemeGroup] = useState<SchemeGroup>("all");
  const [stateCode, setStateCode] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

  const pillarCounts = useMemo(() => {
    const all = BUNDLED_DATA.govtSchemes as any[];
    return {
      central_govt: all.filter((s) => s.scheme_group === "central_govt").length,
      state_govt: all.filter((s) => s.scheme_group === "state_govt").length,
      lic_public: all.filter((s) => s.scheme_group === "lic_public").length,
      india_post: all.filter((s) => s.scheme_group === "india_post").length,
      ppp_scheme: all.filter((s) => s.scheme_group === "ppp_scheme").length,
      all: all.length,
    };
  }, []);

  // Unambiguous filter handling:
  // - Switching to Central / LIC / India Post / PPP resets stateCode to "all"
  // - Selecting a specific Indian State automatically focuses State Govt Schemes (unless viewing All)
  const handleSelectGroup = (next: SchemeGroup) => {
    setSchemeGroup(next);
    if (next !== "state_govt" && next !== "all") {
      setStateCode("all");
    }
  };

  const handleSelectState = (nextState: string) => {
    setStateCode(nextState);
    if (nextState !== "all" && schemeGroup !== "state_govt" && schemeGroup !== "all") {
      setSchemeGroup("state_govt");
    }
  };

  const filteredSchemes = useMemo(() => {
    const tokens = normalizeSearchText(query).split(" ").filter(Boolean);
    return (BUNDLED_DATA.govtSchemes as any[]).filter((s) => {
      if (schemeGroup !== "all" && s.scheme_group !== schemeGroup) {
        return false;
      }
      if (stateCode !== "all") {
        if (schemeGroup === "state_govt") {
          if (s.state_code !== stateCode) return false;
        } else {
          // On "all" tab, show the chosen state's schemes + All-India schemes
          if (s.state_code !== stateCode && s.state_code !== "ALL_INDIA") return false;
        }
      }
      if (tokens.length > 0) {
        const hay = normalizeSearchText(
          `${s.name} ${s.state_name || ""} ${s.state_code || ""} ${s.scheme_group || ""} ${
            s.eligibility || ""
          } ${(s.what_is_covered || []).join(" ")} ${(s.critical_gaps_and_watchouts || []).join(
            " "
          )} ${s.smart_pairing_advice || ""}`
        );
        return tokens.every((tok) => hay.includes(tok));
      }
      return true;
    });
  }, [schemeGroup, stateCode, query]);

  const groupTabs: { key: SchemeGroup; label: string; count: number }[] = [
    { key: "all", label: t.schemes.tabAll, count: pillarCounts.all },
    { key: "central_govt", label: t.schemes.tabCentral, count: pillarCounts.central_govt },
    { key: "state_govt", label: t.schemes.tabState, count: pillarCounts.state_govt },
    { key: "lic_public", label: t.schemes.tabLic, count: pillarCounts.lic_public },
    { key: "india_post", label: t.schemes.tabPost, count: pillarCounts.india_post },
    { key: "ppp_scheme", label: t.schemes.tabPpp, count: pillarCounts.ppp_scheme },
  ];

  const activeStateObj = INDIAN_STATES.find((st) => st.code === stateCode);

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">{t.schemes.eyebrow}</span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.schemes.title}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{t.schemes.sub}</p>
      </div>

      {/* Category Pillar Tabs — Single-Row Scrollable on Mobile, Wrapped on Desktop */}
      <div className="relative">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 pr-6 sm:flex-wrap sm:overflow-visible sm:pr-0">
          {groupTabs.map((item) => {
            const active = schemeGroup === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectGroup(item.key)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:px-4 ${
                  active
                    ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                    : "border-sage/30 bg-sage/[0.06] text-sage hover:bg-sage/15"
                }`}
              >
                <Landmark className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"}`} />
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active ? "bg-white/20 text-[rgb(var(--accent-sage-ink))]" : "bg-surface text-sage"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent sm:hidden"
        />
      </div>

      {/* Search & State Filter Bar (Clean Icon Alignment — No Overlap) */}
      <div className="bento-card rounded-[20px] bg-surface p-5 space-y-4">
        <div className="grid items-center gap-3 lg:grid-cols-12">
          <div className="relative lg:col-span-7">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sage" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.schemes.searchPlaceholder}
              className="field-input search-input pr-9"
              aria-label={t.schemes.searchPlaceholder}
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

          <div className="lg:col-span-5">
            <select
              value={stateCode}
              onChange={(e) => handleSelectState(e.target.value)}
              className="field-input"
              aria-label={t.schemes.stateSelectLabel}
            >
              {INDIAN_STATES.map((st) => (
                <option key={st.code} value={st.code}>
                  {lang === "hi" ? st.labelHi : st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="font-mono">
            <strong className="text-ink">{filteredSchemes.length}</strong> {t.schemes.showingLabel}
            {stateCode !== "all" && activeStateObj
              ? ` · ${lang === "hi" ? activeStateObj.labelHi : activeStateObj.label}`
              : ""}
          </span>
          {(query || stateCode !== "all" || schemeGroup !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStateCode("all");
                setSchemeGroup("all");
              }}
              className="font-semibold text-sage hover:underline"
            >
              {lang === "hi" ? "सभी योजनाओं पर रीसेट करें" : "Reset to All Schemes"}
            </button>
          )}
        </div>
      </div>

      {/* Scheme List */}
      <div className="editorial-feed divide-y divide-hairline">
        {filteredSchemes.map((s) => {
          const badgeObj = GROUP_BADGE_LABELS[s.scheme_group] || GROUP_BADGE_LABELS.central_govt;
          return (
            <article key={s.scheme_id} className="editorial-row p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-sage/30 bg-sage/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-sage">
                      {lang === "hi" ? badgeObj.hi : badgeObj.en}
                    </span>
                    {s.state_name && (
                      <span className="font-mono text-[11px] text-subtle">{s.state_name}</span>
                    )}
                  </div>
                  <h2 className="mt-1.5 font-serif text-xl font-medium text-ink">{s.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{s.eligibility}</p>
                </div>

                <div className="shrink-0 text-right font-mono text-xs">
                  <div className="font-semibold text-ink">
                    {s.cover_amount_inr > 0
                      ? `${lang === "hi" ? "कवर:" : "Up to"} ${formatINR(s.cover_amount_inr)}`
                      : s.cover_note || (lang === "hi" ? "व्यापक सुरक्षा" : "Comprehensive")}
                  </div>
                  <div className="mt-0.5 text-sage">
                    {s.annual_premium_inr === 0
                      ? lang === "hi"
                        ? "₹0 / निःशुल्क या सब्सिडीयुक्त"
                        : "₹0 / Free or Subsidized"
                      : `~${formatINR(s.annual_premium_inr)}/${lang === "hi" ? "वर्ष" : "yr"}`}
                  </div>
                </div>
              </div>

              <div className="mt-3.5 grid gap-3 text-xs md:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="editorial-eyebrow text-verdict-green">{t.schemes.coveredLabel}</div>
                  {(s.what_is_covered || []).map((w: string) => (
                    <div key={w} className="flex items-start gap-1.5 text-muted">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-green" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="editorial-eyebrow text-verdict-amber">{t.schemes.gapsLabel}</div>
                  {(s.critical_gaps_and_watchouts || []).map((g: string) => (
                    <div key={g} className="flex items-start gap-1.5 text-muted">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
                      <span>{g}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-hairline bg-surface px-3.5 py-2.5 text-xs">
                <span className="min-w-0 flex-1 text-ink">
                  <strong className="text-sage">{t.schemes.pairingLabel}</strong>{" "}
                  {s.smart_pairing_advice}
                </span>
                {s.official_portal && (
                  <a
                    href={s.official_portal}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    referrerPolicy="no-referrer"
                    className="btn-secondary-sm shrink-0 whitespace-nowrap"
                  >
                    {lang === "hi" ? "आधिकारिक वेबसाइट खोलें" : "Visit Official Website"}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                )}
              </div>
            </article>
          );
        })}

        {filteredSchemes.length === 0 && (
          <div className="p-10 text-center text-sm text-muted">
            <p>{t.schemes.noMatch}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStateCode("all");
                setSchemeGroup("all");
              }}
              className="mt-3 rounded-full border border-hairline bg-elevated px-4 py-1.5 text-xs font-semibold text-sage hover:border-sage"
            >
              {t.schemes.tabAll} ({pillarCounts.all})
            </button>
          </div>
        )}
      </div>

      {/* Honest Public Scheme Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-hairline bg-surface/85 px-4 py-3 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
        <span>{t.schemes.disclaimer}</span>
      </div>
    </div>
  );
}
