"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Resilient Client-Side PDF Text + High-Contrast Scanned-Page OCR Extractor.
 *
 * Uses battle-tested `pdfjs-dist@4.10.38/legacy/build/pdf.mjs` paired with our
 * self-hosted `/pdf.worker.min.mjs` worker (zero Next.js webpack incompatibilities).
 *
 * Pipeline (100% inside browser RAM — zero images or passwords stored anywhere):
 *  1. Fast PDF.js text layer extraction (handles custom Indian fonts & tables in < 1s).
 *  2. If the PDF genuinely contains scanned page images (< 80 text characters total),
 *     renders pages onto an offscreen canvas, applies grayscale contrast enhancement
 *     (dramatically boosts accuracy on faint LIC/PSU scans & phone photos), and runs
 *     local `tesseract.js` OCR with live percentage progress updates.
 *  3. Also supports direct policy photos (JPG/PNG/WebP).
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

function enhanceCanvasForOcr(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D): void {
  try {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = img.data;
    // Grayscale + gentle contrast stretch (improves OCR on faint blue/grey Indian policy bonds)
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const boosted = Math.max(0, Math.min(255, (lum - 128) * 1.35 + 135));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }
    ctx.putImageData(img, 0, 0);
  } catch {
    // Non-fatal: proceed with raw canvas if imageData access is unavailable
  }
}

async function loadPdfDocument(
  bytes: Uint8Array,
  password?: string
): Promise<{
  pdfDoc: any;
  cleanup: () => Promise<void>;
}> {
  // Use legacy build for full compatibility with Next.js webpack & iOS/Android Safari
  const pdfjs: any = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const workerUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/pdf.worker.min.mjs`
      : "/pdf.worker.min.mjs";
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const openDoc = async (disableWorker: boolean) => {
    const task = pdfjs.getDocument({
      data: bytes.slice(), // slice() prevents detached ArrayBuffer on retry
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
          // ignore teardown errors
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
    // Retry once without web worker in case strict browser/extension blocked module workers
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

/* eslint-disable @typescript-eslint/no-explicit-any */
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

    // Stage 2: Genuine scanned/image PDF -> Automatic local browser OCR via Tesseract.js
    const pagesToOcr = Math.min(totalPages, maxOcrPages);
    onProgress?.(
      `Scanned PDF detected (${totalPages} page${totalPages > 1 ? "s" : ""}) — loading local OCR reader (first run downloads ~4 MB language pack once)...`
    );

    const { createWorker } = await import("tesseract.js");
    let currentPageNum = 1;
    const worker = await createWorker("eng", 1, {
      logger: (m: { status?: string; progress?: number }) => {
        if (m.status === "recognizing text" && typeof m.progress === "number") {
          const pct = Math.round(m.progress * 100);
          onProgress?.(
            `Reading scanned page ${currentPageNum} of ${pagesToOcr} privately in your browser (${pct}%)...`
          );
        }
      },
    });

    const ocrBlocks: string[] = [];
    try {
      for (let p = 1; p <= pagesToOcr; p++) {
        currentPageNum = p;
        onProgress?.(
          `Rendering scanned page ${p} of ${pagesToOcr} privately in your browser...`
        );
        const page = await pdfDoc.getPage(p);
        // Scale 2.0 gives crisp ~144-180 DPI text for small Indian policy fine print
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) continue;

        // Paint solid white background first (transparent scanned layers turn black in OCR otherwise!)
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport }).promise;
        enhanceCanvasForOcr(canvas, ctx);

        const {
          data: { text },
        } = await worker.recognize(canvas);
        const clean = (text || "").replace(/\s{2,}/g, " ").trim();
        if (clean.length > 10) {
          ocrBlocks.push(`[PAGE ${p}]\n${clean}`);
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
        onProgress?.(`Reading policy photo privately in your browser (${Math.round(m.progress * 100)}%)...`);
      }
    },
  });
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
