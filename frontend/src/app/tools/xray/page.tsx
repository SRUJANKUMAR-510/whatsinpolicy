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
  Building2,
  Scale,
  Lightbulb,
  ExternalLink,
  ListChecks,
  Award,
  Clock,
  HeartPulse,
  BookOpen,
  TableProperties,
  Lock,
} from "lucide-react";
import { useAppShell } from "@/components/shell/AppContext";
import { scrubIndianPIILocally } from "@/lib/localPrivacy";
import { API_BASE, auditPolicyTextAPI } from "@/lib/api";
import { PolicyCopilotChat } from "@/components/tools/PolicyCopilotChat";
import { exportAuditTruthSheetPDF } from "@/lib/pdfExporter";
import {
  BrowserPdfPasswordError,
  extractTextFromImageInBrowser,
  extractTextFromPdfInBrowser,
} from "@/lib/browserPdfOcr";

const HUMAN_STEP_LABELS: Record<string, { en: string; hi: string }> = {
  pii_redaction_gate: { en: "Personal-ID Masking", hi: "निजी विवरण सुरक्षा" },
  policy_classifier: { en: "Policy Category Detection", hi: "पॉलिसी श्रेणी पहचान" },
  clause_extraction: { en: "Clause & Limit Extraction", hi: "शर्त व सीमा जांच" },
  trap_detector: { en: "Hidden Trap Detection", hi: "छिपे जोखिम की जांच" },
  actuarial_scoring: { en: "Transparency Scoring", hi: "पारदर्शिता स्कोर" },
  citation_verifier: { en: "Wording Cross-Check", hi: "शर्त सत्यापन" },
  hold_port_verdict: { en: "Hold / Port / Exit Advice", hi: "सलाह व अगले कदम" },
  report_builder: { en: "Report Preparation", hi: "रिपोर्ट तैयारी" },
  // Live backend LangGraph node labels (zero developer jargon shown to consumers)
  PrivacyGuardNode: { en: "Personal-ID Masking", hi: "निजी विवरण सुरक्षा" },
  PageIndexerAndRouterNode: { en: "Document Page Indexing", hi: "दस्तावेज़ पेज जांच" },
  StructuredClauseExtractorNode: { en: "Clause & Limit Extraction", hi: "शर्त व सीमा जांच" },
  HybridRAGRetrieverNode: { en: "Key Clause Matching", hi: "मुख्य शर्त मिलान" },
  DeterministicAuditMathNode: { en: "Rule & Payout Scoring", hi: "नियम व स्कोर जांच" },
  CitationGuardrailJudgeNode: { en: "Verbatim Quote Verification", hi: "शर्त सत्यापन" },
  CitationRepairReflectionNode: { en: "Deep Re-Verification", hi: "पुनः सत्यापन" },
  TruthSheetSynthesizerNode: { en: "Report Preparation", hi: "रिपोर्ट तैयारी" },
};

/* eslint-disable @typescript-eslint/no-explicit-any */
export default function PolicyXRayPage() {
  const { airGappedMode, pushHistory, lang, t } = useAppShell();
  const [rawText, setRawText] = useState("");
  const [categoryHint, setCategoryHint] = useState("auto");
  const [userAge, setUserAge] = useState("");
  const [purchaseYear, setPurchaseYear] = useState("");
  const [clauseQuestion, setClauseQuestion] = useState("");
  const [showMasked, setShowMasked] = useState(true);
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState<any>(null);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [pdfSaved, setPdfSaved] = useState(false);
  const [pendingProtectedFile, setPendingProtectedFile] = useState<File | null>(null);
  const [pdfPassword, setPdfPassword] = useState("");

  const localRedaction = useMemo(() => scrubIndianPIILocally(rawText), [rawText]);

  const runAuditOnExtractedText = async (extractedText: string, label: string, statusNote: string) => {
    setRawText(extractedText);
    if (extractedText.trim().length < 40) {
      setUploadStatus(
        lang === "hi"
          ? `"${label}" से पर्याप्त पठनीय टेक्स्ट नहीं मिल पाया। कृपया साफ स्कैन/फोटो अपलोड करें या नीचे टेक्स्ट पेस्ट करें।`
          : `Could not read enough clear text from "${label}". Try a sharper scan/photo or paste the wording below.`
      );
      return;
    }
    const parsedAge = Number(userAge);
    const parsedYear = Number(purchaseYear);
    const { data } = await auditPolicyTextAPI(extractedText, categoryHint, airGappedMode, {
      userAge: userAge.trim() && Number.isFinite(parsedAge) ? parsedAge : undefined,
      purchaseYear:
        purchaseYear.trim() && Number.isFinite(parsedYear) && parsedYear >= 1970 && parsedYear <= 2030
          ? parsedYear
          : undefined,
      simulationQuestion: clauseQuestion.trim() || undefined,
    });
    setAudit(data);
    setUploadStatus(statusNote);
    pushHistory(`X-Ray: ${data?.policy_spec?.plan_name || label}`, "/tools/xray");
  };

  const runBrowserPdfOrOcrFallback = async (file: File, password?: string) => {
    try {
      const result = await extractTextFromPdfInBrowser(file, {
        password,
        maxOcrPages: 6,
        onProgress: (msg) => setUploadStatus(msg),
      });
      setPendingProtectedFile(null);
      setPdfPassword("");
      const note = result.ocrUsed
        ? lang === "hi"
          ? `"${file.name}" के ${result.ocrPagesRead} स्कैन पेज आपके ब्राउज़र में पढ़े गए (कोई छवि सर्वर पर नहीं गई)।`
          : `Read ${result.ocrPagesRead} scanned page(s) of "${file.name}" privately inside your browser (no images stored).`
        : lang === "hi"
        ? `"${file.name}" आपके ब्राउज़र में सुरक्षित रूप से पढ़ा गया (0 बाइट सहेजे गए)।`
        : `Read "${file.name}" privately inside your browser (nothing saved on disk).`;
      await runAuditOnExtractedText(result.text, file.name, note);
    } catch (err) {
      if (err instanceof BrowserPdfPasswordError) {
        setPendingProtectedFile(file);
        setUploadStatus(
          lang === "hi"
            ? "यह PDF पासवर्ड से सुरक्षित है (आमतौर पर जन्मतिथि DDMMYYYY या PAN)। नीचे पासवर्ड दर्ज करें।"
            : "This PDF is password-protected (usually your Date of Birth like DDMMYYYY or PAN). Enter the password below."
        );
      } else {
        const reason = err instanceof Error && err.message ? err.message.slice(0, 140) : "";
        console.warn("[WhatsInPolicy X-Ray] Local PDF/OCR fallback error:", err);
        setUploadStatus(
          lang === "hi"
            ? `यह PDF सीधे पढ़ा नहीं जा सका${reason ? ` (${reason})` : ""}। कृपया PDF का स्क्रीनशॉट/फोटो अपलोड करें या टेक्स्ट नीचे पेस्ट करें।`
            : `Could not decode this PDF automatically${reason ? ` (${reason})` : ""}. You can upload a photo/screenshot of Page 1–2 or paste the text below.`
        );
      }
    }
  };

  const processPdfFile = async (file: File, password?: string) => {
    setAuditing(true);
    setAudit(null);
    try {
      if (!airGappedMode) {
        setUploadStatus(
          lang === "hi"
            ? `"${file.name}" की सुरक्षित जांच हो रही है...`
            : `Scanning "${file.name}" without storing any file...`
        );
        try {
          const fd = new FormData();
          fd.append("file", file);
          fd.append("category_hint", categoryHint);
          const parsedAge = Number(userAge);
          if (userAge.trim() && Number.isFinite(parsedAge) && parsedAge >= 15 && parsedAge <= 90) {
            fd.append("user_age", String(Math.round(parsedAge)));
          }
          const parsedYear = Number(purchaseYear);
          if (
            purchaseYear.trim() &&
            Number.isFinite(parsedYear) &&
            parsedYear >= 1970 &&
            parsedYear <= 2030
          ) {
            fd.append("purchase_year", String(Math.round(parsedYear)));
          }
          if (password && password.trim()) {
            fd.append("pdf_password", password.trim());
          }
          if (clauseQuestion.trim()) {
            fd.append("simulation_question", clauseQuestion.trim().slice(0, 500));
          }

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 25000);
          let resp: Response;
          try {
            resp = await fetch(`${API_BASE}/api/v1/audit/pdf`, {
              method: "POST",
              body: fd,
              signal: controller.signal,
            });
          } finally {
            clearTimeout(timer);
          }

          if (resp.ok) {
            const data = await resp.json();
            setPendingProtectedFile(null);
            setPdfPassword("");
            setAudit(data);
            setUploadStatus(
              lang === "hi"
                ? `"${file.name}" का स्कैन पूरा हुआ (सर्वर पर 0 बाइट सहेजे गए)।`
                : `Completed scan for "${file.name}" (nothing saved on disk).`
            );
            pushHistory(`X-Ray: ${data?.policy_spec?.plan_name || file.name}`, "/tools/xray");
            return;
          }

          const errPayload = await resp.json().catch(() => ({ detail: null }));
          const detailObj = errPayload?.detail;
          const errCode = typeof detailObj === "object" && detailObj ? detailObj.code : "";
          const errMsg =
            typeof detailObj === "object" && detailObj
              ? detailObj.message
              : typeof detailObj === "string"
              ? detailObj
              : "";

          if (errCode === "PDF_PASSWORD_REQUIRED") {
            setPendingProtectedFile(file);
            setUploadStatus(
              lang === "hi"
                ? "यह PDF पासवर्ड से सुरक्षित है (आमतौर पर जन्मतिथि DDMMYYYY या PAN)। नीचे पासवर्ड दर्ज करें।"
                : errMsg ||
                    "This PDF is password-protected (usually your Date of Birth like DDMMYYYY or PAN). Enter the password below."
            );
            return;
          }

          // For scanned image PDFs or tricky custom-font PDFs, automatically run local browser PDF.js + OCR!
          if (
            errCode === "SCANNED_IMAGE_PDF" ||
            errCode === "PDF_PARSE_ERROR" ||
            String(errMsg).toLowerCase().includes("image-only scan") ||
            resp.status >= 500
          ) {
            await runBrowserPdfOrOcrFallback(file, password);
            return;
          }

          setUploadStatus(
            errMsg ||
              (lang === "hi"
                ? "PDF पढ़ने में समस्या आई। कृपया नीचे पॉलिसी का टेक्स्ट पेस्ट करें।"
                : "Unable to read this PDF. You can paste its text directly below.")
          );
          return;
        } catch {
          // Network hiccup or Render cold timeout -> fall back automatically to local browser PDF.js + OCR
          await runBrowserPdfOrOcrFallback(file, password);
          return;
        }
      }

      // Offline / 0-Byte Local Mode -> extract & OCR 100% inside browser
      await runBrowserPdfOrOcrFallback(file, password);
    } finally {
      setAuditing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadStatus("");
    setAudit(null);
    setPendingProtectedFile(null);
    setPdfPassword("");

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith(".txt")) {
      const txt = await file.text();
      setRawText(txt);
      setUploadStatus(
        lang === "hi"
          ? `"${file.name}" आपके ब्राउज़र में सुरक्षित रूप से लोड हो गया है।`
          : `Loaded "${file.name}" securely in your browser.`
      );
      return;
    }

    if (lowerName.endsWith(".pdf") || lowerName.endsWith(".docx")) {
      await processPdfFile(file);
      return;
    }

    if (/\.(png|jpe?g|webp)$/i.test(lowerName)) {
      setAuditing(true);
      try {
        const res = await extractTextFromImageInBrowser(file, (msg) => setUploadStatus(msg));
        const note =
          lang === "hi"
            ? `"${file.name}" फोटो आपके ब्राउज़र में पढ़ी गई (कोई फोटो सर्वर पर नहीं गई)।`
            : `Read policy image "${file.name}" privately inside your browser (never uploaded).`;
        await runAuditOnExtractedText(res.text, file.name, note);
      } catch {
        setUploadStatus(
          lang === "hi"
            ? "फोटो से टेक्स्ट नहीं पढ़ा जा सका। कृपया साफ फोटो अपलोड करें या टेक्स्ट पेस्ट करें।"
            : "Could not read text from this image. Try a clearer photo or paste the policy text below."
        );
      } finally {
        setAuditing(false);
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
    const parsedAge = Number(userAge);
    const parsedYear = Number(purchaseYear);
    const { data } = await auditPolicyTextAPI(rawText, categoryHint, airGappedMode, {
      userAge: userAge.trim() && Number.isFinite(parsedAge) ? parsedAge : undefined,
      purchaseYear:
        purchaseYear.trim() && Number.isFinite(parsedYear) && parsedYear >= 1970 && parsedYear <= 2030
          ? parsedYear
          : undefined,
      simulationQuestion: clauseQuestion.trim() || undefined,
    });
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
                <option value="travel">{t.nav.catTravel}</option>
                <option value="jewellery">{t.nav.catJewellery}</option>
              </select>
              <label className="btn-secondary-sm shrink-0 cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5 shrink-0" />
                {t.xray.uploadBtn}
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <textarea
            rows={10}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={t.xray.placeholder}
            className="field-input mt-3 font-mono text-xs leading-relaxed"
          />

          <div className="mt-3 grid gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <input
                type="number"
                min={15}
                max={90}
                value={userAge}
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => setUserAge(e.target.value)}
                placeholder={lang === "hi" ? "आयु (वैकल्पिक)" : "Age (Optional)"}
                aria-label={lang === "hi" ? "आपकी आयु (वैकल्पिक)" : "Your Age (Optional)"}
                className="field-input font-mono text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="number"
                min={1970}
                max={2030}
                value={purchaseYear}
                onWheel={(e) => e.currentTarget.blur()}
                onChange={(e) => setPurchaseYear(e.target.value)}
                placeholder={lang === "hi" ? "खरीद वर्ष (जैसे 2020)" : "Bought Year (e.g. 2020)"}
                aria-label={lang === "hi" ? "पॉलिसी खरीद वर्ष (वैकल्पिक)" : "Policy Purchase Year (Optional)"}
                className="field-input font-mono text-xs"
              />
            </div>
            <div className="sm:col-span-6">
              <input
                type="text"
                maxLength={500}
                value={clauseQuestion}
                onChange={(e) => setClauseQuestion(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "कोई सवाल? जैसे 'क्या रूम कैप या मोतियाबिंद पर सीमा है?'"
                    : "Ask a question? e.g. 'Is room rent or cataract capped?'"
                }
                aria-label="Optional clause question"
                className="field-input text-xs"
              />
            </div>
          </div>

          {pendingProtectedFile && (
            <div className="mt-3 rounded-2xl border border-sage/35 bg-sage/[0.06] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Lock className="h-3.5 w-3.5 text-sage" />
                {lang === "hi"
                  ? `"${pendingProtectedFile.name}" अनलॉक करें (पासवर्ड सहेजा नहीं जाता)`
                  : `Unlock "${pendingProtectedFile.name}" (password stays in memory only)`}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && pdfPassword.trim() && !auditing) {
                      processPdfFile(pendingProtectedFile, pdfPassword);
                    }
                  }}
                  placeholder={lang === "hi" ? "PDF पासवर्ड (जैसे DDMMYYYY या PAN)" : "PDF Password (e.g. DDMMYYYY or PAN)"}
                  className="field-input flex-1 text-xs"
                />
                <button
                  type="button"
                  disabled={auditing || !pdfPassword.trim()}
                  onClick={() => processPdfFile(pendingProtectedFile, pdfPassword)}
                  className="btn-primary-sm shrink-0"
                >
                  {lang === "hi" ? "अनलॉक व स्कैन करें" : "Unlock & Scan"}
                </button>
              </div>
            </div>
          )}

          {uploadStatus && <p className="mt-2 text-xs font-medium text-sage">{uploadStatus}</p>}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setRawText("");
                setAudit(null);
                setUploadStatus("");
                setPendingProtectedFile(null);
                setPdfPassword("");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-3.5 py-1.5 text-xs text-muted hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" /> {t.xray.clearBtn}
            </button>

            <button
              type="button"
              onClick={runAudit}
              disabled={auditing || rawText.trim().length < 40}
              className="btn-primary text-xs sm:text-sm"
            >
              <ScanLine className="h-4 w-4" />
              {auditing ? t.xray.runningBtn : t.xray.runBtn}
            </button>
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
                {audit.peer_comparison?.policy_grade && (
                  <div className="rounded-2xl border border-sage/30 bg-sage/10 px-4 py-2 text-center">
                    <div className="font-mono text-2xl font-bold tabular-nums text-sage">
                      {audit.peer_comparison.policy_grade}
                    </div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      {audit.peer_comparison.rating_out_of_5}/5 · #{audit.peer_comparison.estimated_rank} /{" "}
                      {audit.peer_comparison.total_peers_compared}
                    </div>
                  </div>
                )}
                <div className={`rounded-2xl border px-4 py-2 text-center ${lightColor}`}>
                  <div className="font-mono text-2xl font-bold tabular-nums">
                    {audit.transparency_score}/100
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider">
                    {audit.overall_traffic_light} {lang === "hi" ? "स्कोर" : "Score"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    exportAuditTruthSheetPDF(audit);
                    setPdfSaved(true);
                    window.setTimeout(() => setPdfSaved(false), 3000);
                  }}
                  className="btn-primary-sm"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  {pdfSaved
                    ? lang === "hi"
                      ? "PDF डाउनलोड हो गई!"
                      : "Report PDF Downloaded!"
                    : t.xray.downloadPdf}
                </button>
              </div>
            </div>

            {/* 1. THEN vs. NOW — Was It a Good Buy Then? Is It a Best Buy Today? */}
            {audit.buy_verdict_timeline?.at_purchase && audit.buy_verdict_timeline?.today && (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-hairline bg-surface p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="editorial-eyebrow flex items-center gap-1.5 text-muted">
                      <Clock className="h-3.5 w-3.5 text-sage" />
                      {lang === "hi" ? "तब: जब आपने यह पॉलिसी खरीदी" : "Then: When You Bought It"}
                    </span>
                    <span className="rounded-full border border-hairline bg-elevated px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-ink">
                      {audit.buy_verdict_timeline.at_purchase.badge}
                    </span>
                  </div>
                  <div className="mt-2 font-serif text-lg font-medium text-ink">
                    {audit.buy_verdict_timeline.at_purchase.verdict}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {audit.buy_verdict_timeline.at_purchase.summary}
                  </p>
                </div>

                <div className="rounded-2xl border border-sage/30 bg-sage/[0.06] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                      <Award className="h-3.5 w-3.5 text-sage" />
                      {lang === "hi" ? "आज: क्या यह अभी बेस्ट बाय है?" : "Today: Is It a Best Buy Now?"}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                        String(audit.buy_verdict_timeline.today.badge).toLowerCase().includes("best buy") &&
                        !String(audit.buy_verdict_timeline.today.badge).toLowerCase().includes("not")
                          ? "border-verdict-green/35 bg-verdict-green/10 text-verdict-green"
                          : String(audit.buy_verdict_timeline.today.badge).toLowerCase().includes("decent")
                          ? "border-verdict-amber/35 bg-verdict-amber/10 text-verdict-amber"
                          : "border-verdict-red/35 bg-verdict-red/10 text-verdict-red"
                      }`}
                    >
                      {audit.buy_verdict_timeline.today.badge}
                    </span>
                  </div>
                  <div className="mt-2 font-serif text-lg font-medium text-ink">
                    {audit.buy_verdict_timeline.today.verdict}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {audit.buy_verdict_timeline.today.summary}
                  </p>
                  {audit.buy_verdict_timeline.today.bullets?.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-ink">
                      {audit.buy_verdict_timeline.today.bullets.map((b: string, i: number) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* 2. HOW THIS POLICY HELPS YOU IN A DIFFICULT TIME (Real Emergency Walkthrough) */}
            {audit.crisis_walkthrough?.scenario_title && (
              <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                  <HeartPulse className="h-3.5 w-3.5 shrink-0" />
                  {lang === "hi"
                    ? "मुश्किल समय में यह पॉलिसी कैसे मदद करती है"
                    : "How This Policy Helps You in a Difficult Time"}
                </div>
                <h3 className="mt-1.5 font-serif text-xl font-medium text-ink">
                  {audit.crisis_walkthrough.scenario_title}
                </h3>

                {audit.crisis_walkthrough.estimated_claim_split && (
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-hairline bg-elevated p-3">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                        {lang === "hi" ? "उदाहरण बिल" : "Sample Bill"}
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-ink">
                        ₹{Number(audit.crisis_walkthrough.estimated_claim_split.sample_bill_inr).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div className="rounded-xl border border-verdict-green/30 bg-verdict-green/5 p-3">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-verdict-green">
                        {lang === "hi" ? "अनुमानित पॉलिसी भुगतान" : "Est. Policy Pays"}
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-verdict-green">
                        ₹{Number(audit.crisis_walkthrough.estimated_claim_split.policy_pays_inr).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div
                      className={`rounded-xl border p-3 ${
                        Number(audit.crisis_walkthrough.estimated_claim_split.you_pay_inr) > 0
                          ? "border-verdict-amber/35 bg-verdict-amber/5"
                          : "border-hairline bg-elevated"
                      }`}
                    >
                      <div className="font-mono text-[10px] uppercase tracking-wider text-verdict-amber">
                        {lang === "hi" ? "अनुमानित आपकी जेब से" : "Est. You Pay"}
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-ink">
                        ₹{Number(audit.crisis_walkthrough.estimated_claim_split.you_pay_inr).toLocaleString("en-IN")}
                      </div>
                    </div>
                    {audit.crisis_walkthrough.estimated_claim_split.why_shortfall && (
                      <p className="text-xs leading-relaxed text-muted sm:col-span-3">
                        <strong className="text-ink">
                          {lang === "hi" ? "कारण: " : "Why: "}
                        </strong>
                        {audit.crisis_walkthrough.estimated_claim_split.why_shortfall}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-sage">
                      {lang === "hi" ? "यह पॉलिसी क्या कवर करती है" : "What It Covers"}
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
                      {(audit.crisis_walkthrough.what_policy_covers || []).map((item: string, i: number) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                          <span className="text-ink">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink">
                      {lang === "hi" ? "क्लेम के दिन क्या करें" : "What To Do on Claim Day"}
                    </div>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink">
                      {(audit.crisis_walkthrough.claim_day_steps || []).map((step: string, i: number) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
            )}

            {/* 3. COMPLETE A-TO-Z POLICY FEATURES & COVERAGE TABLE */}
            {audit.complete_feature_matrix?.length > 0 && (
              <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                    <TableProperties className="h-3.5 w-3.5 shrink-0" />
                    {lang === "hi"
                      ? "पॉलिसी की A से Z पूरी सुविधाएँ व सीमाएँ"
                      : "Complete A-to-Z Policy Features & Limits"}
                  </div>
                  <span className="font-mono text-[10.5px] text-muted">
                    {lang === "hi"
                      ? "केवल अपलोड किए गए दस्तावेज़ पर आधारित"
                      : "Strictly from uploaded pages — nothing guessed"}
                  </span>
                </div>

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-hairline font-mono text-[10px] uppercase tracking-wider text-muted">
                        <th className="py-2 pr-3">{lang === "hi" ? "सुविधा" : "Feature"}</th>
                        <th className="py-2 pr-3">{lang === "hi" ? "स्थिति" : "Status"}</th>
                        <th className="py-2 pr-3">{lang === "hi" ? "दस्तावेज़ में क्या लिखा है" : "Found in Document"}</th>
                        <th className="py-2">{lang === "hi" ? "सरल अर्थ" : "Plain Meaning"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {audit.complete_feature_matrix.map((row: any, idx: number) => {
                        const statusStyle =
                          row.status === "covered"
                            ? "border-verdict-green/30 bg-verdict-green/10 text-verdict-green"
                            : row.status === "limited"
                            ? "border-verdict-amber/35 bg-verdict-amber/10 text-verdict-amber"
                            : row.status === "excluded"
                            ? "border-verdict-red/35 bg-verdict-red/10 text-verdict-red"
                            : "border-hairline bg-elevated text-muted";
                        const statusLabel =
                          row.status === "covered"
                            ? lang === "hi"
                              ? "कवर है"
                              : "Covered"
                            : row.status === "limited"
                            ? lang === "hi"
                              ? "सीमित"
                              : "Limited"
                            : row.status === "excluded"
                            ? lang === "hi"
                              ? "शामिल नहीं"
                              : "Excluded"
                            : lang === "hi"
                            ? "उल्लेख नहीं"
                            : "Not Stated";
                        return (
                          <tr key={idx} className="align-top">
                            <td className="py-2.5 pr-3 font-semibold text-ink">{row.feature}</td>
                            <td className="py-2.5 pr-3">
                              <span
                                className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${statusStyle}`}
                              >
                                {statusLabel}
                              </span>
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-[11px] text-ink">
                              {row.value}
                              {row.page_ref ? (
                                <span className="ml-1.5 text-[10px] text-muted">(Pg {row.page_ref})</span>
                              ) : null}
                            </td>
                            <td className="py-2.5 leading-relaxed text-muted">{row.plain_meaning}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. PEER RANKING & RATING COMPARISON */}
            {audit.peer_comparison?.total_peers_compared > 0 && (
              <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                    <Award className="h-3.5 w-3.5 shrink-0" />
                    {lang === "hi"
                      ? "अन्य समान पॉलिसियों के मुकाबले रैंकिंग व रेटिंग"
                      : "Ranking & Rating vs. Category Peers"}
                  </div>
                  <span className="rounded-full border border-sage/30 bg-sage/10 px-3 py-0.5 font-mono text-[11px] font-semibold text-sage">
                    {audit.peer_comparison.percentile_label}
                  </span>
                </div>

                {audit.peer_comparison.insurer_vs_peer_avg?.verdict_line && (
                  <p className="mt-2.5 rounded-xl border border-hairline bg-elevated px-3.5 py-2.5 text-xs text-ink">
                    <strong>{lang === "hi" ? "कंपनी बनाम औसत: " : "Insurer vs. Peer Avg: "}</strong>
                    {audit.peer_comparison.insurer_vs_peer_avg.verdict_line}
                  </p>
                )}

                {audit.peer_comparison.top_peer_alternatives?.length > 0 && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-hairline font-mono text-[10px] uppercase tracking-wider text-muted">
                          <th className="py-2 pr-3">{lang === "hi" ? "शीर्ष वैकल्पिक प्लान" : "Top Peer Plan"}</th>
                          <th className="py-2 pr-3">{lang === "hi" ? "राशि भुगतान %" : "Amount Paid %"}</th>
                          <th className="py-2 pr-3">{lang === "hi" ? "शिकायतें / 10k" : "Complaints / 10k"}</th>
                          <th className="py-2">{lang === "hi" ? "मुख्य फायदा" : "Key Advantage"}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {audit.peer_comparison.top_peer_alternatives.map((peer: any) => (
                          <tr key={peer.plan_id} className="align-top">
                            <td className="py-2.5 pr-3">
                              <div className="font-semibold text-ink">{peer.plan_name}</div>
                              <div className="text-[11px] text-muted">{peer.insurer_name}</div>
                            </td>
                            <td className="py-2.5 pr-3 font-mono font-semibold text-sage">
                              {peer.amount_paid_pct != null ? `${peer.amount_paid_pct}%` : "—"}
                            </td>
                            <td className="py-2.5 pr-3 font-mono text-ink">
                              {peer.complaints_per_10k != null ? peer.complaints_per_10k : "—"}
                            </td>
                            <td className="py-2.5 leading-relaxed text-muted">{peer.key_edge}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Plain-English Layman Summary: What Happens If You Claim Tomorrow? */}
            <div className="mt-5 grid gap-4 lg:grid-cols-12">
              <div className="rounded-2xl border border-sage/30 bg-sage/[0.06] p-4 lg:col-span-7">
                <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                  {lang === "hi"
                    ? "सरल भाषा में समझें: क्लेम के दिन क्या होगा?"
                    : "Plain-English Guide: What Happens If You Claim Tomorrow?"}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  {audit.overall_traffic_light === "green"
                    ? lang === "hi"
                      ? `आपकी पॉलिसी ने ${audit.transparency_score}/100 स्कोर किया है। स्कैन की गई शर्तों में बड़े छिपे कटौती जाल नहीं मिले—यदि आपने प्रपोज़ल में सभी स्वास्थ्य/वाहन तथ्य सही बताए हैं, तो यह पॉलिसी रखने लायक (HOLD) दिखती है।`
                      : `Your policy scored ${audit.transparency_score}/100. We found no severe bill-cutting traps in the clauses you shared — assuming all medical/vehicle facts were truthfully declared at signup, this policy looks solid to HOLD.`
                    : audit.overall_traffic_light === "amber"
                    ? lang === "hi"
                      ? `आपकी पॉलिसी ने ${audit.transparency_score}/100 स्कोर किया है। कुछ मध्यम शर्तें या सीमाएँ हैं जिनसे क्लेम के समय आपकी जेब से अतिरिक्त खर्च निकल सकता है—रिन्यूअल से पहले नीचे दी गई चेतावनी ज़रूर जांचें।`
                      : `Your policy scored ${audit.transparency_score}/100. There are moderate limits or missing add-ons that could cause out-of-pocket deductions on claim day — review each watchout below before renewing.`
                    : lang === "hi"
                    ? `सावधान! आपकी पॉलिसी का स्कोर ${audit.transparency_score}/100 है और इसमें बड़ी कटौती वाली शर्तें (Red Traps) मिली हैं। क्लेम के दिन आपका बिल 20%–50% तक कट सकता है। पुरानी पॉलिसी तुरंत बंद न करें—रिन्यूअल से 45–60 दिन पहले सुरक्षित पोर्ट करें।`
                    : `Heads up: your policy scored ${audit.transparency_score}/100 with major claim-cutting traps detected. On claim day, you could pay 20%–50% out of pocket. NEVER cancel your old policy first — safely port or upgrade 45–60 days before renewal.`}
                </p>

                {/* Why We Recommend This Action (Hold / Port / Exit Reasoning) */}
                {audit.hold_or_exit?.reasoning?.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-hairline pt-3">
                    <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-sage">
                      {lang === "hi" ? "यह निष्कर्ष क्यों निकाला गया:" : "Why This Verdict Matters for Your Family:"}
                    </div>
                    <ul className="space-y-1 text-xs leading-relaxed text-muted">
                      {audit.hold_or_exit.reasoning.map((r: string, i: number) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-sage" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Clear Step-by-Step Next Actions for Beginners */}
                {audit.hold_or_exit?.next_steps?.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-hairline pt-3">
                    <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-ink">
                      <ListChecks className="h-3.5 w-3.5 text-sage" />
                      {lang === "hi" ? "अब आपको क्या करना चाहिए (सरल कदम):" : "Simple Next Steps (Zero Jargon):"}
                    </div>
                    <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-ink">
                      {audit.hold_or_exit.next_steps.map((s: string, i: number) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {(audit.price_benchmark?.summary || audit.price_benchmark?.verdict_message) && (
                  <div className="mt-3 rounded-xl border border-hairline bg-surface px-3 py-2 text-xs text-muted">
                    <strong className="text-ink">
                      {lang === "hi" ? "प्रीमियम मूल्य जांच: " : "Premium Fairness Check: "}
                    </strong>
                    {audit.price_benchmark.summary || audit.price_benchmark.verdict_message}
                  </div>
                )}
              </div>

              {/* Insurer Claim Behavior Reality Check (Live IRDAI Track Record) */}
              <div className="rounded-2xl border border-hairline bg-surface p-4 lg:col-span-5">
                <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                  <Building2 className="h-3.5 w-3.5 shrink-0" />
                  {lang === "hi"
                    ? "इस बीमा कंपनी का असली क्लेम रिकॉर्ड"
                    : "How This Insurer Behaves on Real Claims"}
                </div>
                {audit.insurer_analytics ? (
                  <div className="mt-2.5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-serif text-lg font-medium text-ink">
                        {audit.insurer_analytics.display_name || audit.policy_spec?.insurer_name}
                      </div>
                      <span className="rounded-full border border-sage/30 bg-sage/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-sage">
                        {audit.insurer_analytics.derived_analytics?.trust_tier || "IRDAI Verified"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-hairline bg-elevated p-2.5">
                        <div className="text-[10.5px] text-muted">
                          {lang === "hi" ? "क्लेम स्वीकृति (Count CSR)" : "Claims Approved (Count)"}
                        </div>
                        <div className="mt-0.5 font-mono text-base font-bold text-ink">
                          {audit.insurer_analytics.current_metrics_fy24_25?.claim_settlement_ratio_count_pct ??
                            audit.insurer_analytics.metrics?.claim_settlement_ratio_count_pct ??
                            "—"}
                          %
                        </div>
                      </div>
                      <div className="rounded-xl border border-hairline bg-elevated p-2.5">
                        <div className="text-[10.5px] text-muted">
                          {lang === "hi" ? "असली रुपये भुगतान (Amount)" : "Actual Rupees Paid"}
                        </div>
                        <div className="mt-0.5 font-mono text-base font-bold text-sage">
                          {audit.insurer_analytics.current_metrics_fy24_25?.amount_settlement_ratio_pct ??
                            audit.insurer_analytics.metrics?.amount_settlement_ratio_pct ??
                            "—"}
                          %
                        </div>
                      </div>
                      <div className="rounded-xl border border-hairline bg-elevated p-2.5">
                        <div className="text-[10.5px] text-muted">
                          {lang === "hi" ? "क्लेम अस्वीकृति दर" : "Rejection / Denial Rate"}
                        </div>
                        <div className="mt-0.5 font-mono text-base font-bold text-ink">
                          {audit.insurer_analytics.current_metrics_fy24_25?.repudiation_denial_rate_pct ??
                            audit.insurer_analytics.metrics?.repudiation_denial_rate_pct ??
                            "—"}
                          %
                        </div>
                      </div>
                      <div className="rounded-xl border border-hairline bg-elevated p-2.5">
                        <div className="text-[10.5px] text-muted">
                          {lang === "hi" ? "शिकायतें / 10,000 क्लेम" : "Complaints / 10k Claims"}
                        </div>
                        <div className="mt-0.5 font-mono text-base font-bold text-ink">
                          {audit.insurer_analytics.current_metrics_fy24_25?.complaints_per_10k_claims ??
                            audit.insurer_analytics.metrics?.complaints_per_10k_claims ??
                            "—"}
                        </div>
                      </div>
                    </div>
                    {audit.insurer_analytics.derived_analytics?.csr_gap_interpretation && (
                      <p className="rounded-xl border border-hairline bg-elevated/70 p-2.5 text-[11.5px] leading-relaxed text-muted">
                        <strong className="text-ink">
                          {lang === "hi" ? "सरल अर्थ: " : "What this means: "}
                        </strong>
                        {audit.insurer_analytics.derived_analytics.csr_gap_interpretation}
                      </p>
                    )}
                    {audit.insurer_analytics.top_denial_reasons?.length > 0 && (
                      <div>
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-verdict-amber">
                          {lang === "hi"
                            ? "इस कंपनी के क्लेम कटने के प्रमुख कारण:"
                            : "Top Reasons This Insurer Rejects / Cuts Claims:"}
                        </div>
                        <ul className="mt-1 space-y-1 text-[11.5px] text-muted">
                          {audit.insurer_analytics.top_denial_reasons.slice(0, 3).map((d: string, i: number) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-verdict-amber" />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-2.5 text-xs leading-relaxed text-muted">
                    {lang === "hi"
                      ? "अपलोड किए गए टेक्स्ट में बीमा कंपनी का नाम स्पष्ट नहीं मिला। अपने पॉलिसी शेड्यूल का पहला पेज (जहाँ कंपनी का नाम लिखा है) शामिल करें ताकि हम IRDAI क्लेम भुगतान, अस्वीकृति दर और शिकायतों का पूरा रिकॉर्ड दिखा सकें।"
                      : "We couldn't detect the insurer's exact company name in the pasted snippet. Include Page 1 of your policy schedule (with the insurer name) so we can pull their real IRDAI claim payout %, denial rate, and complaint track record."}
                  </p>
                )}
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
                      <p className="mt-1 leading-relaxed text-muted">
                        {f.plain_english_explanation || f.explanation}
                      </p>
                      {f.financial_impact_hint && (
                        <div className="mt-1.5 rounded-lg bg-verdict-red/10 px-2 py-1 font-mono text-[10.5px] font-medium text-verdict-red">
                          {lang === "hi" ? "अनुमानित असर: " : "Rupee Impact: "}
                          {f.financial_impact_hint}
                        </div>
                      )}
                      {f.citation?.verbatim_quote && (
                        <div className="mt-1.5 border-l-2 border-verdict-red/40 pl-2 font-mono text-[10px] text-subtle">
                          Pg {f.citation.page_number || 1}: &ldquo;{String(f.citation.verbatim_quote).slice(0, 140)}&rdquo;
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
                      <p className="mt-1 leading-relaxed text-muted">
                        {f.plain_english_explanation || f.explanation}
                      </p>
                      {f.financial_impact_hint && (
                        <div className="mt-1.5 font-mono text-[10.5px] text-verdict-amber">
                          {f.financial_impact_hint}
                        </div>
                      )}
                      {f.citation?.verbatim_quote && (
                        <div className="mt-1.5 border-l-2 border-verdict-amber/40 pl-2 font-mono text-[10px] text-subtle">
                          Pg {f.citation.page_number || 1}: &ldquo;{String(f.citation.verbatim_quote).slice(0, 140)}&rdquo;
                        </div>
                      )}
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
                      <p className="mt-1 leading-relaxed text-muted">
                        {f.plain_english_explanation || f.explanation}
                      </p>
                      {f.financial_impact_hint && (
                        <div className="mt-1.5 font-mono text-[10.5px] text-verdict-green">
                          {f.financial_impact_hint}
                        </div>
                      )}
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

            {/* Ask Your Policy — Streaming Zero-PII Gemini Interactions Co-Pilot */}
            <PolicyCopilotChat
              key={
                audit.redaction_summary?.document_sha256_post_redaction ||
                audit.policy_spec?.plan_name ||
                "copilot"
              }
              policyText={
                audit.redaction_summary?.redacted_text_for_copilot ||
                localRedaction.redactedText ||
                audit.redaction_summary?.redacted_text_preview ||
                ""
              }
              audit={audit}
            />

            {/* Matched Court Rulings + Your Essential Responsibilities */}
            {(audit.matched_court_rulings?.length > 0 || audit.proposal_obligations?.length > 0) && (
              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {audit.matched_court_rulings?.length > 0 && (
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                      <Scale className="h-3.5 w-3.5 shrink-0" />
                      {lang === "hi"
                        ? "आपकी पॉलिसी से जुड़े सुप्रीम कोर्ट व IRDAI सुरक्षा नियम"
                        : "Court Rulings That Protect You on This Policy"}
                    </div>
                    <div className="mt-2.5 space-y-2.5">
                      {audit.matched_court_rulings.slice(0, 3).map((r: any) => (
                        <div
                          key={r.ruling_id || r.case_name}
                          className="rounded-xl border border-hairline bg-elevated p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-ink">{r.case_name}</span>
                            {r.source_url && (
                              <a
                                href={r.source_url}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                referrerPolicy="no-referrer"
                                className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-sage hover:underline"
                              >
                                {lang === "hi" ? "फैसला पढ़ें" : "Read Ruling"}{" "}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          <p className="mt-1 leading-relaxed text-muted">{r.holding_plain_english}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {audit.proposal_obligations?.length > 0 && (
                  <div className="rounded-2xl border border-hairline bg-surface p-4">
                    <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      {lang === "hi"
                        ? "क्लेम सुरक्षित रखने के लिए आपकी ज़रूरी ज़िम्मेदारियाँ"
                        : "Rules You Must Follow So Your Claim Is Never Rejected"}
                    </div>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-muted">
                      {audit.proposal_obligations.map((ob: string, i: number) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 rounded-xl border border-hairline bg-elevated p-2.5"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                          <span className="text-ink">{ob}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Key Financial Terms Explained (Strictly Terms Relevant to This Policy) */}
            {audit.financial_terms_glossary?.length > 0 && (
              <div className="mt-5 rounded-2xl border border-hairline bg-surface p-4">
                <div className="editorial-eyebrow flex items-center gap-1.5 text-sage">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  {lang === "hi"
                    ? "इस पॉलिसी में उपयोग होने वाले मुख्य वित्तीय शब्द (सरल अर्थ)"
                    : "Key Financial Terms in This Policy (Plain English)"}
                </div>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {audit.financial_terms_glossary.map((item: any, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-hairline bg-elevated p-3 text-xs"
                    >
                      <div className="font-semibold text-ink">{item.term}</div>
                      <p className="mt-1 leading-relaxed text-muted">{item.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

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

            {/* Bottom Reference PDF Export Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage/30 bg-sage/[0.06] px-4 py-3.5">
              <div className="text-xs">
                <div className="font-semibold text-ink">
                  {lang === "hi"
                    ? "अपनी पूरी A-to-Z पॉलिसी एक्स-रे रिपोर्ट सहेजें"
                    : "Save Your Complete A-to-Z Policy X-Ray Report"}
                </div>
                <p className="mt-0.5 text-muted">
                  {lang === "hi"
                    ? "पूरी सुविधा सूची, रैंकिंग, तब बनाम आज का निष्कर्ष और क्लेम गाइड — आपके ब्राउज़र में 100% स्थानीय PDF।"
                    : "Includes A-to-Z features, peer ranking, Then vs. Now verdict, emergency claim split & financial terms — generated locally in your browser."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  exportAuditTruthSheetPDF(audit);
                  setPdfSaved(true);
                  window.setTimeout(() => setPdfSaved(false), 3000);
                }}
                className="btn-primary text-xs sm:text-sm"
              >
                <FileDown className="h-4 w-4" />
                {pdfSaved
                  ? lang === "hi"
                    ? "PDF डाउनलोड हो गई!"
                    : "Report PDF Downloaded!"
                  : lang === "hi"
                  ? "पूरी A-to-Z रिपोर्ट PDF डाउनलोड करें"
                  : "Export Full A-to-Z Report PDF"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
