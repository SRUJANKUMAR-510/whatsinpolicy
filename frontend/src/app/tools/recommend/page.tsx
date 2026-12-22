"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
  KeyRound,
  Building2,
  Landmark,
  ChevronDown,
  Receipt,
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

type HomeCoverageProfile =
  | "homeowner_full"
  | "tenant_contents"
  | "landlord_rented"
  | "home_loan_property";

const HOME_COVERAGE_PROFILES: Array<{
  key: HomeCoverageProfile;
  label: string;
  labelHi: string;
  basis: string;
  basisHi: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "homeowner_full",
    label: "Homeowner — Structure + Contents",
    labelHi: "मकान मालिक — ढांचा + सामान",
    basis: "IRDAI Bharat Griha Raksha · Owner-Occupied",
    basisHi: "IRDAI भारत गृह रक्षा · स्व-निवास",
    icon: Home,
  },
  {
    key: "tenant_contents",
    label: "Tenant / Renter — Contents Only",
    labelHi: "किरायेदार — केवल घरेलू सामान",
    basis: "Household Contents + Burglary · No Structure",
    basisHi: "फर्नीचर व इलेक्ट्रॉनिक्स + चोरी · ढांचा नहीं",
    icon: KeyRound,
  },
  {
    key: "landlord_rented",
    label: "Landlord — Rented Home + Loss of Rent",
    labelHi: "मकान मालिक — किराये पर दी गई संपत्ति",
    basis: "Building Structure + Loss of Rent Cover",
    basisHi: "भवन ढांचा + किराया हानि सुरक्षा",
    icon: Building2,
  },
  {
    key: "home_loan_property",
    label: "Home Loan Borrower — Bank-Hypothecated",
    labelHi: "होम लोन संपत्ति — बैंक हाइपोथेकेशन",
    basis: "Direct BGR + Bank Mortgagee Clause",
    basisHi: "डायरेक्ट BGR + बैंक मॉर्गेजी क्लॉज़",
    icon: Landmark,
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

  // Health IRDAI Underwriting Intake (100% Zero Prefill — User Explicitly Selects Every Field)
  const [buyerProfile, setBuyerProfile] = useState("");
  const [healthGender, setHealthGender] = useState("");
  const [eldestMemberAge, setEldestMemberAge] = useState("");
  const [includesSiblings, setIncludesSiblings] = useState(false);
  const [roomPreference, setRoomPreference] = useState("");
  const [familySize, setFamilySize] = useState("");
  const [cityTier, setCityTier] = useState("");
  const [occupationRisk, setOccupationRisk] = useState("");
  const [sumInsuredLakhs, setSumInsuredLakhs] = useState("");
  const [peds, setPeds] = useState<string[]>([]);
  const [coversSeniors, setCoversSeniors] = useState(false);
  const [recentSurgeries, setRecentSurgeries] = useState(false);
  const [hasImplantsOrStents, setHasImplantsOrStents] = useState(false);
  const [smokerTobacco, setSmokerTobacco] = useState(false);
  const [alcoholUse, setAlcoholUse] = useState("");
  const [bmiCategory, setBmiCategory] = useState("");
  const [existingCorpLakhs, setExistingCorpLakhs] = useState("");
  const [existingIndLakhs, setExistingIndLakhs] = useState("");
  const [wantsConsumables, setWantsConsumables] = useState(false);
  const [wantsZeroCopay, setWantsZeroCopay] = useState(false);
  const [wantsOpd, setWantsOpd] = useState(false);
  const [wantsMaternity, setWantsMaternity] = useState(false);

  // Term Life IRDAI Underwriting Intake (100% Zero Prefill)
  const [gender, setGender] = useState("");
  const [annualIncome, setAnnualIncome] = useState("");
  const [householdIncome, setHouseholdIncome] = useState("");
  const [occupationClass, setOccupationClass] = useState("");
  const [occupationHazard, setOccupationHazard] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [dependents, setDependents] = useState("");
  const [existingLoans, setExistingLoans] = useState("");
  const [existingLifeCover, setExistingLifeCover] = useState("");
  const [coverTillAge, setCoverTillAge] = useState("");
  const [targetCoverCrores, setTargetCoverCrores] = useState("");
  const [premiumPaymentTerm, setPremiumPaymentTerm] = useState("");
  const [payoutMode, setPayoutMode] = useState("");
  const [termAlcoholUse, setTermAlcoholUse] = useState("");
  const [familyMedicalHistory, setFamilyMedicalHistory] = useState("");
  const [hasHealthHistory, setHasHealthHistory] = useState(false);
  const [termHasImplants, setTermHasImplants] = useState(false);
  const [wantsMwpAct, setWantsMwpAct] = useState(false);
  const [wantsSpecialExitValue, setWantsSpecialExitValue] = useState(false);
  const [wantsCiRider, setWantsCiRider] = useState(false);
  const [wantsAdbRider, setWantsAdbRider] = useState(false);
  const [wantsWopRider, setWantsWopRider] = useState(false);

  // Motor & EV IRDAI Underwriting Intake (100% Zero Prefill)
  const [vehicleCondition, setVehicleCondition] = useState("");
  const isNewVehicle = vehicleCondition === "new";
  const [vehicleType, setVehicleType] = useState("");
  const [fuelType, setFuelType] = useState("");
  const [enginePowerSlab, setEnginePowerSlab] = useState("");
  const [cngKitType, setCngKitType] = useState("");
  const [motorUsageMode, setMotorUsageMode] = useState("");
  const [annualMileageBand, setAnnualMileageBand] = useState("");
  const [parkingType, setParkingType] = useState("");
  const [vehicleAge, setVehicleAge] = useState("");
  const [idvInr, setIdvInr] = useState("");
  const [rtoZone, setRtoZone] = useState("");
  const [policyCoverType, setPolicyCoverType] = useState("");
  const [ncbPct, setNcbPct] = useState("");
  const [claimLastYear, setClaimLastYear] = useState(false);
  const [floodProne, setFloodProne] = useState(false);
  const [needsCpaOwnerDriver, setNeedsCpaOwnerDriver] = useState(false);
  const [hasBankHypothecation, setHasBankHypothecation] = useState(false);
  const [wantsZeroDep, setWantsZeroDep] = useState(false);
  const [wantsEngineProtect, setWantsEngineProtect] = useState(false);
  const [wantsEvBattery, setWantsEvBattery] = useState(false);
  const [wantsRti, setWantsRti] = useState(false);
  const [wantsRsa, setWantsRsa] = useState(false);
  const [wantsMotorConsumables, setWantsMotorConsumables] = useState(false);
  const [wantsKeyTyreProtect, setWantsKeyTyreProtect] = useState(false);
  const [wantsPassengerPa, setWantsPassengerPa] = useState(false);

  // Travel IRDAI Underwriting Intake (100% Zero Prefill)
  const [travelRegion, setTravelRegion] = useState("");
  const [tripType, setTripType] = useState("");
  const [travellerProfile, setTravellerProfile] = useState("");
  const [visaPurpose, setVisaPurpose] = useState("");
  const [targetMedicalCoverUsd, setTargetMedicalCoverUsd] = useState("");
  const [tripDays, setTripDays] = useState("");
  const [travellersCount, setTravellersCount] = useState("");
  const [youngestTravellerAge, setYoungestTravellerAge] = useState("");
  const [wantsPedTravel, setWantsPedTravel] = useState(false);
  const [wantsAdventure, setWantsAdventure] = useState(false);
  const [wantsFlightDelay, setWantsFlightDelay] = useState(false);
  const [wantsGadgetCover, setWantsGadgetCover] = useState(false);
  const [wantsZeroDeductible, setWantsZeroDeductible] = useState(false);
  const [wantsTripCancellation, setWantsTripCancellation] = useState(false);
  const [wantsHomeBurglary, setWantsHomeBurglary] = useState(false);

  // Home (IRDAI Bharat Griha Raksha) Intake (100% Zero Prefill)
  const [homeCoverageProfile, setHomeCoverageProfile] = useState<HomeCoverageProfile | "">("");
  const [propertyType, setPropertyType] = useState("");
  const [constructionClass, setConstructionClass] = useState("");
  const [buildingAgeBand, setBuildingAgeBand] = useState("");
  const [completionStatus, setCompletionStatus] = useState("");
  const [carpetArea, setCarpetArea] = useState("");
  const [rebuildValue, setRebuildValue] = useState("");
  const [contentsValue, setContentsValue] = useState("");
  const [homeTenure, setHomeTenure] = useState("");
  const [floodQuake, setFloodQuake] = useState(false);
  const [wantsBurglary, setWantsBurglary] = useState(false);
  const [wantsAltStay, setWantsAltStay] = useState(false);
  const [hasHomeLoanHypothecation, setHasHomeLoanHypothecation] = useState(false);
  const [wantsApplianceBreakdown, setWantsApplianceBreakdown] = useState(false);
  const [wantsValuableContentsAddon, setWantsValuableContentsAddon] = useState(false);

  // Valuables, Gadgets & Misc Intake (6 IRDAI Sub-Assets — 100% Zero Prefill)
  const [assetSubtype, setAssetSubtype] = useState<MiscAssetSubtype | "">("");
  const [jewelleryValue, setJewelleryValue] = useState("");
  const [jewelleryComposition, setJewelleryComposition] = useState("");
  const [singleHighestItemInr, setSingleHighestItemInr] = useState("");
  const [storageMode, setStorageMode] = useState("");
  const [hasValuationCert, setHasValuationCert] = useState(false);
  const [wornOutside, setWornOutside] = useState(false);
  const [intlTravelJewel, setIntlTravelJewel] = useState(false);
  // Art & Antiques
  const [artType, setArtType] = useState("");
  const [itemizedPiecesCount, setItemizedPiecesCount] = useState("");
  const [premisesOccupancy, setPremisesOccupancy] = useState("");
  const [securityLevel, setSecurityLevel] = useState("");
  const [wantsTransitExhibition, setWantsTransitExhibition] = useState(false);
  const [wantsBurglaryAccidental, setWantsBurglaryAccidental] = useState(false);
  // Gadgets & Electronics
  const [deviceType, setDeviceType] = useState("");
  const [deviceAgeMonths, setDeviceAgeMonths] = useState("");
  const [gadgetUsageMode, setGadgetUsageMode] = useState("");
  const [hasGstInvoice, setHasGstInvoice] = useState(false);
  const [wantsLiquidAccidental, setWantsLiquidAccidental] = useState(false);
  const [wantsTheftOutside, setWantsTheftOutside] = useState(false);
  const [wantsPostWarrantyBreakdown, setWantsPostWarrantyBreakdown] = useState(false);
  // Personal Cyber
  const [cyberScope, setCyberScope] = useState("");
  const [cyberRiskFocus, setCyberRiskFocus] = useState("");
  const [linkedAccountsBand, setLinkedAccountsBand] = useState("");
  const [wantsUpiPhishing, setWantsUpiPhishing] = useState(false);
  const [wantsIdentityLegal, setWantsIdentityLegal] = useState(false);
  const [wantsSocialExtortion, setWantsSocialExtortion] = useState(false);
  const [wantsMalwareBricking, setWantsMalwareBricking] = useState(false);
  const [wantsCyberBullying, setWantsCyberBullying] = useState(false);
  const [wantsEcommerceFraud, setWantsEcommerceFraud] = useState(false);
  // Pet (Dog / Cat)
  const [petSpecies, setPetSpecies] = useState("");
  const [petAgeYears, setPetAgeYears] = useState("");
  const [petBreedSize, setPetBreedSize] = useState("");
  const [petMedicalHistory, setPetMedicalHistory] = useState("");
  const [petOwnershipUse, setPetOwnershipUse] = useState("");
  const [petVaccinated, setPetVaccinated] = useState(false);
  const [petMicrochipped, setPetMicrochipped] = useState(false);
  const [wantsPetOpd, setWantsPetOpd] = useState(false);
  const [wantsPetLiability, setWantsPetLiability] = useState(false);
  const [wantsPetMortality, setWantsPetMortality] = useState(false);
  // Bicycles, Musical & Sports Gear
  const [hobbyType, setHobbyType] = useState("");
  const [assetAgeBand, setAssetAgeBand] = useState("");
  const [hobbyUsageMode, setHobbyUsageMode] = useState("");
  const [hobbyStorageSecurity, setHobbyStorageSecurity] = useState("");
  const [wantsRiderLiability, setWantsRiderLiability] = useState(false);

  // Engine Output + Post-Match Filter Rail + Expandable GST Breakdown
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [shortlist, setShortlist] = useState<string[]>([]);
  const [sideInsurer, setSideInsurer] = useState<any>(null);
  const [confirmDossier, setConfirmDossier] = useState<any>(null);
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(null);

  const selectPlaceholder =
    lang === "hi" ? "— नीचे से एक विकल्प चुनें —" : "— Choose an option —";

  // Feed refinements + mobile collapsible filter drawer toggle
  const [feedSearch, setFeedSearch] = useState("");
  const [onlyWithinBudget, setOnlyWithinBudget] = useState(false);
  const [onlyHighAsr, setOnlyHighAsr] = useState(false);
  const [onlyLowComplaints, setOnlyLowComplaints] = useState(false);
  const [sortBy, setSortBy] = useState<"match" | "lowest_premium" | "highest_asr">("match");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const prevCategoryRef = useRef<string>(category);

  const resetAllFields = () => {
    setLocalPdfLabel("");
    setAge("");
    setBudgetMin("");
    setBudgetMax("");
    // Health
    setBuyerProfile("");
    setHealthGender("");
    setEldestMemberAge("");
    setIncludesSiblings(false);
    setRoomPreference("");
    setFamilySize("");
    setCityTier("");
    setOccupationRisk("");
    setSumInsuredLakhs("");
    setPeds([]);
    setCoversSeniors(false);
    setRecentSurgeries(false);
    setHasImplantsOrStents(false);
    setSmokerTobacco(false);
    setAlcoholUse("");
    setBmiCategory("");
    setExistingCorpLakhs("");
    setExistingIndLakhs("");
    setWantsConsumables(false);
    setWantsZeroCopay(false);
    setWantsOpd(false);
    setWantsMaternity(false);
    // Term Life
    setGender("");
    setAnnualIncome("");
    setHouseholdIncome("");
    setOccupationClass("");
    setOccupationHazard("");
    setEducationLevel("");
    setDependents("");
    setExistingLoans("");
    setExistingLifeCover("");
    setCoverTillAge("");
    setTargetCoverCrores("");
    setPremiumPaymentTerm("");
    setPayoutMode("");
    setTermAlcoholUse("");
    setFamilyMedicalHistory("");
    setHasHealthHistory(false);
    setTermHasImplants(false);
    setWantsMwpAct(false);
    setWantsSpecialExitValue(false);
    setWantsCiRider(false);
    setWantsAdbRider(false);
    setWantsWopRider(false);
    // Motor & EV
    setVehicleCondition("");
    setVehicleType("");
    setFuelType("");
    setEnginePowerSlab("");
    setCngKitType("");
    setMotorUsageMode("");
    setAnnualMileageBand("");
    setParkingType("");
    setVehicleAge("");
    setIdvInr("");
    setRtoZone("");
    setPolicyCoverType("");
    setNcbPct("");
    setClaimLastYear(false);
    setFloodProne(false);
    setNeedsCpaOwnerDriver(false);
    setHasBankHypothecation(false);
    setWantsZeroDep(false);
    setWantsEngineProtect(false);
    setWantsEvBattery(false);
    setWantsRti(false);
    setWantsRsa(false);
    setWantsMotorConsumables(false);
    setWantsKeyTyreProtect(false);
    setWantsPassengerPa(false);
    // Travel
    setTravelRegion("");
    setTripType("");
    setTravellerProfile("");
    setVisaPurpose("");
    setTargetMedicalCoverUsd("");
    setTripDays("");
    setTravellersCount("");
    setYoungestTravellerAge("");
    setWantsPedTravel(false);
    setWantsAdventure(false);
    setWantsFlightDelay(false);
    setWantsGadgetCover(false);
    setWantsZeroDeductible(false);
    setWantsTripCancellation(false);
    setWantsHomeBurglary(false);
    // Home (BGR)
    setHomeCoverageProfile("");
    setPropertyType("");
    setConstructionClass("");
    setBuildingAgeBand("");
    setCompletionStatus("");
    setCarpetArea("");
    setRebuildValue("");
    setContentsValue("");
    setHomeTenure("");
    setFloodQuake(false);
    setWantsBurglary(false);
    setWantsAltStay(false);
    setHasHomeLoanHypothecation(false);
    setWantsApplianceBreakdown(false);
    setWantsValuableContentsAddon(false);
    // Valuables, Gadgets & Misc
    setAssetSubtype("");
    setJewelleryValue("");
    setJewelleryComposition("");
    setSingleHighestItemInr("");
    setStorageMode("");
    setHasValuationCert(false);
    setWornOutside(false);
    setIntlTravelJewel(false);
    setArtType("");
    setItemizedPiecesCount("");
    setPremisesOccupancy("");
    setSecurityLevel("");
    setWantsTransitExhibition(false);
    setWantsBurglaryAccidental(false);
    setDeviceType("");
    setDeviceAgeMonths("");
    setGadgetUsageMode("");
    setHasGstInvoice(false);
    setWantsLiquidAccidental(false);
    setWantsTheftOutside(false);
    setWantsPostWarrantyBreakdown(false);
    setCyberScope("");
    setCyberRiskFocus("");
    setLinkedAccountsBand("");
    setWantsUpiPhishing(false);
    setWantsIdentityLegal(false);
    setWantsSocialExtortion(false);
    setWantsMalwareBricking(false);
    setWantsCyberBullying(false);
    setWantsEcommerceFraud(false);
    setPetSpecies("");
    setPetAgeYears("");
    setPetBreedSize("");
    setPetMedicalHistory("");
    setPetOwnershipUse("");
    setPetVaccinated(false);
    setPetMicrochipped(false);
    setWantsPetOpd(false);
    setWantsPetLiability(false);
    setWantsPetMortality(false);
    setHobbyType("");
    setAssetAgeBand("");
    setHobbyUsageMode("");
    setHobbyStorageSecurity("");
    setWantsRiderLiability(false);
    // Feed & Results
    setFeedSearch("");
    setOnlyWithinBudget(false);
    setOnlyHighAsr(false);
    setOnlyLowComplaints(false);
    setSortBy("match");
    setResultsLimit(10);
    setExpandedBreakdownId(null);
    setResult(null);
    setShortlist([]);
    setFormError("");
  };

  const switchCategory = (nextCat: string) => {
    if (nextCat === prevCategoryRef.current) return;
    prevCategoryRef.current = nextCat;
    resetAllFields();
    setCategory(nextCat);
  };

  useEffect(() => {
    const qCat = searchParams?.get("category");
    if (qCat && CATEGORY_KEYS.includes(qCat as any) && qCat !== prevCategoryRef.current) {
      prevCategoryRef.current = qCat;
      resetAllFields();
      setCategory(qCat);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const togglePed = (key: string) => {
    if (key === "none") {
      setPeds((prev) => (prev.includes("none") ? [] : ["none"]));
      return;
    }
    setPeds((prev) => {
      const cleaned = prev.filter((x) => x !== "none");
      return cleaned.includes(key)
        ? cleaned.filter((x) => x !== key)
        : [...cleaned, key];
    });
  };

  const runMatch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError("");

    // Step 0: Require top-level profile / sub-asset selection on Home & Valuables first
    if (category === "home" && !homeCoverageProfile) {
      setFormError(
        lang === "hi"
          ? "कृपया पहले ऊपर दी गई 4 होम कवरेज श्रेणियों में से कोई एक चुनें।"
          : "Please choose one of the 4 Home Coverage Profiles above first."
      );
      return;
    }
    if (category === "jewellery" && !assetSubtype) {
      setFormError(
        lang === "hi"
          ? "कृपया पहले ऊपर दी गई 6 वस्तु / सुरक्षा श्रेणियों में से कोई एक चुनें।"
          : "Please choose one of the 6 Item / Protection Categories above first."
      );
      return;
    }

    // Helper to ensure NO dropdown is silently defaulted — every required select must be chosen explicitly
    const missingSelects: string[] = [];
    const reqSelect = (val: string, en: string, hi: string) => {
      if (!val) missingSelects.push(lang === "hi" ? hi : en);
    };

    if (category === "health") {
      reqSelect(healthGender, "Gender", "लिंग");
      reqSelect(buyerProfile, "Who Is This Plan For", "यह पॉलिसी किसके लिए है");
      reqSelect(cityTier, "IRDAI Hospital Pricing Zone", "IRDAI अस्पताल ज़ोन");
      reqSelect(occupationRisk, "Occupation Risk Class", "पेशा / जोखिम श्रेणी");
      reqSelect(roomPreference, "Hospital Room Preference", "अस्पताल रूम प्राथमिकता");
      reqSelect(alcoholUse, "Alcohol Use", "अल्कोहल सेवन");
      reqSelect(bmiCategory, "BMI Category", "BMI स्वास्थ्य श्रेणी");
    } else if (category === "term_life") {
      reqSelect(gender, "Gender", "लिंग");
      reqSelect(occupationClass, "Occupation Class", "पेशा श्रेणी");
      reqSelect(educationLevel, "Education Level", "शिक्षा स्तर");
      reqSelect(payoutMode, "Nominee Payout Mode", "नॉमिनी भुगतान तरीका");
      reqSelect(occupationHazard, "Occupation Hazard Level", "कार्य जोखिम स्तर");
      reqSelect(termAlcoholUse, "Alcohol Use", "अल्कोहल सेवन");
      reqSelect(familyMedicalHistory, "Family Medical History", "पारिवारिक मेडिकल इतिहास");
      reqSelect(premiumPaymentTerm, "Premium Payment Term", "प्रीमियम भुगतान अवधि");
    } else if (category === "motor") {
      reqSelect(vehicleCondition, "New Vehicle vs Renewal", "वाहन स्थिति");
      reqSelect(vehicleType, "Vehicle Class", "वाहन श्रेणी");
      if (vehicleType !== "ev") reqSelect(fuelType, "Fuel Type", "ईंधन प्रकार");
      reqSelect(rtoZone, "RTO Registration Zone", "RTO पंजीकरण ज़ोन");
      reqSelect(parkingType, "Overnight Parking", "पार्किंग प्रकार");
      reqSelect(policyCoverType, "Cover Type", "कवर प्रकार");
      reqSelect(enginePowerSlab, "Engine / Motor Power Slab", "इंजन / मोटर क्षमता स्लैब");
      if (vehicleType !== "ev") reqSelect(cngKitType, "CNG / LPG Bi-Fuel Kit", "CNG / LPG किट स्थिति");
      reqSelect(motorUsageMode, "Vehicle Usage Mode", "वाहन उपयोग प्रकार");
      reqSelect(annualMileageBand, "Annual Driving Distance", "वार्षिक ड्राइविंग दूरी");
    } else if (category === "travel") {
      reqSelect(travellerProfile, "Traveller Profile", "यात्री प्रोफ़ाइल");
      reqSelect(travelRegion, "Destination Region", "यात्रा गंतव्य क्षेत्र");
      reqSelect(targetMedicalCoverUsd, "Target Medical Cover", "लक्ष्य मेडिकल कवर");
      reqSelect(visaPurpose, "Visa / Trip Purpose", "वीज़ा / यात्रा उद्देश्य");
      reqSelect(tripType, "Trip Frequency", "यात्रा प्रकार");
    } else if (category === "home") {
      reqSelect(propertyType, "Property Type", "संपत्ति प्रकार");
      reqSelect(constructionClass, "Construction Class", "भवन निर्माण श्रेणी");
      reqSelect(buildingAgeBand, "Building Age", "भवन की आयु");
      reqSelect(completionStatus, "Completion Status", "निर्माण स्थिति");
      reqSelect(homeTenure, "BGR Tenure", "अवधि (वर्ष)");
    } else if (category === "jewellery") {
      if (assetSubtype === "jewellery_watches") {
        reqSelect(jewelleryComposition, "Asset Composition", "आभूषण / घड़ी प्रकार");
        reqSelect(storageMode, "Primary Storage / Wear Pattern", "उपयोग व भंडारण तरीका");
      } else if (assetSubtype === "art_antiques") {
        reqSelect(artType, "Valuable Item Type", "कलाकृति / संग्रह प्रकार");
        reqSelect(premisesOccupancy, "Premises Occupancy", "परिसर उपयोग स्थिति");
        reqSelect(securityLevel, "Home Security Level", "घर की सुरक्षा स्तर");
      } else if (assetSubtype === "gadgets_electronics") {
        reqSelect(deviceType, "Device Category", "उपकरण श्रेणी");
        reqSelect(deviceAgeMonths, "Device Age Since Purchase", "उपकरण की उम्र");
        reqSelect(gadgetUsageMode, "Usage Pattern", "उपयोग का प्रकार");
      } else if (assetSubtype === "personal_cyber") {
        reqSelect(cyberScope, "Coverage Scope", "कवरेज दायरा");
        reqSelect(cyberRiskFocus, "Primary Digital Risk Focus", "मुख्य डिजिटल जोखिम");
        reqSelect(linkedAccountsBand, "Linked Bank / Card / UPI Accounts", "लिंक बैंक / कार्ड / UPI खाते");
      } else if (assetSubtype === "pet") {
        reqSelect(petSpecies, "Pet Type", "पालतू पशु प्रकार");
        reqSelect(petBreedSize, "Breed Size", "नस्ल का आकार");
        reqSelect(petMedicalHistory, "Prior Medical / Surgery History", "पूर्व बीमारी / सर्जरी इतिहास");
        reqSelect(petOwnershipUse, "Ownership & Purpose", "स्वामित्व / उपयोग प्रकार");
      } else if (assetSubtype === "bicycle_hobby") {
        reqSelect(hobbyType, "Asset Type", "उपकरण / साइकिल प्रकार");
        reqSelect(assetAgeBand, "Asset Age", "उपकरण की उम्र");
        reqSelect(hobbyUsageMode, "Usage Context", "उपयोग का प्रकार");
        reqSelect(hobbyStorageSecurity, "Primary Storage & Lock Security", "भंडारण व ताला सुरक्षा");
      }
    }

    if (missingSelects.length > 0) {
      setFormError(
        lang === "hi"
          ? `कृपया नीचे दिए गए आवश्यक विकल्प चुनें: ${missingSelects.join(", ")}।`
          : `Please choose an option for: ${missingSelects.join(", ")}.`
      );
      return;
    }

    if (category === "health" && peds.length === 0) {
      setFormError(
        lang === "hi"
          ? "कृपया पुरानी स्वास्थ्य समस्याओं (PED) में 'कोई नहीं' या लागू होने वाली सभी स्थितियाँ चुनें।"
          : "Please select 'None' or all applicable Pre-Existing Health Conditions (IRDAI PED Disclosure)."
      );
      return;
    }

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
      const isSingleHealth =
        buyerProfile === "self_individual" || buyerProfile === "single_parent";
      const famNum =
        familySize.trim() === "" ? (isSingleHealth ? 1 : NaN) : Number(familySize);
      const corpLakhs = existingCorpLakhs.trim() === "" ? 0 : Number(existingCorpLakhs);
      const indLakhs = existingIndLakhs.trim() === "" ? 0 : Number(existingIndLakhs);
      const showEldestInput = !isSingleHealth;
      const parsedEldest =
        showEldestInput && eldestMemberAge.trim() !== "" ? Number(eldestMemberAge) : undefined;

      if (!Number.isFinite(ageNum) || ageNum < 18 || ageNum > 85) {
        setFormError(
          lang === "hi"
            ? "कृपया मुख्य आवेदक की आयु 18 से 85 वर्ष के बीच भरें।"
            : "Please enter Primary Applicant Age between 18 and 85 years."
        );
        return;
      }
      if (parsedEldest !== undefined) {
        if (!Number.isFinite(parsedEldest) || parsedEldest < 18 || parsedEldest > 90) {
          setFormError(
            lang === "hi"
              ? "सबसे बड़े कवर किए गए सदस्य की आयु 18 से 90 वर्ष के बीच होनी चाहिए।"
              : "Eldest covered member age must be between 18 and 90 years."
          );
          return;
        }
        if (parsedEldest < ageNum) {
          setFormError(
            lang === "hi"
              ? "सबसे बड़े सदस्य की आयु मुख्य आवेदक की आयु से कम नहीं हो सकती।"
              : "Eldest covered member age cannot be younger than Primary Applicant Age."
          );
          return;
        }
      }
      if (!Number.isFinite(famNum) || famNum < 1 || famNum > 8) {
        setFormError(
          lang === "hi"
            ? "कवर किए जाने वाले सदस्यों की संख्या 1 से 8 के बीच होनी चाहिए।"
            : "Please enter Members to Cover between 1 and 8."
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
        gender: healthGender,
        room_preference: roomPreference,
        age: Math.round(ageNum),
        ...(parsedEldest !== undefined ? { eldest_member_age: Math.round(parsedEldest) } : {}),
        family_size: Math.round(famNum),
        includes_siblings: includesSiblings || buyerProfile === "includes_siblings",
        covers_seniors_60plus:
          coversSeniors ||
          buyerProfile === "single_parent" ||
          buyerProfile === "both_parents" ||
          buyerProfile === "family_with_parents" ||
          (parsedEldest !== undefined && parsedEldest >= 60),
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
      const parsedTargetCr = targetCoverCrores.trim() !== "" ? Number(targetCoverCrores) : undefined;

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
      if (parsedTargetCr !== undefined && (!Number.isFinite(parsedTargetCr) || parsedTargetCr <= 0 || parsedTargetCr > 50)) {
        setFormError(
          lang === "hi"
            ? "वैकल्पिक लक्ष्य कवर राशि 0.1 से 50 ₹ करोड़ के बीच होनी चाहिए।"
            : "Optional target cover override must be between 0.1 and 50 ₹ Crores."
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
        occupation_hazard: occupationHazard,
        education_level: educationLevel,
        dependents_count: Math.round(depNum),
        existing_loans_inr: Math.round(loansNum),
        existing_life_cover_inr: Math.round(existingLifeNum),
        is_smoker: smokerTobacco,
        alcohol_use: termAlcoholUse,
        family_medical_history: familyMedicalHistory,
        has_health_history: hasHealthHistory,
        has_implants_or_stents: termHasImplants,
        cover_till_age: Math.round(tillAgeNum),
        premium_payment_term: premiumPaymentTerm,
        payout_mode: payoutMode,
        wants_mwp_act: wantsMwpAct,
        wants_special_exit_value: wantsSpecialExitValue,
        wants_ci_rider: wantsCiRider,
        wants_adb_rider: wantsAdbRider,
        wants_waiver_of_premium: wantsWopRider,
        ...(parsedTargetCr !== undefined ? { target_cover_crores: parsedTargetCr } : {}),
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
        engine_power_slab: enginePowerSlab,
        cng_kit_type: vehicleType === "ev" ? "none" : cngKitType,
        usage_mode: motorUsageMode,
        annual_mileage_band: annualMileageBand,
        is_new_vehicle: isNewVehicle,
        parking_type: parkingType,
        vehicle_age_years: vAge,
        idv_inr: Math.round(idvNum),
        rto_zone: rtoZone,
        policy_cover_type: policyCoverType,
        ncb_pct: Math.round(ncbVal),
        claim_made_last_year: isNewVehicle ? false : claimLastYear,
        needs_cpa_owner_driver: needsCpaOwnerDriver,
        has_bank_hypothecation: hasBankHypothecation,
        flood_prone_city: floodProne,
        wants_zero_dep: wantsZeroDep,
        wants_engine_protect: wantsEngineProtect,
        wants_ev_battery_protect: wantsEvBattery || vehicleType === "ev",
        wants_rti: wantsRti,
        wants_rsa: wantsRsa,
        wants_consumables: wantsMotorConsumables,
        wants_key_tyre_protect: wantsKeyTyreProtect,
        wants_passenger_pa: wantsPassengerPa,
      };
    } else if (category === "travel") {
      const ageNum = Number(age);
      const daysNum = Number(tripDays);
      const isSinglePersonTravel =
        travellerProfile === "individual" || travellerProfile === "student_abroad";
      const countNum = isSinglePersonTravel
        ? 1
        : travellersCount.trim() === ""
        ? NaN
        : Number(travellersCount);
      const parsedYoungest =
        !isSinglePersonTravel && youngestTravellerAge.trim() !== ""
          ? Number(youngestTravellerAge)
          : undefined;
      if (!Number.isFinite(ageNum) || ageNum < 1 || ageNum > 85) {
        setFormError(
          lang === "hi"
            ? "यात्री की आयु 1 से 85 वर्ष के बीच होनी चाहिए।"
            : isSinglePersonTravel
            ? "Please enter Traveller Age between 1 and 85 years."
            : "Please enter Eldest Traveller Age between 1 and 85 years."
        );
        return;
      }
      if (parsedYoungest !== undefined) {
        if (!Number.isFinite(parsedYoungest) || parsedYoungest < 1 || parsedYoungest > 85) {
          setFormError(
            lang === "hi"
              ? "सबसे छोटे यात्री की आयु 1 से 85 वर्ष के बीच होनी चाहिए।"
              : "Youngest traveller age must be between 1 and 85 years."
          );
          return;
        }
        if (parsedYoungest > ageNum) {
          setFormError(
            lang === "hi"
              ? "सबसे छोटे यात्री की आयु सबसे बड़े यात्री की आयु से अधिक नहीं हो सकती।"
              : "Youngest traveller age cannot exceed Eldest Traveller Age."
          );
          return;
        }
      }
      if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 365) {
        setFormError(
          lang === "hi"
            ? "यात्रा की अवधि 1 से 365 दिन के बीच होनी चाहिए।"
            : "Please enter Trip Duration between 1 and 365 days."
        );
        return;
      }
      if (!Number.isFinite(countNum) || countNum < 1 || countNum > 15) {
        setFormError(
          lang === "hi"
            ? "यात्रियों की संख्या 1 से 15 के बीच होनी चाहिए।"
            : "Please enter Number of Travellers between 1 and 15."
        );
        return;
      }
      payload = {
        ...payload,
        destination_region: travelRegion,
        trip_type: travellerProfile === "student_abroad" ? "student_abroad" : tripType,
        traveller_profile: travellerProfile,
        visa_purpose: visaPurpose,
        target_medical_cover_usd: targetMedicalCoverUsd,
        trip_days: Math.round(daysNum),
        traveller_age: Math.round(ageNum),
        ...(parsedYoungest !== undefined ? { youngest_traveller_age: Math.round(parsedYoungest) } : {}),
        travellers_count: Math.round(countNum),
        wants_ped_cover: wantsPedTravel || travellerProfile === "senior_parent",
        wants_adventure_sports: wantsAdventure,
        wants_flight_delay_cover: wantsFlightDelay,
        wants_gadget_baggage_cover: wantsGadgetCover,
        wants_zero_deductible: wantsZeroDeductible,
        wants_trip_cancellation: wantsTripCancellation,
        wants_home_burglary_cover: wantsHomeBurglary,
      };
    } else if (category === "home") {
      const isTenant = homeCoverageProfile === "tenant_contents";
      const rebNum = isTenant ? 0 : rebuildValue.trim() === "" ? 0 : Number(rebuildValue);
      const contNum = contentsValue.trim() === "" ? 0 : Number(contentsValue);
      const areaNum = carpetArea.trim() === "" ? 1200 : Number(carpetArea);
      if (isTenant) {
        if (!Number.isFinite(contNum) || contNum <= 0 || areaNum <= 0) {
          setFormError(
            lang === "hi"
              ? "किरायेदार (केवल सामान) कवर के लिए कृपया घरेलू सामान का मूल्य ₹0 से अधिक भरें।"
              : "For Tenant / Contents-Only cover, please enter a positive Household Contents Value (greater than ₹0)."
          );
          return;
        }
      } else if ((rebNum <= 0 && contNum <= 0) || rebNum < 0 || contNum < 0 || areaNum <= 0) {
        setFormError(
          lang === "hi"
            ? "कृपया घर निर्माण मूल्य और/या सामान का मूल्य ₹0 से अधिक भरें (कोई ऋणात्मक संख्या नहीं)।"
            : "Please enter a positive Building Rebuilding Value and/or Contents Value (no negative numbers)."
        );
        return;
      }
      payload = {
        ...payload,
        home_coverage_profile: homeCoverageProfile,
        ownership: isTenant ? "renter" : "owner",
        property_type: propertyType,
        construction_class: constructionClass,
        building_age_band: buildingAgeBand,
        completion_status: completionStatus,
        carpet_area_sqft: Math.round(areaNum),
        rebuild_value_inr: isTenant ? 0 : Math.round(rebNum),
        contents_value_inr: Math.round(contNum),
        tenure_years: Number(homeTenure),
        flood_or_quake_zone: floodQuake,
        wants_burglary_cover: wantsBurglary,
        wants_alternate_accommodation: wantsAltStay,
        has_home_loan_hypothecation:
          hasHomeLoanHypothecation || homeCoverageProfile === "home_loan_property",
        wants_appliance_breakdown: wantsApplianceBreakdown,
        wants_valuable_contents_addon: wantsValuableContentsAddon,
      };
    } else if (category === "jewellery" && assetSubtype) {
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

    setExpandedBreakdownId(null);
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
      parts.push(`${healthGender} | ${buyerProfile.replace(/_/g, " ")}`);
      if (eldestMemberAge) parts.push(`Eldest ${eldestMemberAge}y`);
      if (familySize) parts.push(`${familySize} member(s)`);
      parts.push(cityTier.replace("_", " ").toUpperCase());
      if (sumInsuredLakhs) parts.push(`Cover Rs. ${sumInsuredLakhs}L`);
      if (peds.length > 0 && !peds.includes("none")) parts.push(`PEDs: ${peds.join(", ")}`);
    } else if (category === "term_life") {
      parts.push(`${gender} | ${occupationClass.replace(/_/g, " ")}`);
      if (annualIncome) parts.push(`Income Rs. ${Number(annualIncome).toLocaleString("en-IN")}/yr`);
      else if (householdIncome) parts.push(`Household Rs. ${Number(householdIncome).toLocaleString("en-IN")}/yr`);
      if (targetCoverCrores) parts.push(`Target Rs. ${targetCoverCrores} Cr`);
      if (dependents) parts.push(`${dependents} dependent(s)`);
      if (coverTillAge) parts.push(`Cover till age ${coverTillAge}`);
      if (premiumPaymentTerm === "limited_pay_10_15yr") parts.push("Limited Pay");
      if (wantsMwpAct) parts.push("MWP Act Sec.6");
    } else if (category === "motor") {
      parts.push(`${vehicleType.toUpperCase()} (${fuelType.toUpperCase()})`);
      if (idvInr) parts.push(`IDV Rs. ${Number(idvInr).toLocaleString("en-IN")}`);
      parts.push(isNewVehicle ? "New vehicle (0% NCB)" : `NCB ${ncbPct || 0}%`);
      if (annualMileageBand === "under_5000km") parts.push("PAYD <5k km/yr");
    } else if (category === "travel") {
      parts.push(travelRegion.replace(/_/g, " ").toUpperCase());
      parts.push(travellerProfile.replace(/_/g, " "));
      if (tripDays) parts.push(`${tripDays} days`);
      if (travellerProfile === "individual" || travellerProfile === "student_abroad") {
        parts.push("1 traveller (Solo)");
      } else if (travellersCount) {
        parts.push(
          `${travellersCount} travellers${youngestTravellerAge ? ` (ages ${youngestTravellerAge}-${age})` : ""}`
        );
      }
      parts.push(targetMedicalCoverUsd.replace(/_/g, " ").toUpperCase());
    } else if (category === "home") {
      const hMeta = HOME_COVERAGE_PROFILES.find((h) => h.key === homeCoverageProfile);
      if (hMeta) parts.push(hMeta.label);
      parts.push(`${propertyType} | ${constructionClass.replace(/_/g, " ").toUpperCase()}`);
      if (homeCoverageProfile !== "tenant_contents" && rebuildValue) {
        parts.push(`Rebuild Rs. ${Number(rebuildValue).toLocaleString("en-IN")}`);
      }
      if (contentsValue) parts.push(`Contents Rs. ${Number(contentsValue).toLocaleString("en-IN")}`);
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
      category === "jewellery" && assetSubtype ? assetSubtype : undefined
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
                onClick={() => switchCategory(item.key)}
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

        {/* Home (BGR): Top 4-Profile IRDAI Coverage Selector */}
        {category === "home" && (
          <div className="mb-5 rounded-2xl border border-hairline bg-elevated/60 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="editorial-eyebrow text-sage">
                {lang === "hi"
                  ? "आप किस प्रकार का होम कवरेज चाहते हैं? *"
                  : "Which Home Coverage Profile Applies to You? *"}
              </span>
              <span className="font-mono text-[10.5px] text-subtle">
                {lang === "hi"
                  ? "IRDAI भारत गृह रक्षा (BGR) 4 मानक श्रेणियाँ"
                  : "4 IRDAI Bharat Griha Raksha Profiles"}
              </span>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {HOME_COVERAGE_PROFILES.map((prof) => {
                const ProfIcon = prof.icon;
                const active = homeCoverageProfile === prof.key;
                return (
                  <button
                    key={prof.key}
                    type="button"
                    onClick={() => {
                      setHomeCoverageProfile(prof.key);
                      if (prof.key === "tenant_contents") {
                        setRebuildValue("");
                      }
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
                    <ProfIcon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold leading-snug">
                        {lang === "hi" ? prof.labelHi : prof.label}
                      </div>
                      <div
                        className={`mt-0.5 text-[10.5px] leading-tight ${
                          active ? "text-[rgb(var(--accent-sage-ink))]/80" : "text-muted"
                        }`}
                      >
                        {lang === "hi" ? prof.basisHi : prof.basis}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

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

        {((category === "home" && !homeCoverageProfile) ||
          (category === "jewellery" && !assetSubtype)) && (
          <div className="mb-2 rounded-2xl border border-dashed border-sage/35 bg-sage/[0.04] px-4 py-5 text-center">
            <p className="text-xs font-semibold text-ink">
              {category === "home"
                ? lang === "hi"
                  ? "चरण 1: अपने घर के लिए ऊपर दी गई 4 कवरेज श्रेणियों में से एक चुनें।"
                  : "Step 1: Choose one of the 4 Home Coverage Profiles above to open the exact IRDAI input fields."
                : lang === "hi"
                ? "चरण 1: बीमा करवाने के लिए ऊपर दी गई 6 श्रेणियों में से कोई एक चुनें।"
                : "Step 1: Choose one of the 6 Asset / Protection Categories above to open the exact IRDAI input fields."}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              {lang === "hi"
                ? "कोई भी विकल्प पहले से चुना हुआ नहीं है — आपका चयन तय करता है कि कौन से IRDAI फ़ील्ड और चेकलिस्ट लागू होंगे।"
                : "Nothing is pre-selected — your choice loads only the exact IRDAI underwriting fields and optional add-ons that apply."}
            </p>
          </div>
        )}

        {!(
          (category === "home" && !homeCoverageProfile) ||
          (category === "jewellery" && !assetSubtype)
        ) && (
        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {/* Optional Local-Only Full Name for PDF Header */}
          <div className="form-field">
            <label className="editorial-eyebrow">
              {lang === "hi" ? "आपका पूरा नाम" : "Your Full Name"}
            </label>
            <input
              type="text"
              value={localPdfLabel}
              onChange={(e) => setLocalPdfLabel(e.target.value)}
              placeholder={
                lang === "hi"
                  ? "जैसे राजेश शर्मा (वैकल्पिक — केवल आपके डिवाइस पर)"
                  : "e.g. Rajesh Sharma (Optional — stays on your device)"
              }
              className="field-input"
            />
          </div>

          {/* Age (Health / Term / Travel) */}
          {(category === "health" || category === "term_life" || category === "travel") && (
            <div className="form-field">
              <label className="editorial-eyebrow">
                {category === "travel"
                  ? travellerProfile === "individual" || travellerProfile === "student_abroad"
                    ? lang === "hi"
                      ? "यात्री की आयु *"
                      : "Traveller Age *"
                    : lang === "hi"
                    ? "सबसे बड़े यात्री की आयु *"
                    : "Eldest Traveller Age *"
                  : lang === "hi"
                  ? "मुख्य आवेदक की आयु *"
                  : "Primary Applicant Age *"}
              </label>
              <input
                type="number"
                min={category === "travel" ? 1 : 18}
                max={category === "term_life" ? 65 : 85}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 32"
                className="field-input font-mono"
              />
            </div>
          )}

          {/* HEALTH FIELDS — Authentic IRDAI Zones + Gender + Full Household Profiles + Eldest Age + Siblings */}
          {category === "health" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लिंग (IRDAI प्रकटीकरण) *" : "Gender *"}
                  <InfoTip
                    label={lang === "hi" ? "हेल्थ बीमा में लिंग का नियम" : "Gender in Indian Health Plans"}
                    body={
                      lang === "hi"
                        ? "IRDAI नियमों के अनुसार भारत में सामान्य हेल्थ प्रीमियम लिंग-तटस्थ (gender-neutral) होते हैं, लेकिन मातृत्व और महिला वेलनेस लाभों के लिए लिंग दर्ज किया जाता है।"
                        : "Indian base health insurance premiums are gender-neutral under IRDAI norms, while gender helps tailor maternity, women's wellness, and preventive screening checks."
                    }
                  />
                </label>
                <select
                  value={healthGender}
                  onChange={(e) => setHealthGender(e.target.value)}
                  className={`field-input ${!healthGender ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="male">{lang === "hi" ? "पुरुष" : "Male"}</option>
                  <option value="female">{lang === "hi" ? "महिला" : "Female"}</option>
                  <option value="other">{lang === "hi" ? "अन्य" : "Other"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यह पॉलिसी किसके लिए है? *" : "Who Is This Plan For? *"}
                  <InfoTip
                    label={lang === "hi" ? "परिवार, माता-पिता व भाई-बहन नियम" : "Family, Parents & Siblings Rules"}
                    body={
                      lang === "hi"
                        ? "फैमिली फ्लोटर में स्वयं, जीवनसाथी और 25 वर्ष तक के अविवाहित बच्चे आते हैं। 60+ माता-पिता के लिए अलग पॉलिसी सस्ती पड़ती है, और भाई-बहन के लिए अलग व्यक्तिगत पॉलिसी आवश्यक होती है।"
                        : "Standard Indian family floaters cover Self, Spouse & dependent children (up to age 25). Keep 60+ parents on a separate policy to avoid senior pricing on young earners. Siblings are excluded from standard nuclear floaters and need an Individual policy."
                    }
                    example={
                      lang === "hi"
                        ? "माता-पिता के लिए किसी व्यक्तिगत आय (income) की ज़रूरत नहीं होती।"
                        : "Parents, homemakers & retirees need ₹0 personal income for Health Insurance."
                    }
                  />
                </label>
                <select
                  value={buyerProfile}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBuyerProfile(val);
                    if (val === "self_individual" || val === "single_parent") {
                      setFamilySize("1");
                      setEldestMemberAge("");
                    }
                  }}
                  className={`field-input ${!buyerProfile ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="self_individual">
                    {lang === "hi" ? "अकेला व्यक्ति (केवल स्वयं)" : "Single Person (Self Only)"}
                  </option>
                  <option value="married_couple">
                    {lang === "hi" ? "विवाहित दंपति (स्वयं + जीवनसाथी)" : "Married Couple (Self + Spouse)"}
                  </option>
                  <option value="nuclear_family">
                    {lang === "hi" ? "पूरा परिवार (पति + पत्नी + बच्चे)" : "Full Family (Self + Spouse + Children)"}
                  </option>
                  <option value="parent_with_child">
                    {lang === "hi" ? "सिंगल पैरेंट + बच्चे" : "Single Parent + Child(ren)"}
                  </option>
                  <option value="single_parent">
                    {lang === "hi" ? "एक अभिभावक (माता या पिता — आय आवश्यक नहीं)" : "One Parent (Mother or Father)"}
                  </option>
                  <option value="both_parents">
                    {lang === "hi" ? "दोनों माता-पिता (माता व पिता)" : "Both Parents (Mother & Father)"}
                  </option>
                  <option value="family_with_parents">
                    {lang === "hi" ? "संयुक्त परिवार (स्वयं + पत्नी/बच्चे + माता-पिता)" : "Multi-Gen (Self + Family + Parents)"}
                  </option>
                  <option value="includes_siblings">
                    {lang === "hi" ? "स्वयं + आश्रित भाई-बहन (IRDAI नियम जांच)" : "Self + Dependent Sibling(s) (IRDAI Check)"}
                  </option>
                </select>
              </div>
              {Boolean(buyerProfile) && buyerProfile !== "self_individual" && buyerProfile !== "single_parent" && (
                <div className="form-field">
                  <label className="editorial-eyebrow">
                    {lang === "hi" ? "सबसे बड़े सदस्य की आयु" : "Eldest Covered Member Age"}
                    <InfoTip
                      label={lang === "hi" ? "फैमिली फ्लोटर प्रीमियम नियम" : "Why Eldest Age Drives Floater Cost"}
                      body={
                        lang === "hi"
                          ? "भारतीय फैमिली फ्लोटर पॉलिसी में पूरे परिवार का प्रीमियम सबसे उम्रदराज़ सदस्य की आयु के आधार पर तय होता है।"
                          : "Indian family floaters price the ENTIRE policy on the eldest insured member's age band. Leave blank if you are the eldest member."
                      }
                    />
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={90}
                    value={eldestMemberAge}
                    onChange={(e) => setEldestMemberAge(e.target.value)}
                    placeholder={lang === "hi" ? "वैकल्पिक (जैसे 62)" : "Optional (e.g. 62)"}
                    className="field-input font-mono"
                  />
                </div>
              )}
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
                  {lang === "hi" ? "IRDAI शहर / अस्पताल ज़ोन *" : "IRDAI Hospital Pricing Zone *"}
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
                  className={`field-input ${!cityTier ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "पेशा / जोखिम श्रेणी *" : "Occupation Risk Class *"}
                </label>
                <select
                  value={occupationRisk}
                  onChange={(e) => setOccupationRisk(e.target.value)}
                  className={`field-input ${!occupationRisk ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "अस्पताल रूम प्राथमिकता *" : "Hospital Room Preference *"}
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
                  className={`field-input ${!roomPreference ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "अल्कोहल सेवन (IRDAI प्रकटीकरण) *" : "Alcohol Use (IRDAI Disclosure) *"}
                </label>
                <select
                  value={alcoholUse}
                  onChange={(e) => setAlcoholUse(e.target.value)}
                  className={`field-input ${!alcoholUse ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="none">{lang === "hi" ? "नहीं" : "None"}</option>
                  <option value="occasional">
                    {lang === "hi" ? "कभी-कभार (सामाजिक)" : "Occasional / Social"}
                  </option>
                  <option value="regular">{lang === "hi" ? "नियमित" : "Regular"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "BMI स्वास्थ्य श्रेणी *" : "BMI Category *"}
                </label>
                <select
                  value={bmiCategory}
                  onChange={(e) => setBmiCategory(e.target.value)}
                  className={`field-input ${!bmiCategory ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "लिंग (मृत्यु दर तालिका) *" : "Gender (Mortality Table) *"}
                  <InfoTip
                    label={lang === "hi" ? "टर्म बीमा में लिंग का असर" : "Why Gender Affects Term Premium"}
                    body={
                      lang === "hi"
                        ? "भारतीय मृत्यु दर आंकड़ों (IALM) के अनुसार महिलाओं की औसत आयु अधिक होती है, इसलिए महिला आवेदकों को टर्म लाइफ प्रीमियम में 10%–15% छूट मिलती है।"
                        : "Under Indian actuarial mortality tables (IALM), women have higher average life expectancy and receive 10%–15% lower pure term life premiums."
                    }
                  />
                </label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className={`field-input ${!gender ? "text-muted" : ""}`}>
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "पेशा श्रेणी *" : "Occupation Class *"}
                </label>
                <select
                  value={occupationClass}
                  onChange={(e) => setOccupationClass(e.target.value)}
                  className={`field-input ${!occupationClass ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "शिक्षा स्तर *" : "Education Level *"}
                  <InfoTip
                    label={lang === "hi" ? "शिक्षा व पात्रता नियम" : "Why Education Matters in Term Plans"}
                    body={
                      lang === "hi"
                        ? "कई निजी कंपनियाँ ₹1 करोड़+ टर्म कवर के लिए स्नातक डिग्री या 3-वर्षीय ITR माँगती हैं। यदि पात्रता सीमित हो, तो IRDAI सरल जीवन बीमा (₹25L तक) सबके लिए उपलब्ध है।"
                        : "Many private ₹1 Cr+ pure term plans require a graduate degree or 3-year ITR. If restricted, IRDAI's standardized Saral Jeevan Bima guarantees universal eligibility up to ₹25L."
                    }
                  />
                </label>
                <select
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  className={`field-input ${!educationLevel ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  <InfoTip
                    label={lang === "hi" ? "आर्थिक आश्रित कौन होते हैं?" : "Who Counts as a Dependent?"}
                    body={
                      lang === "hi"
                        ? "वे सभी परिवार के सदस्य (जीवनसाथी, बच्चे, माता-पिता) जो रोज़मर्रा के खर्च के लिए आपकी आय पर निर्भर हैं।"
                        : "Family members (spouse, children, retired parents) who rely on your income for daily living expenses, education, or medical bills."
                    }
                  />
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
                  <InfoTip
                    label={lang === "hi" ? "लोन जोड़ना क्यों ज़रूरी है?" : "Why Include Existing Loans?"}
                    body={
                      lang === "hi"
                        ? "होम लोन, कार लोन या बिज़नेस लोन को टर्म कवर में जोड़ने से अनहोनी की स्थिति में परिवार पर कर्ज का बोझ नहीं आता।"
                        : "Adding your home loan, education loan, or business debt ensures your term payout clears all liabilities first so your family stays debt-free."
                    }
                  />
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
                  <InfoTip
                    label={lang === "hi" ? "मौजूदा जीवन बीमा प्रकटीकरण" : "Disclosing Existing Life Cover"}
                    body={
                      lang === "hi"
                        ? "अपनी पहले से चल रही किसी भी टर्म या LIC पॉलिसी की कवर राशि यहाँ लिखें—सुप्रीम कोर्ट के अनुसार पुरानी पॉलिसी छिपाने पर क्लेम रिजेक्ट हो सकता है।"
                        : "Enter the sum assured of any existing personal term or LIC policies. We subtract it from your target need—and truthful disclosure is legally mandatory under SC Rekhaben Rathod."
                    }
                  />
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
                  {lang === "hi" ? "नॉमिनी भुगतान तरीका *" : "Nominee Payout Mode *"}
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
                  className={`field-input ${!payoutMode ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="lump_sum">{lang === "hi" ? "100% एकमुश्त" : "100% Lump Sum"}</option>
                  <option value="monthly_income">
                    {lang === "hi" ? "मासिक आय रूप में" : "Monthly Income Stream"}
                  </option>
                  <option value="combo">
                    {lang === "hi" ? "एकमुश्त + मासिक आय" : "Lump Sum + Monthly Income"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कार्य जोखिम स्तर *" : "Occupation Hazard Level *"}
                  <InfoTip
                    label={lang === "hi" ? "कार्य जोखिम अंडरराइटिंग" : "Occupation Hazard Loading"}
                    body={
                      lang === "hi"
                        ? "खनन, एविएशन, रसायन, ऑफशोर या उच्च-ऊँचाई निर्माण जैसे कार्यों में अलग अंडरराइटिंग लागू होती है। सही विवरण देने से क्लेम सुरक्षित रहता है।"
                        : "Roles in mining, aviation crew, offshore/oil, chemical plants, high-rise construction, or defence attract specific occupational underwriting or ADB limits — declare accurately."
                    }
                  />
                </label>
                <select
                  value={occupationHazard}
                  onChange={(e) => setOccupationHazard(e.target.value)}
                  className={`field-input ${!occupationHazard ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="standard_desk">
                    {lang === "hi" ? "सामान्य ऑफ़िस / कम जोखिम" : "Standard Desk / Low Risk"}
                  </option>
                  <option value="field_travel">
                    {lang === "hi" ? "फ़ील्ड कार्य / नियमित यात्रा" : "Field Work / Frequent Travel"}
                  </option>
                  <option value="hazardous_high_risk">
                    {lang === "hi" ? "उच्च जोखिम (खनन / एविएशन / ऑफशोर / रक्षा)" : "High-Risk (Mining / Aviation / Offshore / Defence)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अल्कोहल सेवन (IRDAI प्रकटीकरण) *" : "Alcohol Use (IRDAI Disclosure) *"}
                </label>
                <select
                  value={termAlcoholUse}
                  onChange={(e) => setTermAlcoholUse(e.target.value)}
                  className={`field-input ${!termAlcoholUse ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="none">{lang === "hi" ? "नहीं" : "None"}</option>
                  <option value="occasional">{lang === "hi" ? "कभी-कभार (सामाजिक)" : "Occasional / Social"}</option>
                  <option value="regular">{lang === "hi" ? "नियमित" : "Regular"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पारिवारिक मेडिकल इतिहास *" : "Family Medical History *"}
                  <InfoTip
                    label={lang === "hi" ? "आनुवंशिक बीमारी प्रकटीकरण" : "Hereditary History Rule"}
                    body={
                      lang === "hi"
                        ? "यदि माता-पिता या भाई-बहन को 55–60 की आयु से पहले हृदय रोग, स्ट्रोक या कैंसर हुआ है, तो प्रस्ताव फॉर्म में अवश्य बताएं।"
                        : "Indian term underwriters ask if parents or siblings had heart attack, stroke, or cancer before age 55–60. Truthful disclosure prevents Section 45 claim disputes."
                    }
                  />
                </label>
                <select
                  value={familyMedicalHistory}
                  onChange={(e) => setFamilyMedicalHistory(e.target.value)}
                  className={`field-input ${!familyMedicalHistory ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="none">{lang === "hi" ? "कोई गंभीर इतिहास नहीं" : "None / Healthy Parents & Siblings"}</option>
                  <option value="lifestyle_diabetes_bp">
                    {lang === "hi" ? "मधुमेह / उच्च रक्तचाप (BP)" : "Diabetes / Hypertension Only"}
                  </option>
                  <option value="early_cardiac_cancer">
                    {lang === "hi" ? "हृदय रोग / स्ट्रोक / कैंसर (< 60 आयु)" : "Early Cardiac / Stroke / Cancer (< 60 yrs)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "प्रीमियम भुगतान अवधि (PPT) *" : "Premium Payment Term (PPT) *"}
                  <InfoTip
                    label={lang === "hi" ? "रेगुलर पे बनाम लिमिटेड पे" : "Regular Pay vs Limited Pay"}
                    body={
                      lang === "hi"
                        ? "रेगुलर पे में हर वर्ष कम प्रीमियम जाता है और मुद्रास्फीति से लाभ मिलता है। लिमिटेड पे (10–15 वर्ष) में सालाना राशि 35–45% अधिक होती है।"
                        : "Regular Pay spreads payments across the full policy term (lowest annual cost & inflation-smart). Limited Pay (10–15 yrs) finishes early but increases annual outflow by ~35%–45%."
                    }
                  />
                </label>
                <select
                  value={premiumPaymentTerm}
                  onChange={(e) => setPremiumPaymentTerm(e.target.value)}
                  className={`field-input ${!premiumPaymentTerm ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="regular_pay">
                    {lang === "hi" ? "रेगुलर पे (पूरी अवधि — सबसे किफ़ायती)" : "Regular Pay (Full Term — Best Value)"}
                  </option>
                  <option value="limited_pay_10_15yr">
                    {lang === "hi" ? "लिमिटेड पे (10–15 वर्ष में पूर्ण भुगतान)" : "Limited Pay (Finish in 10–15 Yrs)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वैकल्पिक लक्ष्य कवर (₹ करोड़)" : "Target Cover Override (₹ Cr)"}
                  <InfoTip
                    label={lang === "hi" ? "लक्ष्य कवर कैसे तय होता है" : "Auto HLV vs Custom Cover"}
                    body={
                      lang === "hi"
                        ? "खाली छोड़ने पर हम स्वतः 12× वार्षिक आय + लोन − मौजूदा कवर से कवर निकालते हैं। यदि आप कोई निश्चित राशि (जैसे 1.5 करोड़) चाहते हैं तो यहाँ भरें।"
                        : "Leave blank to auto-calculate IRDAI Human Life Value (12× income + loans − existing cover), or enter a custom target like 1.5 for ₹1.5 Crores."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={0.1}
                  max={50}
                  step="any"
                  value={targetCoverCrores}
                  onChange={(e) => setTargetCoverCrores(e.target.value)}
                  placeholder={lang === "hi" ? "वैकल्पिक (जैसे 1.5)" : "Auto (or e.g. 1.5)"}
                  className="field-input font-mono"
                />
              </div>
            </>
          )}

          {/* MOTOR & EV FIELDS */}
          {category === "motor" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वाहन स्थिति (नया / रिन्यूअल) *" : "New Vehicle vs Renewal *"}
                  <InfoTip
                    label={lang === "hi" ? "नया वाहन बनाम रिन्यूअल" : "Brand-New Car / Bike"}
                    body={
                      lang === "hi"
                        ? "नए वाहन में NCB हमेशा 0% होता है और पहले 3 साल के लिए Return to Invoice (RTI) + Zero-Dep सबसे ज़रूरी हैं।"
                        : "Buying a brand-new car or bike? Select 'Brand-New Vehicle' — NCB automatically sets to 0% and you can tick Return-to-Invoice (RTI) & Zero-Dep below."
                    }
                  />
                </label>
                <select
                  value={vehicleCondition}
                  onChange={(e) => {
                    const val = e.target.value;
                    setVehicleCondition(val);
                    if (val === "new") {
                      setVehicleAge("0");
                      setNcbPct("0");
                      setClaimLastYear(false);
                    }
                  }}
                  className={`field-input ${!vehicleCondition ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "वाहन श्रेणी *" : "Vehicle Class *"}
                </label>
                <select
                  value={vehicleType}
                  onChange={(e) => {
                    const nextV = e.target.value;
                    setVehicleType(nextV);
                    if (nextV === "ev") {
                      setFuelType("ev");
                      setCngKitType("none");
                    } else if (fuelType === "ev") {
                      setFuelType("");
                      setCngKitType("");
                    }
                  }}
                  className={`field-input ${!vehicleType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="car">{lang === "hi" ? "निजी कार" : "Private Car"}</option>
                  <option value="ev">{lang === "hi" ? "इलेक्ट्रिक वाहन (EV)" : "Electric Vehicle (EV)"}</option>
                  <option value="two_wheeler">
                    {lang === "hi" ? "टू-व्हीलर / स्कूटर" : "Two-Wheeler / Scooter"}
                  </option>
                </select>
              </div>
              {vehicleType !== "ev" && (
                <div className="form-field">
                  <label className="editorial-eyebrow">
                    {lang === "hi" ? "ईंधन प्रकार *" : "Fuel Type *"}
                  </label>
                  <select
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                    className={`field-input ${!fuelType ? "text-muted" : ""}`}
                  >
                    <option value="" disabled>{selectPlaceholder}</option>
                    <option value="petrol">{lang === "hi" ? "पेट्रोल" : "Petrol"}</option>
                    <option value="diesel">{lang === "hi" ? "डीज़ल" : "Diesel"}</option>
                    <option value="cng">CNG / Hybrid</option>
                    <option value="ev">{lang === "hi" ? "इलेक्ट्रिक (EV)" : "Electric (EV)"}</option>
                  </select>
                </div>
              )}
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
                  <InfoTip
                    label={lang === "hi" ? "वाहन आयु और Zero-Dep / RTI नियम" : "Vehicle Age & Add-On Eligibility"}
                    body={
                      lang === "hi"
                        ? "0–3 वर्ष पुराने वाहनों को Return-to-Invoice (RTI) मिलता है और अधिकांश कंपनियाँ 5–7 वर्ष तक Zero-Depreciation देती हैं।"
                        : "Vehicles aged 0–3 years qualify for Return-to-Invoice (RTI), and most Indian insurers offer Zero-Depreciation up to 5–7 years of vehicle age."
                    }
                  />
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step="any"
                  disabled={isNewVehicle}
                  value={isNewVehicle ? "0" : vehicleAge}
                  onChange={(e) => setVehicleAge(e.target.value)}
                  placeholder={isNewVehicle ? (lang === "hi" ? "0 (नया)" : "0 (New)") : "e.g. 2"}
                  className="field-input font-mono disabled:opacity-60"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "RTO पंजीकरण ज़ोन *" : "RTO Registration Zone *"}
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
                  className={`field-input ${!rtoZone ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "पार्किंग प्रकार *" : "Overnight Parking *"}
                </label>
                <select
                  value={parkingType}
                  onChange={(e) => setParkingType(e.target.value)}
                  className={`field-input ${!parkingType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "कवर प्रकार *" : "Cover Type *"}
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
                  className={`field-input ${!policyCoverType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="comprehensive">
                    {lang === "hi" ? "कॉम्प्रिहेंसिव (ओन डैमेज + थर्ड-पार्टी)" : "Comprehensive (OD + TP)"}
                  </option>
                  <option value="own_damage_only">
                    {lang === "hi" ? "केवल ओन डैमेज (Standalone OD)" : "Standalone Own Damage (OD)"}
                  </option>
                  <option value="third_party_only">
                    {lang === "hi" ? "केवल थर्ड-पार्टी (अनिवार्य कानूनी)" : "Third-Party Only (Statutory)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {vehicleType === "ev"
                    ? lang === "hi"
                      ? "EV मोटर पावर स्लैब (kW) *"
                      : "EV Motor Power (IRDAI TP Slab) *"
                    : lang === "hi"
                    ? "इंजन क्षमता स्लैब (cc) *"
                    : "Engine Capacity (IRDAI TP Slab) *"}
                  <InfoTip
                    label={lang === "hi" ? "IRDAI थर्ड-पार्टी स्लैब" : "IRDAI Statutory TP Tariff Slabs"}
                    body={
                      lang === "hi"
                        ? "भारत में अनिवार्य थर्ड-पार्टी (TP) प्रीमियम वाहन के इंजन cc (या EV के kW) के आधार पर IRDAI द्वारा तय होता है। यह आपकी RC कॉपी पर लिखा होता है।"
                        : "Mandatory Third-Party (TP) motor premiums in India are regulated strictly by Engine CC (for Petrol/Diesel/CNG) or Motor kW (for EVs). Check your RC book for exact capacity."
                    }
                  />
                </label>
                <select
                  value={enginePowerSlab}
                  onChange={(e) => setEnginePowerSlab(e.target.value)}
                  className={`field-input ${!enginePowerSlab ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  {vehicleType === "two_wheeler" ? (
                    <>
                      <option value="small_under_1000cc_150cc_30kw">
                        {lang === "hi" ? "≤ 150 cc (स्कूटर / कम्यूटर बाइक)" : "≤ 150 cc (Scooter / Commuter Bike)"}
                      </option>
                      <option value="mid_1000_1500cc_350cc_65kw">
                        {lang === "hi" ? "151 – 350 cc (क्रूज़र / मिड बाइक)" : "151 – 350 cc (Mid / Cruiser Bike)"}
                      </option>
                      <option value="large_above_1500cc_65kw">
                        {lang === "hi" ? "> 350 cc (प्रीमियम / सुपरबाइक)" : "> 350 cc (Premium / Superbike)"}
                      </option>
                    </>
                  ) : vehicleType === "ev" ? (
                    <>
                      <option value="small_under_1000cc_150cc_30kw">
                        {lang === "hi" ? "≤ 30 kW (कॉम्पैक्ट EV / e-स्कूटर)" : "≤ 30 kW (Compact EV / E-Scooter)"}
                      </option>
                      <option value="mid_1000_1500cc_350cc_65kw">
                        {lang === "hi" ? "30 – 65 kW (स्टैंडर्ड EV कार)" : "30 – 65 kW (Standard EV Car)"}
                      </option>
                      <option value="large_above_1500cc_65kw">
                        {lang === "hi" ? "> 65 kW (लॉन्ग-रेंज / SUV EV)" : "> 65 kW (Long-Range / SUV EV)"}
                      </option>
                    </>
                  ) : (
                    <>
                      <option value="small_under_1000cc_150cc_30kw">
                        {lang === "hi" ? "< 1,000 cc (हैचबैक)" : "< 1,000 cc (Hatchback)"}
                      </option>
                      <option value="mid_1000_1500cc_350cc_65kw">
                        {lang === "hi" ? "1,000 – 1,500 cc (सेडान / कॉम्पैक्ट SUV)" : "1,000 – 1,500 cc (Sedan / Compact SUV)"}
                      </option>
                      <option value="large_above_1500cc_65kw">
                        {lang === "hi" ? "> 1,500 cc (बड़ी SUV / लक्ज़री कार)" : "> 1,500 cc (Large SUV / Luxury Car)"}
                      </option>
                    </>
                  )}
                </select>
              </div>
              {vehicleType !== "ev" && (
                <div className="form-field">
                  <label className="editorial-eyebrow">
                    {lang === "hi" ? "CNG / LPG किट स्थिति *" : "CNG / LPG Bi-Fuel Kit *"}
                    <InfoTip
                      label={lang === "hi" ? "CNG किट एंडोर्समेंट नियम" : "CNG Kit Endorsement Rule"}
                      body={
                        lang === "hi"
                          ? "यदि कार में बाहर से (Retrofitted) CNG/LPG किट लगी है, तो उसे RC और बीमा पॉलिसी दोनों में दर्ज कराना अनिवार्य है, वरना क्लेम रिजेक्ट हो सकता है।"
                          : "External / retrofitted CNG or LPG kits MUST be endorsed on both your RC book and policy schedule under IRDAI India Motor Tariff, or fire/accident claims are rejected."
                      }
                    />
                  </label>
                  <select
                    value={cngKitType}
                    onChange={(e) => setCngKitType(e.target.value)}
                    className={`field-input ${!cngKitType ? "text-muted" : ""}`}
                  >
                    <option value="" disabled>{selectPlaceholder}</option>
                    <option value="none">{lang === "hi" ? "कोई नहीं" : "None"}</option>
                    <option value="oem_factory">
                      {lang === "hi" ? "कंपनी-फिटेड (OEM CNG)" : "Company / OEM Factory Fitted"}
                    </option>
                    <option value="retrofitted">
                      {lang === "hi" ? "बाहर से फिटेड (Retrofitted CNG/LPG)" : "Externally Retrofitted CNG / LPG"}
                    </option>
                  </select>
                </div>
              )}
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वाहन उपयोग प्रकार *" : "Vehicle Usage Mode *"}
                  <InfoTip
                    label={lang === "hi" ? "निजी बनाम कमर्शियल उपयोग" : "Private vs Commercial Exclusion"}
                    body={
                      lang === "hi"
                        ? "सफेद प्लेट निजी बीमा केवल घरेलू उपयोग के लिए है। कैब, टैक्सी या पेड डिलीवरी के लिए कमर्शियल (PCV/GCV) पॉलिसी अनिवार्य है।"
                        : "Private Car / Two-Wheeler policies strictly exclude cab, ride-share, or paid delivery use — commercial usage requires a PCV/GCV policy."
                    }
                  />
                </label>
                <select
                  value={motorUsageMode}
                  onChange={(e) => setMotorUsageMode(e.target.value)}
                  className={`field-input ${!motorUsageMode ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="private_personal">
                    {lang === "hi" ? "निजी / पारिवारिक (व्हाइट बोर्ड)" : "Private / Personal (White Board)"}
                  </option>
                  <option value="commercial_cab_delivery">
                    {lang === "hi" ? "कैब / टैक्सी / पेड डिलीवरी (कमर्शियल)" : "Cab / Taxi / Paid Delivery (Commercial)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वार्षिक ड्राइविंग दूरी (PAYD) *" : "Annual Driving Distance (PAYD) *"}
                  <InfoTip
                    label={lang === "hi" ? "पे-एज़-यू-ड्राइव (PAYD) छूट" : "Pay-As-You-Drive (PAYD) Discount"}
                    body={
                      lang === "hi"
                        ? "यदि आप वर्ष में 5,000 किमी से कम चलाते हैं, तो कई IRDAI बीमा कंपनियाँ ओन-डैमेज प्रीमियम पर 10%–25% तक की PAYD छूट देती हैं।"
                        : "Driving under 5,000 km/yr qualifies for 10%–25% IRDAI Pay-As-You-Drive (PAYD) Own-Damage discounts on leading Indian motor plans."
                    }
                  />
                </label>
                <select
                  value={annualMileageBand}
                  onChange={(e) => setAnnualMileageBand(e.target.value)}
                  className={`field-input ${!annualMileageBand ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="under_5000km">
                    {lang === "hi" ? "< 5,000 किमी/वर्ष (PAYD छूट पात्र)" : "< 5,000 km/yr (PAYD Discount Eligible)"}
                  </option>
                  <option value="5000_15000km">
                    {lang === "hi" ? "5,000 – 15,000 किमी/वर्ष (सामान्य)" : "5,000 – 15,000 km/yr (Average)"}
                  </option>
                  <option value="above_15000km">
                    {lang === "hi" ? "> 15,000 किमी/वर्ष (अधिक यात्रा)" : "> 15,000 km/yr (Heavy Commute)"}
                  </option>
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
                  {lang === "hi" ? "यात्री प्रोफ़ाइल (सोलो / परिवार / समूह) *" : "Traveller Profile (Solo / Family / Group) *"}
                  <InfoTip
                    label={lang === "hi" ? "सोलो, फैमिली फ्लोटर व ग्रुप में अंतर" : "Solo vs Family Floater vs Group Pricing"}
                    body={
                      lang === "hi"
                        ? "सोलो: केवल 1 यात्री। फैमिली फ्लोटर: सबसे बड़े सदस्य की उम्र के आधार पर पूरा प्रीमियम। ग्रुप / दोस्त: हर यात्री की अपनी उम्र के हिसाब से अलग सर्टिफिकेट ताकि 60 वर्ष के सदस्य से 24 वर्ष के यात्री का प्रीमियम न बढ़े।"
                        : "Solo covers 1 person. Family Floater prices everyone on the ELDEST member's age (e.g., 60 yrs raises the whole quote). Group / Friends uses per-person age bands so a 60-year-old doesn't inflate a 24-year-old's quote."
                    }
                  />
                </label>
                <select
                  value={travellerProfile}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTravellerProfile(val);
                    if (val === "individual" || val === "student_abroad") {
                      setTravellersCount("1");
                      setYoungestTravellerAge("");
                    }
                  }}
                  className={`field-input ${!travellerProfile ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="individual">
                    {lang === "hi" ? "सोलो / अकेला यात्री (1 व्यक्ति)" : "Solo / Individual (1 Person)"}
                  </option>
                  <option value="family_floater">
                    {lang === "hi" ? "फैमिली फ्लोटर (सबसे बड़े की उम्र पर आधारित)" : "Family Floater (Eldest-Age Pricing)"}
                  </option>
                  <option value="group_friends">
                    {lang === "hi" ? "ग्रुप / मित्र (प्रत्येक की अपनी उम्र अनुसार)" : "Group / Friends (Per-Person Age Bands)"}
                  </option>
                  <option value="senior_parent">
                    {lang === "hi" ? "वरिष्ठ अभिभावक (60+ विदेश यात्रा)" : "Senior Parent(s) Visiting Abroad (60+)"}
                  </option>
                  <option value="student_abroad">
                    {lang === "hi" ? "विदेश में अध्ययनरत छात्र (1 व्यक्ति)" : "Student Studying Abroad (1 Person)"}
                  </option>
                </select>
              </div>
              {Boolean(travellerProfile) && travellerProfile !== "individual" && travellerProfile !== "student_abroad" && (
                <>
                  <div className="form-field">
                    <label className="editorial-eyebrow">
                      {lang === "hi" ? "यात्रियों की कुल संख्या *" : "Number of Travellers *"}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={travellersCount}
                      onChange={(e) => setTravellersCount(e.target.value)}
                      placeholder="e.g. 3"
                      className="field-input font-mono"
                    />
                  </div>
                  <div className="form-field">
                    <label className="editorial-eyebrow">
                      {lang === "hi" ? "सबसे छोटे यात्री की आयु" : "Youngest Traveller Age"}
                      <InfoTip
                        label={lang === "hi" ? "समूह आयु-आधारित गणना" : "Why Youngest Age Helps Groups"}
                        body={
                          lang === "hi"
                            ? "यदि समूह में 60 वर्ष और 24 वर्ष दोनों उम्र के यात्री हैं, तो यहाँ 24 लिखें ताकि इंजन सटीक प्रति-व्यक्ति अनुमान दे सके।"
                            : "If your group includes both a 60-year-old and a 24-year-old, enter the youngest age here so we compute accurate per-person age-band pricing."
                        }
                      />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={85}
                      value={youngestTravellerAge}
                      onChange={(e) => setYoungestTravellerAge(e.target.value)}
                      placeholder={lang === "hi" ? "वैकल्पिक (जैसे 24)" : "Optional (e.g. 24)"}
                      className="field-input font-mono"
                    />
                  </div>
                </>
              )}
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रा गंतव्य क्षेत्र *" : "Destination Region *"}
                  <InfoTip
                    label={lang === "hi" ? "क्षेत्र के अनुसार प्रीमियम अंतर" : "Why Destination Drives Travel Cost"}
                    body={
                      lang === "hi"
                        ? "अमेरिका और कनाडा में इलाज सबसे महँगा है, इसलिए प्रीमियम अधिक होता है। शेंगेन देशों के लिए न्यूनतम €30,000 मेडिकल कवर अनिवार्य है।"
                        : "Hospital costs in the USA & Canada are 3x–5x higher than Asia, driving premium slabs. Schengen countries strictly mandate ≥€30,000 visa-compliant medical cover."
                    }
                  />
                </label>
                <select
                  value={travelRegion}
                  onChange={(e) => setTravelRegion(e.target.value)}
                  className={`field-input ${!travelRegion ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="schengen_europe">
                    {lang === "hi" ? "शेंगेन / यूरोप (€30k अनिवार्य)" : "Schengen / Europe (€30k Mandate)"}
                  </option>
                  <option value="us_canada">
                    {lang === "hi" ? "अमेरिका व कनाडा (उच्च चिकित्सा खर्च)" : "USA & Canada (High Medical Cost)"}
                  </option>
                  <option value="asia_middle_east">
                    {lang === "hi" ? "एशिया व मध्य-पूर्व (दुबई, थाईलैंड आदि)" : "Asia & Middle East"}
                  </option>
                  <option value="worldwide">{lang === "hi" ? "विश्वव्यापी (Worldwide)" : "Worldwide"}</option>
                  <option value="domestic">{lang === "hi" ? "घरेलू भारत यात्रा" : "Domestic India"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "लक्ष्य मेडिकल कवर (USD / EUR) *" : "Target Medical Cover (USD / EUR) *"}
                  <InfoTip
                    label={lang === "hi" ? "सही मेडिकल कवर सीमा" : "Choosing Medical Cover Limit"}
                    body={
                      lang === "hi"
                        ? "शेंगेन वीज़ा के लिए न्यूनतम €30,000 अनिवार्य है। अमेरिका/कनाडा में अस्पताल खर्च बहुत अधिक होने के कारण $250,000–$500,000 चुनना सुरक्षित है।"
                        : "Schengen embassies strictly mandate ≥€30,000 medical + evacuation. For USA/Canada, pick $250K–$500K since a single hospital stay easily crosses $50K."
                    }
                  />
                </label>
                <select
                  value={targetMedicalCoverUsd}
                  onChange={(e) => setTargetMedicalCoverUsd(e.target.value)}
                  className={`field-input ${!targetMedicalCoverUsd ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="usd_50k_eur_30k">
                    {lang === "hi" ? "$50,000 / €30,000 (शेंगेन न्यूनतम)" : "$50,000 / €30,000 (Schengen Minimum)"}
                  </option>
                  <option value="usd_100k">
                    {lang === "hi" ? "$100,000 (मानक अंतरराष्ट्रीय)" : "$100,000 (Standard Global)"}
                  </option>
                  <option value="usd_250k">
                    {lang === "hi" ? "$250,000 (अमेरिका / वरिष्ठ अनुशंसित)" : "$250,000 (Recommended US / Senior)"}
                  </option>
                  <option value="usd_500k">
                    {lang === "hi" ? "$500,000 (व्यापक अमेरिका / कनाडा)" : "$500,000 (Comprehensive US / Canada)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वीज़ा / यात्रा उद्देश्य *" : "Visa / Trip Purpose *"}
                  <InfoTip
                    label={lang === "hi" ? "वीज़ा और यात्रा उद्देश्य" : "Why Visa Purpose Matters"}
                    body={
                      lang === "hi"
                        ? "छात्र वीज़ा के लिए विश्वविद्यालय की विशेष सीमाएँ (Sponsor Protection, Mental Health) ज़रूरी होती हैं, जबकि शेंगेन के लिए एम्बेसी प्रमाणपत्र ज़रूरी है।"
                        : "Student visas need university waiver clauses (Sponsor Protection, Mental Health), while Schengen embassies require a zero-sublimit €30,000 certificate."
                    }
                  />
                </label>
                <select
                  value={visaPurpose}
                  onChange={(e) => setVisaPurpose(e.target.value)}
                  className={`field-input ${!visaPurpose ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="tourist_leisure">
                    {lang === "hi" ? "पर्यटन / अवकाश" : "Tourist / Leisure Holiday"}
                  </option>
                  <option value="schengen_mandatory">
                    {lang === "hi" ? "शेंगेन वीज़ा अनिवार्य प्रमाणपत्र" : "Schengen Visa Mandatory Proof"}
                  </option>
                  <option value="business_work">
                    {lang === "hi" ? "व्यावसायिक / ऑफ़िस यात्रा" : "Business / Official Travel"}
                  </option>
                  <option value="student_university">
                    {lang === "hi" ? "विश्वविद्यालय छात्र वीज़ा" : "University Student Waiver"}
                  </option>
                  <option value="family_visit">
                    {lang === "hi" ? "परिवार / बच्चों से मिलने जाना" : "Visiting Family / Children Abroad"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रा प्रकार *" : "Trip Frequency *"}
                  <InfoTip
                    label={lang === "hi" ? "सिंगल बनाम वार्षिक मल्टी-ट्रिप" : "Single vs Annual Multi-Trip"}
                    body={
                      lang === "hi"
                        ? "साल में 3+ बार विदेश यात्रा करने वालों के लिए वार्षिक मल्टी-ट्रिप सस्ता पड़ता है (आमतौर पर प्रति यात्रा 30–60 दिन की सीमा होती है)।"
                        : "Annual Multi-Trip saves money if you fly abroad 3+ times a year (each individual trip is usually capped at 30–60 days)."
                    }
                  />
                </label>
                <select
                  value={tripType}
                  onChange={(e) => setTripType(e.target.value)}
                  className={`field-input ${!tripType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="single_leisure">
                    {lang === "hi" ? "एकल यात्रा (Single Trip)" : "Single Trip"}
                  </option>
                  <option value="business_multi_trip">
                    {lang === "hi" ? "वार्षिक मल्टी-ट्रिप (बिज़नेस)" : "Annual Multi-Trip Business"}
                  </option>
                  <option value="student_abroad">
                    {lang === "hi" ? "विदेश में अध्ययन (Student)" : "Student Studying Abroad"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "यात्रा अवधि (दिन) *" : "Trip Duration (Days) *"}
                  <InfoTip
                    label={lang === "hi" ? "यात्रा के दिन कैसे गिनें?" : "How to Count Trip Days"}
                    body={
                      lang === "hi"
                        ? "भारत से उड़ान के दिन से वापस भारत लौटने के दिन तक कुल दिन गिनें (आमतौर पर 1–2 अतिरिक्त बफ़र दिन जोड़ना सुरक्षित है)।"
                        : "Count from your India departure date to your return landing date — adding 1–2 buffer days protects against sudden flight rescheduling."
                    }
                  />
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
            </>
          )}

          {/* HOME (IRDAI BHARAT GRIHA RAKSHA) FIELDS */}
          {category === "home" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "संपत्ति प्रकार *" : "Property Type *"}
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className={`field-input ${!propertyType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="apartment">{lang === "hi" ? "फ़्लैट / अपार्टमेंट" : "Apartment / Flat"}</option>
                  <option value="independent_house">
                    {lang === "hi" ? "स्वतंत्र मकान" : "Independent House"}
                  </option>
                  <option value="villa">{lang === "hi" ? "विला / रो-हाउस" : "Villa / Row House"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "भवन निर्माण श्रेणी *" : "Construction Class *"}
                  <InfoTip
                    label={lang === "hi" ? "IRDAI निर्माण वर्ग (A / B / C)" : "IRDAI Construction Class (A / B / C)"}
                    body={
                      lang === "hi"
                        ? "Class A (पक्का RCC कंक्रीट व ईंट) पर सबसे कम प्रीमियम लगता है। टिन/मेटल शीट (Class B) या लकड़ी/कच्ची छत (Class C) पर अग्नि जोखिम दर अधिक होती है।"
                        : "Class A (RCC concrete roof & brick/stone walls) gets the lowest IRDAI BGR fire rate. Metal/asbestos sheets (Class B) or wood/kutcha structures (Class C) carry higher tariff loading."
                    }
                  />
                </label>
                <select
                  value={constructionClass}
                  onChange={(e) => setConstructionClass(e.target.value)}
                  className={`field-input ${!constructionClass ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="class_a_rcc">
                    {lang === "hi" ? "क्लास A — पक्का RCC कंक्रीट व ईंट" : "Class A — Pucca RCC Concrete & Brick"}
                  </option>
                  <option value="class_b_metal_brick">
                    {lang === "hi" ? "क्लास B — स्टील / शीट छत व ईंट" : "Class B — Steel / Sheet Roof & Brick"}
                  </option>
                  <option value="class_c_wood_thatch">
                    {lang === "hi" ? "क्लास C — लकड़ी / कच्ची संरचना" : "Class C — Wood / Kutcha / Thatch"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "भवन की आयु *" : "Building Age *"}
                  <InfoTip
                    label={lang === "hi" ? "भवन आयु का असर" : "Why Building Age Matters"}
                    body={
                      lang === "hi"
                        ? "30 वर्ष से पुरानी इमारतों में बीमा कंपनी निरीक्षण कर सकती है और पुरानी सीलन/दरारों को बाहर रख सकती है।"
                        : "Structures older than 30 years carry modest tariff loading and insurers may exclude pre-existing seepage or structural wear."
                    }
                  />
                </label>
                <select
                  value={buildingAgeBand}
                  onChange={(e) => setBuildingAgeBand(e.target.value)}
                  className={`field-input ${!buildingAgeBand ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="under_5y">{lang === "hi" ? "< 5 वर्ष (नया)" : "Under 5 Years (New)"}</option>
                  <option value="5_15y">{lang === "hi" ? "5 – 15 वर्ष" : "5 – 15 Years"}</option>
                  <option value="15_30y">{lang === "hi" ? "15 – 30 वर्ष" : "15 – 30 Years"}</option>
                  <option value="above_30y">{lang === "hi" ? "30+ वर्ष (पुरानी इमारत)" : "30+ Years (Older Structure)"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "निर्माण स्थिति *" : "Completion Status *"}
                  <InfoTip
                    label={lang === "hi" ? "निर्माणाधीन घर नियम" : "Completed vs Under-Construction Rule"}
                    body={
                      lang === "hi"
                        ? "रिटेल भारत गृह रक्षा (BGR) केवल पूर्ण और रहने योग्य घरों के लिए है। निर्माणाधीन घर के लिए Contractor's All Risk (CAR) पॉलिसी ज़रूरी होती है।"
                        : "Standard Bharat Griha Raksha covers ONLY completed residential homes. Houses still under construction require a Contractor's All Risk (CAR) policy."
                    }
                  />
                </label>
                <select
                  value={completionStatus}
                  onChange={(e) => setCompletionStatus(e.target.value)}
                  className={`field-input ${!completionStatus ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="completed_occupied">
                    {lang === "hi" ? "पूर्ण एवं आबाद / कब्ज़ा प्राप्त" : "Completed & Occupied / Ready"}
                  </option>
                  <option value="under_construction">
                    {lang === "hi" ? "निर्माणाधीन (CAR पॉलिसी जांच)" : "Under Construction (CAR Check)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कार्पेट क्षेत्र (वर्ग फुट)" : "Carpet Area (sq.ft.)"}
                  <InfoTip
                    label={lang === "hi" ? "कार्पेट एरिया क्या होता है?" : "What is Carpet Area?"}
                    body={
                      lang === "hi"
                        ? "आपके घर की अंदरूनी दीवारों के बीच का वास्तविक उपयोगी क्षेत्रफल (RERA दस्तावेज़ या सेल डीड पर लिखा होता है)।"
                        : "The actual usable floor area inside your apartment/house walls (listed on your RERA agreement or sale deed) — used to estimate reconstruction cost."
                    }
                  />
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
              {homeCoverageProfile !== "tenant_contents" && (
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
              )}
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {homeCoverageProfile === "tenant_contents"
                    ? lang === "hi"
                      ? "घरेलू सामान मूल्य (₹) *"
                      : "Household Contents Value (₹) *"
                    : lang === "hi"
                    ? "घरेलू सामान मूल्य (₹)"
                    : "Contents Value (₹)"}
                  <InfoTip
                    label={lang === "hi" ? "घरेलू सामान का मूल्य कैसे जोड़ें?" : "How to Value Household Contents"}
                    body={
                      lang === "hi"
                        ? "फ़र्नीचर, टीवी, फ़्रिज, एसी, वॉशिंग मशीन, कपड़े और किचन उपकरणों की कुल प्रतिस्थापन कीमत जोड़ें। BGR में ढांचा कवर पर 20% सामान (₹10L तक) स्वतः शामिल होता है।"
                        : "Total replacement cost of furniture, TV, AC, fridge, kitchen appliances, and electronics. Under BGR, structure cover auto-includes 20% general contents (up to ₹10L) unless you opt higher."
                    }
                  />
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
                  {lang === "hi" ? "अवधि (वर्ष) *" : "BGR Tenure (Years) *"}
                  <InfoTip
                    label={lang === "hi" ? "लंबी अवधि का फ़ायदा" : "Why Multi-Year BGR Saves More"}
                    body={
                      lang === "hi"
                        ? "3, 5 या 10 वर्ष की BGR पॉलिसी लेने पर भारी छूट मिलती है और भवन कवर में हर साल 10% स्वतः वृद्धि (escalation) मिलती है।"
                        : "Multi-year BGR (3–10 yrs) gives long-term premium discounts AND automatic 10%/yr sum-insured escalation against construction inflation at zero extra charge."
                    }
                  />
                </label>
                <select
                  value={homeTenure}
                  onChange={(e) => setHomeTenure(e.target.value)}
                  className={`field-input ${!homeTenure ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="1">{lang === "hi" ? "1 वर्ष" : "1 Year"}</option>
                  <option value="3">{lang === "hi" ? "3 वर्ष (छूट सहित)" : "3 Years (Discounted)"}</option>
                  <option value="5">{lang === "hi" ? "5 वर्ष (सर्वश्रेष्ठ मूल्य)" : "5 Years (Best Value)"}</option>
                  <option value="10">{lang === "hi" ? "10 वर्ष (दीर्घकालिक BGR)" : "10 Years (Long-Term BGR)"}</option>
                </select>
              </div>
            </>
          )}

          {/* JEWELLERY FIELDS */}
          {category === "jewellery" && assetSubtype === "jewellery_watches" && (
            <>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "आभूषण / घड़ी प्रकार *" : "Asset Composition *"}
                </label>
                <select
                  value={jewelleryComposition}
                  onChange={(e) => setJewelleryComposition(e.target.value)}
                  className={`field-input ${!jewelleryComposition ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "उपयोग व भंडारण तरीका *" : "Primary Storage / Wear Pattern *"}
                </label>
                <select
                  value={storageMode}
                  onChange={(e) => setStorageMode(e.target.value)}
                  className={`field-input ${!storageMode ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "कलाकृति / संग्रह प्रकार *" : "Valuable Item Type *"}
                </label>
                <select
                  value={artType}
                  onChange={(e) => setArtType(e.target.value)}
                  className={`field-input ${!artType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "परिसर उपयोग स्थिति *" : "Premises Occupancy *"}
                </label>
                <select
                  value={premisesOccupancy}
                  onChange={(e) => setPremisesOccupancy(e.target.value)}
                  className={`field-input ${!premisesOccupancy ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "घर की सुरक्षा स्तर *" : "Home Security Level *"}
                </label>
                <select
                  value={securityLevel}
                  onChange={(e) => setSecurityLevel(e.target.value)}
                  className={`field-input ${!securityLevel ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "उपकरण श्रेणी *" : "Device Category *"}
                </label>
                <select
                  value={deviceType}
                  onChange={(e) => setDeviceType(e.target.value)}
                  className={`field-input ${!deviceType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "उपकरण की उम्र *" : "Device Age Since Purchase *"}
                </label>
                <select
                  value={deviceAgeMonths}
                  onChange={(e) => setDeviceAgeMonths(e.target.value)}
                  className={`field-input ${!deviceAgeMonths ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="0_6">{lang === "hi" ? "0–6 माह (नया)" : "0–6 Months (New)"}</option>
                  <option value="6_12">{lang === "hi" ? "6–12 माह" : "6–12 Months"}</option>
                  <option value="12_24">{lang === "hi" ? "12–24 माह" : "12–24 Months"}</option>
                  <option value="24_plus">{lang === "hi" ? "24+ माह" : "24+ Months"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपयोग का प्रकार *" : "Usage Pattern *"}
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
                  className={`field-input ${!gadgetUsageMode ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "कवरेज दायरा *" : "Coverage Scope *"}
                </label>
                <select
                  value={cyberScope}
                  onChange={(e) => setCyberScope(e.target.value)}
                  className={`field-input ${!cyberScope ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="individual">{lang === "hi" ? "केवल व्यक्तिगत" : "Individual Only"}</option>
                  <option value="family">
                    {lang === "hi" ? "फैमिली फ्लोटर (परिवार सहित)" : "Family Floater (Spouse + Parents/Kids)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "मुख्य डिजिटल जोखिम *" : "Primary Digital Risk Focus *"}
                </label>
                <select
                  value={cyberRiskFocus}
                  onChange={(e) => setCyberRiskFocus(e.target.value)}
                  className={`field-input ${!cyberRiskFocus ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "लिंक बैंक / कार्ड / UPI खाते *" : "Linked Bank / Card / UPI Accounts *"}
                </label>
                <select
                  value={linkedAccountsBand}
                  onChange={(e) => setLinkedAccountsBand(e.target.value)}
                  className={`field-input ${!linkedAccountsBand ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "पालतू पशु प्रकार *" : "Pet Type *"}
                </label>
                <select
                  value={petSpecies}
                  onChange={(e) => setPetSpecies(e.target.value)}
                  className={`field-input ${!petSpecies ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "नस्ल का आकार *" : "Breed Size *"}
                </label>
                <select
                  value={petBreedSize}
                  onChange={(e) => setPetBreedSize(e.target.value)}
                  className={`field-input ${!petBreedSize ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "पूर्व बीमारी / सर्जरी इतिहास *" : "Prior Medical / Surgery History *"}
                </label>
                <select
                  value={petMedicalHistory}
                  onChange={(e) => setPetMedicalHistory(e.target.value)}
                  className={`field-input ${!petMedicalHistory ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "स्वामित्व / उपयोग प्रकार *" : "Ownership & Purpose *"}
                </label>
                <select
                  value={petOwnershipUse}
                  onChange={(e) => setPetOwnershipUse(e.target.value)}
                  className={`field-input ${!petOwnershipUse ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "उपकरण / साइकिल प्रकार *" : "Asset Type *"}
                </label>
                <select
                  value={hobbyType}
                  onChange={(e) => setHobbyType(e.target.value)}
                  className={`field-input ${!hobbyType ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "उपकरण की उम्र *" : "Asset Age *"}
                </label>
                <select
                  value={assetAgeBand}
                  onChange={(e) => setAssetAgeBand(e.target.value)}
                  className={`field-input ${!assetAgeBand ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
                  <option value="under_1y">{lang === "hi" ? "1 वर्ष से कम (नया)" : "Under 1 Year (New)"}</option>
                  <option value="1_3y">{lang === "hi" ? "1–3 वर्ष" : "1–3 Years"}</option>
                  <option value="3_plus">{lang === "hi" ? "3+ वर्ष" : "3+ Years"}</option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "उपयोग का प्रकार *" : "Usage Context *"}
                </label>
                <select
                  value={hobbyUsageMode}
                  onChange={(e) => setHobbyUsageMode(e.target.value)}
                  className={`field-input ${!hobbyUsageMode ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
                  {lang === "hi" ? "भंडारण व ताला सुरक्षा *" : "Primary Storage & Lock Security *"}
                </label>
                <select
                  value={hobbyStorageSecurity}
                  onChange={(e) => setHobbyStorageSecurity(e.target.value)}
                  className={`field-input ${!hobbyStorageSecurity ? "text-muted" : ""}`}
                >
                  <option value="" disabled>{selectPlaceholder}</option>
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
        )}

        {/* Category-Specific Risk & Rider Toggles (Zero Pre-Checked Defaults — Multi-Select Allowed) */}
        {!(
          (category === "home" && !homeCoverageProfile) ||
          (category === "jewellery" && !assetSubtype)
        ) && (
        <div className="mt-5 space-y-3 border-t border-hairline pt-4">
          {category !== "health" && (
            <div className="editorial-eyebrow text-muted">
              {lang === "hi"
                ? "वैकल्पिक अतिरिक्त कवर व घोषणाएँ — लागू होने वाले सभी विकल्प चुनें (एक से अधिक चुन सकते हैं)"
                : "Optional Add-Ons & Disclosures — Tick all that apply (multiple choices allowed)"}
            </div>
          )}
          {category === "health" && (
            <>
              <div>
                <span className="editorial-eyebrow">
                  {lang === "hi"
                    ? "पुरानी स्वास्थ्य समस्याएँ (IRDAI PED प्रकटीकरण) * — 'कोई नहीं' या लागू सभी चुनें"
                    : "Pre-Existing Health Risks (IRDAI PED Disclosure) * — Choose 'None' or select all that apply"}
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
              <div className="editorial-eyebrow pt-1 text-muted">
                {lang === "hi"
                  ? "वैकल्पिक अतिरिक्त कवर व घोषणाएँ — लागू होने वाले सभी विकल्प चुनें (एक से अधिक चुन सकते हैं)"
                  : "Optional Add-Ons & Disclosures — Tick all that apply (multiple choices allowed)"}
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
                    checked={includesSiblings}
                    onChange={(e) => setIncludesSiblings(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "भाई-बहन शामिल करना चाहते हैं (IRDAI नियम)" : "Want to Cover Dependent Sibling(s)"}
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
              {(includesSiblings || buyerProfile === "includes_siblings") && (
                <div className="rounded-xl border border-verdict-amber/30 bg-verdict-amber/10 px-3.5 py-2.5 text-xs text-ink">
                  <strong className="font-semibold text-verdict-amber">
                    {lang === "hi" ? "IRDAI भाई-बहन पात्रता नियम: " : "IRDAI Siblings Eligibility Rule: "}
                  </strong>
                  {lang === "hi"
                    ? "भारत में सामान्य फैमिली फ्लोटर में केवल स्वयं, जीवनसाथी और 25 वर्ष तक के अविवाहित बच्चे शामिल हो सकते हैं। भाई या बहन के लिए अलग व्यक्तिगत पॉलिसी (या मल्टी-इंडिविजुअल फ़ैमिली डिस्काउंट पॉलिसी) लेना अनिवार्य है।"
                    : "Standard Indian nuclear family floaters cover ONLY Self, Spouse & dependent unmarried children (up to age 25). Siblings are not eligible inside a nuclear floater — buy a separate Individual Policy for your sibling (or a multi-individual family-discount policy)."}
                </div>
              )}
              {buyerProfile === "family_with_parents" && (
                <div className="rounded-xl border border-verdict-amber/30 bg-verdict-amber/10 px-3.5 py-2.5 text-xs text-ink">
                  <strong className="font-semibold text-verdict-amber">
                    {lang === "hi" ? "संयुक्त परिवार फ्लोटर टिप: " : "Multi-Generation Floater Tip: "}
                  </strong>
                  {lang === "hi"
                    ? "60+ माता-पिता को युवा परिवार के साथ एक ही फ्लोटर में रखने से पूरा प्रीमियम वरिष्ठ स्लैब पर चला जाता है। 2 अलग पॉलिसियाँ रखने से बचत + अतिरिक्त Section 80D टैक्स लाभ मिलता है।"
                    : "Combining 60+ parents with young family members prices the entire floater on the eldest parent's age. Splitting into 2 separate policies lowers premiums and unlocks an extra Section 80D deduction (up to ₹50,000 for 60+ parents)."}
                </div>
              )}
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
                  checked={termHasImplants}
                  onChange={(e) => setTermHasImplants(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "इम्प्लांट / स्टेंट / बड़ी सर्जरी" : "Medical Implants, Stents or Past Major Surgery"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsMwpAct}
                  onChange={(e) => setWantsMwpAct(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "MWP एक्ट धारा 6 सुरक्षा (पत्नी व बच्चों हेतु)" : "MWP Act Sec. 6 Endorsement (Creditor-Proof Trust)"}
                <InfoTip
                  label={lang === "hi" ? "MWP एक्ट धारा 6 क्या है?" : "Why Tick MWP Act Sec. 6 at Proposal?"}
                  body={
                    lang === "hi"
                      ? "शादीशुदा पुरुषों के लिए MWP एक्ट धारा 6 क्लेम राशि को सीधे पत्नी व बच्चों के लिए सुरक्षित रखता है — इसे बैंक या लेनदार जब्त नहीं कर सकते। यह केवल पॉलिसी खरीदते समय ही जोड़ा जा सकता है।"
                      : "Under Section 6 of the Married Women's Property Act, claim proceeds go strictly to your wife & children in an irrevocable trust protected from business/loan creditors. It MUST be opted at initial proposal (cannot be added later)."
                  }
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsSpecialExitValue}
                  onChange={(e) => setWantsSpecialExitValue(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "ज़ीरो-कॉस्ट स्पेशल एग्ज़िट विकल्प" : "Zero-Cost Special Exit Value"}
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
                  checked={needsCpaOwnerDriver}
                  onChange={(e) => setNeedsCpaOwnerDriver(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "अनिवार्य व्यक्तिगत दुर्घटना (CPA ₹15L)" : "Compulsory Personal Accident (CPA ₹15L Owner-Driver)"}
                <InfoTip
                  label={lang === "hi" ? "CPA ₹15L नियम" : "IRDAI CPA ₹15L Rule"}
                  body={
                    lang === "hi"
                      ? "वाहन मालिक-चालक के लिए ₹15 लाख CPA अनिवार्य है। आप इसे केवल तभी हटा सकते हैं यदि आपके पास पहले से दूसरी गाड़ी या स्टैंडअलोन ₹15L CPA पॉलिसी हो।"
                      : "Mandatory ₹15L Personal Accident cover for individual owner-drivers (~₹375/yr). Untick ONLY if you already hold an active standalone ₹15L CPA cover across all your vehicles."
                  }
                />
              </label>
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
                {lang === "hi" ? "ज़ीरो डेप्रिसिएशन (पार्ट्स पर 0% कटौती)" : "Zero Depreciation"}
                <InfoTip
                  label={lang === "hi" ? "ज़ीरो डेप्रिसिएशन क्या है?" : "What is Zero Depreciation?"}
                  body={
                    lang === "hi"
                      ? "सामान्य मोटर पॉलिसी प्लास्टिक, फ़ाइबर और रबर पार्ट्स पर 30%–50% घिसावट काटती है। ज़ीरो डेप लेने पर पूरा 100% पार्ट बिल मिलता है।"
                      : "Standard motor plans deduct 30%–50% depreciation on plastic, rubber & fibre parts. Zero-Dep pays 100% of replaced parts (only compulsory deductible applies)."
                  }
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsEngineProtect}
                  onChange={(e) => setWantsEngineProtect(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "इंजन व बाढ़ (हाइड्रोस्टैटिक लॉक) सुरक्षा" : "Engine / Hydrostatic Lock Protect"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsEvBattery}
                  onChange={(e) => setWantsEvBattery(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "EV बैटरी व चार्जर सुरक्षा" : "EV Battery & Charger Protect"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsMotorConsumables}
                  onChange={(e) => setWantsMotorConsumables(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "कंज्यूमेबल्स कवर (ऑयल, नट-बोल्ट)" : "Consumables Cover (Engine Oil, Nuts & Bolts)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsKeyTyreProtect}
                  onChange={(e) => setWantsKeyTyreProtect(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "चाबी, टायर व अलॉय सुरक्षा" : "Key Replacement + Tyre & Alloy Protect"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsRti}
                  onChange={(e) => setWantsRti(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "रिटर्न-टू-इनवॉइस (RTI — पूरा ऑन-रोड मूल्य)" : "Return-to-Invoice (RTI)"}
                <InfoTip
                  label={lang === "hi" ? "RTI (Return to Invoice) क्या है?" : "What is Return-to-Invoice (RTI)?"}
                  body={
                    lang === "hi"
                      ? "गाड़ी चोरी या पूरी तरह क्षतिग्रस्त होने पर केवल IDV नहीं, बल्कि मूल बिल + रोड टैक्स + रजिस्ट्रेशन सहित पूरी ऑन-रोड कीमत मिलती है (0–3 वर्ष पुराने वाहनों के लिए सर्वोत्तम)।"
                      : "If your car/bike is stolen or totalled, RTI pays the FULL original on-road invoice value (including road tax & registration) instead of depreciated IDV. Essential in Years 1–3."
                  }
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsRsa}
                  onChange={(e) => setWantsRsa(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "24×7 रोडसाइड असिस्टेंस (टोइंग)" : "24×7 Roadside Assistance"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPassengerPa}
                  onChange={(e) => setWantsPassengerPa(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "सह-यात्री / पिलियन PA कवर" : "Unnamed Passenger / Pillion PA Cover"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasBankHypothecation}
                  onChange={(e) => setHasBankHypothecation(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "सक्रिय ऑटो लोन (बैंक हाइपोथेकेशन)" : "Active Auto Loan (Bank Hypothecation)"}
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
                {lang === "hi" ? "पुरानी बीमारी (PED) आपातकालीन कवर" : "Pre-Existing Medical Emergency Cover"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsZeroDeductible}
                  onChange={(e) => setWantsZeroDeductible(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "शून्य मेडिकल डिडक्टिबल ($0)" : "Zero Medical Deductible ($0 Out-of-Pocket)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsTripCancellation}
                  onChange={(e) => setWantsTripCancellation(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "यात्रा रद्दीकरण व व्यवधान कवर" : "Trip Cancellation & Interruption"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsFlightDelay}
                  onChange={(e) => setWantsFlightDelay(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "फ़्लाइट देरी व कनेक्शन छूटना" : "Flight Delay & Missed Connection"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsGadgetCover}
                  onChange={(e) => setWantsGadgetCover(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "लैपटॉप / गैजेट व बैगेज सुरक्षा" : "Laptop / Gadget & Baggage Protect"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsAdventure}
                  onChange={(e) => setWantsAdventure(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "एडवेंचर स्पोर्ट्स कवर" : "Adventure Sports Cover"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsHomeBurglary}
                  onChange={(e) => setWantsHomeBurglary(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "विदेश यात्रा के दौरान भारत के घर में चोरी कवर" : "Home Burglary Cover (While Abroad)"}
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
                {lang === "hi" ? "बाढ़ / भूकंप संभावित क्षेत्र" : "Flood / Earthquake Risk Zone"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsBurglary}
                  onChange={(e) => setWantsBurglary(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "चोरी व सेंधमारी (Burglary) कवर" : "Burglary & Theft Add-On"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsAltStay}
                  onChange={(e) => setWantsAltStay(e.target.checked)}
                  className="accent-sage"
                />
                {homeCoverageProfile === "landlord_rented"
                  ? lang === "hi"
                    ? "किराया हानि (Loss of Rent) कवर"
                    : "Loss of Rent Cover (Landlord)"
                  : lang === "hi"
                  ? "वैकल्पिक आवास किराया कवर"
                  : "Alternate Accommodation Rent"}
              </label>
              {homeCoverageProfile !== "tenant_contents" && (
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hasHomeLoanHypothecation}
                    onChange={(e) => setHasHomeLoanHypothecation(e.target.checked)}
                    className="accent-sage"
                  />
                  {lang === "hi" ? "होम लोन बैंक हाइपोथेकेशन क्लॉज़" : "Active Home Loan (Bank Mortgagee Clause)"}
                </label>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsApplianceBreakdown}
                  onChange={(e) => setWantsApplianceBreakdown(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "इलेक्ट्रिकल व घरेलू उपकरण खराबी" : "Electrical & Home Appliance Breakdown"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsValuableContentsAddon}
                  onChange={(e) => setWantsValuableContentsAddon(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi"
                  ? "वैकल्पिक कीमती सामान (घर के अंदर आभूषण/कला — Agreed Value)"
                  : "Optional Valuable Contents (Agreed Value — Jewellery/Art Inside Home)"}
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
                {lang === "hi" ? "घर के बाहर पहने जाते हैं (ऑल-रिस्क आवश्यक)" : "Worn Outside Home (All-Risk Needed)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={hasValuationCert}
                  onChange={(e) => setHasValuationCert(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "प्रमाणित मूल्यांकन प्रमाणपत्र / GST बिल उपलब्ध" : "Have Govt-Approved Valuation Certificate / GST Bills"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={intlTravelJewel}
                  onChange={(e) => setIntlTravelJewel(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "विश्वव्यापी अंतरराष्ट्रीय यात्रा कवर" : "Worldwide International Travel Cover"}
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
                {lang === "hi"
                  ? "प्रमाणित मूल्यांकनकर्ता की रिपोर्ट उपलब्ध (Agreed Value)"
                  : "Have Certified Valuer / Art Appraisal Certificate (Agreed Value)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsBurglaryAccidental}
                  onChange={(e) => setWantsBurglaryAccidental(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "चोरी व आकस्मिक क्षति सुरक्षा आवश्यक" : "Burglary + Accidental Damage Cover Needed"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsTransitExhibition}
                  onChange={(e) => setWantsTransitExhibition(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "ट्रांजिट या प्रदर्शनी कवर आवश्यक" : "Transit or Exhibition Movement Cover Needed"}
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
                {lang === "hi" ? "मूल GST बिल व सीरियल / IMEI नंबर उपलब्ध" : "Have Original GST Invoice + Serial / IMEI Number"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsLiquidAccidental}
                  onChange={(e) => setWantsLiquidAccidental(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "गिरने व पानी / लिक्विड क्षति सुरक्षा" : "Accidental Drops & Liquid Spill Damage"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsTheftOutside}
                  onChange={(e) => setWantsTheftOutside(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "घर के बाहर चोरी / झपटमारी सुरक्षा" : "Theft / Snatching Outside Home"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPostWarrantyBreakdown}
                  onChange={(e) => setWantsPostWarrantyBreakdown(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "वारंटी के बाद इलेक्ट्रिकल / मैकेनिकल खराबी" : "Post-Warranty Electrical / Mechanical Breakdown"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={intlTravelJewel}
                  onChange={(e) => setIntlTravelJewel(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "विश्वव्यापी यात्रा ट्रांजिट कवर" : "Worldwide Travel Transit Cover"}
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
                {lang === "hi" ? "अनधिकृत UPI / बैंक / कार्ड फ़िशिंग कवर" : "Unauthorized UPI / Bank / Card Phishing Cover"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsIdentityLegal}
                  onChange={(e) => setWantsIdentityLegal(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "पहचान चोरी व कानूनी खर्च सुरक्षा" : "Identity Theft & Legal Restoration Expenses"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsSocialExtortion}
                  onChange={(e) => setWantsSocialExtortion(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "सोशल मीडिया हैकिंग व साइबर जबरन वसूली" : "Social Media Spoofing & Cyber-Extortion"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsMalwareBricking}
                  onChange={(e) => setWantsMalwareBricking(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "मैलवेयर / डिवाइस ख़राबी व डेटा रिकवरी" : "Malware / Device Bricking & Data Recovery"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsCyberBullying}
                  onChange={(e) => setWantsCyberBullying(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "साइबर-बुलिंग व काउंसलिंग सहायता" : "Cyber-Bullying, Stalking & Counseling Cover"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsEcommerceFraud}
                  onChange={(e) => setWantsEcommerceFraud(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "ऑनलाइन शॉपिंग / ई-कॉमर्स धोखाधड़ी कवर" : "Online Shopping / E-Commerce Fraud Cover"}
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
                {lang === "hi" ? "अद्यतन टीकाकरण (Vaccination) कार्ड उपलब्ध" : "Up-to-Date Vet Vaccination Card Available"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={petMicrochipped}
                  onChange={(e) => setPetMicrochipped(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "RFID माइक्रोचिप लगा है (छूट हेतु)" : "RFID Microchipped (or Willing for Discount)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPetOpd}
                  onChange={(e) => setWantsPetOpd(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "पशु चिकित्सक OPD व जांच कवर" : "OPD Consultations & Diagnostics"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPetLiability}
                  onChange={(e) => setWantsPetLiability(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "थर्ड-पार्टी काटने / संपत्ति क्षति सुरक्षा" : "Third-Party Bite / Property Liability"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsPetMortality}
                  onChange={(e) => setWantsPetMortality(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "चोरी / गुम होने व मृत्यु लाभ" : "Theft / Lost Pet & Mortality Benefit"}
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
                {lang === "hi" ? "खरीद बिल / स्वामित्व प्रमाण उपलब्ध" : "Have Purchase Invoice / Ownership Proof"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wornOutside}
                  onChange={(e) => setWornOutside(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "घर के बाहर उपयोग / ट्रांजिट (ऑल-रिस्क)" : "Used Outdoors / Carried in Transit (All-Risk)"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={wantsRiderLiability}
                  onChange={(e) => setWantsRiderLiability(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "थर्ड-पार्टी दायित्व व राइडर दुर्घटना कवर" : "Third-Party Liability & Rider Personal Accident"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={intlTravelJewel}
                  onChange={(e) => setIntlTravelJewel(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "विश्वव्यापी अंतरराष्ट्रीय ट्रांजिट कवर" : "Worldwide International Transit Cover"}
              </label>
            </div>
          )}
        </div>
        )}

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
                          <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                prem.gst_rate_pct === 0
                                  ? "border-verdict-green/35 bg-verdict-green/10 text-verdict-green"
                                  : "border-hairline bg-elevated text-muted"
                              }`}
                            >
                              {prem.gst_rate_pct === 0
                                ? lang === "hi"
                                  ? "0% GST छूट (अंतिम)"
                                  : "0% GST Exempt"
                                : lang === "hi"
                                ? `${prem.gst_rate_pct ?? 18}% GST सहित`
                                : `Incl. ${prem.gst_rate_pct ?? 18}% GST`}
                            </span>
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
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
                          {Array.isArray(prem.line_items) && prem.line_items.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedBreakdownId((prev) =>
                                  prev === item.plan_id ? null : item.plan_id
                                )
                              }
                              aria-expanded={expandedBreakdownId === item.plan_id}
                              className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-sage/30 bg-sage/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-sage transition hover:bg-sage/15"
                            >
                              <Receipt className="h-3 w-3 shrink-0" />
                              {lang === "hi" ? "प्रीमियम व GST विवरण" : "Price & GST Breakdown"}
                              <ChevronDown
                                className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                                  expandedBreakdownId === item.plan_id ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expandable Itemized Estimated Premium & Indian GST Breakdown */}
                      {expandedBreakdownId === item.plan_id &&
                        Array.isArray(prem.line_items) &&
                        prem.line_items.length > 0 && (
                          <div className="mt-3.5 rounded-2xl border border-sage/25 bg-elevated/75 p-3.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2">
                              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-sage">
                                <Receipt className="h-3.5 w-3.5 shrink-0" />
                                {lang === "hi"
                                  ? "अनुमानित वार्षिक प्रीमियम व भारतीय GST विवरण (आज के नियम)"
                                  : "Estimated Annual Premium & Indian GST Breakdown (Current Rules)"}
                              </span>
                              <span className="font-mono text-[10.5px] text-muted">
                                {lang === "hi" ? "अनुमानित सीमा:" : "Est. Range:"}{" "}
                                <strong className="text-ink">
                                  {formatINR(prem.low)} – {formatINR(prem.high)}
                                </strong>
                              </span>
                            </div>

                            <div className="mt-2.5 space-y-1.5">
                              {prem.line_items.map(
                                (li: { label: string; amount_inr: number }, idx: number) => (
                                  <div
                                    key={`${item.plan_id}-li-${idx}`}
                                    className="flex items-center justify-between gap-3 text-muted"
                                  >
                                    <span>{li.label}</span>
                                    <span
                                      className={`font-mono font-medium tabular-nums ${
                                        li.amount_inr < 0 ? "text-verdict-green" : "text-ink"
                                      }`}
                                    >
                                      {li.amount_inr < 0
                                        ? `− ${formatINR(Math.abs(li.amount_inr))}`
                                        : formatINR(li.amount_inr)}
                                    </span>
                                  </div>
                                )
                              )}
                            </div>

                            <div className="mt-2.5 space-y-1.5 border-t border-hairline pt-2.5">
                              <div className="flex items-center justify-between gap-3 text-muted">
                                <span>
                                  {lang === "hi" ? "GST से पहले उप-योग (Subtotal)" : "Subtotal (Before GST)"}
                                </span>
                                <span className="font-mono font-medium tabular-nums text-ink">
                                  {formatINR(prem.subtotal_before_gst_inr)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3 text-muted">
                                <span>
                                  {prem.gst_rate_pct === 0
                                    ? lang === "hi"
                                      ? "भारतीय GST (0% — व्यक्तिगत बीमा छूट)"
                                      : "Indian GST (0% — Individual Policy Exempt)"
                                    : lang === "hi"
                                    ? `भारतीय GST (${prem.gst_rate_pct ?? 18}%)`
                                    : `Indian GST (${prem.gst_rate_pct ?? 18}%)`}
                                </span>
                                <span
                                  className={`font-mono font-semibold tabular-nums ${
                                    prem.gst_rate_pct === 0 ? "text-verdict-green" : "text-ink"
                                  }`}
                                >
                                  {prem.gst_rate_pct === 0
                                    ? lang === "hi"
                                      ? "₹0 (छूट)"
                                      : "₹0 (Exempt)"
                                    : formatINR(prem.gst_amount_inr)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3 border-t border-hairline pt-2 text-sm font-semibold text-ink">
                                <span>
                                  {lang === "hi"
                                    ? "अनुमानित कुल देय राशि (मध्यमान)"
                                    : "Estimated Total Payable (Midpoint)"}
                                </span>
                                <span className="font-mono tabular-nums text-sage">
                                  {formatINR(prem.total_payable_mid_inr)}/
                                  {lang === "hi" ? "वर्ष" : "yr"}
                                </span>
                              </div>
                            </div>

                            {prem.gst_rule_note && (
                              <p className="mt-2.5 rounded-xl border border-hairline bg-surface/80 px-3 py-2 text-[11px] leading-relaxed text-muted">
                                <strong className="font-semibold text-ink">
                                  {lang === "hi" ? "GST नियम नोट: " : "GST Rule Note: "}
                                </strong>
                                {prem.gst_rule_note}
                              </p>
                            )}
                          </div>
                        )}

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
