"""FastAPI HTTP & Zero-PII Pydantic Contract Tests.

Executes full TestClient HTTP integration tests whenever `fastapi` and `httpx`
are installed (`pip install -e ".[dev]"`). Skips gracefully in bare stdlib runs.
"""

from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

HAS_FASTAPI = (
    importlib.util.find_spec("fastapi") is not None
    and importlib.util.find_spec("httpx") is not None
)


@unittest.skipUnless(HAS_FASTAPI, "Install fastapi + httpx (`pip install -e .[dev]`) to run HTTP tests")
class TestFastAPIContracts(unittest.TestCase):
    def setUp(self) -> None:
        from fastapi.testclient import TestClient  # type: ignore[import-not-found]

        from app.main import app

        self.client = TestClient(app)

    def test_health_endpoint_and_privacy_headers(self) -> None:
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        self.assertEqual(body["status"], "healthy")
        self.assertTrue(body["zero_pii_storage"])
        self.assertIn("Zero-Login", resp.headers.get("X-WhatsInPolicy-Privacy", ""))

    def test_zero_pii_contract_blocks_phone_number_on_recommender(self) -> None:
        # Submitting `phone_number` MUST be rejected with HTTP 422 (Zero-PII Guarantee)
        resp = self.client.post(
            "/api/v1/recommend/health",
            json={
                "category": "health",
                "age": 30,
                "phone_number": "9845012345",
            },
        )
        self.assertEqual(resp.status_code, 422)

    def test_recommend_health_and_insurer_analytics_sideview(self) -> None:
        resp = self.client.post(
            "/api/v1/recommend/health",
            json={
                "category": "health",
                "age": 30,
                "family_size": 2,
                "city_tier": "metro",
                "target_sum_insured_lakhs": 10,
                "annual_budget_inr": 20000,
                "top_n": 10,
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["total_distinct_insurers_ranked"], 10)

        sideview = self.client.get("/api/v1/insurers/hdfc_ergo/analytics")
        self.assertEqual(sideview.status_code, 200)
        self.assertEqual(sideview.json()["insurer_id"], "hdfc_ergo")

        compare = self.client.get(
            "/api/v1/insurers/compare?ids=hdfc_ergo,icici_lombard,zurich_kotak_general"
        )
        self.assertEqual(compare.status_code, 200)
        self.assertEqual(compare.json()["compared_count"], 3)

    def test_audit_text_and_market_pulse(self) -> None:
        audit_resp = self.client.post(
            "/api/v1/audit/text",
            json={
                "policy_text": (
                    "Insurer: Star Health. Sum Insured Rs. 5,00,000. Room rent 1% of Sum Insured. "
                    "Mandatory co-pay 20%. Consumables are excluded."
                )
            },
        )
        self.assertEqual(audit_resp.status_code, 200)
        self.assertEqual(audit_resp.json()["overall_traffic_light"], "red")

        pulse_resp = self.client.get("/api/v1/market-pulse?category=health")
        self.assertEqual(pulse_resp.status_code, 200)
        self.assertGreaterEqual(pulse_resp.json()["total_updates"], 6)

    def test_security_headers_decision_confirm_rulings_guides_and_telemetry(self) -> None:
        resp = self.client.get("/api/v1/stats/public")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.headers.get("Referrer-Policy"), "no-referrer")
        self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")
        self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")

        confirm = self.client.post(
            "/api/v1/decision/confirm",
            json={"confirmed_plan_id": "hdfc_ergo_optima_secure"},
        )
        self.assertEqual(confirm.status_code, 200)
        self.assertTrue(confirm.json()["safe_official_redirect"]["zero_data_transfer_verified"])

        rulings = self.client.get("/api/v1/legal/rulings?category=health")
        self.assertEqual(rulings.status_code, 200)
        self.assertGreaterEqual(rulings.json()["count"], 2)

        guides = self.client.get("/api/v1/guides")
        self.assertEqual(guides.status_code, 200)
        self.assertEqual(guides.json()["count"], 7)

        travel = self.client.post(
            "/api/v1/recommend/travel",
            json={"destination_region": "schengen_europe", "trip_days": 10},
        )
        self.assertEqual(travel.status_code, 200)
        self.assertEqual(travel.json()["total_distinct_insurers_ranked"], 10)

        jewellery = self.client.post(
            "/api/v1/recommend/jewellery",
            json={"jewellery_value_inr": 600000, "worn_outside_home": True},
        )
        self.assertEqual(jewellery.status_code, 200)
        self.assertEqual(jewellery.json()["total_distinct_insurers_ranked"], 10)

    def test_production_probes_caching_and_proxy_ip_resolution(self) -> None:
        from app.main import resolve_client_ip

        # Fast liveness & readiness probes
        live = self.client.get("/healthz")
        self.assertEqual(live.status_code, 200)
        self.assertEqual(live.json()["status"], "ok")
        self.assertTrue(bool(live.headers.get("X-Request-ID")))

        ready = self.client.get("/readyz")
        self.assertEqual(ready.status_code, 200)
        self.assertEqual(ready.json()["status"], "ready")
        self.assertTrue(ready.json()["catalog_ready"])

        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertGreaterEqual(health.json()["insurers_indexed"], 58)

        # Public read-only catalog gets short edge/browser caching
        insurers = self.client.get("/api/v1/insurers")
        self.assertEqual(insurers.status_code, 200)
        self.assertIn("public, max-age=300", insurers.headers.get("Cache-Control", ""))

        # User-input POST endpoints strictly stay no-store
        audit = self.client.post(
            "/api/v1/audit/text",
            json={
                "policy_text": "Insurer: HDFC ERGO. Sum Insured Rs. 10,00,000. No room rent limit. Zero co-pay.",
                "purchase_year": 2022,
            },
        )
        self.assertEqual(audit.status_code, 200)
        self.assertEqual(audit.headers.get("Cache-Control"), "no-store, max-age=0")
        audit_body = audit.json()
        self.assertGreaterEqual(len(audit_body["complete_feature_matrix"]), 6)
        self.assertEqual(audit_body["buy_verdict_timeline"]["purchase_year"], 2022)
        self.assertEqual(audit_body["buy_verdict_timeline"]["purchase_year_source"], "user_entered")
        self.assertIn("policy_grade", audit_body["peer_comparison"])
        self.assertIn("scenario_title", audit_body["crisis_walkthrough"])

        # Proxy IP helper prefers CF-Connecting-IP and leftmost X-Forwarded-For IP
        class _DummyClient:
            host = "10.0.0.5"

        class _DummyReq:
            def __init__(self, headers: dict[str, str]) -> None:
                self.headers = headers
                self.client = _DummyClient()

        self.assertEqual(resolve_client_ip(_DummyReq({"cf-connecting-ip": "203.0.113.42"})), "203.0.113.42")
        self.assertEqual(
            resolve_client_ip(_DummyReq({"x-forwarded-for": "198.51.100.7, 10.0.0.1"})),
            "198.51.100.7",
        )
        self.assertEqual(resolve_client_ip(_DummyReq({})), "10.0.0.5")


if __name__ == "__main__":
    unittest.main()
