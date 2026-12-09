"""WhatsInPolicy Model Context Protocol (MCP) Server.

Exposes India's zero-login, commission-free Insurance Truth Engine, 26+ Insurer NL-37
Analytics, Policy X-Ray, Hybrid Vector Rulings/Schemes Search, and GraphRAG Dispute
Thinking Engine directly to Antigravity, Claude Desktop, Cursor, or any MCP client!

Run via:
    python backend/mcp_server/server.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.agents.orchestrator import PolicyAuditOrchestrator
from app.engines.policy_recommender import get_insurer_analytics_sideview, recommend_policies
from app.integrations.lakehouse_repo import get_lakehouse_repo


def _recommend_plans(
    category: str,
    age: int = 30,
    annual_budget_inr: int = 20000,
    city_tier: str = "metro",
    target_sum_insured_lakhs: int = 10,
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "category": category,
        "annual_budget_inr": annual_budget_inr,
        "top_n": 10,
    }
    if category == "health":
        payload.update(
            {"age": age, "city_tier": city_tier, "target_sum_insured_lakhs": target_sum_insured_lakhs}
        )
    elif category == "term_life":
        payload.update({"age": age})
    return recommend_policies(payload)


def _inspect_insurer(insurer_id: str) -> dict[str, Any]:
    res = get_insurer_analytics_sideview(insurer_id)
    return res or {"error": f"Insurer '{insurer_id}' not found."}


def _audit_policy(policy_text: str, category_hint: str = "auto") -> dict[str, Any]:
    return PolicyAuditOrchestrator().run(policy_text=policy_text, category_hint=category_hint).to_dict()


def _search_rulings_and_schemes(
    query: str,
    state_code: str = "all",
    scheme_group: str = "all",
) -> dict[str, Any]:
    repo = get_lakehouse_repo()
    return {
        "matched_court_rulings": repo.search_court_rulings(query=query, limit=6),
        "matched_public_schemes": repo.search_govt_schemes(
            query=query, scheme_group=scheme_group, state_code=state_code, limit=8
        ),
    }


def _dispute_thinking(
    insurer_name: str,
    policy_category: str,
    situation_summary: str,
    what_insurer_did_wrong: str,
    claim_amount_inr: float,
    proofs_available: list[str] | None = None,
) -> dict[str, Any]:
    kg = get_lakehouse_repo().get_knowledge_graph()
    return kg.run_dispute_thinking_graph(
        insurer_name=insurer_name,
        policy_category=policy_category,
        situation_summary=situation_summary,
        what_insurer_did_wrong=what_insurer_did_wrong,
        proofs_available=proofs_available or [],
        claim_amount_inr=claim_amount_inr,
    )


def run_mcp_server() -> None:
    try:
        from mcp.server.fastmcp import FastMCP  # type: ignore[import-not-found]

        mcp = FastMCP("whatsinpolicy")
        mcp.tool()(_recommend_plans)
        mcp.tool()(_inspect_insurer)
        mcp.tool()(_audit_policy)
        mcp.tool()(_search_rulings_and_schemes)
        mcp.tool()(_dispute_thinking)
        mcp.run()
    except ImportError:
        # Pure-stdlib JSON-RPC 2.0 stdio MCP server fallback
        tools_map = {
            "recommend_indian_insurance": _recommend_plans,
            "inspect_insurer_track_record": _inspect_insurer,
            "audit_policy_text_xray": _audit_policy,
            "search_indian_rulings_and_schemes": _search_rulings_and_schemes,
            "run_dispute_thinking_engine": _dispute_thinking,
        }
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            try:
                req = json.loads(line)
                req_id = req.get("id")
                method = req.get("method", "")
                if method == "initialize":
                    resp = {
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {
                            "protocolVersion": "2024-11-05",
                            "serverInfo": {"name": "whatsinpolicy-mcp", "version": "2.0.0"},
                            "capabilities": {"tools": {}},
                        },
                    }
                elif method == "tools/list":
                    resp = {
                        "jsonrpc": "2.0",
                        "id": req_id,
                        "result": {
                            "tools": [
                                {"name": name, "description": fn.__doc__ or name}
                                for name, fn in tools_map.items()
                            ]
                        },
                    }
                elif method == "tools/call":
                    params = req.get("params", {})
                    tname = params.get("name", "")
                    args = params.get("arguments", {})
                    if tname in tools_map:
                        out = tools_map[tname](**args)
                        resp = {
                            "jsonrpc": "2.0",
                            "id": req_id,
                            "result": {"content": [{"type": "text", "text": json.dumps(out)}]},
                        }
                    else:
                        resp = {
                            "jsonrpc": "2.0",
                            "id": req_id,
                            "error": {"code": -32601, "message": f"Unknown tool '{tname}'"},
                        }
                else:
                    resp = {"jsonrpc": "2.0", "id": req_id, "result": {}}
                sys.stdout.write(json.dumps(resp) + "\n")
                sys.stdout.flush()
            except Exception as exc:
                sys.stdout.write(
                    json.dumps({"jsonrpc": "2.0", "id": None, "error": {"code": -32603, "message": str(exc)}}) + "\n"
                )
                sys.stdout.flush()


if __name__ == "__main__":
    run_mcp_server()
