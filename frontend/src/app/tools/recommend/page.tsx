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
  Info,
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

const PED_OPTIONS = [
  { key: "none", label: "None", labelHi: "कोई नहीं" },
  { key: "diabetes", label: "Diabetes", labelHi: "मधुमेह (Diabetes)" },
  { key: "hypertension", label: "BP / Hypertension", labelHi: "उच्च रक्तचाप (BP)" },
  { key: "thyroid", label: "Thyroid", labelHi: "थायरॉइड" },
  { key: "asthma", label: "Asthma", labelHi: "दमा (Asthma)" },
  { key: "cardiac", label: "Cardiac", labelHi: "हृदय रोग" },
  { key: "other", label: "Other PED", labelHi: "अन्य पुरानी बीमारी" },
];

const CATEGORY_KEYS = ["health", "term_life", "motor", "travel", "home", "jewellery"] as const;

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function RecommendPage() {
  const searchParams = useSearchParams();
  const initialCat = searchParams?.get("category") || "health";
  const { airGappedMode, pushHistory, lang, t } = useAppShell();

  const catTabs = [
    { key: "health", label: t.nav.catHealth, icon: HeartPulse },
    { key: "term_life", label: t.nav.catTerm, icon: ShieldCheck },
    { key: "motor", label: t.nav.catMotor, icon: Car },
    { key: "travel", label: t.nav.catTravel, icon: Plane },
    { key: "home", label: t.nav.catHome, icon: Home },
    { key: "jewellery", label: t.nav.catJewellery, icon: Gem },
  ];

  const [category, setCategory] = useState(
    CATEGORY_KEYS.includes(initialCat as any) ? initialCat : "health"
  );

  // User chooses how many ranked plans they want to review (no forced 10+ label!)
  const [resultsLimit, setResultsLimit] = useState<number>(10);

  // Local-only optional display label (NEVER sent to server — strictly browser RAM for PDF header)
  const [localPdfLabel, setLocalPdfLabel] = useState("");

  // Shared blank inputs (Zero prefilled user numbers)
  const [age, setAge] = useState("");
  const [budgetMin, setBudgetMin] = useState("");
  const [budgetMax, setBudgetMax] = useState("");

  // Health IRDAI Underwriting Intake (True IRDAI Zones 1/2/3 + Decimal Lakhs + Alcohol + Implants + BMI)
  const [familySize, setFamilySize] = useState("");
  const [cityTier, setCityTier] = useState("zone_1");
  const [occupationRisk, setOccupationRisk] = useState("desk_salaried");
  const [sumInsuredLakhs, setSumInsuredLakhs] = useState("");
  const [peds, setPeds] = useState<string[]>(["none"]);
  const [coversSeniors, setCoversSeniors] = useState(false);
  const [recentSurgeries, setRecentSurgeries] = useState(false);
  const [hasImplantsOrStents, setHasImplantsOrStents] = useState(false);
  const [smokerTobacco, setSmokerTobacco] = useState(false);
  const [alcoholUse, setAlcoholUse] = useState("none");
  const [bmiCategory, setBmiCategory] = useState("normal");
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

  // Engine Output + Post-Match Filter Rail
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [sideInsurer, setSideInsurer] = useState<any>(null);
  const [confirmDossier, setConfirmDossier] = useState<any>(null);

  // Feed refinements + mobile collapsible filter drawer toggle
  const [feedSearch, setFeedSearch] = useState("");
  const [onlyWithinBudget, setOnlyWithinBudget] = useState(false);
  const [onlyHighAsr, setOnlyHighAsr] = useState(false);
  const [onlyLowComplaints, setOnlyLowComplaints] = useState(false);
  const [sortBy, setSortBy] = useState<"match" | "lowest_premium" | "highest_asr">("match");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const qCat = searchParams?.get("category");
    if (qCat && CATEGORY_KEYS.includes(qCat as any)) {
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
    setAlcoholUse("none");
    setBmiCategory("normal");
    setHasImplantsOrStents(false);
    setRecentSurgeries(false);
    setSmokerTobacco(false);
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

    // Unrestricted positive budget validation (> ₹0, no negatives, min <= max)
    const parsedMaxBudget = Number(budgetMax);
    const hasMin = budgetMin.trim() !== "";
    const parsedMinBudget = hasMin ? Number(budgetMin) : undefined;

    if (!Number.isFinite(parsedMaxBudget) || parsedMaxBudget <= 0) {
      setFormError(
        lang === "hi"
          ? "कृपया अधिकतम वार्षिक बजट (₹0 से अधिक सकारात्मक संख्या) भरें।"
          : "Please enter a positive maximum annual budget (greater than ₹0)."
      );
      return;
    }
    if (hasMin && (!Number.isFinite(parsedMinBudget!) || parsedMinBudget! <= 0)) {
      setFormError(
        lang === "hi"
          ? "न्यूनतम बजट ₹0 से अधिक सकारात्मक संख्या होनी चाहिए।"
          : "Minimum budget must be a positive number greater than ₹0."
      );
      return;
    }
    if (hasMin && parsedMinBudget! > parsedMaxBudget) {
      setFormError(
        lang === "hi"
          ? "न्यूनतम बजट अधिकतम बजट से अधिक नहीं हो सकता।"
          : "Minimum annual budget cannot exceed maximum annual budget."
      );
      return;
    }

    let payload: Record<string, any> = {
      annual_budget_inr: Math.round(parsedMaxBudget),
      budget_max_inr: Math.round(parsedMaxBudget),
      ...(parsedMinBudget ? { budget_min_inr: Math.round(parsedMinBudget) } : {}),
      top_n: resultsLimit,
    };

    if (category === "health") {
      const ageNum = Number(age);
      const siNum = Number(sumInsuredLakhs);
      const famNum = familySize.trim() === "" ? 1 : Number(familySize);
      const corpLakhs = existingCorpLakhs.trim() === "" ? 0 : Number(existingCorpLakhs);
      const indLakhs = existingIndLakhs.trim() === "" ? 0 : Number(existingIndLakhs);

      if (!Number.isFinite(ageNum) || ageNum < 18 || ageNum > 85) {
        setFormError(
          lang === "hi"
            ? "कृपया मुख्य आवेदक की आयु 18 से 85 वर्ष के बीच भरें।"
            : "Please enter Primary Applicant Age between 18 and 85 years."
        );
        return;
      }
      if (!Number.isFinite(famNum) || famNum < 1 || famNum > 8) {
        setFormError(
          lang === "hi"
            ? "कवर किए जाने वाले सदस्यों की संख्या 1 से 8 के बीच होनी चाहिए।"
            : "Members to cover must be between 1 and 8."
        );
        return;
      }
      if (!Number.isFinite(siNum) || siNum <= 0 || siNum > 500) {
        setFormError(
          lang === "hi"
            ? "कृपया लक्ष्य कवर (₹ लाख में, दशमलव जैसे 7.5 भी मान्य) ₹0 से अधिक भरें।"
            : "Please enter a positive Target Cover in ₹ Lakhs (decimals like 7.5 are supported)."
        );
        return;
      }
      if (!Number.isFinite(corpLakhs) || corpLakhs < 0 || !Number.isFinite(indLakhs) || indLakhs < 0) {
        setFormError(
          lang === "hi"
            ? "मौजूदा ऑफ़िस या पर्सनल कवर ऋणात्मक (negative) नहीं हो सकता।"
            : "Existing Office GHI and Personal Cover cannot be negative."
        );
        return;
      }
      payload = {
        ...payload,
        age: Math.round(ageNum),
        family_size: Math.round(famNum),
        covers_seniors_60plus: coversSeniors,
        city_tier: cityTier,
        occupation_risk: occupationRisk,
        target_sum_insured_lakhs: siNum,
        pre_existing_conditions: peds,
        recent_surgeries_2yrs: recentSurgeries,
        has_implants_or_stents: hasImplantsOrStents,
        is_smoker_or_tobacco: smokerTobacco,
        alcohol_use: alcoholUse,
        bmi_category: bmiCategory,
        wants_consumables_cover: wantsConsumables,
        wants_opd_cover: wantsOpd,
        wants_maternity_cover: wantsMaternity,
        wants_zero_copay: wantsZeroCopay,
        existing_corporate_cover_lakhs: corpLakhs,
        existing_individual_cover_lakhs: indLakhs,
      };
    } else if (category === "term_life") {
      const ageNum = Number(age);
      const incNum = Number(annualIncome);
      const depNum = dependents.trim() === "" ? 0 : Number(dependents);
      const loansNum = existingLoans.trim() === "" ? 0 : Number(existingLoans);
      const existingLifeNum = existingLifeCover.trim() === "" ? 0 : Number(existingLifeCover);
      const tillAgeNum = coverTillAge.trim() === "" ? 65 : Number(coverTillAge);

      if (!Number.isFinite(ageNum) || ageNum < 18 || ageNum > 65) {
        setFormError(
          lang === "hi"
            ? "प्योर टर्म के लिए आवेदक की आयु 18 से 65 वर्ष के बीच होनी चाहिए।"
            : "Please enter Applicant Age between 18 and 65 years for pure term insurance."
        );
        return;
      }
      if (!Number.isFinite(incNum) || incNum <= 0) {
        setFormError(
          lang === "hi"
            ? "कृपया ₹0 से अधिक वार्षिक आय भरें।"
            : "Please enter a positive Annual Income (greater than ₹0)."
        );
        return;
      }
      if (depNum < 0 || loansNum < 0 || existingLifeNum < 0) {
        setFormError(
          lang === "hi"
            ? "आश्रित, लोन या मौजूदा जीवन बीमा राशि ऋणात्मक नहीं हो सकती।"
            : "Dependents, existing loans, and existing life cover cannot be negative."
        );
        return;
      }
      if (tillAgeNum <= ageNum || tillAgeNum > 85) {
        setFormError(
          lang === "hi"
            ? "कवर समाप्त होने की आयु आपकी वर्तमान आयु से अधिक (अधिकतम 85) होनी चाहिए।"
            : "Cover Till Age must be higher than your current age (up to 85)."
        );
        return;
      }
      payload = {
        ...payload,
        age: Math.round(ageNum),
        gender,
        annual_income_inr: Math.round(incNum),
        occupation_class: occupationClass,
        education_level: educationLevel,
        dependents_count: Math.round(depNum),
        existing_loans_inr: Math.round(loansNum),
        existing_life_cover_inr: Math.round(existingLifeNum),
        is_smoker: smokerTobacco,
        has_health_history: hasHealthHistory,
        cover_till_age: Math.round(tillAgeNum),
        payout_mode: payoutMode,
        wants_ci_rider: wantsCiRider,
        wants_adb_rider: wantsAdbRider,
        wants_waiver_of_premium: wantsWopRider,
      };
    } else if (category === "motor") {
      const idvNum = Number(idvInr);
      const vAge = vehicleAge.trim() === "" ? 0 : Number(vehicleAge);
      const ncbVal = ncbPct.trim() === "" ? 0 : Number(ncbPct);
      if (!Number.isFinite(idvNum) || idvNum <= 0) {
        setFormError(
          lang === "hi"
            ? "कृपया वाहन का सही मूल्य / IDV (₹0 से अधिक) भरें।"
            : "Please enter a positive Vehicle IDV / Ex-Showroom Value (greater than ₹0)."
        );
        return;
      }
      if (!Number.isFinite(vAge) || vAge < 0 || vAge > 25) {
        setFormError(
          lang === "hi"
            ? "वाहन की आयु 0 से 25 वर्ष के बीच होनी चाहिए।"
            : "Vehicle age must be between 0 and 25 years."
        );
        return;
      }
      if (!Number.isFinite(ncbVal) || ncbVal < 0 || ncbVal > 50) {
        setFormError(
          lang === "hi"
            ? "मौजूदा NCB प्रतिशत 0% से 50% के बीच होना चाहिए।"
            : "Existing No-Claim Bonus (NCB) must be between 0% and 50%."
        );
        return;
      }
      payload = {
        ...payload,
        vehicle_type: vehicleType,
        fuel_type: vehicleType === "ev" ? "ev" : fuelType,
        vehicle_age_years: vAge,
        idv_inr: Math.round(idvNum),
        rto_zone: rtoZone,
        policy_cover_type: policyCoverType,
        ncb_pct: Math.round(ncbVal),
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
      const countNum = travellersCount.trim() === "" ? 1 : Number(travellersCount);
      if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 85) {
        setFormError(
          lang === "hi"
            ? "यात्री की आयु 1 से 85 वर्ष के बीच होनी चाहिए।"
            : "Please enter Eldest Traveller Age between 1 and 85 years."
        );
        return;
      }
      if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 365) {
        setFormError(
          lang === "hi"
            ? "यात्रा की अवधि 1 से 365 दिन के बीच होनी चाहिए।"
            : "Please enter Trip Duration between 1 and 365 days."
        );
        return;
      }
      if (!Number.isFinite(countNum) || countNum < 1 || countNum > 10) {
        setFormError(
          lang === "hi"
            ? "यात्रियों की संख्या 1 से 10 के बीच होनी चाहिए।"
            : "Number of travellers must be between 1 and 10."
        );
        return;
      }
      payload = {
        ...payload,
        destination_region: travelRegion,
        trip_type: tripType,
        trip_days: Math.round(daysNum),
        traveller_age: Math.round(ageNum),
        travellers_count: Math.round(countNum),
        wants_ped_cover: wantsPedTravel,
        wants_adventure_sports: wantsAdventure,
        wants_flight_delay_cover: wantsFlightDelay,
        wants_gadget_baggage_cover: wantsGadgetCover,
      };
    } else if (category === "home") {
      const rebNum = rebuildValue.trim() === "" ? 0 : Number(rebuildValue);
      const contNum = contentsValue.trim() === "" ? 0 : Number(contentsValue);
      const areaNum = carpetArea.trim() === "" ? 1200 : Number(carpetArea);
      if ((rebNum <= 0 && contNum <= 0) || rebNum < 0 || contNum < 0 || areaNum <= 0) {
        setFormError(
          lang === "hi"
            ? "कृपया घर निर्माण मूल्य और/या सामान का मूल्य ₹0 से अधिक भरें (कोई ऋणात्मक संख्या नहीं)।"
            : "Please enter a positive Building Rebuilding Value and/or Contents Value (no negative numbers)."
        );
        return;
      }
      payload = {
        ...payload,
        ownership,
        property_type: propertyType,
        carpet_area_sqft: Math.round(areaNum),
        rebuild_value_inr: Math.round(rebNum > 0 ? rebNum : 500000),
        contents_value_inr: Math.round(contNum > 0 ? contNum : 100000),
        tenure_years: Number(homeTenure || 1),
        flood_or_quake_zone: floodQuake,
        wants_burglary_cover: wantsBurglary,
        wants_alternate_accommodation: wantsAltStay,
      };
    } else if (category === "jewellery") {
      const jVal = Number(jewelleryValue);
      if (!Number.isFinite(jVal) || jVal <= 0) {
        setFormError(
          lang === "hi"
            ? "कृपया आभूषण / कीमती सामान का घोषित मूल्य ₹0 से अधिक भरें।"
            : "Please enter a positive Declared Jewellery / Asset Value (greater than ₹0)."
        );
        return;
      }
      payload = {
        ...payload,
        jewellery_value_inr: Math.round(jVal),
        storage_mode: storageMode,
        has_valuation_certificate: hasValuationCert,
        worn_outside_home: wornOutside,
        international_travel_needed: intlTravelJewel,
      };
    }

    setLoading(true);
    const { data } = await recommendPlansAPI(category, payload, airGappedMode);
    setResult(data);
    setLoading(false);
    pushHistory(
      `${t.nav.compareBuy} · ${category.replace("_", " ")}`,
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
        const hay = `${item.plan_name} ${item.insurer_name} ${item.uin} ${(item.key_pros || []).join(
          " "
        )}`.toLowerCase();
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
      {/* Editorial Header (Zero Internal Engine Jargon) */}
      <div className="border-b border-hairline pb-5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.11em] text-sage">
          <Lock className="security-lock-blink h-3.5 w-3.5" /> {t.compare.eyebrow}
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.compare.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{t.compare.sub}</p>
      </div>

      {/* 6 Insurance Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {catTabs.map((item) => {
          const Icon = item.icon;
          const active = category === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setCategory(item.key);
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
              {item.label}
            </button>
          );
        })}
      </div>

      {/* IRDAI Underwriting Intake Form */}
      <form onSubmit={runMatch} className="paper-grain bento-card rounded-[22px] bg-surface p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <span className="editorial-eyebrow">{t.compare.stepTitle}</span>
            <p className="mt-0.5 text-xs text-muted">{t.compare.stepSub}</p>
          </div>
          <button
            type="button"
            onClick={resetAllFields}
            className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" /> {t.compare.clearForm}
          </button>
        </div>

        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {/* Optional Local-Only Label for PDF Header */}
          <div className="form-field">
            <label className="editorial-eyebrow">
              {lang === "hi" ? "नाम / लेबल (केवल PDF हेतु)" : "Your Name / Label (Local PDF Only)"}
            </label>
            <input
              type="text"
              value={localPdfLabel}
              onChange={(e) => setLocalPdfLabel(e.target.value)}
              placeholder={lang === "hi" ? "वैकल्पिक (ब्राउज़र में ही रहेगा)" : "Optional (never leaves browser)"}
              className="field-input"
            />
          </div>

          {/* Age (Health / Term / Travel) */}
          {(category === "health" || category === "term_life" || category === "travel") && (
            <div className="form-field">
              <label className="editorial-eyebrow">
                {category === "travel"
                  ? lang === "hi"
                    ? "सबसे बड़े यात्री की आयु *"
                    : "Eldest Traveller Age *"
                  : lang === "hi"
                  ? "मुख्य आवेदक की आयु *"
                  : "Primary Applicant Age *"}
              </label>
              <input
                type="number"
                min={1}
                max={85}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 32"
                className="field-input font-mono"
              />
            </div>
          )}

          {/* HEALTH FIELDS — Authentic IRDAI Zones + Decimal Lakhs + Alcohol + BMI */}
          {category === "health" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कुल सदस्य *" : "Members to Cover *"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={familySize}
                  onChange={(e) => setFamilySize(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "IRDAI शहर / अस्पताल ज़ोन" : "IRDAI Hospital Pricing Zone"}
                </label>
                <select
                  value={cityTier}
                  onChange={(e) => setCityTier(e.target.value)}
                  className="field-input"
                >
                  <option value="zone_1">
                    {lang === "hi"
                      ? "ज़ोन 1 — दिल्ली NCR, मुंबई MMR व गुजरात मेट्रो"
                      : "Zone 1 — Delhi NCR, Mumbai MMR & Gujarat Metros"}
                  </option>
                  <option value="zone_2">
                    {lang === "hi"
                      ? "ज़ोन 2 — बेंगलुरु, हैदराबाद, चेन्नई, पुणे व कोलकाता"
                      : "Zone 2 — Bengaluru, Hyderabad, Chennai, Pune & Kolkata"}
                  </option>
                  <option value="zone_3">
                    {lang === "hi"
                      ? "ज़ोन 3 — शेष भारत (टियर-2 / टियर-3 शहर)"
                      : "Zone 3 — Rest of India (Tier-2 / Tier-3 Cities)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पेशा / जोखिम श्रेणी" : "Occupation Risk Class"}
                </label>
                <select
                  value={occupationRisk}
                  onChange={(e) => setOccupationRisk(e.target.value)}
                  className="field-input"
                >
                  <option value="desk_salaried">
                    {lang === "hi" ? "ऑफ़िस / वेतनभोगी / IT" : "Desk / Salaried / IT"}
                  </option>
                  <option value="self_employed">
                    {lang === "hi" ? "स्व-रोज़गार / व्यवसाय" : "Self-Employed / Business"}
                  </option>
                  <option value="field_travel">
                    {lang === "hi" ? "नियमित फ़ील्ड / यात्रा कार्य" : "Frequent Field / Travel"}
                  </option>
                  <option value="hazardous_industrial">
                    {lang === "hi" ? "औद्योगिक / उच्च-जोखिम साइट" : "Industrial / High-Risk Site"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लक्ष्य कवर (₹ लाख — दशमलव मान्य) *" : "Target Cover (₹ Lakhs) *"}
                </label>
                <input
                  type="number"
                  min={0.5}
                  step="any"
                  value={sumInsuredLakhs}
                  onChange={(e) => setSumInsuredLakhs(e.target.value)}
                  placeholder="e.g. 15 or 7.5"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मौजूदा ऑफ़िस GHI (₹ लाख)" : "Existing Office GHI (₹ Lakhs)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={existingCorpLakhs}
                  onChange={(e) => setExistingCorpLakhs(e.target.value)}
                  placeholder="e.g. 5 or 3.5 (0 if none)"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मौजूदा पर्सनल कवर (₹ लाख)" : "Existing Personal Cover (₹ Lakhs)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={existingIndLakhs}
                  onChange={(e) => setExistingIndLakhs(e.target.value)}
                  placeholder="e.g. 0 or 5.5"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अल्कोहल सेवन (IRDAI प्रकटीकरण)" : "Alcohol Use (IRDAI Disclosure)"}
                </label>
                <select
                  value={alcoholUse}
                  onChange={(e) => setAlcoholUse(e.target.value)}
                  className="field-input"
                >
                  <option value="none">{lang === "hi" ? "नहीं" : "None"}</option>
                  <option value="occasional">
                    {lang === "hi" ? "कभी-कभार (सामाजिक)" : "Occasional / Social"}
                  </option>
                  <option value="regular">{lang === "hi" ? "नियमित" : "Regular"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "BMI स्वास्थ्य श्रेणी" : "BMI Category"}
                </label>
                <select
                  value={bmiCategory}
                  onChange={(e) => setBmiCategory(e.target.value)}
                  className="field-input"
                >
                  <option value="normal">{lang === "hi" ? "सामान्य (18.5–24.9)" : "Normal (18.5–24.9)"}</option>
                  <option value="overweight">{lang === "hi" ? "अधिक वजन (25–29.9)" : "Overweight (25–29.9)"}</option>
                  <option value="obese">{lang === "hi" ? "उच्च BMI (30+)" : "High BMI / Obese (30+)"}</option>
                  <option value="underweight">{lang === "hi" ? "कम वजन (< 18.5)" : "Underweight (< 18.5)"}</option>
                </select>
              </div>
            </>
          )}

          {/* TERM LIFE FIELDS */}
          {category === "term_life" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लिंग (मृत्यु दर तालिका)" : "Gender (Mortality Table)"}
                </label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="field-input">
                  <option value="male">{lang === "hi" ? "पुरुष" : "Male"}</option>
                  <option value="female">
                    {lang === "hi" ? "महिला (कम प्रीमियम दर)" : "Female (Lower Rate)"}
                  </option>
                  <option value="other">{lang === "hi" ? "अन्य" : "Other"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वार्षिक आय (₹) *" : "Annual Income (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={annualIncome}
                  onChange={(e) => setAnnualIncome(e.target.value)}
                  placeholder="e.g. 1400000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पेशा श्रेणी" : "Occupation Class"}
                </label>
                <select
                  value={occupationClass}
                  onChange={(e) => setOccupationClass(e.target.value)}
                  className="field-input"
                >
                  <option value="salaried">{lang === "hi" ? "वेतनभोगी" : "Salaried Employee"}</option>
                  <option value="professional">
                    {lang === "hi" ? "डॉक्टर / CA / वकील / आर्किटेक्ट" : "Doctor / CA / Architect / Lawyer"}
                  </option>
                  <option value="self_employed">
                    {lang === "hi" ? "स्व-रोज़गार / व्यवसाय" : "Self-Employed / Business"}
                  </option>
                  <option value="homemaker_or_other">
                    {lang === "hi" ? "गृहिणी / अन्य" : "Homemaker / Other"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "शिक्षा स्तर" : "Education Level"}
                </label>
                <select
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className="field-input"
                >
                  <option value="graduate_plus">
                    {lang === "hi" ? "स्नातक / स्नातकोत्तर" : "Graduate / Post-Graduate"}
                  </option>
                  <option value="diploma_12th">{lang === "hi" ? "12वीं / डिप्लोमा" : "12th / Diploma"}</option>
                  <option value="other">{lang === "hi" ? "12वीं से कम" : "Below 12th"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "आर्थिक आश्रित" : "Financial Dependents"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={dependents}
                  onChange={(e) => setDependents(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मौजूदा लोन (₹)" : "Existing Loans (₹)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={existingLoans}
                  onChange={(e) => setExistingLoans(e.target.value)}
                  placeholder="e.g. 3500000 (0 if none)"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मौजूदा जीवन कवर (₹)" : "Existing Life Cover (₹)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={existingLifeCover}
                  onChange={(e) => setExistingLifeCover(e.target.value)}
                  placeholder="e.g. 0"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "किस आयु तक कवर" : "Cover Till Age"}
                </label>
                <input
                  type="number"
                  min={25}
                  max={85}
                  value={coverTillAge}
                  onChange={(e) => setCoverTillAge(e.target.value)}
                  placeholder="e.g. 65"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "नॉमिनी भुगतान तरीका" : "Nominee Payout Mode"}
                </label>
                <select
                  value={payoutMode}
                  onChange={(e) => setPayoutMode(e.target.value)}
                  className="field-input"
                >
                  <option value="lump_sum">{lang === "hi" ? "100% एकमुश्त" : "100% Lump Sum"}</option>
                  <option value="monthly_income">
                    {lang === "hi" ? "मासिक आय रूप में" : "Monthly Income Stream"}
                  </option>
                  <option value="combo">
                    {lang === "hi" ? "एकमुश्त + मासिक आय" : "Lump Sum + Monthly Income"}
                  </option>
                </select>
              </div>
            </>
          )}

          {/* MOTOR & EV FIELDS */}
          {category === "motor" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वाहन श्रेणी" : "Vehicle Class"}
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="field-input"
                >
                  <option value="car">{lang === "hi" ? "निजी कार" : "Private Car"}</option>
                  <option value="ev">{lang === "hi" ? "इलेक्ट्रिक वाहन (EV)" : "Electric Vehicle (EV)"}</option>
                  <option value="two_wheeler">
                    {lang === "hi" ? "टू-व्हीलर / स्कूटर" : "Two-Wheeler / Scooter"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "ईंधन प्रकार" : "Fuel Type"}
                </label>
                <select
                  value={vehicleType === "ev" ? "ev" : fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="field-input"
                >
                  <option value="petrol">{lang === "hi" ? "पेट्रोल" : "Petrol"}</option>
                  <option value="diesel">{lang === "hi" ? "डीज़ल" : "Diesel"}</option>
                  <option value="cng">CNG / Hybrid</option>
                  <option value="ev">{lang === "hi" ? "इलेक्ट्रिक (EV)" : "Electric (EV)"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वाहन IDV / मूल्य (₹) *" : "Vehicle IDV / Value (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={idvInr}
                  onChange={(e) => setIdvInr(e.target.value)}
                  placeholder="e.g. 850000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वाहन की आयु (वर्ष)" : "Vehicle Age (Years)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step="any"
                  value={vehicleAge}
                  onChange={(e) => setVehicleAge(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "RTO पंजीकरण ज़ोन" : "RTO Registration Zone"}
                </label>
                <select
                  value={rtoZone}
                  onChange={(e) => setRtoZone(e.target.value)}
                  className="field-input"
                >
                  <option value="zone_a_metro">
                    {lang === "hi" ? "ज़ोन A (शीर्ष 8 मेट्रो)" : "Zone A (Top 8 Metros)"}
                  </option>
                  <option value="zone_b_rest">
                    {lang === "hi" ? "ज़ोन B (शेष भारत)" : "Zone B (Rest of India)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कवर प्रकार" : "Cover Type"}
                </label>
                <select
                  value={policyCoverType}
                  onChange={(e) => setPolicyCoverType(e.target.value)}
                  className="field-input"
                >
                  <option value="comprehensive">Comprehensive (OD + TP)</option>
                  <option value="own_damage_only">Standalone Own Damage (OD)</option>
                  <option value="third_party_only">Third-Party Only (Statutory)</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मौजूदा NCB % (0–50)" : "Existing NCB % (0–50)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={ncbPct}
                  onChange={(e) => setNcbPct(e.target.value)}
                  placeholder="e.g. 20"
                  className="field-input font-mono"
                />
              </div>
            </>
          )}

          {/* TRAVEL FIELDS */}
          {category === "travel" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रा गंतव्य क्षेत्र" : "Destination Region"}
                </label>
                <select
                  value={travelRegion}
                  onChange={(e) => setTravelRegion(e.target.value)}
                  className="field-input"
                >
                  <option value="schengen_europe">Schengen / Europe (€30k Mandate)</option>
                  <option value="us_canada">USA &amp; Canada (High Medical Cost)</option>
                  <option value="asia_middle_east">Asia &amp; Middle East</option>
                  <option value="worldwide">Worldwide</option>
                  <option value="domestic">Domestic India</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रा प्रकार" : "Trip Type"}
                </label>
                <select
                  value={tripType}
                  onChange={(e) => setTripType(e.target.value)}
                  className="field-input"
                >
                  <option value="single_leisure">Single Leisure Trip</option>
                  <option value="business_multi_trip">Annual Multi-Trip Business</option>
                  <option value="student_abroad">Student Studying Abroad</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रा अवधि (दिन) *" : "Trip Duration (Days) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={tripDays}
                  onChange={(e) => setTripDays(e.target.value)}
                  placeholder="e.g. 12"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रियों की संख्या" : "Number of Travellers"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={travellersCount}
                  onChange={(e) => setTravellersCount(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input font-mono"
                />
              </div>
            </>
          )}

          {/* HOME (BGR) FIELDS */}
          {category === "home" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "निवास प्रकार" : "Occupancy"}
                </label>
                <select
                  value={ownership}
                  onChange={(e) => setOwnership(e.target.value)}
                  className="field-input"
                >
                  <option value="owner">
                    {lang === "hi" ? "मकान मालिक (ढांचा + सामान)" : "Homeowner (Structure + Contents)"}
                  </option>
                  <option value="renter">
                    {lang === "hi" ? "किरायेदार (केवल सामान)" : "Tenant (Contents Only)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "संपत्ति प्रकार" : "Property Type"}
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="field-input"
                >
                  <option value="apartment">{lang === "hi" ? "फ़्लैट / अपार्टमेंट" : "Apartment / Flat"}</option>
                  <option value="independent_house">
                    {lang === "hi" ? "स्वतंत्र मकान" : "Independent House"}
                  </option>
                  <option value="villa">{lang === "hi" ? "विला / रो-हाउस" : "Villa / Row House"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कार्पेट क्षेत्र (वर्ग फुट)" : "Carpet Area (sq.ft.)"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={carpetArea}
                  onChange={(e) => setCarpetArea(e.target.value)}
                  placeholder="e.g. 1350"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पुनर्निर्माण मूल्य (₹) *" : "Rebuilding Value (₹) *"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={rebuildValue}
                  onChange={(e) => setRebuildValue(e.target.value)}
                  placeholder="e.g. 4500000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "घरेलू सामान मूल्य (₹)" : "Contents Value (₹)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={contentsValue}
                  onChange={(e) => setContentsValue(e.target.value)}
                  placeholder="e.g. 1000000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अवधि (वर्ष)" : "BGR Tenure (Years)"}
                </label>
                <select
                  value={homeTenure}
                  onChange={(e) => setHomeTenure(e.target.value)}
                  className="field-input"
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
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "घोषित कुल मूल्य (₹) *" : "Total Declared Value (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 750000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपयोग व भंडारण तरीका" : "Primary Storage Pattern"}
                </label>
                <select
                  value={storageMode}
                  onChange={(e) => setStorageMode(e.target.value)}
                  className="field-input"
                >
                  <option value="frequent_wear">
                    {lang === "hi" ? "नियमित उपयोग / विवाह" : "Worn Regularly / Weddings"}
                  </option>
                  <option value="home_safe">
                    {lang === "hi" ? "अधिकतर घर की तिजोरी में" : "Home Safe Mostly"}
                  </option>
                  <option value="bank_locker">
                    {lang === "hi" ? "अधिकतर बैंक लॉकर में" : "Bank Locker Mostly"}
                  </option>
                </select>
              </div>
            </>
          )}

          {/* UNRESTRICTED POSITIVE BUDGET RANGE (> ₹0, No Spinners, No Narrow Cap) */}
          <div className="form-field">
            <label className="editorial-eyebrow">
              {lang === "hi" ? "न्यूनतम वार्षिक बजट (₹)" : "Min Annual Budget (₹)"}
            </label>
            <input
              type="number"
              min={1}
              step="any"
              value={budgetMin}
              onChange={(e) => setBudgetMin(e.target.value)}
              placeholder={lang === "hi" ? "वैकल्पिक (जैसे 8000)" : "Optional (e.g. 8000)"}
              className="field-input font-mono"
            />
          </div>
          <div className="form-field">
            <label className="editorial-eyebrow">
              {lang === "hi" ? "अधिकतम वार्षिक बजट (₹) *" : "Max Annual Budget (₹) *"}
            </label>
            <input
              type="number"
              min={1}
              step="any"
              value={budgetMax}
              onChange={(e) => setBudgetMax(e.target.value)}
              placeholder={lang === "hi" ? "कोई भी सकारात्मक राशि (जैसे 25000)" : "Any amount > ₹0 (e.g. 25000)"}
              className="field-input font-mono"
            />
          </div>

          {/* USER CHOOSES HOW MANY OPTIONS TO COMPARE */}
          <div className="form-field">
            <label className="editorial-eyebrow">{t.compare.showOptionsLabel}</label>
            <select
              value={resultsLimit}
              onChange={(e) => setResultsLimit(Number(e.target.value))}
              className="field-input"
            >
              <option value={5}>{lang === "hi" ? "शीर्ष 5 विकल्प" : "Top 5 Options"}</option>
              <option value={10}>{lang === "hi" ? "शीर्ष 10 विकल्प" : "Top 10 Options"}</option>
              <option value={20}>{lang === "hi" ? "सभी उपलब्ध विकल्प" : "All Available Options"}</option>
            </select>
          </div>
        </div>

        {/* Category-Specific Risk & Rider Toggles */}
        <div className="mt-5 space-y-3 border-t border-hairline pt-4">
          {category === "health" && (
            <>
              <div>
                <span className="editorial-eyebrow">
                  {lang === "hi"
                    ? "पुरानी स्वास्थ्य समस्याएँ (IRDAI PED प्रकटीकरण)"
                    : "Pre-Existing Health Risks (IRDAI PED Disclosure)"}
                </span>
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
                        {lang === "hi" ? p.labelHi : p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={coversSeniors}
                    onChange={(e) => setCoversSeniors(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "60+ वरिष्ठ माता-पिता शामिल" : "Covers 60+ Senior Parents"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={recentSurgeries}
                    onChange={(e) => setRecentSurgeries(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi"
                    ? "पिछले 2 वर्षों में ऑपरेशन / भर्ती"
                    : "Recent Operation / Hospitalization (Last 2 yrs)"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hasImplantsOrStents}
                    onChange={(e) => setHasImplantsOrStents(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi"
                    ? "शरीर में इम्प्लांट / स्टेंट / प्लेट / कृत्रिम अंग"
                    : "Medical Implants, Stents, Plates or Prosthetics"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={smokerTobacco}
                    onChange={(e) => setSmokerTobacco(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "धूम्रपान / तंबाकू उपयोग" : "Smoking / Tobacco Use"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={wantsConsumables}
                    onChange={(e) => setWantsConsumables(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "100% कंज्यूमेबल्स कवर" : "100% Consumables Cover"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={wantsZeroCopay}
                    onChange={(e) => setWantsZeroCopay(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "शून्य को-पे (Zero Co-Pay)" : "Zero Co-Pay Required"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={wantsOpd}
                    onChange={(e) => setWantsOpd(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "OPD कवर शामिल करें" : "Include OPD Cover"}
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={wantsMaternity}
                    onChange={(e) => setWantsMaternity(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "मातृत्व (Maternity) कवर" : "Include Maternity Cover"}
                </label>
              </div>
            </>
          )}

          {category === "term_life" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={smokerTobacco}
                  onChange={(e) => setSmokerTobacco(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "धूम्रपान / तंबाकू उपयोग" : "Smoker / Tobacco User"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasHealthHistory}
                  onChange={(e) => setHasHealthHistory(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "पुरानी बीमारी / मेडिकल इतिहास" : "Medical History / Chronic Illness"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsCiRider}
                  onChange={(e) => setWantsCiRider(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "गंभीर बीमारी (CI) राइडर" : "Critical Illness Rider"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsAdbRider}
                  onChange={(e) => setWantsAdbRider(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "दुर्घटना मृत्यु लाभ राइडर" : "Accidental Death Benefit"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsWopRider}
                  onChange={(e) => setWantsWopRider(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "प्रीमियम माफ़ी (WOP) राइडर" : "Waiver of Premium Rider"}
              </label>
            </div>
          )}

          {category === "motor" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={claimLastYear}
                  onChange={(e) => setClaimLastYear(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "पिछले वर्ष क्लेम लिया (NCB शून्य)" : "Claim Made Last Year (Resets NCB)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={floodProne}
                  onChange={(e) => setFloodProne(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "जलभराव / मानसून बाढ़ क्षेत्र" : "Flood / Waterlogging Prone City"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsZeroDep}
                  onChange={(e) => setWantsZeroDep(e.target.checked)}
                  className="accent-sage"
                />
                Zero Depreciation
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsEngineProtect}
                  onChange={(e) => setWantsEngineProtect(e.target.checked)}
                  className="accent-sage"
                />
                Engine / Hydrostatic Lock Protect
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsEvBattery}
                  onChange={(e) => setWantsEvBattery(e.target.checked)}
                  className="accent-sage"
                />
                EV Battery &amp; Charger Protect
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsRti}
                  onChange={(e) => setWantsRti(e.target.checked)}
                  className="accent-sage"
                />
                Return-to-Invoice (RTI)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsRsa}
                  onChange={(e) => setWantsRsa(e.target.checked)}
                  className="accent-sage"
                />
                24×7 Roadside Assistance
              </label>
            </div>
          )}

          {category === "travel" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPedTravel}
                  onChange={(e) => setWantsPedTravel(e.target.checked)}
                  className="accent-sage"
                />
                Pre-Existing Medical Emergency Cover
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsAdventure}
                  onChange={(e) => setWantsAdventure(e.target.checked)}
                  className="accent-sage"
                />
                Adventure Sports Cover
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsFlightDelay}
                  onChange={(e) => setWantsFlightDelay(e.target.checked)}
                  className="accent-sage"
                />
                Flight Delay &amp; Missed Connection
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsGadgetCover}
                  onChange={(e) => setWantsGadgetCover(e.target.checked)}
                  className="accent-sage"
                />
                Laptop / Gadget &amp; Baggage Protect
              </label>
            </div>
          )}

          {category === "home" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={floodQuake}
                  onChange={(e) => setFloodQuake(e.target.checked)}
                  className="accent-sage"
                />
                Flood / Earthquake Risk Zone
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsBurglary}
                  onChange={(e) => setWantsBurglary(e.target.checked)}
                  className="accent-sage"
                />
                Burglary &amp; Theft Add-On
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsAltStay}
                  onChange={(e) => setWantsAltStay(e.target.checked)}
                  className="accent-sage"
                />
                Alternate Accommodation Rent
              </label>
            </div>
          )}

          {category === "jewellery" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wornOutside}
                  onChange={(e) => setWornOutside(e.target.checked)}
                  className="accent-sage"
                />
                Worn Outside Home (All-Risk Needed)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasValuationCert}
                  onChange={(e) => setHasValuationCert(e.target.checked)}
                  className="accent-sage"
                />
                Have Govt-Approved Valuation Certificate
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={intlTravelJewel}
                  onChange={(e) => setIntlTravelJewel(e.target.checked)}
                  className="accent-sage"
                />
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
          <p className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Info className="h-3.5 w-3.5 shrink-0 text-sage" />
            {t.compare.disclaimerNote}
          </p>
          <span className="wip-cta-ring">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-xs font-semibold text-canvas transition hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-copper" />
              {loading ? t.compare.matchingButton : t.compare.matchButton}
            </button>
          </span>
        </div>
      </form>

      {/* Empty Initial Prompt */}
      {!result && !loading && (
        <div className="rounded-[20px] border border-dashed border-hairline bg-surface/60 px-6 py-12 text-center">
          <SlidersHorizontal className="mx-auto h-6 w-6 text-sage" />
          <h2 className="mt-2 font-serif text-2xl font-medium text-ink">{t.compare.emptyTitle}</h2>
          <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-muted">
            {t.compare.emptyBody}
          </p>
        </div>
      )}

      {/* Results: Sticky Left Filter Rail + Unified Editorial Feed */}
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
                    {lang === "hi" ? "मार्गदर्शन · " : "Planning Guidance · "}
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
                    {lang === "hi" ? "IRDAI अंडरराइटिंग नोट · " : "IRDAI Underwriting Note · "}
                  </span>
                  {f}
                </div>
              ))}
            </div>
          )}

          {/* Split Layout */}
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            {/* Sticky Left Filter Rail (Collapsible on Mobile < lg so #1 Plan shows immediately!) */}
            <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="flex w-full items-center justify-between rounded-2xl border border-hairline bg-surface px-4 py-3 text-xs font-semibold text-ink lg:hidden"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-sage" />
                  {t.compare.refineTitle}
                </span>
                <span className="font-mono text-[11px] text-sage">
                  {mobileFiltersOpen
                    ? lang === "hi"
                      ? "छिपाएं ▲"
                      : "Hide ▲"
                    : lang === "hi"
                    ? "खोलें ▼"
                    : "Filter / Sort ▼"}
                </span>
              </button>

              <div
                className={`${
                  mobileFiltersOpen ? "block" : "hidden"
                } space-y-4 rounded-[18px] border border-hairline bg-surface p-4 lg:block`}
              >
                <div className="editorial-eyebrow">{t.compare.refineTitle}</div>

                <div className="form-field">
                  <label className="editorial-eyebrow">
                    {lang === "hi" ? "कंपनी या शर्त खोजें" : "Filter by Insurer or Clause"}
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
                    <input
                      value={feedSearch}
                      onChange={(e) => setFeedSearch(e.target.value)}
                      placeholder={t.compare.filterPlaceholder}
                      className="field-input search-input text-xs"
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="editorial-eyebrow">{t.compare.sortLabel}</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="field-input text-xs"
                  >
                    <option value="match">
                      {lang === "hi" ? "सर्वश्रेष्ठ समग्र मिलान" : "Best Overall Match"}
                    </option>
                    <option value="lowest_premium">
                      {lang === "hi" ? "सबसे कम अनुमानित प्रीमियम" : "Lowest Indicative Premium"}
                    </option>
                    <option value="highest_asr">
                      {lang === "hi" ? "उच्चतम अमाउंट पेमेंट %" : "Highest Amount Paid %"}
                    </option>
                  </select>
                </div>

                <div className="space-y-2 border-t border-hairline pt-3 text-xs">
                  <div className="editorial-eyebrow">
                    {lang === "hi" ? "गुणवत्ता फ़िल्टर" : "Quality Filters"}
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-muted hover:text-ink">
                    <input
                      type="checkbox"
                      checked={onlyWithinBudget}
                      onChange={(e) => setOnlyWithinBudget(e.target.checked)}
                      className="accent-sage"
                    />
                    {t.compare.withinBudget}
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-muted hover:text-ink">
                    <input
                      type="checkbox"
                      checked={onlyHighAsr}
                      onChange={(e) => setOnlyHighAsr(e.target.checked)}
                      className="accent-sage"
                    />
                    {t.compare.highAmountCsr}
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-muted hover:text-ink">
                    <input
                      type="checkbox"
                      checked={onlyLowComplaints}
                      onChange={(e) => setOnlyLowComplaints(e.target.checked)}
                      className="accent-sage"
                    />
                    {t.compare.lowComplaints}
                  </label>
                </div>

                {result.budget_range_evaluated_inr && (
                  <div className="rounded-xl border border-hairline bg-elevated px-3 py-2 text-[11px] text-muted">
                    {lang === "hi" ? "मूल्यांकित बजट सीमा:" : "Budget range evaluated:"}{" "}
                    <span className="font-mono font-semibold text-ink">
                      {formatINR(result.budget_range_evaluated_inr.min)} –{" "}
                      {formatINR(result.budget_range_evaluated_inr.max)}
                    </span>
                  </div>
                )}
              </div>
            </aside>

            {/* Right: Unified Editorial Feed */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="font-mono text-xs text-muted">
                  <strong className="tabular-nums text-ink">{filteredRecommendations.length}</strong>{" "}
                  {t.compare.resultsCountLabel}
                </div>
                {shortlist.length > 0 && (
                  <span className="rounded-full border border-sage/35 bg-sage/10 px-3 py-1 font-mono text-[11px] font-semibold text-sage">
                    {shortlist.length}/3 {lang === "hi" ? "Decision PDF में जुड़े" : "added to Decision PDF"}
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
                              {lang === "hi" ? "मिलान" : "Match"}{" "}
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
                              {t.compare.inspectTrackRecord}
                            </button>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-lg font-semibold tabular-nums text-ink">
                            {formatINR(prem.low)} – {formatINR(prem.high)}
                            <span className="text-xs font-normal text-muted">
                              /{lang === "hi" ? "वर्ष" : "yr"}
                            </span>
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
                          {inShortlist ? t.compare.inPdf : t.compare.addToPdf}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmPlan(item.plan_id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-canvas transition hover:opacity-90"
                        >
                          {t.compare.confirmCta}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
                {filteredRecommendations.length === 0 && (
                  <div className="p-8 text-center text-sm text-muted">
                    {lang === "hi"
                      ? "वर्तमान फ़िल्टर से कोई प्लान मेल नहीं खाया। सभी विकल्प देखने के लिए फ़िल्टर हटाएं।"
                      : "No plans matched your current left-rail filters. Clear a filter to view all matched options."}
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
