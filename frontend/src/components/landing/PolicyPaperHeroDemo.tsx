"use client";

import React from "react";
import { motion } from "motion/react";
import {
  HeartPulse,
  ShieldCheck,
  Car,
  Plane,
  Gem,
  CheckCircle2,
  AlertTriangle,
  FileText,
} from "lucide-react";

export interface HeroCategoryPreview {
  key: string;
  label: string;
  uin: string;
  insurerCount: string;
  stampText: string;
  clauseLine1: string;
  clauseLine2: string;
  trapWarning: string;
  safeCheck: string;
}

export const HERO_CATEGORY_PREVIEWS: HeroCategoryPreview[] = [
  {
    key: "health",
    label: "Health & Medical CIS",
    uin: "UIN: HDFHLIP22024V012122",
    insurerCount: "14 IRDAI Insurers",
    stampText: "ZERO ROOM CAP VERIFIED",
    clauseLine1: "Room Rent: Single Private / Any Standard Room",
    clauseLine2: "IRDAI 2024 SLA: 1-Hr Cashless · 3-Hr Discharge",
    trapWarning: "Flags 1% room-rent proportionate cuts & 8–12% consumables deductions",
    safeCheck: "Checks 36m max PED & 60m Moratorium continuity",
  },
  {
    key: "term_life",
    label: "Life & Pure Term Bond",
    uin: "UIN: 104N118V10 · SEC 45",
    insurerCount: "10 Life Insurers",
    stampText: "99%+ CSR & AMOUNT RATIO",
    clauseLine1: "Pure Protection: 12× Annual Income + Loans",
    clauseLine2: "Section 45: Incontestable after 3 Policy Years",
    trapWarning: "Exposes 4.5% IRR LIC/Endowment bundles & Section 10(10D) tax traps",
    safeCheck: "Compares 30-Day Free-Look vs Year-1+ Special Surrender Value",
  },
  {
    key: "motor",
    label: "Motor & EV Schedule",
    uin: "IMT GR-27 · ZERO-DEP",
    insurerCount: "10 Motor Insurers",
    stampText: "FLOOD & EV CHECKED",
    clauseLine1: "Own Damage + Zero-Depreciation + Engine Protect",
    clauseLine2: "Monsoon Hydrostatic Lock & EV Battery Endorsement",
    trapWarning: "Warns on 100% waterlogged engine rejections & false GR-27 NCB",
    safeCheck: "Exact IMT metal/plastic depreciation & Return-to-Invoice math",
  },
  {
    key: "travel",
    label: "Overseas Travel Policy",
    uin: "SCHENGEN €30K / US $250K",
    insurerCount: "10 Travel Insurers",
    stampText: "VISA & PED AUDITED",
    clauseLine1: "Emergency Hospitalization + Medical Evacuation",
    clauseLine2: "Manmohan Nanda (SC 2021) PED Fairness Rule",
    trapWarning: "Flags single-item baggage caps on electronics & packed jewellery",
    safeCheck: "Checks life-threatening PED cover & per-claim USD deductibles",
  },
  {
    key: "jewellery",
    label: "Home & Jewellery All-Risk",
    uin: "BGR + AGREED VALUE",
    insurerCount: "20 Property & Gold Plans",
    stampText: "WAIVER OF UNDER-INSURANCE",
    clauseLine1: "Bharat Griha Raksha + Worldwide All-Risk Jewellery",
    clauseLine2: "Valuation Waiver <= ₹5L Total (<= ₹1L / Item)",
    trapWarning: "Separates Home-Only BGR vs Worn-at-Weddings All-Risk coverage",
    safeCheck: "Flags mysterious disappearance & average-clause deductions",
  },
];

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  health: HeartPulse,
  term_life: ShieldCheck,
  motor: Car,
  travel: Plane,
  jewellery: Gem,
};

export function PolicyPaperHeroDemo({ activeKey }: { activeKey: string }) {
  const active =
    HERO_CATEGORY_PREVIEWS.find((c) => c.key === activeKey) ||
    HERO_CATEGORY_PREVIEWS[0];
  const Icon = ICONS[active.key] || FileText;

  return (
    <div className="relative mx-auto w-full max-w-md pt-4 pb-6 select-none">
      {/* Back paper sheet 2 (subtle physical paper stack) */}
      <motion.div
        animate={{ rotate: -5, y: 12, x: -10 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        className="pointer-events-none absolute inset-x-4 top-6 bottom-2 rounded-3xl border border-hairline bg-elevated/55 shadow-apple"
      />
      {/* Back paper sheet 1 */}
      <motion.div
        animate={{ rotate: 3.5, y: 6, x: 8 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        className="pointer-events-none absolute inset-x-2 top-5 bottom-4 rounded-3xl border border-hairline bg-surface/85 shadow-apple"
      />

      {/* Front Active Tactile Policy Sheet */}
      <motion.div
        key={active.key}
        initial={{ opacity: 0, y: 14, rotate: -1.5, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="bento-card relative overflow-hidden rounded-3xl p-6"
      >
        {/* Subtle top paper ruling line */}
        <div className="flex items-start justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-hairline bg-canvas text-copper">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-ink">
                {active.label}
              </div>
              <div className="font-mono text-[11px] text-subtle">{active.uin}</div>
            </div>
          </div>
          <span className="rounded-full border border-copper/35 bg-copper/10 px-2.5 py-1 text-[10px] font-bold tracking-wider text-copper">
            {active.insurerCount}
          </span>
        </div>

        {/* Simulated Policy Paper Lines with Redacted Holder Header */}
        <div className="mt-4 space-y-2.5 rounded-2xl border border-hairline bg-canvas/75 p-3.5 font-mono text-[11px]">
          <div className="flex items-center justify-between text-subtle">
            <span>POLICYHOLDER:</span>
            <span className="rounded bg-ink/10 px-2 py-0.5 text-ink">
              ████ [REDACTED_LOCAL]
            </span>
          </div>
          <div className="flex items-center justify-between text-subtle">
            <span>PHONE / AADHAAR:</span>
            <span className="rounded bg-verdict-green/15 px-2 py-0.5 text-verdict-green">
              0 BYTES COLLECTED
            </span>
          </div>
          <div className="border-t border-hairline pt-2 font-sans text-xs text-ink">
            <div>{active.clauseLine1}</div>
            <div className="mt-1 text-muted">{active.clauseLine2}</div>
          </div>
        </div>

        {/* Audit Callouts */}
        <div className="mt-4 space-y-2 text-xs">
          <div className="flex items-start gap-2 rounded-xl border border-verdict-amber/25 bg-verdict-amber/10 px-3 py-2 text-ink">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-amber" />
            <span>{active.trapWarning}</span>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-verdict-green/25 bg-verdict-green/10 px-3 py-2 text-ink">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-green" />
            <span>{active.safeCheck}</span>
          </div>
        </div>

        {/* Tactile Ink Stamp Footer */}
        <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
          <span className="rounded-md border border-dashed border-verdict-green/50 px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-verdict-green">
            ✓ {active.stampText}
          </span>
          <span className="text-[10px] text-subtle">Local 3-Page PDF Ready</span>
        </div>
      </motion.div>
    </div>
  );
}
