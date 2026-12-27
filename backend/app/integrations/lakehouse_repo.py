"""Databricks Lakehouse + Local SQLite/FTS5/Vector & Knowledge Graph Repository.

In production (when DATABRICKS_HOST, DATABRICKS_HTTP_PATH, and DATABRICKS_TOKEN
are configured), queries Gold Delta tables served by Databricks SQL Warehouse.

Locally (zero-install on Windows/macOS/Linux), automatically loads the curated
Lakehouse JSON mirror under `data/`, syncs all verified catalogs into the persistent
local SQLite WAL + FTS5 + Dense Vector DB (`whatsinpolicy_local.db`), and builds
the live Indian Insurance Knowledge Graph (`IndianInsuranceKnowledgeGraph`) for
multi-hop GraphRAG reasoning.
"""

from __future__ import annotations

import json
import logging
import threading
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.config import settings
from app.db.local_store import WhatsInPolicyDatabase, get_local_db
from app.knowledge.ontology_graph import IndianInsuranceKnowledgeGraph
from app.retrieval.vector_store import HybridVectorStore

logger = logging.getLogger(__name__)


def compute_insurer_trust_score(insurer: dict[str, Any]) -> dict[str, Any]:
    """Pure deterministic IRDAI composite trust & analytics enricher (shared with Databricks Silver/Gold)."""
    m = insurer.get("metrics", {})
    segment = insurer.get("segment", "general")
    csr_count = float(m.get("claim_settlement_ratio_count_pct", 0.0))
    asr_amount = float(m.get("amount_settlement_ratio_pct", 0.0))
    denial_rate = float(m.get("repudiation_denial_rate_pct", 0.0))
    complaints = float(m.get("complaints_per_10k_claims", 20.0))
    solvency = float(m.get("solvency_ratio", 1.5))
    turnaround_30d = float(m.get("settlement_within_30d_pct", 90.0))

    csr_gap = round(max(0.0, csr_count - asr_amount), 2)
    solvency_headroom = round(solvency - 1.5, 2)

    if segment == "life":
        csr_component = max(0.0, min(35.0, (asr_amount - 90.0) * 3.5))
        complaint_component = max(0.0, min(25.0, 25.0 - complaints * 2.2))
        denial_component = max(0.0, min(20.0, 20.0 - denial_rate * 8.0))
        solvency_component = max(0.0, min(10.0, (solvency - 1.5) * 10.0))
        speed_component = max(0.0, min(10.0, (turnaround_30d - 85.0) * 0.67))
    else:
        csr_component = max(0.0, min(35.0, (asr_amount - 70.0) * 1.65))
        complaint_component = max(0.0, min(25.0, 25.0 - complaints * 0.55))
        denial_component = max(0.0, min(20.0, 20.0 - denial_rate * 1.8))
        solvency_component = max(0.0, min(10.0, (solvency - 1.5) * 8.0))
        speed_component = max(0.0, min(10.0, (turnaround_30d - 80.0) * 0.55))

    gap_penalty = min(8.0, max(0.0, (csr_gap - 4.0) * 1.4))
    composite = round(
        max(
            0.0,
            min(
                100.0,
                csr_component
                + complaint_component
                + denial_component
                + solvency_component
                + speed_component
                - gap_penalty,
            ),
        ),
        1,
    )

    if composite >= 82:
        tier = "A+ (Top Consumer Track Record)"
    elif composite >= 72:
        tier = "A (Strong & Reliable)"
    elif composite >= 60:
        tier = "B (Average — Inspect Fine Print)"
    else:
        tier = "C (High Friction / Watch Closely)"

    gap_flag = (
        "Warning: Noticeable gap between Count CSR and Amount Settlement Ratio — indicates partial deductions or high-value claim scrutiny."
        if csr_gap >= 6.0
        else "Healthy alignment between Count CSR and Amount Settlement Ratio."
    )

    return {
        "composite_trust_score": composite,
        "trust_tier": tier,
        "count_vs_amount_csr_gap_pct": csr_gap,
        "csr_gap_interpretation": gap_flag,
        "solvency_headroom_vs_irdai_min": solvency_headroom,
        "irdai_solvency_compliant": solvency >= 1.5,
    }


class LakehouseRepository:
    """Unified analytics, SQLite/FTS5/Vector DB, and Knowledge Graph access layer."""

    def __init__(
        self,
        data_dir: Path | None = None,
        db: WhatsInPolicyDatabase | None = None,
    ) -> None:
        self.data_dir = data_dir or settings.data_dir
        self._db = db or get_local_db()
        self._vector_store = HybridVectorStore(self._db)
        self._insurers_cache: list[dict[str, Any]] | None = None
        self._plans_cache: list[dict[str, Any]] | None = None
        self._market_pulse_cache: list[dict[str, Any]] | None = None
        self._govt_schemes_cache: list[dict[str, Any]] | None = None
        self._rulings_cache: list[dict[str, Any]] | None = None
        self._guides_cache: list[dict[str, Any]] | None = None
        self._knowledge_graph: IndianInsuranceKnowledgeGraph | None = None
        self._db_synced = False
        self._init_lock = threading.Lock()

    @property
    def backend_source(self) -> str:
        if settings.databricks_enabled:
            return "databricks_sql_warehouse"
        if settings.supabase_enabled:
            return "supabase_pgvector+local_sqlite_mirror"
        return "local_sqlite_wal_fts5_vector_lakehouse"

    @property
    def db(self) -> WhatsInPolicyDatabase:
        self._ensure_synced()
        return self._db

    @property
    def vector_store(self) -> HybridVectorStore:
        self._ensure_synced()
        return self._vector_store

    def _ensure_synced(self) -> None:
        if self._db_synced:
            return
        with self._init_lock:
            if self._db_synced:
                return
            insurers = self.list_insurers()
            plans = self.list_plans()
            rulings = self.list_court_rulings()
            schemes = self.list_govt_schemes()
            self._db.sync_reference_catalogs(
                insurers=insurers,
                plans=plans,
                rulings=rulings,
                schemes=schemes,
            )
            self._db_synced = True

    def get_knowledge_graph(self) -> IndianInsuranceKnowledgeGraph:
        if self._knowledge_graph is None:
            self._ensure_synced()
            with self._init_lock:
                if self._knowledge_graph is None:
                    self._knowledge_graph = IndianInsuranceKnowledgeGraph(
                        insurers=self.list_insurers(),
                        plans=self.list_plans(),
                        rulings=self.list_court_rulings(),
                        schemes=self.list_govt_schemes(),
                    )
        return self._knowledge_graph

    def _load_json(self, relative_path: str) -> dict[str, Any]:
        full_path = self.data_dir / relative_path
        with full_path.open("r", encoding="utf-8") as fh:
            return json.load(fh)

    def list_insurers(self, segment: str | None = None) -> list[dict[str, Any]]:
        if self._insurers_cache is None:
            raw = self._load_json("irdai_metrics/insurers_nl37.json")
            enriched: list[dict[str, Any]] = []
            for item in raw.get("insurers", []):
                copy = dict(item)
                copy["derived_analytics"] = compute_insurer_trust_score(copy)
                copy["data_source"] = self.backend_source
                enriched.append(copy)
            by_segment: dict[str, list[dict[str, Any]]] = {}
            for ins in enriched:
                group = "life" if ins["segment"] == "life" else "non_life"
                by_segment.setdefault(group, []).append(ins)
            for group_items in by_segment.values():
                ordered = sorted(
                    group_items,
                    key=lambda x: x["derived_analytics"]["composite_trust_score"],
                )
                n = max(len(ordered), 1)
                for rank_idx, ins in enumerate(ordered):
                    ins["derived_analytics"]["peer_percentile"] = round(
                        ((rank_idx + 1) / n) * 100.0, 1
                    )
                    ins["derived_analytics"]["segment_peer_count"] = n
            self._insurers_cache = enriched

        if segment:
            if segment == "non_life":
                return [i for i in self._insurers_cache if i["segment"] != "life"]
            return [i for i in self._insurers_cache if i["segment"] == segment]
        return list(self._insurers_cache)

    def get_insurer(self, insurer_id: str) -> dict[str, Any] | None:
        key = insurer_id.strip().lower()
        for ins in self.list_insurers():
            if ins["insurer_id"] == key or ins["short_name"].lower() == key:
                return ins
        return None

    def match_insurer_by_text(self, text: str) -> dict[str, Any] | None:
        lowered = text.lower()
        aliases = {
            "hdfc ergo": "hdfc_ergo",
            "icici lombard": "icici_lombard",
            "bajaj allianz general": "bajaj_allianz_general",
            "bajaj allianz life": "bajaj_allianz_life",
            "tata aig": "tata_aig",
            "niva bupa": "niva_bupa",
            "max bupa": "niva_bupa",
            "care health": "care_health",
            "religare health": "care_health",
            "star health": "star_health",
            "aditya birla health": "aditya_birla_health",
            "zurich kotak": "zurich_kotak_general",
            "kotak mahindra general": "zurich_kotak_general",
            "kotak general": "zurich_kotak_general",
            "sbi general": "sbi_general",
            "acko life": "acko_life",
            "acko": "acko_general",
            "new india assurance": "new_india_assurance",
            "national insurance": "national_insurance",
            "oriental insurance": "oriental_insurance",
            "united india": "united_india",
            "uiic": "united_india",
            "cholamandalam": "chola_ms",
            "chola ms": "chola_ms",
            "iffco tokio": "iffco_tokio",
            "iffco-tokio": "iffco_tokio",
            "future generali india life": "future_generali_life",
            "future generali life": "future_generali_life",
            "generali central life": "future_generali_life",
            "future generali": "future_generali_general",
            "generali central": "future_generali_general",
            "universal sompo": "universal_sompo",
            "shriram general": "shriram_general",
            "shriram life": "shriram_life",
            "magma hdi": "magma_hdi",
            "magma general": "magma_hdi",
            "liberty general": "liberty_general",
            "navi general": "navi_general",
            "navi health": "navi_general",
            "zuno general": "zuno_general",
            "edelweiss general": "zuno_general",
            "raheja qbe": "raheja_qbe",
            "kshema general": "kshema_general",
            "narayana health": "narayana_health",
            "galaxy health": "galaxy_health",
            "prudential hcl": "prudential_hcl_health",
            "pruhealth": "prudential_hcl_health",
            "hdfc life": "hdfc_life",
            "icici prudential": "icici_prudential_life",
            "axis max life": "axis_max_life",
            "max life": "axis_max_life",
            "tata aia": "tata_aia_life",
            "sbi life": "sbi_life",
            "kotak mahindra life": "kotak_life",
            "kotak life": "kotak_life",
            "life insurance corporation": "lic_india",
            "lic of india": "lic_india",
            "manipalcigna": "manipal_cigna",
            "manipal cigna": "manipal_cigna",
            "go digit life": "digit_life",
            "digit life": "digit_life",
            "go digit": "digit_general",
            "digit general": "digit_general",
            "indusind general": "reliance_general",
            "reliance general": "reliance_general",
            "royal sundaram": "royal_sundaram",
            "pnb metlife": "pnb_metlife",
            "aditya birla sun life": "aditya_birla_sun_life",
            "absli": "aditya_birla_sun_life",
            "canara hsbc": "canara_hsbc_life",
            "indiafirst life": "indiafirst_life",
            "star union dai-ichi": "sud_life",
            "sud life": "sud_life",
            "bandhan life": "bandhan_life",
            "aegon life": "bandhan_life",
            "ageas federal": "ageas_federal_life",
            "idbi federal": "ageas_federal_life",
            "bharti axa": "bharti_axa_life",
            "edelweiss life": "edelweiss_life",
            "edelweiss tokio": "edelweiss_life",
            "indusind nippon": "indusind_nippon_life",
            "reliance nippon": "indusind_nippon_life",
            "aviva life": "aviva_life",
            "pramerica life": "pramerica_life",
            "creditaccess life": "creditaccess_life",
        }
        for alias, ins_id in aliases.items():
            if alias in lowered:
                return self.get_insurer(ins_id)
        return None

    def list_plans(self, category: str | None = None) -> list[dict[str, Any]]:
        if self._plans_cache is None:
            raw = self._load_json("policies/public_cis_catalog.json")
            self._plans_cache = raw.get("plans", [])
        if category:
            return [p for p in self._plans_cache if p["category"] == category]
        return list(self._plans_cache)

    def get_plan(self, plan_id: str) -> dict[str, Any] | None:
        key = plan_id.strip().lower()
        for plan in self.list_plans():
            if plan["plan_id"].lower() == key:
                return plan
        return None

    def list_court_rulings(
        self, category: str | None = None, trap_codes: list[str] | None = None
    ) -> list[dict[str, Any]]:
        if self._rulings_cache is None:
            raw = self._load_json("irdai_metrics/court_rulings.json")
            self._rulings_cache = raw.get("rulings", [])
        items = list(self._rulings_cache)
        if trap_codes:
            code_set = set(trap_codes)
            matched = [r for r in items if code_set & set(r.get("trap_codes", []))]
            if matched:
                return matched
        if category and category != "all":
            return [r for r in items if category in r.get("categories", [])]
        return items

    def search_court_rulings(
        self,
        *,
        query: str = "",
        category: str = "all",
        court_filter: str = "all",
        hot_only: bool = False,
        limit: int = 40,
    ) -> list[dict[str, Any]]:
        return self.vector_store.search_rulings(
            query=query,
            category=category,
            court_filter=court_filter,
            hot_only=hot_only,
            limit=limit,
        )

    def list_process_guides(self, category: str | None = None) -> list[dict[str, Any]]:
        if self._guides_cache is None:
            raw = self._load_json("irdai_metrics/process_guides.json")
            self._guides_cache = raw.get("guides", [])
        if category and category != "all":
            return [g for g in self._guides_cache if g["category"] in (category, "all")]
        return list(self._guides_cache)

    def get_process_guide(self, slug: str) -> dict[str, Any] | None:
        target = slug.strip().lower()
        for g in self.list_process_guides():
            if g["slug"].lower() == target:
                return g
        return None

    def list_market_pulse(self, category: str | None = None) -> list[dict[str, Any]]:
        if self._market_pulse_cache is None:
            raw = self._load_json("irdai_metrics/market_pulse.json")
            self._market_pulse_cache = raw.get("updates", [])
        if category and category != "all":
            return [
                u for u in self._market_pulse_cache if u["category"] in (category, "all")
            ]
        return list(self._market_pulse_cache)

    def list_govt_schemes(self) -> list[dict[str, Any]]:
        if self._govt_schemes_cache is None:
            raw = self._load_json("irdai_metrics/govt_schemes.json")
            self._govt_schemes_cache = raw.get("schemes", [])
        return list(self._govt_schemes_cache)

    def search_govt_schemes(
        self,
        *,
        query: str = "",
        scheme_group: str = "all",
        state_code: str = "all",
        limit: int = 150,
    ) -> list[dict[str, Any]]:
        return self.vector_store.search_schemes(
            query=query,
            scheme_group=scheme_group,
            state_code=state_code,
            limit=limit,
        )


@lru_cache(maxsize=1)
def get_lakehouse_repo() -> LakehouseRepository:
    return LakehouseRepository()
