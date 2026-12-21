"""Cloudflare Turnstile Server-Side Verification for Zero-Login Public Write Endpoints.

Protects public Supabase/SQLite write routes (`/api/v1/reviews`, `/api/v1/suggestions`)
from automated bot spam without collecting any phone numbers, emails, cookies, or logins.

Design guarantees:
- Zero external runtime dependencies (uses stdlib `urllib.request`).
- Graceful unconfigured mode: when `TURNSTILE_SECRET_KEY` is unset (local dev, CI, or
  before the operator configures Cloudflare keys), requests pass cleanly so existing flows
  never break.
- Fail-closed enforced mode: once `TURNSTILE_SECRET_KEY` is set in production (Render),
  every write MUST present a valid, unexpired Cloudflare Turnstile token verified directly
  against `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
"""

from __future__ import annotations

import json
import logging
import urllib.error
import urllib.parse
import urllib.request

from app.config import settings

logger = logging.getLogger(__name__)

TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


def verify_turnstile_token(
    token: str | None,
    *,
    remote_ip: str | None = None,
    secret_key: str | None = None,
    timeout_seconds: float = 5.0,
) -> tuple[bool, str]:
    """Verify a Cloudflare Turnstile response token.

    Returns `(is_valid, reason_code_or_message)`.
    """
    active_secret = (
        secret_key if secret_key is not None else settings.turnstile_secret_key
    ).strip()

    if not active_secret:
        return True, "turnstile_not_configured"

    cleaned_token = (token or "").strip()
    if not cleaned_token:
        return (
            False,
            "Please complete the Cloudflare human verification check before submitting.",
        )

    form_fields: dict[str, str] = {
        "secret": active_secret,
        "response": cleaned_token,
    }
    if remote_ip and remote_ip not in ("anonymous", "testclient", "127.0.0.1", "::1"):
        form_fields["remoteip"] = remote_ip

    encoded = urllib.parse.urlencode(form_fields).encode("utf-8")
    req = urllib.request.Request(
        TURNSTILE_VERIFY_URL,
        data=encoded,
        headers={
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "WhatsInPolicy-Turnstile-Verifier/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=timeout_seconds) as resp:
            raw_body = resp.read().decode("utf-8", errors="replace")
            payload = json.loads(raw_body)
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
        logger.warning("Cloudflare Turnstile verification request failed: %s", type(exc).__name__)
        return (
            False,
            "Human verification service temporarily unreachable. Please retry in a moment.",
        )

    if bool(payload.get("success")):
        return True, "verified"

    error_codes = payload.get("error-codes") or []
    logger.info("Cloudflare Turnstile rejected token: codes=%s", error_codes)
    return (
        False,
        "Cloudflare human verification failed or expired. Please check the box and try again.",
    )
