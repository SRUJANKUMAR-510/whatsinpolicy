"use client";

import React, { useState } from "react";
import {
  HeartPulse,
  Car,
  TrendingDown,
  Briefcase,
  AlertOctagon,
  CheckCircle2,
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

  // 1. Health Room-Rent State
  const [hSi, setHSi] = useState(500000);
  const [hBill, setHBill] = useState(450000);
  const [hDays, setHDays] = useState(5);
  const [hRoom, setHRoom] = useState(10000);
  const [hCapPct, setHCapPct] = useState(1.0);
  const [hCopay, setHCopay] = useState(0);
  const [hConsCovered, setHConsCovered] = useState(false);

  const eligibleRoom = hCapPct > 0 ? hSi * (hCapPct / 100) : Infinity;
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
  const healthUserOop = hBill - healthInsurerPays;

  // 2. Motor State
  const [mAge, setMAge] = useState(3);
  const [mRepair, setMRepair] = useState(180000);
  const [mScenario, setMScenario] = useState<"accident" | "flood">("accident");
  const [mZeroDep, setMZeroDep] = useState(false);
  const [mEngineProt, setMEngineProt] = useState(false);
  const metalRate = mZeroDep ? 0 : mAge < 1 ? 0.05 : mAge < 2 ? 0.1 : mAge < 3 ? 0.15 : mAge < 4 ? 0.25 : 0.35;
  const plasticRate = mZeroDep ? 0 : 0.5;
  const motorFloodRejected = mScenario === "flood" && !mEngineProt;
  const motorDep = motorFloodRejected
    ? mRepair
    : Math.round(mRepair * 0.45 * metalRate + mRepair * 0.3 * plasticRate + 1000);
  const motorInsurerPays = motorFloodRejected ? 0 : Math.max(0, mRepair - motorDep);

  // 3. Endowment / LIC Exit State
  const [ePrem, setEPrem] = useState(60000);
  const [eTerm, setETerm] = useState(20);
  const [ePaidYrs, setEPaidYrs] = useState(2);
  const [eMaturity, setEMaturity] = useState(2050000);
  const [eAgeDays, setEAgeDays] = useState(400);
  const cfs = Array(eTerm + 1).fill(0);
  for (let i = 0; i < eTerm; i++) cfs[i] = -ePrem;
  cfs[eTerm] = eMaturity;
  const fullIrr = solveAnnualIRR(cfs);
  const remYrs = Math.max(1, eTerm - ePaidYrs);
  const estSsv = ePaidYrs === 1 ? ePrem * 0.35 : ePaidYrs === 2 ? ePrem * 2 * 0.45 : ePrem * ePaidYrs * 0.58;
  const rAlt = 0.11;
  const fvReinvest = Math.round(
    estSsv * Math.pow(1 + rAlt, remYrs) +
      ePrem * ((Math.pow(1 + rAlt, remYrs) - 1) / rAlt) * (1 + rAlt)
  );
  const inFreeLook = eAgeDays <= 30;

  // 4. Corporate GHI State
  const [gCoverLakhs, setGCoverLakhs] = useState(5);
  const [gHasPersonal, setGHasPersonal] = useState(false);
  const [gSwitchSoon, setGSwitchSoon] = useState(true);
  const recommendedTotalLakhs = 20;
  const superTopUpDed = gCoverLakhs;
  const superTopUpCover = Math.max(15, recommendedTotalLakhs - superTopUpDed);

  return (
    <div className="space-y-6 pb-16">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-copper">
          Zero LLM Arithmetic · Pure Deterministic Math
        </span>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Interactive ₹ Claim, Exit IRR & Corporate Gap Simulators
        </h1>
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
          return (
            <button
              key={item.k}
              onClick={() => setTab(item.k as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-semibold transition ${
                tab === item.k
                  ? "border-copper bg-copper/15 text-ink"
                  : "border-hairline bg-surface text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4 text-copper" />
              {item.l}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HEALTH SIMULATOR */}
      {tab === "health" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="bento-card space-y-4 rounded-3xl p-6 lg:col-span-6">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">Sum Insured</span>
                <strong className="font-mono text-ink">{formatINR(hSi)}</strong>
              </div>
              <input type="range" min={300000} max={2500000} step={100000} value={hSi} onChange={(e) => setHSi(Number(e.target.value))} className="apple-slider mt-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">Total Hospital Bill</span>
                <strong className="font-mono text-ink">{formatINR(hBill)}</strong>
              </div>
              <input type="range" min={100000} max={1500000} step={25000} value={hBill} onChange={(e) => setHBill(Number(e.target.value))} className="apple-slider mt-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-muted">Actual Room Rent / Day ({hDays} days)</span>
                <strong className="font-mono text-ink">{formatINR(hRoom)}/day</strong>
              </div>
              <input type="range" min={3000} max={18000} step={500} value={hRoom} onChange={(e) => setHRoom(Number(e.target.value))} className="apple-slider mt-2" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-muted">Room Cap (% SI)</label>
                <select value={hCapPct} onChange={(e) => setHCapPct(Number(e.target.value))} className="field-input mt-1">
                  <option value={1}>1% of SI</option>
                  <option value={2}>2% of SI</option>
                  <option value={0}>No Limit</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-muted">Co-Pay %</label>
                <input type="number" min={0} max={40} value={hCopay} onChange={(e) => setHCopay(Number(e.target.value))} className="field-input mt-1 font-mono" />
              </div>
              <div>
                <label className="text-[11px] text-muted">Days</label>
                <input type="number" min={1} max={30} value={hDays} onChange={(e) => setHDays(Number(e.target.value))} className="field-input mt-1 font-mono" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-ink">
              <input type="checkbox" checked={hConsCovered} onChange={(e) => setHConsCovered(e.target.checked)} />
              Non-Medical Consumables Rider Active (saves 10% bill)
            </label>
          </div>

          <div className="bento-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-6">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4">
                <div className="text-xs font-semibold text-verdict-green">Insurer Pays</div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-ink">{formatINR(healthInsurerPays)}</div>
              </div>
              <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 p-4">
                <div className="text-xs font-semibold text-verdict-red">Your Out-of-Pocket</div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-ink">{formatINR(healthUserOop)}</div>
              </div>
            </div>
            <div className="mt-4 space-y-2 rounded-2xl border border-hairline bg-canvas p-4 text-xs font-mono">
              <div className="flex justify-between"><span className="text-muted">Room-Rent Excess:</span><span className="text-ink">{formatINR(roomExcess)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Proportionate Cut (Surgeon/OT):</span><span className="text-verdict-red">{formatINR(propCut)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Consumables Excluded:</span><span className="text-ink">{formatINR(consCut)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Mandatory Co-Pay:</span><span className="text-ink">{formatINR(copayCut)}</span></div>
            </div>
            <p className="mt-3 text-xs text-muted">
              Note: Fixed-price pharmacy & implants ({formatINR(pharmImplants)}) are exempt from proportionate cuts under IRDAI guidelines.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: MOTOR SIMULATOR */}
      {tab === "motor" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="bento-card space-y-4 rounded-3xl p-6">
            <div>
              <label className="text-xs text-muted">Claim Scenario</label>
              <select value={mScenario} onChange={(e) => setMScenario(e.target.value as "accident" | "flood")} className="field-input mt-1">
                <option value="accident">Standard Road Accident Repair</option>
                <option value="flood">Monsoon Flood / Hydrostatic Engine Lock</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between text-xs"><span className="text-muted">Workshop Estimate</span><strong className="font-mono text-ink">{formatINR(mRepair)}</strong></div>
              <input type="range" min={25000} max={500000} step={15000} value={mRepair} onChange={(e) => setMRepair(Number(e.target.value))} className="apple-slider mt-2" />
            </div>
            <div>
              <div className="flex justify-between text-xs"><span className="text-muted">Vehicle Age</span><strong className="font-mono text-ink">{mAge} Years</strong></div>
              <input type="range" min={0} max={10} step={1} value={mAge} onChange={(e) => setMAge(Number(e.target.value))} className="apple-slider mt-2" />
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-ink">
              <label className="flex items-center gap-2"><input type="checkbox" checked={mZeroDep} onChange={(e) => setMZeroDep(e.target.checked)} /> Zero-Depreciation Add-On</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={mEngineProt} onChange={(e) => setMEngineProt(e.target.checked)} /> Engine / Hydrostatic Protect</label>
            </div>
          </div>

          <div className="bento-card rounded-3xl p-6 space-y-4">
            {motorFloodRejected ? (
              <div className="rounded-2xl border border-verdict-red/40 bg-verdict-red/10 p-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-verdict-red">
                  <AlertOctagon className="h-4 w-4" /> 100% MONSOON REJECTION TRAP
                </div>
                <p className="mt-1 text-ink">
                  Without Engine / Hydrostatic Lock Protect, waterlogged engine damage is rejected as &ldquo;consequential loss.&rdquo; Never crank a stalled car in water!
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-4 text-xs text-verdict-green font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> Claim Admissible under Indian Motor Tariff
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-hairline bg-canvas p-4">
                <div className="text-xs text-muted">Insurer Pays</div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-verdict-green">{formatINR(motorInsurerPays)}</div>
              </div>
              <div className="rounded-2xl border border-hairline bg-canvas p-4">
                <div className="text-xs text-muted">Workshop Out-of-Pocket</div>
                <div className="mt-1 font-mono text-2xl font-extrabold text-verdict-red">{formatINR(mRepair - motorInsurerPays)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LIC / ENDOWMENT IRR EXIT */}
      {tab === "endowment" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="bento-card space-y-4 rounded-3xl p-6">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-muted">Annual Premium (₹)</label><input type="number" value={ePrem} onChange={(e) => setEPrem(Number(e.target.value))} className="field-input mt-1 font-mono" /></div>
              <div><label className="text-xs text-muted">Policy Term (Yrs)</label><input type="number" min={5} max={40} value={eTerm} onChange={(e) => setETerm(Number(e.target.value))} className="field-input mt-1 font-mono" /></div>
              <div><label className="text-xs text-muted">Years Already Paid</label><input type="number" min={1} max={39} value={ePaidYrs} onChange={(e) => setEPaidYrs(Number(e.target.value))} className="field-input mt-1 font-mono" /></div>
              <div><label className="text-xs text-muted">Policy Age (Days)</label><input type="number" min={1} value={eAgeDays} onChange={(e) => setEAgeDays(Number(e.target.value))} className="field-input mt-1 font-mono" /></div>
            </div>
            <div><label className="text-xs text-muted">Projected Maturity Payout (₹)</label><input type="number" step={50000} value={eMaturity} onChange={(e) => setEMaturity(Number(e.target.value))} className="field-input mt-1 font-mono" /></div>
          </div>

          <div className="bento-card space-y-4 rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-copper">Real Policy IRR</span>
              <span className="font-mono text-3xl font-extrabold text-verdict-amber">{fullIrr}% p.a.</span>
            </div>
            <div className="rounded-2xl border border-hairline bg-canvas p-4 text-xs space-y-2">
              {inFreeLook ? (
                <div className="font-bold text-verdict-green">
                  30-DAY IRDAI FREE-LOOK ACTIVE: Cancel in writing now for ~97% refund ({formatINR(ePrem * 0.97)}) payable within 7 days!
                </div>
              ) : (
                <>
                  <div className="flex justify-between"><span className="text-muted">Continue to Maturity:</span><strong className="font-mono text-ink">{formatINR(eMaturity)}</strong></div>
                  <div className="flex justify-between"><span className="text-muted">Est. IRDAI Year-1+ SSV Now:</span><strong className="font-mono text-ink">{formatINR(estSsv)}</strong></div>
                  <div className="flex justify-between"><span className="text-muted">Surrender + Reinvest @ 11%:</span><strong className="font-mono text-verdict-green">{formatINR(fvReinvest)}</strong></div>
                </>
              )}
            </div>
            <p className="text-[11px] text-muted">
              Safety Guardrail: Secure Pure Term Life FIRST if dependents exist. Check Section 10(10D) tax limits (ULIP &gt; ₹2.5L/yr · Endowment &gt; ₹5L/yr).
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: CORPORATE GHI GAP */}
      {tab === "ghi" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="bento-card space-y-4 rounded-3xl p-6">
            <div>
              <div className="flex justify-between text-xs"><span className="text-muted">Employer Group Health Cover</span><strong className="font-mono text-ink">₹{gCoverLakhs} Lakh</strong></div>
              <input type="range" min={2} max={15} step={1} value={gCoverLakhs} onChange={(e) => setGCoverLakhs(Number(e.target.value))} className="apple-slider mt-2" />
            </div>
            <label className="flex items-center gap-2 text-xs text-ink"><input type="checkbox" checked={gHasPersonal} onChange={(e) => setGHasPersonal(e.target.checked)} /> I already own a personal retail Base Health Policy</label>
            <label className="flex items-center gap-2 text-xs text-ink"><input type="checkbox" checked={gSwitchSoon} onChange={(e) => setGSwitchSoon(e.target.checked)} /> Planning a job switch / break within 2 years</label>
          </div>

          <div className="bento-card space-y-3 rounded-3xl p-6 text-xs">
            <span className="rounded-full bg-verdict-red/15 px-3 py-1 font-bold text-verdict-red">
              {!gHasPersonal || gSwitchSoon ? "HIGH JOB-EXIT VULNERABILITY" : "MODERATE GAP"}
            </span>
            <h3 className="text-base font-bold text-ink">
              Keep ₹{gCoverLakhs}L Office Cover for Day-1 PEDs + Add ₹{superTopUpCover}L Super Top-Up (₹{superTopUpDed}L Deductible)
            </h3>
            <ul className="space-y-1.5 text-muted">
              <li>• Employer-paid GHI gives <strong>₹0 personal tax benefit</strong> under Section 126 (Income Tax Act, 2025 / ex-80D).</li>
              <li>• <strong>Hidden IRDAI Right:</strong> Apply to migrate corporate GHI to an individual retail policy <strong>30–45 days before job exit</strong> to keep waiting-period credits.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
