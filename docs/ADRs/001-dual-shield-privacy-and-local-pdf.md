# ADR 001: Dual-Shield Client Privacy & Browser-Generated Truth Sheet PDF

- **Status:** Accepted
- **Date:** 2026-12-02

## Context
Indian consumers are heavily spammed after entering phone numbers or uploading policy documents on commercial insurance websites. Additionally, insurance schedules contain highly sensitive PII (Aadhaar, PAN, mobile numbers, residential addresses, policy numbers, medical notes, and employee IDs). Users also want a shareable, printable **Sheet PDF** of their audit or policy recommendation without sacrificing privacy.

## Decision
1. **Zero Authentication / Zero Contact Capture:** Never implement login walls, phone OTPs, or email gates.
2. **Shield 1 — In-Browser Parsing & PII Redaction:** Parse uploaded PDFs inside the browser via `pdf.js` and strip Indian PII locally (Aadhaar, PAN, phone, email, policy/member/vehicle numbers, schedule name/address headers) before transmitting anonymized clause text to the backend API. Expose an optional `"Inspect Masked Text"` drawer so users can verify redaction firsthand.
3. **Stateless Backend Processing:** Never persist user-uploaded documents or session vectors in PostgreSQL or object storage. Cache only anonymized public-policy clause hashes in Redis with a short TTL.
4. **Shield 2 — 100% Client-Side 2-Page PDF Generation:** Compile the downloadable **WhatsInPolicy Truth Sheet PDF** directly inside the browser so users can keep or forward a clean 2-page report (including optional local-only personal labels) without raw personal details ever touching a server.

## Consequences
- **Positive:** Eliminates PII breach liability, earns immediate consumer trust, keeps cloud storage costs near zero, and creates a high-trust WhatsApp/print sharing loop.
- **Trade-off:** Scanned image-only bonds (e.g., old camera photos of LIC bonds) require either client-side image region masking/OCR (`Tesseract.js`/canvas crop of the top schedule block) before Gemini Vision OCR so personal headers remain protected.
