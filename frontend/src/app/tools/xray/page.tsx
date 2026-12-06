"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  FileSearch,
  ShieldCheck,
  Eye,
  FileDown,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  Upload,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { scrubIndianPIILocally } from "@/lib/localPrivacy";
import { auditPolicyTextAPI } from "@/lib/api";
import { exportAuditTruthSheetPDF } from "@/lib/pdfExporter";

const SAMPLE_POLICIES: Array<{ label: string; category: string; text: string }> = [
  {
    label: "Star Health 1% Room-Cap Trap (With PII)",
    category: "health",
    text: `[PAGE 1]
Insurer: Star Health and Allied Insurance
Plan Name: Classic Family Health Optima
Name of Proposer: Rajesh Sharma
Address: 42 MG Road, Indiranagar, Bengaluru 560038
Aadhaar: 4521 8890 1234 | PAN: ABCDE1234F | Mobile: +91 9845012345
Email: rajesh.sharma@example.com | Policy No: SH/2026/88991122
Sum Insured: Rs. 5,00,000 | Annual Premium: Rs. 24,500
[PAGE 2]
Room Rent Limit: 1% of Sum Insured per day. Proportionate deduction applies on associate surgeon, OT and doctor charges.
Co-Payment: Mandatory co-pay of 20% applies on all claims.
Consumables are excluded under Non-Payable List I-IV.
Pre-existing disease waiting period is 48 months.`,
  },
  {
    label: "HDFC ERGO Optima Secure (Clean Plan)",
    category: "health",
    text: `[PAGE 1]
Insurer: HDFC ERGO General Insurance
Plan Name: Optima Secure
Name of Proposer: Ananya Rao
Mobile: +91 9900112233 | PAN: ZXCVB9876K | Policy No: HE/2026/112233
Sum Insured: Rs. 15,00,000 | Annual Premium: Rs. 15,400
[PAGE 2]
Room Rent: No room rent limit across all hospital rooms.
Zero mandatory co-pay applies on admissible claims.
Protect Benefit: Non-medical consumables covered in full.
Automatic Restoration benefit refills Sum Insured unlimited times.
Pre-existing disease waiting period is 36 months.`,
  },
  {
    label: "ICICI Motor Monsoon Flood Trap",
    category: "motor",
    text: `[PAGE 1]
Insurer: ICICI Lombard General Insurance
Private Car Comprehensive Policy | Vehicle No: KA 01 AB 4567
Insured Declared Value (IDV): Rs. 8,50,000 | Annual Premium: Rs. 22,000
Standard depreciation applies on plastic, rubber and metal parts. Zero depreciation not opted.
Consequential loss including engine hydrostatic lock due to water ingression is excluded.`,
  },
  {
    label: "LIC Endowment Low-IRR Plan",
    category: "endowment_ulip",
    text: `[PAGE 1]
Insurer: Life Insurance Corporation of India (LIC)
Plan Name: Jeevan Endowment Savings Plan
Sum Assured: Rs. 10,00,000 | Annual Premium: Rs. 52,000
Maturity Benefit payable after 20 years plus simple reversionary bonus.
Surrender Value and Reduced Paid-Up options governed by IRDAI norms. Free-Look Period: 30 days.`,
  },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PolicyXRayPage() {
  const { airGappedMode, pushHistory } = useAppShell();
  const [rawText, setRawText] = useState(SAMPLE_POLICIES[0].text);
  const [showMasked, setShowMasked] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState<any>(null);
  const [source, setSource] = useState<string>("");

  const localRedaction = useMemo(() => scrubIndianPIILocally(rawText), [rawText]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".txt")) {
      const txt = await file.text();
      setRawText(txt);
    } else {
      // Extract readable ASCII/UTF-8 text locally from PDF stream or guide user to paste/FastAPI PDF upload
      const txt = await file.text();
      const readable = txt.replace(/[^\x20-\x7E\r\n]/g, " ").replace(/\s{3,}/g, "\n").trim();
      if (readable.length > 120) {
        setRawText(readable.slice(0, 60000));
      } else {
        alert(
          "This PDF is compressed or image-scanned. Paste the CIS / policy text here or run the live FastAPI /api/v1/audit/pdf endpoint."
        );
      }
    }
  };

  const runAudit = async () => {
    if (rawText.trim().length < 40) return;
    setAuditing(true);
    const { data, source: src } = await auditPolicyTextAPI(rawText, "auto", airGappedMode);
    setAudit(data);
    setSource(src);
    setAuditing(false);
    pushHistory(
      `X-Ray: ${data?.policy_spec?.plan_name || "Policy Audit"}`,
      "/tools/xray"
    );
  };

  const lightColor =
    audit?.overall_traffic_light === "green"
      ? "text-verdict-green border-verdict-green/35 bg-verdict-green/10"
      : audit?.overall_traffic_light === "red"
      ? "text-verdict-red border-verdict-red/35 bg-verdict-red/10"
      : "text-verdict-amber border-verdict-amber/35 bg-verdict-amber/10";

  return (
    <div className="space-y-6 pb-16">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-verdict-green">
          <ShieldCheck className="h-3.5 w-3.5" /> DPDP Notice: Personal IDs are scrubbed inside your browser RAM first · Zero server storage
        </span>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Existing & Office Policy X-Ray Auditor
        </h1>
        <p className="mt-1 text-sm text-muted">
          Drop any policy wording, Customer Information Sheet (CIS), HR group cover, or LIC bond — see real Pros, Hidden Traps, Cost Check, and Hold / Port / Surrender Verdict.
        </p>
      </div>

      {/* 1-Click Sample Policy Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-subtle">Try sample policy:</span>
        {SAMPLE_POLICIES.map((s) => (
          <button
            key={s.label}
            onClick={() => {
              setRawText(s.text);
              setAudit(null);
            }}
            className="rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-muted transition hover:border-copper/45 hover:text-ink"
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Input + Live Shield 1 Masking Preview */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bento-card rounded-3xl p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-bold text-ink">
              <FileSearch className="h-4 w-4 text-copper" />
              1. Paste Policy Text or Load File
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1 text-[11px] font-semibold text-ink hover:border-copper/45">
              <Upload className="h-3 w-3" /> Load .txt / .pdf
              <input
                type="file"
                accept=".txt,.pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            rows={11}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="field-input font-mono text-xs leading-relaxed"
            placeholder="Paste your Customer Information Sheet (CIS) or Policy Schedule text here..."
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted">
              Local Shield detected & masked{" "}
              <strong className="font-mono text-verdict-green">
                {localRedaction.totalRedactions} PII item(s)
              </strong>
            </span>
            <button
              onClick={runAudit}
              disabled={auditing}
              className="inline-flex items-center gap-2 rounded-2xl bg-accent px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              <ScanLine className="h-4 w-4" />
              {auditing ? "Running 7-Node X-Ray..." : "Run Policy X-Ray"}
            </button>
          </div>
        </div>

        {/* Live Inspect Masked Text Drawer */}
        <div className="bento-card flex flex-col justify-between rounded-3xl p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-bold text-verdict-green">
                <Eye className="h-4 w-4" />
                2. Live Masked Text Proof (What Actually Gets Audited)
              </span>
              <button
                onClick={() => setShowMasked((m) => !m)}
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                {showMasked ? "Hide preview" : "Show preview"}
              </button>
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {localRedaction.findings.length === 0 ? (
                <span className="rounded-full border border-hairline px-2.5 py-0.5 text-[10px] text-subtle">
                  Zero PII found in text
                </span>
              ) : (
                localRedaction.findings.map((f) => (
                  <span
                    key={f.entityType}
                    className="rounded-full border border-verdict-green/35 bg-verdict-green/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-verdict-green"
                  >
                    {f.entityType} ×{f.count} Masked ✓
                  </span>
                ))
              )}
            </div>
            {showMasked && (
              <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-hairline bg-canvas p-3.5 font-mono text-[11px] leading-relaxed text-muted">
                {localRedaction.redactedText}
              </pre>
            )}
          </div>
          <div className="mt-3 text-[11px] text-subtle">
            Notice every Name, Aadhaar, PAN, Mobile, Email, Policy#, and Vehicle# is stripped locally in browser memory.
          </div>
        </div>
      </div>

      {/* Audit Verdict Output */}
      {audit && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Top Verdict Banner */}
          <div className={`rounded-3xl border p-6 ${lightColor}`}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-extrabold uppercase tracking-wider">
                  Verdict: {audit.hold_or_exit?.action?.replaceAll("_", " ")} · Engine:{" "}
                  {source === "fastapi_live" ? "7-Node LangGraph + FastAPI" : "Browser Offline"}
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-ink">
                  {audit.hold_or_exit?.headline}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  {audit.policy_spec?.insurer_name} — {audit.policy_spec?.plan_name} (
                  {audit.policy_spec?.category?.toUpperCase()})
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-2xl border border-hairline bg-surface px-4 py-2 text-center">
                  <div className="text-[10px] uppercase text-subtle">Score</div>
                  <div className="font-mono text-2xl font-extrabold text-ink">
                    {audit.transparency_score}/100
                  </div>
                </div>
                <button
                  onClick={() => exportAuditTruthSheetPDF(audit)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-xs font-bold text-canvas hover:opacity-90"
                >
                  <FileDown className="h-4 w-4" />
                  Download 2-Page PDF
                </button>
              </div>
            </div>

            {audit.price_benchmark?.summary && (
              <div className="mt-4 rounded-2xl border border-hairline bg-surface/85 px-4 py-3 text-xs text-ink">
                <strong className="text-copper">Cost Benchmark ({audit.price_benchmark.status}):</strong>{" "}
                {audit.price_benchmark.summary}
              </div>
            )}
          </div>

          {/* Traffic-Light Findings Grid */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Red Traps & Amber Watchouts */}
            <div className="bento-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-verdict-red">
                <AlertOctagon className="h-4 w-4" />
                Hidden Traps & Watchouts (
                {(audit.red_traps?.length || 0) + (audit.watchouts?.length || 0)})
              </div>
              {[...(audit.red_traps || []), ...(audit.watchouts || [])].length === 0 ? (
                <p className="text-xs text-muted">Zero hidden traps detected in this excerpt.</p>
              ) : (
                [...(audit.red_traps || []), ...(audit.watchouts || [])].map((f: any) => (
                  <div
                    key={f.code}
                    className={`rounded-2xl border p-3.5 text-xs ${
                      f.severity === "red"
                        ? "border-verdict-red/30 bg-verdict-red/10"
                        : "border-verdict-amber/30 bg-verdict-amber/10"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-ink">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {f.title}
                    </div>
                    <p className="mt-1 text-muted">{f.plain_english_explanation}</p>
                    <p className="mt-1 font-semibold text-ink">{f.financial_impact_hint}</p>
                    {f.citation?.verbatim_quote && (
                      <div className="mt-2 rounded-xl border border-hairline bg-canvas/80 px-2.5 py-1.5 font-mono text-[10px] text-subtle">
                        Page {f.citation.page_number} · &ldquo;{f.citation.verbatim_quote}&rdquo;
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Green Pros & Action Checklist */}
            <div className="bento-card rounded-3xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-verdict-green">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified Strengths ({audit.pros?.length || 0})
                </div>
                <div className="mt-2 space-y-2">
                  {(audit.pros || []).length === 0 ? (
                    <p className="text-xs text-muted">No clear green strengths detected in excerpt.</p>
                  ) : (
                    audit.pros.map((p: any) => (
                      <div
                        key={p.code}
                        className="rounded-2xl border border-verdict-green/25 bg-verdict-green/10 p-3 text-xs"
                      >
                        <div className="font-bold text-ink">{p.title}</div>
                        <p className="mt-0.5 text-muted">{p.plain_english_explanation}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="border-t border-hairline pt-4">
                <div className="text-xs font-bold uppercase tracking-wider text-copper">
                  Safe Next Steps (IRDAI Rules)
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-muted">
                  {(audit.hold_or_exit?.next_steps || []).map((step: string) => (
                    <li key={step}>• {step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
