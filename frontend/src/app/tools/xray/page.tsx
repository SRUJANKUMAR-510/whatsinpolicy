"use client";

import React, { useMemo, useState } from "react";
import {
  ShieldCheck,
  Eye,
  FileDown,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  Upload,
  RotateCcw,
  Cpu,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { scrubIndianPIILocally } from "@/lib/localPrivacy";
import { API_BASE, auditPolicyTextAPI } from "@/lib/api";
import { exportAuditTruthSheetPDF } from "@/lib/pdfExporter";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PolicyXRayPage() {
  const { airGappedMode, pushHistory } = useAppShell();
  // Clean blank state (zero prefilled sample policies — A3)
  const [rawText, setRawText] = useState("");
  const [categoryHint, setCategoryHint] = useState("auto");
  const [showMasked, setShowMasked] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState<any>(null);
  const [source, setSource] = useState<string>("");
  const [uploadStatus, setUploadStatus] = useState<string>("");

  const localRedaction = useMemo(() => scrubIndianPIILocally(rawText), [rawText]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("");
    setAudit(null);

    if (file.name.toLowerCase().endsWith(".txt")) {
      const txt = await file.text();
      setRawText(txt);
      setUploadStatus(`Loaded text file "${file.name}" locally in browser RAM.`);
      return;
    }

    if (file.name.toLowerCase().endsWith(".pdf")) {
      if (!airGappedMode) {
        // Upload directly to live FastAPI in-memory PDF extractor (zero disk storage)
        setAuditing(true);
        setUploadStatus(`Running in-memory PDF X-Ray on "${file.name}"...`);
        try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("category_hint", categoryHint);
          const resp = await fetch(`${API_BASE}/api/v1/audit/pdf`, {
            method: "POST",
            body: fd,
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({ detail: "Unable to parse PDF." }));
            setUploadStatus(err.detail || "Unable to parse PDF. You may paste its text below.");
          } else {
            const data = await resp.json();
            setAudit(data);
            setSource("fastapi_live");
            setUploadStatus(`Completed in-memory PDF X-Ray for "${file.name}" (0 bytes saved on disk).`);
            pushHistory(`X-Ray: ${data?.policy_spec?.plan_name || file.name}`, "/tools/xray");
          }
        } catch {
          setUploadStatus("Backend offline — paste policy text below to run 100% browser-local X-Ray.");
        } finally {
          setAuditing(false);
        }
        return;
      }

      // Air-gapped browser-only fallback extraction
      const txt = await file.text();
      const readable = txt.replace(/[^\x20-\x7E\r\n]/g, " ").replace(/\s{3,}/g, "\n").trim();
      if (readable.length > 120) {
        setRawText(readable.slice(0, 60000));
        setUploadStatus(`Extracted readable text from "${file.name}" locally in browser RAM.`);
      } else {
        setUploadStatus(
          "This PDF is compressed/image-scanned. Switch to 'Live Engine' mode to parse via in-memory PyPDF or paste your CIS/policy wording below."
        );
      }
    }
  };

  const runAudit = async () => {
    if (rawText.trim().length < 40) {
      setUploadStatus("Please upload a PDF/TXT file or paste at least 40 characters of policy wording.");
      return;
    }
    setUploadStatus("");
    setAuditing(true);
    const { data, source: src } = await auditPolicyTextAPI(rawText, categoryHint, airGappedMode);
    setAudit(data);
    setSource(src);
    setAuditing(false);
    pushHistory(`X-Ray: ${data?.policy_spec?.plan_name || "Policy Audit"}`, "/tools/xray");
  };

  const lightColor =
    audit?.overall_traffic_light === "green"
      ? "text-verdict-green border-verdict-green/35 bg-verdict-green/10"
      : audit?.overall_traffic_light === "red"
      ? "text-verdict-red border-verdict-red/35 bg-verdict-red/10"
      : "text-verdict-amber border-verdict-amber/35 bg-verdict-amber/10";

  return (
    <div className="space-y-6 pb-20">
      <div className="border-b border-hairline pb-5">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-sage">
          <ShieldCheck className="h-3.5 w-3.5" /> Local Browser PII Redaction · 8-Node Cyclic Reflective LangGraph
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          Existing &amp; Office Policy X-Ray Auditor
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted">
          Upload any Indian health, motor, life/LIC, or employer GHI policy PDF or paste your
          Customer Information Sheet (CIS) text. Personal IDs are scrubbed locally before clause
          traps, cost overpayment, and Hold/Port/Exit verdicts are calculated.
        </p>
      </div>

      {/* Input + Live Shield 1 Masking Preview */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bento-card rounded-[20px] bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="editorial-eyebrow">1. Upload PDF / Paste Policy Wording</span>
            <div className="flex items-center gap-2">
              <select
                value={categoryHint}
                onChange={(e) => setCategoryHint(e.target.value)}
                className="rounded-full border border-hairline bg-elevated px-3 py-1 text-[11px] text-ink"
              >
                <option value="auto">Auto-Detect Category</option>
                <option value="health">Health / Mediclaim</option>
                <option value="motor">Motor / EV</option>
                <option value="term_life">Term Life</option>
                <option value="endowment_ulip">LIC / Endowment / ULIP</option>
                <option value="corporate_ghi">Office Corporate GHI</option>
                <option value="home">Home (BGR)</option>
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3 py-1 text-[11px] font-semibold text-sage transition hover:border-sage">
                <Upload className="h-3 w-3" />
                Upload PDF / TXT
                <input
                  type="file"
                  accept=".pdf,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <textarea
            rows={11}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste your Customer Information Sheet (CIS), Policy Schedule clauses, HR group cover summary, or upload a PDF above. Your Name, Phone, Email, PAN, Aadhaar, and Policy Number will be masked automatically in your browser."
            className="field-input mt-3 font-mono text-xs leading-relaxed"
          />

          {uploadStatus && (
            <p className="mt-2 text-xs font-medium text-sage">{uploadStatus}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setRawText("");
                setAudit(null);
                setUploadStatus("");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs text-muted hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" /> Clear
            </button>

            <span className="wip-cta-ring">
              <button
                type="button"
                onClick={runAudit}
                disabled={auditing || rawText.trim().length < 40}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-semibold text-canvas disabled:opacity-50"
              >
                <ScanLine className="h-3.5 w-3.5 text-copper" />
                {auditing ? "Running 8-Node Cyclic X-Ray..." : "Run Policy X-Ray Audit"}
              </button>
            </span>
          </div>
        </div>

        {/* Live Browser-RAM PII Redaction Proof Pane */}
        <div className="bento-card relative overflow-hidden rounded-[20px] p-5">
          {auditing && (
            <div className="mark-scan-line pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-sage/20 to-transparent" />
          )}
          <div className="flex items-center justify-between">
            <span className="editorial-eyebrow">2. Live Browser-RAM Redaction Proof</span>
            <button
              type="button"
              onClick={() => setShowMasked((m) => !m)}
              className="inline-flex items-center gap-1 rounded-full border border-hairline bg-surface px-2.5 py-1 text-[11px] text-muted hover:text-ink"
            >
              <Eye className="h-3 w-3" />
              {showMasked ? "Showing Scrubbed Text" : "Showing Raw Input"}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-verdict-green/30 bg-verdict-green/10 px-3 py-1 font-mono text-[11px] font-semibold text-verdict-green">
              {localRedaction.totalRedactions} Indian PII Entity(s) Masked Locally
            </span>
            {localRedaction.findings.map((f) => (
              <span
                key={f.entityType}
                className="rounded-full border border-hairline bg-surface px-2.5 py-1 font-mono text-[10px] text-muted"
              >
                {f.entityType}: {f.count}
              </span>
            ))}
          </div>

          <pre className="mt-3 h-64 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-hairline bg-canvas p-3.5 font-mono text-xs leading-relaxed text-muted">
            {rawText.trim()
              ? showMasked
                ? localRedaction.redactedText
                : rawText
              : "Paste or upload your policy text on the left to watch Aadhaar, PAN, Phone, Email, Vehicle No., and Policy Number get redacted in real time inside browser RAM."}
          </pre>
        </div>
      </div>

      {/* Audit Verdict Sheet (Elevated Pure Paper Sheet) */}
      {audit && (
        <div className="wf-fade space-y-5">
          <div className="paper-grain bento-card rounded-[22px] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <span className="editorial-eyebrow">
                  {audit.policy_spec?.insurer_name || "Policy X-Ray Report"} ·{" "}
                  {String(audit.policy_spec?.category || "").toUpperCase()} ·{" "}
                  {source === "fastapi_live" ? "Live Cyclic LangGraph" : "Browser Offline"}
                </span>
                <h2 className="mt-1 font-serif text-3xl font-medium text-ink">
                  {audit.policy_spec?.plan_name || "Audited Policy Document"}
                </h2>
                <p className="mt-1 text-sm font-medium text-sage">
                  {audit.hold_or_exit?.headline}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className={`rounded-2xl border px-4 py-2 text-center ${lightColor}`}>
                  <div className="font-mono text-2xl font-bold tabular-nums">
                    {audit.transparency_score}/100
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider">
                    {audit.overall_traffic_light} Verdict
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => exportAuditTruthSheetPDF(audit)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas"
                >
                  <FileDown className="h-3.5 w-3.5 text-copper" />
                  Download 2-Page PDF
                </button>
              </div>
            </div>

            {/* Traffic-Light Findings */}
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-verdict-red/25 bg-verdict-red/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-verdict-red">
                  <AlertOctagon className="h-4 w-4" /> Red Traps ({audit.red_traps?.length || 0})
                </div>
                <div className="mt-3 space-y-2.5">
                  {(audit.red_traps || []).map((f: any, idx: number) => (
                    <div key={idx} className="rounded-xl border border-hairline bg-elevated p-3 text-xs">
                      <div className="font-semibold text-ink">{f.title}</div>
                      <p className="mt-1 text-muted">{f.plain_english_explanation}</p>
                      {f.financial_impact_hint && (
                        <div className="mt-1 font-mono text-[10.5px] text-verdict-red">
                          {f.financial_impact_hint}
                        </div>
                      )}
                    </div>
                  ))}
                  {(!audit.red_traps || audit.red_traps.length === 0) && (
                    <p className="text-xs text-muted">No severe red-flag traps detected in supplied wording.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-verdict-amber/25 bg-verdict-amber/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-verdict-amber">
                  <AlertTriangle className="h-4 w-4" /> Watchouts ({audit.watchouts?.length || 0})
                </div>
                <div className="mt-3 space-y-2.5">
                  {(audit.watchouts || []).map((f: any, idx: number) => (
                    <div key={idx} className="rounded-xl border border-hairline bg-elevated p-3 text-xs">
                      <div className="font-semibold text-ink">{f.title}</div>
                      <p className="mt-1 text-muted">{f.plain_english_explanation}</p>
                    </div>
                  ))}
                  {(!audit.watchouts || audit.watchouts.length === 0) && (
                    <p className="text-xs text-muted">No secondary watchouts flagged.</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-verdict-green/25 bg-verdict-green/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-verdict-green">
                  <CheckCircle2 className="h-4 w-4" /> Policyholder Strengths ({audit.pros?.length || 0})
                </div>
                <div className="mt-3 space-y-2.5">
                  {(audit.pros || []).map((f: any, idx: number) => (
                    <div key={idx} className="rounded-xl border border-hairline bg-elevated p-3 text-xs">
                      <div className="font-semibold text-ink">{f.title}</div>
                      <p className="mt-1 text-muted">{f.plain_english_explanation}</p>
                    </div>
                  ))}
                  {(!audit.pros || audit.pros.length === 0) && (
                    <p className="text-xs text-muted">Include full policy clauses to extract positive protections.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Agent Execution Trace (LangGraph Transparency) */}
            {audit.agent_trace?.length > 0 && (
              <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4">
                <div className="flex items-center gap-1.5 editorial-eyebrow">
                  <Cpu className="h-3.5 w-3.5 text-sage" /> Cyclic LangGraph Node Execution Trace
                </div>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {audit.agent_trace.map((step: any, i: number) => (
                    <div key={i} className="rounded-xl border border-hairline bg-elevated p-2.5 text-[11px]">
                      <div className="flex items-center justify-between font-mono text-[10px] text-sage">
                        <span className="truncate font-semibold">{step.node}</span>
                        <span>{step.latency_ms}ms</span>
                      </div>
                      <p className="mt-1 text-muted">{step.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
