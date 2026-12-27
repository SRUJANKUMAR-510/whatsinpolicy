"""OWASP & DPDP Act 2023/2025 Security Hardening Utilities.

Provides:
  1. Strict HTTP security headers (`Referrer-Policy: no-referrer`, CSP, HSTS, X-Frame-Options)
  2. PDF magic-byte (`%PDF-`) + embedded active-JavaScript safety validator
  3. Privacy-preserving sliding-window Rate Limiter using rotating daily HMAC salt (zero raw IP storage)
  4. Zero-PII logging filter preventing accidental Aadhaar/PAN/Phone/Email leakage in server logs
"""

from __future__ import annotations

import hashlib
import hmac
import logging
import secrets
import time
from collections import deque
from datetime import UTC, datetime
from typing import Final

from app.ingestion.pii_scrubber import scrub_indian_pii

SECURITY_HEADERS: Final[dict[str, str]] = {
    "X-WhatsInPolicy-Privacy": "Zero-Login; No-PII-Stored; Ephemeral-In-Memory; DPDP-Safe",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
    "Cache-Control": "no-store, max-age=0",
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; object-src 'none'; "
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    ),
}

# Dangerous PDF active-content markers (blocks malicious JS/Auto-Launch PDFs)
_DANGEROUS_PDF_MARKERS: Final[tuple[bytes, ...]] = (
    b"/JavaScript",
    b"/JS ",
    b"/JS(",
    b"/JS<",
    b"/Launch",
    b"/SubmitForm",
    b"/RichMedia",
)


def validate_pdf_upload(filename: str, pdf_bytes: bytes, max_bytes: int) -> None:
    """Strictly validate PDF extension, size ceiling, magic bytes, and active script absence."""
    if not filename or not filename.lower().endswith(".pdf"):
        raise ValueError("Only .pdf policy documents are accepted.")
    if not pdf_bytes:
        raise ValueError("Uploaded PDF file is empty.")
    if len(pdf_bytes) > max_bytes:
        raise ValueError(f"PDF exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB).")
    # PDF header must appear within first 1024 bytes per PDF 1.7 spec
    if b"%PDF-" not in pdf_bytes[:1024]:
        raise ValueError("Invalid PDF signature: file header does not match %PDF-.")
    for marker in _DANGEROUS_PDF_MARKERS:
        if marker in pdf_bytes:
            raise ValueError(
                f"Security check blocked PDF containing potentially unsafe active content ({marker.decode('ascii', errors='ignore')}). "
                "Export/print your policy as a clean flat PDF or paste anonymized text."
            )


def validate_docx_upload(filename: str, docx_bytes: bytes, max_bytes: int) -> None:
    """Validate Word (.docx) upload extension, size ceiling, and ZIP/OOXML magic bytes."""
    if not filename or not filename.lower().endswith(".docx"):
        raise ValueError("Only .docx Word documents are accepted.")
    if not docx_bytes:
        raise ValueError("Uploaded Word document is empty.")
    if len(docx_bytes) > max_bytes:
        raise ValueError(f"Document exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB).")
    if not docx_bytes.startswith(b"PK\x03\x04"):
        raise ValueError("Invalid Word (.docx) file signature.")


class DailySaltedHasher:
    """Generates irreversible per-day pseudonymous visitor tokens (Plausible/Fathom model).

    Rotates a fresh cryptographically random 256-bit salt at UTC midnight so:
    - Raw IPs are NEVER stored in RAM, SQLite, logs, or Databricks.
    - Same visitor cannot be tracked across different calendar days.
    - Accurate DAU (Daily Active Unique Visitors) and rate limits work cleanly without cookies!
    """

    def __init__(self) -> None:
        self._salt_day: str = ""
        self._daily_salt: bytes = b""
        self._ensure_salt()

    def _current_utc_day(self) -> str:
        return datetime.now(UTC).strftime("%Y-%m-%d")

    def _ensure_salt(self) -> str:
        today = self._current_utc_day()
        if today != self._salt_day:
            self._salt_day = today
            self._daily_salt = secrets.token_bytes(32)
        return today

    def hash_visitor(self, client_ip: str, user_agent: str) -> tuple[str, str]:
        """Return `(utc_day, irreversible_16char_visitor_token)`."""
        day = self._ensure_salt()
        material = f"{day}|{client_ip.strip()}|{user_agent.strip()[:160]}".encode()
        digest = hmac.new(self._daily_salt, material, hashlib.sha256).hexdigest()[:16]
        return day, digest


class DailySaltedRateLimiter:
    """In-memory sliding-window rate limiter keyed ONLY by irreversible daily salted token."""

    def __init__(self, max_requests: int = 90, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = {}
        self._hasher = DailySaltedHasher()

    def check_allowed(self, client_ip: str, user_agent: str) -> tuple[bool, int]:
        """Return `(is_allowed, remaining_quota)` without retaining raw IP."""
        _, token = self._hasher.hash_visitor(client_ip, user_agent)
        now = time.monotonic()
        bucket = self._buckets.setdefault(token, deque())
        cutoff = now - self.window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            return False, 0
        bucket.append(now)
        # Periodic cap to prevent unbounded memory growth under DDoS
        if len(self._buckets) > 10000:
            self._buckets.clear()
        return True, max(0, self.max_requests - len(bucket))


class PIISafeLogFilter(logging.Filter):
    """Logging filter that scrubs Indian PII before any record is emitted to stdout/files."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = scrub_indian_pii(record.msg).redacted_text
        if record.args:
            safe_args = []
            for arg in record.args if isinstance(record.args, tuple) else (record.args,):
                if isinstance(arg, str):
                    safe_args.append(scrub_indian_pii(arg).redacted_text)
                else:
                    safe_args.append(arg)
            record.args = tuple(safe_args)
        return True
