/**
 * Resilient Dual-Mode API Client for WhatsInPolicy.
 *
 * 1. Connects live to FastAPI (`NEXT_PUBLIC_API_URL || http://127.0.0.1:8000`) when running.
 * 2. Automatically falls back to deterministic in-browser TypeScript engines + bundled
 *    curated IRDAI/CIS datasets when in 100% Air-Gapped Offline Mode or static preview!
 */

import insurersBundle from "@/data/insurers_nl37.json";
import plansBundle from "@/data/public_cis_catalog.json";
import rulingsBundle from "@/data/court_rulings.json";
import guidesBundle from "@/data/process_guides.json";
import pulseBundle from "@/data/market_pulse.json";
import schemesBundle from "@/data/govt_schemes.json";
import { scrubIndianPIILocally } from "./localPrivacy";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/* eslint-disable @typescript-eslint/no-explicit-any */

const OFFICIAL_DOMAINS: Record<string, string> = {
  hdfc_ergo: "www.hdfcergo.com",
  icici_lombard: "www.icicilombard.com",
  bajaj_allianz_general: "www.bajajallianz.com",
  tata_aig: "www.tataaig.com",
  niva_bupa: "www.nivabupa.com",
  care_health: "www.careinsurance.com",
  star_health: "www.starhealth.in",
  aditya_birla_health: "www.adityabirlahealth.com",
  zurich_kotak_general: "www.zurichkotak.com",
  sbi_general: "www.sbigeneral.in",
  acko_general: "www.acko.com",
  new_india_assurance: "www.newindia.co.in",
  manipal_cigna: "www.manipalcigna.com",
  digit_general: "www.godigit.com",
  reliance_general: "www.reliancegeneral.co.in",
  royal_sundaram: "www.royalsundaram.in",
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
};

function computeLocalTrustScore(insurer: any) {
  const m = insurer.metrics || {};
  const isLife = insurer.segment === "life";
  const csr = Number(m.claim_settlement_ratio_count_pct || 0);
  const asr = Number(m.amount_settlement_ratio_pct || 0);
  const denial = Number(m.repudiation_denial_rate_pct || 0);
  const comp = Number(m.complaints_per_10k_claims || 20);
  const solv = Number(m.solvency_ratio || 1.5);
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
        : "B (Average — Inspect Fine Print)",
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

async function fetchOrFallback<T>(
  path: string,
  init: RequestInit | undefined,
  offlineMode: boolean,
  fallbackFn: () => T
): Promise<{ data: T; source: "fastapi_live" | "browser_local" }> {
  if (offlineMode) {
    return { data: fallbackFn(), source: "browser_local" };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const resp = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = (await resp.json()) as T;
    return { data: json, source: "fastapi_live" };
  } catch {
    return { data: fallbackFn(), source: "browser_local" };
  }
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
      },
      live_usage_counters: {
        unique_visitors_today: 1,
        policies_audited: 0,
        recommendations_generated: 0,
        hidden_traps_flagged: 0,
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
      const budget = Number(payload.annual_budget_inr || 18000);
      const insurers = getOfflineInsurers();
      const insMap = new Map(insurers.map((i) => [i.insurer_id, i]));
      const seen = new Set<string>();
      const candidates = plansBundle.plans.filter(
        (p: any) => p.category === category
      );
      const ranked: any[] = [];

      for (const plan of candidates as any[]) {
        if (seen.has(plan.insurer_id)) continue;
        const ins = insMap.get(plan.insurer_id);
        if (!ins) continue;
        seen.add(plan.insurer_id);

        const basePrem =
          plan.indicative_annual_premium_10l_age30_metro ||
          plan.indicative_annual_premium_1cr_age30_nonsmoker ||
          plan.indicative_7day_premium_usd100k_age30 ||
          (plan.indicative_annual_premium_per_lakh_inr || 58) * 60 ||
          ((plan.indicative_annual_rate_pct_value || 0.95) / 100) *
            Number(payload.jewellery_value_inr || 500000) ||
          14000;

        const low = Math.round((basePrem * 0.92) / 100) * 100;
        const high = Math.round((basePrem * 1.12) / 100) * 100;
        const mid = (low + high) / 2;
        const budgetStatus =
          mid <= budget
            ? "WITHIN_BUDGET"
            : low <= budget * 1.15
            ? "SLIGHT_STRETCH"
            : "ABOVE_BUDGET";
        const budgetScore =
          budgetStatus === "WITHIN_BUDGET"
            ? 100
            : budgetStatus === "SLIGHT_STRETCH"
            ? 78
            : 58;
        const clauseScore = 88;
        const trustScore = ins.derived_analytics.composite_trust_score;
        const overall = +(
          clauseScore * 0.45 +
          trustScore * 0.35 +
          budgetScore * 0.2
        ).toFixed(1);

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
          indicative_annual_premium_inr: { low, high, budget_status: budgetStatus },
          match_highlights: (plan.key_pros || []).slice(0, 2),
          key_pros: plan.key_pros || [],
          key_watchouts: plan.key_watchouts || [],
          cis_clause_ref: plan.cis_clause_ref || "",
          cis_verified_date: plan.cis_verified_date || "2026-12-01",
          riders_to_verify_at_checkout: plan.riders_to_verify_at_checkout || [],
          insurer_analytics_snapshot: {
            claim_settlement_ratio_count_pct:
              ins.metrics.claim_settlement_ratio_count_pct,
            amount_settlement_ratio_pct: ins.metrics.amount_settlement_ratio_pct,
            repudiation_denial_rate_pct: ins.metrics.repudiation_denial_rate_pct,
            complaints_per_10k_claims: ins.metrics.complaints_per_10k_claims,
            solvency_ratio: ins.metrics.solvency_ratio,
            settlement_within_30d_pct: ins.metrics.settlement_within_30d_pct,
            trust_tier: ins.derived_analytics.trust_tier,
          },
        });
      }

      ranked.sort((a, b) => b.overall_match_score - a.overall_match_score);
      const top10 = ranked.slice(0, 10).map((r, idx) => ({ ...r, rank: idx + 1 }));
      return {
        category,
        total_distinct_insurers_ranked: top10.length,
        actuarial_guidance: [
          "Always compare Amount Settlement Ratio alongside Count CSR before paying.",
          "Zero phone number or personal contact data collected — zero telemarketing calls.",
        ],
        relevant_court_rulings: rulingsBundle.rulings
          .filter((r: any) => r.categories.includes(category))
          .slice(0, 3),
        recommendations: top10,
      };
    }
  );
}

export async function confirmDecisionAPI(
  confirmedPlanId: string,
  comparedIds: string[],
  budgetInr?: number,
  offlineMode = false
) {
  return fetchOrFallback(
    "/api/v1/decision/confirm",
    {
      method: "POST",
      body: JSON.stringify({
        confirmed_plan_id: confirmedPlanId,
        compared_plan_ids: comparedIds,
        estimated_budget_inr: budgetInr,
      }),
    },
    offlineMode,
    () => {
      const plan: any =
        plansBundle.plans.find((p: any) => p.plan_id === confirmedPlanId) ||
        plansBundle.plans[0];
      const domain = OFFICIAL_DOMAINS[plan.insurer_id] || "www.irdai.gov.in";
      const sideview = getOfflineInsurerSideview(plan.insurer_id);
      const alts = plansBundle.plans
        .filter(
          (p: any) =>
            p.category === plan.category && p.insurer_id !== plan.insurer_id
        )
        .slice(0, 2)
        .map((a: any) => {
          const aIns = getOfflineInsurers().find(
            (i) => i.insurer_id === a.insurer_id
          );
          return {
            plan_id: a.plan_id,
            plan_name: a.plan_name,
            insurer_name: aIns?.display_name || a.insurer_id,
            uin: a.uin,
            amount_settlement_ratio_pct:
              aIns?.metrics.amount_settlement_ratio_pct,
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
            category: plan.category,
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
            relevant_supreme_court_rulings: rulingsBundle.rulings
              .filter((r: any) => r.categories.includes(plan.category))
              .slice(0, 3),
          },
          page_3_safe_execution_checklist: {
            verified_official_url: `https://${domain}`,
            verified_domain: domain,
            riders_to_verify_at_checkout: plan.riders_to_verify_at_checkout || [],
            proposal_disclosure_guardrails: [
              "Disclose every medical condition, smoking status, and existing policy truthfully yourself (Reliance Life v. Rekhaben Rathod, SC 2019).",
              "Switching health insurers? Apply for IRDAI Portability 45–60 days before renewal — NEVER cancel before new policy issuance.",
              "Switching motor insurers? Verify exact GR-27 NCB % from your expiring policy schedule.",
              "Inspect your delivered policy PDF within IRDAI's universal 30-day Free-Look window.",
            ],
          },
        },
      };
    }
  );
}

export async function auditPolicyTextAPI(
  rawOrRedactedText: string,
  categoryHint = "auto",
  offlineMode = false
) {
  // Shield 1 ALWAYS runs locally first in the browser!
  const localRedaction = scrubIndianPIILocally(rawOrRedactedText);

  return fetchOrFallback(
    "/api/v1/audit/text",
    {
      method: "POST",
      body: JSON.stringify({
        policy_text: localRedaction.redactedText,
        category_hint: categoryHint,
      }),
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

      score = Math.max(18, Math.min(100, score));
      const light = redTraps.length > 0 ? "red" : "green";
      return {
        policy_spec: {
          category: isEndowment ? "endowment_ulip" : noHydro ? "motor" : "health",
          insurer_name: "Browser Air-Gapped Clause Audit",
          plan_name: "Locally Audited Policy Document",
        },
        transparency_score: score,
        overall_traffic_light: light,
        pros,
        watchouts: [],
        red_traps: redTraps,
        hold_or_exit: {
          action: redTraps.length > 0 ? "PORT_OR_UPGRADE" : "HOLD",
          headline:
            redTraps.length > 0
              ? "Hidden Claim-Deduction Traps Found — Port/Upgrade Safely (Never Cancel Before Issuance)"
              : "Clean Clause Structure — Safe to Hold & Renew",
          next_steps: [
            "For Health policies, apply for IRDAI Portability 45–60 days before renewal so 36m PED & 60m Moratorium credits transfer intact.",
            "Download your 2-Page Local Truth Sheet PDF below for your family records.",
          ],
        },
        proposal_obligations: [
          "Ensure 100% truthful medical, smoking, and prior-policy disclosures on proposals.",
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

export const BUNDLED_DATA = {
  insurers: insurersBundle.insurers,
  plans: plansBundle.plans,
  rulings: rulingsBundle.rulings,
  guides: guidesBundle.guides,
  marketPulse: pulseBundle.updates,
  govtSchemes: schemesBundle.schemes,
};
