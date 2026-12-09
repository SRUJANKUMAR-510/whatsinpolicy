"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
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
  ArrowRight,
  Lock,
  SlidersHorizontal,
  Sparkles,
  Search,
  RotateCcw,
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
  { key: "term_life", label: "Life & Pure Term", icon: ShieldCheck },
  { key: "motor", label: "Motor & EV", icon: Car },
  { key: "travel", label: "Travel", icon: Plane },
  { key: "home", label: "Home (BGR)", icon: Home },
  { key: "jewellery", label: "Jewellery & Valuables", icon: Gem },
];

const PED_OPTIONS = [
  { key: "none", label: "None" },
  { key: "diabetes", label: "Diabetes" },
  { key: "hypertension", label: "BP / Hypertension" },
  { key: "thyroid", label: "Thyroid" },
  { key: "asthma", label: "Asthma" },
  { key: "cardiac", label: "Cardiac" },
  { key: "other", label: "Other PED" },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function RecommendPage() {
  const searchParams = useSearchParams();
  const initialCat = searchParams?.get("category") || "health";
  const { airGappedMode, pushHistory } = useAppShell();

  const [category, setCategory] = useState(
    CAT_TABS.some((t) => t.key === initialCat) ? initialCat : "health"
  );

  // Local-only optional display label (NEVER sent to backend — strictly browser RAM for PDF header)
  const [localPdfLabel, setLocalPdfLabel] = useState("");

  // Shared blank inputs (Zero prefilled user numbers — A3)
  const [age, setAge] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");

  // Health IRDAI Underwriting Intake
  const [familySize, setFamilySize] = useState("");
  const [cityTier, setCityTier] = useState("metro");
  const [occupationRisk, setOccupationRisk] = useState("desk_salaried");
  const [sumInsuredLakhs, setSumInsuredLakhs] = useState("");
  const [peds, setPeds] = useState<string[]>(["none"]);
  const [coversSeniors, setCoversSeniors] = useState(false);
  const [recentSurgeries, setRecentSurgeries] = useState(false);
  const [smokerTobacco, setSmokerTobacco] = useState(false);
  const [existingCorpLakhs, setExistingCorpLakhs] = useState("");
  const [existingIndLakhs, setExistingIndLakhs] = useState("");
  const [wantsConsumables, setWantsConsumables] = useState(true);
  const [wantsZeroCopay, setWantsZeroCopay] = useState(true);
  const [wantsOpd, setWantsOpd] = useState(false);
  const [wantsMaternity, setWantsMaternity] = useState(false);

  // Term Life IRDAI Underwriting Intake
  const [gender, setGender] = useState("male");
  const [annualIncome, setAnnualIncome] = useState("");
  const [occupationClass, setOccupationClass] = useState("salaried");
  const [educationLevel, setEducationLevel] = useState("graduate_plus");
  const [dependents, setDependents] = useState("");
  const [existingLoans, setExistingLoans] = useState("");
  const [existingLifeCover, setExistingLifeCover] = useState("");
  const [coverTillAge, setCoverTillAge] = useState("");
  const [payoutMode, setPayoutMode] = useState("lump_sum");
  const [hasHealthHistory, setHasHealthHistory] = useState(false);
  const [wantsCiRider, setWantsCiRider] = useState(false);
  const [wantsAdbRider, setWantsAdbRider] = useState(false);
  const [wantsWopRider, setWantsWopRider] = useState(false);

  // Motor & EV IRDAI Underwriting Intake
  const [vehicleType, setVehicleType] = useState("car");
  const [fuelType, setFuelType] = useState("petrol");
  const [vehicleAge, setVehicleAge] = useState("");
  const [idvInr, setIdvInr] = useState("");
  const [rtoZone, setRtoZone] = useState("zone_a_metro");
  const [policyCoverType, setPolicyCoverType] = useState("comprehensive");
  const [ncbPct, setNcbPct] = useState("");
  const [claimLastYear, setClaimLastYear] = useState(false);
  const [floodProne, setFloodProne] = useState(true);
  const [wantsZeroDep, setWantsZeroDep] = useState(true);
  const [wantsEngineProtect, setWantsEngineProtect] = useState(true);
  const [wantsEvBattery, setWantsEvBattery] = useState(false);
  const [wantsRti, setWantsRti] = useState(false);
  const [wantsRsa, setWantsRsa] = useState(false);

  // Travel IRDAI Underwriting Intake
  const [travelRegion, setTravelRegion] = useState("schengen_europe");
  const [tripType, setTripType] = useState("single_leisure");
  const [tripDays, setTripDays] = useState("");
  const [travellersCount, setTravellersCount] = useState("");
  const [wantsPedTravel, setWantsPedTravel] = useState(false);
  const [wantsAdventure, setWantsAdventure] = useState(false);
  const [wantsFlightDelay, setWantsFlightDelay] = useState(true);
  const [wantsGadgetCover, setWantsGadgetCover] = useState(false);

  // Home (BGR) Intake
  const [ownership, setOwnership] = useState("owner");
  const [propertyType, setPropertyType] = useState("apartment");
  const [carpetArea, setCarpetArea] = useState("");
  const [rebuildValue, setRebuildValue] = useState("");
  const [contentsValue, setContentsValue] = useState("");
  const [homeTenure, setHomeTenure] = useState("1");
  const [floodQuake, setFloodQuake] = useState(true);
  const [wantsBurglary, setWantsBurglary] = useState(true);
  const [wantsAltStay, setWantsAltStay] = useState(false);

  // Jewellery Intake
  const [jewelleryValue, setJewelleryValue] = useState("");
  const [storageMode, setStorageMode] = useState("frequent_wear");
  const [hasValuationCert, setHasValuationCert] = useState(false);
  const [wornOutside, setWornOutside] = useState(true);
  const [intlTravelJewel, setIntlTravelJewel] = useState(false);

  // Engine Output + myjobb.ai-style Post-Match Filter Rail
  const [result, setResult] = useState<any>(null);
  const [dataSource, setDataSource] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [sideInsurer, setSideInsurer] = useState<any>(null);
  const [confirmDossier, setConfirmDossier] = useState<any>(null);

  // Feed refinements
  const [feedSearch, setFeedSearch] = useState("");
  const [onlyWithinBudget, setOnlyWithinBudget] = useState(false);
  const [onlyHighAsr, setOnlyHighAsr] = useState(false);
  const [onlyLowComplaints, setOnlyLowComplaints] = useState(false);
  const [sortBy, setSortBy] = useState<"match" | "lowest_premium" | "highest_asr">("match");

  useEffect(() => {
    const qCat = searchParams?.get("category");
    if (qCat && CAT_TABS.some((t) => t.key === qCat)) {
      setCategory(qCat);
      setResult(null);
      setFormError("");
    }
  }, [searchParams]);

  const togglePed = (key: string) => {
    if (key === "none") {
      setPeds(["none"]);
      return;
    }
    setPeds((prev) => {
      const cleaned = prev.filter((x) => x !== "none");
      const next = cleaned.includes(key)
        ? cleaned.filter((x) => x !== key)
        : [...cleaned, key];
      return next.length ? next : ["none"];
    });
  };

  const resetAllFields = () => {
    setLocalPdfLabel("");
    setAge("");
    setBudgetMin("");
    setBudgetMax("");
    setFamilySize("");
    setSumInsuredLakhs("");
    setExistingCorpLakhs("");
    setExistingIndLakhs("");
    setAnnualIncome("");
    setDependents("");
    setExistingLoans("");
    setExistingLifeCover("");
    setCoverTillAge("");
    setVehicleAge("");
    setIdvInr("");
    setNcbPct("");
    setTripDays("");
    setTravellersCount("");
    setCarpetArea("");
    setRebuildValue("");
    setContentsValue("");
    setJewelleryValue("");
    setResult(null);
    setShortlist([]);
    setFormError("");
  };

  const runMatch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError("");

    const parsedMaxBudget = Number(budgetMax);
    const parsedMinBudget = budgetMin ? Number(budgetMin) : undefined;
    if (!parsedMaxBudget || parsedMaxBudget < 300) {
      setFormError("Please enter your maximum annual budget (₹) so we can map plans accurately.");
      return;
    }

    let payload: Record<string, any> = {
      annual_budget_inr: parsedMaxBudget,
      budget_max_inr: parsedMaxBudget,
      ...(parsedMinBudget ? { budget_min_inr: parsedMinBudget } : {}),
      top_n: 10,
    };

    if (category === "health") {
      const ageNum = Number(age);
      const siNum = Number(sumInsuredLakhs);
      const famNum = Number(familySize || 1);
      if (!ageNum || ageNum < 18 || ageNum > 85) {
        setFormError("Please enter Applicant Age (18–85 years) per IRDAI health underwriting rules.");
        return;
      }
      if (!siNum || siNum < 5) {
        setFormError("Please enter Target Cover in ₹ Lakhs (minimum ₹5 Lakhs).");
        return;
      }
      payload = {
        ...payload,
        age: ageNum,
        family_size: Math.min(8, Math.max(1, famNum)),
        covers_seniors_60plus: coversSeniors,
        city_tier: cityTier,
        occupation_risk: occupationRisk,
        target_sum_insured_lakhs: Math.min(100, siNum),
        pre_existing_conditions: peds,
        recent_surgeries_2yrs: recentSurgeries,
        is_smoker_or_tobacco: smokerTobacco,
        wants_consumables_cover: wantsConsumables,
        wants_opd_cover: wantsOpd,
        wants_maternity_cover: wantsMaternity,
        wants_zero_copay: wantsZeroCopay,
        existing_corporate_cover_lakhs: Number(existingCorpLakhs || 0),
        existing_individual_cover_lakhs: Number(existingIndLakhs || 0),
      };
    } else if (category === "term_life") {
      const ageNum = Number(age);
      const incNum = Number(annualIncome);
      if (!ageNum || ageNum < 18 || ageNum > 65) {
        setFormError("Please enter Applicant Age (18–65 years) for pure term underwriting.");
        return;
      }
      if (!incNum || incNum < 200000) {
        setFormError("Please enter Annual Income (₹2,00,000+) for IRDAI Human Life Value calculation.");
        return;
      }
      payload = {
        ...payload,
        age: ageNum,
        gender,
        annual_income_inr: incNum,
        occupation_class: occupationClass,
        education_level: educationLevel,
        dependents_count: Number(dependents || 0),
        existing_loans_inr: Number(existingLoans || 0),
        existing_life_cover_inr: Number(existingLifeCover || 0),
        is_smoker: smokerTobacco,
        has_health_history: hasHealthHistory,
        cover_till_age: Number(coverTillAge || 65),
        payout_mode: payoutMode,
        wants_ci_rider: wantsCiRider,
        wants_adb_rider: wantsAdbRider,
        wants_waiver_of_premium: wantsWopRider,
      };
    } else if (category === "motor") {
      const idvNum = Number(idvInr);
      if (!idvNum || idvNum < 25000) {
        setFormError("Please enter Vehicle IDV / Ex-Showroom Value (₹25,000+).");
        return;
      }
      payload = {
        ...payload,
        vehicle_type: vehicleType,
        fuel_type: vehicleType === "ev" ? "ev" : fuelType,
        vehicle_age_years: Number(vehicleAge || 0),
        idv_inr: idvNum,
        rto_zone: rtoZone,
        policy_cover_type: policyCoverType,
        ncb_pct: Number(ncbPct || 0),
        claim_made_last_year: claimLastYear,
        flood_prone_city: floodProne,
        wants_zero_dep: wantsZeroDep,
        wants_engine_protect: wantsEngineProtect,
        wants_ev_battery_protect: wantsEvBattery || vehicleType === "ev",
        wants_rti: wantsRti,
        wants_rsa: wantsRsa,
        wants_consumables: wantsConsumables,
      };
    } else if (category === "travel") {
      const ageNum = Number(age);
      const daysNum = Number(tripDays);
      if (!ageNum || !daysNum) {
        setFormError("Please enter Traveller Age and Trip Duration (days).");
        return;
      }
      payload = {
        ...payload,
        destination_region: travelRegion,
        trip_type: tripType,
        trip_days: daysNum,
        traveller_age: ageNum,
        travellers_count: Number(travellersCount || 1),
        wants_ped_cover: wantsPedTravel,
        wants_adventure_sports: wantsAdventure,
        wants_flight_delay_cover: wantsFlightDelay,
        wants_gadget_baggage_cover: wantsGadgetCover,
      };
    } else if (category === "home") {
      const rebNum = Number(rebuildValue);
      const contNum = Number(contentsValue);
      if (!rebNum && !contNum) {
        setFormError("Please enter Building Rebuilding Value and/or Contents Value (₹).");
        return;
      }
      payload = {
        ...payload,
        ownership,
        property_type: propertyType,
        carpet_area_sqft: Number(carpetArea || 1200),
        rebuild_value_inr: Math.max(500000, rebNum || 500000),
        contents_value_inr: Math.max(100000, contNum || 100000),
        tenure_years: Number(homeTenure || 1),
        flood_or_quake_zone: floodQuake,
        wants_burglary_cover: wantsBurglary,
        wants_alternate_accommodation: wantsAltStay,
      };
    } else if (category === "jewellery") {
      const jVal = Number(jewelleryValue);
      if (!jVal || jVal < 50000) {
        setFormError("Please enter Total Declared Jewellery / Asset Value (minimum ₹50,000).");
        return;
      }
      payload = {
        ...payload,
        jewellery_value_inr: jVal,
        storage_mode: storageMode,
        has_valuation_certificate: hasValuationCert,
        worn_outside_home: wornOutside,
        international_travel_needed: intlTravelJewel,
      };
    }

    setLoading(true);
    const { data, source } = await recommendPlansAPI(category, payload, airGappedMode);
    setResult(data);
    setDataSource(source);
    setLoading(false);
    pushHistory(
      `Compare & Buy · ${category.replace("_", " ")} (10+ Plans)`,
      `/tools/recommend?category=${category}`
    );
  };

  const filteredRecommendations = useMemo(() => {
    const raw: any[] = result?.recommendations || [];
    const q = feedSearch.trim().toLowerCase();
    const list = raw.filter((item) => {
      if (
        onlyWithinBudget &&
        !["WITHIN_BUDGET", "UNDER_BUDGET_VALUE"].includes(
          item.indicative_annual_premium_inr?.budget_status
        )
      ) {
        return false;
      }
      if (onlyHighAsr && (item.insurer_analytics_snapshot?.amount_settlement_ratio_pct || 0) < 88) {
        return false;
      }
      if (onlyLowComplaints && (item.insurer_analytics_snapshot?.complaints_per_10k_claims || 99) > 15) {
        return false;
      }
      if (q) {
        const hay = `${item.plan_name} ${item.insurer_name} ${item.uin} ${(item.key_pros || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "lowest_premium") {
      list.sort(
        (a, b) =>
          (a.indicative_annual_premium_inr?.low || 0) -
          (b.indicative_annual_premium_inr?.low || 0)
      );
    } else if (sortBy === "highest_asr") {
      list.sort(
        (a, b) =>
          (b.insurer_analytics_snapshot?.amount_settlement_ratio_pct || 0) -
          (a.insurer_analytics_snapshot?.amount_settlement_ratio_pct || 0)
      );
    }
    return list;
  }, [result, feedSearch, onlyWithinBudget, onlyHighAsr, onlyLowComplaints, sortBy]);

  const openInsurerSheet = (insurerId: string) => {
    setSideInsurer(getOfflineInsurerSideview(insurerId));
  };

  const handleConfirmPlan = async (planId: string) => {
    const { data } = await confirmDecisionAPI(
      planId,
      shortlist,
      Number(budgetMax || 20000),
      airGappedMode
    );
    const p1 = (data as any)?.decision_sheet_pdf_3page?.page_1_confirmed_choice_and_alternatives;
    if (localPdfLabel.trim() && p1) {
      p1.anonymous_goal_summary = `Prepared locally for ${localPdfLabel.trim()} · Zero-Commission Benchmark`;
    }
    setConfirmDossier(data);
  };

  const toggleShortlist = (planId: string) => {
    setShortlist((prev) =>
      prev.includes(planId) ? prev.filter((x) => x !== planId) : [...prev, planId].slice(0, 3)
    );
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-sage">
            <Lock className="h-3 w-3" /> Compare &amp; Buy · Zero Phone Number · Zero Commissions
          </span>
          <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Compare 10+ Distinct Indian Insurers by IRDAI Underwriting &amp; Budget
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted">
            Enter the base underwriting details Indian insurers actually price on—plus your budget
            range—to rank 10+ transparent plans you can tweak live before deciding.
          </p>
        </div>
        {dataSource && (
          <span className="rounded-full border border-hairline bg-surface px-3 py-1 font-mono text-[11px] text-muted">
            {dataSource === "fastapi_live"
              ? "Live FastAPI + SQLite Engine"
              : "Browser Offline Engine"}
          </span>
        )}
      </div>

      {/* 6 Insurance Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CAT_TABS.map((t) => {
          const Icon = t.icon;
          const active = category === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setCategory(t.key);
                setResult(null);
                setShortlist([]);
                setFormError("");
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition duration-150 ${
                active
                  ? "border-ink bg-ink text-canvas shadow-pill"
                  : "border-hairline bg-elevated text-muted hover:border-sage/40 hover:text-ink"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? "text-copper" : "text-sage"}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* IRDAI Underwriting Intake Form (100% Blank Initially — Zero Prefilled User Numbers!) */}
      <form onSubmit={runMatch} className="paper-grain bento-card rounded-[22px] bg-surface p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <span className="editorial-eyebrow">
              Step 1 · IRDAI Underwriting Profile ({category.replace("_", " ")})
            </span>
            <p className="mt-0.5 text-xs text-muted">
              All fields start clean. Optional PDF label stays strictly in browser RAM—never sent to any server.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllFields}
            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3 py-1 text-[11px] font-medium text-muted hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" /> Clear Form
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Optional Local-Only Name for PDF Header */}
          <div>
            <label className="editorial-eyebrow">Your Name / Label (Local PDF Only)</label>
            <input
              type="text"
              value={localPdfLabel}
              onChange={(e) => setLocalPdfLabel(e.target.value)}
              placeholder="Optional (never leaves browser)"
              className="field-input mt-1.5"
            />
          </div>

          {/* Age (Health / Term / Travel) */}
          {(category === "health" || category === "term_life" || category === "travel") && (
            <div>
              <label className="editorial-eyebrow">
                {category === "travel" ? "Eldest Traveller Age *" : "Primary Applicant Age *"}
              </label>
              <input
                type="number"
                min={1}
                max={85}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 32"
                className="field-input mt-1.5 font-mono"
              />
            </div>
          )}

          {/* HEALTH FIELDS */}
          {category === "health" && (
            <>
              <div>
                <label className="editorial-eyebrow">Members to Cover *</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={familySize}
                  onChange={(e) => setFamilySize(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">City / Hospital Zone</label>
                <select
                  value={cityTier}
                  onChange={(e) => setCityTier(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="metro">Zone A Metro (BLR / MUM / DEL / HYD)</option>
                  <option value="tier1">Zone B (Tier-1 City)</option>
                  <option value="tier2">Zone C (Tier-2 / Tier-3 Town)</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Occupation Risk Class</label>
                <select
                  value={occupationRisk}
                  onChange={(e) => setOccupationRisk(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="desk_salaried">Desk / Salaried / IT</option>
                  <option value="self_employed">Self-Employed / Business</option>
                  <option value="field_travel">Frequent Field / Travel</option>
                  <option value="hazardous_industrial">Industrial / High-Risk Site</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Target Cover (₹ Lakhs) *</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  step={5}
                  value={sumInsuredLakhs}
                  onChange={(e) => setSumInsuredLakhs(e.target.value)}
                  placeholder="e.g. 15"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Existing Office GHI (₹ Lakhs)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={existingCorpLakhs}
                  onChange={(e) => setExistingCorpLakhs(e.target.value)}
                  placeholder="e.g. 5 (0 if none)"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Existing Personal Cover (₹ Lakhs)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={existingIndLakhs}
                  onChange={(e) => setExistingIndLakhs(e.target.value)}
                  placeholder="e.g. 0"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </>
          )}

          {/* TERM LIFE FIELDS */}
          {category === "term_life" && (
            <>
              <div>
                <label className="editorial-eyebrow">Gender (Mortality Table)</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="male">Male</option>
                  <option value="female">Female (Lower IRDAI Rate)</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Annual Income (₹) *</label>
                <input
                  type="number"
                  min={200000}
                  step={50000}
                  value={annualIncome}
                  onChange={(e) => setAnnualIncome(e.target.value)}
                  placeholder="e.g. 1400000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Occupation Class</label>
                <select
                  value={occupationClass}
                  onChange={(e) => setOccupationClass(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="salaried">Salaried Employee</option>
                  <option value="professional">Doctor / CA / Architect / Lawyer</option>
                  <option value="self_employed">Self-Employed / Business</option>
                  <option value="homemaker_or_other">Homemaker / Other</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Education (Underwriting Tier)</label>
                <select
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="graduate_plus">Graduate / Post-Graduate</option>
                  <option value="diploma_12th">12th / Diploma</option>
                  <option value="other">Below 12th</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Financial Dependents</label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={dependents}
                  onChange={(e) => setDependents(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Existing Loans (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={existingLoans}
                  onChange={(e) => setExistingLoans(e.target.value)}
                  placeholder="e.g. 3500000 (0 if none)"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Existing Life Cover (₹)</label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={existingLifeCover}
                  onChange={(e) => setExistingLifeCover(e.target.value)}
                  placeholder="e.g. 0"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Cover Till Age</label>
                <input
                  type="number"
                  min={45}
                  max={85}
                  value={coverTillAge}
                  onChange={(e) => setCoverTillAge(e.target.value)}
                  placeholder="e.g. 65"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Nominee Payout Mode</label>
                <select
                  value={payoutMode}
                  onChange={(e) => setPayoutMode(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="lump_sum">100% Lump Sum</option>
                  <option value="monthly_income">Monthly Income Stream</option>
                  <option value="combo">Lump Sum + Monthly Income</option>
                </select>
              </div>
            </>
          )}

          {/* MOTOR & EV FIELDS */}
          {category === "motor" && (
            <>
              <div>
                <label className="editorial-eyebrow">Vehicle Class</label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="car">Private Car</option>
                  <option value="ev">Electric Vehicle (EV)</option>
                  <option value="two_wheeler">Two-Wheeler / Scooter</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Fuel Type</label>
                <select
                  value={vehicleType === "ev" ? "ev" : fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="petrol">Petrol</option>
                  <option value="diesel">Diesel</option>
                  <option value="cng">CNG / Hybrid</option>
                  <option value="ev">Electric (EV)</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Vehicle IDV / Value (₹) *</label>
                <input
                  type="number"
                  min={25000}
                  step={25000}
                  value={idvInr}
                  onChange={(e) => setIdvInr(e.target.value)}
                  placeholder="e.g. 850000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Vehicle Age (Years)</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={vehicleAge}
                  onChange={(e) => setVehicleAge(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">RTO Registration Zone</label>
                <select
                  value={rtoZone}
                  onChange={(e) => setRtoZone(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="zone_a_metro">Zone A (Top 8 Metros)</option>
                  <option value="zone_b_rest">Zone B (Rest of India)</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Cover Type</label>
                <select
                  value={policyCoverType}
                  onChange={(e) => setPolicyCoverType(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="comprehensive">Comprehensive (OD + TP)</option>
                  <option value="own_damage_only">Standalone Own Damage (OD)</option>
                  <option value="third_party_only">Third-Party Only (Statutory)</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Existing NCB % (0–50)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={5}
                  value={ncbPct}
                  onChange={(e) => setNcbPct(e.target.value)}
                  placeholder="e.g. 20"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </>
          )}

          {/* TRAVEL FIELDS */}
          {category === "travel" && (
            <>
              <div>
                <label className="editorial-eyebrow">Destination Region</label>
                <select
                  value={travelRegion}
                  onChange={(e) => setTravelRegion(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="schengen_europe">Schengen / Europe (€30k Mandate)</option>
                  <option value="us_canada">USA &amp; Canada (High Medical Cost)</option>
                  <option value="asia_middle_east">Asia &amp; Middle East</option>
                  <option value="worldwide">Worldwide</option>
                  <option value="domestic">Domestic India</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Trip Type</label>
                <select
                  value={tripType}
                  onChange={(e) => setTripType(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="single_leisure">Single Leisure Trip</option>
                  <option value="business_multi_trip">Annual Multi-Trip Business</option>
                  <option value="student_abroad">Student Studying Abroad</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Trip Duration (Days) *</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={tripDays}
                  onChange={(e) => setTripDays(e.target.value)}
                  placeholder="e.g. 12"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Number of Travellers</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={travellersCount}
                  onChange={(e) => setTravellersCount(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </>
          )}

          {/* HOME (BGR) FIELDS */}
          {category === "home" && (
            <>
              <div>
                <label className="editorial-eyebrow">Occupancy</label>
                <select
                  value={ownership}
                  onChange={(e) => setOwnership(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="owner">Homeowner (Structure + Contents)</option>
                  <option value="renter">Tenant (Contents Only)</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Property Type</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="apartment">Apartment / Flat</option>
                  <option value="independent_house">Independent House</option>
                  <option value="villa">Villa / Row House</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Carpet Area (sq.ft.)</label>
                <input
                  type="number"
                  min={200}
                  value={carpetArea}
                  onChange={(e) => setCarpetArea(e.target.value)}
                  placeholder="e.g. 1350"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Rebuilding Value (₹) *</label>
                <input
                  type="number"
                  min={500000}
                  step={100000}
                  value={rebuildValue}
                  onChange={(e) => setRebuildValue(e.target.value)}
                  placeholder="e.g. 4500000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Contents Value (₹)</label>
                <input
                  type="number"
                  min={100000}
                  step={50000}
                  value={contentsValue}
                  onChange={(e) => setContentsValue(e.target.value)}
                  placeholder="e.g. 1000000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">BGR Tenure (Years)</label>
                <select
                  value={homeTenure}
                  onChange={(e) => setHomeTenure(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="1">1 Year</option>
                  <option value="3">3 Years (Discounted)</option>
                  <option value="5">5 Years (Best Value)</option>
                  <option value="10">10 Years (Long-Term BGR)</option>
                </select>
              </div>
            </>
          )}

          {/* JEWELLERY FIELDS */}
          {category === "jewellery" && (
            <>
              <div>
                <label className="editorial-eyebrow">Total Declared Value (₹) *</label>
                <input
                  type="number"
                  min={50000}
                  step={50000}
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 750000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Primary Storage Pattern</label>
                <select
                  value={storageMode}
                  onChange={(e) => setStorageMode(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="frequent_wear">Worn Regularly / Weddings</option>
                  <option value="home_safe">Home Safe Mostly</option>
                  <option value="bank_locker">Bank Locker Mostly</option>
                </select>
              </div>
            </>
          )}

          {/* BUDGET RANGE (Min - Max) FOR ALL CATEGORIES */}
          <div>
            <label className="editorial-eyebrow">Min Annual Budget (₹)</label>
            <input
              type="number"
              min={300}
              step={500}
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              placeholder="e.g. 12000"
              className="field-input mt-1.5 font-mono"
            />
          </div>
          <div>
            <label className="editorial-eyebrow">Max Annual Budget (₹) *</label>
            <input
              type="number"
              min={300}
              step={500}
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder="e.g. 25000"
              className="field-input mt-1.5 font-mono"
            />
          </div>
        </div>

        {/* Category-Specific Risk & Rider Toggles */}
        <div className="mt-5 space-y-3 border-t border-hairline pt-4">
          {category === "health" && (
            <>
              <div>
                <span className="editorial-eyebrow">Pre-Existing Health Risks (IRDAI PED Disclosure)</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PED_OPTIONS.map((p) => {
                    const on = peds.includes(p.key);
                    return (
                      <button
                        type="button"
                        key={p.key}
                        onClick={() => togglePed(p.key)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          on
                            ? "border-sage bg-sage/15 text-sage"
                            : "border-hairline bg-elevated text-muted hover:text-ink"
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={coversSeniors} onChange={(e) => setCoversSeniors(e.target.checked)} className="accent-sage" />
                  Covers 60+ Senior Parents
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={recentSurgeries} onChange={(e) => setRecentSurgeries(e.target.checked)} className="accent-sage" />
                  Recent Operation / Hospitalization (Last 2 yrs)
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={smokerTobacco} onChange={(e) => setSmokerTobacco(e.target.checked)} className="accent-sage" />
                  Smoking / Tobacco Use
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={wantsConsumables} onChange={(e) => setWantsConsumables(e.target.checked)} className="accent-sage" />
                  100% Consumables Cover
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={wantsZeroCopay} onChange={(e) => setWantsZeroCopay(e.target.checked)} className="accent-sage" />
                  Zero Co-Pay Required
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={wantsOpd} onChange={(e) => setWantsOpd(e.target.checked)} className="accent-sage" />
                  Include OPD Cover
                </label>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={wantsMaternity} onChange={(e) => setWantsMaternity(e.target.checked)} className="accent-sage" />
                  Include Maternity Cover
                </label>
              </div>
            </>
          )}

          {category === "term_life" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={smokerTobacco} onChange={(e) => setSmokerTobacco(e.target.checked)} className="accent-sage" />
                Smoker / Tobacco User
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={hasHealthHistory} onChange={(e) => setHasHealthHistory(e.target.checked)} className="accent-sage" />
                Medical History / Chronic Illness
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsCiRider} onChange={(e) => setWantsCiRider(e.target.checked)} className="accent-sage" />
                Critical Illness Rider
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsAdbRider} onChange={(e) => setWantsAdbRider(e.target.checked)} className="accent-sage" />
                Accidental Death Benefit
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsWopRider} onChange={(e) => setWantsWopRider(e.target.checked)} className="accent-sage" />
                Waiver of Premium Rider
              </label>
            </div>
          )}

          {category === "motor" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={claimLastYear} onChange={(e) => setClaimLastYear(e.target.checked)} className="accent-sage" />
                Claim Made Last Year (Resets NCB)
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={floodProne} onChange={(e) => setFloodProne(e.target.checked)} className="accent-sage" />
                Flood / Waterlogging Prone City
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsZeroDep} onChange={(e) => setWantsZeroDep(e.target.checked)} className="accent-sage" />
                Zero Depreciation
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsEngineProtect} onChange={(e) => setWantsEngineProtect(e.target.checked)} className="accent-sage" />
                Engine / Hydrostatic Lock Protect
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsEvBattery} onChange={(e) => setWantsEvBattery(e.target.checked)} className="accent-sage" />
                EV Battery &amp; Charger Protect
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsRti} onChange={(e) => setWantsRti(e.target.checked)} className="accent-sage" />
                Return-to-Invoice (RTI)
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsRsa} onChange={(e) => setWantsRsa(e.target.checked)} className="accent-sage" />
                24×7 Roadside Assistance
              </label>
            </div>
          )}

          {category === "travel" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsPedTravel} onChange={(e) => setWantsPedTravel(e.target.checked)} className="accent-sage" />
                Pre-Existing Medical Emergency Cover
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsAdventure} onChange={(e) => setWantsAdventure(e.target.checked)} className="accent-sage" />
                Adventure Sports Cover
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsFlightDelay} onChange={(e) => setWantsFlightDelay(e.target.checked)} className="accent-sage" />
                Flight Delay &amp; Missed Connection
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsGadgetCover} onChange={(e) => setWantsGadgetCover(e.target.checked)} className="accent-sage" />
                Laptop / Gadget &amp; Baggage Protect
              </label>
            </div>
          )}

          {category === "home" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={floodQuake} onChange={(e) => setFloodQuake(e.target.checked)} className="accent-sage" />
                Flood / Earthquake Risk Zone
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsBurglary} onChange={(e) => setWantsBurglary(e.target.checked)} className="accent-sage" />
                Burglary &amp; Theft Add-On
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wantsAltStay} onChange={(e) => setWantsAltStay(e.target.checked)} className="accent-sage" />
                Alternate Accommodation Rent
              </label>
            </div>
          )}

          {category === "jewellery" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={wornOutside} onChange={(e) => setWornOutside(e.target.checked)} className="accent-sage" />
                Worn Outside Home (All-Risk Needed)
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={hasValuationCert} onChange={(e) => setHasValuationCert(e.target.checked)} className="accent-sage" />
                Have Govt-Approved Valuation Certificate
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={intlTravelJewel} onChange={(e) => setIntlTravelJewel(e.target.checked)} className="accent-sage" />
                Worldwide International Travel Cover
              </label>
            </div>
          )}
        </div>

        {formError && (
          <div className="mt-4 rounded-2xl border border-verdict-red/30 bg-verdict-red/10 px-4 py-2.5 text-xs font-medium text-verdict-red">
            {formError}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-muted">
            Deterministic IRDAI underwriting calculation · Indicative educational ranges (not binding quotes).
          </p>
          <span className="wip-cta-ring">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-copper" />
              {loading ? "Running Underwriting Engine..." : "Match 10+ Plans for My Profile"}
            </button>
          </span>
        </div>
      </form>

      {/* Empty Initial Prompt (Zero Prefilled Output Until User Submits!) */}
      {!result && !loading && (
        <div className="rounded-[20px] border border-dashed border-hairline bg-surface/60 px-6 py-12 text-center">
          <SlidersHorizontal className="mx-auto h-6 w-6 text-sage" />
          <h2 className="mt-2 font-serif text-2xl font-medium text-ink">
            Ready to match your real underwriting profile across 10+ distinct Indian insurers.
          </h2>
          <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-muted">
            We removed all prefilled dummy inputs so you start with a clean slate. Fill your actual
            age/asset details and annual budget range above, then click{" "}
            <strong className="text-ink">Match 10+ Plans for My Profile</strong>.
          </p>
        </div>
      )}

      {/* Results: myjobb.ai Sticky Left Filter Sidebar (252px) + Unified Rounded Hairline Feed */}
      {result && (
        <div className="wf-fade space-y-5">
          {/* Actuarial Guidance & IRDAI Underwriting Flags */}
          {(result.actuarial_guidance?.length > 0 || result.underwriting_flags?.length > 0) && (
            <div className="grid gap-3 md:grid-cols-2">
              {result.actuarial_guidance?.map((g: string, i: number) => (
                <div
                  key={`g-${i}`}
                  className="rounded-2xl border border-sage/25 bg-sage/10 px-4 py-3 text-xs leading-relaxed text-ink"
                >
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sage">
                    Actuarial Guidance ·{" "}
                  </span>
                  {g}
                </div>
              ))}
              {result.underwriting_flags?.map((f: string, i: number) => (
                <div
                  key={`f-${i}`}
                  className="rounded-2xl border border-verdict-amber/35 bg-verdict-amber/10 px-4 py-3 text-xs leading-relaxed text-ink"
                >
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-verdict-amber">
                    IRDAI Underwriting Flag ·{" "}
                  </span>
                  {f}
                </div>
              ))}
            </div>
          )}

          {/* Split Layout: Sticky 252px Left Filter Rail + Unified Editorial Feed */}
          <div className="grid gap-6 lg:grid-cols-[252px_1fr]">
            {/* Sticky Left Filter Rail */}
            <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
              <div className="rounded-[18px] border border-hairline bg-surface p-4 space-y-4">
                <div className="editorial-eyebrow">Refine {result.total_distinct_insurers_ranked} Matched Plans</div>

                <div>
                  <label className="editorial-eyebrow">Filter by Insurer or Clause</label>
                  <div className="relative mt-1.5">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-subtle" />
                    <input
                      value={feedSearch}
                      onChange={(e) => setFeedSearch(e.target.value)}
                      placeholder="e.g. HDFC, Optima, EV..."
                      className="field-input pl-8 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="editorial-eyebrow">Sort Order</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="field-input mt-1.5 text-xs"
                  >
                    <option value="match">Best Overall Match</option>
                    <option value="lowest_premium">Lowest Indicative Premium</option>
                    <option value="highest_asr">Highest Amount CSR %</option>
                  </select>
                </div>

                <div className="space-y-2 border-t border-hairline pt-3 text-xs">
                  <div className="editorial-eyebrow">Quality Filters</div>
                  <label className="flex items-center justify-between gap-2 text-muted hover:text-ink">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={onlyWithinBudget}
                        onChange={(e) => setOnlyWithinBudget(e.target.checked)}
                        className="accent-sage"
                      />
                      Within Budget Range
                    </span>
                  </label>
                  <label className="flex items-center justify-between gap-2 text-muted hover:text-ink">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={onlyHighAsr}
                        onChange={(e) => setOnlyHighAsr(e.target.checked)}
                        className="accent-sage"
                      />
                      Amount CSR ≥ 88%
                    </span>
                  </label>
                  <label className="flex items-center justify-between gap-2 text-muted hover:text-ink">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={onlyLowComplaints}
                        onChange={(e) => setOnlyLowComplaints(e.target.checked)}
                        className="accent-sage"
                      />
                      Complaints ≤ 15 / 10k
                    </span>
                  </label>
                </div>

                {result.budget_range_evaluated_inr && (
                  <div className="rounded-xl border border-hairline bg-elevated px-3 py-2 text-[11px] text-muted">
                    Budget range evaluated:{" "}
                    <span className="font-mono font-semibold text-ink">
                      {formatINR(result.budget_range_evaluated_inr.min)} –{" "}
                      {formatINR(result.budget_range_evaluated_inr.max)}
                    </span>
                  </div>
                )}
              </div>
            </aside>

            {/* Right: Unified Rounded Hairline Feed (myjobb.ai Signature!) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="font-mono text-xs text-muted">
                  <strong className="tabular-nums text-ink">{filteredRecommendations.length}</strong>{" "}
                  distinct IRDAI insurers matched · ranked transparently
                </div>
                {shortlist.length > 0 && (
                  <span className="rounded-full border border-sage/35 bg-sage/10 px-3 py-1 font-mono text-[11px] font-semibold text-sage">
                    {shortlist.length}/3 added to 3-Page Comparison PDF
                  </span>
                )}
              </div>

              <div className="editorial-feed divide-y divide-hairline">
                {filteredRecommendations.map((item: any) => {
                  const snap = item.insurer_analytics_snapshot || {};
                  const prem = item.indicative_annual_premium_inr || {};
                  const inShortlist = shortlist.includes(item.plan_id);
                  return (
                    <article key={item.plan_id} className="editorial-row group p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md border border-hairline bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-sage">
                              #{item.rank}
                            </span>
                            <h3 className="font-serif text-xl font-medium text-ink transition group-hover:text-sage">
                              {item.plan_name}
                            </h3>
                            <span className="font-mono text-[10.5px] text-subtle">
                              UIN · {item.uin}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-muted">
                            <span className="font-medium text-ink">{item.insurer_name}</span>
                            <span>·</span>
                            <span>
                              Match{" "}
                              <strong className="font-mono text-sage">
                                {item.overall_match_score}/100
                              </strong>
                            </span>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={() => openInsurerSheet(item.insurer_id)}
                              className="inline-flex items-center gap-1 font-medium text-sage hover:underline"
                            >
                              <BarChart3 className="h-3.5 w-3.5" />
                              Inspect Track Record
                            </button>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-lg font-semibold tabular-nums text-ink">
                            {formatINR(prem.low)} – {formatINR(prem.high)}
                            <span className="text-xs font-normal text-muted">/yr</span>
                          </div>
                          <span
                            className={`mt-1 inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                              prem.budget_status === "WITHIN_BUDGET" ||
                              prem.budget_status === "UNDER_BUDGET_VALUE"
                                ? "bg-verdict-green/12 text-verdict-green"
                                : prem.budget_status === "SLIGHT_STRETCH"
                                ? "bg-verdict-amber/12 text-verdict-amber"
                                : "bg-verdict-red/12 text-verdict-red"
                            }`}
                          >
                            {String(prem.budget_status || "").replaceAll("_", " ")}
                          </span>
                        </div>
                      </div>

                      {/* Compact IRDAI Metrics Strip */}
                      <div className="mt-3.5 grid grid-cols-2 gap-2.5 rounded-2xl border border-hairline bg-surface/80 p-3 sm:grid-cols-4">
                        <div>
                          <div className="editorial-eyebrow">Count CSR</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                            {snap.claim_settlement_ratio_count_pct}%
                          </div>
                        </div>
                        <div>
                          <div className="editorial-eyebrow">Amount Paid</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-sage">
                            {snap.amount_settlement_ratio_pct}%
                          </div>
                        </div>
                        <div>
                          <div className="editorial-eyebrow">Complaints / 10k</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                            {snap.complaints_per_10k_claims}
                          </div>
                        </div>
                        <div>
                          <div className="editorial-eyebrow">Solvency</div>
                          <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-ink">
                            {snap.solvency_ratio}x
                          </div>
                        </div>
                      </div>

                      {/* Pros & Watchouts */}
                      <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                        <div className="space-y-1">
                          {(item.key_pros || []).slice(0, 2).map((p: string) => (
                            <div key={p} className="flex items-start gap-1.5 text-muted">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-green" />
                              <span>{p}</span>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1">
                          {(item.key_watchouts || []).slice(0, 2).map((w: string) => (
                            <div key={w} className="flex items-start gap-1.5 text-muted">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
                              <span>{w}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
                        <button
                          type="button"
                          onClick={() => toggleShortlist(item.plan_id)}
                          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                            inShortlist
                              ? "border-sage bg-sage/15 text-sage"
                              : "border-hairline bg-canvas text-muted hover:text-ink"
                          }`}
                        >
                          {inShortlist ? "✓ In Comparison PDF" : "+ Add to 3-Page PDF"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmPlan(item.plan_id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-canvas transition hover:opacity-90"
                        >
                          Confirm &amp; Get 3-Page PDF + Safe Link
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
                {filteredRecommendations.length === 0 && (
                  <div className="p-8 text-center text-sm text-muted">
                    No plans matched your current left-rail filters. Relax a filter to view all 10+ options.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Insurer Analytics Drawer */}
      <InsurerSideSheet insurer={sideInsurer} onClose={() => setSideInsurer(null)} />

      {/* Deliberate Confirmation Gate Drawer (3-Page PDF + Bare Official Insurer Link) */}
      <DecisionConfirmDrawer
        dossier={confirmDossier}
        onClose={() => setConfirmDossier(null)}
      />
    </div>
  );
}
