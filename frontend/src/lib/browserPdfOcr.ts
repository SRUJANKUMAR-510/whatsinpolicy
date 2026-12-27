"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Resilient Client-Side PDF Text + Bilingual 2-Column Scanned-Page OCR Extractor.
 *
 * Uses battle-tested `pdfjs-dist@4.10.38/legacy/build/pdf.mjs` paired with our
 * self-hosted `/pdf.worker.min.mjs` worker (zero Next.js webpack incompatibilities).
 *
 * Key Indian Policy Bond Optimization:
 *  - Official Indian LIC / PSU / Govt policies are often printed in two columns:
 *    Hindi (Devanagari) on the left half and English on the right half.
 *  - Running English OCR across the full width forces Hindi glyphs into gibberish
 *    and breaks English sentences in half.
 *  - For scanned pages (Page 2+), we detect 2-column bilingual layouts by cropping
 *    the right half & left half cleanly, scoring each half for real English text,
 *    and automatically dropping Hindi-as-Latin gibberish so only crisp, unbroken
 *    English clauses remain.
 */

export interface BrowserPdfExtractResult {
  text: string;
  pageCount: number;
  ocrUsed: boolean;
  ocrPagesRead: number;
}

export class BrowserPdfPasswordError extends Error {
  constructor(message = "This PDF is password-protected.") {
    super(message);
    this.name = "BrowserPdfPasswordError";
  }
}

const COMMON_ENGLISH_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "policy", "sum", "assured",
  "insured", "premium", "premiums", "shall", "will", "not", "any", "date", "under",
  "benefit", "benefits", "claim", "claims", "death", "life", "plan", "year", "years",
  "paid", "payable", "months", "days", "period", "schedule", "section", "insurance",
  "corporation", "india", "surrender", "value", "bonus", "bonuses", "maturity", "rider",
  "accident", "accidental", "disability", "room", "rent", "hospital", "medical", "cover",
  "covered", "excluded", "waiting", "nominee", "proposer", "age", "term", "loan", "free",
  "look", "cooling", "off", "grace", "revival", "act", "conditions", "privileges",
  "commencement", "basic", "installment", "total", "annual", "company", "limited",
  "general", "health", "motor", "vehicle", "fire", "home", "travel", "deductible",
  "copay", "consumables", "restoration", "limit", "clause", "subject", "terms", "have",
  "been", "provided", "where", "which", "such", "event", "amount", "payment", "receipt",
  "proposal", "declaration", "branch", "office", "uin", "endorsement", "forfeiture",
  "suicide", "assignment", "nomination", "proof", "interest", "within", "before", "after",
  "above", "below", "case", "force", "lapsed", "reduced", "part", "full", "only", "may",
]);

function scoreEnglishQuality(text: string): { ratio: number; realWords: number } {
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return { ratio: 0, realWords: 0 };

  let good = 0;
  let realWords = 0;
  for (const raw of tokens) {
    const clean = raw.replace(/[^a-zA-Z0-9/%.-]/g, "");
    if (!clean) continue;
    const low = clean.toLowerCase();
    // Dates, UINs, currency numbers, or common English/policy words count strongly
    if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(clean) || /^[A-Z0-9]{8,16}$/.test(clean)) {
      good += 1;
      realWords += 1;
      continue;
    }
    if (COMMON_ENGLISH_WORDS.has(low)) {
      good += 1.4;
      realWords += 1;
      continue;
    }
    // Natural English word: >=4 alphabetic chars containing a vowel and <=3 consecutive consonants
    if (/^[a-zA-Z]{4,}$/.test(clean) && /[aeiouy]/i.test(clean) && !/[bcdfghjklmnpqrstvwxz]{5}/i.test(clean)) {
      good += 0.85;
      realWords += 1;
    }
  }
  return { ratio: good / tokens.length, realWords };
}

/**
 * Remove Hindi-scanned-as-Latin gibberish lines while preserving every real English
 * clause, date, rupee number, UIN, and section heading.
 */
export function cleanBilingualOcrText(raw: string): string {
  const lines = raw.split(/\r?\n/);
  const kept: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/[|_~`]+/g, " ").replace(/\s+/g, " ").trim();
    if (line.length < 3) continue;

    // Always preserve lines with dates (e.g., 28/01/2015), UINs, or explicit schedule headers
    const hasDate = /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/.test(line);
    const hasKeyLabel =
      /\b(?:policy|plan|insurer|corporation|sum\s+assured|sum\s+insured|premium|commencement|maturity|nominee|section\s*45|section\s*39|surrender|cooling[\s-]*off|free[\s-]*look|rider|uin|benefit|loan|suicide|grace|revival|room\s*rent|co[\s-]*pay|waiting\s+period|deductible|idv)\b/i.test(
        line
      );

    const tokens = line.split(" ");
    const { ratio, realWords } = scoreEnglishQuality(line);

    // Strip noisy gibberish prefix on mixed bilingual lines (e.g. "af 9 0 2 6 | 8. Surrender Value:")
    if (!hasDate && !hasKeyLabel && (realWords < 2 || ratio < 0.32)) {
      continue;
    }

    // If a line has mixed left-side Hindi gibberish + right-side English, trim gibberish chunks at the start
    let cleanedLine = line;
    if (tokens.length >= 6 && ratio < 0.6) {
      const firstRealIdx = tokens.findIndex((tok, i) => {
        const c = tok.replace(/[^a-zA-Z0-9/-]/g, "").toLowerCase();
        if (COMMON_ENGLISH_WORDS.has(c) || /^\d{1,2}\.$/.test(tok)) {
          // Ensure at least one more real word follows nearby
          const nextWindow = tokens.slice(i, i + 5).join(" ");
          return scoreEnglishQuality(nextWindow).realWords >= 2;
        }
        return false;
      });
      if (firstRealIdx > 2) {
        cleanedLine = tokens.slice(firstRealIdx).join(" ");
      }
    }

    if (cleanedLine.length >= 3) {
      kept.push(cleanedLine);
    }
  }

  return kept.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function enhanceCanvasForOcr(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
  try {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const boosted = Math.max(0, Math.min(255, (lum - 128) * 1.4 + 138));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // Non-fatal
  }
}

function cropCanvasSlice(
  src: HTMLCanvasElement,
  xRatioStart: number,
  xRatioEnd: number
): HTMLCanvasElement {
  const sx = Math.floor(src.width * xRatioStart);
  const sw = Math.max(1, Math.ceil(src.width * (xRatioEnd - xRatioStart)));
  const out = document.createElement("canvas");
  out.width = sw;
  out.height = src.height;
  const ctx = out.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, sx, 0, sw, src.height, 0, 0, sw, src.height);
  }
  return out;
}

async function loadPdfDocument(
  bytes: Uint8Array,
  password?: string
): Promise<{
  pdfDoc: any;
  cleanup: () => Promise<void>;
}> {
  const pdfjs: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const workerUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/pdf.worker.min.mjs`
      : "/pdf.worker.min.mjs";
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const openDoc = async (disableWorker: boolean) => {
    const task = pdfjs.getDocument({
      data: bytes.slice(),
      password: password || undefined,
      useSystemFonts: true,
      isEvalSupported: false,
      disableFontFace: false,
      ...(disableWorker ? { disableWorker: true } : {}),
    });
    const doc = await task.promise;
    return {
      pdfDoc: doc,
      cleanup: async () => {
        try {
          await task.destroy();
        } catch {
          // ignore
        }
      },
    };
  };

  try {
    return await openDoc(false);
  } catch (err: unknown) {
    const e = err as { name?: string; message?: string };
    if (
      e?.name === "PasswordException" ||
      String(e?.message || "").toLowerCase().includes("password")
    ) {
      throw new BrowserPdfPasswordError(
        "This PDF is password-protected (often your Date of Birth like DDMMYYYY or PAN)."
      );
    }
    try {
      return await openDoc(true);
    } catch (retryErr: unknown) {
      const re = retryErr as { name?: string; message?: string };
      if (
        re?.name === "PasswordException" ||
        String(re?.message || "").toLowerCase().includes("password")
      ) {
        throw new BrowserPdfPasswordError(
          "This PDF is password-protected (often your Date of Birth like DDMMYYYY or PAN)."
        );
      }
      throw retryErr;
    }
  }
}

export async function extractTextFromPdfInBrowser(
  file: File,
  options?: {
    password?: string;
    maxOcrPages?: number;
    onProgress?: (statusText: string) => void;
  }
): Promise<BrowserPdfExtractResult> {
  const onProgress = options?.onProgress;
  const maxOcrPages = options?.maxOcrPages ?? 6;

  onProgress?.("Opening PDF privately inside your browser...");
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const { pdfDoc, cleanup } = await loadPdfDocument(bytes, options?.password);

  try {
    const totalPages: number = pdfDoc.numPages || 0;
    const textScanLimit = Math.min(totalPages, 40);
    const pageBlocks: string[] = [];
    let totalChars = 0;

    // Stage 1: Fast PDF.js text layer extraction
    for (let p = 1; p <= textScanLimit; p++) {
      const page = await pdfDoc.getPage(p);
      const content = await page.getTextContent();
      const pageText = (content.items || [])
        .map((item: any) => (typeof item?.str === "string" ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (pageText) {
        totalChars += pageText.length;
        pageBlocks.push(`[PAGE ${p}]\n${pageText}`);
      }
    }

    if (totalChars >= 80) {
      return {
        text: pageBlocks.join("\n\n"),
        pageCount: totalPages,
        ocrUsed: false,
        ocrPagesRead: 0,
      };
    }

    // Stage 2: Scanned/image PDF -> Automatic local browser OCR with 2-column bilingual separation
    const pagesToOcr = Math.min(totalPages, maxOcrPages);
    onProgress?.(
      `Scanned PDF detected (${totalPages} page${totalPages > 1 ? "s" : ""}) — loading local English OCR reader...`
    );

    const { createWorker } = await import("tesseract.js");
    let currentLabel = `page 1 of ${pagesToOcr}`;
    const worker = await createWorker("eng", 1, {
      logger: (m: { status?: string; progress?: number }) => {
        if (m.status === "recognizing text" && typeof m.progress === "number") {
          const pct = Math.round(m.progress * 100);
          onProgress?.(`Reading ${currentLabel} privately in your browser (${pct}%)...`);
        }
      },
    });

    const ocrBlocks: string[] = [];
    let bilingualTwoColDetected = false;

    try {
      for (let p = 1; p <= pagesToOcr; p++) {
        currentLabel = `page ${p} of ${pagesToOcr}`;
        onProgress?.(`Rendering scanned page ${p} of ${pagesToOcr} privately in your browser...`);
        const page = await pdfDoc.getPage(p);
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) continue;

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        enhanceCanvasForOcr(canvas, ctx);

        let pageFinalText = "";

        if (p >= 2) {
          // Indian LIC/PSU policy wording pages (Pages 2+) frequently have Hindi on left 50% & English on right 50%.
          // OCRing the right half cleanly first avoids interleaving Hindi gibberish into English clauses!
          currentLabel = `page ${p} of ${pagesToOcr} (English column)`;
          const rightCanvas = cropCanvasSlice(canvas, 0.46, 1.0);
          const rightRes = await worker.recognize(rightCanvas);
          rightCanvas.width = 0;
          rightCanvas.height = 0;

          const rightRaw = (rightRes.data.text || "").trim();
          const rightQuality = scoreEnglishQuality(rightRaw);

          if (rightQuality.realWords >= 18 && rightQuality.ratio >= 0.42) {
            if (!bilingualTwoColDetected) {
              // Probe left half once on Page 2 to confirm whether left column is Hindi (gibberish in eng) or English
              currentLabel = `page ${p} of ${pagesToOcr} (checking layout)`;
              const leftCanvas = cropCanvasSlice(canvas, 0.0, 0.52);
              const leftRes = await worker.recognize(leftCanvas);
              leftCanvas.width = 0;
              leftCanvas.height = 0;

              const leftRaw = (leftRes.data.text || "").trim();
              const leftQuality = scoreEnglishQuality(leftRaw);

              if (leftQuality.ratio < 0.35 || leftQuality.realWords < 12) {
                // Confirmed: Left half is Hindi/regional script, Right half is pure English!
                bilingualTwoColDetected = true;
                pageFinalText = cleanBilingualOcrText(rightRaw);
              } else {
                // Both columns are English (e.g., 2-column English CIS brochure) -> keep both cleanly in order!
                pageFinalText = `${cleanBilingualOcrText(leftRaw)}\n${cleanBilingualOcrText(rightRaw)}`.trim();
              }
            } else {
              // Already confirmed 2-column Hindi|English bond -> skip left Hindi column (2x faster & crystal clear!)
              pageFinalText = cleanBilingualOcrText(rightRaw);
            }
          } else {
            // Single-column page -> OCR full width and clean noise
            currentLabel = `page ${p} of ${pagesToOcr}`;
            const fullRes = await worker.recognize(canvas);
            pageFinalText = cleanBilingualOcrText(fullRes.data.text || "");
          }
        } else {
          // Page 1 (Policy Schedule): scan full page so we capture Policy No, Dates, Sum Assured & Plan Name, then clean Hindi noise
          const fullRes = await worker.recognize(canvas);
          pageFinalText = cleanBilingualOcrText(fullRes.data.text || "");
        }

        if (pageFinalText.length > 15) {
          ocrBlocks.push(`[PAGE ${p}]\n${pageFinalText}`);
        }
        canvas.width = 0;
        canvas.height = 0;
      }
    } finally {
      await worker.terminate();
    }

    return {
      text: ocrBlocks.join("\n\n"),
      pageCount: totalPages,
      ocrUsed: true,
      ocrPagesRead: pagesToOcr,
    };
  } finally {
    await cleanup();
  }
}

export async function extractTextFromImageInBrowser(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<BrowserPdfExtractResult> {
  onProgress?.("Loading local OCR reader for your policy photo...");
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (m: { status?: string; progress?: number }) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(
          `Reading policy photo privately in your browser (${Math.round(m.progress * 100)}%)...`
        );
      }
    },
  });
  try {
    const {
      data: { text },
    } = await worker.recognize(file);
    const clean = cleanBilingualOcrText(text || "");
    return {
      text: clean ? `[PAGE 1]\n${clean}` : "",
      pageCount: 1,
      ocrUsed: true,
      ocrPagesRead: 1,
    };
  } finally {
    await worker.terminate();
  }
}
