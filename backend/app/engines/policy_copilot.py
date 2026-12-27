"""Streaming, Zero-PII Policy Co-Pilot powered by the Gemini Interactions API.

Architecture & Privacy Guarantees:
  1. Defense-in-Depth PII Scrubbing: Every policy excerpt, question, and prior
     conversation turn passes through `scrub_indian_pii()` before touching Gemini.
  2. Zero-Retention (`store=False`): Calls `client.interactions.create(..., store=False)`
     with stateless multi-turn `steps` (`user_input` / `model_output`), ensuring neither
     WhatsInPolicy nor Google retains the user's policy wording on any server.
  3. Grounded Anti-Hallucination Context: Combines Hybrid BM25+Vector clause citations
     and deterministic audit findings so Gemini cites exact pages and never invents caps.
  4. Real-Time SSE Streaming: Streams `step.delta` text tokens from `gemini-helium`
     over Server-Sent Events (`text/event-stream`), with a zero-crash deterministic
     Hybrid-RAG fallback whenever `GEMINI_API_KEY` is unset or offline.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Iterator
from typing import Any

from app.config import settings
from app.ingestion.pdf_extractor import extract_pages_from_text
from app.ingestion.pii_scrubber import scrub_indian_pii
from app.retrieval.hybrid_search import HybridClauseRetriever

logger = logging.getLogger(__name__)

_MAX_POLICY_CHARS = 28_000
_MAX_HISTORY_TURNS = 8

_HINDI_TO_ENGLISH_TERMS: tuple[tuple[str, str], ...] = (
    ("रूम", "room rent"),
    ("को-पे", "co-pay copay"),
    ("कोपे", "co-pay copay"),
    ("पुरानी बीमारी", "pre-existing disease ped"),
    ("बीमारी", "disease illness ped"),
    ("वेटिंग", "waiting period"),
    ("फ्लड", "flood hydrostatic"),
    ("इंजन", "engine hydrostatic lock"),
    ("कंज्यूमेबल्स", "consumables non-medical"),
    ("मोतियाबिंद", "cataract sub-limit"),
    ("अस्पताल", "hospitalization room bill"),
    ("बिल", "hospital bill deduction"),
    ("क्लेम", "claim settlement deduction"),
    ("सरेंडर", "surrender paid-up"),
    ("बोनस", "bonus maturity"),
    ("फ्री-लुक", "free-look cancellation"),
    ("पोर्ट", "portability waiting period"),
    ("डेप्रिसिएशन", "depreciation zero dep"),
)


def _expand_bilingual_query(question: str) -> str:
    """Append English insurance equivalents for common Hindi terms so BM25 retrieves English clauses."""
    extras = [en for hi, en in _HINDI_TO_ENGLISH_TERMS if hi in question]
    return f"{question} {' '.join(extras)}".strip() if extras else question


def format_sse_event(event_name: str, payload: dict[str, Any]) -> str:
    """Serialize a structured SSE event frame."""
    return f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def _build_system_instruction(language: str, category_hint: str) -> str:
    lang_rule = (
        "Respond in natural, simple, conversational Hindi (हिन्दी) using everyday words "
        "(you may keep standard insurance terms like Room Rent, Co-pay, IRDAI, or NCB in brackets for clarity)."
        if language == "hi"
        else "Respond in clear, empathetic, jargon-free Indian English."
    )
    return (
        "You are WhatsInPolicy's independent, zero-commission Indian insurance Policy Co-Pilot.\n"
        f"Policy category hint: {category_hint}.\n"
        f"{lang_rule}\n"
        "STRICT ANTI-HALLUCINATION & CONSUMER SAFETY RULES:\n"
        "1. Answer ONLY using the anonymized policy wording, retrieved clause excerpts, and "
        "deterministic audit findings supplied in this conversation.\n"
        "2. Whenever a clause supports your answer, cite the page number (e.g., Page 1) and "
        "quote the exact short phrase from the wording.\n"
        "3. If a detail (such as a specific disease sub-limit, add-on, or waiting period) is NOT "
        "present in the supplied text, state explicitly that it is not shown in the supplied wording "
        "and advise checking the full signed Policy Wording / Customer Information Sheet (CIS).\n"
        "4. When the user asks a 'what-if' claim scenario, walk through the rupee (₹) impact clearly "
        "step-by-step using the caps/co-pays found in the policy.\n"
        "5. Never ask for phone numbers, Aadhaar, PAN, policy numbers, or any personal details.\n"
        "6. Keep answers concise, scannable, and practical (short bullets or 2-3 crisp paragraphs)."
    )


def _format_audit_summary_block(audit_summary: dict[str, Any] | None) -> str:
    if not audit_summary or not isinstance(audit_summary, dict):
        return ""
    lines: list[str] = ["DETERMINISTIC AUDIT SUMMARY (already verified by math engine):"]
    plan_name = audit_summary.get("plan_name")
    insurer_name = audit_summary.get("insurer_name")
    category = audit_summary.get("category")
    score = audit_summary.get("transparency_score")
    light = audit_summary.get("overall_traffic_light")
    if plan_name or insurer_name:
        lines.append(f"- Plan: {plan_name or 'Unknown'} | Insurer: {insurer_name or 'Unknown'} | Category: {category or 'auto'}")
    if score is not None:
        lines.append(f"- Transparency Score: {score}/100 ({str(light or '').upper()})")
    headline = audit_summary.get("verdict_headline")
    if headline:
        lines.append(f"- Verdict: {headline}")

    for label, key in (
        ("Red Traps", "red_traps"),
        ("Watchouts", "watchouts"),
        ("Strengths", "pros"),
    ):
        items = audit_summary.get(key)
        if isinstance(items, list) and items:
            formatted = "; ".join(str(item)[:140] for item in items[:5])
            lines.append(f"- {label}: {formatted}")
    return "\n".join(lines)


def _format_citations_block(citations: list[dict[str, Any]]) -> str:
    if not citations:
        return ""
    lines = ["TOP MATCHING CLAUSE EXCERPTS (Hybrid BM25+Vector Retrieval):"]
    for idx, hit in enumerate(citations[:4], start=1):
        pg = hit.get("page_number", 1)
        excerpt = str(hit.get("excerpt", "")).strip()[:360]
        lines.append(f"[{idx}] Page {pg}: \"{excerpt}\"")
    return "\n".join(lines)


def build_stateless_interaction_steps(
    *,
    scrubbed_policy_text: str,
    citations: list[dict[str, Any]],
    audit_summary: dict[str, Any] | None,
    scrubbed_history: list[dict[str, str]],
    scrubbed_question: str,
) -> list[dict[str, Any]]:
    """Build Gemini Interactions API v1 `steps` list for zero-retention multi-turn chat."""
    context_sections = [
        "ANONYMIZED POLICY DOCUMENT (all Indian PII already masked):",
        scrubbed_policy_text[:_MAX_POLICY_CHARS],
    ]
    audit_block = _format_audit_summary_block(audit_summary)
    if audit_block:
        context_sections.append(audit_block)
    citations_block = _format_citations_block(citations)
    if citations_block:
        context_sections.append(citations_block)

    grounded_context = "\n\n".join(context_sections)

    steps: list[dict[str, Any]] = []
    if not scrubbed_history:
        steps.append(
            {
                "type": "user_input",
                "content": [
                    {
                        "type": "text",
                        "text": f"{grounded_context}\n\nUSER QUESTION:\n{scrubbed_question}",
                    }
                ],
            }
        )
        return steps

    # Anchor policy context into the first user turn and preserve alternating steps
    trimmed_history = scrubbed_history[-_MAX_HISTORY_TURNS:]
    first_user_seen = False
    for turn in trimmed_history:
        role = turn.get("role", "user")
        text = turn.get("text", "").strip()
        if not text:
            continue
        if role == "user":
            payload_text = (
                f"{grounded_context}\n\nUSER QUESTION:\n{text}" if not first_user_seen else text
            )
            first_user_seen = True
            steps.append(
                {
                    "type": "user_input",
                    "content": [{"type": "text", "text": payload_text}],
                }
            )
        elif role == "assistant" and first_user_seen:
            steps.append(
                {
                    "type": "model_output",
                    "content": [{"type": "text", "text": text}],
                }
            )

    # Refresh top retrieved excerpts for the latest question
    latest_text = (
        f"{grounded_context}\n\nUSER QUESTION:\n{scrubbed_question}"
        if not first_user_seen
        else (
            f"{citations_block}\n\nFOLLOW-UP QUESTION:\n{scrubbed_question}"
            if citations_block
            else scrubbed_question
        )
    )
    steps.append(
        {
            "type": "user_input",
            "content": [{"type": "text", "text": latest_text}],
        }
    )
    return steps


def _build_deterministic_fallback_answer(
    *,
    question: str,
    citations: list[dict[str, Any]],
    audit_summary: dict[str, Any] | None,
    language: str,
) -> str:
    """Zero-crash, citation-grounded fallback answer when GEMINI_API_KEY is unset or offline."""
    q_low = question.lower()
    red_traps = (audit_summary or {}).get("red_traps") or []
    watchouts = (audit_summary or {}).get("watchouts") or []
    score = (audit_summary or {}).get("transparency_score")

    if language == "hi":
        parts: list[str] = []
        if citations:
            parts.append("आपकी पॉलिसी में इस सवाल से जुड़ी सबसे सटीक शर्तें नीचे मिली हैं:")
            for hit in citations[:3]:
                pg = hit.get("page_number", 1)
                excerpt = str(hit.get("excerpt", "")).strip()[:260]
                parts.append(f"• पेज {pg}: \"{excerpt}\"")
        else:
            parts.append(
                "पेस्ट किए गए टेक्स्ट में इस विषय की सीधी शर्त स्पष्ट नहीं मिली। कृपया अपनी पूरी पॉलिसी वर्डिंग या CIS में इस नियम की जांच करें।"
            )
        if red_traps:
            parts.append(
                f"\nमुख्य सावधानी (Red Traps): {'; '.join(str(x) for x in red_traps[:3])}।"
            )
        elif watchouts:
            parts.append(
                f"\nध्यान देने योग्य बातें: {'; '.join(str(x) for x in watchouts[:2])}।"
            )
        if score is not None:
            parts.append(f"\nपॉलिसी पारदर्शिता स्कोर: {score}/100।")
        parts.append(
            "\nनोट: यह स्थानीय शर्त-मिलान मोड में तैयार उत्तर है। विस्तृत ₹ गणना व AI विश्लेषण के लिए बैकएंड में GEMINI_API_KEY सेट करें।"
        )
        return "\n".join(parts)

    parts = []
    if citations:
        parts.append(
            "Here are the most relevant clauses found verbatim in your anonymized policy wording:"
        )
        for hit in citations[:3]:
            pg = hit.get("page_number", 1)
            excerpt = str(hit.get("excerpt", "")).strip()[:260]
            parts.append(f"• Page {pg}: \"{excerpt}\"")
    else:
        parts.append(
            "No exact clause matching your question appeared in the supplied policy snippet. "
            "Please verify this detail in your full signed Policy Wording or Customer Information Sheet (CIS)."
        )

    if any(k in q_low for k in ("room", "rent", "proportionate", "bill", "deduct", "pay")) and red_traps:
        parts.append(
            f"\nKey bill-cutting trap(s) already detected: {'; '.join(str(x) for x in red_traps[:3])}."
        )
    elif red_traps:
        parts.append(f"\nDetected Red Traps to keep in mind: {'; '.join(str(x) for x in red_traps[:2])}.")
    elif watchouts:
        parts.append(f"\nWatchouts flagged on this policy: {'; '.join(str(x) for x in watchouts[:2])}.")

    if score is not None:
        parts.append(f"\nCurrent Transparency Score: {score}/100.")
    parts.append(
        "\nNote: Answered via WhatsInPolicy's local clause matcher (add GEMINI_API_KEY on the backend to enable live Gemini Helium conversational reasoning)."
    )
    return "\n".join(parts)


def stream_policy_copilot_events(
    *,
    policy_text: str,
    question: str,
    history: list[dict[str, str]] | None = None,
    language: str = "en",
    category_hint: str = "auto",
    audit_summary: dict[str, Any] | None = None,
) -> Iterator[dict[str, Any]]:
    """Yield structured copilot events (`meta`, `delta`, `done`) with Gemini streaming + fallback."""
    policy_redaction = scrub_indian_pii(policy_text)
    question_redaction = scrub_indian_pii(question)
    total_redactions = policy_redaction.total_redactions + question_redaction.total_redactions

    scrubbed_history: list[dict[str, str]] = []
    for turn in (history or [])[-_MAX_HISTORY_TURNS:]:
        role = str(turn.get("role", "user"))
        if role not in ("user", "assistant"):
            continue
        t_red = scrub_indian_pii(str(turn.get("text", "")))
        total_redactions += t_red.total_redactions
        if t_red.redacted_text.strip():
            scrubbed_history.append({"role": role, "text": t_red.redacted_text.strip()[:2500]})

    doc = extract_pages_from_text(policy_redaction.redacted_text)
    retriever = HybridClauseRetriever(doc)
    search_query = _expand_bilingual_query(question_redaction.redacted_text)
    raw_hits = retriever.search(search_query, top_k=4)
    if not raw_hits:
        raw_hits = retriever.search(
            "room rent co-pay waiting period exclusion consumables surrender hydrostatic",
            top_k=3,
        )
    citations = [
        {
            "page_number": int(h.get("page_number", 1)),
            "excerpt": str(h.get("excerpt", ""))[:260],
            "score": float(h.get("rrf_score", h.get("score", 0.0))),
        }
        for h in raw_hits
        if str(h.get("excerpt", "")).strip()
    ]

    if settings.gemini_enabled:
        emitted_any_delta = False
        try:
            from google import genai  # type: ignore[import-not-found]

            client = genai.Client(
                api_key=settings.gemini_api_key,
                http_options={"timeout": 30_000},
            )
            steps = build_stateless_interaction_steps(
                scrubbed_policy_text=policy_redaction.redacted_text,
                citations=citations,
                audit_summary=audit_summary,
                scrubbed_history=scrubbed_history,
                scrubbed_question=question_redaction.redacted_text,
            )
            system_instruction = _build_system_instruction(language, category_hint)

            stream = client.interactions.create(
                model=settings.gemini_fast_model,
                input=steps,
                system_instruction=system_instruction,
                store=False,
                stream=True,
                generation_config={"temperature": 0.2},
            )

            usage: dict[str, Any] = {}
            meta_emitted = False

            for event in stream:
                event_type = getattr(event, "event_type", "")
                if event_type == "step.delta":
                    delta = getattr(event, "delta", None)
                    if getattr(delta, "type", None) == "text":
                        chunk_text = getattr(delta, "text", "") or ""
                        if chunk_text:
                            if not meta_emitted:
                                yield {
                                    "event": "meta",
                                    "data": {
                                        "mode": "gemini_live",
                                        "model": settings.gemini_fast_model,
                                        "citations": citations,
                                        "redactions_applied": total_redactions,
                                        "zero_retention": True,
                                    },
                                }
                                meta_emitted = True
                            emitted_any_delta = True
                            yield {"event": "delta", "data": {"text": chunk_text}}
                elif event_type == "interaction.completed":
                    interaction = getattr(event, "interaction", None)
                    raw_usage = getattr(interaction, "usage", None)
                    if raw_usage is not None:
                        usage = {
                            "total_tokens": getattr(raw_usage, "total_tokens", None),
                            "total_input_tokens": getattr(raw_usage, "total_input_tokens", None),
                            "total_output_tokens": getattr(raw_usage, "total_output_tokens", None),
                        }

            if emitted_any_delta:
                yield {
                    "event": "done",
                    "data": {
                        "mode": "gemini_live",
                        "model": settings.gemini_fast_model,
                        "usage": usage,
                    },
                }
                return
        except Exception as exc:
            logger.info("Gemini Policy Co-Pilot fallback triggered: %s", exc)
            if emitted_any_delta:
                yield {
                    "event": "done",
                    "data": {
                        "mode": "gemini_live",
                        "model": settings.gemini_fast_model,
                        "usage": {},
                    },
                }
                return

    # Deterministic local Hybrid-RAG clause fallback
    fallback_text = _build_deterministic_fallback_answer(
        question=question_redaction.redacted_text,
        citations=citations,
        audit_summary=audit_summary,
        language=language,
    )
    yield {
        "event": "meta",
        "data": {
            "mode": "local_clause_matcher",
            "model": "deterministic_hybrid_rag",
            "citations": citations,
            "redactions_applied": total_redactions,
            "zero_retention": True,
        },
    }
    chunk_size = 90
    for idx in range(0, len(fallback_text), chunk_size):
        yield {"event": "delta", "data": {"text": fallback_text[idx : idx + chunk_size]}}
    yield {
        "event": "done",
        "data": {
            "mode": "local_clause_matcher",
            "model": "deterministic_hybrid_rag",
            "usage": {},
        },
    }


def ask_policy_copilot(
    *,
    policy_text: str,
    question: str,
    history: list[dict[str, str]] | None = None,
    language: str = "en",
    category_hint: str = "auto",
    audit_summary: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Unary helper collecting streamed copilot events into a single JSON response."""
    meta: dict[str, Any] = {
        "mode": "local_clause_matcher",
        "model": "deterministic_hybrid_rag",
        "citations": [],
        "redactions_applied": 0,
        "zero_retention": True,
    }
    usage: dict[str, Any] = {}
    chunks: list[str] = []

    for ev in stream_policy_copilot_events(
        policy_text=policy_text,
        question=question,
        history=history,
        language=language,
        category_hint=category_hint,
        audit_summary=audit_summary,
    ):
        ev_type = ev["event"]
        data = ev["data"]
        if ev_type == "meta":
            meta = data
        elif ev_type == "delta":
            chunks.append(str(data.get("text", "")))
        elif ev_type == "done":
            usage = data.get("usage") or {}

    return {
        "answer": "".join(chunks).strip(),
        "mode": meta["mode"],
        "model": meta["model"],
        "citations": meta["citations"],
        "redactions_applied": meta["redactions_applied"],
        "zero_retention": meta["zero_retention"],
        "usage": usage,
    }
