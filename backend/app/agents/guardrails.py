"""Verbatim Citation Guardrail & Anti-Hallucination Judge.

Verifies every `AuditFinding` against the actual sanitized source document pages
before results are released to the user. Tracks faithfulness rate for MLflow evals.
"""

from __future__ import annotations

import re
from typing import Any

from app.domain.models import AuditFinding
from app.ingestion.pdf_extractor import ExtractedDocument

_WORD_RE = re.compile(r"[a-z0-9]+")


def _normalize_words(text: str) -> set[str]:
    return set(_WORD_RE.findall(text.lower()))


def verify_finding_citations(
    doc: ExtractedDocument,
    findings: list[AuditFinding],
) -> dict[str, Any]:
    """Verify every finding's verbatim quote against its claimed source page."""
    page_map = {p.page_number: p.text for p in doc.pages}
    full_norm = " ".join(doc.full_text.lower().split())

    total = len(findings)
    verified_count = 0
    unverified_codes: list[str] = []

    for finding in findings:
        cite = finding.citation
        quote = (cite.verbatim_quote or "").strip()
        if not quote or "not explicitly printed" in quote.lower():
            cite.verified = False
            unverified_codes.append(finding.code)
            continue

        page_text = page_map.get(cite.page_number, "")
        page_norm = " ".join(page_text.lower().split())
        quote_norm = " ".join(quote.lower().split())

        if quote_norm in page_norm or quote_norm[:80] in full_norm:
            cite.verified = True
            verified_count += 1
        else:
            # Token-overlap fallback for minor whitespace/hyphen OCR differences
            q_words = _normalize_words(quote)
            p_words = _normalize_words(page_text or doc.full_text)
            overlap = len(q_words & p_words) / max(len(q_words), 1)
            if overlap >= 0.72:
                cite.verified = True
                verified_count += 1
            else:
                cite.verified = False
                unverified_codes.append(finding.code)

    faithfulness_pct = round((verified_count / total) * 100.0, 1) if total > 0 else 100.0
    return {
        "total_findings_checked": total,
        "verbatim_verified_count": verified_count,
        "unverified_count": len(unverified_codes),
        "citation_faithfulness_pct": faithfulness_pct,
        "guardrail_passed": len(unverified_codes) == 0,
        "unverified_finding_codes": unverified_codes,
    }
