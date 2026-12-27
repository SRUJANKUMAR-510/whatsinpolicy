"""Comprehensive pure-Python unit & integration tests for WhatsInPolicy backend.

Compatible with both `pytest` and Python's built-in `python -m unittest`.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.agents.orchestrator import PolicyAuditOrchestrator  # noqa: E402
from app.engines.claim_simulator import simulate_health_claim  # noqa: E402
from app.engines.corporate_gov_engine import (  # noqa: E402
    analyze_corporate_ghi_gap,
    check_govt_insurance_schemes,
)
from app.engines.exit_analyzer import analyze_endowment_exit, compute_annual_irr  # noqa: E402
from app.engines.market_pulse_engine import (  # noqa: E402
    generate_dispute_escalation_dossier,
    get_market_pulse_feed,
)
from app.engines.motor_simulator import simulate_motor_claim  # noqa: E402
from app.engines.policy_recommender import (  # noqa: E402
    get_insurer_analytics_sideview,
    recommend_policies,
)
from app.ingestion.pdf_extractor import extract_pages_from_text  # noqa: E402
from app.ingestion.pii_scrubber import scrub_indian_pii  # noqa: E402
from app.integrations.lakehouse_repo import get_lakehouse_repo  # noqa: E402
from app.retrieval.hybrid_search import HybridClauseRetriever  # noqa: E402


class TestPIIScrubber(unittest.TestCase):
    def test_scrubs_all_indian_pii_entities_without_leak(self) -> None:
        raw = (
            "Name of Proposer: Aarav Mehta\n"
            "Address: 42 MG Road, Indiranagar, Bengaluru 560038\n"
            "Aadhaar: 4521 8890 1234 | PAN: ABCDE1234F\n"
            "Mobile: +91 9845012345 | Email: aarav.mehta@example.invalid\n"
            "Policy No: HDFC/2026/99887766 | Vehicle: KA 01 AB 4567 | IFSC: HDFC0001234\n"
            "Date of Birth: 14/08/1995\n"
            "Sum Insured: Rs. 15,00,000. No room rent limit.\n"
        )
        report = scrub_indian_pii(raw)
        self.assertGreaterEqual(report.total_redactions, 9)
        self.assertFalse(report.pii_leak_detected_post_scan)
        for secret in (
            "Aarav Mehta",
            "4521 8890 1234",
            "ABCDE1234F",
            "9845012345",
            "aarav.mehta@example.invalid",
            "HDFC/2026/99887766",
            "KA 01 AB 4567",
            "HDFC0001234",
            "14/08/1995",
        ):
            self.assertNotIn(secret, report.redacted_text)
        # Non-PII insurance clause must survive untouched
        self.assertIn("Sum Insured: Rs. 15,00,000", report.redacted_text)


class TestDeterministicMathEngines(unittest.TestCase):
    def test_health_room_rent_proportionate_deduction(self) -> None:
        # ₹5L SI with 1% room cap (₹5,000/day), user stays in ₹10,000/day room for 5 days, ₹4.5L bill
        res = simulate_health_claim(
            sum_insured_inr=500000,
            total_hospital_bill_inr=450000,
            days_admitted=5,
            actual_room_rent_per_day_inr=10000,
            room_rent_limit_type="pct_of_si",
            room_rent_pct_of_si=1.0,
            consumables_covered=False,
            consumables_bill_inr=45000,
            pharmacy_and_implants_inr=100000,
        )
        # Room excess: (10k - 5k)*5 = 25,000
        # Associate charges: 450k - 50k(room) - 45k(cons) - 100k(pharm) = 255,000
        # Proportionate cut on associate (50%): 127,500
        # Consumables cut: 45,000
        # Total OOP: 25,000 + 127,500 + 45,000 = 197,500; Insurer pays 252,500
        self.assertTrue(res["proportionate_deduction_triggered"])
        self.assertEqual(res["user_out_of_pocket_inr"], 197500.0)
        self.assertEqual(res["insurer_pays_inr"], 252500.0)
        self.assertEqual(res["shock_level"], "HIGH_SHOCK")

    def test_health_zero_cap_clean_claim(self) -> None:
        res = simulate_health_claim(
            sum_insured_inr=1500000,
            total_hospital_bill_inr=450000,
            days_admitted=5,
            actual_room_rent_per_day_inr=10000,
            room_rent_limit_type="no_limit",
            consumables_covered=True,
        )
        self.assertFalse(res["proportionate_deduction_triggered"])
        self.assertEqual(res["insurer_pays_inr"], 450000.0)
        self.assertEqual(res["user_out_of_pocket_inr"], 0.0)
        self.assertEqual(res["shock_level"], "CLEAN_PROTECTION")

    def test_motor_flood_hydrostatic_lock_rejection_trap(self) -> None:
        res = simulate_motor_claim(
            vehicle_type="car",
            vehicle_age_years=2.5,
            idv_inr=800000,
            total_repair_estimate_inr=280000,
            scenario="flood_hydrostatic_lock",
            engine_hydrostatic_protect=False,
        )
        self.assertEqual(res["insurer_pays_inr"], 0.0)
        self.assertEqual(res["user_out_of_pocket_inr"], 280000.0)
        self.assertEqual(res["shock_level"], "TOTAL_REJECTION_TRAP")

    def test_motor_zero_dep_saves_depreciation(self) -> None:
        no_zd = simulate_motor_claim(
            vehicle_type="car",
            vehicle_age_years=3.5,
            idv_inr=700000,
            total_repair_estimate_inr=150000,
            zero_depreciation=False,
            consumables_cover=False,
        )
        with_zd = simulate_motor_claim(
            vehicle_type="car",
            vehicle_age_years=3.5,
            idv_inr=700000,
            total_repair_estimate_inr=150000,
            zero_depreciation=True,
            consumables_cover=True,
        )
        self.assertGreater(with_zd["insurer_pays_inr"], no_zd["insurer_pays_inr"] + 35000)

    def test_endowment_irr_and_free_look_and_surrender(self) -> None:
        # 10% exact compound check: -100 at t=0, +121 at t=2 -> 10.0%
        self.assertAlmostEqual(compute_annual_irr([-100.0, 0.0, 121.0]), 10.0, places=1)

        free_look = analyze_endowment_exit(
            plan_name="LIC Jeevan Plan",
            annual_premium_inr=60000,
            premium_paying_term_years=20,
            policy_term_years=20,
            years_already_paid=1,
            policy_age_days=18,
            expected_maturity_payout_inr=2100000,
        )
        self.assertEqual(free_look["decision"], "FREE_LOOK_CANCEL")

        early_exit = analyze_endowment_exit(
            plan_name="LIC Jeevan Plan",
            annual_premium_inr=60000,
            premium_paying_term_years=20,
            policy_term_years=20,
            years_already_paid=2,
            expected_maturity_payout_inr=2100000,
        )
        self.assertLess(early_exit["full_policy_irr_pct"], 6.0)
        self.assertEqual(early_exit["decision"], "SURRENDER_AND_REINVEST")


class TestRecommenderAndInsurerAnalytics(unittest.TestCase):
    def test_health_recommender_returns_10_distinct_insurers(self) -> None:
        res = recommend_policies(
            {
                "category": "health",
                "age": 30,
                "family_size": 2,
                "covers_seniors_60plus": False,
                "city_tier": "metro",
                "target_sum_insured_lakhs": 15,
                "annual_budget_inr": 24000,
                "pre_existing_conditions": ["none"],
                "wants_consumables_cover": True,
                "top_n": 10,
            }
        )
        self.assertEqual(res["total_distinct_insurers_ranked"], 10)
        insurer_ids = [r["insurer_id"] for r in res["recommendations"]]
        self.assertEqual(len(set(insurer_ids)), 10)
        # Every recommendation must carry live NL-37 analytics snapshot + sideview link
        first = res["recommendations"][0]
        self.assertIn("insurer_analytics_snapshot", first)
        self.assertIn("/api/v1/insurers/", first["insurer_analytics_snapshot"]["analytics_sideview_endpoint"])

    def test_motor_ev_and_term_life_and_home_recommenders(self) -> None:
        ev_res = recommend_policies(
            {
                "category": "motor",
                "vehicle_type": "ev",
                "vehicle_age_years": 1.0,
                "idv_inr": 1400000,
                "flood_prone_city": True,
                "ncb_pct": 20,
                "annual_budget_inr": 35000,
                "wants_zero_dep": True,
                "wants_engine_protect": True,
                "top_n": 10,
            }
        )
        self.assertGreaterEqual(ev_res["total_distinct_insurers_ranked"], 8)
        self.assertIn("EV Battery Protect", ev_res["recommendations"][0]["match_highlights"])

        term_res = recommend_policies(
            {
                "category": "term_life",
                "age": 31,
                "annual_income_inr": 1800000,
                "dependents_count": 2,
                "existing_loans_inr": 3000000,
                "is_smoker": False,
                "annual_budget_inr": 25000,
                "top_n": 10,
            }
        )
        self.assertEqual(term_res["total_distinct_insurers_ranked"], 10)

        home_res = recommend_policies(
            {
                "category": "home",
                "ownership": "owner",
                "rebuild_value_inr": 6000000,
                "contents_value_inr": 1000000,
                "flood_or_quake_zone": True,
                "annual_budget_inr": 6000,
                "top_n": 10,
            }
        )
        self.assertEqual(home_res["total_distinct_insurers_ranked"], 10)

    def test_insurer_analytics_sideview_for_hdfc_icici_kotak(self) -> None:
        for ins_id in ("hdfc_ergo", "icici_lombard", "zurich_kotak_general", "star_health", "lic_india"):
            sv = get_insurer_analytics_sideview(ins_id)
            self.assertIsNotNone(sv)
            assert sv is not None
            self.assertEqual(len(sv["yoy_trend_3yr"]), 3)
            self.assertGreater(sv["derived_analytics"]["composite_trust_score"], 0)
            self.assertIn("peer_avg_csr_count_pct", sv["peer_benchmarks"])

        # Star Health's 8.2% Count-vs-Amount CSR gap should trigger warning flag
        star = get_insurer_analytics_sideview("star_health")
        assert star is not None
        self.assertIn("Warning", star["derived_analytics"]["csr_gap_interpretation"])

        # Verify all 58 active retail IRDAI-licensed insurers exist cleanly (25 General + 8 SAHI + 25 Life)
        repo = get_lakehouse_repo()
        all_insurers = repo.list_insurers()
        self.assertEqual(len(all_insurers), 58)
        self.assertEqual(len(repo.list_insurers(segment="general")), 25)
        self.assertEqual(len(repo.list_insurers(segment="standalone_health")), 8)
        self.assertEqual(len(repo.list_insurers(segment="life")), 25)

        # Verify negative PSU solvency & brand-new SAHI / Life entrants compute clean side-views
        nat = get_insurer_analytics_sideview("national_insurance")
        assert nat is not None
        self.assertFalse(nat["derived_analytics"]["irdai_solvency_compliant"])

        pru = get_insurer_analytics_sideview("prudential_hcl_health")
        assert pru is not None
        self.assertTrue(pru["derived_analytics"]["irdai_solvency_compliant"])

        # Verify Policy X-Ray alias lookup matches newly added & rebranded Indian insurers
        self.assertEqual(repo.match_insurer_by_text("United India Family Medicare")["insurer_id"], "united_india")
        self.assertEqual(repo.match_insurer_by_text("Galaxy Health Promise")["insurer_id"], "galaxy_health")
        self.assertEqual(repo.match_insurer_by_text("Aegon Life iTerm Policy")["insurer_id"], "bandhan_life")
        self.assertEqual(repo.match_insurer_by_text("IndusInd General Motor")["insurer_id"], "reliance_general")


class TestCorporateGovtAndMarketPulse(unittest.TestCase):
    def test_corporate_ghi_gap_and_govt_schemes(self) -> None:
        ghi = analyze_corporate_ghi_gap(
            {
                "employee_age": 28,
                "city_tier": "metro",
                "employer_ghi_cover_lakhs": 5.0,
                "covers_parents": True,
                "parental_copay_pct": 20.0,
                "room_rent_capped": True,
                "has_personal_base_policy": False,
                "family_members_count": 3,
                "job_switch_planned_within_2yrs": True,
            }
        )
        self.assertEqual(ghi["risk_level"], "HIGH")
        self.assertGreaterEqual(ghi["numbers"]["recommended_total_family_cover_lakhs"], 20.0)

        govt = check_govt_insurance_schemes(
            {
                "age": 34,
                "monthly_salary_inr": 19500,
                "is_central_govt_employee_or_pensioner": False,
                "is_low_income_secc_eligible": False,
                "has_parents_70plus": True,
                "has_bank_account": True,
            }
        )
        matched_ids = {s["scheme_id"] for s in govt["eligible_schemes"]}
        self.assertIn("esic", matched_ids)
        self.assertIn("ayushman_vaya_vandana_70plus", matched_ids)
        self.assertIn("pmjjby", matched_ids)
        self.assertIn("pmsby", matched_ids)

    def test_market_pulse_and_dispute_dossier(self) -> None:
        pulse = get_market_pulse_feed(category="health")
        self.assertGreaterEqual(pulse["total_updates"], 6)

        dossier = generate_dispute_escalation_dossier(
            {
                "insurer_name": "Star Health",
                "policy_category": "health",
                "claim_amount_inr": 320000,
                "rejection_or_deduction_reason": "Cashless discharge delayed 7 hours and consumables unfairly deducted.",
                "dispute_tier": "tier3_ombudsman",
                "days_since_rejection": 25,
                "discharge_delay_hours": 7.0,
            }
        )
        self.assertTrue(dossier["ombudsman_eligibility"]["eligible"])
        self.assertTrue(
            any("DISCHARGE PENALTY TRIGGERED" in c for c in dossier["statutory_citations_applied"])
        )


class TestHybridRAGAndMultiAgentOrchestrator(unittest.TestCase):
    def test_hybrid_bm25_vector_rrf_retrieves_exact_page(self) -> None:
        text = (
            "[PAGE 1]\nGeneral Definitions and Welcome Schedule for Policyholder.\n"
            "[PAGE 2]\nWaiting Periods: Pre-existing diseases covered after 36 months. Moratorium is 60 months.\n"
            "[PAGE 3]\nRoom Rent Cap: 1% of Sum Insured per day triggers proportionate deduction on surgeon fees.\n"
        )
        doc = extract_pages_from_text(text)
        retriever = HybridClauseRetriever(doc)
        hits = retriever.search("room rent 1% proportionate deduction surgeon", top_k=2)
        self.assertTrue(len(hits) >= 1)
        self.assertEqual(hits[0]["page_number"], 3)

    def test_full_7_node_agent_pipeline_and_citation_guardrail(self) -> None:
        sample_policy = (
            "[PAGE 1]\n"
            "Insurer: HDFC ERGO General Insurance\n"
            "Plan Name: Optima Secure\n"
            "Name of Proposer: Ananya Rao\n"
            "Mobile: +91 9900112233 | PAN: ZXCVB9876K | Policy No: HE/2026/112233\n"
            "Sum Insured: Rs. 15,00,000\n"
            "[PAGE 2]\n"
            "Room Rent: No room rent limit across all hospital rooms.\n"
            "Zero mandatory co-pay applies on admissible claims.\n"
            "Protect Benefit: Non-medical consumables covered in full.\n"
            "Automatic Restoration benefit refills Sum Insured unlimited times.\n"
            "Pre-existing disease waiting period is 36 months.\n"
        )
        orchestrator = PolicyAuditOrchestrator()
        result = orchestrator.run(
            policy_text=sample_policy,
            simulation_question="Are consumables and room rent covered?",
        )
        self.assertEqual(len(result.agent_trace), 7)
        self.assertEqual(result.policy_spec.category, "health")
        self.assertEqual(result.policy_spec.insurer_id, "hdfc_ergo")
        self.assertEqual(result.overall_traffic_light, "green")
        self.assertGreaterEqual(result.transparency_score, 90)
        self.assertEqual(result.hold_or_exit.action, "HOLD")
        self.assertTrue(result.grounding_report["guardrail_passed"])
        self.assertEqual(result.grounding_report["citation_faithfulness_pct"], 100.0)
        self.assertFalse(result.redaction_summary["pii_leak_detected_post_scan"])
        self.assertIsNotNone(result.insurer_analytics)
        self.assertIn("page_1_executive_summary", result.truth_sheet_pdf_payload)
        self.assertIn("page_2_evidence_and_actions", result.truth_sheet_pdf_payload)

    def test_decision_dossier_category_purity_and_execution_kit(self) -> None:
        from app.engines.decision_engine import build_final_decision_dossier

        # Travel policy on a multi-line general insurer must NEVER leak motor triggers/rulings/guardrails
        travel = build_final_decision_dossier(confirmed_plan_id="bajaj_allianz_travel_ace")
        sheet = travel["decision_sheet_pdf_3page"]
        p2 = sheet["page_2_insurer_analytics_and_legal_brief"]
        p3 = sheet["page_3_safe_execution_checklist"]

        rulings = p2["relevant_supreme_court_rulings"]
        self.assertGreaterEqual(len(rulings), 2)
        self.assertLessEqual(len(rulings), 3)
        ruling_ids = {r["ruling_id"] for r in rulings}
        self.assertIn("manmohan_nanda_2021", ruling_ids)
        self.assertNotIn("om_prakash_2017", ruling_ids)

        triggers = p2["category_denial_triggers"]
        self.assertGreaterEqual(len(triggers), 2)
        for t in triggers:
            self.assertNotIn("waterlogging", t.lower())
            self.assertNotIn("engine protector", t.lower())

        docs = p3["documents_to_keep_ready"]
        self.assertTrue(any("passport" in d.lower() for d in docs))
        self.assertEqual(len(p3["direct_purchase_steps"]), 4)
        for g in p3["proposal_disclosure_guardrails"]:
            self.assertNotIn("gr-27", g.lower())
            self.assertNotIn("portability", g.lower())

        # Health policy must include Health-pure rulings, docs, and portability guardrail
        health = build_final_decision_dossier(confirmed_plan_id="hdfc_ergo_optima_secure")
        hp2 = health["decision_sheet_pdf_3page"]["page_2_insurer_analytics_and_legal_brief"]
        hp3 = health["decision_sheet_pdf_3page"]["page_3_safe_execution_checklist"]
        self.assertLessEqual(len(hp2["relevant_supreme_court_rulings"]), 3)
        self.assertIn("jacob_punnen_2021", {r["ruling_id"] for r in hp2["relevant_supreme_court_rulings"]})
        self.assertTrue(any("porting" in g.lower() for g in hp3["proposal_disclosure_guardrails"]))

    def test_valuables_gadgets_misc_all_6_subassets_and_decision_dossiers(self) -> None:
        from app.engines.decision_engine import build_final_decision_dossier

        # 1. Personal Cyber & UPI Fraud
        cyber = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "personal_cyber",
                "jewellery_value_inr": 500000,
                "cyber_scope": "family",
                "wants_upi_phishing": True,
                "wants_malware_bricking": True,
                "annual_budget_inr": 4000,
                "top_n": 35,
            }
        )
        self.assertEqual(cyber["total_distinct_insurers_ranked"], 10)
        self.assertTrue(any("cybercrime.gov.in" in f.lower() for f in cyber["underwriting_flags"]))

        # 2. Pet Insurance (Cat filter + Pet Decision PDF)
        pet = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "pet",
                "jewellery_value_inr": 100000,
                "pet_species": "cat",
                "pet_age_years": 2.5,
                "pet_vaccinated": False,
                "wants_pet_opd": True,
                "annual_budget_inr": 10000,
                "top_n": 35,
            }
        )
        self.assertEqual(pet["total_distinct_insurers_ranked"], 8)
        self.assertTrue(any("vaccination" in f.lower() for f in pet["underwriting_flags"]))
        pet_dossier = build_final_decision_dossier(confirmed_plan_id="hdfc_ergo_paws_claws_pet")
        pet_p3 = pet_dossier["decision_sheet_pdf_3page"]["page_3_safe_execution_checklist"]
        self.assertTrue(any("vaccination" in d.lower() for d in pet_p3["documents_to_keep_ready"]))
        self.assertFalse(any("hallmark" in d.lower() for d in pet_p3["documents_to_keep_ready"]))

        # 3. Gadgets & Electronics (Commercial Shoot exclusion + GST Invoice check)
        gadgets = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "gadgets_electronics",
                "jewellery_value_inr": 120000,
                "device_type": "camera_lenses",
                "device_age_months": "24_plus",
                "gadget_usage_mode": "commercial_freelance",
                "has_gst_invoice": False,
                "annual_budget_inr": 8000,
                "top_n": 35,
            }
        )
        self.assertEqual(gadgets["total_distinct_insurers_ranked"], 8)
        self.assertTrue(any("gst invoice" in f.lower() for f in gadgets["underwriting_flags"]))
        self.assertTrue(any("commercial" in f.lower() for f in gadgets["underwriting_flags"]))

        # 4. Art & Antiques (Unoccupied >30d + Appraisal) + 5. Jewellery Single-Article Sub-Limit + 6. Bicycles / Hobby
        art = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "art_antiques",
                "jewellery_value_inr": 800000,
                "itemized_pieces_count": 5,
                "premises_occupancy": "unoccupied_30d",
                "has_valuation_certificate": False,
                "annual_budget_inr": 15000,
                "top_n": 35,
            }
        )
        self.assertEqual(art["total_distinct_insurers_ranked"], 18)
        self.assertTrue(any("appraisal" in f.lower() for f in art["underwriting_flags"]))
        self.assertTrue(any("unoccupied" in f.lower() for f in art["underwriting_flags"]))

        jw = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "jewellery_watches",
                "jewellery_composition": "luxury_watches",
                "jewellery_value_inr": 600000,
                "single_highest_item_inr": 250000,
                "annual_budget_inr": 10000,
                "top_n": 35,
            }
        )
        self.assertEqual(jw["total_distinct_insurers_ranked"], 18)
        self.assertTrue(any("single-article" in f.lower() for f in jw["underwriting_flags"]))

        hobby = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "bicycle_hobby",
                "jewellery_value_inr": 85000,
                "hobby_type": "ebike",
                "hobby_usage_mode": "racing_commercial",
                "hobby_storage_security": "open_public_rack",
                "annual_budget_inr": 5000,
                "top_n": 35,
            }
        )
        self.assertEqual(hobby["total_distinct_insurers_ranked"], 6)
        self.assertTrue(any("250w" in f.lower() for f in hobby["underwriting_flags"]))
        self.assertTrue(any("racing" in f.lower() for f in hobby["underwriting_flags"]))
        self.assertTrue(any("lock" in f.lower() for f in hobby["underwriting_flags"]))

    def test_irdai_hardened_five_engines_edge_cases(self) -> None:
        # 1. Health: Gender + Siblings IRDAI eligibility warning + Multi-gen eldest-age pricing
        sib_health = recommend_policies(
            {
                "category": "health",
                "buyer_profile": "includes_siblings",
                "gender": "female",
                "age": 29,
                "eldest_member_age": 34,
                "family_size": 2,
                "includes_siblings": True,
                "city_tier": "zone_1",
                "target_sum_insured_lakhs": 15.0,
                "annual_budget_inr": 25000,
                "top_n": 10,
            }
        )
        self.assertTrue(any("siblings" in f.lower() for f in sib_health["underwriting_flags"]))

        multigen = recommend_policies(
            {
                "category": "health",
                "buyer_profile": "family_with_parents",
                "age": 32,
                "eldest_member_age": 64,
                "family_size": 4,
                "covers_seniors_60plus": True,
                "target_sum_insured_lakhs": 15.0,
                "annual_budget_inr": 45000,
                "top_n": 10,
            }
        )
        self.assertTrue(any("multi-generation" in f.lower() for f in multigen["underwriting_flags"]))
        # Multi-gen priced at eldest age 64 must cost significantly more than young sibling quote
        self.assertGreater(
            multigen["recommendations"][0]["indicative_annual_premium_inr"]["low"],
            sib_health["recommendations"][0]["indicative_annual_premium_inr"]["low"],
        )

        # 2. Term Life: Hazardous occupation + hereditary family history + MWP Act + Limited Pay
        term_reg = recommend_policies(
            {
                "category": "term_life",
                "age": 32,
                "gender": "male",
                "annual_income_inr": 1800000,
                "occupation_hazard": "hazardous_high_risk",
                "family_medical_history": "early_cardiac_cancer",
                "alcohol_use": "regular",
                "has_implants_or_stents": True,
                "premium_payment_term": "regular_pay",
                "wants_mwp_act": True,
                "wants_special_exit_value": True,
                "annual_budget_inr": 35000,
                "top_n": 10,
            }
        )
        term_lim = recommend_policies(
            {
                "category": "term_life",
                "age": 32,
                "gender": "male",
                "annual_income_inr": 1800000,
                "occupation_hazard": "hazardous_high_risk",
                "family_medical_history": "early_cardiac_cancer",
                "premium_payment_term": "limited_pay_10_15yr",
                "annual_budget_inr": 45000,
                "top_n": 10,
            }
        )
        self.assertTrue(any("hazardous" in f.lower() for f in term_reg["underwriting_flags"]))
        self.assertTrue(any("hereditary" in f.lower() for f in term_reg["underwriting_flags"]))
        self.assertTrue(any("mwp act" in g.lower() for g in term_reg["actuarial_guidance"]))
        self.assertGreater(
            term_lim["recommendations"][0]["indicative_annual_premium_inr"]["low"],
            term_reg["recommendations"][0]["indicative_annual_premium_inr"]["low"],
        )

        # 3. Motor & EV: CC TP Slabs + PAYD discount + retrofitted CNG + commercial exclusion
        motor_payd = recommend_policies(
            {
                "category": "motor",
                "vehicle_type": "car",
                "fuel_type": "petrol",
                "engine_power_slab": "small_under_1000cc_150cc_30kw",
                "annual_mileage_band": "under_5000km",
                "idv_inr": 800000,
                "ncb_pct": 20,
                "annual_budget_inr": 25000,
                "top_n": 10,
            }
        )
        motor_heavy = recommend_policies(
            {
                "category": "motor",
                "vehicle_type": "car",
                "fuel_type": "cng",
                "engine_power_slab": "large_above_1500cc_65kw",
                "cng_kit_type": "retrofitted",
                "usage_mode": "commercial_cab_delivery",
                "annual_mileage_band": "above_15000km",
                "idv_inr": 800000,
                "ncb_pct": 20,
                "annual_budget_inr": 35000,
                "top_n": 10,
            }
        )
        self.assertTrue(any("pay-as-you-drive" in g.lower() for g in motor_payd["actuarial_guidance"]))
        self.assertTrue(any("commercial" in f.lower() for f in motor_heavy["underwriting_flags"]))
        self.assertTrue(any("retrofitted" in f.lower() for f in motor_heavy["underwriting_flags"]))
        self.assertGreater(
            motor_heavy["recommendations"][0]["indicative_annual_premium_inr"]["low"],
            motor_payd["recommendations"][0]["indicative_annual_premium_inr"]["low"],
        )

        # 4. Travel: Solo vs Family Floater (eldest age) vs Group/Friends (per-person age blend)
        travel_solo_24 = recommend_policies(
            {
                "category": "travel",
                "destination_region": "schengen_europe",
                "traveller_profile": "individual",
                "traveller_age": 24,
                "travellers_count": 3,  # must lock to 1 for solo
                "trip_days": 14,
                "target_medical_cover_usd": "usd_100k",
                "annual_budget_inr": 5000,
                "top_n": 10,
            }
        )
        travel_group_mix = recommend_policies(
            {
                "category": "travel",
                "destination_region": "schengen_europe",
                "traveller_profile": "group_friends",
                "traveller_age": 62,
                "youngest_traveller_age": 24,
                "travellers_count": 2,
                "trip_days": 14,
                "target_medical_cover_usd": "usd_250k",
                "wants_zero_deductible": True,
                "annual_budget_inr": 15000,
                "top_n": 10,
            }
        )
        self.assertTrue(any("per-traveller" in g.lower() for g in travel_group_mix["actuarial_guidance"]))
        self.assertTrue(any("senior traveller" in f.lower() for f in travel_group_mix["underwriting_flags"]))
        self.assertGreater(
            travel_group_mix["recommendations"][0]["indicative_annual_premium_inr"]["low"],
            travel_solo_24["recommendations"][0]["indicative_annual_premium_inr"]["low"],
        )

        # 5. Home BGR: Tenant contents-only (rebuild_value=0) + Under-Construction CAR alert + Home Loan Bank Clause
        home_tenant = recommend_policies(
            {
                "category": "home",
                "home_coverage_profile": "tenant_contents",
                "ownership": "renter",
                "rebuild_value_inr": 0,
                "contents_value_inr": 800000,
                "annual_budget_inr": 4000,
                "top_n": 10,
            }
        )
        home_loan_uc = recommend_policies(
            {
                "category": "home",
                "home_coverage_profile": "home_loan_property",
                "construction_class": "class_c_wood_thatch",
                "building_age_band": "above_30y",
                "completion_status": "under_construction",
                "rebuild_value_inr": 6000000,
                "contents_value_inr": 1000000,
                "has_home_loan_hypothecation": True,
                "annual_budget_inr": 12000,
                "top_n": 10,
            }
        )
        self.assertTrue(any("tenant bgr" in g.lower() for g in home_tenant["actuarial_guidance"]))
        self.assertTrue(any("under-construction" in f.lower() for f in home_loan_uc["underwriting_flags"]))
        self.assertTrue(any("non-rcc" in f.lower() for f in home_loan_uc["underwriting_flags"]))
        self.assertTrue(any("bank clause" in g.lower() for g in home_loan_uc["actuarial_guidance"]))
        self.assertGreater(
            home_loan_uc["recommendations"][0]["indicative_annual_premium_inr"]["low"],
            home_tenant["recommendations"][0]["indicative_annual_premium_inr"]["low"],
        )

    def test_gst_rates_and_itemized_breakdown_accounting_identity(self):
        """Verify Sep 2025 Indian GST rules (0% Health/Term Life, 18% General Insurance) & exact arithmetic."""
        zero_gst_cases = [
            {
                "category": "health",
                "age": 32,
                "family_size": 2,
                "target_sum_insured_lakhs": 15,
                "annual_budget_inr": 25000,
                "wants_consumables_cover": True,
                "top_n": 3,
            },
            {
                "category": "term_life",
                "age": 30,
                "gender": "male",
                "annual_income_inr": 1500000,
                "annual_budget_inr": 25000,
                "wants_ci_rider": True,
                "top_n": 3,
            },
        ]
        for payload in zero_gst_cases:
            res = recommend_policies(payload)
            prem = res["recommendations"][0]["indicative_annual_premium_inr"]
            self.assertEqual(prem["gst_rate_pct"], 0)
            self.assertEqual(prem["gst_amount_inr"], 0)
            self.assertEqual(prem["subtotal_before_gst_inr"], prem["total_payable_mid_inr"])
            self.assertIn("0% GST", prem["tax_status_label"])
            self.assertTrue(len(prem["line_items"]) >= 1)
            self.assertEqual(
                sum(item["amount_inr"] for item in prem["line_items"]),
                prem["subtotal_before_gst_inr"],
            )

        gst_18_cases = [
            {
                "category": "motor",
                "vehicle_type": "car",
                "idv_inr": 900000,
                "vehicle_age_years": 2,
                "ncb_pct": 25,
                "wants_zero_dep": True,
                "wants_engine_protect": True,
                "annual_budget_inr": 35000,
                "top_n": 3,
            },
            {
                "category": "travel",
                "destination_region": "schengen_europe",
                "traveller_age": 35,
                "trip_days": 14,
                "travellers_count": 2,
                "annual_budget_inr": 12000,
                "top_n": 3,
            },
            {
                "category": "home",
                "home_coverage_profile": "owner_full",
                "rebuild_value_inr": 5000000,
                "contents_value_inr": 1000000,
                "annual_budget_inr": 10000,
                "top_n": 3,
            },
            {
                "category": "jewellery",
                "asset_subtype": "pet",
                "pet_species": "dog",
                "pet_age_years": 3,
                "pet_breed_size": "medium",
                "jewellery_value_inr": 100000,
                "wants_pet_opd": True,
                "annual_budget_inr": 12000,
                "top_n": 3,
            },
            {
                "category": "jewellery",
                "asset_subtype": "personal_cyber",
                "cyber_scope": "family",
                "jewellery_value_inr": 500000,
                "annual_budget_inr": 10000,
                "top_n": 3,
            },
        ]
        for payload in gst_18_cases:
            res = recommend_policies(payload)
            prem = res["recommendations"][0]["indicative_annual_premium_inr"]
            self.assertEqual(prem["gst_rate_pct"], 18)
            self.assertTrue(prem["gst_included_in_range"])
            self.assertGreater(prem["gst_amount_inr"], 0)
            self.assertIn("18% GST", prem["tax_status_label"])
            self.assertEqual(
                prem["subtotal_before_gst_inr"] + prem["gst_amount_inr"],
                prem["total_payable_mid_inr"],
            )
            self.assertEqual(
                sum(item["amount_inr"] for item in prem["line_items"]),
                prem["subtotal_before_gst_inr"],
            )

    def test_all_28_states_and_8_uts_public_schemes_complete(self):
        """Verify 100% India coverage (28 States + 8 UTs = 36/36), zero duplicate IDs, valid portals, and full search."""
        from app.integrations.lakehouse_repo import get_lakehouse_repo

        repo = get_lakehouse_repo()
        schemes = repo.list_govt_schemes()
        self.assertGreaterEqual(len(schemes), 75)

        ids = [s["scheme_id"] for s in schemes]
        self.assertEqual(len(ids), len(set(ids)), "Duplicate scheme_id detected")

        expected_states_and_uts = {
            # 28 States
            "AP", "AR", "AS", "BR", "CG", "GA", "GJ", "HR", "HP", "JH",
            "KA", "KL", "MP", "MH", "MN", "ML", "MZ", "NL", "OD", "PB",
            "RJ", "SK", "TN", "TS", "TR", "UP", "UK", "WB",
            # 8 Union Territories
            "AN", "CH", "DN", "DL", "JK", "LA", "LD", "PY",
        }
        covered_states_and_uts = {
            s["state_code"] for s in schemes if s.get("scheme_group") == "state_govt"
        }
        self.assertEqual(
            expected_states_and_uts - covered_states_and_uts,
            set(),
            "Missing Indian State(s) or Union Territory(ies) in govt_schemes.json",
        )

        valid_groups = {"central_govt", "state_govt", "lic_public", "india_post", "ppp_scheme"}
        for s in schemes:
            self.assertIn(s["scheme_group"], valid_groups)
            self.assertTrue(
                str(s.get("official_portal", "")).startswith("https://"),
                f"Invalid portal URL on {s['scheme_id']}",
            )
            self.assertTrue(len(s.get("what_is_covered", [])) >= 1)
            self.assertTrue(len(s.get("critical_gaps_and_watchouts", [])) >= 1)
            self.assertTrue(bool(s.get("eligibility")))
            self.assertTrue(bool(s.get("smart_pairing_advice")))

        # Verify backend search returns all schemes without 60-item truncation
        all_results = repo.search_govt_schemes(query="", scheme_group="all", state_code="all")
        self.assertEqual(len(all_results), len(schemes))

        # Verify state-specific filtering works for newly added States & UTs
        jk_schemes = repo.search_govt_schemes(scheme_group="state_govt", state_code="JK")
        self.assertTrue(any("SEHAT" in s["name"] for s in jk_schemes))
        ga_schemes = repo.search_govt_schemes(scheme_group="state_govt", state_code="GA")
        self.assertTrue(any("DDSSY" in s["name"] for s in ga_schemes))
        kl_schemes = repo.search_govt_schemes(scheme_group="state_govt", state_code="KL")
        self.assertTrue(any("MEDISEP" in s["name"] for s in kl_schemes))
        self.assertTrue(any("KASP" in s["name"] for s in kl_schemes))

    def test_clause_parser_negation_guards_and_fixed_room_rent_attribute(self) -> None:
        """Verify negated clauses are not flagged as traps and fixed room rent maps cleanly."""
        from app.ingestion.clause_parser import _quote_is_grounded_in_doc, parse_policy_document

        text = (
            "[PAGE 1]\n"
            "Insurer: HDFC ERGO General Insurance\n"
            "Sum Insured: Rs. 10,00,000\n"
            "Room rent capped at Rs. 4,500 per day.\n"
            "No disease-wise sub-limit on cataract or knee replacement.\n"
            "No zone co-pay applies across Indian cities.\n"
        )
        doc = extract_pages_from_text(text)
        spec = parse_policy_document(doc, category_hint="health")
        self.assertIsNotNone(spec.health)
        assert spec.health is not None
        self.assertEqual(spec.health.room_rent_fixed_inr, 4500.0)
        self.assertEqual(spec.health.disease_sublimits, [])
        self.assertFalse(spec.health.zone_copay_clause)

        # Verify auditor executes without AttributeError on fixed room rent
        res = PolicyAuditOrchestrator().run(policy_text=text, category_hint="health")
        all_findings = res.pros + res.watchouts + res.red_traps
        self.assertTrue(any("4,500" in f.title or "4,500" in f.plain_english_explanation for f in all_findings))

        # Verify anti-hallucination verbatim grounding gate
        self.assertTrue(_quote_is_grounded_in_doc("Room rent capped at Rs. 4,500 per day", text))
        self.assertFalse(_quote_is_grounded_in_doc("Mandatory 40% robotic surgery co-payment exclusion", text))

    def test_cyclic_citation_repair_node_no_attribute_error(self) -> None:
        """Verify _node_citation_repair updates citation cleanly using plain_english_explanation without crashing."""
        from app.agents.orchestrator import PolicyAuditOrchestrator
        from app.domain.models import AuditFinding, ClauseCitation, HoldOrExitVerdict

        orch = PolicyAuditOrchestrator()
        doc = extract_pages_from_text("[PAGE 1]\nRoom rent is capped at 1% of Sum Insured per day.")
        finding = AuditFinding(
            severity="red",
            code="TEST_ROOM_RENT",
            title="Room Rent Cap Detected",
            plain_english_explanation="Room rent is capped at 1% of Sum Insured per day.",
            financial_impact_hint="Proportionate deduction applies.",
            citation=ClauseCitation(
                page_number=1,
                section="Room Rent",
                verbatim_quote="unverified placeholder",
                verified=False,
            ),
        )
        verdict = HoldOrExitVerdict(
            action="HOLD",
            headline="Hold",
            confidence="high",
            reasoning=[],
            next_steps=[],
        )
        state = {
            "extracted_doc": doc,
            "audit_tuple": (70, "amber", [], [], [finding], verdict, []),
            "agent_trace": [],
            "reflection_attempts": 0,
        }
        updated = orch._node_citation_repair(state)
        self.assertEqual(updated["reflection_attempts"], 1)
        self.assertIn("1%", finding.citation.verbatim_quote)

    def test_travel_and_valuables_policy_xray_audit(self) -> None:
        """Verify Policy X-Ray parses and audits Travel and Valuables/Cyber policies end-to-end."""
        travel_text = (
            "[PAGE 1]\n"
            "Insurer: Bajaj Allianz General Insurance\n"
            "Overseas Travel Insurance Schengen Policy\n"
            "Medical Emergency Cover: USD 100,000. Deductible USD 100 per claim.\n"
            "Pre-existing disease excluded. Adventure sports excluded.\n"
            "Flight delay covered beyond 6 hours.\n"
        )
        travel_res = PolicyAuditOrchestrator().run(policy_text=travel_text, category_hint="travel")
        self.assertEqual(travel_res.policy_spec.category, "travel")
        self.assertIsNotNone(travel_res.policy_spec.travel)
        assert travel_res.policy_spec.travel is not None
        self.assertEqual(travel_res.policy_spec.travel.medical_deductible_usd, 100.0)
        self.assertFalse(travel_res.policy_spec.travel.ped_emergency_covered)
        self.assertGreaterEqual(len(travel_res.pros + travel_res.watchouts + travel_res.red_traps), 2)

        cyber_text = (
            "[PAGE 1]\n"
            "Insurer: HDFC ERGO General Insurance\n"
            "Personal Cyber & All-Risk Valuables Insurance\n"
            "Sum Insured: Rs. 5,00,000. Single article limit 25% of Sum Insured.\n"
            "UPI phishing and unauthorized bank transfer covered. Must report within 24 hours to Cyber Crime 1930.\n"
            "Unattended vehicle theft is excluded.\n"
        )
        cyber_res = PolicyAuditOrchestrator().run(policy_text=cyber_text, category_hint="jewellery")
        self.assertEqual(cyber_res.policy_spec.category, "jewellery")
        self.assertIsNotNone(cyber_res.policy_spec.valuables)
        assert cyber_res.policy_spec.valuables is not None
        self.assertTrue(cyber_res.policy_spec.valuables.single_article_sublimit_present)
        self.assertEqual(cyber_res.policy_spec.valuables.strict_reporting_window_hours, 24)
        self.assertGreaterEqual(len(cyber_res.pros + cyber_res.watchouts + cyber_res.red_traps), 2)

    def test_newly_wired_home_travel_valuables_inputs_affect_output(self) -> None:
        """Verify newly wired Home, Travel, and Valuables schema fields produce concrete guidance/pricing."""
        home_res = recommend_policies(
            {
                "category": "home",
                "ownership": "owner",
                "property_type": "independent_house",
                "carpet_area_sqft": 2000,
                "rebuild_value_inr": 2000000,  # ₹1,000/sq.ft -> triggers under-insurance sanity warning
                "contents_value_inr": 500000,
                "annual_budget_inr": 10000,
                "top_n": 3,
            }
        )
        home_notes = home_res["actuarial_guidance"] + home_res["underwriting_flags"]
        self.assertTrue(any("1,000/sq.ft" in a or "rebuild" in a.lower() for a in home_notes))
        self.assertTrue(any("independent" in a.lower() or "boundary" in a.lower() for a in home_notes))

        travel_res = recommend_policies(
            {
                "category": "travel",
                "destination_region": "schengen_europe",
                "trip_days": 10,
                "wants_flight_delay_cover": True,
                "annual_budget_inr": 5000,
                "top_n": 3,
            }
        )
        travel_notes = travel_res["actuarial_guidance"] + travel_res["underwriting_flags"]
        self.assertTrue(any("flight delay" in a.lower() for a in travel_notes))

        cyber_res = recommend_policies(
            {
                "category": "jewellery",
                "asset_subtype": "personal_cyber",
                "cyber_scope": "family",
                "cyber_risk_focus": "upi_banking",
                "wants_identity_legal": True,
                "jewellery_value_inr": 500000,
                "annual_budget_inr": 10000,
                "top_n": 3,
            }
        )
        cyber_notes = cyber_res["actuarial_guidance"] + cyber_res["underwriting_flags"]
        self.assertTrue(any("1930" in a or "upi" in a.lower() for a in cyber_notes))
        self.assertTrue(any("identity" in a.lower() or "legal" in a.lower() for a in cyber_notes))

    def test_complete_a_to_z_xray_peer_ranking_and_then_vs_now(self) -> None:
        """Verify A-to-Z feature matrix, emergency rupee split, peer ranking, and Then-vs-Now verdicts."""
        legacy_health = (
            "[PAGE 1]\n"
            "Insurer: Star Health and Allied Insurance\n"
            "Plan Name: Senior Citizens Red Carpet\n"
            "First Inception Date: 14/06/2019\n"
            "Policy Term: 1 Year\n"
            "Sum Insured: Rs. 5,00,000\n"
            "Annual Premium: Rs. 24,500\n"
            "[PAGE 2]\n"
            "Room Rent limit: 1% of Sum Insured per day.\n"
            "Mandatory co-pay of 20% applies on all claims.\n"
            "Consumables are excluded from coverage.\n"
            "Pre-existing disease waiting period: 48 months.\n"
            "Day-care procedures are covered. Pre and post hospitalization: 30 days and 60 days.\n"
        )
        res = PolicyAuditOrchestrator().run(policy_text=legacy_health, category_hint="health")
        self.assertEqual(res.policy_spec.purchase_year, 2019)
        self.assertGreaterEqual(len(res.complete_feature_matrix), 8)
        # Verify unstated feature (Restoration) stays strictly 'not_stated' (zero guessing)
        rest_row = next(r for r in res.complete_feature_matrix if "Restoration" in r["feature"])
        self.assertEqual(rest_row["status"], "not_stated")

        # Crisis walkthrough shows real deterministic out-of-pocket shortfall
        split = res.crisis_walkthrough["estimated_claim_split"]
        self.assertGreater(split["you_pay_inr"], 100_000)
        self.assertEqual(split["policy_pays_inr"] + split["you_pay_inr"], split["sample_bill_inr"])

        # Peer ranking compares against real health catalog peers & excludes same insurer in top 3 alternatives
        peer = res.peer_comparison
        self.assertIn(peer["policy_grade"], ("C", "D"))
        self.assertGreaterEqual(peer["total_peers_compared"], 20)
        self.assertEqual(len(peer["top_peer_alternatives"]), 3)
        self.assertTrue(all("Star Health" not in p["insurer_name"] for p in peer["top_peer_alternatives"]))

        # Then vs Now verdict reflects 2019 purchase + Not a Best Buy Today
        tvn = res.buy_verdict_timeline
        self.assertEqual(tvn["purchase_year"], 2019)
        self.assertEqual(tvn["purchase_year_source"], "detected_from_document")
        self.assertIn("2019", tvn["at_purchase"]["badge"])
        self.assertIn("Not a Best Buy", tvn["today"]["badge"])

        # Glossary contains only Health terms (never Motor IDV / Hydrostatic)
        term_names = {t["term"] for t in res.financial_terms_glossary}
        self.assertIn("Proportionate Deduction", term_names)
        self.assertNotIn("Hydrostatic Engine Lock", term_names)

        # Clean recent 2025 policy gets Strong Keep / Best Buy Today & 0 out-of-pocket shortfall
        modern_health = (
            "[PAGE 1]\n"
            "Insurer: HDFC ERGO General Insurance\n"
            "Plan Name: Optima Secure\n"
            "Inception Date: 05/02/2025\n"
            "Sum Insured: Rs. 15,00,000\n"
            "Annual Premium: Rs. 18,000\n"
            "No room rent limit. Zero mandatory co-pay. Consumables covered. Restoration included.\n"
        )
        clean_res = PolicyAuditOrchestrator().run(policy_text=modern_health, category_hint="health")
        self.assertIn(clean_res.peer_comparison["policy_grade"], ("A+", "A"))
        self.assertIn("Best Buy", clean_res.buy_verdict_timeline["today"]["badge"])
        self.assertEqual(clean_res.crisis_walkthrough["estimated_claim_split"]["you_pay_inr"], 0)

    def test_pdf_extractor_handles_owner_locked_user_password_and_hybrid_pdfs(self) -> None:
        """Verify pypdf extractor unlocks owner-restricted PDFs, supports passwords, and avoids false scanned flags."""
        import io

        from pypdf import PdfWriter  # type: ignore[import-not-found]
        from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject  # type: ignore[import-not-found]

        from app.ingestion.pdf_extractor import (
            PdfPasswordRequiredError,
            extract_pages_from_pdf_bytes,
        )

        def _make_pdf(page_texts: list[str], *, user_pw: str = "", owner_pw: str | None = None) -> bytes:
            writer = PdfWriter()
            for txt in page_texts:
                page = writer.add_blank_page(width=612, height=792)
                if txt:
                    font = DictionaryObject(
                        {
                            NameObject("/Type"): NameObject("/Font"),
                            NameObject("/Subtype"): NameObject("/Type1"),
                            NameObject("/BaseFont"): NameObject("/Helvetica"),
                        }
                    )
                    font_ref = writer._add_object(font)
                    page[NameObject("/Resources")] = DictionaryObject(
                        {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font_ref})}
                    )
                    stream = DecodedStreamObject()
                    safe = txt.replace("(", "[").replace(")", "]")
                    stream.set_data(f"BT /F1 12 Tf 40 720 Td ({safe}) Tj ET".encode())
                    page[NameObject("/Contents")] = writer._add_object(stream)
            if owner_pw is not None or user_pw:
                writer.encrypt(user_password=user_pw, owner_password=owner_pw or "owner123")
            buf = io.BytesIO()
            writer.write(buf)
            return buf.getvalue()

        # 1. Hybrid PDF (digital Page 1 with >100 chars + 10 empty/image pages) MUST NOT be flagged as scanned
        hybrid_bytes = _make_pdf(
            [
                "Insurer: HDFC ERGO General Insurance Optima Secure Sum Insured Rs 1500000 No room rent limit zero copay"
            ]
            + [""] * 10
        )
        hybrid_doc = extract_pages_from_pdf_bytes(hybrid_bytes)
        self.assertFalse(hybrid_doc.is_scanned_image_pdf)
        self.assertIn("HDFC ERGO", hybrid_doc.full_text)

        # 2. Owner-locked PDF (empty user password, print/copy locked) unlocks automatically
        owner_locked = _make_pdf(
            ["Insurer: ICICI Lombard Complete Health Insurance Sum Insured Rs 1000000 No room rent limit"],
            user_pw="",
            owner_pw="icici_owner_lock",
        )
        unlocked_doc = extract_pages_from_pdf_bytes(owner_locked)
        self.assertFalse(unlocked_doc.is_scanned_image_pdf)
        self.assertIn("ICICI Lombard", unlocked_doc.full_text)

        # 3. User-password-protected PDF raises PdfPasswordRequiredError without password and unlocks with it
        pw_locked = _make_pdf(
            ["Insurer: Star Health Assure Policy Sum Insured Rs 1000000 Zero mandatory copay"],
            user_pw="01011990",
        )
        with self.assertRaises(PdfPasswordRequiredError):
            extract_pages_from_pdf_bytes(pw_locked)
        pw_doc = extract_pages_from_pdf_bytes(pw_locked, password="01011990")
        self.assertIn("Star Health", pw_doc.full_text)

        # 4. Truly empty/scanned image-only PDF flags is_scanned_image_pdf=True cleanly
        scanned_bytes = _make_pdf(["", ""])
        scanned_doc = extract_pages_from_pdf_bytes(scanned_bytes)
        self.assertTrue(scanned_doc.is_scanned_image_pdf)

        # 5. AES-256 encrypted owner-locked PDF (common on Indian insurer e-policies) unlocks cleanly
        aes_writer = PdfWriter()
        aes_page = aes_writer.add_blank_page(width=612, height=792)
        aes_font = DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            }
        )
        aes_font_ref = aes_writer._add_object(aes_font)
        aes_page[NameObject("/Resources")] = DictionaryObject(
            {NameObject("/Font"): DictionaryObject({NameObject("/F1"): aes_font_ref})}
        )
        aes_stream = DecodedStreamObject()
        aes_stream.set_data(
            b"BT /F1 12 Tf 40 720 Td (Insurer: Bajaj Allianz Health Guard Sum Insured Rs 1000000 No room rent limit zero copay) Tj ET"
        )
        aes_page[NameObject("/Contents")] = aes_writer._add_object(aes_stream)
        aes_writer.encrypt(user_password="", owner_password="bajaj_owner_aes256", algorithm="AES-256")
        aes_buf = io.BytesIO()
        aes_writer.write(aes_buf)
        aes_doc = extract_pages_from_pdf_bytes(aes_buf.getvalue())
        self.assertFalse(aes_doc.is_scanned_image_pdf)
        self.assertIn("Bajaj Allianz", aes_doc.full_text)

    def test_docx_policy_extractor_reads_paragraphs_and_tables(self) -> None:
        """Verify Word (.docx) corporate GHI / policy schedules extract both text and table cells."""
        import io

        from docx import Document  # type: ignore[import-not-found]

        from app.ingestion.pdf_extractor import extract_pages_from_docx_bytes

        doc = Document()
        doc.add_paragraph("Corporate Group Health Insurance Benefit Summary - HDFC ERGO")
        tbl = doc.add_table(rows=2, cols=2)
        tbl.cell(0, 0).text = "Sum Insured"
        tbl.cell(0, 1).text = "Rs. 5,00,000"
        tbl.cell(1, 0).text = "Parental Co-Pay"
        tbl.cell(1, 1).text = "20% mandatory co-pay"
        buf = io.BytesIO()
        doc.save(buf)

        extracted = extract_pages_from_docx_bytes(buf.getvalue())
        self.assertEqual(extracted.extraction_engine, "python_docx_in_memory")
        self.assertIn("HDFC ERGO", extracted.full_text)
        self.assertIn("20% mandatory co-pay", extracted.full_text)

    def test_bilingual_scanned_lic_bond_parsing_pii_masking_and_late_term_advice(self) -> None:
        """Verify synthetic scanned 2015 LIC bond masks multi-line PII and extracts plan, dates, term, and late-term advice."""
        synthetic_lic = (
            "[PAGE 1]\n"
            "THE LIFE INSURANCE CORPORATION OF INDIA\n"
            "IC's New Endowment Plan\n"
            "Policy No | 987654321 | Basic Sum Assured 00000\n"
            "Commencement of policy:\n"
            "28/01/2015\n"
            "Date of Birth of Life Assured 02/06/1973\n"
            "Date of Maturity: 28/01/2033\n"
            "Name and address of Proposer\n"
            "PRIYA SHARMA\n"
            "W/O ROHIT SHARMA\n"
            "INDIRANAGAR 2ND STAGE, BENGALURU DIST 560038\n"
            "0013962F | MEERA NAIR\n"
            "[PAGE 2]\n"
            "LIC's Accidental Death and Disability Benefit Rider\n"
            "Surrender Value and Special Surrender Value after 3 full years.\n"
            "Policy Loan available. Section 45 of Insurance Act, 1938.\n"
            "15. Cooling-off Period: 15 days from receipt.\n"
        )
        res = PolicyAuditOrchestrator().run(policy_text=synthetic_lic, category_hint="auto")
        # 1. Zero personal details survive in redacted preview
        preview = res.redaction_summary["redacted_text_preview"]
        self.assertNotIn("987654321", preview)
        self.assertNotIn("PRIYA SHARMA", preview)
        self.assertNotIn("ROHIT SHARMA", preview)
        self.assertNotIn("560038", preview)
        self.assertNotIn("02/06/1973", preview)
        self.assertNotIn("MEERA NAIR", preview)

        # 2. Inline plan name, insurer, purchase year, and inferred 18-year term extracted accurately
        self.assertEqual(res.policy_spec.insurer_id, "lic_india")
        self.assertEqual(res.policy_spec.plan_name, "LIC's New Endowment Plan")
        self.assertEqual(res.policy_spec.purchase_year, 2015)
        self.assertIsNone(res.policy_spec.sum_insured_inr)  # OCR "00000" rejected cleanly
        self.assertIsNotNone(res.policy_spec.life)
        assert res.policy_spec.life is not None
        self.assertEqual(res.policy_spec.life.policy_term_years, 18)
        self.assertGreaterEqual(res.policy_spec.life.years_paid or 0, 10)

        # 3. Late-term (>50% completed) LIC advice explicitly warns against blind surrender
        self.assertIn("blindly surrender", res.buy_verdict_timeline["today"]["verdict"].lower())


if __name__ == "__main__":
    unittest.main()
