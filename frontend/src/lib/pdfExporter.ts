/**
 * 100% Client-Side, Zero-Popup Binary PDF Generator (powered by jsPDF).
 *
 * Works universally on Desktop (Chrome, Edge, Safari, Firefox), Android Chrome,
 * and iOS Safari with ZERO popups, ZERO server round-trips, and ZERO external fonts.
 *
 * Every generated page automatically carries a subtle diagonal authenticity watermark
 * behind the foreground content, with natural pagination (no artificial page cap).
 */

import { jsPDF } from "jspdf";
import {
  CATEGORY_DOCUMENTS_READY,
  CATEGORY_GUARDRAILS,
  CATEGORY_PURCHASE_STEPS,
  SUBASSET_DENIAL_TRIGGERS,
  SUBASSET_DOCUMENTS_READY,
  SUBASSET_GUARDRAILS,
  SUBASSET_LABELS,
  SUBASSET_PURCHASE_STEPS,
  filterCategoryDenialTriggers,
  selectCategoryRulings,
} from "./categoryDecisionData";

const PAGE_W = 210; // A4 width (mm)
const PAGE_H = 297; // A4 height (mm)
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_GUARD_Y = PAGE_H - 17;

// Brand Palette (Editorial Forest Sage + Warm Ink)
const RGB_SAGE: [number, number, number] = [31, 81, 53];
const RGB_INK: [number, number, number] = [34, 33, 28];
const RGB_MUTED: [number, number, number] = [88, 84, 76];
const RGB_SUBTLE: [number, number, number] = [125, 120, 111];
const RGB_LINE: [number, number, number] = [212, 218, 213];
const RGB_AMBER: [number, number, number] = [154, 92, 22];

function sanitizePdfText(value: unknown): string {
  return String(value ?? "")
    .replace(/₹/g, "Rs. ")
    .replace(/€/g, "EUR ")
    .replace(/£/g, "GBP ")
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

function formatCategoryLabel(category: string | undefined, assetSubtype?: string | null): string {
  if (assetSubtype && SUBASSET_LABELS[assetSubtype]) {
    return SUBASSET_LABELS[assetSubtype];
  }
  const map: Record<string, string> = {
    health: "Health & Medical",
    term_life: "Life & Pure Term",
    endowment_ulip: "Life / Endowment",
    motor: "Motor & EV",
    travel: "Travel Insurance",
    home: "Home (BGR)",
    jewellery: "Valuables, Gadgets & Misc",
  };
  const key = String(category || "insurance").toLowerCase();
  return map[key] || key.replace(/_/g, " ").toUpperCase();
}

function cleanPreparedFor(raw: unknown): string {
  const text = sanitizePdfText(raw);
  if (!text) return "";
  // Strip legacy prefixes like "Prepared locally for Ajay | Zero-Commission Benchmark"
  const stripped = text
    .replace(/^prepared\s+(locally\s+)?for\s*:?\s*/i, "")
    .replace(/\s*\|\s*zero-commission\s+benchmark$/i, "")
    .replace(/^personal\s+zero-commission\s+benchmark\s+shortlist$/i, "")
    .trim();
  return stripped;
}

class EditorialPdfBuilder {
  doc: jsPDF;
  y: number;

  constructor() {
    this.doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    this.drawPageWatermark();
    this.y = MARGIN;
  }

  /**
   * Subtle diagonal authenticity watermark rendered behind content on EVERY page.
   * Uses soft sage-grey RGB before foreground text so it works identically across
   * Chrome, Edge, Adobe Reader, iOS QuickLook, and Android PDF viewers.
   */
  drawPageWatermark(): void {
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(26);
    this.doc.setTextColor(233, 238, 234);
    this.doc.text("WhatsInPolicy  |  Zero Commission", PAGE_W / 2, PAGE_H / 2 + 12, {
      align: "center",
      angle: 35,
    });

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(10.5);
    this.doc.setTextColor(239, 243, 240);
    this.doc.text(
      "Authentic Local Consumer Copy  |  Independent IRDAI Public Disclosures",
      PAGE_W / 2 + 6,
      PAGE_H / 2 + 24,
      {
        align: "center",
        angle: 35,
      }
    );
  }

  ensureSpace(neededMm: number): void {
    if (this.y + neededMm > FOOTER_GUARD_Y) {
      this.doc.addPage();
      this.drawPageWatermark();
      this.y = MARGIN;
    }
  }

  addHeader(title: string, subtitle: string, badge: string): void {
    // Clean deep sage top stripe + bordered editorial header (transparent body preserves watermark feel)
    this.doc.setFillColor(...RGB_SAGE);
    this.doc.rect(MARGIN, this.y, CONTENT_W, 2.2, "F");

    this.doc.setDrawColor(...RGB_LINE);
    this.doc.setLineWidth(0.3);
    this.doc.roundedRect(MARGIN, this.y + 2.2, CONTENT_W, 22.5, 2, 2, "S");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(14);
    this.doc.setTextColor(...RGB_INK);
    this.doc.text(sanitizePdfText(title), MARGIN + 4, this.y + 10);

    // Subtle right authenticity badge
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(7.2);
    this.doc.setTextColor(...RGB_SAGE);
    this.doc.text("LOCAL COPY | 0 SPAM", MARGIN + CONTENT_W - 4, this.y + 9.5, { align: "right" });

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8.3);
    this.doc.setTextColor(...RGB_MUTED);
    this.doc.text(sanitizePdfText(subtitle), MARGIN + 4, this.y + 16);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8.2);
    this.doc.setTextColor(...RGB_SAGE);
    this.doc.text(sanitizePdfText(badge), MARGIN + 4, this.y + 21.5);

    this.y += 29.5;
  }

  addSectionHeading(heading: string): void {
    this.ensureSpace(14);
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(10.8);
    this.doc.setTextColor(...RGB_SAGE);
    this.doc.text(sanitizePdfText(heading), MARGIN, this.y);
    this.doc.setDrawColor(...RGB_LINE);
    this.doc.setLineWidth(0.3);
    this.doc.line(MARGIN, this.y + 2, MARGIN + CONTENT_W, this.y + 2);
    this.y += 6.8;
  }

  addSubHeading(heading: string): void {
    this.ensureSpace(9);
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9.2);
    this.doc.setTextColor(...RGB_INK);
    this.doc.text(sanitizePdfText(heading), MARGIN, this.y);
    this.y += 4.8;
  }

  addKeyValueGrid(pairs: Array<{ label: string; value: string }>): void {
    const colW = (CONTENT_W - 4) / 2;
    for (let i = 0; i < pairs.length; i += 2) {
      const left = pairs[i];
      const right = pairs[i + 1];
      const leftW = right ? colW : CONTENT_W;

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(9);
      const leftValLines = this.doc.splitTextToSize(sanitizePdfText(left.value), leftW - 5);
      const rightValLines = right
        ? this.doc.splitTextToSize(sanitizePdfText(right.value), colW - 5)
        : [];
      const maxLines = Math.max(leftValLines.length, rightValLines.length, 1);
      const rowH = 5 + maxLines * 4.2 + 2.4;

      this.ensureSpace(rowH + 1.5);

      // Left (or full-width if odd final row) cell
      this.doc.setDrawColor(...RGB_LINE);
      this.doc.setLineWidth(0.2);
      this.doc.roundedRect(MARGIN, this.y, leftW, rowH, 1.5, 1.5, "S");
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(7.2);
      this.doc.setTextColor(...RGB_SUBTLE);
      this.doc.text(sanitizePdfText(left.label).toUpperCase(), MARGIN + 2.5, this.y + 4);
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(9);
      this.doc.setTextColor(...RGB_INK);
      this.doc.text(leftValLines, MARGIN + 2.5, this.y + 8.5);

      // Right cell (if present)
      if (right) {
        const rx = MARGIN + colW + 4;
        this.doc.setDrawColor(...RGB_LINE);
        this.doc.roundedRect(rx, this.y, colW, rowH, 1.5, 1.5, "S");
        this.doc.setFont("helvetica", "bold");
        this.doc.setFontSize(7.2);
        this.doc.setTextColor(...RGB_SUBTLE);
        this.doc.text(sanitizePdfText(right.label).toUpperCase(), rx + 2.5, this.y + 4);
        this.doc.setFont("helvetica", "bold");
        this.doc.setFontSize(9);
        this.doc.setTextColor(...RGB_INK);
        this.doc.text(rightValLines, rx + 2.5, this.y + 8.5);
      }

      this.y += rowH + 2.4;
    }
    this.y += 1.4;
  }

  addCalloutBox(title: string, lines: string[], footnote?: string): void {
    const wrappedBlocks: string[][] = [];
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8.7);
    let innerH = 6; // title row

    for (const raw of lines) {
      const w = this.doc.splitTextToSize(`- ${sanitizePdfText(raw)}`, CONTENT_W - 10);
      wrappedBlocks.push(w);
      innerH += w.length * 4.1 + 1.2;
    }
    let footLines: string[] = [];
    if (footnote) {
      this.doc.setFontSize(7.6);
      footLines = this.doc.splitTextToSize(sanitizePdfText(footnote), CONTENT_W - 10);
      innerH += footLines.length * 3.6 + 2;
    }
    innerH += 2.5;

    this.ensureSpace(innerH + 2);

    // Subtle bordered box with crisp sage left bar (transparent interior keeps watermark legible)
    this.doc.setDrawColor(...RGB_LINE);
    this.doc.setLineWidth(0.25);
    this.doc.roundedRect(MARGIN, this.y, CONTENT_W, innerH, 1.8, 1.8, "S");
    this.doc.setFillColor(...RGB_SAGE);
    this.doc.rect(MARGIN, this.y, 1.6, innerH, "F");

    let cy = this.y + 5;
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(8.8);
    this.doc.setTextColor(...RGB_SAGE);
    this.doc.text(sanitizePdfText(title), MARGIN + 4.5, cy);
    cy += 4.6;

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8.7);
    this.doc.setTextColor(...RGB_INK);
    for (const block of wrappedBlocks) {
      this.doc.text(block, MARGIN + 4.5, cy);
      cy += block.length * 4.1 + 1.2;
    }

    if (footLines.length > 0) {
      this.doc.setFont("helvetica", "italic");
      this.doc.setFontSize(7.6);
      this.doc.setTextColor(...RGB_MUTED);
      this.doc.text(footLines, MARGIN + 4.5, cy + 0.8);
    }

    this.y += innerH + 5.5;
  }

  addMetricTiles(tiles: Array<{ label: string; value: string; hint?: string }>): void {
    const cols = 3;
    const gap = 3;
    const tileW = (CONTENT_W - gap * (cols - 1)) / cols;
    const tileH = 15.5;

    for (let rowStart = 0; rowStart < tiles.length; rowStart += cols) {
      this.ensureSpace(tileH + 3);
      for (let c = 0; c < cols; c++) {
        const tile = tiles[rowStart + c];
        if (!tile) continue;
        const x = MARGIN + c * (tileW + gap);
        this.doc.setDrawColor(...RGB_LINE);
        this.doc.setLineWidth(0.25);
        this.doc.roundedRect(x, this.y, tileW, tileH, 1.6, 1.6, "S");

        this.doc.setFont("helvetica", "bold");
        this.doc.setFontSize(7);
        this.doc.setTextColor(...RGB_SUBTLE);
        this.doc.text(sanitizePdfText(tile.label).toUpperCase(), x + 2.8, this.y + 4.4);

        this.doc.setFont("helvetica", "bold");
        this.doc.setFontSize(11.2);
        this.doc.setTextColor(...RGB_INK);
        this.doc.text(sanitizePdfText(tile.value), x + 2.8, this.y + 10.2);

        if (tile.hint) {
          this.doc.setFont("helvetica", "normal");
          this.doc.setFontSize(6.8);
          this.doc.setTextColor(...RGB_MUTED);
          this.doc.text(sanitizePdfText(tile.hint), x + 2.8, this.y + 13.8);
        }
      }
      this.y += tileH + 2.8;
    }
    this.y += 1.2;
  }

  addBullets(
    items: string[],
    options?: {
      marker?: string;
      markerColor?: [number, number, number];
      emptyFallback?: string;
    }
  ): void {
    const marker = options?.marker ?? "-";
    const markerColor = options?.markerColor ?? RGB_SAGE;
    const list = items.length > 0 ? items : [options?.emptyFallback || "None recorded."];

    for (const raw of list) {
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(9);
      const wrapped = this.doc.splitTextToSize(sanitizePdfText(raw), CONTENT_W - 8);
      this.ensureSpace(wrapped.length * 4.3 + 1.6);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(9);
      this.doc.setTextColor(...markerColor);
      this.doc.text(marker, MARGIN + 1.2, this.y);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(9);
      this.doc.setTextColor(...RGB_INK);
      this.doc.text(wrapped, MARGIN + 6.5, this.y);
      this.y += wrapped.length * 4.3 + 1.5;
    }
    this.y += 1.5;
  }

  addNumberedSteps(items: string[]): void {
    items.forEach((raw, idx) => {
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(9);
      const wrapped = this.doc.splitTextToSize(sanitizePdfText(raw), CONTENT_W - 9);
      this.ensureSpace(wrapped.length * 4.3 + 1.8);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(9);
      this.doc.setTextColor(...RGB_SAGE);
      this.doc.text(`${idx + 1}.`, MARGIN + 1.2, this.y);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(9);
      this.doc.setTextColor(...RGB_INK);
      this.doc.text(wrapped, MARGIN + 7.5, this.y);
      this.y += wrapped.length * 4.3 + 1.6;
    });
    this.y += 1.5;
  }

  addClickableLinkBox(label: string, url: string, note: string): void {
    const cleanUrl = sanitizePdfText(url);
    this.ensureSpace(17);

    this.doc.setDrawColor(...RGB_SAGE);
    this.doc.setLineWidth(0.35);
    this.doc.roundedRect(MARGIN, this.y, CONTENT_W, 14.5, 1.8, 1.8, "S");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(7.4);
    this.doc.setTextColor(...RGB_SUBTLE);
    this.doc.text(sanitizePdfText(label).toUpperCase(), MARGIN + 3.5, this.y + 4.5);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...RGB_SAGE);
    if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
      this.doc.textWithLink(cleanUrl, MARGIN + 3.5, this.y + 9.4, { url: cleanUrl });
      const textW = this.doc.getTextWidth(cleanUrl);
      this.doc.setDrawColor(...RGB_SAGE);
      this.doc.setLineWidth(0.2);
      this.doc.line(MARGIN + 3.5, this.y + 10.1, MARGIN + 3.5 + textW, this.y + 10.1);
    } else {
      this.doc.text(cleanUrl || "Verify on official IRDAI insurer website", MARGIN + 3.5, this.y + 9.4);
    }

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(7.5);
    this.doc.setTextColor(...RGB_MUTED);
    this.doc.text(sanitizePdfText(note), MARGIN + 3.5, this.y + 13.2);

    this.y += 19.5;
  }

  addComparisonRows(
    rows: Array<{
      planName: string;
      insurerName: string;
      uin: string;
      amountPaid: string;
      complaints: string;
    }>
  ): void {
    if (rows.length === 0) return;

    // Compact table header
    this.ensureSpace(14);
    const col1W = 86;
    const col2W = 42;
    const col3W = 26;
    const col4W = CONTENT_W - col1W - col2W - col3W;

    this.doc.setDrawColor(...RGB_LINE);
    this.doc.setLineWidth(0.25);
    this.doc.line(MARGIN, this.y + 3.2, MARGIN + CONTENT_W, this.y + 3.2);

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(7.4);
    this.doc.setTextColor(...RGB_SUBTLE);
    this.doc.text("PLAN & INSURER", MARGIN + 1, this.y + 1.5);
    this.doc.text("UIN", MARGIN + col1W + 1, this.y + 1.5);
    this.doc.text("AMOUNT PAID", MARGIN + col1W + col2W + 1, this.y + 1.5);
    this.doc.text("COMPLAINTS/10K", MARGIN + col1W + col2W + col3W + 1, this.y + 1.5);
    this.y += 5.8;

    for (const r of rows) {
      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(8.7);
      const planLines = this.doc.splitTextToSize(sanitizePdfText(r.planName), col1W - 3);
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(7.8);
      const insLines = this.doc.splitTextToSize(sanitizePdfText(r.insurerName), col1W - 3);
      const uinLines = this.doc.splitTextToSize(sanitizePdfText(r.uin), col2W - 2);

      const blockH = Math.max(planLines.length * 4 + insLines.length * 3.6 + 2, uinLines.length * 3.8 + 4, 9.5);
      this.ensureSpace(blockH + 2);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(8.7);
      this.doc.setTextColor(...RGB_INK);
      this.doc.text(planLines, MARGIN + 1, this.y);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(7.8);
      this.doc.setTextColor(...RGB_MUTED);
      this.doc.text(insLines, MARGIN + 1, this.y + planLines.length * 4);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(7.6);
      this.doc.setTextColor(...RGB_MUTED);
      this.doc.text(uinLines, MARGIN + col1W + 1, this.y);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(8.6);
      this.doc.setTextColor(...RGB_SAGE);
      this.doc.text(sanitizePdfText(r.amountPaid), MARGIN + col1W + col2W + 1, this.y);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(8.6);
      this.doc.setTextColor(...RGB_INK);
      this.doc.text(
        sanitizePdfText(r.complaints),
        MARGIN + col1W + col2W + col3W + Math.min(col4W - 2, 1),
        this.y
      );

      this.doc.setDrawColor(232, 235, 232);
      this.doc.setLineWidth(0.18);
      this.doc.line(MARGIN, this.y + blockH - 1.8, MARGIN + CONTENT_W, this.y + blockH - 1.8);
      this.y += blockH + 1;
    }
    this.y += 1.5;
  }

  addRulingsList(rulings: Array<{ case_name: string; year?: string | number; court?: string; holding_plain_english: string }>): void {
    for (const r of rulings) {
      const cleanName = sanitizePdfText(r.case_name);
      const yearStr = r.year ? String(r.year) : "";
      const title =
        yearStr && !cleanName.includes(yearStr) ? `${cleanName} (${yearStr})` : cleanName;
      const courtTag = r.court ? ` - ${sanitizePdfText(r.court)}` : "";
      const body = sanitizePdfText(r.holding_plain_english);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(8.8);
      const titleLines = this.doc.splitTextToSize(`${title}${courtTag}`, CONTENT_W - 4);
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(8.5);
      const bodyLines = this.doc.splitTextToSize(body, CONTENT_W - 6);

      const needed = titleLines.length * 4.1 + bodyLines.length * 4.0 + 3.5;
      this.ensureSpace(needed);

      this.doc.setFont("helvetica", "bold");
      this.doc.setFontSize(8.8);
      this.doc.setTextColor(...RGB_INK);
      this.doc.text(titleLines, MARGIN + 1.5, this.y);
      this.y += titleLines.length * 4.1 + 0.6;

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...RGB_MUTED);
      this.doc.text(bodyLines, MARGIN + 3.5, this.y);
      this.y += bodyLines.length * 4.0 + 2.8;
    }
  }

  addFooter(disclaimer: string): void {
    const pageCount = this.doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      this.doc.setPage(i);
      this.doc.setDrawColor(...RGB_LINE);
      this.doc.setLineWidth(0.25);
      this.doc.line(MARGIN, PAGE_H - 13, MARGIN + CONTENT_W, PAGE_H - 13);
      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(7.2);
      this.doc.setTextColor(...RGB_SUBTLE);
      this.doc.text(sanitizePdfText(disclaimer), MARGIN, PAGE_H - 8.5);
      this.doc.setFont("helvetica", "bold");
      this.doc.text(`Page ${i} of ${pageCount}`, MARGIN + CONTENT_W, PAGE_H - 8.5, {
        align: "right",
      });
    }
  }

  save(filename: string): void {
    const safeName = filename.replace(/[^a-zA-Z0-9_-]+/g, "_") + ".pdf";
    this.doc.save(safeName);
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function buildDecisionDossierPdfDocument(dossier: any): EditorialPdfBuilder {
  const sheet = dossier?.decision_sheet_pdf_3page || {};
  const p1 = sheet.page_1_confirmed_choice_and_alternatives || {};
  const p2 = sheet.page_2_insurer_analytics_and_legal_brief || {};
  const p3 = sheet.page_3_safe_execution_checklist || {};
  const ins = p2.insurer_analytics || {};
  const m = ins.current_metrics_fy24_25 || {};
  const category = String(p1.category || "health").toLowerCase();
  const assetSubtype = p1.asset_subtype ? String(p1.asset_subtype) : null;

  const pdf = new EditorialPdfBuilder();

  pdf.addHeader(
    "WhatsInPolicy - Policy Decision Guide",
    "Generated 100% locally in your browser | No Login | Zero Commission | 0 Spam Calls",
    `UIN: ${p1.uin || "Public CIS"} | CIS Verified: ${p1.cis_verified_date || "Latest Public Filing"}`
  );

  // =========================================================================
  // 1. Confirmed Plan Selection
  // =========================================================================
  pdf.addSectionHeading("1. Confirmed Plan Selection");
  const preparedName = cleanPreparedFor(p1.local_prepared_for || p1.anonymous_goal_summary);
  const premRange = p1.indicative_annual_premium_inr;
  const taxTag =
    premRange?.tax_status_label
      ? ` (${premRange.tax_status_label})`
      : premRange?.gst_rate_pct === 0
      ? " (0% GST Exempt)"
      : premRange?.gst_rate_pct
      ? ` (Incl. ${premRange.gst_rate_pct}% GST)`
      : "";
  const premiumDisplay =
    premRange?.low && premRange?.high
      ? `${formatPdfINR(premRange.low)} - ${formatPdfINR(premRange.high)} / yr${taxTag}`
      : formatPdfINR(p1.target_budget_inr);

  const summaryGrid: Array<{ label: string; value: string }> = [
    { label: "Selected Plan", value: p1.confirmed_plan_name || "Selected Insurance Plan" },
    { label: "Insurer", value: ins.display_name || p1.insurer_name || "IRDAI-Licensed Insurer" },
    { label: "Category", value: formatCategoryLabel(category, assetSubtype) },
    {
      label: premRange?.low ? "Indicative Premium Range" : "Target Annual Budget",
      value: premiumDisplay,
    },
  ];
  if (premRange?.subtotal_before_gst_inr && premRange?.total_payable_mid_inr) {
    const gstText =
      premRange.gst_rate_pct === 0
        ? "0% GST (Rs. 0 Exempt)"
        : `${premRange.gst_rate_pct ?? 18}% GST ${formatPdfINR(premRange.gst_amount_inr)}`;
    summaryGrid.push({
      label: "Est. Tax & Price Breakdown (Mid)",
      value: `Subtotal ${formatPdfINR(premRange.subtotal_before_gst_inr)} + ${gstText} = ${formatPdfINR(
        premRange.total_payable_mid_inr
      )}/yr`,
    });
  }
  if (p1.target_budget_inr && premRange?.low) {
    summaryGrid.push({
      label: "Your Target Budget",
      value: formatPdfINR(p1.target_budget_inr),
    });
  }
  if (preparedName) {
    summaryGrid.push({
      label: "Prepared For",
      value: `${preparedName} (Local Browser Only)`,
    });
  }
  if (p1.cis_clause_ref) {
    summaryGrid.push({
      label: "CIS Reference",
      value: p1.cis_clause_ref,
    });
  }
  pdf.addKeyValueGrid(summaryGrid);

  // Concise engine reasoning callout so the buyer feels clear & confident
  const fitReasons: string[] = [];
  if (p1.overall_match_score) {
    fitReasons.push(
      `WhatsInPolicy Fit Score: ${p1.overall_match_score}/100 (weighted across CIS clauses, IRDAI Amount Paid CSR, and your budget).`
    );
  }
  if (p1.user_profile_summary) {
    fitReasons.push(`Matched for your inputs: ${p1.user_profile_summary}`);
  }
  const highlights: string[] = Array.isArray(p1.match_highlights) ? p1.match_highlights : [];
  for (const h of highlights.slice(0, 2)) {
    fitReasons.push(h);
  }
  if (fitReasons.length === 0) {
    fitReasons.push(
      `Shortlisted against IRDAI public disclosures (${m.amount_settlement_ratio_pct ?? "-"}% Amount Paid CSR) and verified CIS clause checks.`
    );
  }
  pdf.addCalloutBox(
    "Why This Plan Fits Your Profile",
    fitReasons,
    "Note: Quotes & clauses reflect verified public CIS and IRDAI filings. Always confirm exact live premium, riders, and recent insurer updates on the official website before paying."
  );

  // =========================================================================
  // 2. Verified Clause Pros
  // =========================================================================
  pdf.addSectionHeading("2. Verified Clause Pros");
  pdf.addBullets(p1.key_pros || [], { marker: "+", markerColor: RGB_SAGE });

  // =========================================================================
  // 3. Fine-Print Watchouts
  // =========================================================================
  pdf.addSectionHeading("3. Fine-Print Watchouts");
  pdf.addBullets(p1.key_watchouts || [], { marker: "!", markerColor: RGB_AMBER });

  // =========================================================================
  // 4. Alternative Plans Compared
  // =========================================================================
  const alts: any[] = p1.compared_alternatives || [];
  if (alts.length > 0) {
    pdf.addSectionHeading("4. Alternative Plans Compared");
    pdf.addComparisonRows(
      alts.map((a) => ({
        planName: a.plan_name || "Alternative Plan",
        insurerName: a.insurer_name || "",
        uin: a.uin || "-",
        amountPaid: a.amount_settlement_ratio_pct != null ? `${a.amount_settlement_ratio_pct}%` : "-",
        complaints: a.complaints_per_10k_claims != null ? String(a.complaints_per_10k_claims) : "-",
      }))
    );
  }

  // =========================================================================
  // 5. Insurer IRDAI Track Record (NL-37 & L-39)
  // =========================================================================
  pdf.addSectionHeading("5. Insurer IRDAI Track Record (Public Disclosures NL-37 & L-39)");
  pdf.addMetricTiles([
    {
      label: "Claims Settled (Count)",
      value: `${m.claim_settlement_ratio_count_pct ?? "-"}%`,
      hint: "Share of claims approved",
    },
    {
      label: "Amount Paid Ratio",
      value: `${m.amount_settlement_ratio_pct ?? "-"}%`,
      hint: "Share of claimed Rs. paid",
    },
    {
      label: "Denial Rate",
      value: `${m.repudiation_denial_rate_pct ?? "-"}%`,
      hint: "Lower is better",
    },
    {
      label: "Complaints / 10k Claims",
      value: `${m.complaints_per_10k_claims ?? "-"}`,
      hint: "IRDAI grievance density",
    },
    {
      label: "Solvency Ratio",
      value: `${m.solvency_ratio ?? "-"}x`,
      hint: "IRDAI statutory min: 1.50x",
    },
    {
      label: "30-Day Settlement Speed",
      value: `${m.settlement_within_30d_pct ?? "-"}%`,
      hint: "Settled within 30 days",
    },
  ]);

  // =========================================================================
  // 6. Common Denial Triggers to Watch (Strictly Category-Relevant!)
  // =========================================================================
  const categoryTriggers: string[] =
    Array.isArray(p2.category_denial_triggers) && p2.category_denial_triggers.length > 0
      ? p2.category_denial_triggers
      : assetSubtype && SUBASSET_DENIAL_TRIGGERS[assetSubtype]
      ? SUBASSET_DENIAL_TRIGGERS[assetSubtype]
      : filterCategoryDenialTriggers(category, ins.top_denial_reasons);
  pdf.addSectionHeading("6. Common Denial Triggers to Watch");
  pdf.addBullets(categoryTriggers, { marker: "!", markerColor: RGB_AMBER });

  // =========================================================================
  // 7. Documents Needed & Direct Official Purchase Steps
  // =========================================================================
  pdf.addSectionHeading("7. Documents Needed & Direct Official Purchase Steps");
  const officialUrl =
    p3.verified_official_url || dossier?.safe_official_redirect?.official_url || "";
  pdf.addClickableLinkBox(
    "Verified Official Insurer Website (Click to Open Directly - 0 Bytes Sent)",
    officialUrl,
    "Opens bare official insurer domain directly. WhatsInPolicy sends 0 personal details and takes Rs. 0 commission."
  );

  const docsReady: string[] =
    Array.isArray(p3.documents_to_keep_ready) && p3.documents_to_keep_ready.length > 0
      ? p3.documents_to_keep_ready
      : (assetSubtype && SUBASSET_DOCUMENTS_READY[assetSubtype]) ||
        CATEGORY_DOCUMENTS_READY[category] ||
        CATEGORY_DOCUMENTS_READY.health;
  pdf.addSubHeading("Documents to Keep Ready Before Applying");
  pdf.addBullets(docsReady, { marker: "[ ]", markerColor: RGB_SAGE });

  const purchaseSteps: string[] =
    Array.isArray(p3.direct_purchase_steps) && p3.direct_purchase_steps.length > 0
      ? p3.direct_purchase_steps
      : (assetSubtype && SUBASSET_PURCHASE_STEPS[assetSubtype]) ||
        CATEGORY_PURCHASE_STEPS[category] ||
        CATEGORY_PURCHASE_STEPS.health;
  pdf.addSubHeading("Step-by-Step Direct Purchase Guide (No Telemarketing / Broker Traps)");
  pdf.addNumberedSteps(purchaseSteps);

  const riders: string[] = p3.riders_to_verify_at_checkout || [];
  if (riders.length > 0) {
    pdf.addSubHeading("Riders & Plan Terms to Confirm at Checkout");
    pdf.addBullets(riders, { marker: "+", markerColor: RGB_SAGE });
  }

  const guardrails: string[] =
    Array.isArray(p3.proposal_disclosure_guardrails) &&
    p3.proposal_disclosure_guardrails.length > 0 &&
    !p3.proposal_disclosure_guardrails.some(
      (g: string) =>
        (category !== "motor" && /GR-27\s+NCB/i.test(g)) ||
        (category !== "health" && /IRDAI Portability/i.test(g))
    )
      ? p3.proposal_disclosure_guardrails
      : (assetSubtype && SUBASSET_GUARDRAILS[assetSubtype]) ||
        CATEGORY_GUARDRAILS[category] ||
        CATEGORY_GUARDRAILS.health;
  pdf.addSubHeading("Key Proposal & Disclosure Rules");
  pdf.addBullets(guardrails, { marker: "-", markerColor: RGB_MUTED });

  // =========================================================================
  // 8. Applicable Court Rulings & Precedents (LAST Section, Strictly 2-3 Category-Matched!)
  // =========================================================================
  const rawRulings: any[] = p2.relevant_supreme_court_rulings || [];
  const rulings = selectCategoryRulings(category, rawRulings);
  if (rulings.length > 0) {
    pdf.addSectionHeading("8. Applicable Court Rulings & Precedents");
    pdf.addRulingsList(rulings);
  }

  pdf.addFooter(
    "WhatsInPolicy | Independent consumer guide from public CIS & IRDAI filings. Verify final policy wording on the insurer site."
  );

  return pdf;
}

export function exportDecisionDossierPDF(dossier: any): void {
  const p1 = dossier?.decision_sheet_pdf_3page?.page_1_confirmed_choice_and_alternatives || {};
  const pdf = buildDecisionDossierPdfDocument(dossier);
  pdf.save(`WhatsInPolicy_Decision_${p1.confirmed_plan_id || "Report"}`);
}

export function exportAuditTruthSheetPDF(audit: any): void {
  const spec = audit?.policy_spec || {};
  const verdict = audit?.hold_or_exit || {};
  const peer = audit?.peer_comparison || {};
  const timeline = audit?.buy_verdict_timeline || {};
  const crisis = audit?.crisis_walkthrough || {};
  const features: any[] = audit?.complete_feature_matrix || [];
  const glossary: any[] = audit?.financial_terms_glossary || [];
  const cites: any[] =
    audit?.truth_sheet_pdf_payload?.page_2_evidence_and_actions?.verbatim_citations || [];

  const pdf = new EditorialPdfBuilder();

  const gradeBadge = peer.policy_grade
    ? ` | Grade: ${peer.policy_grade} (${peer.rating_out_of_5}/5, #${peer.estimated_rank}/${peer.total_peers_compared})`
    : "";

  pdf.addHeader(
    "WhatsInPolicy - Complete A-to-Z Policy X-Ray Report",
    `Personal Details Masked Locally (${audit?.redaction_summary?.total_redactions ?? 0} items stripped) | Zero Server Storage`,
    `Score: ${audit?.transparency_score ?? "-"}/100 (${String(
      audit?.overall_traffic_light || "amber"
    ).toUpperCase()})${gradeBadge}`
  );

  // 1. Policy Summary, Rating & Action Verdict
  pdf.addSectionHeading("1. Policy Summary, Rating & Verdict");
  const summaryRows: Array<{ label: string; value: string }> = [
    { label: "Policy / Plan", value: spec.plan_name || "Scanned Policy Document" },
    { label: "Insurer", value: spec.insurer_name || "Identified from Document" },
    { label: "Category", value: formatCategoryLabel(spec.category) },
    {
      label: "Peer Ranking",
      value: peer.percentile_label
        ? `Grade ${peer.policy_grade} (${peer.rating_out_of_5}/5) - ${peer.percentile_label}`
        : `${audit?.transparency_score ?? "-"}/100`,
    },
    { label: "Recommended Action", value: verdict.headline || verdict.action || "Review Clauses" },
  ];
  if (audit?.price_benchmark?.summary) {
    summaryRows.push({
      label: "Premium Fairness Check",
      value: audit.price_benchmark.summary,
    });
  }
  pdf.addKeyValueGrid(summaryRows);

  // 2. Then vs. Now Verdict (Was It a Good Buy Then? Is It a Best Buy Today?)
  if (timeline.at_purchase || timeline.today) {
    pdf.addSectionHeading("2. Was It a Good Buy Then vs. Today?");
    const tvnRows: Array<{ label: string; value: string }> = [];
    if (timeline.at_purchase) {
      tvnRows.push({
        label: `Then (${timeline.at_purchase.badge || "At Purchase"})`,
        value: `${timeline.at_purchase.verdict} - ${timeline.at_purchase.summary}`,
      });
    }
    if (timeline.today) {
      tvnRows.push({
        label: `Today (${timeline.today.badge || "Current Market"})`,
        value: `${timeline.today.verdict} - ${timeline.today.summary}`,
      });
    }
    pdf.addKeyValueGrid(tvnRows);
  }

  // 3. How This Policy Helps You in a Difficult Time
  if (crisis.scenario_title) {
    pdf.addSectionHeading("3. How This Policy Helps You in a Difficult Time");
    pdf.addSubHeading(crisis.scenario_title);
    if (crisis.estimated_claim_split) {
      const sp = crisis.estimated_claim_split;
      pdf.addKeyValueGrid([
        { label: "Sample Emergency Bill", value: formatPdfINR(sp.sample_bill_inr) },
        { label: "Estimated Policy Pays", value: formatPdfINR(sp.policy_pays_inr) },
        { label: "Estimated You Pay Out-of-Pocket", value: formatPdfINR(sp.you_pay_inr) },
        { label: "Why", value: sp.why_shortfall || "Standard policy terms apply" },
      ]);
    }
    if (Array.isArray(crisis.what_policy_covers) && crisis.what_policy_covers.length > 0) {
      pdf.addSubHeading("What This Policy Covers");
      pdf.addBullets(crisis.what_policy_covers, { marker: "+", markerColor: RGB_SAGE });
    }
    if (Array.isArray(crisis.claim_day_steps) && crisis.claim_day_steps.length > 0) {
      pdf.addSubHeading("What To Do on Claim Day");
      pdf.addNumberedSteps(crisis.claim_day_steps);
    }
  }

  // 4. Complete A-to-Z Policy Features & Coverage
  if (features.length > 0) {
    pdf.addSectionHeading("4. Complete A-to-Z Policy Features (From Uploaded Pages)");
    pdf.addBullets(
      features.map((row) => {
        const tag = String(row.status || "not_stated").toUpperCase().replace("_", " ");
        const pg = row.page_ref ? ` [Pg ${row.page_ref}]` : "";
        return `[${tag}] ${row.feature}: ${row.value}${pg} - ${row.plain_meaning}`;
      }),
      { marker: "-", markerColor: RGB_SAGE }
    );
  }

  // 5. Peer Comparison
  if (peer.insurer_vs_peer_avg?.verdict_line || (peer.top_peer_alternatives || []).length > 0) {
    pdf.addSectionHeading("5. Peer Ranking & Top Alternatives Compared");
    if (peer.insurer_vs_peer_avg?.verdict_line) {
      pdf.addBullets(
        [`Insurer vs. Category Average: ${peer.insurer_vs_peer_avg.verdict_line}`],
        { marker: ">", markerColor: RGB_SAGE }
      );
    }
    if ((peer.top_peer_alternatives || []).length > 0) {
      pdf.addComparisonRows(
        peer.top_peer_alternatives.map((p: any) => ({
          planName: p.plan_name,
          insurerName: p.insurer_name,
          uin: p.uin || "-",
          amountPaid: p.amount_paid_pct != null ? `${p.amount_paid_pct}%` : "-",
          complaints: p.complaints_per_10k != null ? String(p.complaints_per_10k) : "-",
        }))
      );
    }
  }

  // 6. Red Traps, Watchouts & Strengths
  pdf.addSectionHeading(`6. Clause Risk Findings (Traps: ${(audit?.red_traps || []).length} | Watchouts: ${(audit?.watchouts || []).length} | Strengths: ${(audit?.pros || []).length})`);
  if ((audit?.red_traps || []).length > 0) {
    pdf.addSubHeading("Major Traps Found");
    pdf.addBullets(
      audit.red_traps.map(
        (f: any) =>
          `${f.title}: ${f.plain_english_explanation}${
            f.financial_impact_hint ? ` (${f.financial_impact_hint})` : ""
          }`
      ),
      { marker: "!", markerColor: RGB_AMBER }
    );
  }
  if ((audit?.watchouts || []).length > 0) {
    pdf.addSubHeading("Watchouts");
    pdf.addBullets(
      audit.watchouts.map((f: any) => `${f.title}: ${f.plain_english_explanation}`),
      { marker: "-", markerColor: RGB_AMBER }
    );
  }
  if ((audit?.pros || []).length > 0) {
    pdf.addSubHeading("Strengths Confirmed");
    pdf.addBullets(
      audit.pros.map((f: any) => `${f.title}: ${f.plain_english_explanation}`),
      { marker: "+", markerColor: RGB_SAGE }
    );
  }

  // 7. Plain-English Financial Terms & Next Steps
  if (glossary.length > 0) {
    pdf.addSectionHeading("7. Key Financial Terms Explained");
    pdf.addBullets(
      glossary.map((g) => `${g.term}: ${g.meaning}`),
      { marker: "-", markerColor: RGB_MUTED }
    );
  }

  pdf.addSectionHeading("8. Next Steps & Highlighted Policy Quotes");
  if ((verdict.next_steps || []).length > 0) {
    pdf.addNumberedSteps(verdict.next_steps);
  }
  if (cites.length > 0) {
    pdf.addSubHeading("Verified Excerpts from Your Document");
    pdf.addBullets(
      cites.slice(0, 6).map(
        (c) => `Page ${c.page} (${c.section}): "${c.quote}" [${c.verified ? "Verified" : "Check CIS"}]`
      ),
      { marker: ">", markerColor: RGB_MUTED }
    );
  }

  pdf.addFooter(
    "WhatsInPolicy | Generated 100% locally in your browser. Independent educational policy review only."
  );

  const safeSlug = String(spec.plan_name || "Policy_Report").slice(0, 32);
  pdf.save(`WhatsInPolicy_XRay_${safeSlug}`);
}
