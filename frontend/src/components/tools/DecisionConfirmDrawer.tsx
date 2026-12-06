"use client";

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  FileDown,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { exportDecisionDossierPDF } from "@/lib/pdfExporter";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function DecisionConfirmDrawer({
  dossier,
  onClose,
}: {
  dossier: any | null;
  onClose: () => void;
}) {
  const sheet = dossier?.decision_sheet_pdf_3page;
  const p1 = sheet?.page_1_confirmed_choice_and_alternatives;
  const p3 = sheet?.page_3_safe_execution_checklist;
  const redirect = dossier?.safe_official_redirect;

  return (
    <AnimatePresence>
      {dossier && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-md sm:items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="bento-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-verdict-green/15 px-3 py-1 text-[11px] font-bold text-verdict-green">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Plan Confirmed · Safe Zero-Data Handoff Ready
                </span>
                <h3 className="mt-2 text-xl font-bold tracking-tight text-ink">
                  {p1?.confirmed_plan_name}
                </h3>
                <p className="font-mono text-xs text-subtle">
                  UIN: {p1?.uin} · Verified Domain: {redirect?.verified_domain}
                </p>
              </div>
              <button
                onClick={onClose}
                className="rounded-full border border-hairline p-1.5 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step 1: Checkout Riders Checklist */}
            <div className="mt-4 rounded-2xl border border-hairline bg-canvas p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-copper">
                Verify These Exact Items on the Insurer&apos;s Official Form
              </div>
              <ul className="mt-2.5 space-y-2 text-xs text-ink">
                {(p3?.riders_to_verify_at_checkout || []).map((item: string) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verdict-green" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Zero-Data Transfer Proof */}
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-3.5 text-xs text-ink">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-verdict-green" />
              <div>
                <strong>0 Bytes Transferred · Zero Commission · Zero Referrer:</strong>{" "}
                <span className="text-muted">{redirect?.anti_scam_note}</span>
              </div>
            </div>

            {/* Two Clear Deliberate Actions: 1. Download Local PDF -> 2. Open Official Site */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => exportDecisionDossierPDF(dossier)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-copper/50 bg-copper/15 px-4 py-3.5 text-sm font-bold text-ink transition hover:bg-copper/25"
              >
                <FileDown className="h-4 w-4 text-copper" />
                1. Download 3-Page Decision PDF
              </button>

              <a
                href={redirect?.official_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                referrerPolicy="no-referrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3.5 text-sm font-bold text-white transition hover:opacity-90"
              >
                <span>2. Open {redirect?.verified_domain}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
