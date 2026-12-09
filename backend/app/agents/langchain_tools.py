"""LangChain-Compatible Structured Tool Registry for WhatsInPolicy Agents.

Wraps WhatsInPolicy's deterministic engines, Knowledge Graph, and Hybrid Vector DB
as structured LangChain tools (`@tool` when `langchain_core` is installed, with an
identical callable registry fallback when running lightweight locally).
"""

from __future__ import annotations

from typing import Any

from app.agents.orchestrator import PolicyAuditOrchestrator
from app.engines.claim_simulator import simulate_health_claim
from app.engines.policy_recommender import get_insurer_analytics_sideview, recommend_policies
from app.integrations.lakehouse_repo import get_lakehouse_repo


def _optional_langchain_tool(fn: Any) -> Any:
    try:
        from langchain_core.tools import tool  # type: ignore[import-not-found]

        return tool(fn)
    except ImportError:
        return fn


@_optional_langchain_tool
def tool_match_indian_insurance_plans(
    category: str,
    age: int = 30,
    annual_budget_inr: int = 20000,
    city_tier: str = "metro",
    target_sum_insured_lakhs: int = 10,
) -> dict[str, Any]:
    """Match an Indian consumer profile to 10+ distinct IRDAI insurer plans deterministically."""
    payload: dict[str, Any] = {
        "category": category,
        "annual_budget_inr": annual_budget_inr,
        "top_n": 10,
    }
    if category == "health":
        payload.update({"age": age, "city_tier": city_tier, "target_sum_insured_lakhs": target_sum_insured_lakhs})
    elif category == "term_life":
        payload.update({"age": age})
    return recommend_policies(payload)


@_optional_langchain_tool
def tool_inspect_insurer_track_record(insurer_id: str) -> dict[str, Any]:
    """Return full IRDAI NL-37 analytics, 3-year YoY trends, denial reasons & plans for an Indian insurer."""
    res = get_insurer_analytics_sideview(insurer_id)
    if not res:
        return {"error": f"Unknown insurer_id '{insurer_id}'"}
    return res


@_optional_langchain_tool
def tool_audit_policy_xray(policy_text: str, category_hint: str = "auto") -> dict[str, Any]:
    """Run the cyclic reflective 8-node Policy X-Ray audit with PII redaction and verbatim citations."""
    return PolicyAuditOrchestrator().run(policy_text=policy_text, category_hint=category_hint).to_dict()


@_optional_langchain_tool
def tool_run_dispute_thinking_graph(
    insurer_name: str,
    policy_category: str,
    situation_summary: str,
    what_insurer_did_wrong: str,
    claim_amount_inr: float,
    proofs_available: list[str] | None = None,
) -> dict[str, Any]:
    """Run multi-hop GraphRAG reasoning across IRDAI regulations, insurer history & Supreme Court rulings."""
    kg = get_lakehouse_repo().get_knowledge_graph()
    return kg.run_dispute_thinking_graph(
        insurer_name=insurer_name,
        policy_category=policy_category,
        situation_summary=situation_summary,
        what_insurer_did_wrong=what_insurer_did_wrong,
        proofs_available=proofs_available or [],
        claim_amount_inr=claim_amount_inr,
    )


@_optional_langchain_tool
def tool_simulate_health_bill_shock(
    sum_insured_inr: float,
    total_hospital_bill_inr: float,
    actual_room_rent_per_day_inr: float,
    days_admitted: int = 4,
    room_rent_limit_type: str = "pct_of_si",
    room_rent_pct_of_si: float = 1.0,
) -> dict[str, Any]:
    """Deterministically simulate Indian hospital proportionate room-rent & co-pay deductions."""
    return simulate_health_claim(
        sum_insured_inr=sum_insured_inr,
        total_hospital_bill_inr=total_hospital_bill_inr,
        days_admitted=days_admitted,
        actual_room_rent_per_day_inr=actual_room_rent_per_day_inr,
        room_rent_limit_type=room_rent_limit_type,
        room_rent_pct_of_si=room_rent_pct_of_si,
    )


def get_registered_langchain_tools() -> list[Any]:
    return [
        tool_match_indian_insurance_plans,
        tool_inspect_insurer_track_record,
        tool_audit_policy_xray,
        tool_run_dispute_thinking_graph,
        tool_simulate_health_bill_shock,
    ]
