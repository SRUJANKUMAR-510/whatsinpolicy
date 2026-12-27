"use client";

/**
 * 100% Client-Side PDF Text + Scanned-Page OCR Extractor.
 *
 * Runs strictly inside browser RAM (zero images or passwords stored on any server):
 *  1. First attempts fast `pdfjs-dist` text extraction (decodes custom-font Indian PDFs
 *     that server-side pypdf occasionally misses, in < 1 second).
 *  2. If the PDF genuinely contains scanned page images (< 80 text characters total),
 *     automatically renders pages onto an offscreen canvas and runs local `tesseract.js`
 *     OCR with live progress updates.
 *  3. Also supports direct phone photos (JPG/PNG/WebP) of policy schedules or LIC bonds.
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
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    password: options?.password || undefined,
    useSystemFonts: true,
  });

  let pdfDoc: Awaited<typeof loadingTask.promise>;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err: unknown) {
    const e = err as { name?: string; code?: number; message?: string };
    if (
      e?.name === "PasswordException" ||
      String(e?.message || "").toLowerCase().includes("password")
    ) {
      throw new BrowserPdfPasswordError(
        "This PDF is password-protected (often your Date of Birth like DDMMYYYY or PAN)."
      );
    }
    throw err;
  }

  const totalPages = pdfDoc.numPages;
  const textScanLimit = Math.min(totalPages, 40);
  const pageBlocks: string[] = [];
  let totalChars = 0;

  // Stage 1: Fast PDF.js text layer extraction
  for (let p = 1; p <= textScanLimit; p++) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (pageText) {
      totalChars += pageText.length;
      pageBlocks.push(`[PAGE ${p}]\n${pageText}`);
    }
  }

  if (totalChars >= 80) {
    await loadingTask.destroy();
    return {
      text: pageBlocks.join("\n\n"),
      pageCount: totalPages,
      ocrUsed: false,
      ocrPagesRead: 0,
    };
  }

  // Stage 2: Genuine scanned/image PDF -> Automatic local browser OCR via Tesseract.js
  const pagesToOcr = Math.min(totalPages, maxOcrPages);
  onProgress?.(
    `Scanned PDF detected (${totalPages} page${totalPages > 1 ? "s" : ""}) — loading local OCR reader in your browser...`
  );

  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");
  const ocrBlocks: string[] = [];

  try {
    for (let p = 1; p <= pagesToOcr; p++) {
      onProgress?.(
        `Reading scanned page ${p} of ${pagesToOcr} privately in your browser (nothing uploaded)...`
      );
      const page = await pdfDoc.getPage(p);
      const viewport = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const {
        data: { text },
      } = await worker.recognize(canvas);
      const clean = (text || "").replace(/\s{2,}/g, " ").trim();
      if (clean.length > 10) {
        ocrBlocks.push(`[PAGE ${p}]\n${clean}`);
      }
      // Free canvas memory immediately between pages (important on mobile phones)
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    await worker.terminate();
    await loadingTask.destroy();
  }

  return {
    text: ocrBlocks.join("\n\n"),
    pageCount: totalPages,
    ocrUsed: true,
    ocrPagesRead: pagesToOcr,
  };
}

export async function extractTextFromImageInBrowser(
  file: File,
  onProgress?: (statusText: string) => void
): Promise<BrowserPdfExtractResult> {
  onProgress?.("Reading policy photo privately inside your browser...");
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");
  try {
    const {
      data: { text },
    } = await worker.recognize(file);
    const clean = (text || "").trim();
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
