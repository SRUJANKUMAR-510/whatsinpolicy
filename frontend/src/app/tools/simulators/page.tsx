"use client";

import React, { useState } from "react";
import {
  HeartPulse,
  Car,
  TrendingDown,
  Briefcase,
  ShieldCheck,
  Home,
  AlertOctagon,
  CheckCircle2,
  Info,
  RotateCcw,
} from "lucide-react";
import { formatINR } from "@/lib/localPrivacy";
import { useAppShell } from "@/components/shell/AppContext";

type SimTab = "health" | "motor" | "endowment" | "ghi" | "term_hlv" | "home_bgr";

function solveAnnualIRR(cashflows: number[]): number {
  const npv = (r: number) =>
    cashflows.reduce((acc, cf, idx) => acc + cf / Math.pow(1 + r, idx), 0);
  let lo = -0.9;
  let hi = 1.5;
  let fLo = npv(lo);
  if (fLo * npv(hi) > 0) return 0;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid);
    if (Math.abs(fMid) < 1e-6) return +(mid * 100).toFixed(2);
    if (fLo * fMid < 0) hi = mid;
    else {
      lo = mid;
      fLo = fMid;
    }
  }
  return +(((lo + hi) / 2) * 100).toFixed(2);
}

export default function SimulatorsPage() {
  const { lang, t } = useAppShell();
  const [tab, setTab] = useState<SimTab>("health");

  // 1. Health Room-Rent State (Clean Blank Initial Inputs)
  const [hSiStr, setHSiStr] = useState("");
  const [hBillStr, setHBillStr] = useState("");
  const [hDaysStr, setHDaysStr] = useState("");
  const [hRoomStr, setHRoomStr] = useState("");
  const [hCapPct, setHCapPct] = useState("1");
  const [hCopayStr, setHCopayStr] = useState("0");
  const [hConsCovered, setHConsCovered] = useState(false);

  const hSi = Number(hSiStr);
  const hBill = Number(hBillStr);
  const hDays = Number(hDaysStr);
  const hRoom = Number(hRoomStr);
  const hCap = Number(hCapPct);
  const hCopay = Number(hCopayStr || 0);
  const healthErr =
    (hSiStr !== "" && hSi <= 0) ||
    (hBillStr !== "" && hBill <= 0) ||
    (hDaysStr !== "" && hDays <= 0) ||
    (hRoomStr !== "" && hRoom <= 0)
      ? lang === "hi"
        ? "सम इंश्योर्ड, बिल, दिन और रूम रेंट सभी ₹0 से अधिक होने चाहिए।"
        : "Sum Insured, Hospital Bill, Days, and Room Rent must all be positive numbers (> 0)."
      : hCopay < 0 || hCopay > 80
      ? lang === "hi"
        ? "को-पे प्रतिशत 0% से 80% के बीच होना चाहिए।"
        : "Co-Pay percentage must be between 0% and 80%."
      : "";
  const healthReady = !healthErr && hSi > 0 && hBill > 0 && hDays > 0 && hRoom > 0;

  const eligibleRoom = hCap > 0 ? hSi * (hCap / 100) : Infinity;
  const consumables = Math.round(hBill * 0.1);
  const pharmImplants = Math.round(hBill * 0.25);
  const roomCharges = hRoom * hDays;
  const associate = Math.max(0, hBill - roomCharges - consumables - pharmImplants);
  const propRatio = hRoom > eligibleRoom ? eligibleRoom / hRoom : 1;
  const roomExcess = hRoom > eligibleRoom ? Math.round((hRoom - eligibleRoom) * hDays) : 0;
  const propCut = Math.round(associate * (1 - propRatio));
  const consCut = hConsCovered ? 0 : consumables;
  const admissible = Math.max(0, hBill - roomExcess - propCut - consCut);
  const copayCut = Math.round(admissible * (hCopay / 100));
  const healthInsurerPays = Math.min(hSi, Math.max(0, admissible - copayCut));
  const healthUserOop = Math.max(0, hBill - healthInsurerPays);

  // 2. Motor & Flood Lock State
  const [mAgeStr, setMAgeStr] = useState("");
  const [mRepairStr, setMRepairStr] = useState("");
  const [mScenario, setMScenario] = useState<"accident" | "flood">("accident");
  const [mZeroDep, setMZeroDep] = useState(false);
  const [mEngineProt, setMEngineProt] = useState(false);

  const mAge = Number(mAgeStr);
  const mRepair = Number(mRepairStr);
  const motorErr =
    mAgeStr !== "" && (mAge < 0 || mAge > 25)
      ? lang === "hi"
        ? "वाहन की आयु 0 से 25 वर्ष के बीच होनी चाहिए।"
        : "Vehicle age must be between 0 and 25 years."
      : mRepairStr !== "" && mRepair <= 0
      ? lang === "hi"
        ? "मरम्मत अनुमान ₹0 से अधिक होना चाहिए।"
        : "Workshop repair estimate must be greater than ₹0."
      : "";
  const motorReady = !motorErr && mRepair > 0 && mAgeStr !== "";
  const metalRate = mZeroDep
    ? 0
    : mAge < 1
    ? 0.05
    : mAge < 2
    ? 0.1
    : mAge < 3
    ? 0.15
    : mAge < 4
    ? 0.25
    : 0.35;
  const plasticRate = mZeroDep ? 0 : 0.5;
  const motorFloodRejected = mScenario === "flood" && !mEngineProt;
  const motorDep = motorFloodRejected
    ? mRepair
    : Math.round(mRepair * 0.45 * metalRate + mRepair * 0.3 * plasticRate + 1000);
  const motorInsurerPays = motorFloodRejected ? 0 : Math.max(0, mRepair - motorDep);

  // 3. Endowment / LIC IRR State
  const [ePremStr, setEPremStr] = useState("");
  const [eTermStr, setETermStr] = useState("");
  const [ePaidYrsStr, setEPaidYrsStr] = useState("");
  const [eMaturityStr, setEMaturityStr] = useState("");
  const [eAgeDaysStr, setEAgeDaysStr] = useState("");

  const ePrem = Number(ePremStr);
  const eTerm = Number(eTermStr);
  const ePaidYrs = Number(ePaidYrsStr || 0);
  const eMaturity = Number(eMaturityStr);
  const eAgeDays = Number(eAgeDaysStr || 999);
  const endowmentErr =
    (ePremStr !== "" && ePrem <= 0) || (eMaturityStr !== "" && eMaturity <= 0)
      ? lang === "hi"
        ? "प्रीमियम और मैच्योरिटी राशि ₹0 से अधिक होनी चाहिए।"
        : "Annual premium and maturity payout must be greater than ₹0."
      : eTermStr !== "" && (eTerm < 3 || eTerm > 50)
      ? lang === "hi"
        ? "पॉलिसी अवधि 3 से 50 वर्ष के बीच होनी चाहिए।"
        : "Policy term must be between 3 and 50 years."
      : ePaidYrs < 0 || (eTerm > 0 && ePaidYrs > eTerm)
      ? lang === "hi"
        ? "भुगतान किए गए वर्ष 0 से कुल अवधि के बीच होने चाहिए।"
        : "Years already paid must be between 0 and total policy term."
      : eAgeDaysStr !== "" && eAgeDays < 0
      ? lang === "hi"
        ? "पॉलिसी प्राप्ति के दिन ऋणात्मक नहीं हो सकते।"
        : "Days since policy delivery cannot be negative."
      : "";
  const endowmentReady = !endowmentErr && ePrem > 0 && eTerm >= 3 && eMaturity > 0;

  let fullIrr = 0;
  let fvReinvest = 0;
  let estSsv = 0;
  if (endowmentReady) {
    const cfs = Array(eTerm + 1).fill(0);
    for (let i = 0; i < eTerm; i++) cfs[i] = -ePrem;
    cfs[eTerm] = eMaturity;
    fullIrr = solveAnnualIRR(cfs);
    const remYrs = Math.max(1, eTerm - ePaidYrs);
    estSsv =
      ePaidYrs <= 1
        ? ePrem * 0.35
        : ePaidYrs === 2
        ? ePrem * 2 * 0.45
        : ePrem * ePaidYrs * 0.58;
    const rAlt = 0.11;
    fvReinvest = Math.round(
      estSsv * Math.pow(1 + rAlt, remYrs) +
        ePrem * ((Math.pow(1 + rAlt, remYrs) - 1) / rAlt) * (1 + rAlt)
    );
  }
  const inFreeLook = eAgeDaysStr !== "" && eAgeDays >= 0 && eAgeDays <= 30;

  // 4. Corporate GHI Gap State (Decimal Lakhs + Real IRDAI Zones)
  const [gCoverStr, setGCoverStr] = useState("");
  const [gZone, setGZone] = useState<"zone_1" | "zone_2" | "zone_3">("zone_1");
  const [gHasPersonal, setGHasPersonal] = useState(false);
  const [gSwitchSoon, setGSwitchSoon] = useState(false);

  const gCoverLakhs = Number(gCoverStr);
  const ghiErr =
    gCoverStr !== "" && (gCoverLakhs < 0 || gCoverLakhs > 200)
      ? lang === "hi"
        ? "ऑफ़िस GHI कवर 0 या अधिक (दशमलव मान्य) होना चाहिए।"
        : "Employer GHI cover must be 0 or greater (decimals like 3.5 are allowed)."
      : "";
  const ghiReady = !ghiErr && gCoverStr !== "" && gCoverLakhs >= 0;
  const recommendedTotalLakhs = gZone === "zone_1" ? 25 : gZone === "zone_2" ? 20 : 15;
  const superTopUpDed = Math.max(3, gCoverLakhs || 5);
  const superTopUpCover = Math.max(15, Math.round(recommendedTotalLakhs - superTopUpDed));

  // 5. NEW — Ideal Pure Term Cover (HLV Calculator)
  const [tAgeStr, setTAgeStr] = useState("");
  const [tIncomeStr, setTIncomeStr] = useState("");
  const [tLoansStr, setTLoansStr] = useState("");
  const [tExistingStr, setTExistingStr] = useState("");
  const [tAssetsStr, setTAssetsStr] = useState("");

  const tAge = Number(tAgeStr);
  const tIncome = Number(tIncomeStr);
  const tLoans = Number(tLoansStr || 0);
  const tExisting = Number(tExistingStr || 0);
  const tAssets = Number(tAssetsStr || 0);
  const termErr =
    tAgeStr !== "" && (tAge < 18 || tAge > 65)
      ? lang === "hi"
        ? "आयु 18 से 65 वर्ष के बीच होनी चाहिए।"
        : "Applicant age must be between 18 and 65 years."
      : tIncomeStr !== "" && tIncome <= 0
      ? lang === "hi"
        ? "वार्षिक आय ₹0 से अधिक होनी चाहिए।"
        : "Annual income must be greater than ₹0."
      : tLoans < 0 || tExisting < 0 || tAssets < 0
      ? lang === "hi"
        ? "लोन, मौजूदा कवर या बचत ऋणात्मक नहीं हो सकती।"
        : "Loans, existing cover, and liquid savings cannot be negative."
      : "";
  const termReady = !termErr && tAge >= 18 && tIncome > 0;
  const hlvMultiplier = tAge <= 35 ? 20 : tAge <= 45 ? 15 : tAge <= 55 ? 12 : 10;
  const rawNeed = tIncome * hlvMultiplier + tLoans;
  const netTermCoverNeeded = Math.max(0, Math.round(rawNeed - tExisting - tAssets));

  // 6. NEW — Home Rebuilding (BGR) Under-Insurance Simulator
  const [bAreaStr, setBAreaStr] = useState("");
  const [bRateStr, setBRateStr] = useState("2800");
  const [bInsuredStr, setBInsuredStr] = useState("");
  const [bLossStr, setBLossStr] = useState("");

  const bArea = Number(bAreaStr);
  const bRate = Number(bRateStr);
  const bInsured = Number(bInsuredStr);
  const bLoss = Number(bLossStr);
  const bgrErr =
    (bAreaStr !== "" && bArea <= 0) ||
    (bRateStr !== "" && bRate <= 0) ||
    (bInsuredStr !== "" && bInsured <= 0) ||
    (bLossStr !== "" && bLoss <= 0)
      ? lang === "hi"
        ? "सभी मान ₹0 से अधिक सकारात्मक संख्या होनी चाहिए।"
        : "All values must be positive numbers greater than 0."
      : "";
  const bgrReady = !bgrErr && bArea > 0 && bRate > 0 && bInsured > 0 && bLoss > 0;
  const trueRebuildCost = Math.round(bArea * bRate);
  const underInsuredRatio = trueRebuildCost > 0 ? Math.min(1, bInsured / trueRebuildCost) : 1;
  const legacyFirePayout = Math.min(bInsured, Math.round(bLoss * underInsuredRatio));
  const bgrPayout = Math.min(bInsured, bLoss); // IRDAI Bharat Griha Raksha mandatory waiver of under-insurance!
  const bgrSavings = Math.max(0, bgrPayout - legacyFirePayout);

  const tabs: { k: SimTab; l: string; i: React.ElementType }[] = [
    { k: "health", l: t.simulators.tabHealth, i: HeartPulse },
    { k: "motor", l: t.simulators.tabMotor, i: Car },
    { k: "endowment", l: t.simulators.tabEndowment, i: TrendingDown },
    { k: "ghi", l: t.simulators.tabGhi, i: Briefcase },
    { k: "term_hlv", l: t.simulators.tabTermHlv, i: ShieldCheck },
    { k: "home_bgr", l: t.simulators.tabHomeBgr, i: Home },
  ];

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">{t.simulators.eyebrow}</span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.simulators.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{t.simulators.sub}</p>
      </div>

      {/* Mandatory Educational Disclaimer */}
      <div className="rounded-2xl border border-copper/35 bg-copper/10 px-5 py-3.5 text-xs leading-relaxed text-ink">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-copper" />
          <div>
            <strong className="font-semibold text-ink">{t.simulators.disclaimerTitle}</strong>{" "}
            {t.simulators.disclaimerBody}
          </div>
        </div>
      </div>

      {/* 6 Simulator Tabs — Single-Row Scrollable on Mobile, Wrapped on Desktop */}
      <div className="relative">
        <div className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto pb-1 pr-6 sm:flex-wrap sm:overflow-visible sm:pr-0">
          {tabs.map((item) => {
            const Icon = item.i;
            const active = tab === item.k;
            return (
              <button
                key={item.k}
                type="button"
                onClick={() => setTab(item.k)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:px-4 ${
                  active
                    ? "border-sage bg-sage text-[rgb(var(--accent-sage-ink))] shadow-sm"
                    : "border-sage/30 bg-sage/[0.06] text-sage hover:bg-sage/15"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-[rgb(var(--accent-sage-ink))]" : "text-sage"}`} />
                {item.l}
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-canvas to-transparent sm:hidden"
        />
      </div>

      {/* TAB 1: HEALTH CLAIM SIMULATOR */}
      {tab === "health" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="editorial-eyebrow">
                {lang === "hi"
                  ? "अपनी पॉलिसी और अस्पताल बिल के आंकड़े भरें"
                  : "Enter Your Policy & Hospital Bill Figures"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setHSiStr("");
                  setHBillStr("");
                  setHDaysStr("");
                  setHRoomStr("");
                  setHCopayStr("0");
                }}
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" /> {t.simulators.resetBtn}
              </button>
            </div>
            <div className="grid items-end gap-3.5 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पॉलिसी सम इंश्योर्ड (₹) *" : "Policy Sum Insured (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={hSiStr}
                  onChange={(e) => setHSiStr(e.target.value)}
                  placeholder="e.g. 500000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कुल अस्पताल बिल (₹) *" : "Total Hospital Bill (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={hBillStr}
                  onChange={(e) => setHBillStr(e.target.value)}
                  placeholder="e.g. 450000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "भर्ती दिन *" : "Days Admitted *"}
                </label>
                <input
                  type="number"
                  min={1}
                  value={hDaysStr}
                  onChange={(e) => setHDaysStr(e.target.value)}
                  placeholder="e.g. 5"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वास्तविक रूम रेंट / दिन (₹) *" : "Actual Room Rent / Day (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={hRoomStr}
                  onChange={(e) => setHRoomStr(e.target.value)}
                  placeholder="e.g. 10000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "पॉलिसी रूम-रेंट सीमा" : "Policy Room-Rent Cap"}
                </label>
                <select
                  value={hCapPct}
                  onChange={(e) => setHCapPct(e.target.value)}
                  className="field-input"
                >
                  <option value="1">
                    {lang === "hi" ? "सम इंश्योर्ड का 1% / दिन" : "1% of Sum Insured / day"}
                  </option>
                  <option value="2">
                    {lang === "hi" ? "सम इंश्योर्ड का 2% / दिन" : "2% of Sum Insured / day"}
                  </option>
                  <option value="0">
                    {lang === "hi" ? "कोई रूम-रेंट सीमा नहीं" : "No Room-Rent Limit (Zero Cap)"}
                  </option>
                </select>
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अनिवार्य को-पे (%)" : "Mandatory Co-Pay (%)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={hCopayStr}
                  onChange={(e) => setHCopayStr(e.target.value)}
                  placeholder="0"
                  className="field-input font-mono"
                />
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={hConsCovered}
                onChange={(e) => setHConsCovered(e.target.checked)}
                className="accent-sage"
              />
              {lang === "hi"
                ? "कंज्यूमेबल्स (Non-Medical List I–IV) पॉलिसी में कवर हैं"
                : "Consumables (Non-Medical List I–IV) Covered in Policy"}
            </label>
            {healthErr && (
              <div className="rounded-xl border border-verdict-red/30 bg-verdict-red/10 px-3.5 py-2 text-xs font-medium text-verdict-red">
                {healthErr}
              </div>
            )}
          </div>

          <div className="bento-card flex flex-col justify-between rounded-[20px] p-6 lg:col-span-6">
            {!healthReady ? (
              <div className="my-auto py-8 text-center">
                <HeartPulse className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "सटीक बंटवारा देखने के लिए सम इंश्योर्ड, बिल, दिन और रूम रेंट भरें।"
                    : "Enter Sum Insured, Hospital Bill, Days, and Room Rent to see the exact split."}
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                <div className="editorial-eyebrow">
                  {lang === "hi" ? "अनुमानित क्लेम बंटवारा" : "Estimated Settlement Breakdown"}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4">
                    <div className="editorial-eyebrow text-verdict-green">
                      {t.simulators.insurerPays}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-green">
                      {formatINR(healthInsurerPays)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 p-4">
                    <div className="editorial-eyebrow text-verdict-red">
                      {t.simulators.yourOutOfPocket}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-red">
                      {formatINR(healthUserOop)}
                    </div>
                  </div>
                </div>
                <div className="space-y-2 rounded-2xl border border-hairline bg-surface p-4 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">
                      {lang === "hi" ? "अतिरिक्त रूम रेंट कटौती" : "Room-Rent Excess Cut"}
                    </span>
                    <span className="text-ink">{formatINR(roomExcess)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">
                      {lang === "hi" ? "आनुपातिक सर्जन/OT कटौती" : "Proportionate Surgeon/OT Cut"}
                    </span>
                    <span className="font-semibold text-verdict-red">{formatINR(propCut)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">
                      {lang === "hi" ? "कंज्यूमेबल्स (~10%)" : "Non-Payable Consumables (~10%)"}
                    </span>
                    <span className="text-ink">{formatINR(consCut)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">
                      {lang === "hi" ? `अनिवार्य को-पे (${hCopay}%)` : `Mandatory Co-Pay (${hCopay}%)`}
                    </span>
                    <span className="text-ink">{formatINR(copayCut)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MOTOR & FLOOD LOCK SIMULATOR */}
      {tab === "motor" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <span className="editorial-eyebrow">
              {lang === "hi" ? "वाहन और मरम्मत विवरण भरें" : "Enter Vehicle & Repair Estimate Details"}
            </span>
            <div className="grid items-end gap-3.5 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वाहन की आयु (वर्ष) *" : "Vehicle Age (Years) *"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  step="any"
                  value={mAgeStr}
                  onChange={(e) => setMAgeStr(e.target.value)}
                  placeholder="e.g. 3"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वर्कशॉप मरम्मत खर्च (₹) *" : "Workshop Repair Estimate (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={mRepairStr}
                  onChange={(e) => setMRepairStr(e.target.value)}
                  placeholder="e.g. 180000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field sm:col-span-2">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "क्लेम स्थिति" : "Claim Scenario"}
                </label>
                <select
                  value={mScenario}
                  onChange={(e) => setMScenario(e.target.value as "accident" | "flood")}
                  className="field-input"
                >
                  <option value="accident">
                    {lang === "hi" ? "दुर्घटना / टक्कर मरम्मत" : "Collision / Accident Repair"}
                  </option>
                  <option value="flood">
                    {lang === "hi"
                      ? "मानसून जलभराव / हाइड्रोस्टैटिक इंजन लॉक"
                      : "Monsoon Waterlogging / Hydrostatic Engine Lock"}
                  </option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={mZeroDep}
                  onChange={(e) => setMZeroDep(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "ज़ीरो डेप्रिसिएशन ऐड-ऑन सक्रिय" : "Zero Depreciation Add-On Active"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={mEngineProt}
                  onChange={(e) => setMEngineProt(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi" ? "इंजन / फ्लड प्रोटेक्ट सक्रिय" : "Engine / Hydrostatic Protect Active"}
              </label>
            </div>
            {motorErr && (
              <div className="rounded-xl border border-verdict-red/30 bg-verdict-red/10 px-3.5 py-2 text-xs font-medium text-verdict-red">
                {motorErr}
              </div>
            )}
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!motorReady ? (
              <div className="py-8 text-center">
                <Car className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "डेप्रिसिएशन और बाढ़ जोखिम देखने के लिए वाहन आयु व मरम्मत खर्च भरें।"
                    : "Enter Vehicle Age and Workshop Repair Estimate to compute depreciation & flood risk."}
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                {motorFloodRejected && (
                  <div className="flex items-start gap-2 rounded-2xl border border-verdict-red/35 bg-verdict-red/10 p-3.5 text-xs text-verdict-red">
                    <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      <strong>
                        {lang === "hi" ? "हाइड्रोस्टैटिक लॉक जोखिम:" : "HYDROSTATIC LOCK TRAP:"}
                      </strong>{" "}
                      {lang === "hi"
                        ? "इंजन प्रोटेक्ट के बिना जलभराव में इंजन सीज़ होने पर 100% क्लेम अस्वीकार हो सकता है।"
                        : "Without Engine Protect, starting a waterlogged vehicle is classified as consequential loss (100% rejected)."}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4">
                    <div className="editorial-eyebrow text-verdict-green">
                      {t.simulators.insurerPays}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-green">
                      {formatINR(motorInsurerPays)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 p-4">
                    <div className="editorial-eyebrow text-verdict-red">
                      {t.simulators.yourOutOfPocket}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-red">
                      {formatINR(motorDep)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ENDOWMENT / LIC IRR SIMULATOR */}
      {tab === "endowment" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <span className="editorial-eyebrow">
              {lang === "hi"
                ? "LIC / एंडोमेंट / ULIP पॉलिसी के आंकड़े भरें"
                : "Enter Traditional Endowment / LIC / ULIP Figures"}
            </span>
            <div className="grid items-end gap-3.5 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वार्षिक प्रीमियम (₹) *" : "Annual Premium (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={ePremStr}
                  onChange={(e) => setEPremStr(e.target.value)}
                  placeholder="e.g. 60000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कुल अवधि (वर्ष) *" : "Total Policy Term (Years) *"}
                </label>
                <input
                  type="number"
                  min={3}
                  max={50}
                  value={eTermStr}
                  onChange={(e) => setETermStr(e.target.value)}
                  placeholder="e.g. 20"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अब तक भरे गए वर्ष" : "Years Already Paid"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={ePaidYrsStr}
                  onChange={(e) => setEPaidYrsStr(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अनुमानित मैच्योरिटी राशि (₹) *" : "Expected Maturity Payout (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={eMaturityStr}
                  onChange={(e) => setEMaturityStr(e.target.value)}
                  placeholder="e.g. 2050000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field sm:col-span-2">
                <label className="editorial-eyebrow">
                  {lang === "hi"
                    ? "पॉलिसी मिलने के कितने दिन हुए? (30-दिन फ्री-लुक जांच)"
                    : "Days Since Policy Delivery (30-Day Free-Look Check)"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={eAgeDaysStr}
                  onChange={(e) => setEAgeDaysStr(e.target.value)}
                  placeholder="e.g. 15 if brand new, or 400"
                  className="field-input font-mono"
                />
              </div>
            </div>
            {endowmentErr && (
              <div className="rounded-xl border border-verdict-red/30 bg-verdict-red/10 px-3.5 py-2 text-xs font-medium text-verdict-red">
                {endowmentErr}
              </div>
            )}
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!endowmentReady ? (
              <div className="py-8 text-center">
                <TrendingDown className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "असली वार्षिक रिटर्न (IRR) देखने के लिए प्रीमियम, अवधि और मैच्योरिटी राशि भरें।"
                    : "Enter Annual Premium, Term, and Expected Maturity to calculate actual annual return (IRR)."}
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                {inFreeLook && (
                  <div className="rounded-2xl border border-verdict-green/35 bg-verdict-green/10 p-3.5 text-xs font-semibold text-verdict-green">
                    {lang === "hi"
                      ? "IRDAI 30-दिन फ्री-लुक अवधि सक्रिय: आप लगभग 100% रिफंड के साथ पॉलिसी रद्द कर सकते हैं!"
                      : "IRDAI 30-DAY FREE-LOOK ACTIVE: You can legally cancel now for a near-100% refund!"}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">
                      {lang === "hi" ? "पॉलिसी का शुद्ध IRR" : "Policy Net IRR"}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-copper">
                      {fullIrr}% p.a.
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">
                      {lang === "hi" ? "11% इंडेक्स विकल्प" : "11% Index Alternative"}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-sage">
                      {formatINR(fvReinvest)}
                    </div>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  {lang === "hi"
                    ? `अनुमानित IRDAI स्पेशल सरेंडर वैल्यू: ${formatINR(Math.round(estSsv))}। `
                    : `Estimated IRDAI Year-1+ Special Surrender Value: ${formatINR(Math.round(estSsv))}. `}
                  {fullIrr < 6.0
                    ? lang === "hi"
                      ? "इस पॉलिसी का रिटर्न महंगाई (~6%) से कम है। फ्री-लुक, पेड-अप या प्योर टर्म + इंडेक्स विकल्प की तुलना करें।"
                      : "Your policy's net return trails inflation (~6%). Evaluate Free-Look, Paid-Up, or Surrender + Pure Term + Index Fund."
                    : lang === "hi"
                    ? "गारंटीड विकल्प के हिसाब से रिटर्न संतुलित है—बदलने से पहले अपनी नकदी ज़रूरत जांचें।"
                    : "Return is competitive for a guaranteed product—compare against your liquidity needs before exiting."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CORPORATE GHI GAP */}
      {tab === "ghi" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <span className="editorial-eyebrow">
              {lang === "hi"
                ? "अपने ऑफ़िस ग्रुप हेल्थ (GHI) का विवरण भरें"
                : "Enter Your Employer Group Health (GHI) Details"}
            </span>
            <div className="grid items-end gap-3.5 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi"
                    ? "ऑफ़िस GHI कवर (₹ लाख — दशमलव मान्य) *"
                    : "Employer GHI Cover (₹ Lakhs) *"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={gCoverStr}
                  onChange={(e) => setGCoverStr(e.target.value)}
                  placeholder="e.g. 5 or 3.5"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "IRDAI अस्पताल ज़ोन" : "IRDAI Hospital Zone"}
                </label>
                <select
                  value={gZone}
                  onChange={(e) => setGZone(e.target.value as "zone_1" | "zone_2" | "zone_3")}
                  className="field-input"
                >
                  <option value="zone_1">Zone 1 — Delhi NCR / Mumbai / Gujarat (Target ₹25L)</option>
                  <option value="zone_2">Zone 2 — BLR / HYD / CHN / Pune / KOL (Target ₹20L)</option>
                  <option value="zone_3">Zone 3 — Rest of India (Target ₹15L)</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-ink">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={gHasPersonal}
                  onChange={(e) => setGHasPersonal(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi"
                  ? "मेरे पास पहले से पर्सनल बेस हेल्थ पॉलिसी है"
                  : "I Already Own a Personal Base Health Policy"}
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={gSwitchSoon}
                  onChange={(e) => setGSwitchSoon(e.target.checked)}
                  className="accent-sage"
                />
                {lang === "hi"
                  ? "अगले 2 वर्षों में नौकरी बदलने की संभावना"
                  : "May Switch Jobs / Layoff Risk in Next 2 Years"}
              </label>
            </div>
            {ghiErr && (
              <div className="rounded-xl border border-verdict-red/30 bg-verdict-red/10 px-3.5 py-2 text-xs font-medium text-verdict-red">
                {ghiErr}
              </div>
            )}
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!ghiReady ? (
              <div className="py-8 text-center">
                <Briefcase className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "बेस + सुपर टॉप-अप सुझाव पाने के लिए अपना ऑफ़िस GHI कवर (₹ लाख में) भरें।"
                    : "Enter your employer GHI cover in Lakhs to plan your Base + Super Top-Up protection."}
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-sage/30 bg-sage/10 px-3 py-1 font-mono text-[11px] font-semibold text-sage">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {lang === "hi" ? "अनुशंसित सुरक्षा ढांचा" : "Recommended Protection Setup"}
                </div>
                <h3 className="font-serif text-2xl font-medium text-ink">
                  {lang === "hi"
                    ? `₹${gCoverLakhs}L ऑफ़िस GHI + ₹${superTopUpCover}L एग्रीगेट सुपर टॉप-अप (₹${superTopUpDed}L डिडक्टिबल)`
                    : `Keep ₹${gCoverLakhs}L Office GHI + Add ₹${superTopUpCover}L Aggregate Super Top-Up (₹${superTopUpDed}L Deductible)`}
                </h3>
                <p className="text-xs leading-relaxed text-muted">
                  {!gHasPersonal || gSwitchSoon
                    ? lang === "hi"
                      ? "निरंतरता चेतावनी: नौकरी बदलते ही ऑफ़िस बीमा खत्म हो जाता है। स्वस्थ रहते हुए ₹10L की अपनी पर्सनल पॉलिसी शुरू करें ताकि 36-माह PED और 60-माह IRDAI सुरक्षा घड़ी चल पड़े।"
                      : "Continuity Warning: Employer cover vanishes on job change or layoff. Start an independent ₹10L personal base policy while healthy so your 36m PED & 60m IRDAI moratorium clocks start immediately."
                    : lang === "hi"
                    ? "मज़बूत आधार! अपनी पर्सनल पॉलिसी के साथ एग्रीगेट-डिडक्टिबल सुपर टॉप-अप जोड़ें (यह साल के सभी बिलों को जोड़कर गणना करता है)।"
                    : "Strong foundation! Pair your existing personal base with an aggregate-deductible Super Top-Up (counts cumulative annual bills rather than a single-claim Top-Up)."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: NEW — IDEAL PURE TERM COVER (HLV CALCULATOR) */}
      {tab === "term_hlv" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <span className="editorial-eyebrow">
              {lang === "hi"
                ? "अपनी आय, लोन और मौजूदा जीवन कवर भरें"
                : "Enter Income, Liabilities & Existing Life Cover"}
            </span>
            <div className="grid items-end gap-3.5 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "आपकी आयु (18–65) *" : "Your Age (18–65) *"}
                </label>
                <input
                  type="number"
                  min={18}
                  max={65}
                  value={tAgeStr}
                  onChange={(e) => setTAgeStr(e.target.value)}
                  placeholder="e.g. 32"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "वार्षिक आय (₹) *" : "Annual Income (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={tIncomeStr}
                  onChange={(e) => setTIncomeStr(e.target.value)}
                  placeholder="e.g. 1500000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "बकाया होम/अन्य लोन (₹)" : "Outstanding Loans (₹)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={tLoansStr}
                  onChange={(e) => setTLoansStr(e.target.value)}
                  placeholder="e.g. 4000000"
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
                  value={tExistingStr}
                  onChange={(e) => setTExistingStr(e.target.value)}
                  placeholder="e.g. 5000000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field sm:col-span-2">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "तरल बचत व निवेश (FD / MF / EPF) (₹)" : "Liquid Savings & Investments (FD / MF / EPF) (₹)"}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={tAssetsStr}
                  onChange={(e) => setTAssetsStr(e.target.value)}
                  placeholder="e.g. 1500000"
                  className="field-input font-mono"
                />
              </div>
            </div>
            {termErr && (
              <div className="rounded-xl border border-verdict-red/30 bg-verdict-red/10 px-3.5 py-2 text-xs font-medium text-verdict-red">
                {termErr}
              </div>
            )}
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!termReady ? (
              <div className="py-8 text-center">
                <ShieldCheck className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "अपनी सही प्योर टर्म कवर राशि जानने के लिए आयु और वार्षिक आय भरें।"
                    : "Enter your age and annual income to calculate your ideal pure term cover (HLV)."}
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                <div className="editorial-eyebrow">
                  {lang === "hi"
                    ? `आय गुणक (${hlvMultiplier}×) + लोन − मौजूदा संपत्ति`
                    : `Income Replacement (${hlvMultiplier}×) + Loans − Existing Cushion`}
                </div>
                <div className="rounded-2xl border border-sage/30 bg-sage/10 p-5">
                  <div className="editorial-eyebrow text-sage">
                    {lang === "hi" ? "अनुशंसित अतिरिक्त प्योर टर्म कवर" : "Recommended Additional Pure Term Cover"}
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-sage">
                    {formatINR(netTermCoverNeeded)}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  {netTermCoverNeeded === 0
                    ? lang === "hi"
                      ? "आपका मौजूदा जीवन कवर और बचत आपकी आय-सुरक्षा व लोन की ज़रूरत पूरी करते हैं।"
                      : "Your existing life cover and liquid assets already meet your calculated family protection target."
                    : lang === "hi"
                    ? "हमेशा शुद्ध (Pure) टर्म प्लान लें, न कि महंगा रिटर्न-ऑफ़-प्रीमियम या एंडोमेंट प्लान। यदि होम लोन बड़ा है, तो इसे नियमित टर्म कवर में शामिल करें।"
                    : "Choose a simple Pure Term policy (avoid Return-of-Premium add-ons). Keep cover active until retirement age (typically 60–65) rather than paying extra for age-85 whole-life terms."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: NEW — HOME REBUILDING (BGR) UNDER-INSURANCE SIMULATOR */}
      {tab === "home_bgr" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <span className="editorial-eyebrow">
              {lang === "hi"
                ? "घर के निर्माण क्षेत्र और क्लेम स्थिति के आंकड़े भरें"
                : "Enter Home Carpet Area, Rebuild Rate & Policy Cover"}
            </span>
            <div className="grid items-end gap-3.5 sm:grid-cols-2">
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "कार्पेट क्षेत्र (वर्ग फुट) *" : "Carpet Area (sq.ft.) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={bAreaStr}
                  onChange={(e) => setBAreaStr(e.target.value)}
                  placeholder="e.g. 1400"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "निर्माण दर (₹ / वर्ग फुट) *" : "Rebuild Cost Rate (₹ / sq.ft.) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={bRateStr}
                  onChange={(e) => setBRateStr(e.target.value)}
                  placeholder="e.g. 2800"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "आपकी पॉलिसी सम इंश्योर्ड (₹) *" : "Policy Sum Insured (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={bInsuredStr}
                  onChange={(e) => setBInsuredStr(e.target.value)}
                  placeholder="e.g. 2500000"
                  className="field-input font-mono"
                />
              </div>
              <div className="form-field">
                <label className="editorial-eyebrow">
                  {lang === "hi" ? "अनुमानित क्षति / मरम्मत क्लेम (₹) *" : "Estimated Damage Claim (₹) *"}
                </label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={bLossStr}
                  onChange={(e) => setBLossStr(e.target.value)}
                  placeholder="e.g. 1200000"
                  className="field-input font-mono"
                />
              </div>
            </div>
            {bgrErr && (
              <div className="rounded-xl border border-verdict-red/30 bg-verdict-red/10 px-3.5 py-2 text-xs font-medium text-verdict-red">
                {bgrErr}
              </div>
            )}
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!bgrReady ? (
              <div className="py-8 text-center">
                <Home className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  {lang === "hi"
                    ? "भारत गृह रक्षा (BGR) बनाम पुरानी फ़ायर पॉलिसी की कटौती देखने के लिए आंकड़े भरें।"
                    : "Enter carpet area, rebuild rate, sum insured, and damage estimate to compare Bharat Griha Raksha vs. legacy under-insurance penalties."}
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                <div className="editorial-eyebrow">
                  {lang === "hi" ? "असली पुनर्निर्माण लागत:" : "True Structure Rebuild Cost:"}{" "}
                  <span className="text-ink">{formatINR(trueRebuildCost)}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4">
                    <div className="editorial-eyebrow text-verdict-green">
                      {lang === "hi" ? "भारत गृह रक्षा (BGR) भुगतान" : "Bharat Griha Raksha Payout"}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-green">
                      {formatINR(bgrPayout)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-verdict-amber/30 bg-verdict-amber/10 p-4">
                    <div className="editorial-eyebrow text-verdict-amber">
                      {lang === "hi" ? "पुरानी फ़ायर पॉलिसी (Average Clause)" : "Legacy Fire Policy Payout"}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-amber">
                      {formatINR(legacyFirePayout)}
                    </div>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  {bgrSavings > 0
                    ? lang === "hi"
                      ? `IRDAI की भारत गृह रक्षा (BGR) पॉलिसी में 'अंडर-इंश्योरेंस छूट' अनिवार्य है—यह आपको ${formatINR(bgrSavings)} की आनुपातिक कटौती से बचाती है!`
                      : `IRDAI's Bharat Griha Raksha (BGR) policy carries a mandatory Waiver of Under-Insurance—protecting you from a ${formatINR(bgrSavings)} average-clause cut!`
                    : lang === "hi"
                    ? "आपकी सम इंश्योर्ड वास्तविक पुनर्निर्माण लागत के बराबर या अधिक है—यह सुरक्षित स्तर है।"
                    : "Your Sum Insured matches or exceeds true reconstruction cost—no under-insurance gap detected."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
