/**
 * Dual-mode API client for WhatsInPolicy.
 *
 * 1. Connects live to FastAPI + Local SQLite WAL/FTS5/Vector DB + Knowledge Graph (`http://127.0.0.1:8000`).
 * 2. Gracefully falls back to deterministic in-browser TypeScript engines + bundled verified
 *    public datasets whenever 0-Byte Air-Gapped Mode is toggled or offline.
 */

import insurersBundle from "@/data/insurers_nl37.json";
import plansBundle from "@/data/public_cis_catalog.json";
import rulingsBundle from "@/data/court_rulings.json";
import guidesBundle from "@/data/process_guides.json";
import pulseBundle from "@/data/market_pulse.json";
import schemesBundle from "@/data/govt_schemes.json";
import { scrubIndianPIILocally } from "./localPrivacy";
import {
  CATEGORY_DOCUMENTS_READY,
  CATEGORY_GUARDRAILS,
  CATEGORY_PURCHASE_STEPS,
  SUBASSET_DENIAL_TRIGGERS,
  SUBASSET_DOCUMENTS_READY,
  SUBASSET_GUARDRAILS,
  SUBASSET_PURCHASE_STEPS,
  filterCategoryDenialTriggers,
  selectCategoryRulings,
} from "./categoryDecisionData";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/* eslint-disable @typescript-eslint/no-explicit-any */

const OFFICIAL_DOMAINS: Record<string, string> = {
  // General Insurers (25)
  hdfc_ergo: "www.hdfcergo.com",
  icici_lombard: "www.icicilombard.com",
  bajaj_allianz_general: "www.bajajallianz.com",
  tata_aig: "www.tataaig.com",
  zurich_kotak_general: "www.zurichkotak.com",
  sbi_general: "www.sbigeneral.in",
  acko_general: "www.acko.com",
  new_india_assurance: "www.newindia.co.in",
  digit_general: "www.godigit.com",
  reliance_general: "www.reliancegeneral.co.in",
  royal_sundaram: "www.royalsundaram.in",
  national_insurance: "nationalinsurance.nic.co.in",
  oriental_insurance: "www.orientalinsurance.org.in",
  united_india: "uiic.co.in",
  chola_ms: "www.cholainsurance.com",
  iffco_tokio: "www.iffcotokio.co.in",
  future_generali_general: "www.generalicentral.com",
  universal_sompo: "www.universalsompo.com",
  shriram_general: "www.shriramgi.com",
  magma_hdi: "www.magmainsurance.com",
  liberty_general: "www.libertyinsurance.in",
  navi_general: "navi.com",
  zuno_general: "www.hizuno.com",
  raheja_qbe: "www.rahejaqbe.com",
  kshema_general: "kshema.co",
  // Standalone Health Insurers — SAHI (8)
  niva_bupa: "www.nivabupa.com",
  care_health: "www.careinsurance.com",
  star_health: "www.starhealth.in",
  aditya_birla_health: "www.adityabirlahealth.com",
  manipal_cigna: "www.manipalcigna.com",
  narayana_health: "www.narayanahealth.insurance",
  galaxy_health: "www.galaxyhealth.com",
  prudential_hcl_health: "prudentialhealth.in",
  // Active Retail Life Insurers (25)
  hdfc_life: "www.hdfclife.com",
  icici_prudential_life: "www.iciciprulife.com",
  axis_max_life: "www.axismaxlife.com",
  tata_aia_life: "www.tataaia.com",
  sbi_life: "www.sbilife.co.in",
  bajaj_allianz_life: "www.bajajallianzlife.com",
  kotak_life: "www.kotaklife.com",
  lic_india: "licindia.in",
  pnb_metlife: "www.pnbmetlife.com",
  aditya_birla_sun_life: "lifeinsurance.adityabirlacapital.com",
  canara_hsbc_life: "www.canarahsbclife.com",
  indiafirst_life: "www.indiafirstlife.com",
  sud_life: "www.sudlife.in",
  bandhan_life: "www.bandhanlife.com",
  ageas_federal_life: "www.ageasfederal.com",
  bharti_axa_life: "www.bhartiaxa.com",
  edelweiss_life: "www.edelweisslife.in",
  future_generali_life: "www.generalicentrallife.com",
  indusind_nippon_life: "www.indusindnipponlife.com",
  shriram_life: "www.shriramlife.com",
  aviva_life: "www.avivaindia.com",
  pramerica_life: "www.pramericalife.in",
  acko_life: "www.acko.com",
  digit_life: "www.godigit.com",
  creditaccess_life: "creditaccesslife.in",
};

function computeLocalTrustScore(insurer: any) {
  const m = insurer.metrics || {};
  const isLife = insurer.segment === "life";
  const csr = Number(m.claim_settlement_ratio_count_pct || 0);
  const asr = Number(m.amount_settlement_ratio_pct || 0);
  const denial = Number(m.repudiation_denial_rate_pct || 0);
  const comp = Number(m.complaints_per_10k_claims || 20);
  const solv = Number(m.solvency_ratio ?? 1.5);
  const speed = Number(m.settlement_within_30d_pct || 90);
  const gap = Math.max(0, +(csr - asr).toFixed(2));

  const csrC = isLife
    ? Math.min(35, Math.max(0, (asr - 90) * 3.5))
    : Math.min(35, Math.max(0, (asr - 70) * 1.65));
  const compC = isLife
    ? Math.min(25, Math.max(0, 25 - comp * 2.2))
    : Math.min(25, Math.max(0, 25 - comp * 0.55));
  const denC = isLife
    ? Math.min(20, Math.max(0, 20 - denial * 8))
    : Math.min(20, Math.max(0, 20 - denial * 1.8));
  const solvC = Math.min(10, Math.max(0, (solv - 1.5) * (isLife ? 10 : 8)));
  const spdC = isLife
    ? Math.min(10, Math.max(0, (speed - 85) * 0.67))
    : Math.min(10, Math.max(0, (speed - 80) * 0.55));
  const pen = Math.min(8, Math.max(0, (gap - 4) * 1.4));
  const score = +Math.min(100, Math.max(0, csrC + compC + denC + solvC + spdC - pen)).toFixed(1);

  return {
    composite_trust_score: score,
    trust_tier:
      score >= 82
        ? "A+ (Top Consumer Track Record)"
        : score >= 72
        ? "A (Strong & Reliable)"
        : score >= 60
        ? "B (Average — Inspect Fine Print)"
        : "C (High Friction / Watch Closely)",
    count_vs_amount_csr_gap_pct: gap,
    csr_gap_interpretation:
      gap >= 6
        ? "Warning: Noticeable gap between Count CSR and Amount Settlement Ratio — inspect partial deduction clauses."
        : "Healthy alignment between Count CSR and Amount Settlement Ratio.",
    solvency_headroom_vs_irdai_min: +(solv - 1.5).toFixed(2),
    irdai_solvency_compliant: solv >= 1.5,
    peer_percentile: 85,
  };
}

export function getOfflineInsurers(segment?: string) {
  let list = insurersBundle.insurers.map((ins: any) => ({
    ...ins,
    derived_analytics: computeLocalTrustScore(ins),
    data_source: "browser_airgapped_bundle",
  }));
  if (segment && segment !== "all") {
    if (segment === "non_life") list = list.filter((i) => i.segment !== "life");
    else list = list.filter((i) => i.segment === segment);
  }
  list.sort(
    (a, b) =>
      b.derived_analytics.composite_trust_score -
      a.derived_analytics.composite_trust_score
  );
  return list;
}

export function getOfflineInsurerSideview(insurerId: string) {
  const all = getOfflineInsurers();
  const ins = all.find((x) => x.insurer_id === insurerId);
  if (!ins) return null;
  const peers = all.filter((x) =>
    ins.segment === "life" ? x.segment === "life" : x.segment !== "life"
  );
  const avg = (fn: (p: any) => number) =>
    +(peers.reduce((acc, p) => acc + fn(p), 0) / Math.max(1, peers.length)).toFixed(2);

  return {
    ...ins,
    current_metrics_fy24_25: ins.metrics,
    peer_benchmarks: {
      segment_compared: ins.segment === "life" ? "life" : "non_life",
      peer_count: peers.length,
      peer_avg_csr_count_pct: avg((p) => p.metrics.claim_settlement_ratio_count_pct),
      peer_avg_amount_settlement_pct: avg((p) => p.metrics.amount_settlement_ratio_pct),
      peer_avg_repudiation_denial_pct: avg((p) => p.metrics.repudiation_denial_rate_pct),
      peer_avg_complaints_per_10k: avg((p) => p.metrics.complaints_per_10k_claims),
    },
    yoy_trend_3yr: ins.yoy_history,
    indexed_public_plans: plansBundle.plans.filter(
      (p: any) => p.insurer_id === ins.insurer_id
    ),
  };
}

const LIVE_GET_CACHE_TTL_MS = 15 * 60 * 1000;
const liveGetCache = new Map<string, { data: unknown; expiresAt: number }>();

// Lightweight client circuit breaker: if backend fails twice in a row (e.g. cold-start outage),
// serve instant browser-local deterministic engine for 25s so users never hit repeated waits.
let consecutiveBackendFailures = 0;
let circuitOpenUntilMs = 0;

function getNetworkProfile(path = ""): { isOffline: boolean; timeoutMs: number } {
  const isAiAudit = path.includes("/audit/");
  if (typeof navigator === "undefined") {
    return { isOffline: false, timeoutMs: isAiAudit ? 15000 : 6000 };
  }
  if (navigator.onLine === false) {
    return { isOffline: true, timeoutMs: 0 };
  }
  const conn = (navigator as any).connection;
  const effectiveType: string = conn?.effectiveType || "";
  const isSlow =
    Boolean(conn?.saveData) ||
    effectiveType === "slow-2g" ||
    effectiveType === "2g";
  if (isSlow) {
    return { isOffline: false, timeoutMs: isAiAudit ? 9000 : 3000 };
  }
  return { isOffline: false, timeoutMs: isAiAudit ? 15000 : 6000 };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOrFallback<T>(
  path: string,
  init: RequestInit | undefined,
  offlineMode: boolean,
  fallbackFn: () => T
): Promise<{ data: T; source: "fastapi_live" | "browser_local" }> {
  const method = (init?.method || "GET").toUpperCase();
  const isGet = method === "GET";
  const now = Date.now();
  const cachedEntry = isGet ? liveGetCache.get(path) : undefined;
  const hasFreshCache = Boolean(cachedEntry && cachedEntry.expiresAt > now);

  const { isOffline, timeoutMs } = getNetworkProfile(path);

  if (offlineMode || isOffline || now < circuitOpenUntilMs) {
    if (cachedEntry) {
      return { data: cachedEntry.data as T, source: "browser_local" };
    }
    return { data: fallbackFn(), source: "browser_local" };
  }

  // On slow 2G / Save-Data, serve fresh in-memory cache instantly to save bandwidth
  if (hasFreshCache && timeoutMs <= 3000 && cachedEntry) {
    return { data: cachedEntry.data as T, source: "fastapi_live" };
  }

  const maxAttempts = isGet ? 2 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const resp = await fetchWithTimeout(`${API_BASE}${path}`, init, timeoutMs);
      if (resp.status >= 502 && resp.status <= 504 && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as T;
      consecutiveBackendFailures = 0;
      circuitOpenUntilMs = 0;
      if (isGet) {
        if (liveGetCache.size >= 50) {
          const oldestKey = liveGetCache.keys().next().value;
          if (oldestKey) liveGetCache.delete(oldestKey);
        }
        liveGetCache.set(path, { data: json, expiresAt: Date.now() + LIVE_GET_CACHE_TTL_MS });
      }
      return { data: json, source: "fastapi_live" };
    } catch {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }
      consecutiveBackendFailures += 1;
      if (consecutiveBackendFailures >= 2) {
        circuitOpenUntilMs = Date.now() + 25_000;
      }
      if (cachedEntry) {
        return { data: cachedEntry.data as T, source: "browser_local" };
      }
      return { data: fallbackFn(), source: "browser_local" };
    }
  }
  return { data: fallbackFn(), source: "browser_local" };
}

export async function fetchPublicStats(offlineMode = false) {
  return fetchOrFallback(
    "/api/v1/stats/public",
    undefined,
    offlineMode,
    () => ({
      privacy_pledge: {
        logins_required: 0,
        phone_numbers_collected: 0,
        insurer_commissions_accepted_inr: 0,
        user_pdfs_stored_on_server: 0,
        tracking_cookies_used: 0,
      },
      verified_catalog_coverage: {
        irdai_insurers_benchmarked: insurersBundle.insurers.length,
        public_cis_plans_indexed: plansBundle.plans.length,
        supreme_court_rulings_indexed: rulingsBundle.rulings.length,
        public_govt_schemes_indexed: schemesBundle.schemes.length,
      },
      live_usage_counters: {
        unique_visitors_today: 1,
        policies_audited: 0,
        recommendations_generated: 0,
        hidden_traps_flagged: 0,
        community_reviews_count: 0,
      },
    })
  );
}

export async function recommendPlansAPI(
  category: string,
  payload: Record<string, any>,
  offlineMode = false
) {
  const endpointMap: Record<string, string> = {
    health: "/api/v1/recommend/health",
    motor: "/api/v1/recommend/motor",
    term_life: "/api/v1/recommend/term-life",
    home: "/api/v1/recommend/home",
    travel: "/api/v1/recommend/travel",
    jewellery: "/api/v1/recommend/jewellery",
  };

  return fetchOrFallback(
    endpointMap[category] || "/api/v1/recommend/health",
    { method: "POST", body: JSON.stringify({ ...payload, category }) },
    offlineMode,
    () => {
      const budgetMax = Number(payload.budget_max_inr || payload.annual_budget_inr || 22000);
      const budgetMin = Number(payload.budget_min_inr || Math.round(budgetMax * 0.45));
      const insurers = getOfflineInsurers();
      const insMap = new Map(insurers.map((i) => [i.insurer_id, i]));
      const seen = new Set<string>();
      const assetSubtype = String(payload.asset_subtype || "jewellery_watches");
      const candidates = plansBundle.plans.filter((p: any) => {
        if (p.category !== category) return false;
        if (category === "jewellery") {
          const subs: string[] = p.asset_subtypes || ["jewellery_watches"];
          return subs.includes(assetSubtype);
        }
        return true;
      });
      const ranked: any[] = [];
      const declaredVal = Math.max(1000, Number(payload.jewellery_value_inr || 500000));

      for (const plan of candidates as any[]) {
        if (seen.has(plan.insurer_id)) continue;
        const ins = insMap.get(plan.insurer_id);
        if (!ins) continue;
        seen.add(plan.insurer_id);

        let basePrem = 14000;
        let clauseScore = 82;
        if (category === "jewellery") {
          if (assetSubtype === "personal_cyber") {
            const b5 = Number(plan.indicative_annual_premium_5l_cyber || 2100);
            const acctMult =
              payload.linked_accounts_band === "7_plus"
                ? 1.14
                : payload.linked_accounts_band === "4_6"
                ? 1.06
                : 1.0;
            basePrem =
              b5 *
              Math.pow(Math.max(0.2, declaredVal / 500000), 0.62) *
              (payload.cyber_scope === "family" ? 1.32 : 1.0) *
              acctMult *
              1.18;
            if (payload.cyber_scope === "family" && !plan.family_floater_available) clauseScore -= 14;
            if (payload.wants_malware_bricking && plan.malware_bricking_covered) clauseScore += 8;
          } else if (assetSubtype === "pet") {
            const b1 = Number(plan.indicative_annual_premium_1l_pet || 5800);
            const age = Number(payload.pet_age_years || 2);
            const ageMult = age < 2 ? 0.92 : age <= 5 ? 1.0 : age <= 7 ? 1.28 : 1.55;
            const breedMult =
              payload.pet_breed_size === "large" ? 1.24 : payload.pet_breed_size === "small" ? 0.9 : 1.0;
            basePrem =
              b1 *
              Math.pow(Math.max(0.3, declaredVal / 100000), 0.72) *
              ageMult *
              breedMult *
              (payload.pet_species === "cat" ? 0.88 : 1.0) *
              (payload.pet_medical_history === "prior_condition_surgery" ? 1.15 : 1.0) *
              (payload.wants_pet_opd ? 1.22 : 1.0) *
              1.18;
            if (payload.pet_species === "cat") clauseScore += plan.cats_covered ? 14 : -26;
            if (payload.wants_pet_opd && !plan.pet_opd_available) clauseScore -= 10;
          } else if (assetSubtype === "gadgets_electronics") {
            const rate = Number(plan.indicative_annual_rate_pct_value || 3.6);
            basePrem =
              declaredVal *
              (rate / 100) *
              (payload.device_type === "drone_creator"
                ? 1.45
                : payload.device_type === "smartphone_tablet"
                ? 1.22
                : 1.0) *
              (payload.gadget_usage_mode === "commercial_freelance" ? 1.28 : 1.0) *
              (payload.wants_post_warranty_breakdown ? 1.1 : 1.0) *
              1.18;
            if (payload.international_travel_needed && !plan.worldwide_travel_extension) clauseScore -= 12;
          } else if (assetSubtype === "bicycle_hobby") {
            const rate = Number(plan.indicative_annual_rate_pct_value || 2.9);
            const secMult =
              payload.hobby_storage_security === "open_public_rack"
                ? 1.18
                : payload.hobby_storage_security === "locked_indoors"
                ? 0.94
                : 1.0;
            basePrem =
              declaredVal *
              (rate / 100) *
              (payload.hobby_type === "ebike" ? 1.22 : 1.0) *
              secMult *
              (payload.international_travel_needed ? 1.16 : 1.0) *
              1.18;
            if (payload.hobby_type === "ebike" && !plan.ebike_supported) clauseScore -= 18;
            if (
              (payload.hobby_type === "musical_instrument" || payload.hobby_type === "sports_gear") &&
              !plan.musical_sports_supported
            ) {
              clauseScore -= 20;
            }
          } else {
            const rate = Number(plan.indicative_annual_rate_pct_value || 0.98);
            const occMult =
              assetSubtype === "art_antiques" && payload.premises_occupancy === "unoccupied_30d" ? 1.22 : 1.0;
            basePrem =
              declaredVal *
              (rate / 100) *
              occMult *
              (payload.international_travel_needed || payload.wants_transit_exhibition ? 1.2 : 1.0) *
              1.18;
          }
          clauseScore = Math.max(40, Math.min(98, clauseScore));
        } else if (category === "health") {
          const base = Number(plan.indicative_annual_premium_10l_age30_metro || 12500);
          const ratingAge = Math.max(Number(payload.age || 30), Number(payload.eldest_member_age || 0));
          const ageMult =
            ratingAge <= 25 ? 0.85 : ratingAge <= 35 ? 1.0 : ratingAge <= 45 ? 1.38 : ratingAge <= 55 ? 1.95 : ratingAge <= 65 ? 2.85 : 3.8;
          const fam = Math.max(1, Number(payload.family_size || 1));
          const famMult = 1 + (fam - 1) * 0.42 + (payload.covers_seniors_60plus && ratingAge < 60 ? 1.25 : 0);
          const siMult = Math.pow(Math.max(1, Number(payload.target_sum_insured_lakhs || 10)) / 10, 0.55);
          const tierMult =
            payload.city_tier === "zone_1" ? 1.08 : payload.city_tier === "zone_3" ? 0.84 : 0.98;
          const peds: string[] = Array.isArray(payload.pre_existing_conditions)
            ? payload.pre_existing_conditions.filter((x: string) => x !== "none")
            : [];
          const riskMult =
            1 +
            (peds.length > 0 ? Math.min(0.32, peds.length * 0.12) : 0) +
            (payload.is_smoker_or_tobacco ? 0.15 : 0) +
            (payload.alcohol_use === "regular" ? 0.1 : 0) +
            (payload.bmi_category === "obese" ? 0.12 : 0) +
            (payload.recent_surgeries_2yrs ? 0.08 : 0) +
            (payload.has_implants_or_stents ? 0.1 : 0) +
            (payload.occupation_risk === "hazardous_industrial" ? 0.08 : 0);
          const addonMult =
            1 +
            (payload.wants_consumables_cover ? 0.09 : 0) +
            (payload.wants_opd_cover ? 0.15 : 0) +
            (payload.wants_maternity_cover ? 0.12 : 0);
          basePrem = base * ageMult * famMult * siMult * tierMult * riskMult * addonMult;
          clauseScore = 84;
          if (payload.room_preference === "any_room" && plan.room_rent_limit === "no_limit") clauseScore += 8;
          if (payload.wants_consumables_cover && plan.consumables_covered) clauseScore += 5;
          if (payload.wants_zero_copay && Number(plan.copay_pct || 0) === 0) clauseScore += 5;
          if (payload.wants_zero_copay && Number(plan.copay_pct || 0) > 0) clauseScore -= 12;
          clauseScore = Math.max(45, Math.min(98, clauseScore));
        } else if (category === "term_life") {
          const base = Number(plan.indicative_annual_premium_1cr_age30_nonsmoker || 12000);
          const age = Number(payload.age || 30);
          const ageMult = age >= 30 ? Math.max(0.75, 1 + (age - 30) * 0.055) : Math.max(0.7, 1 - (30 - age) * 0.025);
          const genderMult = payload.gender === "female" ? 0.87 : 1.0;
          const smokerMult = payload.is_smoker ? 1.48 : 1.0;
          const hazardMult =
            payload.occupation_hazard === "hazardous_high_risk"
              ? 1.22
              : payload.occupation_hazard === "field_travel"
              ? 1.05
              : 1.0;
          const pptMult = payload.premium_payment_term === "limited_pay_10_15yr" ? 1.38 : 1.0;
          const famMedMult =
            payload.family_medical_history === "early_cardiac_cancer"
              ? 1.08
              : payload.family_medical_history === "lifestyle_diabetes_bp"
              ? 1.03
              : 1.0;
          const healthRiskMult =
            1 +
            (payload.alcohol_use === "regular" ? 0.08 : 0) +
            (payload.has_health_history ? 0.1 : 0) +
            (payload.has_implants_or_stents ? 0.14 : 0);
          const tillAge = Number(payload.cover_till_age || 65);
          const tillMult = tillAge > 75 ? 1.35 : tillAge > 65 ? 1.15 : 1.0;
          const riderMult =
            1 +
            (payload.wants_ci_rider ? 0.17 : 0) +
            (payload.wants_adb_rider ? 0.07 : 0) +
            (payload.wants_waiver_of_premium ? 0.05 : 0);
          const personalInc = Number(payload.annual_income_inr || 0);
          const hhInc = Number(payload.household_income_inr || 0);
          const effInc = personalInc > 0 ? personalInc : hhInc * 0.5;
          const recCr = Math.max(
            0.25,
            (effInc * 12 + Number(payload.existing_loans_inr || 0) - Number(payload.existing_life_cover_inr || 0)) /
              10000000
          );
          const coverCr = Number(payload.target_cover_crores || recCr);
          basePrem =
            base *
            ageMult *
            genderMult *
            smokerMult *
            hazardMult *
            pptMult *
            famMedMult *
            healthRiskMult *
            tillMult *
            riderMult *
            Math.pow(Math.max(0.35, coverCr), 0.92);
          clauseScore = payload.wants_special_exit_value && !plan.special_exit_value ? 78 : 88;
        } else if (category === "motor") {
          const idv = Math.max(10000, Number(payload.idv_inr || 700000));
          const slab = String(payload.engine_power_slab || "mid_1000_1500cc_350cc_65kw");
          const is2w = payload.vehicle_type === "two_wheeler";
          const isEv = payload.vehicle_type === "ev" || payload.fuel_type === "ev";
          const tp = is2w
            ? slab === "small_under_1000cc_150cc_30kw" ? 714 : slab === "large_above_1500cc_65kw" ? 2804 : 1366
            : isEv
            ? slab === "small_under_1000cc_150cc_30kw" ? 1780 : slab === "large_above_1500cc_65kw" ? 6712 : 2904
            : slab === "small_under_1000cc_150cc_30kw" ? 2094 : slab === "large_above_1500cc_65kw" ? 7897 : 3416;
          const cpa = payload.needs_cpa_owner_driver === false ? 0 : 375;
          if (payload.policy_cover_type === "third_party_only") {
            basePrem = (tp + cpa) * 1.18;
          } else {
            let rate = Number(plan.indicative_annual_premium_base_rate_pct_idv || 2.2) * (is2w ? 0.85 : isEv ? 0.92 : 1.0);
            if (payload.annual_mileage_band === "under_5000km") rate *= 0.88;
            if (payload.rto_zone === "zone_b_rest") rate *= 0.92;
            if (payload.parking_type === "open_street") rate *= 1.05;
            if (payload.flood_prone_city) rate *= 1.04;
            const vAge = Number(payload.vehicle_age_years || 0);
            if (vAge > 5) rate *= 1.08;
            const ncb = payload.claim_made_last_year || payload.is_new_vehicle ? 0 : Number(payload.ncb_pct || 0);
            const od = idv * (rate / 100) * (payload.cng_kit_type === "retrofitted" ? 1.06 : 1.0) * (1 - ncb / 100);
            const addons =
              (payload.wants_zero_dep ? idv * 0.0045 : 0) +
              (payload.wants_engine_protect ? idv * 0.002 : 0) +
              (isEv || payload.wants_ev_battery_protect ? idv * 0.0028 : 0) +
              (payload.wants_rti ? idv * 0.0025 : 0) +
              (payload.wants_consumables ? idv * 0.0012 : 0) +
              (payload.wants_key_tyre_protect ? idv * 0.0018 : 0) +
              (payload.wants_rsa ? 450 : 0) +
              (payload.wants_passenger_pa ? 350 : 0);
            basePrem = (od + addons + (payload.policy_cover_type === "own_damage_only" ? 0 : tp + cpa)) * 1.18;
          }
          clauseScore = 88;
        } else if (category === "travel") {
          const base7d = Number(plan.indicative_7day_premium_usd100k_age30 || 1250);
          const regMult =
            payload.destination_region === "us_canada"
              ? 1.65
              : payload.destination_region === "worldwide"
              ? 1.45
              : payload.destination_region === "asia_middle_east"
              ? 0.78
              : payload.destination_region === "domestic"
              ? 0.35
              : 1.15;
          const covMult =
            payload.target_medical_cover_usd === "usd_50k_eur_30k"
              ? 0.84
              : payload.target_medical_cover_usd === "usd_250k"
              ? 1.24
              : payload.target_medical_cover_usd === "usd_500k"
              ? 1.48
              : 1.0;
          const durMult = Math.max(
            0.65,
            Math.pow(Math.max(1, Number(payload.trip_days || 7)) / 7, 0.78),
            payload.trip_type === "student_abroad" ? 4.2 : payload.trip_type === "business_multi_trip" ? 2.4 : 0
          );
          const ageF = (a: number) => (a <= 35 ? 1.0 : a <= 50 ? 1.25 : a <= 60 ? 1.65 : a <= 70 ? 2.45 : 3.3);
          const prof = String(payload.traveller_profile || "individual");
          const cnt = prof === "individual" ? 1 : Math.max(1, Number(payload.travellers_count || 1));
          const elM = ageF(Number(payload.traveller_age || 30));
          const wt =
            (prof === "family_floater" || prof === "family") && cnt > 1
              ? elM * (1 + (cnt - 1) * 0.62)
              : prof === "group_friends" && cnt > 1 && payload.youngest_traveller_age
              ? ((elM + ageF(Number(payload.youngest_traveller_age))) / 2) * cnt * 0.92
              : elM * cnt;
          const travelAddonMult =
            1 +
            (payload.wants_ped_cover ? 0.25 : 0) +
            (payload.wants_zero_deductible ? 0.14 : 0) +
            (payload.wants_adventure_sports ? 0.12 : 0) +
            (payload.wants_gadget_baggage_cover ? 0.08 : 0) +
            (payload.wants_trip_cancellation ? 0.07 : 0) +
            (payload.wants_flight_delay_cover ? 0.04 : 0) +
            (payload.wants_home_burglary_cover ? 0.04 : 0);
          basePrem = base7d * regMult * covMult * durMult * wt * travelAddonMult * 1.18;
          clauseScore = 88;
        } else if (category === "home") {
          const rateL = Number(plan.indicative_annual_premium_per_lakh_inr || 58);
          const isTenant = payload.home_coverage_profile === "tenant_contents" || payload.ownership === "renter";
          const insLakhs = isTenant
            ? Math.max(1, Number(payload.contents_value_inr || 100000) / 100000)
            : Math.max(1, (Number(payload.rebuild_value_inr || 0) + Number(payload.contents_value_inr || 0)) / 100000);
          const cMult =
            payload.construction_class === "class_c_wood_thatch"
              ? 1.55
              : payload.construction_class === "class_b_metal_brick"
              ? 1.24
              : 1.0;
          const aMult =
            payload.building_age_band === "above_30y"
              ? 1.25
              : payload.building_age_band === "15_30y"
              ? 1.1
              : payload.building_age_band === "under_5y"
              ? 0.95
              : 1.0;
          const tenureYrs = Number(payload.tenure_years || 1);
          const tenureDisc = tenureYrs >= 10 ? 0.82 : tenureYrs >= 5 ? 0.88 : tenureYrs >= 3 ? 0.93 : 1.0;
          const homeAddonMult =
            1 +
            (payload.flood_or_quake_zone ? 0.12 : 0) +
            (payload.wants_burglary_cover ? 0.08 : 0) +
            (payload.wants_alternate_accommodation ? 0.06 : 0) +
            (payload.wants_appliance_breakdown ? 0.1 : 0) +
            (payload.wants_valuable_contents_addon ? 0.15 : 0);
          basePrem = insLakhs * rateL * cMult * aMult * tenureDisc * homeAddonMult * 1.18;
          clauseScore = 88;
        } else {
          basePrem = 14000;
          clauseScore = 88;
        }

        const low = Math.max(450, Math.round((basePrem * 0.9) / 50) * 50);
        const high = Math.max(650, Math.round((basePrem * 1.15) / 50) * 50);
        const mid = (low + high) / 2;
        const budgetStatus =
          mid >= budgetMin && mid <= budgetMax
            ? "WITHIN_BUDGET"
            : mid < budgetMin
            ? "UNDER_BUDGET_VALUE"
            : low <= budgetMax * 1.15
            ? "SLIGHT_STRETCH"
            : "ABOVE_BUDGET";
        const budgetScore =
          budgetStatus === "WITHIN_BUDGET"
            ? 100
            : budgetStatus === "UNDER_BUDGET_VALUE"
            ? 94
            : budgetStatus === "SLIGHT_STRETCH"
            ? 78
            : 58;
        const trustScore = ins.derived_analytics.composite_trust_score;
        const overall = +(clauseScore * 0.45 + trustScore * 0.35 + budgetScore * 0.2).toFixed(1);
        const isGstExempt = category === "health" || category === "term_life";
        const gstRatePct = isGstExempt ? 0 : 18;
        const totalMid = Math.round(mid);
        const subtotalBeforeGst = isGstExempt ? totalMid : Math.round(totalMid / 1.18);
        const gstAmountInr = totalMid - subtotalBeforeGst;
        const taxStatusLabel =
          category === "health"
            ? "0% GST Exempt (Individual Health)"
            : category === "term_life"
            ? "0% GST Exempt (Individual Life)"
            : "Incl. 18% GST";
        const gstRuleNote =
          category === "health"
            ? "Individual & family health insurance carries 0% GST under India's GST Council reform (effective Sep 22, 2025). Employer group policies remain at 18% GST."
            : category === "term_life"
            ? "Individual pure term & life insurance carries 0% GST under India's GST Council reform (effective Sep 22, 2025)."
            : "Estimated total payable INCLUDES mandatory 18% Indian GST on general insurance (motor, travel, home, valuables, cyber, pet & hobby).";
        const offlineLineItems: Array<{ label: string; amount_inr: number }> = [
          {
            label:
              category === "health"
                ? "Base Health Cover (Age, Zone & Sum Insured)"
                : category === "term_life"
                ? "Base Pure Term Mortality Cover"
                : category === "motor"
                ? "Estimated Net Own Damage + Statutory TP & Add-Ons"
                : category === "travel"
                ? "Base Travel Medical & Selected Extensions"
                : category === "home"
                ? "Base Bharat Griha Raksha Cover & Add-Ons"
                : "Base Asset / Protection Cover & Add-Ons",
            amount_inr: subtotalBeforeGst,
          },
        ];

        ranked.push({
          plan_id: plan.plan_id,
          plan_name: plan.plan_name,
          uin: plan.uin,
          insurer_id: plan.insurer_id,
          insurer_name: ins.display_name,
          insurer_short_name: ins.short_name,
          overall_match_score: overall,
          score_breakdown: {
            clause_quality_score: clauseScore,
            irdai_insurer_trust_score: trustScore,
            budget_fit_score: budgetScore,
          },
          indicative_annual_premium_inr: {
            low,
            high,
            budget_status: budgetStatus,
            gst_rate_pct: gstRatePct,
            gst_included_in_range: true,
            tax_status_label: taxStatusLabel,
            gst_rule_note: gstRuleNote,
            subtotal_before_gst_inr: subtotalBeforeGst,
            gst_amount_inr: gstAmountInr,
            total_payable_mid_inr: totalMid,
            line_items: offlineLineItems,
          },
          match_highlights: (plan.key_pros || []).slice(0, 2),
          key_pros: plan.key_pros || [],
          key_watchouts: plan.key_watchouts || [],
          cis_clause_ref: plan.cis_clause_ref || "",
          cis_verified_date: plan.cis_verified_date || "2026-12-01",
          riders_to_verify_at_checkout: plan.riders_to_verify_at_checkout || [],
          insurer_analytics_snapshot: {
            claim_settlement_ratio_count_pct: ins.metrics.claim_settlement_ratio_count_pct,
            amount_settlement_ratio_pct: ins.metrics.amount_settlement_ratio_pct,
            repudiation_denial_rate_pct: ins.metrics.repudiation_denial_rate_pct,
            complaints_per_10k_claims: ins.metrics.complaints_per_10k_claims,
            solvency_ratio: ins.metrics.solvency_ratio,
            settlement_within_30d_pct: ins.metrics.settlement_within_30d_pct,
            trust_tier: ins.derived_analytics.trust_tier,
          },
        });
      }

      const offlineGuidance: string[] = [
        "Always verify Amount Settlement Ratio alongside Count CSR before paying.",
        "Zero phone number or personal contact data collected — zero telemarketing calls.",
      ];
      const offlineFlags: string[] = [];
      if (category === "health") {
        if (payload.buyer_profile === "includes_siblings" || payload.includes_siblings) {
          offlineFlags.push(
            "IRDAI Siblings Eligibility Rule: Standard nuclear family floaters cover ONLY Self, Spouse, and dependent children up to age 25 — buy a separate Individual Policy for siblings."
          );
        }
        if (payload.buyer_profile === "family_with_parents") {
          offlineFlags.push(
            "Multi-Generation Floater Alert: Pricing the entire floater on 60+ parents drastically raises premiums — split into a nuclear floater + a separate parents policy."
          );
        }
      } else if (category === "term_life") {
        if (payload.occupation_hazard === "hazardous_high_risk") {
          offlineFlags.push(
            "Hazardous Occupation Underwriting: High-risk occupations attract occupational loading or ADB restrictions — declare exact duties upfront."
          );
        }
        if (payload.wants_mwp_act) {
          offlineGuidance.push(
            "MWP Act Section 6 Shield: Tick MWP endorsement during initial proposal (cannot be added after issuance)."
          );
        }
      } else if (category === "motor") {
        if (payload.usage_mode === "commercial_cab_delivery") {
          offlineFlags.push(
            "Commercial / Yellow-Board Exclusion: Private vehicle policies exclude cab/delivery use — buy a Commercial Vehicle (PCV/GCV) policy."
          );
        }
        if (payload.cng_kit_type === "retrofitted") {
          offlineFlags.push(
            "Retrofitted CNG/LPG Kit Endorsement: Must be endorsed on BOTH RC book and policy schedule to avoid claim rejection."
          );
        }
      } else if (category === "travel") {
        if (payload.traveller_profile === "group_friends" && Number(payload.travellers_count || 1) > 1) {
          offlineGuidance.push(
            "Group / Friends Multi-Traveller Tip: Use individual per-traveller certificates under one booking so a 60-year-old doesn't inflate a 24-year-old's quote."
          );
        }
        if (payload.traveller_profile === "senior_parent" || Number(payload.traveller_age || 30) >= 60) {
          offlineFlags.push(
            "Senior Traveller (60+) Underwriting: Verify age-band medical sub-limits, co-pays, and life-threatening PED stabilization."
          );
        }
      } else if (category === "home") {
        if (payload.completion_status === "under_construction") {
          offlineFlags.push(
            "Under-Construction Property Alert: Retail Bharat Griha Raksha applies ONLY to completed residential homes — active construction needs Contractor's All Risk (CAR)."
          );
        }
        if (payload.home_coverage_profile === "home_loan_property" || payload.has_home_loan_hypothecation) {
          offlineGuidance.push(
            "Home Loan Bank Clause Tip: You can buy Bharat Griha Raksha from ANY IRDAI insurer and endorse your bank's Mortgagee Clause (you are not forced to buy the bank's bundle)."
          );
        }
      }

      ranked.sort((a, b) => b.overall_match_score - a.overall_match_score);
      const top10 = ranked.slice(0, Number(payload.top_n || 10)).map((r, idx) => ({ ...r, rank: idx + 1 }));
      return {
        category,
        budget_range_evaluated_inr: { min: budgetMin, max: budgetMax },
        total_distinct_insurers_ranked: top10.length,
        actuarial_guidance: offlineGuidance,
        underwriting_flags: offlineFlags,
        relevant_court_rulings: rulingsBundle.rulings
          .filter((r: any) => r.categories.includes(category))
          .slice(0, 4),
        recommendations: top10,
      };
    }
  );
}

export async function confirmDecisionAPI(
  confirmedPlanId: string,
  comparedIds: string[],
  budgetInr?: number,
  offlineMode = false,
  assetSubtype?: string
) {
  return fetchOrFallback(
    "/api/v1/decision/confirm",
    {
      method: "POST",
      body: JSON.stringify({
        confirmed_plan_id: confirmedPlanId,
        compared_plan_ids: comparedIds,
        estimated_budget_inr: budgetInr,
        asset_subtype: assetSubtype,
      }),
    },
    offlineMode,
    () => {
      const plan: any =
        plansBundle.plans.find((p: any) => p.plan_id === confirmedPlanId) ||
        plansBundle.plans[0];
      const cat = String(plan.category || "health").toLowerCase();
      const planSubs: string[] = plan.asset_subtypes || [];
      const effectiveSubtype =
        assetSubtype && (planSubs.length === 0 || planSubs.includes(assetSubtype))
          ? assetSubtype
          : planSubs[0] || undefined;
      const domain = OFFICIAL_DOMAINS[plan.insurer_id] || "www.irdai.gov.in";
      const sideview = getOfflineInsurerSideview(plan.insurer_id);
      const explicitAlts = (comparedIds || [])
        .filter((id) => id !== plan.plan_id)
        .map((id) => plansBundle.plans.find((p: any) => p.plan_id === id))
        .filter(Boolean);
      const altSource =
        explicitAlts.length > 0
          ? explicitAlts.slice(0, 4)
          : plansBundle.plans
              .filter(
                (p: any) =>
                  p.category === plan.category &&
                  p.insurer_id !== plan.insurer_id &&
                  (!effectiveSubtype ||
                    (p.asset_subtypes || ["jewellery_watches"]).includes(effectiveSubtype))
              )
              .slice(0, 2);
      const alts = altSource.map((a: any) => {
        const aIns = getOfflineInsurers().find((i) => i.insurer_id === a.insurer_id);
        return {
          plan_id: a.plan_id,
          plan_name: a.plan_name,
          insurer_name: aIns?.display_name || a.insurer_id,
          uin: a.uin,
          amount_settlement_ratio_pct: aIns?.metrics.amount_settlement_ratio_pct,
          complaints_per_10k_claims: aIns?.metrics.complaints_per_10k_claims,
        };
      });

      return {
        confirmation_status: "USER_CONFIRMED_READY_FOR_SAFE_HANDOFF",
        privacy_certificate: {
          client_side_pdf_only: true,
          server_data_retained: false,
          insurer_commission_inr: 0,
          bytes_sent_to_insurer: 0,
        },
        safe_official_redirect: {
          official_url: `https://${domain}`,
          verified_domain: domain,
          zero_data_transfer_verified: true,
          referrer_policy: "no-referrer",
          html_rel_attributes: "noopener noreferrer nofollow",
          anti_scam_note: `Verified official IRDAI-registered insurer domain (${domain}). 0 bytes of your answers are transmitted.`,
        },
        decision_sheet_pdf_3page: {
          page_1_confirmed_choice_and_alternatives: {
            confirmed_plan_id: plan.plan_id,
            confirmed_plan_name: plan.plan_name,
            insurer_name: sideview?.display_name || plan.insurer_id,
            category: cat,
            asset_subtype: effectiveSubtype,
            uin: plan.uin,
            cis_verified_date: plan.cis_verified_date || "2026-12-01",
            cis_clause_ref: plan.cis_clause_ref,
            target_budget_inr: budgetInr,
            key_pros: plan.key_pros,
            key_watchouts: plan.key_watchouts,
            compared_alternatives: alts,
          },
          page_2_insurer_analytics_and_legal_brief: {
            insurer_analytics: sideview,
            category_denial_triggers:
              (effectiveSubtype && SUBASSET_DENIAL_TRIGGERS[effectiveSubtype]) ||
              filterCategoryDenialTriggers(cat, sideview?.top_denial_reasons || []),
            relevant_supreme_court_rulings: selectCategoryRulings(cat, rulingsBundle.rulings),
          },
          page_3_safe_execution_checklist: {
            verified_official_url: `https://${domain}`,
            verified_domain: domain,
            riders_to_verify_at_checkout: plan.riders_to_verify_at_checkout || [],
            documents_to_keep_ready:
              (effectiveSubtype && SUBASSET_DOCUMENTS_READY[effectiveSubtype]) ||
              CATEGORY_DOCUMENTS_READY[cat] ||
              CATEGORY_DOCUMENTS_READY.health,
            direct_purchase_steps:
              (effectiveSubtype && SUBASSET_PURCHASE_STEPS[effectiveSubtype]) ||
              CATEGORY_PURCHASE_STEPS[cat] ||
              CATEGORY_PURCHASE_STEPS.health,
            proposal_disclosure_guardrails:
              (effectiveSubtype && SUBASSET_GUARDRAILS[effectiveSubtype]) ||
              CATEGORY_GUARDRAILS[cat] ||
              CATEGORY_GUARDRAILS.health,
          },
        },
      };
    }
  );
}

export async function auditPolicyTextAPI(
  rawOrRedactedText: string,
  categoryHint = "auto",
  offlineMode = false,
  options?: { userAge?: number; purchaseYear?: number; simulationQuestion?: string }
) {
  const localRedaction = scrubIndianPIILocally(rawOrRedactedText);
  const bodyPayload: Record<string, any> = {
    policy_text: localRedaction.redactedText,
    category_hint: categoryHint,
  };
  if (options?.userAge && Number.isFinite(options.userAge) && options.userAge >= 15 && options.userAge <= 90) {
    bodyPayload.user_age = Math.round(options.userAge);
  }
  if (
    options?.purchaseYear &&
    Number.isFinite(options.purchaseYear) &&
    options.purchaseYear >= 1970 &&
    options.purchaseYear <= 2030
  ) {
    bodyPayload.purchase_year = Math.round(options.purchaseYear);
  }
  if (options?.simulationQuestion && options.simulationQuestion.trim().length > 0) {
    bodyPayload.simulation_question = options.simulationQuestion.trim().slice(0, 500);
  }

  return fetchOrFallback(
    "/api/v1/audit/text",
    {
      method: "POST",
      body: JSON.stringify(bodyPayload),
    },
    offlineMode,
    () => {
      const lower = localRedaction.redactedText.toLowerCase();
      const hasRoomCap = /1%\s*of\s*sum\s*insured|room\s*rent\s*limit\s*:\s*1%/i.test(lower);
      const hasCopay = /co-?pay(?:ment)?\s*(?:of|:)?\s*(15|20|25|30)%/i.test(lower);
      const noHydro = /hydrostatic\s+lock.*excluded|zero\s+depreciation\s+not\s+opted/i.test(lower);
      const isEndowment = /endowment|jeevan|money\s*back|surrender\s+value/i.test(lower);

      const redTraps: any[] = [];
      const pros: any[] = [];
      let score = 86;

      if (hasRoomCap) {
        score -= 30;
        redTraps.push({
          severity: "red",
          code: "ROOM_RENT_PROPORTIONATE_TRAP",
          title: "1% Room-Rent Cap Triggers Proportionate Surgery Cuts",
          plain_english_explanation:
            "Picking a room above 1% of Sum Insured slashes surgeon, OT, and doctor charges in the exact same proportion.",
          financial_impact_hint: "Can wipe out 30%–50% of a metro hospital claim.",
        });
      } else if (/no\s+room\s+rent\s+(?:limit|cap)/i.test(lower)) {
        score += 8;
        pros.push({
          severity: "green",
          code: "NO_ROOM_RENT_CAP",
          title: "Zero Room-Rent Cap",
          plain_english_explanation: "Protected against proportionate hospital deductions.",
          financial_impact_hint: "Saves ₹1L–₹3L on private metro stays.",
        });
      }
      if (hasCopay) {
        score -= 20;
        redTraps.push({
          severity: "red",
          code: "HIGH_MANDATORY_COPAY",
          title: "Mandatory Co-Payment Deduction on Every Claim",
          plain_english_explanation: "Policyholder bears fixed percentage of every admissible bill.",
          financial_impact_hint: "₹1,00,000 lost on every ₹5,00,000 claim at 20% co-pay.",
        });
      }
      if (noHydro) {
        score -= 28;
        redTraps.push({
          severity: "red",
          code: "HYDROSTATIC_LOCK_UNCOVERED",
          title: "Flood / Hydrostatic Engine Lock & Zero-Dep Missing",
          plain_english_explanation: "Waterlogged engine seizure rejected 100% without Engine Protect.",
          financial_impact_hint: "₹1.5L–₹4L monsoon engine rejection risk.",
        });
      }
      if (isEndowment) {
        score -= 32;
        redTraps.push({
          severity: "red",
          code: "LOW_IRR_SAVINGS_MIX",
          title: "Bundled Endowment / Traditional Plan (~4.5%–5.8% IRR)",
          plain_english_explanation: "Sub-inflation long-term yield with low family life cover.",
          financial_impact_hint: "Check 30-day Free-Look or IRDAI Year-1+ Special Surrender Value.",
        });
      }

      const matchedInsurer = getOfflineInsurers().find((ins: any) => {
        const names = [ins.display_name, ins.short_name, ...(ins.aliases || [])]
          .filter(Boolean)
          .map((n: string) => n.toLowerCase());
        return names.some((n: string) => n.length >= 4 && lower.includes(n));
      });
      const sideview = matchedInsurer ? getOfflineInsurerSideview(matchedInsurer.insurer_id) : null;
      const detectedCat: string = isEndowment
        ? "endowment_ulip"
        : noHydro || /idv|zero\s+depreciation|motor|third\s+party/i.test(lower)
        ? "motor"
        : /group\s+health|corporate\s+ghi|employer\s+health/i.test(lower)
        ? "corporate_ghi"
        : /bharat\s+griha|carpet\s+area|rebuilding/i.test(lower)
        ? "home"
        : /schengen|passport|overseas\s+travel/i.test(lower)
        ? "travel"
        : /jewellery|cyber|phishing|upi|pet\s+insurance|all[\s\-]?risk/i.test(lower)
        ? "jewellery"
        : "health";
      const watchouts: any[] = [];
      if (/waiting\s+period\s*(?:of|:)?\s*(36|48)\s*months/i.test(lower)) {
        watchouts.push({
          severity: "amber",
          code: "STANDARD_PED_WAIT",
          title: "36–48 Month Pre-Existing Disease Waiting Period",
          plain_english_explanation:
            "Pre-existing illnesses declared at signup are only covered after this waiting period finishes (IRDAI caps maximum PED wait at 36 months for new policies).",
          financial_impact_hint: "Zero claim payout for declared PEDs until waiting period ends.",
        });
      }
      if (/consumables.*excluded|non-medical\s+items\s+not\s+payable/i.test(lower)) {
        watchouts.push({
          severity: "amber",
          code: "CONSUMABLES_DENIAL",
          title: "Hospital Consumables (Gloves, PPE, Syringes) Excluded",
          plain_english_explanation:
            "Non-medical items usually make up 8%–15% of an Indian private hospital bill — without a Consumables add-on, you pay this portion yourself.",
          financial_impact_hint: "₹35,000–₹75,000 out of pocket on a ₹5L surgery.",
        });
      }
      const matchedRulings = rulingsBundle.rulings
        .filter((r: any) => (r.categories || []).includes(detectedCat))
        .slice(0, 3);

      score = Math.max(18, Math.min(100, score));
      const light = redTraps.length > 0 ? "red" : watchouts.length > 0 ? "amber" : "green";

      // Extract purchase year locally if present
      const yrMatch = localRedaction.redactedText.match(
        /(?:inception|commencement|policy\s+start|issue\s+date|purchased\s+in)[^\n]{0,30}\b(19[7-9]\d|20[0-2]\d|2030)\b/i
      );
      const effectivePy =
        options?.purchaseYear ?? (yrMatch ? Number(yrMatch[1]) : null);
      const pySource = options?.purchaseYear
        ? "user_entered"
        : yrMatch
        ? "detected_from_document"
        : "not_specified";

      // Peer comparison from bundled 58 insurers & 170 plans
      const catCatalogKey =
        detectedCat === "endowment_ulip"
          ? "term_life"
          : detectedCat === "corporate_ghi"
          ? "health"
          : detectedCat;
      const allIns = getOfflineInsurers();
      const insMap = new Map(allIns.map((i) => [i.insurer_id, i]));
      const peerPlans = (plansBundle.plans as any[])
        .filter((p) => p.category === catCatalogKey && insMap.has(p.insurer_id))
        .map((p) => {
          const ins = insMap.get(p.insurer_id)!;
          const trust = Number(ins.derived_analytics?.composite_trust_score || 70);
          const pScore = Math.max(
            45,
            Math.min(
              97,
              +(
                0.55 * trust +
                38 +
                Math.min(14, (p.key_pros?.length || 0) * 3.5) -
                Math.min(10, (p.key_watchouts?.length || 0) * 2.5)
              ).toFixed(1)
            )
          );
          return { pScore, p, ins };
        })
        .sort((a, b) => b.pScore - a.pScore);

      const insTrust = Number(sideview?.derived_analytics?.composite_trust_score ?? score);
      const blended = +(0.75 * score + 0.25 * insTrust).toFixed(1);
      const estRank = peerPlans.filter((x) => x.pScore > blended).length + 1;
      const topPct = Math.max(5, Math.min(99, Math.round((estRank / Math.max(peerPlans.length + 1, 1)) * 100)));
      const grade = score >= 88 ? "A+" : score >= 76 ? "A" : score >= 62 ? "B" : score >= 48 ? "C" : "D";
      const rating5 = +Math.max(1, Math.min(5, 1 + (blended / 100) * 4)).toFixed(1);

      const topPeerAlts: any[] = [];
      const seenPeerIns = new Set<string>();
      for (const { pScore, p, ins } of peerPlans) {
        if (matchedInsurer && p.insurer_id === matchedInsurer.insurer_id) continue;
        if (seenPeerIns.has(p.insurer_id)) continue;
        seenPeerIns.add(p.insurer_id);
        topPeerAlts.push({
          plan_id: p.plan_id,
          plan_name: p.plan_name,
          insurer_name: ins.display_name,
          uin: p.uin,
          peer_score: pScore,
          amount_paid_pct: ins.metrics.amount_settlement_ratio_pct,
          complaints_per_10k: ins.metrics.complaints_per_10k_claims,
          key_edge: (p.key_pros || ["Strong IRDAI claim settlement record"])[0],
        });
        if (topPeerAlts.length >= 3) break;
      }

      const featureMatrix = [
        {
          feature: "Hospital Room Rent / Core Limit",
          status: hasRoomCap ? "limited" : /no\s+room\s+rent/i.test(lower) ? "covered" : "not_stated",
          value: hasRoomCap
            ? "1% Room Rent Cap Detected"
            : /no\s+room\s+rent/i.test(lower)
            ? "No Room Rent Limit"
            : "Not stated in uploaded text",
          plain_meaning: hasRoomCap
            ? "Choosing a room costlier than 1% of cover cuts your ENTIRE hospital bill proportionally."
            : "Verify room limit in your Customer Information Sheet (CIS).",
          page_ref: 1,
        },
        {
          feature: "Mandatory Co-Payment",
          status: hasCopay ? "limited" : "covered",
          value: hasCopay ? "Mandatory co-pay detected" : "0% (None detected)",
          plain_meaning: hasCopay
            ? "You pay a fixed percentage of every approved claim out of pocket."
            : "No mandatory co-pay deduction found in the pasted text.",
          page_ref: 1,
        },
        {
          feature: "Consumables / Non-Medical Items",
          status: /consumables.*excluded/i.test(lower)
            ? "excluded"
            : /consumables.*covered/i.test(lower)
            ? "covered"
            : "not_stated",
          value: /consumables.*excluded/i.test(lower)
            ? "Excluded"
            : /consumables.*covered/i.test(lower)
            ? "Covered"
            : "Not stated in uploaded text",
          plain_meaning: "Gloves, syringes, and PPE kits typically make up 8%–12% of a hospital bill.",
          page_ref: 1,
        },
      ];

      const sampleBill = detectedCat === "motor" ? 200000 : 500000;
      let estPayable = sampleBill;
      if (hasRoomCap) estPayable -= sampleBill * 0.30;
      if (/consumables.*excluded/i.test(lower)) estPayable -= sampleBill * 0.10;
      if (hasCopay) estPayable *= 0.8;
      if (noHydro) estPayable *= 0.65;
      estPayable = Math.round(Math.max(0, estPayable));

      const crisisWalkthrough = {
        scenario_title:
          detectedCat === "motor"
            ? "Accident or Monsoon Damage (Sample ₹2,00,000 garage bill)"
            : detectedCat === "endowment_ulip"
            ? "Death Benefit vs. Maturity Return Reality"
            : "Emergency Hospitalization (Sample ₹5,00,000 metro surgery bill)",
        what_policy_covers: [
          detectedCat === "motor"
            ? "Accident repairs at cashless garages (waterlogged engine seizure requires Engine Protect)."
            : "Inpatient hospitalization, ICU, surgeon fees, and medicines up to your Sum Insured.",
          "Under IRDAI 2024 rules, cashless admission must be decided in 1 hour and final discharge in 3 hours.",
        ],
        estimated_claim_split:
          detectedCat === "endowment_ulip"
            ? null
            : {
                sample_bill_inr: sampleBill,
                policy_pays_inr: estPayable,
                you_pay_inr: Math.max(0, sampleBill - estPayable),
                why_shortfall:
                  redTraps.length > 0
                    ? "Detected room-rent cap, co-pay, or missing add-on reduces claim payout."
                    : "Minimal out-of-pocket expected when admitted in an eligible room/garage.",
              },
        claim_day_steps: [
          "Intimate the insurer/TPA immediately and confirm eligible room category or garage survey first.",
          "Keep Policy Copy, Photo ID, and prior medical/vehicle bills ready.",
          "Escalate any discharge delay beyond 3 hours citing IRDAI's 2024 Master Circular.",
        ],
      };

      const peerComparison = {
        category_label: detectedCat.replace("_", " ").toUpperCase(),
        policy_grade: grade,
        rating_out_of_5: rating5,
        blended_score: blended,
        estimated_rank: estRank,
        total_peers_compared: peerPlans.length,
        percentile_label:
          topPct <= 50
            ? `Top ${topPct}% of ${peerPlans.length} peers`
            : `Bottom ${Math.max(5, 100 - topPct)}% of ${peerPlans.length} peers`,
        insurer_vs_peer_avg: sideview
          ? {
              insurer_amount_paid_pct: sideview.metrics.amount_settlement_ratio_pct,
              peer_avg_amount_paid_pct: sideview.peer_benchmarks.peer_avg_amount_settlement_pct,
              insurer_complaints_per_10k: sideview.metrics.complaints_per_10k_claims,
              peer_avg_complaints_per_10k: sideview.peer_benchmarks.peer_avg_complaints_per_10k,
              peer_percentile: sideview.derived_analytics.peer_percentile,
              verdict_line: `Pays ${sideview.metrics.amount_settlement_ratio_pct}% of claim amount vs. peer average ${sideview.peer_benchmarks.peer_avg_amount_settlement_pct}%.`,
            }
          : null,
        top_peer_alternatives: topPeerAlts,
      };

      const buyVerdictTimeline = {
        purchase_year: effectivePy,
        purchase_year_source: pySource,
        at_purchase: {
          badge: effectivePy ? `Purchased in ${effectivePy}` : "Year Not Specified",
          verdict:
            redTraps.length === 0
              ? "Clean clauses whenever bought"
              : effectivePy && effectivePy <= 2020
              ? "Common pre-2021 standard, now dated"
              : "Deduction traps present from Day 1",
          summary: effectivePy
            ? `Evaluated for a ${effectivePy} purchase against Indian IRDAI standards of that era.`
            : "Enter your purchase year above for a historical Then-vs-Now comparison.",
        },
        today: {
          badge: redTraps.length === 0 && score >= 80 ? "Strong Keep / Best Buy Today" : "Not a Best Buy Today",
          verdict:
            redTraps.length === 0 && score >= 80
              ? "Competitive against current Indian peers"
              : "Stronger zero-cap peers are available today",
          summary:
            redTraps.length === 0 && score >= 80
              ? "No major deduction traps detected — worth keeping active at renewal."
              : "Review the peer alternatives below and port 45–60 days before renewal rather than canceling.",
          bullets: [
            `Policy Grade ${grade} (${peerComparison.percentile_label}).`,
            redTraps.length > 0
              ? `Top risk: ${redTraps[0].title}.`
              : "Zero major bill-cutting traps detected in supplied text.",
          ],
        },
      };

      const glossary = [
        { term: "Sum Insured / IDV", meaning: "Maximum rupee amount the insurer pays in a policy year or total loss." },
        {
          term: "Proportionate Deduction",
          meaning: "Picking a room above your limit cuts doctor, surgeon, and OT bills by the same percentage.",
        },
        { term: "Co-Payment", meaning: "Fixed percentage of every approved claim that you must pay yourself." },
        {
          term: "Moratorium (60 Months)",
          meaning: "After 5 continuous years, claims cannot be rejected for non-disclosure unless fraud is proven.",
        },
      ];

      return {
        policy_spec: {
          category: detectedCat,
          insurer_name: matchedInsurer?.display_name || "Browser Air-Gapped Clause Audit",
          insurer_id: matchedInsurer?.insurer_id || null,
          plan_name: "Locally Audited Policy Document",
          purchase_year: effectivePy,
        },
        transparency_score: score,
        overall_traffic_light: light,
        pros,
        watchouts,
        red_traps: redTraps,
        insurer_analytics: sideview,
        matched_court_rulings: matchedRulings,
        complete_feature_matrix: featureMatrix,
        crisis_walkthrough: crisisWalkthrough,
        peer_comparison: peerComparison,
        buy_verdict_timeline: buyVerdictTimeline,
        financial_terms_glossary: glossary,
        hold_or_exit: {
          action: redTraps.length > 0 ? "PORT_OR_UPGRADE" : "HOLD",
          headline:
            redTraps.length > 0
              ? "Hidden Claim-Deduction Traps Found — Port/Upgrade Safely (Never Cancel Before Issuance)"
              : "Clean Clause Structure — Safe to Hold & Renew",
          reasoning: [
            redTraps.length > 0
              ? `Detected ${redTraps.length} high-impact deduction trap(s) that can significantly reduce claim payouts during a real emergency.`
              : "No major room-rent caps, heavy mandatory co-pays, or unendorsed flood exclusions were detected in the supplied policy clauses.",
            matchedInsurer
              ? `${matchedInsurer.display_name} holds a ${matchedInsurer.metrics.amount_settlement_ratio_pct}% Amount Settlement Ratio with ${matchedInsurer.metrics.complaints_per_10k_claims} complaints per 10k claims.`
              : "Include Page 1 with your insurer's full company name to attach their live IRDAI claim payout track record.",
          ],
          next_steps: [
            "For Health policies, apply for IRDAI Portability 45–60 days before renewal so 36m PED & 60m Moratorium credits transfer intact.",
            "Double-check your proposal form copy so every existing medical condition, surgery, and habit is recorded truthfully.",
            "Download your Policy Report PDF below for your family records.",
          ],
        },
        proposal_obligations: [
          "Ensure 100% truthful medical, smoking, alcohol, and prior-policy disclosures on proposals (Rekhaben Rathod SC 2019).",
          "Keep your signed Customer Information Sheet (CIS) and previous renewal notices saved for IRDAI portability & claim proof.",
        ],
        redaction_summary: {
          total_redactions: localRedaction.totalRedactions,
          entities_redacted: localRedaction.findings,
          redacted_text_preview: localRedaction.redactedText.slice(0, 1200),
        },
        truth_sheet_pdf_payload: {
          page_2_evidence_and_actions: {
            verbatim_citations: [
              {
                page: 1,
                section: "Browser Local Extract",
                quote: localRedaction.redactedText.slice(0, 220),
                verified: true,
              },
            ],
          },
        },
      };
    }
  );
}

// ===========================================================================
// New v2 Live DB, Hybrid FTS5+Vector Search & GraphRAG Dispute Thinking APIs
// ===========================================================================
export async function searchRulingsAPI(
  params: { q?: string; category?: string; court?: string; hotOnly?: boolean },
  offlineMode = false
) {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category && params.category !== "all") qs.set("category", params.category);
  if (params.court && params.court !== "all") qs.set("court", params.court);
  if (params.hotOnly) qs.set("hot_only", "true");

  return fetchOrFallback(
    `/api/v1/legal/rulings?${qs.toString()}`,
    undefined,
    offlineMode,
    () => {
      const q = (params.q || "").trim().toLowerCase();
      let list = [...(rulingsBundle.rulings as any[])];
      if (params.category && params.category !== "all") {
        list = list.filter((r) => (r.categories || []).includes(params.category));
      }
      if (params.hotOnly) {
        list = list.filter((r) => Boolean(r.is_hot));
      }
      if (params.court && params.court !== "all") {
        list = list.filter((r) => {
          const c = (r.court || "").toLowerCase();
          if (params.court === "supreme_court") return c.includes("supreme court");
          if (params.court === "high_court") return c.includes("high court");
          if (params.court === "ncdrc") return c.includes("ncdrc");
          if (params.court === "ombudsman") return c.includes("ombudsman") || c.includes("irdai");
          return true;
        });
      }
      if (q) {
        list = list.filter((r) =>
          `${r.case_name} ${r.court} ${r.holding_plain_english} ${r.how_to_use_in_dispute} ${(r.topic_tags || []).join(" ")}`
            .toLowerCase()
            .includes(q)
        );
      }
      return { count: list.length, rulings: list, search_backend: "browser_local" };
    }
  );
}

export async function searchSchemesAPI(
  params: { q?: string; group?: string; state?: string },
  offlineMode = false
) {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.group && params.group !== "all") qs.set("group", params.group);
  if (params.state && params.state !== "all") qs.set("state", params.state);

  return fetchOrFallback(
    `/api/v1/govt-schemes?${qs.toString()}`,
    undefined,
    offlineMode,
    () => {
      const q = (params.q || "").trim().toLowerCase();
      let list = [...(schemesBundle.schemes as any[])];
      if (params.group && params.group !== "all") {
        list = list.filter((s) => s.scheme_group === params.group);
      }
      if (params.state && params.state !== "all") {
        list = list.filter((s) =>
          params.group === "state_govt"
            ? s.state_code === params.state
            : s.state_code === params.state || s.state_code === "ALL_INDIA"
        );
      }
      if (q) {
        list = list.filter((s) =>
          `${s.name} ${s.state_name || ""} ${s.eligibility} ${(s.what_is_covered || []).join(" ")} ${s.smart_pairing_advice}`
            .toLowerCase()
            .includes(q)
        );
      }
      return { count: list.length, schemes: list, search_backend: "browser_local" };
    }
  );
}

export async function runDisputeThinkingAPI(
  payload: {
    insurer_name: string;
    policy_category: string;
    situation_summary: string;
    what_insurer_did_wrong: string;
    proofs_available: string[];
    claim_amount_inr: number;
    policy_years_continuous: number;
    days_since_rejection: number;
  },
  offlineMode = false
) {
  return fetchOrFallback(
    "/api/v1/dispute/think",
    { method: "POST", body: JSON.stringify(payload) },
    offlineMode,
    () => {
      const lower = `${payload.situation_summary} ${payload.what_insurer_did_wrong}`.toLowerCase();
      const matched = (rulingsBundle.rulings as any[]).filter((r) =>
        r.categories.includes(payload.policy_category === "life" ? "term_life" : payload.policy_category)
      );
      const ombudsmanEligible = payload.claim_amount_inr <= 5000000 && payload.days_since_rejection <= 365;
      const proofsCount = payload.proofs_available.length;
      const strength = Math.min(95, 50 + proofsCount * 8 + (payload.policy_years_continuous >= 5 ? 10 : 0));
      return {
        engine: "Browser Local Dispute Thinking Fallback",
        case_strength_score_0_to_100: strength,
        case_strength_verdict:
          strength >= 75
            ? "STRONG STATUTORY CASE — High Probability of Resolution Without Court Litigation"
            : "SOLID CASE — Strengthen Missing Proofs & Escalate via Bima Bharosa / Ombudsman",
        detected_issue_traps: lower.includes("pre-existing") ? ["PED_NON_DISCLOSURE"] : ["PARTIAL_DEDUCTION"],
        proof_audit: {
          proofs_confirmed_count: proofsCount,
          total_essential_proofs: 5,
          missing_proofs_to_collect_immediately: [],
        },
        insurer_historical_pattern: {
          matched_in_irdai_db: false,
          insurer_display_name: payload.insurer_name,
          historical_pattern_match: false,
          matching_past_denial_patterns: [],
          direct_court_cases_involving_insurer: [],
          metrics_snapshot: null,
        },
        governing_irdai_regulations: [
          {
            title: "IRDAI (Protection of Policyholders' Interests) Regulations, 2024",
            clause_ref: "14-Day GRO SLA · Binding Free Ombudsman up to ₹50L",
            protection: "Insurers must give clause-cited written reasons and comply with Ombudsman awards within 30 days.",
          },
        ],
        matched_court_precedents: matched.slice(0, 4),
        fastest_zero_court_justice_path: [
          {
            step: 1,
            stage: "Tier 1 — Insurer GRO (Written Statutory Notice)",
            timeline: "14 Days",
            cost_inr: 0,
            why_no_court: "Creates mandatory paper trail backed by Supreme Court citations.",
          },
          {
            step: 2,
            stage: "Tier 2 — IRDAI Bima Bharosa (IGMS)",
            timeline: "15–30 Days",
            cost_inr: 0,
            why_no_court: "Directly impacts insurer public Complaints/10k score.",
          },
          {
            step: 3,
            stage: ombudsmanEligible ? "Tier 3 — Free Insurance Ombudsman (Bima Lokpal)" : "Tier 3 — e-Daakhil Consumer Forum",
            timeline: ombudsmanEligible ? "60–90 Days (Free, Binding)" : "6–12 Months",
            cost_inr: ombudsmanEligible ? 0 : 500,
            why_no_court: "Avoids multi-year civil litigation with binding adjudication.",
          },
        ],
        graph_reasoning_hops: ["Local browser statutory evaluation completed."],
      };
    }
  );
}

export async function fetchReviewsAPI(offlineMode = false) {
  return fetchOrFallback(
    "/api/v1/reviews?limit=30",
    undefined,
    offlineMode,
    () => ({ total_reviews: 0, average_rating: 0, reviews: [] as any[] })
  );
}

export async function submitReviewAPI(
  payload: {
    display_alias: string;
    role_label: string;
    category: string;
    rating: number;
    comment: string;
    turnstile_token?: string;
  },
  offlineMode = false
): Promise<{ data: any; error?: string; source: "fastapi_live" | "browser_local" }> {
  const { isOffline, timeoutMs } = getNetworkProfile();
  if (offlineMode || isOffline) {
    const clean = { ...payload };
    delete clean.turnstile_token;
    return {
      data: { id: Date.now(), ...clean, created_at_utc: new Date().toISOString() },
      source: "browser_local",
    };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(timeoutMs, 6000));
    const resp = await fetch(`${API_BASE}/api/v1/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      return { data: await resp.json(), source: "fastapi_live" };
    }
    if (resp.status >= 400 && resp.status < 500) {
      const errJson = await resp.json().catch(() => ({}));
      return {
        data: null,
        error:
          typeof errJson?.detail === "string"
            ? errJson.detail
            : "Please verify the human check and input fields.",
        source: "fastapi_live",
      };
    }
    throw new Error(`HTTP ${resp.status}`);
  } catch {
    const clean = { ...payload };
    delete clean.turnstile_token;
    return {
      data: { id: Date.now(), ...clean, created_at_utc: new Date().toISOString() },
      source: "browser_local",
    };
  }
}

export async function fetchSuggestionsAPI(offlineMode = false) {
  return fetchOrFallback(
    "/api/v1/suggestions?limit=30",
    undefined,
    offlineMode,
    () => ({ total_suggestions: 0, suggestions: [] as any[] })
  );
}

export async function submitSuggestionAPI(
  payload: {
    display_alias: string;
    suggestion_type: string;
    category: string;
    title: string;
    description: string;
    turnstile_token?: string;
  },
  offlineMode = false
): Promise<{ data: any; error?: string; source: "fastapi_live" | "browser_local" }> {
  const { isOffline, timeoutMs } = getNetworkProfile();
  if (offlineMode || isOffline) {
    const clean = { ...payload };
    delete clean.turnstile_token;
    return {
      data: { id: Date.now(), ...clean, upvotes: 1, created_at_utc: new Date().toISOString() },
      source: "browser_local",
    };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(timeoutMs, 6000));
    const resp = await fetch(`${API_BASE}/api/v1/suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      return { data: await resp.json(), source: "fastapi_live" };
    }
    if (resp.status >= 400 && resp.status < 500) {
      const errJson = await resp.json().catch(() => ({}));
      return {
        data: null,
        error:
          typeof errJson?.detail === "string"
            ? errJson.detail
            : "Please verify the human check and input fields.",
        source: "fastapi_live",
      };
    }
    throw new Error(`HTTP ${resp.status}`);
  } catch {
    const clean = { ...payload };
    delete clean.turnstile_token;
    return {
      data: { id: Date.now(), ...clean, upvotes: 1, created_at_utc: new Date().toISOString() },
      source: "browser_local",
    };
  }
}

export async function upvoteSuggestionAPI(id: number, offlineMode = false) {
  return fetchOrFallback(
    `/api/v1/suggestions/${id}/upvote`,
    { method: "POST" },
    offlineMode,
    () => ({ id, upvotes: 2 })
  );
}

export async function fetchKnowledgeGraphSummaryAPI(offlineMode = false) {
  return fetchOrFallback(
    "/api/v1/knowledge/graph-summary",
    undefined,
    offlineMode,
    () => ({
      knowledge_graph: {
        graph_engine: "browser_local",
        total_nodes: 150,
        total_edges: 240,
      },
      vector_backend: "browser_local",
    })
  );
}

export interface CopilotTurn {
  role: "user" | "assistant";
  text: string;
}

export interface CopilotCitation {
  page_number: number;
  excerpt: string;
  score?: number;
}

export interface CopilotMeta {
  mode: "gemini_live" | "local_clause_matcher" | "browser_local";
  model: string;
  citations: CopilotCitation[];
  redactions_applied: number;
  zero_retention: boolean;
}

function buildLocalBrowserCopilotFallback(
  redactedText: string,
  question: string,
  auditSummary: Record<string, any> | null,
  language: "en" | "hi"
): { answer: string; citations: CopilotCitation[] } {
  const stopWords = new Set([
    "the",
    "and",
    "for",
    "with",
    "that",
    "this",
    "what",
    "will",
    "have",
    "from",
    "your",
    "about",
    "does",
    "policy",
    "claim",
  ]);
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  const chunks = redactedText
    .split(/\n{2,}|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  const scored = chunks
    .map((excerpt) => {
      const low = excerpt.toLowerCase();
      let hits = 0;
      for (const tok of tokens) {
        if (low.includes(tok)) hits += 1;
      }
      return { page_number: 1, excerpt: excerpt.slice(0, 260), score: hits };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const citations: CopilotCitation[] =
    scored.length > 0
      ? scored
      : chunks.slice(0, 2).map((excerpt) => ({ page_number: 1, excerpt: excerpt.slice(0, 240), score: 0 }));

  const redTraps: string[] = Array.isArray(auditSummary?.red_traps) ? auditSummary.red_traps : [];

  if (language === "hi") {
    const lines = [
      scored.length > 0
        ? "आपके ब्राउज़र में मौजूद पॉलिसी टेक्स्ट से सबसे सटीक अंश:"
        : "सीधा शब्द-मिलान नहीं मिला; नीचे स्कैन किए गए टेक्स्ट के मुख्य अंश हैं:",
      ...citations.map((c) => `• पेज ${c.page_number}: "${c.excerpt}"`),
    ];
    if (redTraps.length > 0) {
      lines.push(`\nमुख्य सावधानी (Red Traps): ${redTraps.slice(0, 3).join("; ")}।`);
    }
    lines.push("\n(ऑफ़लाइन / लोकल मोड में उत्तर तैयार किया गया — 0 बाइट नेटवर्क उपयोग)");
    return { answer: lines.join("\n"), citations };
  }

  const lines = [
    scored.length > 0
      ? "Most relevant clauses matched locally inside your browser:"
      : "No exact keyword match found in the pasted snippet — closest clauses from your text:",
    ...citations.map((c) => `• Page ${c.page_number}: "${c.excerpt}"`),
  ];
  if (redTraps.length > 0) {
    lines.push(`\nKey Red Traps already flagged: ${redTraps.slice(0, 3).join("; ")}.`);
  }
  lines.push("\n(Answered locally inside your browser — switch to Live Mode with GEMINI_API_KEY for Gemini Helium reasoning.)");
  return { answer: lines.join("\n"), citations };
}

export async function askPolicyCopilotStream(
  params: {
    policyText: string;
    question: string;
    history: CopilotTurn[];
    language: "en" | "hi";
    categoryHint: string;
    auditSummary?: Record<string, any> | null;
    offlineMode?: boolean;
  },
  callbacks: {
    onMeta?: (meta: CopilotMeta) => void;
    onDelta: (chunk: string) => void;
    onDone?: (meta: CopilotMeta) => void;
  },
  signal?: AbortSignal
): Promise<CopilotMeta> {
  // Always mask Indian PII locally in browser RAM BEFORE any network call
  const scrubbedPolicy = scrubIndianPIILocally(params.policyText);
  const scrubbedQuestion = scrubIndianPIILocally(params.question);
  const scrubbedHistory = params.history.slice(-8).map((turn) => ({
    role: turn.role,
    text: scrubIndianPIILocally(turn.text).redactedText.slice(0, 2500),
  }));

  const runBrowserFallback = (): CopilotMeta => {
    const local = buildLocalBrowserCopilotFallback(
      scrubbedPolicy.redactedText,
      scrubbedQuestion.redactedText,
      params.auditSummary || null,
      params.language
    );
    const meta: CopilotMeta = {
      mode: "browser_local",
      model: "browser_local_clause_matcher",
      citations: local.citations,
      redactions_applied: scrubbedPolicy.totalRedactions + scrubbedQuestion.totalRedactions,
      zero_retention: true,
    };
    callbacks.onMeta?.(meta);
    callbacks.onDelta(local.answer);
    callbacks.onDone?.(meta);
    return meta;
  };

  const { isOffline } = getNetworkProfile("/audit/ask/stream");
  if (params.offlineMode || isOffline) {
    return runBrowserFallback();
  }

  let latestMeta: CopilotMeta = {
    mode: "local_clause_matcher",
    model: "deterministic_hybrid_rag",
    citations: [],
    redactions_applied: scrubbedPolicy.totalRedactions + scrubbedQuestion.totalRedactions,
    zero_retention: true,
  };

  try {
    const resp = await fetch(`${API_BASE}/api/v1/audit/ask/stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "text/event-stream",
      },
      body: JSON.stringify({
        policy_text: scrubbedPolicy.redactedText.slice(0, 100000),
        question: scrubbedQuestion.redactedText.slice(0, 600),
        history: scrubbedHistory,
        language: params.language,
        category_hint: params.categoryHint || "auto",
        audit_summary: params.auditSummary || null,
      }),
      signal,
    });

    if (!resp.ok || !resp.body) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let receivedAnyText = false;

    const processBlock = (rawBlock: string) => {
      const lines = rawBlock.split(/\r?\n/);
      let eventName = "message";
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;
      try {
        const payload = JSON.parse(dataLines.join("\n"));
        if (eventName === "meta") {
          latestMeta = {
            mode: payload.mode || "local_clause_matcher",
            model: payload.model || "deterministic_hybrid_rag",
            citations: Array.isArray(payload.citations) ? payload.citations : [],
            redactions_applied:
              Number(payload.redactions_applied || 0) +
              scrubbedPolicy.totalRedactions +
              scrubbedQuestion.totalRedactions,
            zero_retention: payload.zero_retention !== false,
          };
          callbacks.onMeta?.(latestMeta);
        } else if (eventName === "delta" && typeof payload.text === "string" && payload.text) {
          receivedAnyText = true;
          callbacks.onDelta(payload.text);
        } else if (eventName === "done") {
          if (payload.mode) latestMeta.mode = payload.mode;
          if (payload.model) latestMeta.model = payload.model;
        }
      } catch {
        // Ignore malformed partial SSE frame
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";
      for (const block of blocks) {
        if (block.trim()) processBlock(block);
      }
    }
    if (buffer.trim()) processBlock(buffer);

    if (!receivedAnyText) {
      return runBrowserFallback();
    }
    callbacks.onDone?.(latestMeta);
    return latestMeta;
  } catch (err: any) {
    if (err?.name === "AbortError") {
      callbacks.onDone?.(latestMeta);
      return latestMeta;
    }
    return runBrowserFallback();
  }
}

export const BUNDLED_DATA = {
  insurers: insurersBundle.insurers,
  plans: plansBundle.plans,
  rulings: rulingsBundle.rulings,
  guides: guidesBundle.guides,
  marketPulse: pulseBundle.updates,
  govtSchemes: schemesBundle.schemes,
};
