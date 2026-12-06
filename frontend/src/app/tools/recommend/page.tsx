"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import {
  HeartPulse,
  ShieldCheck,
  Car,
  Plane,
  Home,
  Gem,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Scale,
  ArrowRight,
  Lock,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import {
  confirmDecisionAPI,
  getOfflineInsurerSideview,
  recommendPlansAPI,
} from "@/lib/api";
import { formatINR } from "@/lib/localPrivacy";
import { InsurerSideSheet } from "@/components/tools/InsurerSideSheet";
import { DecisionConfirmDrawer } from "@/components/tools/DecisionConfirmDrawer";

const CAT_TABS = [
  { key: "health", label: "Health & Medical", icon: HeartPulse },
  { key: "term_life", label: "Life & Term", icon: ShieldCheck },
  { key: "motor", label: "Motor & EV", icon: Car },
  { key: "travel", label: "Travel", icon: Plane },
  { key: "home", label: "Home (BGR)", icon: Home },
  { key: "jewellery", label: "Jewellery", icon: Gem },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function RecommendPage() {
  const searchParams = useSearchParams();
  const initialCat = searchParams?.get("category") || "health";
  const { airGappedMode, pushHistory } = useAppShell();

  const [category, setCategory] = useState(
    CAT_TABS.some((t) => t.key === initialCat) ? initialCat : "health"
  );
  const [age, setAge] = useState(30);
  const [familySize, setFamilySize] = useState(2);
  const [cityTier, setCityTier] = useState("metro");
  const [sumInsuredLakhs, setSumInsuredLakhs] = useState(15);
  const [budget, setBudget] = useState(22000);
  const [vehicleType, setVehicleType] = useState("car");
  const [idvInr, setIdvInr] = useState(800000);
  const [annualIncome, setAnnualIncome] = useState(1500000);
  const [travelRegion, setTravelRegion] = useState("schengen_europe");
  const [jewelleryValue, setJewelleryValue] = useState(600000);
  const [wornOutside, setWornOutside] = useState(true);

  const [result, setResult] = useState<any>(null);
  const [dataSource, setDataSource] = useState<string>("browser_local");
  const [loading, setLoading] = useState(false);
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [sideInsurer, setSideInsurer] = useState<any>(null);
  const [confirmDossier, setConfirmDossier] = useState<any>(null);

  useEffect(() => {
    const qCat = searchParams?.get("category");
    if (qCat && CAT_TABS.some((t) => t.key === qCat)) {
      setCategory(qCat);
    }
  }, [searchParams]);

  const runMatch = async () => {
    setLoading(true);
    let payload: Record<string, any> = { annual_budget_inr: budget, top_n: 10 };
    if (category === "health") {
      payload = {
        ...payload,
        age,
        family_size: familySize,
        city_tier: cityTier,
        target_sum_insured_lakhs: sumInsuredLakhs,
        wants_consumables_cover: true,
      };
    } else if (category === "motor") {
      payload = {
        ...payload,
        vehicle_type: vehicleType,
        idv_inr: idvInr,
        flood_prone_city: true,
        wants_zero_dep: true,
        wants_engine_protect: true,
      };
    } else if (category === "term_life") {
      payload = {
        ...payload,
        age,
        annual_income_inr: annualIncome,
        dependents_count: 2,
        is_smoker: false,
      };
    } else if (category === "travel") {
      payload = {
        ...payload,
        destination_region: travelRegion,
        trip_days: 10,
        traveller_age: age,
      };
    } else if (category === "home") {
      payload = {
        ...payload,
        ownership: "owner",
        rebuild_value_inr: 6000000,
        contents_value_inr: 1000000,
        flood_or_quake_zone: true,
      };
    } else if (category === "jewellery") {
      payload = {
        ...payload,
        jewellery_value_inr: jewelleryValue,
        worn_outside_home: wornOutside,
      };
    }

    const { data, source } = await recommendPlansAPI(category, payload, airGappedMode);
    setResult(data);
    setDataSource(source);
    setLoading(false);
    pushHistory(`Top 10 ${category.replace("_", " ")} plans`, `/tools/recommend?category=${category}`);
  };

  useEffect(() => {
    runMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, airGappedMode]);

  const openInsurerSheet = (insurerId: string) => {
    setSideInsurer(getOfflineInsurerSideview(insurerId));
  };

  const handleConfirmPlan = async (planId: string) => {
    const { data } = await confirmDecisionAPI(planId, shortlist, budget, airGappedMode);
    setConfirmDossier(data);
  };

  const toggleShortlist = (planId: string) => {
    setShortlist((prev) =>
      prev.includes(planId) ? prev.filter((x) => x !== planId) : [...prev, planId].slice(0, 3)
    );
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-verdict-green">
            <Lock className="h-3.5 w-3.5" /> Zero Phone Number · Zero Affiliate Commissions
          </span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Compare 10+ Distinct IRDAI Insurers by Needs & Budget
          </h1>
        </div>
        <span className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px] text-muted">
          Engine: {dataSource === "fastapi_live" ? "Live FastAPI + Lakehouse" : "Browser Offline Mirror"}
        </span>
      </div>

      {/* Category Segmented Pills */}
      <div className="flex flex-wrap gap-2">
        {CAT_TABS.map((t) => {
          const Icon = t.icon;
          const active = category === t.key;
          return (
            <button
              key={t.key}
              onClick={() => {
                setCategory(t.key);
                setShortlist([]);
              }}
              className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-copper bg-copper/15 text-ink shadow-specular"
                  : "border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4 text-copper" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Anonymous Actuarial Inputs Panel */}
      <div className="bento-card rounded-3xl p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(category === "health" || category === "term_life" || category === "travel") && (
            <div>
              <label className="text-xs font-medium text-muted">Applicant Age</label>
              <input
                type="number"
                min={18}
                max={80}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="field-input mt-1 font-mono"
              />
            </div>
          )}
          {category === "health" && (
            <>
              <div>
                <label className="text-xs font-medium text-muted">City Tier</label>
                <select
                  value={cityTier}
                  onChange={(e) => setCityTier(e.target.value)}
                  className="field-input mt-1"
                >
                  <option value="metro">Metro (Bengaluru / Mumbai / Delhi / Hyd)</option>
                  <option value="tier1">Tier-1 City</option>
                  <option value="tier2">Tier-2 / Tier-3 Town</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted">Target Cover (₹ Lakhs)</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  step={5}
                  value={sumInsuredLakhs}
                  onChange={(e) => setSumInsuredLakhs(Number(e.target.value))}
                  className="field-input mt-1 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted">Members Covered</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={familySize}
                  onChange={(e) => setFamilySize(Number(e.target.value))}
                  className="field-input mt-1 font-mono"
                />
              </div>
            </>
          )}
          {category === "motor" && (
            <>
              <div>
                <label className="text-xs font-medium text-muted">Vehicle Type</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="field-input mt-1"
                >
                  <option value="car">Private Car</option>
                  <option value="ev">Electric Vehicle (EV)</option>
                  <option value="two_wheeler">Two-Wheeler</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted">Vehicle IDV (₹)</label>
                <input
                  type="number"
                  min={50000}
                  step={50000}
                  value={idvInr}
                  onChange={(e) => setIdvInr(Number(e.target.value))}
                  className="field-input mt-1 font-mono"
                />
              </div>
            </>
          )}
          {category === "term_life" && (
            <div>
              <label className="text-xs font-medium text-muted">Annual Income (₹)</label>
              <input
                type="number"
                min={300000}
                step={100000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="field-input mt-1 font-mono"
              />
            </div>
          )}
          {category === "travel" && (
            <div>
              <label className="text-xs font-medium text-muted">Destination Region</label>
              <select
                value={travelRegion}
                onChange={(e) => setTravelRegion(e.target.value)}
                className="field-input mt-1"
              >
                <option value="schengen_europe">Europe / Schengen (€30K+)</option>
                <option value="us_canada">USA / Canada ($250K+)</option>
                <option value="asia_middle_east">Asia / Middle East</option>
                <option value="worldwide">Worldwide</option>
              </select>
            </div>
          )}
          {category === "jewellery" && (
            <>
              <div>
                <label className="text-xs font-medium text-muted">Total Gold / Jewellery Value (₹)</label>
                <input
                  type="number"
                  min={50000}
                  step={50000}
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(Number(e.target.value))}
                  className="field-input mt-1 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted">Usage Scope</label>
                <select
                  value={wornOutside ? "allrisk" : "home"}
                  onChange={(e) => setWornOutside(e.target.value === "allrisk")}
                  className="field-input mt-1"
                >
                  <option value="allrisk">Worn Outside / Weddings (All-Risk)</option>
                  <option value="home">Stored Inside Home Only (BGR)</option>
                </select>
              </div>
            </>
          )}
          <div>
            <label className="text-xs font-medium text-muted">Comfortable Annual Budget (₹)</label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="field-input mt-1 font-mono"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={runMatch}
              disabled={loading}
              className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {loading ? "Ranking 10+ Insurers..." : "Recalculate Top 10"}
            </button>
          </div>
        </div>

        {/* Actuarial Tips */}
        {result?.actuarial_guidance?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-3">
            {result.actuarial_guidance.map((tip: string) => (
              <span
                key={tip}
                className="rounded-xl border border-copper/25 bg-copper/10 px-3 py-1.5 text-[11px] text-ink"
              >
                {tip}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Top 10 Diverse Insurers Cards */}
      <div className="space-y-4">
        {(result?.recommendations || []).map((plan: any, idx: number) => {
          const snap = plan.insurer_analytics_snapshot || {};
          const shortlisted = shortlist.includes(plan.plan_id);
          return (
            <motion.div
              key={plan.plan_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.03 }}
              className="bento-card rounded-3xl p-5"
            >
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-copper/15 px-2.5 py-0.5 font-mono text-xs font-extrabold text-copper">
                      #{plan.rank}
                    </span>
                    <h2 className="text-lg font-bold tracking-tight text-ink">
                      {plan.plan_name}
                    </h2>
                    <span className="rounded-full border border-hairline px-2.5 py-0.5 font-mono text-[10px] text-subtle">
                      UIN: {plan.uin}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                    <strong className="text-ink">{plan.insurer_name}</strong>
                    <span>·</span>
                    <span>
                      Match Score:{" "}
                      <strong className="font-mono text-verdict-green">
                        {plan.overall_match_score}/100
                      </strong>
                    </span>
                    <span>·</span>
                    <button
                      onClick={() => openInsurerSheet(plan.insurer_id)}
                      className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Inspect {plan.insurer_short_name} Analytics Side-View
                    </button>
                  </div>
                </div>

                {/* Indicative Budget Band */}
                <div className="flex shrink-0 flex-col items-start lg:items-end">
                  <div className="font-mono text-lg font-extrabold tabular-nums text-ink">
                    {formatINR(plan.indicative_annual_premium_inr.low)} –{" "}
                    {formatINR(plan.indicative_annual_premium_inr.high)}
                    <span className="text-xs font-normal text-muted">/yr</span>
                  </div>
                  <span
                    className={`mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      plan.indicative_annual_premium_inr.budget_status === "WITHIN_BUDGET"
                        ? "bg-verdict-green/15 text-verdict-green"
                        : "bg-verdict-amber/15 text-verdict-amber"
                    }`}
                  >
                    {plan.indicative_annual_premium_inr.budget_status.replaceAll("_", " ")}
                  </span>
                </div>
              </div>

              {/* Inline IRDAI Settlement Strip */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-hairline bg-canvas/80 p-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-[10px] uppercase text-subtle">Count CSR</span>
                  <div className="font-mono font-bold tabular-nums text-ink">
                    {snap.claim_settlement_ratio_count_pct}%
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-subtle">Amount Settled</span>
                  <div className="font-mono font-bold tabular-nums text-verdict-green">
                    {snap.amount_settlement_ratio_pct}%
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-subtle">Complaints / 10k</span>
                  <div className="font-mono font-bold tabular-nums text-ink">
                    {snap.complaints_per_10k_claims}
                  </div>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-subtle">Solvency</span>
                  <div className="font-mono font-bold tabular-nums text-ink">
                    {snap.solvency_ratio}x
                  </div>
                </div>
              </div>

              {/* Pros & Watchouts */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2 text-xs">
                <div className="space-y-1">
                  {(plan.key_pros || []).slice(0, 2).map((pro: string) => (
                    <div key={pro} className="flex items-start gap-1.5 text-muted">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-green" />
                      <span>{pro}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  {(plan.key_watchouts || []).slice(0, 2).map((w: string) => (
                    <div key={w} className="flex items-start gap-1.5 text-muted">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Row */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3.5">
                <button
                  onClick={() => toggleShortlist(plan.plan_id)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    shortlisted
                      ? "border-copper bg-copper/15 text-copper"
                      : "border-hairline bg-canvas text-muted hover:text-ink"
                  }`}
                >
                  {shortlisted ? "✓ Added to PDF Comparison" : "+ Add to Comparison PDF"}
                </button>
                <button
                  onClick={() => handleConfirmPlan(plan.plan_id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-bold text-canvas transition hover:opacity-90"
                >
                  Confirm Plan · Get 3-Page PDF & Safe Link
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Matched Supreme Court Precedents for this Category */}
      {result?.relevant_court_rulings?.length > 0 && (
        <div className="bento-card rounded-3xl p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-copper">
            <Scale className="h-4 w-4" />
            Supreme Court Precedents Relevant to {category.replace("_", " ").toUpperCase()}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {result.relevant_court_rulings.map((r: any) => (
              <div key={r.ruling_id} className="rounded-2xl border border-hairline bg-canvas p-3.5 text-xs">
                <div className="font-bold text-ink">
                  {r.case_name} ({r.year})
                </div>
                <p className="mt-1.5 text-muted">{r.holding_plain_english}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Slide-Over Insurer Analytics Sheet & Deliberate Confirmation Drawer */}
      <InsurerSideSheet insurer={sideInsurer} onClose={() => setSideInsurer(null)} />
      <DecisionConfirmDrawer
        dossier={confirmDossier}
        onClose={() => setConfirmDossier(null)}
      />
    </div>
  );
}
