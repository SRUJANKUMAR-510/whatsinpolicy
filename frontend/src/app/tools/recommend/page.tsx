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
  Palette,
  Laptop,
  ShieldAlert,
  PawPrint,
  Bike,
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
import { InfoTip } from "@/components/ui/InfoTip";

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

type MiscAssetSubtype =
  | "jewellery_watches"
  | "art_antiques"
  | "gadgets_electronics"
  | "personal_cyber"
  | "pet"
  | "bicycle_hobby";

const MISC_ASSET_SUBTYPES: Array<{
  key: MiscAssetSubtype;
  label: string;
  labelHi: string;
  basis: string;
  basisHi: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "jewellery_watches",
    label: "Jewellery, Silverware & Luxury Watches",
    labelHi: "आभूषण, चांदी व लक्ज़री घड़ियाँ",
    basis: "All-Risk Valuables · Agreed Value",
    basisHi: "ऑल-रिस्क कीमती सामान · स्वीकृत मूल्य",
    icon: Gem,
  },
  {
    key: "art_antiques",
    label: "Fine Art, Paintings, Antiques & Collectibles",
    labelHi: "फ़ाइन आर्ट, पेंटिंग्स, एंटीक व संग्रह",
    basis: "BGR Valuable Contents · Appraisal",
    basisHi: "BGR कीमती सामग्री · मूल्यांकन आवश्यक",
    icon: Palette,
  },
  {
    key: "gadgets_electronics",
    label: "Portable Electronics & Gadgets",
    labelHi: "पोर्टेबल इलेक्ट्रॉनिक्स व गैजेट्स",
    basis: "Indemnity · GST Invoice & IMEI",
    basisHi: "मूल्यह्रास · GST बिल व IMEI",
    icon: Laptop,
  },
  {
    key: "personal_cyber",
    label: "Personal Cyber & Digital Fraud",
    labelHi: "पर्सनल साइबर व डिजिटल फ़्रॉड",
    basis: "IRDAI Retail Individual Cyber",
    basisHi: "IRDAI व्यक्तिगत साइबर मॉडल",
    icon: ShieldAlert,
  },
  {
    key: "pet",
    label: "Household Pets (Dogs & Cats)",
    labelHi: "घरेलू पालतू पशु (कुत्ते व बिल्लियाँ)",
    basis: "Vet Care + Third-Party Liability",
    basisHi: "पशु चिकित्सा + थर्ड-पार्टी कवर",
    icon: PawPrint,
  },
  {
    key: "bicycle_hobby",
    label: "High-Value Bicycles, E-Bikes, Musical & Sports Gear",
    labelHi: "प्रीमियम साइकिल, ई-बाइक, वाद्य व खेल उपकरण",
    basis: "Pedal Cycle / Hobby All-Risk",
    basisHi: "साइकिल / हॉबी ऑल-रिस्क",
    icon: Bike,
  },
];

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

  // Health IRDAI Underwriting Intake (True IRDAI Zones 1/2/3 + Decimal Lakhs + Alcohol + Implants + BMI + Buyer Profile)
  const [buyerProfile, setBuyerProfile] = useState("self_individual");
  const [roomPreference, setRoomPreference] = useState("single_private");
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
  const [householdIncome, setHouseholdIncome] = useState("");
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
  const [isNewVehicle, setIsNewVehicle] = useState(false);
  const [parkingType, setParkingType] = useState("covered");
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
  const [travellerProfile, setTravellerProfile] = useState("individual");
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

  // Valuables, Gadgets & Misc Intake (6 IRDAI Sub-Assets)
  const [assetSubtype, setAssetSubtype] = useState<MiscAssetSubtype>("jewellery_watches");
  const [jewelleryValue, setJewelleryValue] = useState("");
  const [jewelleryComposition, setJewelleryComposition] = useState("gold_diamond");
  const [singleHighestItemInr, setSingleHighestItemInr] = useState("");
  const [storageMode, setStorageMode] = useState("frequent_wear");
  const [hasValuationCert, setHasValuationCert] = useState(false);
  const [wornOutside, setWornOutside] = useState(true);
  const [intlTravelJewel, setIntlTravelJewel] = useState(false);
  // Art & Antiques
  const [artType, setArtType] = useState("paintings");
  const [itemizedPiecesCount, setItemizedPiecesCount] = useState("");
  const [premisesOccupancy, setPremisesOccupancy] = useState("primary_occupied");
  const [securityLevel, setSecurityLevel] = useState("cctv_alarm");
  const [wantsTransitExhibition, setWantsTransitExhibition] = useState(false);
  const [wantsBurglaryAccidental, setWantsBurglaryAccidental] = useState(true);
  // Gadgets & Electronics
  const [deviceType, setDeviceType] = useState("laptop");
  const [deviceAgeMonths, setDeviceAgeMonths] = useState("0_6");
  const [gadgetUsageMode, setGadgetUsageMode] = useState("personal_only");
  const [hasGstInvoice, setHasGstInvoice] = useState(true);
  const [wantsLiquidAccidental, setWantsLiquidAccidental] = useState(true);
  const [wantsTheftOutside, setWantsTheftOutside] = useState(true);
  const [wantsPostWarrantyBreakdown, setWantsPostWarrantyBreakdown] = useState(false);
  // Personal Cyber
  const [cyberScope, setCyberScope] = useState("individual");
  const [cyberRiskFocus, setCyberRiskFocus] = useState("all_in_one");
  const [linkedAccountsBand, setLinkedAccountsBand] = useState("1_3");
  const [wantsUpiPhishing, setWantsUpiPhishing] = useState(true);
  const [wantsIdentityLegal, setWantsIdentityLegal] = useState(true);
  const [wantsSocialExtortion, setWantsSocialExtortion] = useState(false);
  const [wantsMalwareBricking, setWantsMalwareBricking] = useState(false);
  const [wantsCyberBullying, setWantsCyberBullying] = useState(false);
  const [wantsEcommerceFraud, setWantsEcommerceFraud] = useState(false);
  // Pet (Dog / Cat)
  const [petSpecies, setPetSpecies] = useState("dog");
  const [petAgeYears, setPetAgeYears] = useState("");
  const [petBreedSize, setPetBreedSize] = useState("medium");
  const [petMedicalHistory, setPetMedicalHistory] = useState("healthy_none");
  const [petOwnershipUse, setPetOwnershipUse] = useState("domestic_pet");
  const [petVaccinated, setPetVaccinated] = useState(true);
  const [petMicrochipped, setPetMicrochipped] = useState(false);
  const [wantsPetOpd, setWantsPetOpd] = useState(false);
  const [wantsPetLiability, setWantsPetLiability] = useState(true);
  const [wantsPetMortality, setWantsPetMortality] = useState(true);
  // Bicycles, Musical & Sports Gear
  const [hobbyType, setHobbyType] = useState("bicycle");
  const [assetAgeBand, setAssetAgeBand] = useState("under_1y");
  const [hobbyUsageMode, setHobbyUsageMode] = useState("personal_amateur");
  const [hobbyStorageSecurity, setHobbyStorageSecurity] = useState("locked_indoors");
  const [wantsRiderLiability, setWantsRiderLiability] = useState(true);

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
    setBuyerProfile("self_individual");
    setRoomPreference("single_private");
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
    setHouseholdIncome("");
    setDependents("");
    setExistingLoans("");
    setExistingLifeCover("");
    setCoverTillAge("");
    setIsNewVehicle(false);
    setParkingType("covered");
    setVehicleAge("");
    setIdvInr("");
    setNcbPct("");
    setTravellerProfile("individual");
    setTripDays("");
    setTravellersCount("");
    setCarpetArea("");
    setRebuildValue("");
    setContentsValue("");
    setJewelleryValue("");
    setSingleHighestItemInr("");
    setItemizedPiecesCount("");
    setPetAgeYears("");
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
      top_n: 35,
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
        buyer_profile: buyerProfile,
        room_preference: roomPreference,
        age: Math.round(ageNum),
        family_size: Math.round(famNum),
        covers_seniors_60plus:
          coversSeniors || buyerProfile === "single_parent" || buyerProfile === "both_parents",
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
      const isNonEarningProfile =
        occupationClass === "homemaker_or_other" || occupationClass === "retired_parent";
      const incNum = annualIncome.trim() === "" && isNonEarningProfile ? 0 : Number(annualIncome);
      const hhIncNum = householdIncome.trim() === "" ? 0 : Number(householdIncome);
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
      if (!Number.isFinite(incNum) || incNum < 0 || (!isNonEarningProfile && incNum <= 0)) {
        setFormError(
          lang === "hi"
            ? "कृपया सही वार्षिक आय भरें (गृहिणी / सेवानिवृत्त अभिभावक ₹0 भर सकते हैं)।"
            : "Please enter a valid Annual Income (Homemakers / Retired Parents may enter ₹0 and optionally add Household Income)."
        );
        return;
      }
      if (!Number.isFinite(hhIncNum) || hhIncNum < 0) {
        setFormError(
          lang === "hi"
            ? "पारिवारिक आय ऋणात्मक नहीं हो सकती।"
            : "Household income cannot be negative."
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
        household_income_inr: Math.round(hhIncNum),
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
      const vAge = isNewVehicle ? 0 : vehicleAge.trim() === "" ? 0 : Number(vehicleAge);
      const ncbVal = isNewVehicle ? 0 : ncbPct.trim() === "" ? 0 : Number(ncbPct);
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
        is_new_vehicle: isNewVehicle,
        parking_type: parkingType,
        vehicle_age_years: vAge,
        idv_inr: Math.round(idvNum),
        rto_zone: rtoZone,
        policy_cover_type: policyCoverType,
        ncb_pct: Math.round(ncbVal),
        claim_made_last_year: isNewVehicle ? false : claimLastYear,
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
        traveller_profile: travellerProfile,
        trip_days: Math.round(daysNum),
        traveller_age: Math.round(ageNum),
        travellers_count: Math.round(countNum),
        wants_ped_cover: wantsPedTravel || travellerProfile === "senior_parent",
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
        const errLabels: Record<MiscAssetSubtype, { en: string; hi: string }> = {
          jewellery_watches: {
            en: "Please enter a positive Declared Jewellery / Watch Value (greater than ₹0).",
            hi: "कृपया आभूषण / घड़ी का घोषित मूल्य ₹0 से अधिक भरें।",
          },
          art_antiques: {
            en: "Please enter a positive Declared Art / Antique Appraisal Value (greater than ₹0).",
            hi: "कृपया कलाकृति / एंटीक का घोषित मूल्य ₹0 से अधिक भरें।",
          },
          gadgets_electronics: {
            en: "Please enter a positive Original GST Invoice Value (greater than ₹0).",
            hi: "कृपया उपकरण का मूल GST बिल मूल्य ₹0 से अधिक भरें।",
          },
          personal_cyber: {
            en: "Please enter a positive Target Cyber Sum Insured (greater than ₹0, e.g. 500000).",
            hi: "कृपया लक्ष्य साइबर कवर राशि ₹0 से अधिक भरें (जैसे 500000)।",
          },
          pet: {
            en: "Please enter a positive Target Annual Vet Cover (greater than ₹0, e.g. 100000).",
            hi: "कृपया वार्षिक पशु चिकित्सा कवर राशि ₹0 से अधिक भरें (जैसे 100000)।",
          },
          bicycle_hobby: {
            en: "Please enter a positive Asset Purchase / Declared Value (greater than ₹0).",
            hi: "कृपया साइकिल / उपकरण का खरीद मूल्य ₹0 से अधिक भरें।",
          },
        };
        setFormError(lang === "hi" ? errLabels[assetSubtype].hi : errLabels[assetSubtype].en);
        return;
      }
      let parsedSingleMax: number | undefined;
      if (assetSubtype === "jewellery_watches" && singleHighestItemInr.trim()) {
        parsedSingleMax = Number(singleHighestItemInr);
        if (!Number.isFinite(parsedSingleMax) || parsedSingleMax <= 0) {
          setFormError(
            lang === "hi"
              ? "सबसे महँगी एकल वस्तु का मूल्य ₹0 से अधिक होना चाहिए।"
              : "Single highest-value item must be greater than ₹0."
          );
          return;
        }
        if (parsedSingleMax > jVal) {
          setFormError(
            lang === "hi"
              ? "एकल वस्तु का मूल्य कुल घोषित मूल्य से अधिक नहीं हो सकता।"
              : "Single highest-value item cannot exceed Total Declared Value."
          );
          return;
        }
      }
      let parsedPieces = 1;
      if (assetSubtype === "art_antiques" && itemizedPiecesCount.trim()) {
        parsedPieces = Number(itemizedPiecesCount);
        if (!Number.isInteger(parsedPieces) || parsedPieces < 1 || parsedPieces > 500) {
          setFormError(
            lang === "hi"
              ? "सूचीबद्ध कलाकृतियों की संख्या 1 से 500 के बीच पूर्ण संख्या होनी चाहिए।"
              : "Number of itemized pieces must be a whole number between 1 and 500."
          );
          return;
        }
      }
      let parsedPetAge = 2.0;
      if (assetSubtype === "pet") {
        parsedPetAge = Number(petAgeYears);
        if (!Number.isFinite(parsedPetAge) || parsedPetAge < 0.2 || parsedPetAge > 15) {
          setFormError(
            lang === "hi"
              ? "कृपया पालतू पशु की उम्र 0.2 से 15 वर्ष के बीच भरें (जैसे 6 माह के लिए 0.5)।"
              : "Please enter Pet Age between 0.2 and 15 years (e.g. 0.5 for 6 months)."
          );
          return;
        }
      }
      payload = {
        ...payload,
        asset_subtype: assetSubtype,
        jewellery_value_inr: Math.round(jVal),
        jewellery_composition: jewelleryComposition,
        ...(parsedSingleMax ? { single_highest_item_inr: Math.round(parsedSingleMax) } : {}),
        storage_mode: storageMode,
        has_valuation_certificate: hasValuationCert,
        worn_outside_home: wornOutside,
        international_travel_needed: intlTravelJewel,
        art_type: artType,
        itemized_pieces_count: parsedPieces,
        premises_occupancy: premisesOccupancy,
        security_level: securityLevel,
        wants_transit_exhibition: wantsTransitExhibition,
        wants_burglary_accidental: wantsBurglaryAccidental,
        device_type: deviceType,
        device_age_months: deviceAgeMonths,
        gadget_usage_mode: gadgetUsageMode,
        has_gst_invoice: hasGstInvoice,
        wants_liquid_accidental: wantsLiquidAccidental,
        wants_theft_outside: wantsTheftOutside,
        wants_post_warranty_breakdown: wantsPostWarrantyBreakdown,
        cyber_scope: cyberScope,
        cyber_risk_focus: cyberRiskFocus,
        linked_accounts_band: linkedAccountsBand,
        wants_upi_phishing: wantsUpiPhishing,
        wants_identity_legal: wantsIdentityLegal,
        wants_social_extortion: wantsSocialExtortion,
        wants_malware_bricking: wantsMalwareBricking,
        wants_cyber_bullying_counseling: wantsCyberBullying,
        wants_ecommerce_fraud: wantsEcommerceFraud,
        pet_species: petSpecies,
        pet_age_years: parsedPetAge,
        pet_breed_size: petBreedSize,
        pet_medical_history: petMedicalHistory,
        pet_ownership_use: petOwnershipUse,
        pet_vaccinated: petVaccinated,
        pet_microchipped: petMicrochipped,
        wants_pet_opd: wantsPetOpd,
        wants_pet_liability: wantsPetLiability,
        wants_pet_mortality: wantsPetMortality,
        hobby_type: hobbyType,
        asset_age_band: assetAgeBand,
        hobby_usage_mode: hobbyUsageMode,
        hobby_storage_security: hobbyStorageSecurity,
        wants_rider_liability: wantsRiderLiability,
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
    return list.slice(0, resultsLimit);
  }, [result, feedSearch, onlyWithinBudget, onlyHighAsr, onlyLowComplaints, sortBy, resultsLimit]);

  const openInsurerSheet = (insurerId: string) => {
    setSideInsurer(getOfflineInsurerSideview(insurerId));
  };

  const buildUserProfileSummary = () => {
    const parts: string[] = [];
    if (age) parts.push(`Age ${age}`);
    if (category === "health") {
      if (familySize) parts.push(`${familySize} member(s)`);
      parts.push(cityTier.replace("_", " ").toUpperCase());
      if (sumInsuredLakhs) parts.push(`Cover Rs. ${sumInsuredLakhs}L`);
      if (peds.length > 0 && !peds.includes("none")) parts.push(`PEDs: ${peds.join(", ")}`);
    } else if (category === "term_life") {
      if (annualIncome) parts.push(`Income Rs. ${Number(annualIncome).toLocaleString("en-IN")}/yr`);
      else if (householdIncome) parts.push(`Household Rs. ${Number(householdIncome).toLocaleString("en-IN")}/yr`);
      if (dependents) parts.push(`${dependents} dependent(s)`);
      if (coverTillAge) parts.push(`Cover till age ${coverTillAge}`);
    } else if (category === "motor") {
      parts.push(`${vehicleType.toUpperCase()} (${fuelType.toUpperCase()})`);
      if (idvInr) parts.push(`IDV Rs. ${Number(idvInr).toLocaleString("en-IN")}`);
      parts.push(isNewVehicle ? "New vehicle (0% NCB)" : `NCB ${ncbPct || 0}%`);
    } else if (category === "travel") {
      parts.push(travelRegion.replace(/_/g, " ").toUpperCase());
      if (tripDays) parts.push(`${tripDays} days`);
      if (travellersCount) parts.push(`${travellersCount} traveller(s)`);
      parts.push(tripType.replace(/_/g, " "));
    } else if (category === "home") {
      parts.push(`${ownership} · ${propertyType}`);
      if (rebuildValue) parts.push(`Rebuild Rs. ${rebuildValue}L`);
      if (contentsValue) parts.push(`Contents Rs. ${contentsValue}L`);
    } else if (category === "jewellery") {
      const subMeta = MISC_ASSET_SUBTYPES.find((s) => s.key === assetSubtype);
      if (subMeta) parts.push(subMeta.label);
      if (jewelleryValue) parts.push(`Cover/Value Rs. ${Number(jewelleryValue).toLocaleString("en-IN")}`);
      if (assetSubtype === "jewellery_watches") {
        parts.push(wornOutside ? "Worn outside home (All-Risk)" : "Home / bank locker only");
      } else if (assetSubtype === "art_antiques") {
        parts.push(`${artType} | ${securityLevel.replace(/_/g, " ")}`);
      } else if (assetSubtype === "gadgets_electronics") {
        parts.push(`${deviceType.replace(/_/g, " ")} | Age ${deviceAgeMonths.replace("_", "-")}m`);
      } else if (assetSubtype === "personal_cyber") {
        parts.push(`${cyberScope} | ${cyberRiskFocus.replace(/_/g, " ")}`);
      } else if (assetSubtype === "pet") {
        parts.push(`${petSpecies.toUpperCase()} | ${petAgeYears || "?"} yrs | ${petBreedSize} breed`);
      } else if (assetSubtype === "bicycle_hobby") {
        parts.push(`${hobbyType.replace(/_/g, " ")} | ${assetAgeBand.replace(/_/g, " ")}`);
      }
    }
    if (budgetMin || budgetMax) {
      parts.push(
        `Budget Rs. ${Number(budgetMin || 0).toLocaleString("en-IN")} - Rs. ${Number(
          budgetMax || 0
        ).toLocaleString("en-IN")}/yr`
      );
    }
    return parts.join(" | ");
  };

  const handleConfirmPlan = async (planId: string) => {
    const { data } = await confirmDecisionAPI(
      planId,
      shortlist,
      Number(budgetMax || 0) || undefined,
      airGappedMode,
      category === "jewellery" ? assetSubtype : undefined
    );
    const p1 = (data as any)?.decision_sheet_pdf_3page?.page_1_confirmed_choice_and_alternatives;
    const matchedPlan = (result?.recommendations || []).find((r: any) => r.plan_id === planId);
    if (p1) {
      if (localPdfLabel.trim()) {
        p1.local_prepared_for = localPdfLabel.trim();
        p1.anonymous_goal_summary = localPdfLabel.trim();
      }
      if (matchedPlan) {
        p1.overall_match_score = matchedPlan.overall_match_score;
        p1.indicative_annual_premium_inr = matchedPlan.indicative_annual_premium_inr;
        p1.match_highlights = matchedPlan.match_highlights || [];
      }
      const profileSummary = buildUserProfileSummary();
      if (profileSummary) {
        p1.user_profile_summary = profileSummary;
      }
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
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.09em] text-sage sm:text-[11.5px]">
          <Lock className="security-lock-blink h-3.5 w-3.5 shrink-0" /> {t.compare.eyebrow}
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.compare.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{t.compare.sub}</p>
      </div>

      {/* 6 Insurance Category Tabs — Single-Row Scrollable on Mobile, Wrapped on Desktop */}
      <div className="relative">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 pr-6 sm:flex-wrap sm:overflow-visible sm:pr-0">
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
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition duration-150 sm:px-4 ${
                  active
                    ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                    : "border-sage/30 bg-sage/[0.06] text-sage hover:bg-sage/15"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"}`} />
                {item.label}
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent sm:hidden"
        />
      </div>

      {/* IRDAI Underwriting Intake Form */}
      <form onSubmit={runMatch} className="paper-grain bento-card rounded-[22px] bg-surface p-4 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-hairline pb-3">
          <div className="min-w-0">
            <span className="editorial-eyebrow">{t.compare.stepTitle}</span>
            <p className="mt-0.5 text-xs text-muted">{t.compare.stepSub}</p>
          </div>
          <button
            type="button"
            onClick={resetAllFields}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-hairline bg-elevated px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" /> {t.compare.clearForm}
          </button>
        </div>

        {/* 6th Engine: Top Sub-Asset Selector (Placed Right Above Your Details) */}
        {category === "jewellery" && (
          <div className="mb-5 rounded-2xl border border-hairline bg-elevated/60 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="editorial-eyebrow text-sage">
                {lang === "hi"
                  ? "आप किस वस्तु / सुरक्षा का बीमा करवाना चाहते हैं? *"
                  : "Which Item or Protection Are You Looking For? *"}
              </span>
              <span className="font-mono text-[10.5px] text-subtle">
                {lang === "hi"
                  ? "IRDAI मानकों के अनुसार 6 श्रेणियाँ"
                  : "6 IRDAI Personal Asset Categories"}
              </span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {MISC_ASSET_SUBTYPES.map((sub) => {
                const SubIcon = sub.icon;
                const active = assetSubtype === sub.key;
                return (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => {
                      setAssetSubtype(sub.key);
                      setJewelleryValue("");
                      setSingleHighestItemInr("");
                      setItemizedPiecesCount("");
                      setPetAgeYears("");
                      setResult(null);
                      setShortlist([]);
                      setFormError("");
                    }}
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                        : "border-hairline bg-surface text-ink hover:border-sage/50 hover:bg-sage/[0.05]"
                    }`}
                  >
                    <SubIcon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-snug">
                        {lang === "hi" ? sub.labelHi : sub.label}
                      </div>
                      <div
                        className={`mt-0.5 text-[10.5px] leading-tight ${
                          active ? "text-[rgb(var(--accent-sage-ink))]/80" : "text-muted"
                        }`}
                      >
                        {lang === "hi" ? sub.basisHi : sub.basis}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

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

          {/* HEALTH FIELDS — Authentic IRDAI Zones + Buyer Profile + Decimal Lakhs + Alcohol + BMI */}
          {category === "health" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यह पॉलिसी किसके लिए है?" : "Who Is This Plan For?"}
                  <InfoTip
                    label={lang === "hi" ? "अभिभावक / परिवार चयन" : "Buying for Parents vs Family"}
                    body={
                      lang === "hi"
                        ? "माता-पिता के लिए स्वास्थ्य बीमा लेने हेतु किसी व्यक्तिगत आय (income) की ज़रूरत नहीं होती। माता-पिता की अलग पॉलिसी रखने से युवाओं का प्रीमियम नहीं बढ़ता।"
                        : "Parents, homemakers, and retirees do NOT need any personal income for Health Insurance — only age, hospital zone, and medical history matter. Separate parent policies prevent young-family premiums from jumping to senior slabs."
                    }
                    example={
                      lang === "hi"
                        ? "सुझाव: 55+ माता-पिता के लिए अलग पॉलिसी चुनें।"
                        : "Tip: Always keep 55+ parents on a dedicated policy separate from young earners."
                    }
                  />
                </label>
                <select
                  value={buyerProfile}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBuyerProfile(val);
                    if (val === "single_parent") {
                      setCoversSeniors(true);
                      if (!familySize) setFamilySize("1");
                      setOccupationRisk("homemaker_retired");
                    } else if (val === "both_parents") {
                      setCoversSeniors(true);
                      if (!familySize || familySize === "1") setFamilySize("2");
                      setOccupationRisk("homemaker_retired");
                    }
                  }}
                  className="field-input"
                >
                  <option value="self_individual">
                    {lang === "hi" ? "स्वयं (व्यक्तिगत)" : "Self / Individual"}
                  </option>
                  <option value="family_floater">
                    {lang === "hi" ? "स्वयं + जीवनसाथी / बच्चे (फैमिली फ्लोटर)" : "Self + Spouse / Kids (Family Floater)"}
                  </option>
                  <option value="single_parent">
                    {lang === "hi" ? "एक अभिभावक / वरिष्ठ नागरिक (कोई आय आवश्यक नहीं)" : "Single Parent / Senior (No Income Needed)"}
                  </option>
                  <option value="both_parents">
                    {lang === "hi" ? "दोनों माता-पिता (वरिष्ठ दंपति)" : "Both Parents (Senior Couple)"}
                  </option>
                </select>
              </div>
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
                  <InfoTip
                    label={lang === "hi" ? "IRDAI अस्पताल ज़ोन" : "IRDAI Hospital Pricing Zone"}
                    body={
                      lang === "hi"
                        ? "भारतीय बीमा कंपनियाँ अस्पताल के खर्च के अनुसार शहरों को ज़ोन 1, 2 और 3 में बाँटती हैं। जहाँ आप इलाज कराना चाहते हैं वह ज़ोन चुनें।"
                        : "Indian insurers price health plans by hospital-cost zones. Zone 1 covers Delhi NCR, Mumbai MMR & Gujarat metros; Zone 2 covers Bengaluru, Hyderabad, Chennai, Pune & Kolkata; Zone 3 covers Tier-2/3 cities."
                    }
                    example={
                      lang === "hi"
                        ? "यदि आप छोटे शहर में रहते हैं पर मेट्रो में इलाज चाहते हैं, तो ज़ोन 1/2 चुनें।"
                        : "Live in Tier-2 but prefer metro hospitals? Pick Zone 1 or Zone 2 to avoid zone co-pay."
                    }
                  />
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
                  <option value="homemaker_retired">
                    {lang === "hi" ? "गृहिणी / सेवानिवृत्त अभिभावक" : "Homemaker / Retired Parent"}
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
                  {lang === "hi" ? "अस्पताल रूम प्राथमिकता" : "Hospital Room Preference"}
                  <InfoTip
                    label={lang === "hi" ? "अस्पताल रूम कैप का असर" : "Why Room Preference Matters"}
                    body={
                      lang === "hi"
                        ? "यदि पॉलिसी में 1% रूम कैप है और आप महंगा कमरा लेते हैं, तो सर्जन और OT बिल में भी उसी अनुपात में कटौती होती है।"
                        : "Policies with a 1% room-rent cap slash your entire surgery & doctor bill proportionately if you choose a higher room category. 'Any Room' prioritizes zero room-rent cap plans."
                    }
                  />
                </label>
                <select
                  value={roomPreference}
                  onChange={(e) => setRoomPreference(e.target.value)}
                  className="field-input"
                >
                  <option value="single_private">
                    {lang === "hi" ? "सिंगल प्राइवेट AC रूम" : "Single Private AC Room"}
                  </option>
                  <option value="any_room">
                    {lang === "hi" ? "कोई भी कमरा / सूट (0% कैप)" : "Any Room / Suite (No Cap)"}
                  </option>
                  <option value="shared">
                    {lang === "hi" ? "ट्विन शेयरिंग (बजट)" : "Twin Sharing (Budget)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लक्ष्य कवर (₹ लाख — दशमलव मान्य) *" : "Target Cover (₹ Lakhs) *"}
                  <InfoTip
                    label={lang === "hi" ? "लक्ष्य कवर कैसे चुनें" : "How to Pick Target Cover"}
                    body={
                      lang === "hi"
                        ? "मेट्रो शहरों में कम से कम ₹10–₹15 लाख और वरिष्ठ अभिभावकों के लिए ₹10–₹25 लाख कवर सुरक्षित माना जाता है। दशमलव (जैसे 7.5) मान्य हैं।"
                        : "In metros, ₹10L–₹15L is a solid baseline (₹15L–₹25L for parents/seniors). You can enter decimals like 7.5 for ₹7.5 Lakhs."
                    }
                  />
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
                  <InfoTip
                    label={lang === "hi" ? "ऑफ़िस ग्रुप हेल्थ कवर (GHI)" : "Employer Group Health (GHI)"}
                    body={
                      lang === "hi"
                        ? "कंपनी से मिला बीमा कवर (₹ लाख में)। यदि आप माता-पिता या स्व-रोज़गार के लिए देख रहे हैं और ऑफ़िस कवर नहीं है, तो 0 लिखें या खाली छोड़ दें।"
                        : "Health cover provided by an employer (or a child's employer for parents). Enter 0 or leave blank if none."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={existingCorpLakhs}
                  onChange={(e) => setExistingCorpLakhs(e.target.value)}
                  placeholder="e.g. 5 or 0 if none"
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
                  {lang === "hi" ? "वार्षिक आय (₹)" : "Annual Income (₹)"}
                  {occupationClass !== "homemaker_or_other" && occupationClass !== "retired_parent" ? " *" : ""}
                  <InfoTip
                    label={lang === "hi" ? "टर्म बीमा में आय का नियम" : "How Income Works in Term Life"}
                    body={
                      lang === "hi"
                        ? "वेतनभोगी/व्यवसायी अपनी सालाना आय भरें (आमतौर पर आय का 12–15× कवर मिलता है)। गृहिणी या सेवानिवृत्त अभिभावक ₹0 भर सकते हैं और नीचे पारिवारिक आय जोड़ सकते हैं।"
                        : "Salaried & self-employed buyers enter their gross annual income (insurers typically approve 10×–20× cover). Homemakers or retired parents can enter ₹0 — homemakers qualify for ₹50L–₹1 Cr cover using spouse/household income."
                    }
                    example={
                      lang === "hi"
                        ? "उदाहरण: वेतनभोगी 1400000 · गृहिणी / सेवानिवृत्त: 0"
                        : "Example: Salaried 1400000 · Homemaker / Retired Parent: 0"
                    }
                  />
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={annualIncome}
                  onChange={(e) => setAnnualIncome(e.target.value)}
                  placeholder={
                    occupationClass === "homemaker_or_other" || occupationClass === "retired_parent"
                      ? "0 (if no personal income)"
                      : "e.g. 1400000"
                  }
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
                    {lang === "hi" ? "गृहिणी / आश्रित जीवनसाथी" : "Homemaker / Dependent Spouse"}
                  </option>
                  <option value="retired_parent">
                    {lang === "hi" ? "सेवानिवृत्त अभिभावक / पेंशनभोगी" : "Retired Parent / Pensioner"}
                  </option>
                </select>
              </div>
              {(occupationClass === "homemaker_or_other" || occupationClass === "retired_parent") && (
                <div className="form-field">
                  <label className="editorial-eyebrow">
                    {lang === "hi" ? "जीवनसाथी / पारिवारिक आय (₹)" : "Spouse / Household Income (₹)"}
                    <InfoTip
                      label={lang === "hi" ? "गृहिणी टर्म कवर पात्रता" : "Homemaker / Parent Eligibility"}
                      body={
                        lang === "hi"
                          ? "गृहिणी के लिए कई भारतीय बीमा कंपनियाँ जीवनसाथी की आय के आधार पर ₹50 लाख–₹1 करोड़ तक स्वतंत्र टर्म कवर देती हैं।"
                          : "Several Indian insurers grant independent ₹50L–₹1 Cr homemaker term cover based on spouse/household annual income (usually up to 50% of spouse's cover)."
                      }
                    />
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={householdIncome}
                    onChange={(e) => setHouseholdIncome(e.target.value)}
                    placeholder="e.g. 1200000 (optional)"
                    className="field-input font-mono"
                  />
                </div>
              )}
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
                  <InfoTip
                    label={lang === "hi" ? "सही कवर आयु कैसे चुनें" : "Choosing Cover Till Age"}
                    body={
                      lang === "hi"
                        ? "आमतौर पर 60–65 वर्ष (सेवानिवृत्ति और लोन समाप्ति तक) सबसे किफ़ायती होता है। 85 वर्ष तक कवर लेने से प्रीमियम दोगुना हो सकता है।"
                        : "Covering until age 60–65 (when kids are independent & loans end) is usually the smartest value. Stretching to age 80–85 nearly doubles the premium unnecessarily."
                    }
                  />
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
                  <InfoTip
                    label={lang === "hi" ? "नॉमिनी को क्लेम राशि कैसे मिले" : "Nominee Payout Mode Explained"}
                    body={
                      lang === "hi"
                        ? "100% एकमुश्त: पूरा पैसा तुरंत मिलता है (लोन चुकाने व FD के लिए)। मासिक आय: 10–15 साल तक हर महीने तनख्वाह की तरह भुगतान। कॉम्बो: 50% तुरंत + शेष मासिक आय।"
                        : "100% Lump Sum pays the full cover immediately (best to close loans & invest). Monthly Income splits payout like a monthly salary over 10–15 yrs. Combo pays part lump sum + monthly income."
                    }
                    example={
                      lang === "hi"
                        ? "यदि परिवार बड़े निवेश संभाल सकता है तो 'एकमुश्त' सबसे अच्छा है।"
                        : "Best for most families: 100% Lump Sum (or Combo if dependents prefer monthly cashflow)."
                    }
                  />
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
                  {lang === "hi" ? "वाहन स्थिति (नया / रिन्यूअल)" : "New Vehicle vs Renewal"}
                  <InfoTip
                    label={lang === "hi" ? "नया वाहन बनाम रिन्यूअल" : "Brand-New Car / Bike"}
                    body={
                      lang === "hi"
                        ? "नए वाहन में NCB हमेशा 0% होता है और पहले 3 साल के लिए Return to Invoice (RTI) + Zero-Dep सबसे ज़रूरी हैं।"
                        : "Buying a brand-new car or bike? Select 'Brand-New Vehicle' — NCB automatically sets to 0% and we prioritize Return-to-Invoice (RTI) & Zero-Dep."
                    }
                  />
                </label>
                <select
                  value={isNewVehicle ? "new" : "renewal"}
                  onChange={(e) => {
                    const isNew = e.target.value === "new";
                    setIsNewVehicle(isNew);
                    if (isNew) {
                      setVehicleAge("0");
                      setNcbPct("0");
                      setClaimLastYear(false);
                      setWantsRti(true);
                    }
                  }}
                  className="field-input"
                >
                  <option value="renewal">
                    {lang === "hi" ? "मौजूदा वाहन (रिन्यूअल)" : "Existing Vehicle (Renewal)"}
                  </option>
                  <option value="new">
                    {lang === "hi" ? "बिल्कुल नया वाहन (0% NCB)" : "Brand-New Vehicle (0% NCB)"}
                  </option>
                </select>
              </div>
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
                  <InfoTip
                    label={lang === "hi" ? "IDV (बीमित घोषित मूल्य) क्या है?" : "What is Vehicle IDV?"}
                    body={
                      lang === "hi"
                        ? "IDV वह अधिकतम राशि है जो चोरी या टोटल लॉस होने पर बीमा कंपनी देती है। नई कार के लिए यह एक्स-शोरूम कीमत का ~95% होता है; पुरानी कार के लिए पिछली पॉलिसी देखें।"
                        : "Insured Declared Value (IDV) is the maximum payout if your vehicle is stolen or totalled. For a new car, enter ~95% of ex-showroom price; for renewals, copy IDV from your expiring policy."
                    }
                    example={
                      lang === "hi"
                        ? "उदाहरण: ₹10L एक्स-शोरूम नई कार → IDV ~ ₹9,50,000"
                        : "Example: ₹10L ex-showroom new car → enter ~950000"
                    }
                  />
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
                  disabled={isNewVehicle}
                  value={isNewVehicle ? "0" : vehicleAge}
                  onChange={(e) => setVehicleAge(e.target.value)}
                  placeholder={isNewVehicle ? "0 (New)" : "e.g. 2"}
                  className="field-input font-mono disabled:opacity-60"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "RTO पंजीकरण ज़ोन" : "RTO Registration Zone"}
                  <InfoTip
                    label={lang === "hi" ? "RTO ज़ोन A बनाम ज़ोन B" : "RTO Zone A vs Zone B"}
                    body={
                      lang === "hi"
                        ? "ज़ोन A में दिल्ली, मुंबई, बेंगलुरु, हैदराबाद, चेन्नई, कोलकाता, पुणे और अहमदाबाद आते हैं। बाकी सभी शहर ज़ोन B में आते हैं।"
                        : "Zone A covers India's 8 major metro RTOs (Delhi, Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad). All other cities fall under Zone B."
                    }
                  />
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
                  {lang === "hi" ? "पार्किंग प्रकार" : "Overnight Parking"}
                </label>
                <select
                  value={parkingType}
                  onChange={(e) => setParkingType(e.target.value)}
                  className="field-input"
                >
                  <option value="covered">
                    {lang === "hi" ? "कवर्ड गैराज / बेसमेंट" : "Covered Garage / Society"}
                  </option>
                  <option value="open_street">
                    {lang === "hi" ? "खुली सड़क / बाढ़ संभावित क्षेत्र" : "Open Street / Roadside"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कवर प्रकार" : "Cover Type"}
                  <InfoTip
                    label={lang === "hi" ? "मोटर कवर प्रकार" : "Motor Cover Types"}
                    body={
                      lang === "hi"
                        ? "Comprehensive: आपकी कार + थर्ड-पार्टी दोनों कवर। Standalone OD: केवल आपकी कार (जब 3-वर्षीय TP पहले से सक्रिय हो)। Third-Party: केवल कानूनी न्यूनतम।"
                        : "Comprehensive covers your vehicle + legal third-party liability. Standalone OD is for cars that already have an active 3-year new-car Third-Party policy. Third-Party Only covers zero damage to your own vehicle."
                    }
                  />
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
                  <InfoTip
                    label={lang === "hi" ? "नो-क्लेम बोनस (NCB %) कैसे भरें?" : "What is NCB % & How to Calculate It?"}
                    body={
                      lang === "hi"
                        ? "NCB हर क्लेम-मुक्त वर्ष पर ओन-डैमेज प्रीमियम में मिलने वाली छूट है। नया वाहन होने पर या पिछले साल क्लेम करने पर 0 लिखें। यह आपकी पिछली पॉलिसी के पहले पेज पर लिखा होता है।"
                        : "No-Claim Bonus (NCB) is your renewal discount for claim-free years. Buying a new car or made a claim last year? Enter 0. Otherwise check 'NCB %' on your expiring policy schedule."
                    }
                    example={
                      lang === "hi"
                        ? "नया वाहन: 0% · 1 साल बिना क्लेम: 20% · 2 साल: 25% · 3 साल: 35% · 4 साल: 45% · 5+ साल: 50%"
                        : "New car: 0% · 1 claim-free yr: 20% · 2 yrs: 25% · 3 yrs: 35% · 4 yrs: 45% · 5+ yrs: 50%"
                    }
                  />
                </label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  disabled={isNewVehicle}
                  value={isNewVehicle ? "0" : ncbPct}
                  onChange={(e) => setNcbPct(e.target.value)}
                  placeholder={isNewVehicle ? "0% (New Vehicle)" : "0 for new · 20/25/35/45/50"}
                  className="field-input font-mono disabled:opacity-60"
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
                  {lang === "hi" ? "यात्री प्रोफ़ाइल" : "Traveller Profile"}
                  <InfoTip
                    label={lang === "hi" ? "वरिष्ठ माता-पिता विदेश यात्रा" : "Traveller Profile"}
                    body={
                      lang === "hi"
                        ? "यदि वरिष्ठ माता-पिता विदेश में बच्चों से मिलने जा रहे हैं, तो 'Senior Parent' चुनें—हम PED आपातकालीन कवर वाले प्लान को प्राथमिकता देंगे।"
                        : "Select 'Senior Parent Visiting Abroad' if parents aged 55+ are visiting children in the US/Canada/Europe — we prioritize plans with life-threatening PED emergency & cashless medical cover."
                    }
                  />
                </label>
                <select
                  value={travellerProfile}
                  onChange={(e) => {
                    setTravellerProfile(e.target.value);
                    if (e.target.value === "senior_parent") setWantsPedTravel(true);
                  }}
                  className="field-input"
                >
                  <option value="individual">{lang === "hi" ? "व्यक्तिगत यात्री" : "Individual / Solo"}</option>
                  <option value="family">{lang === "hi" ? "परिवार / समूह" : "Family / Group"}</option>
                  <option value="senior_parent">
                    {lang === "hi" ? "वरिष्ठ अभिभावक (विदेश यात्रा)" : "Senior Parent Visiting Abroad"}
                  </option>
                </select>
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
                  <InfoTip
                    label={lang === "hi" ? "पुनर्निर्माण मूल्य बनाम बाज़ार कीमत" : "Rebuilding Cost ≠ Market Price"}
                    body={
                      lang === "hi"
                        ? "होम बीमा (BGR) केवल घर दोबारा बनाने की लागत कवर करता है, ज़मीन की कीमत नहीं। कार्पेट एरिया × ₹2,500–₹4,000/वर्ग फुट से अनुमान लगाएँ।"
                        : "Bharat Griha Raksha insures ONLY the cost to reconstruct your house — NOT the land/market price. Multiply carpet area (sq.ft.) × ₹2,500–₹4,000/sq.ft."
                    }
                    example={
                      lang === "hi"
                        ? "उदाहरण: 1,200 sq.ft. फ़्लैट × ₹3,500 = ₹42,00,000"
                        : "Example: 1,200 sq.ft. flat × ₹3,500/sq.ft. = ₹42,00,000"
                    }
                  />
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
          {category === "jewellery" && assetSubtype === "jewellery_watches" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "आभूषण / घड़ी प्रकार" : "Asset Composition"}
                </label>
                <select
                  value={jewelleryComposition}
                  onChange={(e) => setJewelleryComposition(e.target.value)}
                  className="field-input"
                >
                  <option value="gold_diamond">
                    {lang === "hi" ? "सोना व हीरे के आभूषण" : "Gold & Diamond Jewellery"}
                  </option>
                  <option value="luxury_watches">
                    {lang === "hi" ? "लक्ज़री घड़ियाँ (Rolex, Omega आदि)" : "Luxury Watches (Serial-Scheduled)"}
                  </option>
                  <option value="silverware">
                    {lang === "hi" ? "चांदी के बर्तन व वस्तुएँ" : "Silverware & Fine Silver Articles"}
                  </option>
                  <option value="mixed">
                    {lang === "hi" ? "मिश्रित संग्रह (सोना + घड़ी + चांदी)" : "Mixed Collection (Jewellery + Watches)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "घोषित कुल मूल्य (₹) *" : "Total Declared Value (₹) *"}
                  <InfoTip
                    label={lang === "hi" ? "आभूषण / घड़ी मूल्य कैसे तय करें" : "How to Declare Jewellery & Watch Value"}
                    body={
                      lang === "hi"
                        ? "वर्तमान 22K/24K सोने, हीरे या लक्ज़री घड़ी के आज के बाज़ार मूल्य का योग भरें। ₹3–5 लाख से अधिक पर प्रमाणित मूल्यांकन रिपोर्ट ज़रूरी होती है।"
                        : "Enter today's replacement value of gold, diamonds, silverware, or luxury watches (not old purchase price). Above ₹3L–₹5L total, insurers require a certified valuation."
                    }
                  />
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
                  {lang === "hi" ? "सबसे महँगी एकल वस्तु (₹)" : "Single Highest-Value Item (₹)"}
                  <InfoTip
                    label={lang === "hi" ? "एकल वस्तु सीमा (IRDAI)" : "Single-Article Sub-Limit Rule"}
                    body={
                      lang === "hi"
                        ? "यदि किसी एक अंगूठी, हार या घड़ी का मूल्य ₹1–2 लाख से अधिक है, तो उसे पॉलिसी शेड्यूल में अलग से दर्ज कराना अनिवार्य है।"
                        : "Under IRDAI All-Risk policies, any single piece (e.g., solitaire ring or luxury watch) above ₹1L–₹2L triggers a Single-Article Sub-Limit unless itemized individually."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={singleHighestItemInr}
                  onChange={(e) => setSingleHighestItemInr(e.target.value)}
                  placeholder={lang === "hi" ? "वैकल्पिक (जैसे 250000)" : "Optional (e.g. 250000)"}
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपयोग व भंडारण तरीका" : "Primary Storage / Wear Pattern"}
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

          {category === "jewellery" && assetSubtype === "art_antiques" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "घोषित मूल्यांकन मूल्य (₹) *" : "Declared Appraisal Value (₹) *"}
                  <InfoTip
                    label={lang === "hi" ? "स्वीकृत मूल्य नियम" : "IRDAI Agreed Value Basis"}
                    body={
                      lang === "hi"
                        ? "कलाकृतियों और एंटीक पर मूल्यह्रास नहीं होता, लेकिन बीमा कंपनी को पॉलिसी जारी करने से पहले प्रमाणित मूल्यांकन रिपोर्ट की पुष्टि करनी होती है।"
                        : "Under IRDAI BGR Valuable Contents, art & antiques are insured on an Agreed Value Basis (zero depreciation on total loss), provided a certified valuer's appraisal is accepted before issuance."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 500000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कलाकृति / संग्रह प्रकार" : "Valuable Item Type"}
                </label>
                <select
                  value={artType}
                  onChange={(e) => setArtType(e.target.value)}
                  className="field-input"
                >
                  <option value="paintings">
                    {lang === "hi" ? "फ़ाइन आर्ट / पेंटिंग्स" : "Fine Art / Paintings"}
                  </option>
                  <option value="antiques">
                    {lang === "hi" ? "एंटीक व पारिवारिक धरोहर" : "Antiques & Heirlooms"}
                  </option>
                  <option value="sculptures">
                    {lang === "hi" ? "मूर्तियाँ व कलेक्टिबल्स" : "Sculptures & Collectibles"}
                  </option>
                  <option value="silverware">
                    {lang === "hi" ? "चांदी के बर्तन व सजावट" : "Fine Silverware Collection"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "सूचीबद्ध वस्तुओं की संख्या" : "Itemized Pieces Count"}
                  <InfoTip
                    label={lang === "hi" ? "अलग-अलग सूचीकरण अनिवार्य" : "IRDAI Itemized Declaration Rule"}
                    body={
                      lang === "hi"
                        ? "BGR कीमती सामग्री में प्रत्येक पेंटिंग या एंटीक का अलग मूल्य घोषित करना होता है, एकमुश्त नहीं।"
                        : "IRDAI BGR Valuable Contents requires each painting, sculpture, or antique to be itemized with its own agreed sum insured — never lumped together."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  value={itemizedPiecesCount}
                  onChange={(e) => setItemizedPiecesCount(e.target.value)}
                  placeholder="e.g. 4"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "परिसर उपयोग स्थिति" : "Premises Occupancy"}
                </label>
                <select
                  value={premisesOccupancy}
                  onChange={(e) => setPremisesOccupancy(e.target.value)}
                  className="field-input"
                >
                  <option value="primary_occupied">
                    {lang === "hi" ? "मुख्य निवास (नियमित रहने वाला)" : "Primary Residence (Occupied)"}
                  </option>
                  <option value="unoccupied_30d">
                    {lang === "hi" ? "दूसरा घर (30+ दिन खाली)" : "Second Home (Unoccupied >30 Days)"}
                  </option>
                  <option value="private_gallery">
                    {lang === "hi" ? "निजी गैलरी / स्टूडियो" : "Private Gallery / Studio"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "घर की सुरक्षा स्तर" : "Home Security Level"}
                </label>
                <select
                  value={securityLevel}
                  onChange={(e) => setSecurityLevel(e.target.value)}
                  className="field-input"
                >
                  <option value="cctv_alarm">
                    {lang === "hi" ? "गेटेड सोसाइटी / CCTV व अलार्म" : "Gated Society / CCTV & Alarm"}
                  </option>
                  <option value="standard_lock">
                    {lang === "hi" ? "सामान्य घरेलू ताला" : "Standard Residential Lock"}
                  </option>
                  <option value="vault_guarded">
                    {lang === "hi" ? "सुरक्षित वॉल्ट / 24x7 गार्ड" : "Dedicated Vault / 24x7 Guarded"}
                  </option>
                </select>
              </div>
            </>
          )}

          {category === "jewellery" && assetSubtype === "gadgets_electronics" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपकरण श्रेणी" : "Device Category"}
                </label>
                <select
                  value={deviceType}
                  onChange={(e) => setDeviceType(e.target.value)}
                  className="field-input"
                >
                  <option value="laptop">{lang === "hi" ? "लैपटॉप / मैकबुक" : "Laptop / MacBook"}</option>
                  <option value="smartphone_tablet">
                    {lang === "hi" ? "स्मार्टफ़ोन / टैबलेट" : "Flagship Smartphone / Tablet"}
                  </option>
                  <option value="camera_lenses">
                    {lang === "hi" ? "DSLR / मिररलेस कैमरा व लेंस" : "DSLR / Mirrorless Camera & Lenses"}
                  </option>
                  <option value="drone_creator">
                    {lang === "hi" ? "ड्रोन / क्रिएटर किट" : "Drone / Pro Creator Kit"}
                  </option>
                  <option value="multi_gadget">
                    {lang === "hi" ? "मल्टी-गैजेट बंडल" : "Multi-Gadget Household Bundle"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मूल GST बिल मूल्य (₹) *" : "Original GST Invoice Value (₹) *"}
                  <InfoTip
                    label={lang === "hi" ? "गैजेट मूल्यह्रास नियम" : "Depreciation & Deductible Rule"}
                    body={
                      lang === "hi"
                        ? "उपकरण बीमा GST बिल मूल्य पर तय होता है। क्लेम के समय उम्र के अनुसार मूल्यह्रास और 5%–10% अनिवार्य कटौती लागू होती है।"
                        : "Insured value is anchored to your original GST invoice. Claims apply age-based depreciation plus a 5%–10% compulsory deductible."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 125000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपकरण की उम्र" : "Device Age Since Purchase"}
                </label>
                <select
                  value={deviceAgeMonths}
                  onChange={(e) => setDeviceAgeMonths(e.target.value)}
                  className="field-input"
                >
                  <option value="0_6">{lang === "hi" ? "0–6 माह (नया)" : "0–6 Months (New)"}</option>
                  <option value="6_12">{lang === "hi" ? "6–12 माह" : "6–12 Months"}</option>
                  <option value="12_24">{lang === "hi" ? "12–24 माह" : "12–24 Months"}</option>
                  <option value="24_plus">{lang === "hi" ? "24+ माह" : "24+ Months"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपयोग का प्रकार" : "Usage Pattern"}
                  <InfoTip
                    label={lang === "hi" ? "व्यक्तिगत बनाम व्यावसायिक" : "Personal vs Commercial Exclusion"}
                    body={
                      lang === "hi"
                        ? "रिटेल गैजेट पॉलिसी केवल व्यक्तिगत उपयोग को कवर करती हैं। वेडिंग शूट या रेंटल उपकरण के लिए कमर्शियल ऑल-रिस्क पॉलिसी ज़रूरी होती है।"
                        : "Retail portable electronics policies strictly exclude commercial shoots, paid freelancing, or rental usage unless a commercial equipment endorsement is purchased."
                    }
                  />
                </label>
                <select
                  value={gadgetUsageMode}
                  onChange={(e) => setGadgetUsageMode(e.target.value)}
                  className="field-input"
                >
                  <option value="personal_only">
                    {lang === "hi" ? "केवल व्यक्तिगत / घरेलू उपयोग" : "Personal / Home Use Only"}
                  </option>
                  <option value="commercial_freelance">
                    {lang === "hi" ? "व्यावसायिक / पेड शूट / रेंटल" : "Commercial / Paid Shoots / Rental"}
                  </option>
                </select>
              </div>
            </>
          )}

          {category === "jewellery" && assetSubtype === "personal_cyber" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लक्ष्य साइबर कवर राशि (₹) *" : "Target Cyber Sum Insured (₹) *"}
                  <InfoTip
                    label={lang === "hi" ? "साइबर कवर कितना लें" : "Choosing Cyber Sum Insured"}
                    body={
                      lang === "hi"
                        ? "UPI, नेटबैंकिंग व कार्ड लिमिट के अनुसार ₹5L–₹25L सामान्य है। कई पॉलिसी अनधिकृत ट्रांसफर को कुल कवर के 25%–50% तक सीमित रखती हैं।"
                        : "₹5L–₹25L is typical for Indian households. Many policies cap single unauthorized UPI/bank transfer payouts at 25%–50% of Sum Insured."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 500000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कवरेज दायरा" : "Coverage Scope"}
                </label>
                <select
                  value={cyberScope}
                  onChange={(e) => setCyberScope(e.target.value)}
                  className="field-input"
                >
                  <option value="individual">{lang === "hi" ? "केवल व्यक्तिगत" : "Individual Only"}</option>
                  <option value="family">
                    {lang === "hi" ? "फैमिली फ्लोटर (परिवार सहित)" : "Family Floater (Spouse + Parents/Kids)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मुख्य डिजिटल जोखिम" : "Primary Digital Risk Focus"}
                </label>
                <select
                  value={cyberRiskFocus}
                  onChange={(e) => setCyberRiskFocus(e.target.value)}
                  className="field-input"
                >
                  <option value="all_in_one">
                    {lang === "hi" ? "ऑल-इन-वन (फ्रॉड + पहचान + साइबरबुलिंग)" : "All-in-One (Fraud + Identity + Harassment)"}
                  </option>
                  <option value="upi_banking">
                    {lang === "hi" ? "UPI, नेटबैंकिंग व कार्ड फ़्रॉड" : "UPI, Netbanking & Card Fraud"}
                  </option>
                  <option value="cards_investments">
                    {lang === "hi" ? "हाई-लिमिट कार्ड व निवेश खाते" : "High-Limit Cards & Investment Accounts"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लिंक बैंक / कार्ड / UPI खाते" : "Linked Bank / Card / UPI Accounts"}
                </label>
                <select
                  value={linkedAccountsBand}
                  onChange={(e) => setLinkedAccountsBand(e.target.value)}
                  className="field-input"
                >
                  <option value="1_3">{lang === "hi" ? "1–3 खाते / कार्ड" : "1–3 Accounts / Cards"}</option>
                  <option value="4_6">{lang === "hi" ? "4–6 खाते / कार्ड" : "4–6 Accounts / Cards"}</option>
                  <option value="7_plus">
                    {lang === "hi" ? "7+ खाते (उच्च डिजिटल उपयोग)" : "7+ Accounts (High Digital Footprint)"}
                  </option>
                </select>
              </div>
            </>
          )}

          {category === "jewellery" && assetSubtype === "pet" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पालतू पशु प्रकार" : "Pet Type"}
                </label>
                <select
                  value={petSpecies}
                  onChange={(e) => setPetSpecies(e.target.value)}
                  className="field-input"
                >
                  <option value="dog">{lang === "hi" ? "कुत्ता (Dog)" : "Dog"}</option>
                  <option value="cat">{lang === "hi" ? "बिल्ली (Cat)" : "Cat"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पालतू की उम्र (वर्ष) *" : "Pet Age (Years) *"}
                  <InfoTip
                    label={lang === "hi" ? "उम्र सीमा" : "IRDAI Pet Entry Age"}
                    body={
                      lang === "hi"
                        ? "6 माह के पपी/बिल्ली के लिए 0.5 भरें। अधिकांश भारतीय प्लान 3 माह से 7–8 वर्ष तक नया प्रवेश देते हैं।"
                        : "Enter decimals for puppies/kittens (e.g. 0.5 for 6 months). Most Indian insurers accept fresh entry from 3 months up to 7–8 years."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={0.2}
                  max={15}
                  step="any"
                  value={petAgeYears}
                  onChange={(e) => setPetAgeYears(e.target.value)}
                  placeholder="e.g. 2.5"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "नस्ल का आकार" : "Breed Size"}
                </label>
                <select
                  value={petBreedSize}
                  onChange={(e) => setPetBreedSize(e.target.value)}
                  className="field-input"
                >
                  <option value="small">{lang === "hi" ? "छोटी नस्ल (Small)" : "Small Breed"}</option>
                  <option value="medium">{lang === "hi" ? "मध्यम नस्ल (Medium)" : "Medium Breed"}</option>
                  <option value="large">{lang === "hi" ? "बड़ी नस्ल (Large / Giant)" : "Large / Giant Breed"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वार्षिक पशु चिकित्सा कवर (₹) *" : "Target Annual Vet Cover (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 100000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पूर्व बीमारी / सर्जरी इतिहास" : "Prior Medical / Surgery History"}
                </label>
                <select
                  value={petMedicalHistory}
                  onChange={(e) => setPetMedicalHistory(e.target.value)}
                  className="field-input"
                >
                  <option value="healthy_none">
                    {lang === "hi" ? "कोई नहीं (स्वस्थ पालतू)" : "None (Healthy Pet)"}
                  </option>
                  <option value="prior_condition_surgery">
                    {lang === "hi" ? "पुरानी बीमारी / पूर्व सर्जरी" : "Has Prior Condition / Surgery"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "स्वामित्व / उपयोग प्रकार" : "Ownership & Purpose"}
                </label>
                <select
                  value={petOwnershipUse}
                  onChange={(e) => setPetOwnershipUse(e.target.value)}
                  className="field-input"
                >
                  <option value="domestic_pet">
                    {lang === "hi" ? "घरेलू पालतू (गैर-व्यावसायिक)" : "Domestic Household Pet"}
                  </option>
                  <option value="breeding_working">
                    {lang === "hi" ? "ब्रीडिंग / गार्ड / व्यावसायिक" : "Commercial Breeding / Guard / Working"}
                  </option>
                </select>
              </div>
            </>
          )}

          {category === "jewellery" && assetSubtype === "bicycle_hobby" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपकरण / साइकिल प्रकार" : "Asset Type"}
                </label>
                <select
                  value={hobbyType}
                  onChange={(e) => setHobbyType(e.target.value)}
                  className="field-input"
                >
                  <option value="bicycle">
                    {lang === "hi" ? "रोड / माउंटेन साइकिल" : "Road / Mountain Bicycle"}
                  </option>
                  <option value="ebike">
                    {lang === "hi" ? "इलेक्ट्रिक साइकिल (E-Bike <=250W)" : "Electric Bicycle (E-Bike <=250W)"}
                  </option>
                  <option value="musical_instrument">
                    {lang === "hi" ? "संगीत वाद्य (गिटार, वायलिन, पियानो)" : "Musical Instrument (Guitar, Violin, Piano)"}
                  </option>
                  <option value="sports_gear">
                    {lang === "hi" ? "खेल / गोल्फ / हॉबी गियर" : "Sports / Golf / Hobby Gear"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "खरीद / घोषित मूल्य (₹) *" : "Purchase / Declared Value (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={jewelleryValue}
                  onChange={(e) => setJewelleryValue(e.target.value)}
                  placeholder="e.g. 85000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपकरण की उम्र" : "Asset Age"}
                </label>
                <select
                  value={assetAgeBand}
                  onChange={(e) => setAssetAgeBand(e.target.value)}
                  className="field-input"
                >
                  <option value="under_1y">{lang === "hi" ? "1 वर्ष से कम (नया)" : "Under 1 Year (New)"}</option>
                  <option value="1_3y">{lang === "hi" ? "1–3 वर्ष" : "1–3 Years"}</option>
                  <option value="3_plus">{lang === "hi" ? "3+ वर्ष" : "3+ Years"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपयोग का प्रकार" : "Usage Context"}
                </label>
                <select
                  value={hobbyUsageMode}
                  onChange={(e) => setHobbyUsageMode(e.target.value)}
                  className="field-input"
                >
                  <option value="personal_amateur">
                    {lang === "hi" ? "व्यक्तिगत / शौकिया उपयोग" : "Personal / Amateur Commute & Hobby"}
                  </option>
                  <option value="racing_commercial">
                    {lang === "hi" ? "पेशेवर रेसिंग / किराया (रेंटल)" : "Competitive Racing / Commercial Rental"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "भंडारण व ताला सुरक्षा" : "Primary Storage & Lock Security"}
                </label>
                <select
                  value={hobbyStorageSecurity}
                  onChange={(e) => setHobbyStorageSecurity(e.target.value)}
                  className="field-input"
                >
                  <option value="locked_indoors">
                    {lang === "hi" ? "घर के अंदर सुरक्षित ताला" : "Locked Indoors / Dedicated Room"}
                  </option>
                  <option value="gated_approved_lock">
                    {lang === "hi" ? "गेटेड पार्किंग + मजबूत ताला" : "Gated Parking with Approved Lock"}
                  </option>
                  <option value="open_public_rack">
                    {lang === "hi" ? "खुला सार्वजनिक रैक / स्ट्रीट" : "Open Public Rack / Street Parking"}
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

          {category === "jewellery" && assetSubtype === "jewellery_watches" && (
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
                Have Govt-Approved Valuation Certificate / GST Bills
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

          {category === "jewellery" && assetSubtype === "art_antiques" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasValuationCert}
                  onChange={(e) => setHasValuationCert(e.target.checked)}
                  className="accent-sage"
                />
                Have Certified Valuer / Art Appraisal Certificate (Agreed Value)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsBurglaryAccidental}
                  onChange={(e) => setWantsBurglaryAccidental(e.target.checked)}
                  className="accent-sage"
                />
                Burglary + Accidental Damage Cover Needed
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsTransitExhibition}
                  onChange={(e) => setWantsTransitExhibition(e.target.checked)}
                  className="accent-sage"
                />
                Transit or Exhibition Movement Cover Needed
              </label>
            </div>
          )}

          {category === "jewellery" && assetSubtype === "gadgets_electronics" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasGstInvoice}
                  onChange={(e) => setHasGstInvoice(e.target.checked)}
                  className="accent-sage"
                />
                Have Original GST Invoice + Serial / IMEI Number
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsLiquidAccidental}
                  onChange={(e) => setWantsLiquidAccidental(e.target.checked)}
                  className="accent-sage"
                />
                Accidental Drops &amp; Liquid Spill Damage
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsTheftOutside}
                  onChange={(e) => setWantsTheftOutside(e.target.checked)}
                  className="accent-sage"
                />
                Theft / Snatching Outside Home
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPostWarrantyBreakdown}
                  onChange={(e) => setWantsPostWarrantyBreakdown(e.target.checked)}
                  className="accent-sage"
                />
                Post-Warranty Electrical / Mechanical Breakdown
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={intlTravelJewel}
                  onChange={(e) => setIntlTravelJewel(e.target.checked)}
                  className="accent-sage"
                />
                Worldwide Travel Transit Cover
              </label>
            </div>
          )}

          {category === "jewellery" && assetSubtype === "personal_cyber" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsUpiPhishing}
                  onChange={(e) => setWantsUpiPhishing(e.target.checked)}
                  className="accent-sage"
                />
                Unauthorized UPI / Bank / Card Phishing Cover
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsIdentityLegal}
                  onChange={(e) => setWantsIdentityLegal(e.target.checked)}
                  className="accent-sage"
                />
                Identity Theft &amp; Legal Restoration Expenses
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsSocialExtortion}
                  onChange={(e) => setWantsSocialExtortion(e.target.checked)}
                  className="accent-sage"
                />
                Social Media Spoofing &amp; Cyber-Extortion
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsMalwareBricking}
                  onChange={(e) => setWantsMalwareBricking(e.target.checked)}
                  className="accent-sage"
                />
                Malware / Device Bricking &amp; Data Recovery
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsCyberBullying}
                  onChange={(e) => setWantsCyberBullying(e.target.checked)}
                  className="accent-sage"
                />
                Cyber-Bullying, Stalking &amp; Counseling Cover
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsEcommerceFraud}
                  onChange={(e) => setWantsEcommerceFraud(e.target.checked)}
                  className="accent-sage"
                />
                Online Shopping / E-Commerce Fraud Cover
              </label>
            </div>
          )}

          {category === "jewellery" && assetSubtype === "pet" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={petVaccinated}
                  onChange={(e) => setPetVaccinated(e.target.checked)}
                  className="accent-sage"
                />
                Up-to-Date Vet Vaccination Card Available
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={petMicrochipped}
                  onChange={(e) => setPetMicrochipped(e.target.checked)}
                  className="accent-sage"
                />
                RFID Microchipped (or Willing for Discount)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPetOpd}
                  onChange={(e) => setWantsPetOpd(e.target.checked)}
                  className="accent-sage"
                />
                OPD Consultations &amp; Diagnostics
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPetLiability}
                  onChange={(e) => setWantsPetLiability(e.target.checked)}
                  className="accent-sage"
                />
                Third-Party Bite / Property Liability
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPetMortality}
                  onChange={(e) => setWantsPetMortality(e.target.checked)}
                  className="accent-sage"
                />
                Theft / Lost Pet &amp; Mortality Benefit
              </label>
            </div>
          )}

          {category === "jewellery" && assetSubtype === "bicycle_hobby" && (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasGstInvoice}
                  onChange={(e) => setHasGstInvoice(e.target.checked)}
                  className="accent-sage"
                />
                Have Purchase Invoice / Ownership Proof
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wornOutside}
                  onChange={(e) => setWornOutside(e.target.checked)}
                  className="accent-sage"
                />
                Used Outdoors / Carried in Transit (All-Risk)
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsRiderLiability}
                  onChange={(e) => setWantsRiderLiability(e.target.checked)}
                  className="accent-sage"
                />
                Third-Party Liability &amp; Rider Personal Accident
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={intlTravelJewel}
                  onChange={(e) => setIntlTravelJewel(e.target.checked)}
                  className="accent-sage"
                />
                Worldwide International Transit Cover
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
          <button
            type="submit"
            disabled={loading}
            className="btn-primary text-xs sm:text-sm"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? t.compare.matchingButton : t.compare.matchButton}
          </button>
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

                <div className="form-field">
                  <label className="editorial-eyebrow">{t.compare.showOptionsLabel}</label>
                  <select
                    value={resultsLimit}
                    onChange={(e) => setResultsLimit(Number(e.target.value))}
                    className="field-input text-xs"
                  >
                    <option value={5}>{lang === "hi" ? "शीर्ष 5 विकल्प" : "Top 5 Options"}</option>
                    <option value={10}>{lang === "hi" ? "शीर्ष 10 विकल्प" : "Top 10 Options"}</option>
                    <option value={15}>{lang === "hi" ? "शीर्ष 15 विकल्प" : "Top 15 Options"}</option>
                    <option value={35}>{lang === "hi" ? "सभी उपलब्ध विकल्प" : "All Available Options"}</option>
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
                                ? "bg-verdict-green/15 text-verdict-green"
                                : prem.budget_status === "SLIGHT_STRETCH"
                                ? "bg-verdict-amber/15 text-verdict-amber"
                                : "bg-verdict-red/15 text-verdict-red"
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
                          className="btn-primary-sm"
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
