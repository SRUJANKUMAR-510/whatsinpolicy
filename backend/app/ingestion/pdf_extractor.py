"""Page-indexed PDF and raw text extractor.

Extracts text page-by-page with explicit `[PAGE N]` boundaries so downstream
clause extraction and Citation Guardrails always carry exact page numbers.
Handles owner-restricted PDFs (empty user password), optional user-supplied
PDF passwords (never logged or stored), AcroForm schedule fields, and layout fallback.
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
        # Chunk long pasted text into ~2500-char logical pages for consistent citation anchoring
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


def extract_pages_from_pdf_bytes(
    pdf_bytes: bytes,
    *,
    password: str | None = None,
) -> ExtractedDocument:
    """Extract page-indexed text from PDF bytes in-memory (zero disk writes)."""
    try:
        from pypdf import PdfReader  # type: ignore[import-not-found]
    except ImportError as exc:
        raise RuntimeError(
            "pypdf is not installed. Install backend dependencies (`pip install -e .`) "
            "or send pre-extracted browser text."
        ) from exc

    reader = PdfReader(io.BytesIO(pdf_bytes))

    # Many Indian insurer PDFs are encrypted with an empty user password (print/copy locked)
    # or with the policyholder's DOB / PAN. Unlock strictly in RAM.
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
        # Fallback to layout mode for table-heavy Indian CIS / schedule PDFs
        if len(text) < 20:
            try:
                layout_text = (page.extract_text(extraction_mode="layout") or "").strip()
                if len(layout_text) > len(text):
                    text = layout_text
            except Exception:
                pass
        total_chars += len(text)
        pages.append(ExtractedPage(page_number=idx, text=text))

    # Also capture AcroForm filled schedule fields if present (common in e-policies)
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

    # Only classify as image-only scan when the entire PDF yields < 80 extractable characters
    # (prevents false positives on hybrid PDFs that have digital Page 1 + scanned annexures).
    is_scanned = len(pages) > 0 and total_chars < 80
    combined = "\n\n".join(f"[PAGE {p.page_number}]\n{p.text}" for p in pages if p.text)
    return ExtractedDocument(
        pages=pages,
        full_text=combined,
        page_count=len(pages),
        extraction_engine="pypdf_in_memory",
        is_scanned_image_pdf=is_scanned,
    )
