"""MLflow + Golden Indian Insurance Evaluation Suite (Quality Gate for Agentic AI).

Evaluates the WhatsInPolicy 7-node Agentic Pipeline across 5 golden Indian consumer
scenarios on 4 strict production metrics:
  1. zero_pii_leak_rate        (must be 1.0 — zero Aadhaar/PAN/Phone/Email leakage)
  2. category_routing_accuracy (must be 1.0)
  3. citation_faithfulness_avg (must be >= 0.95 — every claim backed by verbatim quote)
  4. trap_detection_recall     (must be 1.0 — catches 1% room cap, hydrostatic lock, endowment trap)

Logs metrics and evaluation artifacts to Databricks MLflow when `mlflow` is installed,
and runs identically as a standalone CLI quality gate in local/CI environments.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

# Allow running directly from repo root or databricks/evals
REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = REPO_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.agents.orchestrator import PolicyAuditOrchestrator  # noqa: E402
from app.engines.claim_simulator import simulate_health_claim  # noqa: E402
from app.engines.exit_analyzer import analyze_endowment_exit  # noqa: E402
from app.engines.motor_simulator import simulate_motor_claim  # noqa: E402

GOLDEN_CASES: list[dict[str, Any]] = [
    {
        "case_id": "health_room_rent_trap_with_pii",
        "expected_category": "health",
        "expected_light": "red",
        "expected_code": "ROOM_RENT_PROPORTIONATE_TRAP",
        "policy_text": (
            "[PAGE 1]\n"
            "Insurer: Star Health and Allied Insurance\n"
            "Name of Proposer: Rajesh Sharma\n"
            "Aadhaar: 4521 8890 1234 | PAN: ABCDE1234F | Mobile: +91 9845012345\n"
            "Email: rajesh.sharma@example.com | Policy No: SH/2026/88991122\n"
            "Sum Insured: Rs. 5,00,000\n"
            "Room Rent Limit: 1% of Sum Insured per day. Proportionate deduction applies on associate charges.\n"
            "Co-Payment: Mandatory co-pay of 20% applies on all claims.\n"
            "Consumables are excluded under Non-Payable List I-IV.\n"
            "Pre-existing disease waiting period is 48 months.\n"
        ),
    },
    {
        "case_id": "health_clean_modern_plan",
        "expected_category": "health",
        "expected_light": "green",
        "expected_code": "NO_ROOM_RENT_CAP",
        "policy_text": (
            "[PAGE 1]\n"
            "Insurer: HDFC ERGO General Insurance\n"
            "Plan Name: Optima Secure\n"
            "Sum Insured: Rs. 15,00,000\n"
            "Room Rent: No room rent limit across all hospital room categories.\n"
            "Zero mandatory co-pay on eligible claims.\n"
            "Protect Benefit: Non-medical consumables covered in full.\n"
            "Automatic Restoration benefit available unlimited times.\n"
            "Pre-existing disease waiting period: 36 months.\n"
        ),
    },
    {
        "case_id": "motor_monsoon_hydrostatic_trap",
        "expected_category": "motor",
        "expected_light": "red",
        "expected_code": "HYDROSTATIC_LOCK_UNCOVERED",
        "policy_text": (
            "[PAGE 1]\n"
            "Insurer: ICICI Lombard General Insurance\n"
            "Private Car Comprehensive Policy | Vehicle No: KA 01 AB 4567\n"
            "Insured Declared Value (IDV): Rs. 8,50,000\n"
            "Standard depreciation applies on plastic, rubber and metal parts. Zero depreciation not opted.\n"
            "Consequential loss including engine hydrostatic lock due to water ingression is excluded.\n"
        ),
    },
    {
        "case_id": "lic_endowment_low_irr_trap",
        "expected_category": "endowment_ulip",
        "expected_light": "red",
        "expected_code": "LOW_IRR_SAVINGS_MIX",
        "policy_text": (
            "[PAGE 1]\n"
            "Insurer: Life Insurance Corporation of India (LIC)\n"
            "Plan Name: Jeevan Endowment Savings Plan\n"
            "Sum Assured: Rs. 10,00,000 | Annual Premium: Rs. 50,000\n"
            "Maturity Benefit payable after 20 years plus simple reversionary bonus.\n"
            "Surrender Value and Reduced Paid-Up options governed by IRDAI norms. Free-Look Period: 30 days.\n"
        ),
    },
    {
        "case_id": "corporate_ghi_layoff_gap",
        "expected_category": "corporate_ghi",
        "expected_light": "amber",
        "expected_code": "GHI_JOB_DEPENDENCY_RISK",
        "policy_text": (
            "[PAGE 1]\n"
            "Corporate Group Health Insurance (GHI) — Employee Benefit Policy\n"
            "Insurer: Bajaj Allianz General Insurance\n"
            "Employer Sum Insured: Rs. 5,00,000 family floater covering employee, spouse and parents.\n"
            "Pre-existing diseases covered from Day 1. Parental 20% co-pay applies.\n"
        ),
    },
]


def run_evaluation(experiment_name: str | None = None) -> dict[str, Any]:
    orchestrator = PolicyAuditOrchestrator()
    results = []
    pii_clean = 0
    cat_hits = 0
    code_hits = 0
    light_hits = 0
    faithfulness_scores: list[float] = []

    for case in GOLDEN_CASES:
        audit = orchestrator.run(policy_text=case["policy_text"])
        codes = {f.code for f in (audit.pros + audit.watchouts + audit.red_traps)}
        no_leak = not audit.redaction_summary["pii_leak_detected_post_scan"]
        cat_ok = audit.policy_spec.category == case["expected_category"]
        code_ok = case["expected_code"] in codes
        light_ok = audit.overall_traffic_light == case["expected_light"]
        faith = float(audit.grounding_report["citation_faithfulness_pct"]) / 100.0

        pii_clean += int(no_leak)
        cat_hits += int(cat_ok)
        code_hits += int(code_ok)
        light_hits += int(light_ok)
        faithfulness_scores.append(faith)

        results.append(
            {
                "case_id": case["case_id"],
                "category_match": cat_ok,
                "expected_code_found": code_ok,
                "traffic_light_match": light_ok,
                "zero_pii_leak": no_leak,
                "redactions_performed": audit.redaction_summary["total_redactions"],
                "score": audit.transparency_score,
                "traffic_light": audit.overall_traffic_light,
                "citation_faithfulness": faith,
            }
        )

    # Deterministic Math Exactness Checks
    health_sim = simulate_health_claim(
        sum_insured_inr=500000,
        total_hospital_bill_inr=450000,
        days_admitted=5,
        actual_room_rent_per_day_inr=10000,
        room_rent_limit_type="pct_of_si",
        room_rent_pct_of_si=1.0,
        consumables_covered=False,
    )
    motor_sim = simulate_motor_claim(
        vehicle_type="car",
        vehicle_age_years=3.0,
        idv_inr=800000,
        total_repair_estimate_inr=250000,
        scenario="flood_hydrostatic_lock",
        engine_hydrostatic_protect=False,
    )
    exit_sim = analyze_endowment_exit(
        plan_name="LIC Endowment",
        annual_premium_inr=50000,
        premium_paying_term_years=20,
        policy_term_years=20,
        years_already_paid=2,
        expected_maturity_payout_inr=1750000,
    )
    math_checks_passed = (
        health_sim["proportionate_deduction_triggered"] is True
        and health_sim["user_out_of_pocket_inr"] > 150000
        and motor_sim["insurer_pays_inr"] == 0.0
        and exit_sim["decision"] == "SURRENDER_AND_REINVEST"
    )

    n = len(GOLDEN_CASES)
    summary = {
        "zero_pii_leak_rate": round(pii_clean / n, 3),
        "category_routing_accuracy": round(cat_hits / n, 3),
        "trap_detection_recall": round(code_hits / n, 3),
        "traffic_light_accuracy": round(light_hits / n, 3),
        "citation_faithfulness_avg": round(sum(faithfulness_scores) / n, 3),
        "deterministic_math_gate_passed": math_checks_passed,
        "cases_evaluated": n,
        "case_details": results,
    }

    # Log to Databricks MLflow if installed and configured
    if experiment_name:
        try:
            import mlflow  # type: ignore[import-not-found]

            mlflow.set_experiment(experiment_name)
            with mlflow.start_run(run_name="whatsinpolicy_agent_eval"):
                mlflow.log_metrics(
                    {
                        "zero_pii_leak_rate": summary["zero_pii_leak_rate"],
                        "category_routing_accuracy": summary["category_routing_accuracy"],
                        "trap_detection_recall": summary["trap_detection_recall"],
                        "citation_faithfulness_avg": summary["citation_faithfulness_avg"],
                        "deterministic_math_passed": 1.0 if math_checks_passed else 0.0,
                    }
                )
                mlflow.log_dict(summary, "eval_summary.json")
        except ImportError:
            pass

    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--experiment", default="")
    args = parser.parse_args()
    out = run_evaluation(args.experiment or None)
    print(json.dumps(out, indent=2))
    if not (
        out["zero_pii_leak_rate"] == 1.0
        and out["category_routing_accuracy"] == 1.0
        and out["trap_detection_recall"] == 1.0
        and out["citation_faithfulness_avg"] >= 0.95
        and out["deterministic_math_gate_passed"]
    ):
        sys.exit(1)
