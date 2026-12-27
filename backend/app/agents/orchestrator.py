"""8-Node Cyclic Reflective Multi-Agent Policy Audit Orchestrator (LangGraph StateGraph).

Architecture (Cyclic Self-Correcting Graph):
  1. PrivacyGuardNode              -> Defense-in-depth Indian PII redaction + zero-leak proof
  2. PageIndexerAndRouterNode      -> Page-indexed splitting + insurance category classification
  3. StructuredClauseExtractorNode -> BasePolicySpec + Category Plugin extraction
  4. HybridRAGRetrieverNode        -> BM25 + Cosine Vector RRF retrieval over policy clauses
  5. DeterministicAuditMathNode    -> Zero-LLM Traffic-Light scoring, Hold/Exit verdict & NL-37 side-view
  6. CitationGuardrailJudgeNode    -> Verbatim quote verification against source pages
     └─ Conditional Edge: if faithfulness < 100% and reflection_attempts < 1:
        7a. CitationRepairNode     -> Re-grounds unverified citations via Hybrid RAG -> loops back to Judge
     └─ Otherwise:
        7b. TruthSheetSynthesizerNode -> Compiles 2-Page Browser Truth Sheet PDF JSON payload

Uses LangGraph `StateGraph` + `add_conditional_edges` automatically when `langgraph` is installed,
and executes the exact same cyclic state machine locally with zero external runtime lock-in.
"""

from __future__ import annotations

import time
from typing import Any, TypedDict

from app.agents.guardrails import verify_finding_citations
from app.domain.models import PolicyAuditResult
from app.engines.policy_auditor import audit_policy_spec, benchmark_existing_policy_cost
from app.engines.policy_recommender import get_insurer_analytics_sideview
from app.engines.xray_report_builder import (
    build_buy_verdict_timeline,
    build_complete_feature_matrix,
    build_crisis_walkthrough,
    build_financial_terms_glossary,
    build_peer_comparison,
)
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
    purchase_year: int | None
    simulation_question: str | None
    redaction_report: Any
    extracted_doc: ExtractedDocument
    policy_spec: Any
    rag_hits: list[dict[str, Any]]
    audit_tuple: Any
    insurer_analytics: dict[str, Any] | None
    price_benchmark: dict[str, Any]
    matched_court_rulings: list[dict[str, Any]]
    complete_feature_matrix: list[dict[str, Any]]
    crisis_walkthrough: dict[str, Any]
    peer_comparison: dict[str, Any]
    buy_verdict_timeline: dict[str, Any]
    financial_terms_glossary: list[dict[str, str]]
    grounding_report: dict[str, Any]
    reflection_attempts: int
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
    """Runs the cyclic reflective Agentic AI Policy X-Ray pipeline."""

    def __init__(self, repo: LakehouseRepository | None = None) -> None:
        self.repo = repo or get_lakehouse_repo()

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
        score, light, pros, watchouts, red_traps = (
            audit_tuple[0],
            audit_tuple[1],
            audit_tuple[2],
            audit_tuple[3],
            audit_tuple[4],
        )
        all_codes = [f.code for f in (pros + watchouts + red_traps)]
        matched_rulings = self.repo.list_court_rulings(category=spec.category, trap_codes=all_codes)[:4]

        user_py = state.get("purchase_year")
        if user_py is not None:
            effective_py = user_py
            py_source = "user_entered"
        elif spec.purchase_year is not None:
            effective_py = spec.purchase_year
            py_source = "detected_from_document"
        else:
            effective_py = None
            py_source = "not_specified"

        feature_matrix = build_complete_feature_matrix(spec, effective_purchase_year=effective_py)
        crisis_walkthrough = build_crisis_walkthrough(spec, score)
        peer_comparison = build_peer_comparison(spec, score, insurer_analytics, self.repo)
        buy_verdict_timeline = build_buy_verdict_timeline(
            spec,
            score,
            red_traps,
            price_benchmark,
            peer_comparison,
            effective_purchase_year=effective_py,
            purchase_year_source=py_source,
        )
        financial_terms_glossary = build_financial_terms_glossary(spec, red_traps, watchouts, pros)

        return {
            **state,
            "audit_tuple": audit_tuple,
            "insurer_analytics": insurer_analytics,
            "price_benchmark": price_benchmark,
            "matched_court_rulings": matched_rulings,
            "complete_feature_matrix": feature_matrix,
            "crisis_walkthrough": crisis_walkthrough,
            "peer_comparison": peer_comparison,
            "buy_verdict_timeline": buy_verdict_timeline,
            "financial_terms_glossary": financial_terms_glossary,
            "agent_trace": _record_step(
                state,
                "DeterministicAuditMathNode",
                t0,
                f"Score={score}/100 ({light.upper()}), grade={peer_comparison.get('policy_grade')}, features={len(feature_matrix)}, peers={peer_comparison.get('total_peers_compared')}",
            ),
        }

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

    def _should_repair_citations(self, state: AuditAgentState) -> str:
        grounding = state.get("grounding_report", {})
        attempts = int(state.get("reflection_attempts", 0))
        if (
            grounding.get("total_findings_checked", 0) > 0
            and grounding.get("citation_faithfulness_pct", 100.0) < 100.0
            and attempts < 1
        ):
            return "repair"
        return "synthesize"

    def _node_citation_repair(self, state: AuditAgentState) -> AuditAgentState:
        """Cyclic Reflection Node: re-grounds any unverified finding against exact source page excerpts."""
        t0 = time.perf_counter()
        _, _, pros, watchouts, red_traps, _, _ = state["audit_tuple"]
        retriever = HybridClauseRetriever(state["extracted_doc"])
        repaired = 0
        for finding in pros + watchouts + red_traps:
            if not finding.citation.verified:
                hits = retriever.search(f"{finding.title} {finding.plain_english_explanation}", top_k=1)
                if hits and hits[0].get("excerpt"):
                    finding.citation.page_number = hits[0]["page_number"]
                    finding.citation.verbatim_quote = hits[0]["excerpt"][:240]
                    repaired += 1
        attempts = int(state.get("reflection_attempts", 0)) + 1
        return {
            **state,
            "reflection_attempts": attempts,
            "agent_trace": _record_step(
                state,
                "CitationRepairReflectionNode",
                t0,
                f"Reflection cycle #{attempts}: re-grounded {repaired} unverified citation(s) from source pages",
            ),
        }

    def _node_truth_sheet_synthesizer(self, state: AuditAgentState) -> AuditAgentState:
        t0 = time.perf_counter()
        spec = state["policy_spec"]
        score, light, pros, watchouts, red_traps, verdict, obligations = state["audit_tuple"]
        truth_sheet = {
            "brand": "WhatsInPolicy",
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
        purchase_year: int | None = None,
        simulation_question: str | None = None,
    ) -> PolicyAuditResult:
        """Execute cyclic reflective graph via LangGraph (when installed) or deterministic StateGraph runner."""
        initial_state: AuditAgentState = {
            "raw_text": policy_text,
            "category_hint": category_hint,
            "user_room_preference": user_room_preference,
            "user_age": user_age,
            "purchase_year": purchase_year,
            "simulation_question": simulation_question,
            "reflection_attempts": 0,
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
                "redacted_text_for_copilot": redaction.redacted_text[:28000],
            },
            truth_sheet_pdf_payload=final_state["truth_sheet_payload"],
            agent_trace=final_state["agent_trace"],
            complete_feature_matrix=final_state.get("complete_feature_matrix", []),
            crisis_walkthrough=final_state.get("crisis_walkthrough", {}),
            peer_comparison=final_state.get("peer_comparison", {}),
            buy_verdict_timeline=final_state.get("buy_verdict_timeline", {}),
            financial_terms_glossary=final_state.get("financial_terms_glossary", []),
        )

    def _execute_graph(self, initial_state: AuditAgentState) -> AuditAgentState:
        try:
            from langgraph.graph import END, START, StateGraph  # type: ignore[import-not-found]

            builder = StateGraph(AuditAgentState)
            builder.add_node("privacy_guard", self._node_privacy_guard)
            builder.add_node("page_indexer", self._node_page_indexer)
            builder.add_node("clause_extractor", self._node_clause_extractor)
            builder.add_node("hybrid_rag", self._node_hybrid_rag)
            builder.add_node("deterministic_audit", self._node_deterministic_audit)
            builder.add_node("citation_guardrail", self._node_citation_guardrail)
            builder.add_node("citation_repair", self._node_citation_repair)
            builder.add_node("truth_sheet_synthesizer", self._node_truth_sheet_synthesizer)

            builder.add_edge(START, "privacy_guard")
            builder.add_edge("privacy_guard", "page_indexer")
            builder.add_edge("page_indexer", "clause_extractor")
            builder.add_edge("clause_extractor", "hybrid_rag")
            builder.add_edge("hybrid_rag", "deterministic_audit")
            builder.add_edge("deterministic_audit", "citation_guardrail")
            builder.add_conditional_edges(
                "citation_guardrail",
                self._should_repair_citations,
                {
                    "repair": "citation_repair",
                    "synthesize": "truth_sheet_synthesizer",
                },
            )
            builder.add_edge("citation_repair", "citation_guardrail")
            builder.add_edge("truth_sheet_synthesizer", END)

            compiled = builder.compile()
            return compiled.invoke(initial_state)
        except ImportError:
            state = initial_state
            state = self._node_privacy_guard(state)
            state = self._node_page_indexer(state)
            state = self._node_clause_extractor(state)
            state = self._node_hybrid_rag(state)
            state = self._node_deterministic_audit(state)
            state = self._node_citation_guardrail(state)
            if self._should_repair_citations(state) == "repair":
                state = self._node_citation_repair(state)
                state = self._node_citation_guardrail(state)
            state = self._node_truth_sheet_synthesizer(state)
            return state
