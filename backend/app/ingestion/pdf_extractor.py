"""Multi-Engine Page-Indexed Document Extractor (PDF, DOCX, and Plain Text).

Extracts text page-by-page with explicit `[PAGE N]` boundaries so downstream
clause extraction and Citation Guardrails always carry exact page numbers.

PDF Extraction Waterfall (100% in-memory, zero disk writes, Render 512 MB RAM safe):
  1. Google PDFium (`pypdfium2`) — Chrome's C++ PDF engine (~4 MB, zero ML bloat);
     handles AES-128/AES-256 encrypted Indian insurer PDFs, owner-restricted files,
     broken XRefs, custom CIDFonts, and multi-column CIS tables reliably.
  2. pypdf (+ `cryptography`) — automatic fallback if PDFium is unavailable or
     extracts fewer characters, including `layout` mode and AcroForm schedule fields.

DOCX Extraction:
  - Uses `python-docx` to extract both paragraphs and table rows (common for
    corporate HR Group Health Insurance benefit summaries).
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass


class PdfPasswordRequiredError(ValueError):
    """Raised when an uploaded PDF is encrypted and requires a user password."""


@dataclass
class ExtractedPage:
    page_number: int
    text: str


@dataclass
class ExtractedDocument:
    pages: list[ExtractedPage]
    full_text: str
    page_count: int
    extraction_engine: str
    is_scanned_image_pdf: bool = False


def extract_pages_from_text(raw_text: str) -> ExtractedDocument:
    """Split raw text into page-indexed chunks (respects explicit [PAGE N] or form-feeds)."""
    if not raw_text.strip():
        return ExtractedDocument(pages=[], full_text="", page_count=0, extraction_engine="plain_text")

    # Respect form-feed or explicit [PAGE N] markers if already produced by browser pdf.js / OCR
    marker_split = re.split(r"(?im)^\s*---\s*PAGE\s+(\d+)\s*---\s*$|\[PAGE\s+(\d+)\]", raw_text)
    if len(marker_split) > 1:
        pages: list[ExtractedPage] = []
        current_page = 1
        idx = 0
        while idx < len(marker_split):
            chunk = marker_split[idx]
            if idx + 2 < len(marker_split) and (
                marker_split[idx + 1] is not None or marker_split[idx + 2] is not None
            ):
                if chunk and chunk.strip():
                    pages.append(ExtractedPage(page_number=current_page, text=chunk.strip()))
                num_str = marker_split[idx + 1] or marker_split[idx + 2]
                current_page = int(num_str)
                idx += 3
                continue
            if chunk and chunk.strip():
                pages.append(ExtractedPage(page_number=current_page, text=chunk.strip()))
                current_page += 1
            idx += 1
        if pages:
            combined = "\n\n".join(f"[PAGE {p.page_number}]\n{p.text}" for p in pages)
            return ExtractedDocument(
                pages=pages,
                full_text=combined,
                page_count=len(pages),
                extraction_engine="browser_page_indexed_text",
            )

    if "\f" in raw_text:
        raw_pages = [p.strip() for p in raw_text.split("\f") if p.strip()]
    else:
        clean = raw_text.strip()
        chunk_size = 2500
        raw_pages = [clean[i : i + chunk_size] for i in range(0, len(clean), chunk_size)]

    pages = [ExtractedPage(page_number=i + 1, text=txt) for i, txt in enumerate(raw_pages)]
    combined = "\n\n".join(f"[PAGE {p.page_number}]\n{p.text}" for p in pages)
    return ExtractedDocument(
        pages=pages,
        full_text=combined,
        page_count=len(pages),
        extraction_engine="plain_text",
    )


def _extract_with_pdfium(
    pdf_bytes: bytes,
    *,
    password: str | None = None,
) -> ExtractedDocument | None:
    """Primary PDF extractor via Google Chrome's PDFium (`pypdfium2`)."""
    try:
        import pypdfium2 as pdfium  # type: ignore[import-not-found]
    except ImportError:
        return None

    doc = None
    try:
        try:
            doc = pdfium.PdfDocument(pdf_bytes, password=password or None)
        except Exception as exc:
            msg = str(exc).lower()
            if "password" in msg or "incorrect" in msg:
                # Retry with empty password for owner-restricted PDFs if user didn't pass one
                if not password:
                    try:
                        doc = pdfium.PdfDocument(pdf_bytes, password="")
                    except Exception as inner_exc:
                        raise PdfPasswordRequiredError(
                            "This PDF is password-protected (often your Date of Birth like DDMMYYYY or PAN). "
                            "Enter the password to unlock it privately in memory."
                        ) from inner_exc
                else:
                    raise PdfPasswordRequiredError(
                        "Incorrect PDF password. Try your Date of Birth (DDMMYYYY) or PAN in uppercase."
                    ) from exc
            else:
                raise

        pages: list[ExtractedPage] = []
        total_chars = 0
        page_count = len(doc)
        for idx in range(page_count):
            page = doc[idx]
            textpage = page.get_textpage()
            try:
                raw = textpage.get_text_range() or ""
                text = raw.replace("\r\n", "\n").replace("\r", "\n").strip()
            finally:
                textpage.close()
                page.close()
            total_chars += len(text)
            pages.append(ExtractedPage(page_number=idx + 1, text=text))

        is_scanned = len(pages) > 0 and total_chars < 80
        combined = "\n\n".join(f"[PAGE {p.page_number}]\n{p.text}" for p in pages if p.text)
        return ExtractedDocument(
            pages=pages,
            full_text=combined,
            page_count=len(pages),
            extraction_engine="pdfium_in_memory",
            is_scanned_image_pdf=is_scanned,
        )
    finally:
        if doc is not None:
            doc.close()


def _extract_with_pypdf(
    pdf_bytes: bytes,
    *,
    password: str | None = None,
) -> ExtractedDocument:
    """Secondary fallback PDF extractor via pypdf (+ cryptography for AES)."""
    try:
        from pypdf import PdfReader  # type: ignore[import-not-found]
    except ImportError as exc:
        raise RuntimeError(
            "Neither pypdfium2 nor pypdf is installed. Install backend dependencies (`pip install -e .`)."
        ) from exc

    reader = PdfReader(io.BytesIO(pdf_bytes))

    if reader.is_encrypted:
        unlocked = False
        candidates = [password] if password else []
        candidates.append("")
        for candidate in candidates:
            try:
                res = reader.decrypt(candidate)
                if res:
                    unlocked = True
                    break
            except Exception:
                continue
        if not unlocked:
            raise PdfPasswordRequiredError(
                "This PDF is password-protected (often your Date of Birth like DDMMYYYY or PAN). "
                "Enter the password to unlock it privately in memory."
            )

    pages: list[ExtractedPage] = []
    total_chars = 0
    for idx, page in enumerate(reader.pages, start=1):
        text = ""
        try:
            text = (page.extract_text() or "").strip()
        except Exception:
            text = ""
        if len(text) < 20:
            try:
                layout_text = (page.extract_text(extraction_mode="layout") or "").strip()
                if len(layout_text) > len(text):
                    text = layout_text
            except Exception:
                pass
        total_chars += len(text)
        pages.append(ExtractedPage(page_number=idx, text=text))

    if total_chars < 120:
        try:
            fields = reader.get_form_text_fields() or {}
            form_lines = [
                f"{k}: {v}"
                for k, v in fields.items()
                if v is not None and str(v).strip()
            ]
            if form_lines:
                form_block = "\n".join(form_lines)
                total_chars += len(form_block)
                if pages:
                    pages[0] = ExtractedPage(
                        page_number=1,
                        text=(pages[0].text + "\n" + form_block).strip(),
                    )
                else:
                    pages.append(ExtractedPage(page_number=1, text=form_block))
        except Exception:
            pass

    is_scanned = len(pages) > 0 and total_chars < 80
    combined = "\n\n".join(f"[PAGE {p.page_number}]\n{p.text}" for p in pages if p.text)
    return ExtractedDocument(
        pages=pages,
        full_text=combined,
        page_count=len(pages),
        extraction_engine="pypdf_in_memory",
        is_scanned_image_pdf=is_scanned,
    )


def extract_pages_from_pdf_bytes(
    pdf_bytes: bytes,
    *,
    password: str | None = None,
) -> ExtractedDocument:
    """Extract page-indexed text from PDF bytes in-memory using PDFium -> pypdf waterfall."""
    primary: ExtractedDocument | None = None
    try:
        primary = _extract_with_pdfium(pdf_bytes, password=password)
    except PdfPasswordRequiredError:
        raise
    except Exception:
        primary = None

    if primary is not None and not primary.is_scanned_image_pdf and primary.full_text.strip():
        return primary

    # Fallback to pypdf (+ AcroForm fields) if PDFium wasn't installed or extracted < 80 chars
    try:
        fallback = _extract_with_pypdf(pdf_bytes, password=password)
        if not fallback.is_scanned_image_pdf and len(fallback.full_text) > len(primary.full_text if primary else ""):
            return fallback
        return primary or fallback
    except PdfPasswordRequiredError:
        raise
    except Exception:
        if primary is not None:
            return primary
        raise


def extract_pages_from_docx_bytes(docx_bytes: bytes) -> ExtractedDocument:
    """Extract paragraphs and table rows from Word (.docx) policy/HR GHI files in-memory."""
    try:
        from docx import Document  # type: ignore[import-not-found]
    except ImportError as exc:
        raise RuntimeError("python-docx is not installed on the server.") from exc

    doc = Document(io.BytesIO(docx_bytes))
    blocks: list[str] = []
    for para in doc.paragraphs:
        txt = para.text.strip()
        if txt:
            blocks.append(txt)
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip().replace("\n", " ") for c in row.cells if c.text.strip()]
            if cells:
                blocks.append(" | ".join(cells))

    full_raw = "\n".join(blocks)
    extracted = extract_pages_from_text(full_raw)
    extracted.extraction_engine = "python_docx_in_memory"
    return extracted
