/**
 * 100% Client-Side, Zero-Popup Binary PDF Generator (powered by jsPDF).
 *
 * Works universally on Desktop (Chrome, Edge, Safari, Firefox), Android Chrome,
 * and iOS Safari with ZERO popups, ZERO server round-trips, and ZERO external fonts.
 */

import { jsPDF } from "jspdf";

const PAGE_W = 210; // A4 width (mm)
const PAGE_H = 297; // A4 height (mm)
const MARGIN = 15;
const CONTENT_W = PAGE_W - MARGIN * 2;

function sanitizePdfText(value: unknown): string {
  return String(value ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/[—–]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/·/g, " | ")
    .replace(/→/g, "->")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/✓/g, "[OK]")
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatPdfINR(amount: number | undefined | null): string {
  if (!amount || !Number.isFinite(Number(amount))) return "Flexible";
  return `Rs. ${Math.round(Number(amount)).toLocaleString("en-IN")}`;
}

class EditorialPdfBuilder {
  doc: jsPDF;
  y: number;

  constructor() {
    this.doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    this.y = MARGIN;
  }

  ensureSpace(neededMm: number): void {
    if (this.y + neededMm > PAGE_H - 18) {
      this.doc.addPage();
      this.y = MARGIN;
    }
  }

  addHeader(title: string, subtitle: string, badge: string): void {
    this.doc.setFillColor(246, 245, 240);
    this.doc.roundedRect(MARGIN, this.y, CONTENT_W, 24, 3, 3, "F");
    this.doc.setDrawColor(47, 92, 66);
    this.doc.setLineWidth(0.5);
    this.doc.line(MARGIN, this.y + 24, MARGIN + CONTENT_W, this.y + 24);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(14);
    this.doc.setTextColor(38, 37, 31);
    this.doc.text(sanitizePdfText(title), MARGIN + 4, this.y + 9);

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(82, 78, 70);
    this.doc.text(sanitizePdfText(subtitle), MARGIN + 4, this.y + 15.5);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(47, 92, 66);
    this.doc.text(sanitizePdfText(badge), MARGIN + 4, this.y + 21);

    this.y += 30;
  }

  addSectionHeading(heading: string): void {
    this.ensureSpace(12);
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(11);
    this.doc.setTextColor(47, 92, 66);
    this.doc.text(sanitizePdfText(heading), MARGIN, this.y);
    this.doc.setDrawColor(215, 212, 204);
    this.doc.setLineWidth(0.25);
    this.doc.line(MARGIN, this.y + 2, MARGIN + CONTENT_W, this.y + 2);
    this.y += 7;
  }

  addKeyValue(label: string, value: string): void {
    const cleanVal = sanitizePdfText(value);
    const lines = this.doc.splitTextToSize(`${sanitizePdfText(label)}: ${cleanVal}`, CONTENT_W);
    this.ensureSpace(lines.length * 4.8 + 2);
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(38, 37, 31);
    this.doc.text(lines, MARGIN, this.y);
    this.y += lines.length * 4.8 + 1.5;
  }

  addBullets(items: string[], emptyFallback = "None recorded."): void {
    const list = items.length > 0 ? items : [emptyFallback];
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(9.2);
    this.doc.setTextColor(52, 49, 44);
    for (const raw of list) {
      const wrapped = this.doc.splitTextToSize(`- ${sanitizePdfText(raw)}`, CONTENT_W - 4);
      this.ensureSpace(wrapped.length * 4.5 + 1.5);
      this.doc.text(wrapped, MARGIN + 2, this.y);
      this.y += wrapped.length * 4.5 + 1.5;
    }
    this.y += 2;
  }

  addFooter(disclaimer: string): void {
    const pageCount = this.doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      this.doc.setPage(i);
      this.doc.setDrawColor(220, 218, 212);
      this.doc.setLineWidth(0.2);
      this.doc.line(MARGIN, PAGE_H - 14, MARGIN + CONTENT_W, PAGE_H - 14);
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(7.5);
      this.doc.setTextColor(112, 107, 98);
      this.doc.text(sanitizePdfText(disclaimer), MARGIN, PAGE_H - 9);
      this.doc.text(`Page ${i} of ${pageCount}`, MARGIN + CONTENT_W - 18, PAGE_H - 9);
    }
  }

  save(filename: string): void {
    const safeName = filename.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".pdf";
    this.doc.save(safeName);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function exportDecisionDossierPDF(dossier: any): void {
  const sheet = dossier?.decision_sheet_pdf_3page || {};
  const p1 = sheet.page_1_confirmed_choice_and_alternatives || {};
  const p2 = sheet.page_2_insurer_analytics_and_legal_brief || {};
  const p3 = sheet.page_3_safe_execution_checklist || {};
  const ins = p2.insurer_analytics || {};
  const m = ins.current_metrics_fy24_25 || {};

  const pdf = new EditorialPdfBuilder();

  pdf.addHeader(
    "WhatsInPolicy - Decision PDF Report",
    "Generated 100% locally in your browser | No Login | Zero Insurer Commission",
    `UIN: ${p1.uin || "Public CIS"} | Verified: ${p1.cis_verified_date || "Latest Public Filing"}`
  );

  pdf.addSectionHeading("1. Confirmed Plan Selection");
  if (p1.anonymous_goal_summary) {
    pdf.addKeyValue("Prepared For", p1.anonymous_goal_summary);
  }
  pdf.addKeyValue("Selected Plan", p1.confirmed_plan_name || "Selected Insurance Plan");
  pdf.addKeyValue("Insurer", ins.display_name || p1.insurer_name || "IRDAI-Licensed Insurer");
  pdf.addKeyValue("Category", String(p1.category || "Insurance").toUpperCase());
  pdf.addKeyValue("Target Annual Budget", formatPdfINR(p1.target_budget_inr));
  if (p1.cis_clause_ref) {
    pdf.addKeyValue("CIS Reference", p1.cis_clause_ref);
  }

  pdf.addSectionHeading("2. Verified Clause Pros");
  pdf.addBullets(p1.key_pros || []);

  pdf.addSectionHeading("3. Fine-Print Watchouts");
  pdf.addBullets(p1.key_watchouts || []);

  const alts: any[] = p1.compared_alternatives || [];
  if (alts.length > 0) {
    pdf.addSectionHeading("4. Runner-Up Alternatives Compared");
    pdf.addBullets(
      alts.map(
        (a) =>
          `${a.plan_name} (${a.insurer_name}) | UIN: ${a.uin} | Amount Paid: ${
            a.amount_settlement_ratio_pct ?? "-"
          }% | Complaints/10k: ${a.complaints_per_10k_claims ?? "-"}`
      )
    );
  }

  pdf.addSectionHeading("5. Insurer IRDAI Track Record (Public Disclosures NL-37 & L-39)");
  pdf.addBullets([
    `Claims Settled (Count CSR): ${m.claim_settlement_ratio_count_pct ?? "-"}%`,
    `Amount Paid Ratio (Amount CSR): ${m.amount_settlement_ratio_pct ?? "-"}%`,
    `Denial / Repudiation Rate: ${m.repudiation_denial_rate_pct ?? "-"}%`,
    `Complaints per 10,000 Claims: ${m.complaints_per_10k_claims ?? "-"}`,
    `Solvency Ratio: ${m.solvency_ratio ?? "-"}x (IRDAI Minimum: 1.50x)`,
    `30-Day Settlement Speed: ${m.settlement_within_30d_pct ?? "-"}%`,
  ]);

  if ((ins.top_denial_reasons || []).length > 0) {
    pdf.addSectionHeading("6. Common Historical Denial Triggers to Watch");
    pdf.addBullets(ins.top_denial_reasons || []);
  }

  const rulings: any[] = p2.relevant_supreme_court_rulings || [];
  if (rulings.length > 0) {
    pdf.addSectionHeading("7. Applicable Supreme Court & Consumer Precedents");
    pdf.addBullets(
      rulings.map((r) => `${r.case_name} (${r.year}): ${r.holding_plain_english}`)
    );
  }

  pdf.addSectionHeading("8. Safe Official Checkout & Proposal Checklist");
  pdf.addKeyValue(
    "Verified Official Insurer Website (0 Bytes Sent)",
    p3.verified_official_url || dossier?.safe_official_redirect?.official_url || ""
  );
  pdf.addBullets(p3.riders_to_verify_at_checkout || [], "Confirm exact coverage & riders in CIS.");
  pdf.addBullets(p3.proposal_disclosure_guardrails || []);

  pdf.addFooter(
    "WhatsInPolicy | Educational consumer analysis from public CIS & IRDAI filings. Always verify final wording before purchase."
  );

  pdf.save(`WhatsInPolicy_Decision_${p1.confirmed_plan_id || "Report"}`);
}

export function exportAuditTruthSheetPDF(audit: any): void {
  const spec = audit?.policy_spec || {};
  const verdict = audit?.hold_or_exit || {};
  const cites: any[] =
    audit?.truth_sheet_pdf_payload?.page_2_evidence_and_actions?.verbatim_citations || [];

  const pdf = new EditorialPdfBuilder();

  pdf.addHeader(
    "WhatsInPolicy - Policy X-Ray Report",
    `Personal Details Masked Locally (${audit?.redaction_summary?.total_redactions ?? 0} items stripped) | Zero Server Storage`,
    `Transparency Score: ${audit?.transparency_score ?? "-"}/100 | Verdict: ${String(
      audit?.overall_traffic_light || "amber"
    ).toUpperCase()}`
  );

  pdf.addSectionHeading("1. Policy Summary & Action Verdict");
  pdf.addKeyValue("Policy / Plan", spec.plan_name || "Scanned Policy Document");
  pdf.addKeyValue("Insurer", spec.insurer_name || "Identified from Document");
  pdf.addKeyValue("Category", String(spec.category || "Insurance").toUpperCase());
  pdf.addKeyValue("Recommended Action", verdict.headline || verdict.action || "Review Clauses");
  if (audit?.price_benchmark?.summary) {
    pdf.addKeyValue("Market Cost Benchmark", audit.price_benchmark.summary);
  }

  pdf.addSectionHeading(`2. Major Hidden Traps Found (${(audit?.red_traps || []).length})`);
  pdf.addBullets(
    (audit?.red_traps || []).map(
      (f: any) =>
        `${f.title}: ${f.plain_english_explanation}${
          f.financial_impact_hint ? ` (${f.financial_impact_hint})` : ""
        }`
    ),
    "No severe red-flag traps detected in supplied wording."
  );

  pdf.addSectionHeading(`3. Important Watchouts (${(audit?.watchouts || []).length})`);
  pdf.addBullets(
    (audit?.watchouts || []).map((f: any) => `${f.title}: ${f.plain_english_explanation}`),
    "No secondary watchouts flagged."
  );

  pdf.addSectionHeading(`4. Policyholder Strengths (${(audit?.pros || []).length})`);
  pdf.addBullets(
    (audit?.pros || []).map((f: any) => `${f.title}: ${f.plain_english_explanation}`),
    "Include full policy schedule clauses to extract positive protections."
  );

  if (cites.length > 0) {
    pdf.addSectionHeading("5. Highlighted Policy Excerpts");
    pdf.addBullets(
      cites.map(
        (c) => `Page ${c.page} (${c.section}): "${c.quote}" [${c.verified ? "Verified" : "Check CIS"}]`
      )
    );
  }

  pdf.addSectionHeading("6. Recommended Next Steps & Disclosure Guardrails");
  pdf.addBullets(verdict.next_steps || []);
  pdf.addBullets(audit?.proposal_obligations || []);

  pdf.addFooter(
    "WhatsInPolicy | Generated 100% locally inside your browser. Educational policy review only."
  );

  pdf.save("WhatsInPolicy_Policy_Report");
}
