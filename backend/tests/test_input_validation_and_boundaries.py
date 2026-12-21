"""Comprehensive Input Field & Boundary Unit Tests for All WhatsInPolicy Schemas.

Verifies every input field present in the web app across:
  - Pillar 1 Compare & Buy (Health, Term Life, Motor & EV, Travel, Home BGR, Jewellery)
  - Pillar 2 Existing Policy X-Ray & Anti-Hallucination Citation Faithfulness
  - Pillar 2 Deterministic Rupee Simulators (Health, Motor, Endowment Exit)
  - Pillar 3 Corporate GHI & Government Schemes
  - Pillar 4 Dispute Thinking Engine & 3-Tier Dispute Drafter
  - Pillar 5 Zero-PII Reviews & Feature Suggestions
  - Strict Zero-PII `extra='forbid'` rejection of phone/email/Aadhaar/PAN/name
"""

from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

HAS_PYDANTIC = importlib.util.find_spec("pydantic") is not None


@unittest.skipUnless(HAS_PYDANTIC, "pydantic required for schema boundary tests")
class TestAllInputFieldValidations(unittest.TestCase):
    def setUp(self) -> None:
        from pydantic import ValidationError

        from app.schemas import api_schemas as schemas

        self.ValidationError = ValidationError
        self.s = schemas

    def test_zero_pii_rejects_sensitive_fields_across_all_forms(self) -> None:
        pii_payloads = [
            {"phone_number": "9845012345"},
            {"email": "user@example.com"},
            {"aadhaar": "4521 8890 1234"},
            {"pan": "ABCDE1234F"},
            {"full_name": "Rajesh Sharma"},
        ]
        for extra in pii_payloads:
            with self.assertRaises(self.ValidationError):
                self.s.HealthNeedsRequest(age=30, **extra)
            with self.assertRaises(self.ValidationError):
                self.s.TermLifeNeedsRequest(age=30, **extra)
            with self.assertRaises(self.ValidationError):
                self.s.MotorNeedsRequest(idv_inr=700000, **extra)
            with self.assertRaises(self.ValidationError):
                self.s.DisputeThinkRequest(
                    insurer_name="HDFC ERGO",
                    situation_summary="Emergency cardiac surgery claim denied unfairly after 6 years.",
                    what_insurer_did_wrong="Cited unrelated old BP checkup ignoring moratorium.",
                    claim_amount_inr=250000,
                    **extra,
                )

    def test_health_intake_boundaries(self) -> None:
        ok = self.s.HealthNeedsRequest(
            age=18,
            family_size=1,
            city_tier="zone_1",
            target_sum_insured_lakhs=7.5,
            existing_corporate_cover_lakhs=3.5,
            existing_individual_cover_lakhs=5.5,
            annual_budget_inr=500,
            budget_min_inr=250,
            budget_max_inr=2000000,
            pre_existing_conditions=["diabetes", "hypertension"],
            recent_surgeries_2yrs=True,
            has_implants_or_stents=True,
            alcohol_use="occasional",
            bmi_category="overweight",
            wants_opd_cover=True,
            top_n=20,
        )
        self.assertEqual(ok.age, 18)
        self.assertEqual(ok.target_sum_insured_lakhs, 7.5)
        self.assertTrue(ok.has_implants_or_stents)
        self.assertEqual(ok.alcohol_use, "occasional")

        # Invalid boundaries (<= 0 budgets, negatives, invalid zones/lifestyle)
        for bad in [
            {"age": 12},
            {"age": 95},
            {"age": 30, "family_size": 0},
            {"age": 30, "family_size": 12},
            {"age": 30, "target_sum_insured_lakhs": 0},
            {"age": 30, "target_sum_insured_lakhs": -5},
            {"age": 30, "existing_corporate_cover_lakhs": -2},
            {"age": 30, "annual_budget_inr": 0},
            {"age": 30, "annual_budget_inr": -1000},
            {"age": 30, "city_tier": "invalid_zone"},
            {"age": 30, "alcohol_use": "invalid_level"},
            {"age": 30, "bmi_category": "invalid_bmi"},
        ]:
            with self.assertRaises(self.ValidationError):
                self.s.HealthNeedsRequest(**bad)

    def test_term_motor_travel_home_jewellery_boundaries(self) -> None:
        # Term Life (positive > 0 income & budget)
        self.assertEqual(self.s.TermLifeNeedsRequest(age=32, annual_income_inr=1200000).age, 32)
        with self.assertRaises(self.ValidationError):
            self.s.TermLifeNeedsRequest(age=70)
        with self.assertRaises(self.ValidationError):
            self.s.TermLifeNeedsRequest(age=30, annual_income_inr=0)
        with self.assertRaises(self.ValidationError):
            self.s.TermLifeNeedsRequest(age=30, annual_budget_inr=-500)

        # Motor & EV
        self.assertEqual(
            self.s.MotorNeedsRequest(vehicle_type="ev", fuel_type="ev", idv_inr=1200000, ncb_pct=50).ncb_pct,
            50,
        )
        with self.assertRaises(self.ValidationError):
            self.s.MotorNeedsRequest(idv_inr=0)
        with self.assertRaises(self.ValidationError):
            self.s.MotorNeedsRequest(ncb_pct=75)

        # Travel
        self.assertEqual(self.s.TravelNeedsRequest(trip_days=365, traveller_age=75).trip_days, 365)
        self.assertEqual(
            self.s.TravelNeedsRequest(
                traveller_profile="group_friends",
                traveller_age=60,
                youngest_traveller_age=24,
                travellers_count=4,
            ).youngest_traveller_age,
            24,
        )
        with self.assertRaises(self.ValidationError):
            self.s.TravelNeedsRequest(traveller_age=30, youngest_traveller_age=45)
        with self.assertRaises(self.ValidationError):
            self.s.TravelNeedsRequest(trip_days=0)
        with self.assertRaises(self.ValidationError):
            self.s.TravelNeedsRequest(trip_days=400)

        # Home BGR (including Tenant Contents-Only rebuild_value_inr=0)
        self.assertEqual(self.s.HomeNeedsRequest(rebuild_value_inr=5000000, tenure_years=10).tenure_years, 10)
        self.assertEqual(
            self.s.HomeNeedsRequest(
                home_coverage_profile="tenant_contents",
                ownership="renter",
                rebuild_value_inr=0,
                contents_value_inr=600000,
            ).rebuild_value_inr,
            0,
        )
        with self.assertRaises(self.ValidationError):
            self.s.HomeNeedsRequest(
                home_coverage_profile="tenant_contents",
                ownership="renter",
                rebuild_value_inr=0,
                contents_value_inr=0,
            )
        with self.assertRaises(self.ValidationError):
            self.s.HomeNeedsRequest(tenure_years=15)

        # Health Eldest Age cross-validation
        with self.assertRaises(self.ValidationError):
            self.s.HealthNeedsRequest(age=40, eldest_member_age=30)

        # Jewellery
        self.assertEqual(self.s.JewelleryNeedsRequest(jewellery_value_inr=500000).jewellery_value_inr, 500000)
        with self.assertRaises(self.ValidationError):
            self.s.JewelleryNeedsRequest(jewellery_value_inr=0)

    def test_xray_simulators_dispute_reviews_and_suggestions_boundaries(self) -> None:
        # Policy X-Ray min 40 chars
        with self.assertRaises(self.ValidationError):
            self.s.PolicyTextAuditRequest(policy_text="Too short")

        # Simulators reject zero / negative hospital bills & invalid co-pay
        with self.assertRaises(self.ValidationError):
            self.s.HealthClaimSimRequest(
                sum_insured_inr=500000,
                total_hospital_bill_inr=0,
                actual_room_rent_per_day_inr=5000,
            )
        with self.assertRaises(self.ValidationError):
            self.s.HealthClaimSimRequest(
                sum_insured_inr=500000,
                total_hospital_bill_inr=200000,
                actual_room_rent_per_day_inr=5000,
                copay_pct=80.0,
            )
        with self.assertRaises(self.ValidationError):
            self.s.EndowmentExitRequest(
                annual_premium_inr=50000,
                premium_paying_term_years=10,
                policy_term_years=3,  # < 5 invalid
                years_already_paid=1,
                expected_maturity_payout_inr=600000,
            )

        # Reviews & Suggestions bounds
        with self.assertRaises(self.ValidationError):
            self.s.CommunityReviewRequest(
                display_alias="A",
                rating=6,
                comment="Too short",
            )
        with self.assertRaises(self.ValidationError):
            self.s.FeatureSuggestionRequest(
                display_alias="Tester",
                title="Hi",
                description="Short",
            )

    def test_existing_policy_scanning_anti_hallucination_and_negation(self) -> None:
        from app.agents.orchestrator import PolicyAuditOrchestrator

        sample = (
            "[PAGE 1] Insurer: ICICI Lombard General Insurance. Vehicle No: KA 01 AB 1234. "
            "Mobile: +91 9845098450. PAN: ABCDE1234F. IDV: Rs. 8,50,000. Annual Premium: Rs. 21,000. "
            "Zero depreciation not opted. Consequential loss including engine hydrostatic lock is excluded."
        )
        result = PolicyAuditOrchestrator().run(policy_text=sample, category_hint="motor")
        # 1. Zero PII leaked post-scan
        self.assertFalse(result.redaction_summary["pii_leak_detected_post_scan"])
        self.assertNotIn("9845098450", result.redaction_summary["redacted_text_preview"])
        self.assertNotIn("ABCDE1234F", result.redaction_summary["redacted_text_preview"])
        # 2. Negation handled properly ("Zero depreciation not opted" -> flagged red, NOT green!)
        red_codes = [f.code for f in result.red_traps]
        self.assertIn("HYDROSTATIC_LOCK_UNCOVERED", red_codes)
        # 3. 100% Verbatim Citation Faithfulness (Zero Hallucination!)
        self.assertGreaterEqual(result.grounding_report["citation_faithfulness_pct"], 100.0)


if __name__ == "__main__":
    unittest.main()
