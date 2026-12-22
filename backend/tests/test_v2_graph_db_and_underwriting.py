"""Tests for WhatsInPolicy v2: Local SQLite/FTS5/Vector DB, Knowledge Graph GraphRAG,
Expanded Rulings & Schemes, Live Empty Reviews/Suggestions, and C3 IRDAI Underwriting Intake.
"""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.analytics.telemetry import PrivacyFirstTelemetryStore  # noqa: E402
from app.db.local_store import WhatsInPolicyDatabase  # noqa: E402
from app.engines.policy_recommender import recommend_policies  # noqa: E402
from app.integrations.lakehouse_repo import LakehouseRepository  # noqa: E402


class TestV2DatabaseKnowledgeGraphAndUnderwriting(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "test_whatsinpolicy.db"
        self.db = WhatsInPolicyDatabase(self.db_path)
        self.repo = LakehouseRepository(db=self.db)

    def tearDown(self) -> None:
        self.db.close()
        self._tmp.cleanup()

    def test_sqlite_fts5_vector_search_rulings_and_schemes(self) -> None:
        hot_sc = self.repo.search_court_rulings(court_filter="supreme_court", hot_only=True)
        self.assertGreaterEqual(len(hot_sc), 8)

        ped_hits = self.repo.search_court_rulings(query="pre-existing diabetes rejection contra proferentem")
        self.assertGreaterEqual(len(ped_hits), 2)
        self.assertEqual(ped_hits[0]["ruling_id"], "manmohan_nanda_2021")

        ka_schemes = self.repo.search_govt_schemes(scheme_group="state_govt", state_code="KA")
        self.assertGreaterEqual(len(ka_schemes), 2)
        self.assertTrue(any("Arogya Karnataka" in s["name"] for s in ka_schemes))
        self.assertTrue(any("Jyothi Sanjeevini" in s["name"] for s in ka_schemes))

        post_schemes = self.repo.search_govt_schemes(scheme_group="india_post")
        self.assertGreaterEqual(len(post_schemes), 4)

        lic_schemes = self.repo.search_govt_schemes(scheme_group="lic_public")
        self.assertGreaterEqual(len(lic_schemes), 4)

    def test_knowledge_graph_and_dispute_thinking_engine(self) -> None:
        kg = self.repo.get_knowledge_graph()
        summary = kg.get_summary()
        self.assertGreaterEqual(summary["total_nodes"], 120)
        self.assertGreaterEqual(summary["total_edges"], 120)

        result = kg.run_dispute_thinking_graph(
            insurer_name="Star Health",
            policy_category="health",
            situation_summary="My father had a cardiac emergency after 6 years of continuous renewal.",
            what_insurer_did_wrong="Rejected cashless and cited non-disclosure of old BP medicine and delayed discharge by 5 hours.",
            proofs_available=["policy_copy_cis", "rejection_letter", "bills_and_records"],
            claim_amount_inr=450000,
            policy_years_continuous=6.0,
            days_since_rejection=12,
        )
        self.assertIn("MORATORIUM_BREACH", result["detected_issue_traps"])
        self.assertIn("PED_NON_DISCLOSURE", result["detected_issue_traps"])
        self.assertGreaterEqual(result["case_strength_score_0_to_100"], 75)
        self.assertGreaterEqual(len(result["matched_court_precedents"]), 2)
        self.assertEqual(len(result["fastest_zero_court_justice_path"]), 3)

    def test_clean_empty_reviews_and_suggestions_with_pii_scrubbing(self) -> None:
        store = PrivacyFirstTelemetryStore(db_path=self.db_path)
        self.assertEqual(store.list_reviews()["total_reviews"], 0)
        self.assertEqual(self.db.list_feature_suggestions()["total_suggestions"], 0)

        rev = store.add_review(
            display_alias="FirstUser",
            role_label="Bengaluru Policyholder",
            category="health",
            rating=5,
            comment="Tested everything cleanly! Phone 9845012345 should be redacted automatically.",
        )
        self.assertNotIn("9845012345", rev["comment"])
        self.assertEqual(store.list_reviews()["total_reviews"], 1)

        sug = self.db.add_feature_suggestion(
            display_alias="FirstUser",
            suggestion_type="feature",
            category="bonds_safety_haven",
            title="Add Sovereign Gold Bond & RBI Floating Rate Bond comparator",
            description="Would love a safety-haven bond safety analyzer next version.",
        )
        up = self.db.upvote_feature_suggestion(sug["id"])
        self.assertIsNotNone(up)
        self.assertEqual(up["upvotes"], 2)
        store.close()

    def test_c3_irdai_underwriting_intake_and_budget_range(self) -> None:
        res = recommend_policies(
            {
                "category": "health",
                "age": 34,
                "family_size": 3,
                "covers_seniors_60plus": False,
                "city_tier": "metro",
                "occupation_risk": "desk_salaried",
                "target_sum_insured_lakhs": 15,
                "budget_min_inr": 16000,
                "budget_max_inr": 28000,
                "pre_existing_conditions": ["diabetes"],
                "recent_surgeries_2yrs": True,
                "wants_opd_cover": True,
                "wants_consumables_cover": True,
                "existing_corporate_cover_lakhs": 5,
                "top_n": 10,
            },
            repo=self.repo,
        )
        self.assertEqual(res["total_distinct_insurers_ranked"], 10)
        self.assertEqual(res["budget_range_evaluated_inr"]["min"], 16000)
        self.assertEqual(res["budget_range_evaluated_inr"]["max"], 28000)
        self.assertGreaterEqual(len(res["underwriting_flags"]), 1)
        self.assertGreaterEqual(len(res["actuarial_guidance"]), 1)


if __name__ == "__main__":
    unittest.main()
