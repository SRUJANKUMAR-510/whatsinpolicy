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
  ClipboardCheck,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { scrubIndianPIILocally } from "@/lib/localPrivacy";
import { API_BASE, auditPolicyTextAPI } from "@/lib/api";
import { exportAuditTruthSheetPDF } from "@/lib/pdfExporter";

const HUMAN_STEP_LABELS: Record<string, { en: string; hi: string }> = {
  pii_redaction_gate: { en: "Personal-ID Masking", hi: "निजी विवरण सुरक्षा" },
  policy_classifier: { en: "Policy Category Detection", hi: "पॉलिसी श्रेणी पहचान" },
  clause_extraction: { en: "Clause & Limit Extraction", hi: "शर्त व सीमा जांच" },
  trap_detector: { en: "Hidden Trap Detection", hi: "छिपे जोखिम की जांच" },
  actuarial_scoring: { en: "Transparency Scoring", hi: "पारदर्शिता स्कोर" },
  citation_verifier: { en: "Wording Cross-Check", hi: "शर्त सत्यापन" },
  hold_port_verdict: { en: "Hold / Port / Exit Advice", hi: "सलाह व अगले कदम" },
  report_builder: { en: "Report Preparation", hi: "रिपोर्ट तैयारी" },
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PolicyXRayPage() {
  const { airGappedMode, pushHistory, lang, t } = useAppShell();
  const [rawText, setRawText] = useState("");
  const [categoryHint, setCategoryHint] = useState("auto");
  const [showMasked, setShowMasked] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState<any>(null);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [pdfSaved, setPdfSaved] = useState(false);

  const localRedaction = useMemo(() => scrubIndianPIILocally(rawText), [rawText]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("");
    setAudit(null);

    if (file.name.toLowerCase().endsWith(".txt")) {
      const txt = await file.text();
      setRawText(txt);
      setUploadStatus(
        lang === "hi"
          ? `"${file.name}" आपके ब्राउज़र में सुरक्षित रूप से लोड हो गया है।`
          : `Loaded "${file.name}" securely in your browser.`
      );
      return;
    }

    if (file.name.toLowerCase().endsWith(".pdf")) {
      if (!airGappedMode) {
        setAuditing(true);
        setUploadStatus(
          lang === "hi"
            ? `"${file.name}" की सुरक्षित जांच हो रही है...`
            : `Scanning "${file.name}" without storing any file...`
        );
        try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("category_hint", categoryHint);
          const resp = await fetch(`${API_BASE}/api/v1/audit/pdf`, {
            method: "POST",
            body: fd,
          });
          if (!resp.ok) {
            const err = await resp.json().catch(() => ({ detail: "Unable to read PDF." }));
            setUploadStatus(
              err.detail ||
                (lang === "hi"
                  ? "PDF पढ़ने में समस्या आई। कृपया नीचे पॉलिसी का टेक्स्ट पेस्ट करें।"
                  : "Unable to read this PDF. You can paste its text directly below.")
            );
          } else {
            const data = await resp.json();
            setAudit(data);
            setUploadStatus(
              lang === "hi"
                ? `"${file.name}" का स्कैन पूरा हुआ (सर्वर पर 0 बाइट सहेजे गए)।`
                : `Completed scan for "${file.name}" (nothing saved on disk).`
            );
            pushHistory(`X-Ray: ${data?.policy_spec?.plan_name || file.name}`, "/tools/xray");
          }
        } catch {
          setUploadStatus(
            lang === "hi"
              ? "ऑफ़लाइन मोड सक्रिय — सीधे नीचे टेक्स्ट पेस्ट करके ब्राउज़र में स्कैन करें।"
              : "Paste your policy text below to run the scan directly inside your browser."
          );
        } finally {
          setAuditing(false);
        }
        return;
      }

      const txt = await file.text();
      const readable = txt.replace(/[^\x20-\x7E\r\n]/g, " ").replace(/\s{3,}/g, "\n").trim();
      if (readable.length > 120) {
        setRawText(readable.slice(0, 60000));
        setUploadStatus(
          lang === "hi"
            ? `"${file.name}" से टेक्स्ट आपके ब्राउज़र में निकाला गया।`
            : `Extracted readable text from "${file.name}" inside your browser.`
        );
      } else {
        setUploadStatus(
          lang === "hi"
            ? "यह PDF स्कैन की हुई छवि है। कृपया 'लाइव मोड' चालू करें या नीचे पॉलिसी टेक्स्ट पेस्ट करें।"
            : "This PDF appears compressed or image-scanned. Switch to Live Mode in the header or paste your policy wording below."
        );
      }
    }
  };

  const runAudit = async () => {
    if (rawText.trim().length < 40) {
      setUploadStatus(
        lang === "hi"
          ? "कृपया PDF/TXT अपलोड करें या पॉलिसी की कम से कम 40 अक्षरों की शर्तें पेस्ट करें।"
          : "Please upload a PDF/TXT file or paste at least 40 characters of policy wording."
      );
      return;
    }
    setUploadStatus("");
    setAuditing(true);
    const { data } = await auditPolicyTextAPI(rawText, categoryHint, airGappedMode);
    setAudit(data);
    setAuditing(false);
    pushHistory(`X-Ray: ${data?.policy_spec?.plan_name || "Policy Check"}`, "/tools/xray");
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
        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold uppercase tracking-[0.11em] text-sage">
          <ShieldCheck className="h-3.5 w-3.5" /> {t.xray.eyebrow}
        </span>
        <h1 className="mt-1.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
          {t.xray.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{t.xray.sub}</p>
      </div>

      {/* Input + Live Browser Masking Preview */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="bento-card rounded-[20px] bg-surface p-4 sm:p-5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <span className="editorial-eyebrow">{t.xray.uploadTitle}</span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryHint}
                onChange={(e) => setCategoryHint(e.target.value)}
                className="min-w-0 flex-1 rounded-full border border-hairline bg-elevated px-3 py-1.5 text-xs text-ink sm:flex-none"
              >
                <option value="auto">
                  {lang === "hi" ? "श्रेणी स्वतः पहचानें" : "Auto-Detect Category"}
                </option>
                <option value="health">{t.nav.catHealth}</option>
                <option value="motor">{t.nav.catMotor}</option>
                <option value="term_life">{t.nav.catTerm}</option>
                <option value="endowment_ulip">
                  {lang === "hi" ? "LIC / एंडोमेंट / ULIP" : "LIC / Endowment / ULIP"}
                </option>
                <option value="corporate_ghi">
                  {lang === "hi" ? "ऑफ़िस कॉर्पोरेट GHI" : "Office Corporate GHI"}
                </option>
                <option value="home">{t.nav.catHome}</option>
              </select>
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs font-semibold text-sage transition hover:border-sage">
                <Upload className="h-3.5 w-3.5 shrink-0" />
                {t.xray.uploadBtn}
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
            placeholder={t.xray.placeholder}
            className="field-input mt-3 font-mono text-xs leading-relaxed"
          />

          {uploadStatus && <p className="mt-2 text-xs font-medium text-sage">{uploadStatus}</p>}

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
              <RotateCcw className="h-3 w-3" /> {t.xray.clearBtn}
            </button>

            {auditing || rawText.trim().length < 40 ? (
              <button
                type="button"
                onClick={runAudit}
                disabled
                className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-hairline bg-elevated px-5 py-2.5 text-xs font-semibold text-muted"
              >
                <ScanLine className="h-3.5 w-3.5 opacity-60" />
                {auditing ? t.xray.runningBtn : t.xray.runBtn}
              </button>
            ) : (
              <span className="wip-cta-ring">
                <button
                  type="button"
                  onClick={runAudit}
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-canvas"
                >
                  <ScanLine className="h-3.5 w-3.5 text-copper" />
                  {t.xray.runBtn}
                </button>
              </span>
            )}
          </div>
        </div>

        {/* Live Browser Privacy Masking Proof Pane */}
        <div className="bento-card relative overflow-hidden rounded-[20px] p-4 sm:p-5">
          {auditing && (
            <div className="mark-scan-line pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-sage/20 to-transparent" />
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="editorial-eyebrow">{t.xray.privacyPreviewTitle}</span>
            <button
              type="button"
              onClick={() => setShowMasked((m) => !m)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:text-ink"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              {showMasked ? t.xray.showMasked : t.xray.showRaw}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border border-verdict-green/30 bg-verdict-green/10 px-3 py-1 font-mono text-[11px] font-semibold text-verdict-green">
              {localRedaction.totalRedactions}{" "}
              {lang === "hi"
                ? "निजी विवरण ब्राउज़र में सुरक्षित रूप से छिपाए गए"
                : "Personal Detail(s) Masked Locally"}
            </span>
            {localRedaction.findings.map((f) => (
              <span
                key={f.entityType}
                className="rounded-full border border-hairline bg-surface px-2.5 py-1 font-mono text-[10.5px] text-muted"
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
              : t.xray.emptyPreview}
          </pre>
        </div>
      </div>

      {/* Policy Check Report */}
      {audit && (
        <div className="wf-fade space-y-5">
          <div className="paper-grain bento-card rounded-[22px] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <span className="editorial-eyebrow">
                  {audit.policy_spec?.insurer_name ||
                    (lang === "hi" ? "पॉलिसी एक्स-रे रिपोर्ट" : "Policy X-Ray Report")}{" "}
                  · {String(audit.policy_spec?.category || "").toUpperCase()}
                </span>
                <h2 className="mt-1 font-serif text-3xl font-medium text-ink">
                  {audit.policy_spec?.plan_name ||
                    (lang === "hi" ? "जांची गई पॉलिसी" : "Scanned Policy Document")}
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
                    {audit.overall_traffic_light} {lang === "hi" ? "स्कोर" : "Verdict"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    exportAuditTruthSheetPDF(audit);
                    setPdfSaved(true);
                    window.setTimeout(() => setPdfSaved(false), 3000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-canvas"
                >
                  <FileDown className="h-3.5 w-3.5 text-copper" />
                  {pdfSaved
                    ? lang === "hi"
                      ? "PDF डाउनलोड हो गई!"
                      : "Report PDF Downloaded!"
                    : t.xray.downloadPdf}
                </button>
              </div>
            </div>

            {/* Traffic-Light Findings */}
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-verdict-red/25 bg-verdict-red/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-verdict-red">
                  <AlertOctagon className="h-4 w-4" /> {t.xray.redTraps} (
                  {audit.red_traps?.length || 0})
                </div>
                <div className="mt-3 space-y-2.5">
                  {(audit.red_traps || []).map((f: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-hairline bg-elevated p-3 text-xs"
                    >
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
                    <p className="text-xs text-muted">
                      {lang === "hi"
                        ? "दी गई शर्तों में कोई बड़ा छिपा जाल नहीं मिला।"
                        : "No severe red-flag traps detected in supplied wording."}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-verdict-amber/25 bg-verdict-amber/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-verdict-amber">
                  <AlertTriangle className="h-4 w-4" /> {t.xray.watchouts} (
                  {audit.watchouts?.length || 0})
                </div>
                <div className="mt-3 space-y-2.5">
                  {(audit.watchouts || []).map((f: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-hairline bg-elevated p-3 text-xs"
                    >
                      <div className="font-semibold text-ink">{f.title}</div>
                      <p className="mt-1 text-muted">{f.plain_english_explanation}</p>
                    </div>
                  ))}
                  {(!audit.watchouts || audit.watchouts.length === 0) && (
                    <p className="text-xs text-muted">
                      {lang === "hi"
                        ? "कोई अतिरिक्त चेतावनी नहीं मिली।"
                        : "No secondary watchouts flagged."}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-verdict-green/25 bg-verdict-green/5 p-4">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-verdict-green">
                  <CheckCircle2 className="h-4 w-4" /> {t.xray.strengths} ({audit.pros?.length || 0})
                </div>
                <div className="mt-3 space-y-2.5">
                  {(audit.pros || []).map((f: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-hairline bg-elevated p-3 text-xs"
                    >
                      <div className="font-semibold text-ink">{f.title}</div>
                      <p className="mt-1 text-muted">{f.plain_english_explanation}</p>
                    </div>
                  ))}
                  {(!audit.pros || audit.pros.length === 0) && (
                    <p className="text-xs text-muted">
                      {lang === "hi"
                        ? "सकारात्मक सुरक्षा शर्तें देखने के लिए पूरी पॉलिसी का टेक्स्ट जोड़ें।"
                        : "Include full policy clauses to extract positive protections."}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Step-by-Step Policy Check Summary (Human Copy — Zero Framework Jargon) */}
            {audit.agent_trace?.length > 0 && (
              <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4">
                <div className="editorial-eyebrow flex items-center gap-1.5">
                  <ClipboardCheck className="h-3.5 w-3.5 text-sage" /> {t.xray.stepLogTitle}
                </div>
                <div className="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {audit.agent_trace.map((step: any, i: number) => {
                    const mapped = HUMAN_STEP_LABELS[step.node];
                    const stepLabel = mapped
                      ? lang === "hi"
                        ? mapped.hi
                        : mapped.en
                      : `${lang === "hi" ? "जांच चरण" : "Check Step"} ${i + 1}`;
                    return (
                      <div
                        key={i}
                        className="rounded-xl border border-hairline bg-elevated p-2.5 text-xs"
                      >
                        <div className="font-mono text-[10.5px] font-semibold text-sage">
                          {stepLabel}
                        </div>
                        <p className="mt-1 text-[11.5px] text-muted">{step.summary}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
