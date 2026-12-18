"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  X,
  FileDown,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Check,
} from "lucide-react";
import { exportDecisionDossierPDF } from "@/lib/pdfExporter";
import { useAppShell } from "@/components/shell/AppContext";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function DecisionConfirmDrawer({
  dossier,
  onClose,
}: {
  dossier: any | null;
  onClose: () => void;
}) {
  const { lang } = useAppShell();
  const [downloaded, setDownloaded] = useState(false);

  // Close drawer cleanly on ESC before global navigation runs
  useEffect(() => {
    if (!dossier) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [dossier, onClose]);

  const sheet = dossier?.decision_sheet_pdf_3page;
  const p1 = sheet?.page_1_confirmed_choice_and_alternatives;
  const p3 = sheet?.page_3_safe_execution_checklist;
  const redirect = dossier?.safe_official_redirect;

  const handleDownloadPdf = () => {
    exportDecisionDossierPDF(dossier);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 3000);
  };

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
            className="bento-card safe-bottom max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-verdict-green/15 px-3 py-1 text-[11px] font-bold text-verdict-green">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {lang === "hi"
                    ? "प्लान चुना गया · सुरक्षित आधिकारिक लिंक तैयार"
                    : "Plan Confirmed · Safe Zero-Data Handoff Ready"}
                </span>
                <h3 className="mt-2 font-serif text-2xl font-medium tracking-tight text-ink">
                  {p1?.confirmed_plan_name}
                </h3>
                <p className="font-mono text-xs text-subtle">
                  UIN: {p1?.uin} · {lang === "hi" ? "आधिकारिक डोमेन:" : "Verified Domain:"}{" "}
                  {redirect?.verified_domain}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-full border border-hairline p-1.5 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step 1: Checkout Riders Checklist */}
            <div className="mt-4 rounded-2xl border border-hairline bg-canvas p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-copper">
                {lang === "hi"
                  ? "कंपनी के आधिकारिक फ़ॉर्म पर इन शर्तों की पुष्टि अवश्य करें"
                  : "Verify These Exact Items on the Insurer's Official Form"}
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

            {/* Documents Ready Preview */}
            {Array.isArray(p3?.documents_to_keep_ready) && p3.documents_to_keep_ready.length > 0 && (
              <div className="mt-3 rounded-2xl border border-hairline bg-canvas p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-sage">
                  {lang === "hi"
                    ? "आवेदन करने से पहले ये दस्तावेज़ तैयार रखें (PDF में पूरी सूची)"
                    : "Documents to Keep Ready Before Applying (Full Steps in PDF)"}
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  {p3.documents_to_keep_ready.slice(0, 4).map((docItem: string) => (
                    <li key={docItem} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono text-[11px] font-bold text-sage">•</span>
                      <span>{docItem}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Zero-Data Transfer Proof */}
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-verdict-green/30 bg-verdict-green/10 p-3.5 text-xs text-ink">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-verdict-green" />
              <div>
                <strong>
                  {lang === "hi"
                    ? "0 बाइट डेटा साझा · शून्य कमीशन · 0 स्पैम कॉल:"
                    : "0 Bytes Transferred · Zero Commission · Zero Referrer:"}
                </strong>{" "}
                <span className="text-muted">{redirect?.anti_scam_note}</span>
              </div>
            </div>

            {/* Two Clear Deliberate Actions: 1. Direct Download Decision PDF -> 2. Open Official Site */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="btn-primary w-full justify-center rounded-2xl px-4 py-3.5 text-sm font-bold"
              >
                {downloaded ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                {downloaded
                  ? lang === "hi"
                    ? "Decision PDF डाउनलोड हो गई!"
                    : "Decision PDF Downloaded!"
                  : lang === "hi"
                  ? "1. Decision PDF डाउनलोड करें"
                  : "1. Download Decision PDF"}
              </button>

              <a
                href={redirect?.official_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                referrerPolicy="no-referrer"
                className="btn-secondary w-full justify-center rounded-2xl px-4 py-3.5 text-sm font-bold"
              >
                <span>
                  {lang === "hi"
                    ? `2. ${redirect?.verified_domain} खोलें`
                    : `2. Open ${redirect?.verified_domain}`}
                </span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
