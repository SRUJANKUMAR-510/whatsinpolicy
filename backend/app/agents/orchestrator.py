"""7-Node Multi-Agent Policy Audit Orchestrator (LangGraph-compatible State Machine).

Architecture:
  1. PrivacyGuardNode              -> Defense-in-depth Indian PII redaction + zero-leak proof
  2. PageIndexerAndRouterNode      -> Page-indexed splitting + insurance category classification
  3. StructuredClauseExtractorNode -> BasePolicySpec + Category Plugin extraction (Gemini / Deterministic)
  4. HybridRAGRetrieverNode        -> BM25 + Cosine Vector RRF retrieval over policy clauses
  5. DeterministicAuditMathNode    -> Zero-LLM Traffic-Light scoring, Hold/Exit verdict & NL-37 side-view
  6. CitationGuardrailJudgeNode    -> Verbatim quote verification against source pages (anti-hallucination)
  7. TruthSheetSynthesizerNode     -> Compiles 2-Page Browser Truth Sheet PDF JSON payload

Uses LangGraph `StateGraph` automatically when `langgraph` is installed, and falls
back seamlessly to an identical zero-dependency typed StateGraph runner locally/in CI.
"""

from __future__ import annotations

import time
from typing import Any, TypedDict

from app.agents.guardrails import verify_finding_citations
from app.domain.models import PolicyAuditResult
from app.engines.policy_auditor import audit_policy_spec, benchmark_existing_policy_cost
from app.engines.policy_recommender import get_insurer_analytics_sideview
from app.ingestion.clause_parser import parse_policy_document
from app.ingestion.pdf_extractor import ExtractedDocument, extract_pages_from_text
from app.ingestion.pii_scrubber import scrub_indian_pii
from app.integrations.lakehouse_repo import LakehouseRepository, get_lakehouse_repo
from app.retrieval.hybrid_search import HybridClauseRetriever


class AuditAgentState(TypedDict, total=False):
    raw_text: str
    category_hint: str
    user_room_preference: str
    user_age: int | None
    simulation_question: str | None
    redaction_report: Any
    extracted_doc: ExtractedDocument
    policy_spec: Any
    rag_hits: list[dict[str, Any]]
    audit_tuple: Any
    insurer_analytics: dict[str, Any] | None
    price_benchmark: dict[str, Any]
    matched_court_rulings: list[dict[str, Any]]
    grounding_report: dict[str, Any]
    truth_sheet_payload: dict[str, Any]
    agent_trace: list[dict[str, Any]]


def _record_step(
    state: AuditAgentState, node_name: str, started_at: float, summary: str
) -> list[dict[str, Any]]:
    trace = list(state.get("agent_trace", []))
    trace.append(
        {
            "node": node_name,
            "latency_ms": round((time.perf_counter() - started_at) * 1000.0, 2),
            "summary": summary,
        }
    )
    return trace


class PolicyAuditOrchestrator:
    """Runs the full 7-node Agentic AI Policy X-Ray pipeline."""

    def __init__(self, repo: LakehouseRepository | None = None) -> None:
        self.repo = repo or get_lakehouse_repo()

    # --- Node 1: Defense-in-Depth Indian PII Shield ---
    def _node_privacy_guard(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        report = scrub_indian_pii(state["raw_text"])
        return {
            **state,
            "redaction_report": report,
            "agent_trace": _record_step(
                state,
                "PrivacyGuardNode",
                t0,
                f"Scrubbed {report.total_redactions} PII entities; post_leak={report.pii_leak_detected_post_scan}",
            ),
        }

    # --- Node 2: Page Indexing ---
    def _node_page_indexer(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        doc = extract_pages_from_text(state["redaction_report"].redacted_text)
        return {
            **state,
            "extracted_doc": doc,
            "agent_trace": _record_step(
                state,
                "PageIndexerAndRouterNode",
                t0,
                f"Indexed {doc.page_count} page(s) via {doc.extraction_engine}",
            ),
        }

    # --- Node 3: Structured Clause Extraction ---
    def _node_clause_extractor(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        spec = parse_policy_document(
            state["extracted_doc"],
            category_hint=state.get("category_hint", "auto"),
            repo=self.repo,
        )
        return {
            **state,
            "policy_spec": spec,
            "agent_trace": _record_step(
                state,
                "StructuredClauseExtractorNode",
                t0,
                f"Extracted category={spec.category}, insurer={spec.insurer_name}, citations={len(spec.citations)}",
            ),
        }

    # --- Node 4: Hybrid BM25 + Vector RRF Retrieval ---
    def _node_hybrid_rag(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        question = state.get("simulation_question") or (
            "room rent co-pay waiting period exclusion consumables surrender hydrostatic lock sub-limit"
        )
        retriever = HybridClauseRetriever(state["extracted_doc"])
        hits = retriever.search(question, top_k=4)
        return {
            **state,
            "rag_hits": hits,
            "agent_trace": _record_step(
                state,
                "HybridRAGRetrieverNode",
                t0,
                f"BM25+Vector RRF retrieved {len(hits)} clause chunk(s)",
            ),
        }

    # --- Node 5: Deterministic Audit Math + Insurer NL-37 Analytics ---
    def _node_deterministic_audit(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        spec = state["policy_spec"]
        audit_tuple = audit_policy_spec(
            spec,
            user_room_preference=state.get("user_room_preference", "single_private"),
            user_age=state.get("user_age"),
        )
        insurer_analytics = (
            get_insurer_analytics_sideview(spec.insurer_id, repo=self.repo)
            if spec.insurer_id
            else None
        )
        price_benchmark = benchmark_existing_policy_cost(spec, user_age=state.get("user_age"))
        all_codes = [f.code for f in (audit_tuple[2] + audit_tuple[3] + audit_tuple[4])]
        matched_rulings = self.repo.list_court_rulings(category=spec.category, trap_codes=all_codes)[:3]
        score, light = audit_tuple[0], audit_tuple[1]
        return {
            **state,
            "audit_tuple": audit_tuple,
            "insurer_analytics": insurer_analytics,
            "price_benchmark": price_benchmark,
            "matched_court_rulings": matched_rulings,
            "agent_trace": _record_step(
                state,
                "DeterministicAuditMathNode",
                t0,
                f"Score={score}/100 ({light.upper()}), cost_check={price_benchmark.get('status')}, rulings={len(matched_rulings)}",
            ),
        }

    # --- Node 6: Verbatim Citation Guardrail Judge ---
    def _node_citation_guardrail(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        _, _, pros, watchouts, red_traps, _, _ = state["audit_tuple"]
        all_findings = pros + watchouts + red_traps
        grounding = verify_finding_citations(state["extracted_doc"], all_findings)
        return {
            **state,
            "grounding_report": grounding,
            "agent_trace": _record_step(
                state,
                "CitationGuardrailJudgeNode",
                t0,
                f"Faithfulness={grounding['citation_faithfulness_pct']}% ({grounding['verbatim_verified_count']}/{grounding['total_findings_checked']})",
            ),
        }

    # --- Node 7: 2-Page Browser Truth Sheet PDF Payload Synthesizer ---
    def _node_truth_sheet_synthesizer(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        spec = state["policy_spec"]
        score, light, pros, watchouts, red_traps, verdict, obligations = state["audit_tuple"]
        truth_sheet = {
            "brand": "WhatsInPolicy (whatsinpolicy.in)",
            "privacy_stamp": "Zero Login · Redacted Locally · Never Stored or Shared",
            "page_1_executive_summary": {
                "plan_name": spec.plan_name,
                "insurer_name": spec.insurer_name,
                "category": spec.category,
                "transparency_score": score,
                "traffic_light": light,
                "verdict_action": verdict.action,
                "verdict_headline": verdict.headline,
                "top_pros": [f.title for f in pros[:4]],
                "top_watchouts": [f.title for f in watchouts[:4]],
                "top_red_traps": [f.title for f in red_traps[:4]],
            },
            "page_2_evidence_and_actions": {
                "verbatim_citations": [
                    {
                        "page": f.citation.page_number,
                        "section": f.citation.section,
                        "quote": f.citation.verbatim_quote,
                        "verified": f.citation.verified,
                    }
                    for f in (red_traps + watchouts + pros)
                ],
                "retrieved_clause_highlights": state.get("rag_hits", []),
                "next_steps": verdict.next_steps,
                "proposal_obligations": obligations,
            },
        }
        return {
            **state,
            "truth_sheet_payload": truth_sheet,
            "agent_trace": _record_step(
                state,
                "TruthSheetSynthesizerNode",
                t0,
                "Compiled 2-Page Client-Side Truth Sheet PDF JSON payload",
            ),
        }

    def run(
        self,
        *,
        policy_text: str,
        category_hint: str = "auto",
        user_room_preference: str = "single_private",
        user_age: int | None = None,
        simulation_question: str | None = None,
    ) -> PolicyAuditResult:
        """Execute all 7 nodes via LangGraph (if installed) or deterministic StateGraph fallback."""
        initial_state: AuditAgentState = {
            "raw_text": policy_text,
            "category_hint": category_hint,
            "user_room_preference": user_room_preference,
            "user_age": user_age,
            "simulation_question": simulation_question,
            "agent_trace": [],
        }

        final_state = self._execute_graph(initial_state)
        score, light, pros, watchouts, red_traps, verdict, obligations = final_state["audit_tuple"]
        redaction = final_state["redaction_report"]

        return PolicyAuditResult(
            policy_spec=final_state["policy_spec"],
            transparency_score=score,
            overall_traffic_light=light,
            pros=pros,
            watchouts=watchouts,
            red_traps=red_traps,
            hold_or_exit=verdict,
            proposal_obligations=obligations,
            insurer_analytics=final_state.get("insurer_analytics"),
            price_benchmark=final_state.get("price_benchmark", {}),
            matched_court_rulings=final_state.get("matched_court_rulings", []),
            grounding_report=final_state["grounding_report"],
            redaction_summary={
                "total_redactions": redaction.total_redactions,
                "entities_redacted": [
                    {"entity_type": f.entity_type, "count": f.count, "placeholder": f.placeholder}
                    for f in redaction.findings
                ],
                "document_sha256_post_redaction": redaction.document_sha256_post_redaction,
                "pii_leak_detected_post_scan": redaction.pii_leak_detected_post_scan,
                "redacted_text_preview": redaction.redacted_text[:1200],
            },
            truth_sheet_pdf_payload=final_state["truth_sheet_payload"],
            agent_trace=final_state["agent_trace"],
        )

    def _execute_graph(self, initial_state: AuditAgentState) -> AuditAgentState:
        nodes = [
            ("privacy_guard", self._node_privacy_guard),
            ("page_indexer", self._node_page_indexer),
            ("clause_extractor", self._node_clause_extractor),
            ("hybrid_rag", self._node_hybrid_rag),
            ("deterministic_audit", self._node_deterministic_audit),
            ("citation_guardrail", self._node_citation_guardrail),
            ("truth_sheet_synthesizer", self._node_truth_sheet_synthesizer),
        ]
        try:
            from langgraph.graph import END, START, StateGraph  # type: ignore[import-not-found]

            builder = StateGraph(AuditAgentState)
            for name, fn in nodes:
                builder.add_node(name, fn)
            builder.add_edge(START, nodes[0][0])
            for idx in range(len(nodes) - 1):
                builder.add_edge(nodes[idx][0], nodes[idx + 1][0])
            builder.add_edge(nodes[-1][0], END)
            compiled = builder.compile()
            return compiled.invoke(initial_state)
        except ImportError:
            state = initial_state
            for _, fn in nodes:
                state = fn(state)
            return state
