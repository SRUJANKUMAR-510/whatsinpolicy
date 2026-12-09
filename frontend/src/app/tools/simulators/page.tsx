"use client";

import React, { useState } from "react";
import {
  HeartPulse,
  Car,
  TrendingDown,
  Briefcase,
  AlertOctagon,
  CheckCircle2,
  Info,
  RotateCcw,
} from "lucide-react";
import { formatINR } from "@/lib/localPrivacy";

function solveAnnualIRR(cashflows: number[]): number {
  const npv = (r: number) =>
    cashflows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0);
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
  const [tab, setTab] = useState<"health" | "motor" | "endowment" | "ghi">("health");

  // 1. Health Room-Rent State (Clean Blank Initial Inputs — Zero Prefilled User Numbers!)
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
  const healthReady = hSi > 0 && hBill > 0 && hDays > 0 && hRoom > 0;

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

  // 2. Motor State (Blank Initial Inputs)
  const [mAgeStr, setMAgeStr] = useState("");
  const [mRepairStr, setMRepairStr] = useState("");
  const [mScenario, setMScenario] = useState<"accident" | "flood">("accident");
  const [mZeroDep, setMZeroDep] = useState(false);
  const [mEngineProt, setMEngineProt] = useState(false);

  const mAge = Number(mAgeStr);
  const mRepair = Number(mRepairStr);
  const motorReady = mRepair > 0 && mAgeStr !== "";
  const metalRate = mZeroDep ? 0 : mAge < 1 ? 0.05 : mAge < 2 ? 0.1 : mAge < 3 ? 0.15 : mAge < 4 ? 0.25 : 0.35;
  const plasticRate = mZeroDep ? 0 : 0.5;
  const motorFloodRejected = mScenario === "flood" && !mEngineProt;
  const motorDep = motorFloodRejected
    ? mRepair
    : Math.round(mRepair * 0.45 * metalRate + mRepair * 0.3 * plasticRate + 1000);
  const motorInsurerPays = motorFloodRejected ? 0 : Math.max(0, mRepair - motorDep);

  // 3. Endowment / LIC Exit State (Blank Initial Inputs)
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
  const endowmentReady = ePrem > 0 && eTerm >= 5 && eMaturity > 0;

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
      ePaidYrs <= 1 ? ePrem * 0.35 : ePaidYrs === 2 ? ePrem * 2 * 0.45 : ePrem * ePaidYrs * 0.58;
    const rAlt = 0.11;
    fvReinvest = Math.round(
      estSsv * Math.pow(1 + rAlt, remYrs) +
        ePrem * ((Math.pow(1 + rAlt, remYrs) - 1) / rAlt) * (1 + rAlt)
    );
  }
  const inFreeLook = eAgeDaysStr !== "" && eAgeDays <= 30;

  // 4. Corporate GHI State (Blank Initial Input)
  const [gCoverStr, setGCoverStr] = useState("");
  const [gCityTier, setGCityTier] = useState<"metro" | "tier1" | "tier2">("metro");
  const [gHasPersonal, setGHasPersonal] = useState(false);
  const [gSwitchSoon, setGSwitchSoon] = useState(false);

  const gCoverLakhs = Number(gCoverStr);
  const ghiReady = gCoverStr !== "" && gCoverLakhs >= 0;
  const recommendedTotalLakhs = gCityTier === "metro" ? 20 : gCityTier === "tier1" ? 15 : 10;
  const superTopUpDed = Math.max(3, gCoverLakhs || 5);
  const superTopUpCover = Math.max(15, recommendedTotalLakhs - superTopUpDed);

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-hairline pb-5">
        <span className="editorial-eyebrow text-sage">
          Zero LLM Arithmetic · Pure Deterministic Indian Clause Math
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Interactive ₹ Claim, Endowment Exit IRR &amp; Corporate Gap Simulators
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Enter your real policy numbers below to calculate proportionate room-rent cuts, monsoon
          hydrostatic lock exposure, LIC/endowment net IRR, and corporate Super Top-Up deductibles.
        </p>
      </div>

      {/* C3 Mandatory Prominent Educational Disclaimer inside Rupee Simulators */}
      <div className="rounded-2xl border border-copper/35 bg-copper/10 px-5 py-3.5 text-xs leading-relaxed text-ink">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-copper" />
          <div>
            <strong className="font-semibold text-ink">
              Educational Math Disclaimer (₹ Simulators):
            </strong>{" "}
            All rupee outputs below are <strong>deterministic educational illustrations</strong>{" "}
            computed from standard IRDAI clause mechanics (proportionate room-rent deduction, IMT
            depreciation slabs, IRDAI 2024 Special Surrender Value estimates, and XIRR formulas)
            using the assumptions you type. Actual claim settlements, hospital tariff negotiations,
            bonus declarations, and surrender payouts depend strictly on your insurer&rsquo;s signed
            Policy Wording, Customer Information Sheet (CIS), and surveyor/TPA clinical review.
            This is not binding legal, tax, or investment advice.
          </div>
        </div>
      </div>

      {/* Segmented Simulator Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: "health", l: "Health Room-Rent Cut", i: HeartPulse },
          { k: "motor", l: "Motor & Flood Lock", i: Car },
          { k: "endowment", l: "LIC / Endowment IRR Exit", i: TrendingDown },
          { k: "ghi", l: "Corporate GHI Gap", i: Briefcase },
        ].map((item) => {
          const Icon = item.i;
          const active = tab === item.k;
          return (
            <button
              key={item.k}
              onClick={() => setTab(item.k as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "border-ink bg-ink text-canvas shadow-pill"
                  : "border-hairline bg-elevated text-muted hover:border-sage/40 hover:text-ink"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? "text-copper" : "text-sage"}`} />
              {item.l}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HEALTH CLAIM SIMULATOR */}
      {tab === "health" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <span className="editorial-eyebrow">Enter Your Policy &amp; Hospital Bill Figures</span>
              <button
                type="button"
                onClick={() => {
                  setHSiStr("");
                  setHBillStr("");
                  setHDaysStr("");
                  setHRoomStr("");
                  setHCopayStr("0");
                }}
                className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="editorial-eyebrow">Policy Sum Insured (₹) *</label>
                <input
                  type="number"
                  value={hSiStr}
                  onChange={(e) => setHSiStr(e.target.value)}
                  placeholder="e.g. 500000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Total Hospital Bill (₹) *</label>
                <input
                  type="number"
                  value={hBillStr}
                  onChange={(e) => setHBillStr(e.target.value)}
                  placeholder="e.g. 450000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Days Admitted *</label>
                <input
                  type="number"
                  value={hDaysStr}
                  onChange={(e) => setHDaysStr(e.target.value)}
                  placeholder="e.g. 5"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Actual Room Rent / Day (₹) *</label>
                <input
                  type="number"
                  value={hRoomStr}
                  onChange={(e) => setHRoomStr(e.target.value)}
                  placeholder="e.g. 10000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Policy Room-Rent Cap</label>
                <select
                  value={hCapPct}
                  onChange={(e) => setHCapPct(e.target.value)}
                  className="field-input mt-1.5"
                >
                  <option value="1">1% of Sum Insured / day</option>
                  <option value="2">2% of Sum Insured / day</option>
                  <option value="0">No Room-Rent Limit (Zero Cap)</option>
                </select>
              </div>
              <div>
                <label className="editorial-eyebrow">Mandatory Co-Pay (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={hCopayStr}
                  onChange={(e) => setHCopayStr(e.target.value)}
                  placeholder="0"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={hConsCovered}
                onChange={(e) => setHConsCovered(e.target.checked)}
                className="accent-sage"
              />
              Consumables (Non-Medical List I–IV) Covered in Policy
            </label>
          </div>

          <div className="bento-card flex flex-col justify-between rounded-[20px] p-6 lg:col-span-6">
            {!healthReady ? (
              <div className="my-auto py-8 text-center">
                <HeartPulse className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  Enter Sum Insured, Hospital Bill, Days, and Room Rent to see the exact split.
                </p>
                <p className="mt-1 text-xs text-muted">
                  Zero prefilled numbers—calculations update immediately as you type.
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                <div className="editorial-eyebrow">Deterministic Settlement Breakdown</div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4">
                    <div className="editorial-eyebrow text-verdict-green">Insurer Pays</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-green">
                      {formatINR(healthInsurerPays)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 p-4">
                    <div className="editorial-eyebrow text-verdict-red">Your Out-of-Pocket</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-red">
                      {formatINR(healthUserOop)}
                    </div>
                  </div>
                </div>
                <div className="space-y-2 rounded-2xl border border-hairline bg-surface p-4 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">Room-Rent Excess Cut</span>
                    <span className="text-ink">{formatINR(roomExcess)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Proportionate Surgeon/OT Cut</span>
                    <span className="font-semibold text-verdict-red">{formatINR(propCut)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Non-Payable Consumables (~10%)</span>
                    <span className="text-ink">{formatINR(consCut)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Mandatory Co-Pay ({hCopay}%)</span>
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
            <span className="editorial-eyebrow">Enter Vehicle &amp; Repair Estimate Details</span>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="editorial-eyebrow">Vehicle Age (Years) *</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={mAgeStr}
                  onChange={(e) => setMAgeStr(e.target.value)}
                  placeholder="e.g. 3"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Workshop Repair Estimate (₹) *</label>
                <input
                  type="number"
                  value={mRepairStr}
                  onChange={(e) => setMRepairStr(e.target.value)}
                  placeholder="e.g. 180000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="editorial-eyebrow">Claim Scenario</label>
                <select
                  value={mScenario}
                  onChange={(e) => setMScenario(e.target.value as any)}
                  className="field-input mt-1.5"
                >
                  <option value="accident">Collision / Accident Repair</option>
                  <option value="flood">Monsoon Waterlogging / Hydrostatic Engine Lock</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={mZeroDep} onChange={(e) => setMZeroDep(e.target.checked)} className="accent-sage" />
                Zero Depreciation Add-On Active
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={mEngineProt} onChange={(e) => setMEngineProt(e.target.checked)} className="accent-sage" />
                Engine / Hydrostatic Protect Active
              </label>
            </div>
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!motorReady ? (
              <div className="py-8 text-center">
                <Car className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  Enter Vehicle Age and Workshop Repair Estimate to compute depreciation &amp; flood risk.
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                {motorFloodRejected && (
                  <div className="flex items-start gap-2 rounded-2xl border border-verdict-red/35 bg-verdict-red/10 p-3.5 text-xs text-verdict-red">
                    <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      <strong>HYDROSTATIC LOCK REJECTION TRAP:</strong> Without Engine Protect,
                      starting a waterlogged vehicle is classified as consequential loss (100% rejected).
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4">
                    <div className="editorial-eyebrow text-verdict-green">Insurer Pays</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-verdict-green">
                      {formatINR(motorInsurerPays)}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 p-4">
                    <div className="editorial-eyebrow text-verdict-red">Your Out-of-Pocket</div>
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

      {/* TAB 3: ENDOWMENT / LIC EXIT IRR SIMULATOR */}
      {tab === "endowment" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-[20px] bg-surface p-6 lg:col-span-6">
            <span className="editorial-eyebrow">Enter Traditional Endowment / LIC / ULIP Numbers</span>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="editorial-eyebrow">Annual Premium (₹) *</label>
                <input
                  type="number"
                  value={ePremStr}
                  onChange={(e) => setEPremStr(e.target.value)}
                  placeholder="e.g. 60000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Total Policy Term (Years) *</label>
                <input
                  type="number"
                  value={eTermStr}
                  onChange={(e) => setETermStr(e.target.value)}
                  placeholder="e.g. 20"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Years Already Paid</label>
                <input
                  type="number"
                  value={ePaidYrsStr}
                  onChange={(e) => setEPaidYrsStr(e.target.value)}
                  placeholder="e.g. 2"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">Expected Maturity Payout (₹) *</label>
                <input
                  type="number"
                  value={eMaturityStr}
                  onChange={(e) => setEMaturityStr(e.target.value)}
                  placeholder="e.g. 2050000"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="editorial-eyebrow">Days Since Policy Delivery (Free-Look Check ≤ 30 Days)</label>
                <input
                  type="number"
                  value={eAgeDaysStr}
                  onChange={(e) => setEAgeDaysStr(e.target.value)}
                  placeholder="e.g. 15 if brand new, or 400"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!endowmentReady ? (
              <div className="py-8 text-center">
                <TrendingDown className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  Enter Annual Premium, Term, and Expected Maturity to compute true IRR &amp; exit math.
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-4">
                {inFreeLook && (
                  <div className="rounded-2xl border border-verdict-green/35 bg-verdict-green/10 p-3.5 text-xs font-semibold text-verdict-green">
                    IRDAI 30-DAY FREE-LOOK ACTIVE: You can legally cancel now for a near-100% refund!
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">Policy Net IRR</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-copper">
                      {fullIrr}% p.a.
                    </div>
                  </div>
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow">11% Index Alternative</div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-sage">
                      {formatINR(fvReinvest)}
                    </div>
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Estimated IRDAI Year-1+ Special Surrender Value: <strong>{formatINR(Math.round(estSsv))}</strong>.{" "}
                  {fullIrr < 6.0
                    ? "Your policy's net return trails inflation (~6%). Evaluate Free-Look, Paid-Up, or Surrender + Pure Term + Index Fund."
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
            <span className="editorial-eyebrow">Enter Your Employer Group Health (GHI) Details</span>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="editorial-eyebrow">Employer GHI Cover (₹ Lakhs) *</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={gCoverStr}
                  onChange={(e) => setGCoverStr(e.target.value)}
                  placeholder="e.g. 5"
                  className="field-input mt-1.5 font-mono"
                />
              </div>
              <div>
                <label className="editorial-eyebrow">City Tier</label>
                <select
                  value={gCityTier}
                  onChange={(e) => setGCityTier(e.target.value as any)}
                  className="field-input mt-1.5"
                >
                  <option value="metro">Metro (Target ₹20L Total)</option>
                  <option value="tier1">Tier-1 (Target ₹15L Total)</option>
                  <option value="tier2">Tier-2/3 (Target ₹10L Total)</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-ink">
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={gHasPersonal} onChange={(e) => setGHasPersonal(e.target.checked)} className="accent-sage" />
                I Already Own a Personal Base Health Policy
              </label>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={gSwitchSoon} onChange={(e) => setGSwitchSoon(e.target.checked)} className="accent-sage" />
                May Switch Jobs / Layoff Risk in Next 2 Years
              </label>
            </div>
          </div>

          <div className="bento-card flex flex-col justify-center rounded-[20px] p-6 lg:col-span-6">
            {!ghiReady ? (
              <div className="py-8 text-center">
                <Briefcase className="mx-auto h-6 w-6 text-sage" />
                <p className="mt-2 font-serif text-xl text-ink">
                  Enter your employer GHI sum insured to calculate your exact Base + Super Top-Up plan.
                </p>
              </div>
            ) : (
              <div className="wf-fade space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-sage/30 bg-sage/10 px-3 py-1 font-mono text-[11px] font-semibold text-sage">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Recommended Architecture
                </div>
                <h3 className="font-serif text-2xl font-medium text-ink">
                  Keep ₹{gCoverLakhs}L Office GHI + Add ₹{superTopUpCover}L Aggregate Super Top-Up (₹{superTopUpDed}L Deductible)
                </h3>
                <p className="text-xs leading-relaxed text-muted">
                  {!gHasPersonal || gSwitchSoon
                    ? "High Continuity Warning: Employer cover vanishes on job switch or layoff. Start an independent ₹10L personal base policy while healthy so your 36m PED & 60m IRDAI moratorium clocks start ticking immediately."
                    : "Great foundation! Pair your existing personal base with an aggregate-deductible Super Top-Up (counts cumulative annual hospital bills, not single-claim Top-Up)."}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
