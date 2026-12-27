"""Defense-in-Depth Indian PII Scrubber.

Shield 1 runs client-side in the user's browser (pdf.js + local redactor).
This module acts as Shield 1.5 (server-side defense-in-depth) so even if a raw
PDF or text snippet hits the API directly, every Indian personal identifier is
scrubbed in-memory BEFORE any LLM call, RAG indexing, or audit trace occurs.
"""

from __future__ import annotations

import hashlib
import re
from typing import Final

from app.domain.models import RedactionFinding, RedactionReport

# Ordered carefully so more specific patterns (Aadhaar, PAN, Policy#) match before generic numbers
_PII_PATTERNS: Final[list[tuple[str, re.Pattern[str], str]]] = [
    (
        "AADHAAR",
        re.compile(r"\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b"),
        "[REDACTED_AADHAAR]",
    ),
    (
        "PAN",
        re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"),
        "[REDACTED_PAN]",
    ),
    (
        "EMAIL",
        re.compile(r"\b[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b"),
        "[REDACTED_EMAIL]",
    ),
    (
        "INDIAN_MOBILE",
        re.compile(r"(?<!\d)(?:\+91[\s\-]?|91[\s\-]?|0)?[6-9]\d{9}(?!\d)"),
        "[REDACTED_PHONE]",
    ),
    (
        "VEHICLE_REG",
        re.compile(r"\b[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}\b"),
        "[REDACTED_VEHICLE_NO]",
    ),
    (
        "IFSC",
        re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b"),
        "[REDACTED_IFSC]",
    ),
    (
        "POLICY_OR_MEMBER_NO",
        re.compile(
            r"(?i)((?:policy|certificate|member|employee|emp|proposal|card|uhid)\s*(?:no\.?|number|id|#)\s*[:\-]?\s*)([A-Z0-9][A-Z0-9/\-]{5,24})"
        ),
        r"\1[REDACTED_POLICY_ID]",
    ),
    (
        "SCANNED_POLICY_NUMBER",
        re.compile(r"(?i)((?:policy\s*no\.?|proposal\s*no\.?)[^\n]{0,80}?)\b(\d{8,12})\b"),
        r"\1[REDACTED_POLICY_ID]",
    ),
    (
        "PROPOSER_OR_INSURED_NAME",
        re.compile(
            r"(?im)^(\s*(?:name\s+of\s+(?:the\s+)?(?:proposer|insured|policyholder|nominee|employee)|proposer\s+name|insured\s+name|policyholder|nominee\s+name|agency\s+name|agent\s+name)\s*[:\-]\s*)([^\r\n]{2,60})$"
        ),
        r"\1[REDACTED_NAME]",
    ),
    (
        "RELATION_OR_GUARDIAN_NAME",
        re.compile(r"\b(?:W/O|S/O|D/O|C/O)\s+[A-Z][A-Za-z.\s]{2,40}"),
        "[REDACTED_NAME]",
    ),
    (
        "PROPOSER_ADDRESS_BLOCK",
        re.compile(
            r"(?i)(name\s+and\s+address\s+of\s+(?:the\s+)?proposer[^\n]*\n)([^\n]{2,120}(?:\n[^\n]{2,120}){0,3})"
        ),
        r"\1[REDACTED_NAME_AND_ADDRESS]",
    ),
    (
        "AGENT_CODE_LINE",
        re.compile(r"\b(\d{6,8}[A-Z])\s*[|\s]+\s*([A-Z][A-Z.\s]{4,40})\b"),
        "[REDACTED_AGENT_CODE] [REDACTED_NAME]",
    ),
    (
        "RESIDENTIAL_ADDRESS",
        re.compile(
            r"(?im)^(\s*(?:address|residential\s+address|communication\s+address|correspondence\s+address)\s*[:\-]\s*)([^\r\n]{5,140})$"
        ),
        r"\1[REDACTED_ADDRESS]",
    ),
    (
        "INDIAN_PIN_CODE",
        re.compile(
            r"(?i)((?:dist|tq|taluk|pin|pincode|road|nagar|layout|village|post|kendra)[^\n]{0,30}?)\b([1-9]\d{5})\b"
        ),
        r"\1[REDACTED_PIN]",
    ),
    (
        "DOB",
        re.compile(
            r"(?i)((?:date\s+of\s+birth|d\.?o\.?b\.?)[^\n]{0,35}?)(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{2,4})"
        ),
        r"\1[REDACTED_DOB]",
    ),
]

_POST_SCAN_LEAK_CHECKS: Final[list[re.Pattern[str]]] = [
    re.compile(r"\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b"),
    re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"),
    re.compile(r"\b[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}\b"),
]


def scrub_indian_pii(text: str) -> RedactionReport:
    """Scrub Indian PII in-memory and return sanitized text plus verifiable audit counts."""
    sanitized = text
    findings: list[RedactionFinding] = []
    total = 0

    for entity_type, pattern, replacement in _PII_PATTERNS:
        sanitized, count = pattern.subn(replacement, sanitized)
        if count > 0:
            total += count
            clean_placeholder = (
                replacement.replace(r"\1", "") if r"\1" in replacement else replacement
            )
            findings.append(
                RedactionFinding(
                    entity_type=entity_type,
                    count=count,
                    placeholder=clean_placeholder,
                )
            )

    post_leak = any(pat.search(sanitized) for pat in _POST_SCAN_LEAK_CHECKS)
    digest = hashlib.sha256(sanitized.encode("utf-8", errors="ignore")).hexdigest()[:16]

    return RedactionReport(
        redacted_text=sanitized,
        total_redactions=total,
        findings=findings,
        document_sha256_post_redaction=digest,
        pii_leak_detected_post_scan=post_leak,
    )
