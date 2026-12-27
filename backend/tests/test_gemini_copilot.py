"""Automated Tests for Gemini Interactions API Policy Co-Pilot & Structured Clause Enrichment.

Verifies:
  1. Modern non-deprecated Gemini model defaults (`gemini-helium`, `gemini-4-neon`).
  2. Strict Zero-PII enforcement (`extra="forbid"` rejects phone/email at HTTP boundary).
  3. Defense-in-depth Indian PII scrubbing before any Gemini Interactions API call.
  4. Zero-retention (`store=False`), stateless multi-turn `steps`, and `step.delta` SSE streaming.
  5. Grounded structured JSON enrichment via `client.interactions.create` (`response_format`).
  6. Graceful zero-crash deterministic fallback (EN + HI) when `GEMINI_API_KEY` is unset.
"""

from __future__ import annotations

import importlib.util
import json
import sys
import types
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import Settings  # noqa: E402
from app.engines.policy_copilot import (  # noqa: E402
    ask_policy_copilot,
    build_stateless_interaction_steps,
)
from app.ingestion.clause_parser import parse_policy_document  # noqa: E402
from app.ingestion.pdf_extractor import extract_pages_from_text  # noqa: E402

HAS_FASTAPI = (
    importlib.util.find_spec("fastapi") is not None
    and importlib.util.find_spec("httpx") is not None
)

SAMPLE_POLICY = (
    "Insurer: Star Health. Plan: Family Health Optima. Sum Insured Rs. 5,00,000. "
    "Room rent is capped at 1% of Sum Insured per day (Rs. 5,000/day). "
    "Choosing a higher room triggers proportionate deduction on surgeon and OT fees. "
    "Mandatory co-pay 20% applies on all claims. Consumables are excluded from coverage. "
    "Pre-existing disease waiting period is 36 months."
)


class TestGeminiInteractionsFeatures(unittest.TestCase):
    def test_default_models_use_current_gemini_lineup(self) -> None:
        with patch.dict("os.environ", {}, clear=False):
            fresh = Settings()
        self.assertEqual(fresh.gemini_fast_model, "gemini-helium")
        self.assertEqual(fresh.gemini_pro_model, "gemini-4-neon")
        self.assertNotIn("2.5", fresh.gemini_fast_model)
        self.assertNotIn("2.5", fresh.gemini_pro_model)

    def test_stateless_steps_preserve_multi_turn_history(self) -> None:
        steps = build_stateless_interaction_steps(
            scrubbed_policy_text=SAMPLE_POLICY,
            citations=[{"page_number": 1, "excerpt": "Room rent is capped at 1% of Sum Insured"}],
            audit_summary={"transparency_score": 42, "red_traps": ["1% Room Rent Cap"]},
            scrubbed_history=[
                {"role": "user", "text": "Is room rent capped?"},
                {"role": "assistant", "text": "Yes, Page 1 caps room rent at 1% of Sum Insured."},
            ],
            scrubbed_question="What about co-pay?",
        )
        self.assertEqual(len(steps), 3)
        self.assertEqual(steps[0]["type"], "user_input")
        self.assertEqual(steps[1]["type"], "model_output")
        self.assertEqual(steps[2]["type"], "user_input")
        self.assertIn("What about co-pay?", steps[2]["content"][0]["text"])

    def test_copilot_deterministic_fallback_en_and_hi(self) -> None:
        with patch("app.engines.policy_copilot.settings", Settings(gemini_api_key="")):
            res_en = ask_policy_copilot(
                policy_text=SAMPLE_POLICY,
                question="Is room rent capped on this policy?",
                language="en",
                audit_summary={"transparency_score": 45, "red_traps": ["1% Room Rent Cap"]},
            )
            self.assertEqual(res_en["mode"], "local_clause_matcher")
            self.assertTrue(res_en["zero_retention"])
            self.assertGreaterEqual(len(res_en["citations"]), 1)
            self.assertIn("Page 1", res_en["answer"])

            res_hi = ask_policy_copilot(
                policy_text=SAMPLE_POLICY,
                question="रूम रेंट और को-पे क्या है?",
                language="hi",
            )
            self.assertEqual(res_hi["mode"], "local_clause_matcher")
            self.assertIn("पेज", res_hi["answer"])

    def test_copilot_streams_via_gemini_interactions_api_with_store_false_and_pii_scrubbing(self) -> None:
        captured_kwargs: dict[str, object] = {}

        class _FakeInteractions:
            def create(self, **kwargs):
                captured_kwargs.update(kwargs)
                return iter(
                    [
                        SimpleNamespace(event_type="interaction.created"),
                        SimpleNamespace(
                            event_type="step.delta",
                            delta=SimpleNamespace(type="text", text="Page 1 caps room rent at 1% "),
                        ),
                        SimpleNamespace(
                            event_type="step.delta",
                            delta=SimpleNamespace(type="text", text="and applies a 20% mandatory co-pay."),
                        ),
                        SimpleNamespace(
                            event_type="interaction.completed",
                            interaction=SimpleNamespace(
                                usage=SimpleNamespace(
                                    total_tokens=142,
                                    total_input_tokens=110,
                                    total_output_tokens=32,
                                )
                            ),
                        ),
                    ]
                )

        class _FakeClient:
            def __init__(self, api_key: str, http_options: dict | None = None) -> None:
                self.api_key = api_key
                self.http_options = http_options
                self.interactions = _FakeInteractions()

        fake_genai_mod = types.ModuleType("google.genai")
        fake_genai_mod.Client = _FakeClient  # type: ignore[attr-defined]
        fake_google_mod = types.ModuleType("google")
        fake_google_mod.genai = fake_genai_mod  # type: ignore[attr-defined]

        pii_policy = (
            "Insured Mobile: +91 9845012345 PAN: ABCDE1234F Aadhaar: 4521 8890 1234. "
            + SAMPLE_POLICY
        )

        fake_settings = Settings(gemini_api_key="test-key", gemini_fast_model="gemini-helium")
        with (
            patch("app.engines.policy_copilot.settings", fake_settings),
            patch.dict(sys.modules, {"google": fake_google_mod, "google.genai": fake_genai_mod}),
        ):
            res = ask_policy_copilot(
                policy_text=pii_policy,
                question="What is my room rent limit and co-pay?",
                language="en",
            )

        self.assertEqual(res["mode"], "gemini_live")
        self.assertEqual(res["model"], "gemini-helium")
        self.assertTrue(res["zero_retention"])
        self.assertGreaterEqual(res["redactions_applied"], 3)
        self.assertEqual(res["answer"], "Page 1 caps room rent at 1% and applies a 20% mandatory co-pay.")
        self.assertEqual(res["usage"]["total_tokens"], 142)

        # Verify Interactions API contract: store=False, stream=True, gemini-helium, zero PII sent
        self.assertEqual(captured_kwargs["model"], "gemini-helium")
        self.assertIs(captured_kwargs["store"], False)
        self.assertIs(captured_kwargs["stream"], True)
        serialized_input = json.dumps(captured_kwargs["input"])
        self.assertNotIn("9845012345", serialized_input)
        self.assertNotIn("ABCDE1234F", serialized_input)
        self.assertNotIn("4521 8890 1234", serialized_input)

    def test_clause_parser_enrichment_uses_interactions_api_and_rejects_hallucinations(self) -> None:
        captured_kwargs: dict[str, object] = {}

        class _FakeInteractions:
            def create(self, **kwargs):
                captured_kwargs.update(kwargs)
                payload = {
                    "plan_name": "Family Health Optima",
                    "insurer_name": "Star Health",
                    "uin": None,
                    "sum_insured_inr": 500000,
                    "annual_premium_inr": None,
                    "hidden_exclusions": [
                        {
                            "title": "Consumables Excluded",
                            "plain_english": "Non-medical hospital items are paid out of pocket.",
                            "verbatim_quote": "Consumables are excluded from coverage.",
                        },
                        {
                            "title": "Hallucinated Dental Sublimit",
                            "plain_english": "Invented clause not in document.",
                            "verbatim_quote": "Dental root canal capped at Rs. 2,500 per year.",
                        },
                    ],
                }
                return SimpleNamespace(output_text=json.dumps(payload))

        class _FakeClient:
            def __init__(self, api_key: str, http_options: dict | None = None) -> None:
                self.interactions = _FakeInteractions()

        fake_genai_mod = types.ModuleType("google.genai")
        fake_genai_mod.Client = _FakeClient  # type: ignore[attr-defined]
        fake_google_mod = types.ModuleType("google")
        fake_google_mod.genai = fake_genai_mod  # type: ignore[attr-defined]

        doc = extract_pages_from_text(SAMPLE_POLICY)
        fake_settings = Settings(gemini_api_key="test-key", gemini_fast_model="gemini-helium")

        with (
            patch("app.ingestion.clause_parser.settings", fake_settings),
            patch.dict(sys.modules, {"google": fake_google_mod, "google.genai": fake_genai_mod}),
        ):
            spec = parse_policy_document(doc, category_hint="health")

        self.assertEqual(captured_kwargs["model"], "gemini-helium")
        self.assertIs(captured_kwargs["store"], False)
        self.assertEqual(captured_kwargs["response_format"]["mime_type"], "application/json")  # type: ignore[index]
        self.assertEqual(spec.extraction_mode, "gemini_grounded+gemini-helium")
        # Grounded quote kept, hallucinated quote rejected
        self.assertEqual(len(spec.raw_exclusions_found), 1)
        self.assertIn("Consumables Excluded", spec.raw_exclusions_found[0])


@unittest.skipUnless(HAS_FASTAPI, "Install fastapi + httpx to run HTTP endpoint tests")
class TestPolicyCopilotHTTP(unittest.TestCase):
    def setUp(self) -> None:
        from fastapi.testclient import TestClient  # type: ignore[import-not-found]

        from app.main import app

        self.client = TestClient(app)

    def test_zero_pii_blocks_extra_phone_number_field(self) -> None:
        resp = self.client.post(
            "/api/v1/audit/ask",
            json={
                "policy_text": SAMPLE_POLICY,
                "question": "Is room rent capped?",
                "phone_number": "9845012345",
            },
        )
        self.assertEqual(resp.status_code, 422)

    def test_audit_ask_and_sse_stream_endpoints(self) -> None:
        unary = self.client.post(
            "/api/v1/audit/ask",
            json={
                "policy_text": SAMPLE_POLICY,
                "question": "What happens if I choose a private room?",
                "language": "en",
                "category_hint": "health",
            },
        )
        self.assertEqual(unary.status_code, 200)
        body = unary.json()
        self.assertTrue(body["zero_retention"])
        self.assertTrue(len(body["answer"]) > 20)

        stream_resp = self.client.post(
            "/api/v1/audit/ask/stream",
            json={
                "policy_text": SAMPLE_POLICY,
                "question": "Is mandatory co-pay applicable?",
                "language": "en",
                "category_hint": "health",
            },
        )
        self.assertEqual(stream_resp.status_code, 200)
        self.assertIn("text/event-stream", stream_resp.headers.get("content-type", ""))
        self.assertIn("event: meta", stream_resp.text)
        self.assertIn("event: delta", stream_resp.text)
        self.assertIn("event: done", stream_resp.text)

    def test_health_reports_gemini_copilot_model(self) -> None:
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["gemini_copilot_model"], "gemini-helium")
        self.assertIn("gemini_copilot_live", data)


if __name__ == "__main__":
    unittest.main()
