/**
 * Shield 2: 100% Browser-Generated Print/PDF Truth & Decision Sheet Exporter.
 *
 * Compiles crisp editorial A4 sheets completely inside the user's browser
 * (zero server round-trip, zero external font/CDN calls, zero watermarks).
 */

import { formatINR } from "./localPrivacy";

function openCleanPrintWindow(title: string, bodyHtml: string): void {
  const win = window.open("", "_blank", "noopener,noreferrer,width=920,height=980");
  if (!win) {
    alert("Allow pop-ups briefly so your browser can generate your local PDF sheet.");
    return;
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; color: #111318; background: #ffffff; font-size: 11.5pt; line-height: 1.48; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111318; padding-bottom: 10px; margin-bottom: 16px; }
    .brand { font-size: 16pt; font-weight: 800; letter-spacing: -0.03em; }
    .stamp { font-size: 8.5pt; background: #f1f5f9; padding: 5px 9px; border-radius: 6px; font-weight: 600; color: #334155; }
    h2 { font-size: 13pt; margin: 16px 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
    .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background: #fafafa; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 8.5pt; font-weight: 700; text-transform: uppercase; }
    .green { background: #dcfce7; color: #166534; }
    .amber { background: #fef3c7; color: #92400e; }
    .red { background: #fee2e2; color: #991b1b; }
    table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 9.5pt; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; font-variant-numeric: tabular-nums; }
    th { background: #f1f5f9; font-weight: 700; }
    ul { margin: 6px 0; padding-left: 18px; }
    li { margin-bottom: 4px; font-size: 10pt; }
    .page-break { page-break-before: always; padding-top: 8px; }
    .footer { margin-top: 20px; font-size: 8.5pt; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 8px; }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>
    window.onload = function () { setTimeout(function () { window.print(); }, 250); };
  </script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function exportDecisionDossierPDF(dossier: any): void {
  const sheet = dossier.decision_sheet_pdf_3page;
  const p1 = sheet.page_1_confirmed_choice_and_alternatives;
  const p2 = sheet.page_2_insurer_analytics_and_legal_brief;
  const p3 = sheet.page_3_safe_execution_checklist;
  const ins = p2.insurer_analytics || {};
  const m = ins.current_metrics_fy24_25 || {};

  const altRows = (p1.compared_alternatives || [])
    .map(
      (a: any) => `<tr>
        <td><strong>${a.plan_name}</strong><br/><small>${a.insurer_name}</small></td>
        <td>${a.uin}</td>
        <td>${a.amount_settlement_ratio_pct ?? "—"}%</td>
        <td>${a.complaints_per_10k_claims ?? "—"}</td>
      </tr>`
    )
    .join("");

  const rulingsHtml = (p2.relevant_supreme_court_rulings || [])
    .map(
      (r: any) =>
        `<li><strong>${r.case_name} (${r.year}):</strong> ${r.holding_plain_english}</li>`
    )
    .join("");

  const html = `
    <div class="header">
      <div>
        <div class="brand">WhatsInPolicy.in — Final Decision & Analytics Dossier</div>
        <div style="font-size:9.5pt;color:#475569;">100% Browser-Generated · Zero Login · Zero Insurer Commission</div>
      </div>
      <div class="stamp">UIN: ${p1.uin} · CIS Verified ${p1.cis_verified_date}</div>
    </div>

    <div class="card">
      <span class="badge green">Confirmed Selection</span>
      <h2 style="border:none;margin:6px 0 4px;">${p1.confirmed_plan_name}</h2>
      <div><strong>Category:</strong> ${String(p1.category).toUpperCase()} &nbsp;|&nbsp; <strong>Target Budget:</strong> ${p1.target_budget_inr ? formatINR(p1.target_budget_inr) + "/yr" : "Flexible"}</div>
      <div style="font-size:9.5pt;color:#475569;margin-top:4px;"><strong>CIS Reference:</strong> ${p1.cis_clause_ref}</div>
    </div>

    <div class="grid" style="margin-top:12px;">
      <div class="card">
        <strong>Verified Clause Pros</strong>
        <ul>${(p1.key_pros || []).map((x: string) => `<li>${x}</li>`).join("")}</ul>
      </div>
      <div class="card">
        <strong>Fine-Print Watchouts</strong>
        <ul>${(p1.key_watchouts || []).map((x: string) => `<li>${x}</li>`).join("")}</ul>
      </div>
    </div>

    <h2>Runner-Up Alternatives Compared</h2>
    <table>
      <thead><tr><th>Plan & Insurer</th><th>UIN</th><th>Amount CSR %</th><th>Complaints / 10k</th></tr></thead>
      <tbody>${altRows || "<tr><td colspan='4'>Single-plan direct confirmation</td></tr>"}</tbody>
    </table>

    <div class="page-break">
      <h2>Page 2 — Insurer IRDAI Track Record & Supreme Court Precedents</h2>
      <table>
        <thead><tr><th>Count CSR %</th><th>Amount Settlement %</th><th>Denial Rate %</th><th>Complaints / 10k</th><th>Solvency Ratio</th><th>&lt;30d Speed %</th></tr></thead>
        <tbody>
          <tr>
            <td>${m.claim_settlement_ratio_count_pct ?? "—"}%</td>
            <td><strong>${m.amount_settlement_ratio_pct ?? "—"}%</strong></td>
            <td>${m.repudiation_denial_rate_pct ?? "—"}%</td>
            <td>${m.complaints_per_10k_claims ?? "—"}</td>
            <td>${m.solvency_ratio ?? "—"}x (Min 1.50x)</td>
            <td>${m.settlement_within_30d_pct ?? "—"}%</td>
          </tr>
        </tbody>
      </table>
      <div class="card">
        <strong>Top Historical Denial Triggers at ${ins.display_name || "Insurer"}:</strong>
        <ul>${(ins.top_denial_reasons || []).map((x: string) => `<li>${x}</li>`).join("")}</ul>
      </div>
      <h2>Applicable Supreme Court of India Rulings</h2>
      <ul>${rulingsHtml}</ul>

      <h2>Page 3 — Safe Official Checkout & Proposal Guardrails</h2>
      <div class="card">
        <div><strong>Verified Official Insurer URL (Zero Data Sent):</strong> ${p3.verified_official_url}</div>
        <strong style="display:block;margin-top:8px;">Exact Riders / Clauses to Verify Before Paying:</strong>
        <ul>${(p3.riders_to_verify_at_checkout || []).map((x: string) => `<li>${x}</li>`).join("")}</ul>
        <strong style="display:block;margin-top:8px;">Proposal Legal Guardrails:</strong>
        <ul>${(p3.proposal_disclosure_guardrails || []).map((x: string) => `<li>${x}</li>`).join("")}</ul>
      </div>
      <div class="footer">
        Educational analysis compiled locally by WhatsInPolicy.in from public CIS & IRDAI disclosures. Not an IRDAI solicitation or binding insurer quote.
      </div>
    </div>
  `;

  openCleanPrintWindow(`WhatsInPolicy_${p1.confirmed_plan_id}`, html);
}

export function exportAuditTruthSheetPDF(audit: any): void {
  const spec = audit.policy_spec || {};
  const light = String(audit.overall_traffic_light || "amber").toLowerCase();
  const verdict = audit.hold_or_exit || {};
  const cites = (audit.truth_sheet_pdf_payload?.page_2_evidence_and_actions?.verbatim_citations || [])
    .map(
      (c: any) => `<tr>
        <td>Page ${c.page}</td>
        <td>${c.section}</td>
        <td>"${c.quote}"</td>
        <td>${c.verified ? "Verified ✓" : "Check CIS"}</td>
      </tr>`
    )
    .join("");

  const html = `
    <div class="header">
      <div>
        <div class="brand">WhatsInPolicy.in — 2-Page Policy X-Ray Truth Sheet</div>
        <div style="font-size:9.5pt;color:#475569;">Redacted Locally (${audit.redaction_summary?.total_redactions ?? 0} PII items stripped) · Zero Server Storage</div>
      </div>
      <div class="stamp">Transparency Score: ${audit.transparency_score}/100</div>
    </div>

    <div class="card">
      <span class="badge ${light}">${verdict.action || light.toUpperCase()}</span>
      <h2 style="border:none;margin:6px 0 4px;">${spec.plan_name || "Audited Policy"} — ${spec.insurer_name || ""}</h2>
      <p style="margin:4px 0;"><strong>Verdict:</strong> ${verdict.headline || ""}</p>
      ${audit.price_benchmark?.summary ? `<p style="margin:4px 0;font-size:10pt;"><strong>Market Cost Benchmark:</strong> ${audit.price_benchmark.summary}</p>` : ""}
    </div>

    <div class="grid" style="margin-top:12px;">
      <div class="card">
        <strong>Green Strengths (${(audit.pros || []).length})</strong>
        <ul>${(audit.pros || []).map((f: any) => `<li><strong>${f.title}:</strong> ${f.plain_english_explanation}</li>`).join("") || "<li>None flagged</li>"}</ul>
      </div>
      <div class="card">
        <strong>Red Hidden Traps & Watchouts (${(audit.red_traps || []).length + (audit.watchouts || []).length})</strong>
        <ul>${[...(audit.red_traps || []), ...(audit.watchouts || [])].map((f: any) => `<li><strong>[${f.severity.toUpperCase()}] ${f.title}:</strong> ${f.financial_impact_hint}</li>`).join("") || "<li>Zero red traps detected</li>"}</ul>
      </div>
    </div>

    <div class="page-break">
      <h2>Page 2 — Verbatim Clause Citations & Statutory Action Plan</h2>
      <table>
        <thead><tr><th>Page</th><th>Section</th><th>Verbatim Source Excerpt</th><th>Guardrail</th></tr></thead>
        <tbody>${cites}</tbody>
      </table>
      <div class="card">
        <strong>Recommended Next Steps:</strong>
        <ul>${(verdict.next_steps || []).map((s: string) => `<li>${s}</li>`).join("")}</ul>
        <strong>Your Proposal & Claim Obligations:</strong>
        <ul>${(audit.proposal_obligations || []).map((s: string) => `<li>${s}</li>`).join("")}</ul>
      </div>
      <div class="footer">
        Generated 100% locally inside your browser on WhatsInPolicy.in. Educational clause & arithmetic analysis only.
      </div>
    </div>
  `;

  openCleanPrintWindow("WhatsInPolicy_Truth_Sheet", html);
}
