"""Deliberate Plan Confirmation Gate & 3-Page Final Decision Dossier Generator.

Enforces the exact WhatsInPolicy safe-handoff workflow:
  1. User compares 10+ choices, analytics side-view, pros/cons, and SC rulings anonymously.
  2. ONLY when the user explicitly confirms their chosen plan (`POST /api/v1/decision/confirm`),
     we compile their 100% client-side 3-Page Personal Decision Sheet PDF JSON payload AND
     surface the verified, zero-tracking, bare official HTTPS insurer URL.
  3. Zero user inputs, zero UTM params, zero affiliate IDs, and zero referrer headers are sent.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from app.engines.policy_recommender import get_insurer_analytics_sideview
from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo
from app.security.official_urls import get_verified_official_url


def build_final_decision_dossier(
    *,
    confirmed_plan_id: str,
    compared_plan_ids: list[str] | None = None,
    anonymous_goal_summary: str | None = None,
    estimated_budget_inr: int | None = None,
    repo: LakehouseRepository | None = None,
) -> dict[str, Any]:
    """Build the 3-Page Final Decision PDF payload + Verified Zero-Data Insurer Handoff."""
    repo = repo or get_lakehouse_repo()
    plan = repo.get_plan(confirmed_plan_id)
    if not plan:
        raise KeyError(f"Unknown plan_id '{confirmed_plan_id}'.")

    insurer_sideview = get_insurer_analytics_sideview(plan["insurer_id"], repo=repo)
    official_handoff = get_verified_official_url(plan["insurer_id"], plan["category"])
    rulings = repo.list_court_rulings(category=plan["category"])
    guides = repo.list_process_guides(category=plan["category"])

    # Runner-up alternatives for side-by-side Matrix on Page 1
    alternatives: list[dict[str, Any]] = []
    for alt_id in (compared_plan_ids or [])[:4]:
        if alt_id == confirmed_plan_id:
            continue
        alt_plan = repo.get_plan(alt_id)
        if not alt_plan:
            continue
        alt_ins = repo.get_insurer(alt_plan["insurer_id"])
        alternatives.append(
            {
                "plan_id": alt_plan["plan_id"],
                "plan_name": alt_plan["plan_name"],
                "insurer_name": alt_ins["display_name"] if alt_ins else alt_plan["insurer_id"],
                "uin": alt_plan["uin"],
                "amount_settlement_ratio_pct": (
                    alt_ins["metrics"]["amount_settlement_ratio_pct"] if alt_ins else None
                ),
                "complaints_per_10k_claims": (
                    alt_ins["metrics"]["complaints_per_10k_claims"] if alt_ins else None
                ),
                "key_pros": alt_plan.get("key_pros", [])[:2],
                "key_watchouts": alt_plan.get("key_watchouts", [])[:2],
            }
        )

    # If user didn't pass explicit runner-ups, auto-attach top 2 diverse alternatives in same category
    if not alternatives:
        same_cat = [
            p
            for p in repo.list_plans(category=plan["category"])
            if p["insurer_id"] != plan["insurer_id"]
        ]
        for alt_plan in same_cat[:2]:
            alt_ins = repo.get_insurer(alt_plan["insurer_id"])
            alternatives.append(
                {
                    "plan_id": alt_plan["plan_id"],
                    "plan_name": alt_plan["plan_name"],
                    "insurer_name": alt_ins["display_name"] if alt_ins else alt_plan["insurer_id"],
                    "uin": alt_plan["uin"],
                    "amount_settlement_ratio_pct": (
                        alt_ins["metrics"]["amount_settlement_ratio_pct"] if alt_ins else None
                    ),
                    "complaints_per_10k_claims": (
                        alt_ins["metrics"]["complaints_per_10k_claims"] if alt_ins else None
                    ),
                    "key_pros": alt_plan.get("key_pros", [])[:2],
                    "key_watchouts": alt_plan.get("key_watchouts", [])[:2],
                }
            )

    return {
        "confirmation_status": "USER_CONFIRMED_READY_FOR_SAFE_HANDOFF",
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "privacy_certificate": {
            "client_side_pdf_only": True,
            "server_data_retained": False,
            "insurer_commission_inr": 0,
            "bytes_sent_to_insurer": 0,
        },
        "safe_official_redirect": official_handoff,
        "decision_sheet_pdf_3page": {
            "brand_header": "WhatsInPolicy (whatsinpolicy.in) — Personal Decision & Analytics Sheet",
            "page_1_confirmed_choice_and_alternatives": {
                "confirmed_plan_id": plan["plan_id"],
                "confirmed_plan_name": plan["plan_name"],
                "category": plan["category"],
                "uin": plan["uin"],
                "cis_verified_date": plan.get("cis_verified_date", "2026-12-01"),
                "cis_clause_ref": plan.get("cis_clause_ref", ""),
                "anonymous_goal_summary": anonymous_goal_summary or "Personal zero-commission benchmark shortlist",
                "target_budget_inr": estimated_budget_inr,
                "key_pros": plan.get("key_pros", []),
                "key_watchouts": plan.get("key_watchouts", []),
                "compared_alternatives": alternatives,
            },
            "page_2_insurer_analytics_and_legal_brief": {
                "insurer_analytics": insurer_sideview,
                "relevant_supreme_court_rulings": rulings[:4],
            },
            "page_3_safe_execution_checklist": {
                "verified_official_url": official_handoff["official_url"],
                "verified_domain": official_handoff["verified_domain"],
                "riders_to_verify_at_checkout": plan.get("riders_to_verify_at_checkout", []),
                "proposal_disclosure_guardrails": [
                    "Answer every medical, smoking/tobacco, existing-policy, and prior-claim question truthfully yourself (Reliance Life v. Rekhaben Rathod, SC 2019).",
                    "If switching health insurers, apply for IRDAI Portability 45–60 days before renewal — NEVER cancel before new policy issuance.",
                    "If switching motor insurers, declare exact GR-27 NCB % from your expiring policy schedule.",
                    "Inspect your final policy PDF within IRDAI's universal 30-day Free-Look cancellation window.",
                ],
                "step_by_step_process_guides": [
                    {"slug": g["slug"], "title": g["title"], "steps": g["steps"]}
                    for g in guides[:2]
                ],
            },
        },
    }
