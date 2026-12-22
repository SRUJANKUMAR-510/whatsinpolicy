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

type SchemeCategoryFilter =
  | "all"
  | "health"
  | "employee_health"
  | "maternal_child"
  | "accident"
  | "life"
  | "pension"
  | "asset_combo";

interface StateOption {
  code: string;
  label: string;
  labelHi: string;
  isUT?: boolean;
}

const INDIAN_STATES_28: StateOption[] = [
  { code: "AP", label: "Andhra Pradesh (NTR Vaidya Seva / EHS)", labelHi: "आंध्र प्रदेश (NTR वैद्य सेवा / EHS)" },
  { code: "AR", label: "Arunachal Pradesh (CMAAY)", labelHi: "अरुणाचल प्रदेश (CMAAY)" },
  { code: "AS", label: "Assam (Ayushman Asom — AA-MMJAY)", labelHi: "असम (आयुष्मान असोम — AA-MMJAY)" },
  { code: "BR", label: "Bihar (CMJAY / AB-PMJAY)", labelHi: "बिहार (CMJAY / AB-PMJAY)" },
  { code: "CG", label: "Chhattisgarh (SVNS Ayushman / MVSSY)", labelHi: "छत्तीसगढ़ (SVNS आयुष्मान / MVSSY)" },
  { code: "GA", label: "Goa (DDSSY — ₹4L–₹6L)", labelHi: "गोवा (DDSSY — ₹4L–₹6L)" },
  { code: "GJ", label: "Gujarat (PMJAY-MA — ₹10L)", labelHi: "गुजरात (PMJAY-MA — ₹10L)" },
  { code: "HR", label: "Haryana (Chirayu Haryana)", labelHi: "हरियाणा (चिरायु हरियाणा)" },
  { code: "HP", label: "Himachal Pradesh (HIMCARE / MMSSBY)", labelHi: "हिमाचल प्रदेश (HIMCARE / MMSSBY)" },
  { code: "JH", label: "Jharkhand (Abua Swasthya / SEHIS)", labelHi: "झारखंड (अबुआ स्वास्थ्य / SEHIS)" },
  { code: "KA", label: "Karnataka (AB-ArK / Jyothi Sanjeevini)", labelHi: "कर्नाटक (AB-ArK / ज्योति संजीवनी)" },
  { code: "KL", label: "Kerala (KASP / MEDISEP)", labelHi: "केरल (KASP / MEDISEP)" },
  { code: "MP", label: "Madhya Pradesh (Niramayam)", labelHi: "मध्य प्रदेश (निरामयम)" },
  { code: "MH", label: "Maharashtra (MJPJAY)", labelHi: "महाराष्ट्र (MJPJAY)" },
  { code: "MN", label: "Manipur (CMHT)", labelHi: "मणिपुर (CMHT)" },
  { code: "ML", label: "Meghalaya (MHIS — Universal ₹5.3L)", labelHi: "मेघालय (MHIS — सार्वभौमिक ₹5.3L)" },
  { code: "MZ", label: "Mizoram (MUHCS — Universal)", labelHi: "मिज़ोरम (MUHCS — सार्वभौमिक)" },
  { code: "NL", label: "Nagaland (CMHIS — ₹5L / ₹20L)", labelHi: "नागालैंड (CMHIS — ₹5L / ₹20L)" },
  { code: "OD", label: "Odisha (GJAY / PM-JAY — ₹10L Women)", labelHi: "ओडिशा (GJAY / PM-JAY — ₹10L महिला)" },
  { code: "PB", label: "Punjab (Sarbat Sehat)", labelHi: "पंजाब (सरबत सेहत)" },
  { code: "RJ", label: "Rajasthan (MAA ₹25L / RGHS)", labelHi: "राजस्थान (MAA ₹25L / RGHS)" },
  { code: "SK", label: "Sikkim (Su-Swastha / PM-JAY)", labelHi: "सिक्किम (सु-स्वस्थ / PM-JAY)" },
  { code: "TN", label: "Tamil Nadu (CMCHIS / NHIS)", labelHi: "तमिलनाडु (CMCHIS / NHIS)" },
  { code: "TS", label: "Telangana (Rajiv Aarogyasri / EHS)", labelHi: "तेलंगाना (राजीव आरोग्यश्री / EHS)" },
  { code: "TR", label: "Tripura (CM-JAY Universal)", labelHi: "त्रिपुरा (CM-JAY सार्वभौमिक)" },
  { code: "UP", label: "Uttar Pradesh (PM-JAY / Setu)", labelHi: "उत्तर प्रदेश (PM-JAY / सेतु)" },
  { code: "UK", label: "Uttarakhand (Atal Ayushman — Universal)", labelHi: "उत्तराखंड (अटल आयुष्मान — सार्वभौमिक)" },
  { code: "WB", label: "West Bengal (Swasthya Sathi / WBHS)", labelHi: "पश्चिम बंगाल (स्वास्थ्य साथी / WBHS)" },
];

const INDIAN_UTS_8: StateOption[] = [
  { code: "AN", label: "Andaman & Nicobar Islands (AB PM-JAY)", labelHi: "अंडमान और निकोबार द्वीप समूह (AB PM-JAY)", isUT: true },
  { code: "CH", label: "Chandigarh (AB PM-JAY Tricity)", labelHi: "चंडीगढ़ (AB PM-JAY ट्राईसिटी)", isUT: true },
  { code: "DN", label: "Dadra & Nagar Haveli and Daman & Diu (AB PM-JAY)", labelHi: "दादरा व नगर हवेली और दमन व दीव (AB PM-JAY)", isUT: true },
  { code: "DL", label: "Delhi NCT (AB PM-JAY ₹10L / DAK / Farishtey)", labelHi: "दिल्ली NCT (AB PM-JAY ₹10L / DAK / फ़रिश्ते)", isUT: true },
  { code: "JK", label: "Jammu & Kashmir (AB PM-JAY SEHAT — Universal)", labelHi: "जम्मू और कश्मीर (AB PM-JAY सेहत — सार्वभौमिक)", isUT: true },
  { code: "LA", label: "Ladakh (AB PM-JAY Golden Card)", labelHi: "लद्दाख (AB PM-JAY गोल्डन कार्ड)", isUT: true },
  { code: "LD", label: "Lakshadweep (AB PM-JAY Mainland Cover)", labelHi: "लक्षद्वीप (AB PM-JAY मेनलैंड कवर)", isUT: true },
  { code: "PY", label: "Puducherry (AB PM-JAY Cross-Border)", labelHi: "पुदुचेरी (AB PM-JAY क्रॉस-बॉर्डर)", isUT: true },
];

const ALL_STATES_AND_UTS: StateOption[] = [...INDIAN_STATES_28, ...INDIAN_UTS_8];

const CATEGORY_FILTERS: {
  key: SchemeCategoryFilter;
  label: string;
  labelHi: string;
  matches: string[];
}[] = [
  { key: "all", label: "All Categories", labelHi: "सभी श्रेणियाँ", matches: [] },
  {
    key: "health",
    label: "Citizen & Family Health (All States & Central)",
    labelHi: "नागरिक व पारिवारिक हेल्थ (सभी राज्य व केंद्र)",
    matches: ["govt_health", "ppp_health"],
  },
  {
    key: "employee_health",
    label: "Govt Employee, Defence, CAPF & Railway Health",
    labelHi: "सरकारी कर्मचारी, रक्षा, CAPF व रेलवे हेल्थ",
    matches: ["govt_employee_health"],
  },
  {
    key: "maternal_child",
    label: "Maternal & Newborn Health (JSSK, JSY, PMMVY)",
    labelHi: "मातृ एवं शिशु स्वास्थ्य (JSSK, JSY, PMMVY)",
    matches: ["govt_maternal_child"],
  },
  {
    key: "accident",
    label: "Road Trauma, Hit & Run & Personal Accident",
    labelHi: "सड़क दुर्घटना, हिट-एंड-रन व व्यक्तिगत दुर्घटना",
    matches: ["govt_accident", "ppp_accident"],
  },
  {
    key: "life",
    label: "Life, Term & Postal Life (PMJJBY, EDLI, LIC, PLI)",
    labelHi: "जीवन, टर्म व डाक जीवन बीमा (PMJJBY, EDLI, LIC, PLI)",
    matches: ["govt_life", "lic_term", "lic_savings", "post_office_life"],
  },
  {
    key: "pension",
    label: "Pension & Retirement (APY, PM-SYM, LIC Annuity)",
    labelHi: "पेंशन और रिटायरमेंट (APY, PM-SYM, LIC एन्युटी)",
    matches: ["govt_pension", "lic_pension"],
  },
  {
    key: "asset_combo",
    label: "Crop, Livestock & Household Combo (PMFBY, NLM, Bima Vistaar)",
    labelHi: "फसल, पशुधन व घरेलू कॉम्बो (PMFBY, NLM, बीमा विस्तार)",
    matches: ["govt_asset", "ppp_asset", "ppp_combo"],
  },
];

const GROUP_BADGE_LABELS: Record<string, { en: string; hi: string }> = {
  central_govt: { en: "Central Govt", hi: "केंद्र सरकार" },
  state_govt: { en: "State / UT Govt", hi: "राज्य / UT सरकार" },
  lic_public: { en: "LIC Public", hi: "LIC पब्लिक" },
  india_post: { en: "India Post (PLI / RPLI)", hi: "भारतीय डाक (PLI / RPLI)" },
  ppp_scheme: { en: "Public-Private (PPP)", hi: "पब्लिक-प्राइवेट (PPP)" },
};

const CATEGORY_BADGE_LABELS: Record<string, { en: string; hi: string }> = {
  govt_health: { en: "Health", hi: "हेल्थ" },
  govt_employee_health: { en: "Employee / Pensioner Health", hi: "कर्मचारी / पेंशनर हेल्थ" },
  govt_maternal_child: { en: "Maternal & Child", hi: "मातृ व शिशु" },
  govt_accident: { en: "Accident & Trauma", hi: "दुर्घटना व ट्रॉमा" },
  govt_life: { en: "Life Cover", hi: "जीवन बीमा" },
  govt_pension: { en: "Pension", hi: "पेंशन" },
  govt_asset: { en: "Crop & Livestock", hi: "फसल व पशुधन" },
  lic_term: { en: "Pure Term", hi: "प्योर टर्म" },
  lic_savings: { en: "Micro Savings", hi: "माइक्रो बचत" },
  lic_pension: { en: "Annuity Pension", hi: "एन्युटी पेंशन" },
  post_office_life: { en: "Postal Life", hi: "डाक जीवन बीमा" },
  ppp_combo: { en: "All-in-One Combo", hi: "ऑल-इन-वन कॉम्बो" },
  ppp_health: { en: "Health PPP", hi: "हेल्थ PPP" },
  ppp_accident: { en: "Accident PPP", hi: "दुर्घटना PPP" },
  ppp_asset: { en: "Crop PPP", hi: "फसल PPP" },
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
  const [categoryFilter, setCategoryFilter] = useState<SchemeCategoryFilter>("all");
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
  // - Selecting a specific Indian State or UT keeps "all" (showing State + All-India eligible) or focuses State Govt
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

  const activeCategoryRule = useMemo(
    () => CATEGORY_FILTERS.find((c) => c.key === categoryFilter) || CATEGORY_FILTERS[0],
    [categoryFilter]
  );

  const filteredSchemes = useMemo(() => {
    const tokens = normalizeSearchText(query).split(" ").filter(Boolean);
    const list = (BUNDLED_DATA.govtSchemes as any[]).filter((s) => {
      if (schemeGroup !== "all" && s.scheme_group !== schemeGroup) {
        return false;
      }
      if (categoryFilter !== "all" && !activeCategoryRule.matches.includes(s.category)) {
        return false;
      }
      if (stateCode !== "all") {
        if (schemeGroup === "state_govt") {
          if (s.state_code !== stateCode) return false;
        } else {
          // On "all" tab, show the chosen State/UT's schemes + All-India schemes available to residents of that State/UT
          if (s.state_code !== stateCode && s.state_code !== "ALL_INDIA") return false;
        }
      }
      if (tokens.length > 0) {
        const hay = normalizeSearchText(
          `${s.name} ${s.state_name || ""} ${s.state_code || ""} ${s.scheme_group || ""} ${
            s.category || ""
          } ${s.eligibility || ""} ${(s.what_is_covered || []).join(" ")} ${(
            s.critical_gaps_and_watchouts || []
          ).join(" ")} ${s.smart_pairing_advice || ""}`
        );
        return tokens.every((tok) => hay.includes(tok));
      }
      return true;
    });

    // When a specific state is selected on the "All" tab, bubble that State/UT's own schemes to the very top
    if (stateCode !== "all" && schemeGroup === "all") {
      return [...list].sort((a, b) => {
        const aExact = a.state_code === stateCode ? 0 : 1;
        const bExact = b.state_code === stateCode ? 0 : 1;
        return aExact - bExact;
      });
    }
    return list;
  }, [schemeGroup, stateCode, categoryFilter, activeCategoryRule, query]);

  const groupTabs: { key: SchemeGroup; label: string; count: number }[] = [
    { key: "all", label: t.schemes.tabAll, count: pillarCounts.all },
    { key: "central_govt", label: t.schemes.tabCentral, count: pillarCounts.central_govt },
    { key: "state_govt", label: t.schemes.tabState, count: pillarCounts.state_govt },
    { key: "lic_public", label: t.schemes.tabLic, count: pillarCounts.lic_public },
    { key: "india_post", label: t.schemes.tabPost, count: pillarCounts.india_post },
    { key: "ppp_scheme", label: t.schemes.tabPpp, count: pillarCounts.ppp_scheme },
  ];

  const activeStateObj = ALL_STATES_AND_UTS.find((st) => st.code === stateCode);

  const hasActiveFilters =
    Boolean(query) || stateCode !== "all" || schemeGroup !== "all" || categoryFilter !== "all";

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">{t.schemes.eyebrow}</span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.schemes.title}
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{t.schemes.sub}</p>
        <div className="mt-3 flex flex-wrap gap-2 font-mono text-[11px] text-sage">
          <span className="rounded-full border border-sage/30 bg-sage/[0.07] px-2.5 py-0.5 font-semibold">
            {lang === "hi" ? "28/28 भारतीय राज्य शामिल" : "All 28 Indian States Covered"}
          </span>
          <span className="rounded-full border border-sage/30 bg-sage/[0.07] px-2.5 py-0.5 font-semibold">
            {lang === "hi" ? "8/8 केंद्र शासित प्रदेश शामिल" : "All 8 Union Territories Covered"}
          </span>
          <span className="rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-muted">
            {lang === "hi"
              ? "हेल्थ · कर्मचारी · मातृत्व · सड़क दुर्घटना · जीवन · पेंशन · फसल"
              : "Health · Employee · Maternal · Road Trauma · Life · Pension · Crop"}
          </span>
        </div>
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
                <Landmark
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"
                  }`}
                />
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

      {/* Search, All 36 States/UTs & Category Filter Bar */}
      <div className="bento-card space-y-4 rounded-[20px] bg-surface p-5">
        <div className="grid items-center gap-3 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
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

          <div className="lg:col-span-4">
            <select
              value={stateCode}
              onChange={(e) => handleSelectState(e.target.value)}
              className="field-input"
              aria-label={t.schemes.stateSelectLabel}
            >
              <option value="all">
                {lang === "hi"
                  ? "सभी 28 राज्य व 8 केंद्र शासित प्रदेश"
                  : "All 28 States & 8 Union Territories"}
              </option>
              <optgroup label={lang === "hi" ? "28 भारतीय राज्य" : "28 Indian States"}>
                {INDIAN_STATES_28.map((st) => (
                  <option key={st.code} value={st.code}>
                    {lang === "hi" ? st.labelHi : st.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label={lang === "hi" ? "8 केंद्र शासित प्रदेश (UT)" : "8 Union Territories (UTs)"}>
                {INDIAN_UTS_8.map((ut) => (
                  <option key={ut.code} value={ut.code}>
                    {lang === "hi" ? ut.labelHi : ut.label}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as SchemeCategoryFilter)}
              className="field-input"
              aria-label={lang === "hi" ? "योजना श्रेणी चुनें" : "Filter by Scheme Category"}
            >
              {CATEGORY_FILTERS.map((cf) => (
                <option key={cf.key} value={cf.key}>
                  {lang === "hi" ? cf.labelHi : cf.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="font-mono">
            <strong className="text-ink">{filteredSchemes.length}</strong> {t.schemes.showingLabel}
            {stateCode !== "all" && activeStateObj
              ? ` · ${lang === "hi" ? activeStateObj.labelHi : activeStateObj.label}${
                  schemeGroup === "all"
                    ? lang === "hi"
                      ? " (राज्य + अखिल भारतीय योजनाएँ)"
                      : " (State/UT + All-India Eligible)"
                    : ""
                }`
              : ""}
            {categoryFilter !== "all"
              ? ` · ${lang === "hi" ? activeCategoryRule.labelHi : activeCategoryRule.label}`
              : ""}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStateCode("all");
                setSchemeGroup("all");
                setCategoryFilter("all");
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
          const catBadge = CATEGORY_BADGE_LABELS[s.category];
          return (
            <article key={s.scheme_id} className="editorial-row p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-sage/30 bg-sage/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-sage">
                      {lang === "hi" ? badgeObj.hi : badgeObj.en}
                    </span>
                    {catBadge && (
                      <span className="rounded-full border border-hairline bg-elevated px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-muted">
                        {lang === "hi" ? catBadge.hi : catBadge.en}
                      </span>
                    )}
                    {s.state_name && (
                      <span className="font-mono text-[11px] font-medium text-subtle">
                        {s.state_name}
                      </span>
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
                  {s.cover_amount_inr > 0 && s.cover_note && (
                    <div className="mt-0.5 max-w-[230px] text-[10.5px] text-muted">
                      {s.cover_note}
                    </div>
                  )}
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
                setCategoryFilter("all");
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
