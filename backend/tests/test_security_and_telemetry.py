"""Exhaustive Security, Zero-PII Telemetry, Official Redirect, and Decision-Gate Tests."""

from __future__ import annotations

import json
import logging
import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.analytics.telemetry import PrivacyFirstTelemetryStore  # noqa: E402
from app.domain.models import BasePolicySpec  # noqa: E402
from app.engines.decision_engine import build_final_decision_dossier  # noqa: E402
from app.engines.policy_auditor import benchmark_existing_policy_cost  # noqa: E402
from app.engines.policy_recommender import recommend_policies  # noqa: E402
from app.integrations.lakehouse_repo import get_lakehouse_repo  # noqa: E402
from app.security.hardening import (  # noqa: E402
    DailySaltedRateLimiter,
    PIISafeLogFilter,
    validate_pdf_upload,
)
from app.security.official_urls import (  # noqa: E402
    OFFICIAL_INSURER_DOMAINS,
    assert_safe_official_url,
    get_verified_official_url,
)
from app.security.turnstile import verify_turnstile_token  # noqa: E402


class TestSecurityAndOfficialRedirects(unittest.TestCase):
    def test_all_170_plans_and_58_insurers_have_zero_tracking_official_url(self) -> None:
        repo = get_lakehouse_repo()
        insurers = {i["insurer_id"] for i in repo.list_insurers()}
        self.assertEqual(len(insurers), 58)

        plans = repo.list_plans()
        self.assertEqual(len(plans), 170)

        for ins_id in insurers:
            self.assertIn(ins_id, OFFICIAL_INSURER_DOMAINS)

        for plan in plans:
            self.assertIn(plan["insurer_id"], insurers)
            self.assertIn(plan["insurer_id"], OFFICIAL_INSURER_DOMAINS)
            url_info = get_verified_official_url(plan["insurer_id"], plan["category"])
            self.assertTrue(url_info["zero_data_transfer_verified"])
            self.assertEqual(url_info["referrer_policy"], "no-referrer")
            self.assertNotIn("?", str(url_info["official_url"]))
            self.assertNotIn("utm_", str(url_info["official_url"]))

    def test_open_redirect_and_tracking_urls_strictly_blocked(self) -> None:
        with self.assertRaises(ValueError):
            assert_safe_official_url("https://evil-scam-site.com/hdfc")
        with self.assertRaises(ValueError):
            assert_safe_official_url("http://www.hdfcergo.com/health-insurance")
        with self.assertRaises(ValueError):
            assert_safe_official_url("https://www.hdfcergo.com/health-insurance?utm_source=aff")

    def test_pdf_magic_byte_and_active_javascript_validator(self) -> None:
        validate_pdf_upload("policy.pdf", b"%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n", 1024 * 1024)

        with self.assertRaises(ValueError):
            validate_pdf_upload("fake.pdf", b"<html>not a pdf</html>", 1024 * 1024)

        with self.assertRaises(ValueError):
            validate_pdf_upload("evil.pdf", b"%PDF-1.7\n<< /JavaScript (app.alert(1)) >>", 1024 * 1024)

        with self.assertRaises(ValueError):
            validate_pdf_upload("doc.docx", b"%PDF-1.7\nvalid bytes", 1024 * 1024)

        with self.assertRaises(ValueError):
            validate_pdf_upload("huge.pdf", b"%PDF-1.7\n" + b"A" * 2000, 1000)

    def test_daily_salted_rate_limiter_and_pii_log_filter(self) -> None:
        rl = DailySaltedRateLimiter(max_requests=3, window_seconds=60)
        for expected_rem in (2, 1, 0):
            allowed, rem = rl.check_allowed("103.42.55.10", "Mozilla/5.0")
            self.assertTrue(allowed)
            self.assertEqual(rem, expected_rem)
        allowed, rem = rl.check_allowed("103.42.55.10", "Mozilla/5.0")
        self.assertFalse(allowed)
        self.assertEqual(rem, 0)

        # Ensure PII log filter strips PAN, Aadhaar, and phone
        flt = PIISafeLogFilter()
        rec = logging.LogRecord(
            name="test",
            level=logging.INFO,
            pathname=__file__,
            lineno=1,
            msg="Debug PAN ABCDE1234F phone +91 9845012345 aadhaar 4521 8890 1234",
            args=(),
            exc_info=None,
        )
        flt.filter(rec)
        self.assertNotIn("ABCDE1234F", rec.msg)
        self.assertNotIn("9845012345", rec.msg)
        self.assertNotIn("4521 8890 1234", rec.msg)

    def test_cloudflare_turnstile_verifier_unconfigured_and_enforced_modes(self) -> None:
        from unittest.mock import MagicMock, patch

        # 1. Unconfigured secret -> gracefully passes (local dev / CI / pre-setup)
        ok, reason = verify_turnstile_token(None, secret_key="")
        self.assertTrue(ok)
        self.assertEqual(reason, "turnstile_not_configured")

        # 2. Enforced secret + missing token -> rejected cleanly
        ok, reason = verify_turnstile_token("", secret_key="0x4AAAAAA_test_secret")
        self.assertFalse(ok)
        self.assertIn("Cloudflare", reason)

        # 3. Enforced secret + Cloudflare siteverify returns success=True -> verified
        fake_ok_resp = MagicMock()
        fake_ok_resp.read.return_value = json.dumps({"success": True}).encode("utf-8")
        fake_ok_resp.__enter__.return_value = fake_ok_resp
        with patch("urllib.request.urlopen", return_value=fake_ok_resp):
            ok, reason = verify_turnstile_token(
                "valid_cf_token_123",
                remote_ip="103.42.55.10",
                secret_key="0x4AAAAAA_test_secret",
            )
            self.assertTrue(ok)
            self.assertEqual(reason, "verified")

        # 4. Enforced secret + Cloudflare siteverify returns success=False -> rejected
        fake_bad_resp = MagicMock()
        fake_bad_resp.read.return_value = json.dumps(
            {"success": False, "error-codes": ["invalid-input-response"]}
        ).encode("utf-8")
        fake_bad_resp.__enter__.return_value = fake_bad_resp
        with patch("urllib.request.urlopen", return_value=fake_bad_resp):
            ok, reason = verify_turnstile_token(
                "expired_or_bot_token",
                secret_key="0x4AAAAAA_test_secret",
            )
            self.assertFalse(ok)
            self.assertIn("failed", reason.lower())


class TestTelemetryReviewsAndDecisionGate(unittest.TestCase):
    def test_dpdp_safe_cookie_less_telemetry_never_stores_raw_ip(self) -> None:
        store = PrivacyFirstTelemetryStore(":memory:")
        ip1 = "103.42.55.10"
        ip2 = "103.42.55.99"

        store.record_visit_and_event(
            client_ip=ip1, user_agent="Chrome", event_type="policy_audit", tool_name="audit_text",
            category="health", latency_ms=14.2, traps_found=2, savings_flagged_inr=120000.0,
        )
        store.record_visit_and_event(
            client_ip=ip1, user_agent="Chrome", event_type="recommendation", tool_name="recommend_health",
            category="health", latency_ms=8.5,
        )
        store.record_visit_and_event(
            client_ip=ip2, user_agent="Firefox", event_type="decision_confirm", tool_name="decision_confirm",
            category="motor", latency_ms=5.0,
        )

        # Verify raw IP never exists in SQLite
        raw_dump = json.dumps(store.get_operator_analytics())
        self.assertNotIn(ip1, raw_dump)
        self.assertNotIn(ip2, raw_dump)

        pub = store.get_public_trust_stats(insurers_indexed=26, plans_indexed=64, court_rulings_indexed=7)
        self.assertEqual(pub["live_usage_counters"]["unique_visitors_today"], 2)
        self.assertEqual(pub["live_usage_counters"]["policies_audited"], 1)
        self.assertEqual(pub["live_usage_counters"]["hidden_traps_flagged"], 2)
        self.assertEqual(pub["live_usage_counters"]["potential_oop_risk_flagged_inr"], 120000.0)
        self.assertEqual(pub["privacy_pledge"]["tracking_cookies_used"], 0)

        # Verify review PII scrubbing
        rev = store.add_review(
            display_alias="Karthik",
            role_label="Engineer",
            category="health",
            rating=5,
            comment="Saved me from a room rent trap! Call me at +91 9845012345 or k@example.com",
        )
        self.assertNotIn("9845012345", rev["comment"])
        self.assertNotIn("k@example.com", rev["comment"])
        self.assertIn("[REDACTED_PHONE]", rev["comment"])

        # Verify Databricks aggregate JSONL export
        with tempfile.TemporaryDirectory() as tmp:
            out_file = Path(tmp) / "telemetry.jsonl"
            count = store.export_aggregate_for_databricks(out_file)
            self.assertEqual(count, 3)
            exported_text = out_file.read_text(encoding="utf-8")
            self.assertNotIn(ip1, exported_text)
            self.assertIn("audit_text", exported_text)

    def test_deliberate_confirmation_gate_and_all_6_categories_return_10_distinct_insurers(self) -> None:
        category_payloads = [
            {"category": "health", "age": 30, "annual_budget_inr": 18000, "top_n": 10},
            {"category": "motor", "vehicle_type": "car", "idv_inr": 700000, "annual_budget_inr": 25000, "top_n": 10},
            {"category": "term_life", "age": 30, "annual_income_inr": 1200000, "annual_budget_inr": 18000, "top_n": 10},
            {"category": "home", "ownership": "owner", "rebuild_value_inr": 5000000, "contents_value_inr": 1000000, "annual_budget_inr": 6000, "top_n": 10},
            {"category": "travel", "destination_region": "schengen_europe", "trip_days": 10, "traveller_age": 30, "annual_budget_inr": 3500, "top_n": 10},
            {"category": "jewellery", "jewellery_value_inr": 600000, "worn_outside_home": True, "annual_budget_inr": 8000, "top_n": 10},
        ]
        for payload in category_payloads:
            res = recommend_policies(payload)
            self.assertEqual(
                res["total_distinct_insurers_ranked"],
                10,
                f"Expected 10 distinct insurers for {payload['category']}",
            )
            ins_ids = [r["insurer_id"] for r in res["recommendations"]]
            self.assertEqual(len(set(ins_ids)), 10)
            self.assertGreaterEqual(len(res["relevant_court_rulings"]), 1)

        dossier = build_final_decision_dossier(
            confirmed_plan_id="hdfc_ergo_optima_secure",
            compared_plan_ids=["icici_lombard_elevate", "niva_bupa_reassure_2"],
            anonymous_goal_summary="Zero room-rent cap metro health cover",
            estimated_budget_inr=18000,
        )
        self.assertEqual(dossier["confirmation_status"], "USER_CONFIRMED_READY_FOR_SAFE_HANDOFF")
        self.assertEqual(dossier["privacy_certificate"]["bytes_sent_to_insurer"], 0)
        self.assertEqual(dossier["safe_official_redirect"]["verified_domain"], "www.hdfcergo.com")
        self.assertEqual(
            len(dossier["decision_sheet_pdf_3page"]["page_1_confirmed_choice_and_alternatives"]["compared_alternatives"]),
            2,
        )

    def test_overpriced_existing_policy_benchmark_and_guides(self) -> None:
        overpriced_health = BasePolicySpec(
            category="health", sum_insured_inr=1000000, annual_premium_inr=24000
        )
        chk = benchmark_existing_policy_cost(overpriced_health, user_age=30)
        self.assertEqual(chk["status"], "OVERPAYING")
        self.assertGreater(chk["estimated_annual_savings_inr"], 5000)

        repo = get_lakehouse_repo()
        self.assertGreaterEqual(len(repo.list_court_rulings()), 20)
        self.assertEqual(len(repo.list_process_guides()), 7)
        self.assertIsNotNone(repo.get_process_guide("health-portability-45-day-rule"))


if __name__ == "__main__":
    unittest.main()
