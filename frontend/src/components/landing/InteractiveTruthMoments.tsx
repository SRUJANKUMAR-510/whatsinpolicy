"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ShieldCheck,
  ScanLine,
  ArrowRight,
  AlertOctagon,
  CheckCircle2,
  EyeOff,
} from "lucide-react";
import { formatINR } from "@/lib/localPrivacy";

export function InteractiveTruthMoments() {
  // Moment 1: Live Optical PII Redaction Scan toggle
  const [redacted, setRedacted] = useState(true);
  const [scanning, setScanning] = useState(false);

  const triggerScan = () => {
    setRedacted(false);
    setScanning(true);
    setTimeout(() => {
      setRedacted(true);
      setScanning(false);
    }, 900);
  };

  // Moment 2: Live Hospital Billing-Desk Shock Slider
  const [roomPerDay, setRoomPerDay] = useState(10000);
  const totalBill = 450000;
  const days = 5;
  const sumInsured = 500000;
  const eligibleRoom = sumInsured * 0.01; // ₹5,000/day 1% cap
  const consumables = 45000;
  const pharmacyImplants = 100000;
  const totalRoomCharges = roomPerDay * days;
  const associateCharges = Math.max(
    0,
    totalBill - totalRoomCharges - consumables - pharmacyImplants
  );
  const ratio = roomPerDay > eligibleRoom ? eligibleRoom / roomPerDay : 1;
  const roomExcess = Math.max(0, (roomPerDay - eligibleRoom) * days);
  const propCut = Math.round(associateCharges * (1 - ratio));
  const cappedOutOfPocket = Math.min(totalBill, roomExcess + propCut + consumables);
  const cappedInsurerPays = totalBill - cappedOutOfPocket;
  const oopPct = Math.round((cappedOutOfPocket / totalBill) * 100);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-widest text-copper">
          See It Work Live — Before Clicking Anything
        </span>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Two reasons Indian families lose lakhs — solved right in your browser.
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* MOMENT 1: Optical Local Privacy X-Ray Paper */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="bento-card relative flex flex-col justify-between overflow-hidden rounded-3xl p-6 sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-verdict-green">
                <ShieldCheck className="h-4 w-4" />
                <span>Shield 1 · In-Browser PII Redaction</span>
              </div>
              <button
                onClick={triggerScan}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3 py-1 text-xs font-medium text-ink transition hover:border-copper/40"
              >
                <ScanLine className="h-3.5 w-3.5 text-copper" />
                {scanning ? "Scanning paper..." : "Replay X-Ray Scan"}
              </button>
            </div>

            <h3 className="mt-3 text-xl font-bold tracking-tight text-ink">
              Personal details turn into ink masks before leaving your device.
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              Drop any PDF or HR booklet — Aadhaar, PAN, Mobile, Policy#, and Vehicle# are scrubbed inside browser RAM. Only anonymous clauses are audited.
            </p>

            {/* Tactile Paper Sheet with Animated Scan Beam */}
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed">
              {scanning && (
                <motion.div
                  initial={{ top: "0%" }}
                  animate={{ top: "100%" }}
                  transition={{ duration: 0.85, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-x-0 z-10 h-1 bg-gradient-to-r from-transparent via-verdict-green to-transparent shadow-[0_0_24px_4px_rgba(48,209,88,0.6)]"
                />
              )}
              <div className="space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-subtle">Proposer:</span>
                  <span
                    className={
                      redacted
                        ? "rounded bg-ink/15 px-1.5 text-ink"
                        : "text-verdict-red"
                    }
                  >
                    {redacted ? "[REDACTED_NAME]" : "Rajesh Sharma"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-subtle">Aadhaar / PAN:</span>
                  <span
                    className={
                      redacted
                        ? "rounded bg-ink/15 px-1.5 text-ink"
                        : "text-verdict-red"
                    }
                  >
                    {redacted
                      ? "[REDACTED_AADHAAR] · [REDACTED_PAN]"
                      : "4521 8890 1234 · ABCDE1234F"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-subtle">Mobile:</span>
                  <span
                    className={
                      redacted
                        ? "rounded bg-ink/15 px-1.5 text-ink"
                        : "text-verdict-red"
                    }
                  >
                    {redacted ? "[REDACTED_PHONE]" : "+91 98450 12345"}
                  </span>
                </div>
                <div className="mt-2 border-t border-hairline pt-2 font-sans text-xs">
                  <span className="rounded bg-verdict-red/15 px-1.5 py-0.5 font-semibold text-verdict-red">
                    TRAP ON PAGE 4:
                  </span>{" "}
                  <span className="text-ink">
                    &ldquo;Room Rent capped at 1% of Sum Insured; proportionate deduction applies on associate charges.&rdquo;
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between pt-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <EyeOff className="h-3.5 w-3.5 text-verdict-green" />
              DPDP Act 2023 · Zero server storage
            </span>
            <Link
              href="/tools/xray"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              Try Policy X-Ray <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>

        {/* MOMENT 2: Live Interactive Hospital Billing-Desk Shock Paper Bill */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="bento-card flex flex-col justify-between rounded-3xl p-6 sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-verdict-amber">
                <AlertOctagon className="h-4 w-4" />
                Pure Python Deterministic Math
              </span>
              <span className="rounded-full border border-hairline px-2.5 py-0.5 text-[11px] font-mono text-muted">
                Bill: ₹4,50,000 · 5 Days
              </span>
            </div>

            <h3 className="mt-3 text-xl font-bold tracking-tight text-ink">
              Drag the hospital room rent. Watch a &ldquo;₹5L cover&rdquo; collapse.
            </h3>

            {/* Interactive Apple Slider */}
            <div className="mt-5 rounded-2xl border border-hairline bg-canvas p-4">
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="hero-room-slider"
                  className="text-xs font-medium text-muted"
                >
                  Actual Hospital Room Rent / Day
                </label>
                <span className="font-mono text-lg font-bold tabular-nums text-ink">
                  {formatINR(roomPerDay)}/day
                </span>
              </div>
              <input
                id="hero-room-slider"
                type="range"
                min={5000}
                max={12000}
                step={500}
                value={roomPerDay}
                onChange={(e) => setRoomPerDay(Number(e.target.value))}
                className="apple-slider mt-3"
              />
              <div className="mt-1.5 flex justify-between font-mono text-[10px] text-subtle">
                <span>₹5,000 (1% Limit)</span>
                <span>₹8,500 (Single AC)</span>
                <span>₹12,000 (Metro Private)</span>
              </div>
            </div>

            {/* Live Comparison Ledger */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-verdict-red/30 bg-verdict-red/10 p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-verdict-red">
                  1% Room-Cap Policy
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-ink">
                  {formatINR(cappedOutOfPocket)}
                </div>
                <div className="mt-0.5 text-[11px] text-muted">
                  You pay ({oopPct}%) · Insurer pays {formatINR(cappedInsurerPays)}
                </div>
              </div>

              <div className="rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-3.5">
                <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-verdict-green">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Zero-Cap + Consumables
                </div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-ink">
                  ₹0
                </div>
                <div className="mt-0.5 text-[11px] text-muted">
                  You pay (0%) · Insurer pays ₹4,50,000
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between pt-2">
            <span className="text-xs text-muted">
              Zero LLM guesswork — exact IRDAI billing formula.
            </span>
            <Link
              href="/tools/simulators"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
            >
              Open All 4 Simulators <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
