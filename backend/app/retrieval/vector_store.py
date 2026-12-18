"""Pluggable Vector Database Adapter (Local SQLite FTS5+Cosine by default; Qdrant / Supabase pgvector drop-in).

Provides one consistent interface for semantic + lexical hybrid retrieval across:
  - Supreme Court / High Court / NCDRC / Ombudsman Rulings
  - Central, State, LIC & Indian Post Insurance Schemes
  - Public CIS Policy Clauses
"""

from __future__ import annotations

import logging
from typing import Any

from app.config import settings
from app.db.local_store import WhatsInPolicyDatabase, compute_semantic_vector, get_local_db

logger = logging.getLogger(__name__)


class HybridVectorStore:
    """Unified vector retrieval gateway supporting Local SQLite+FTS5+Cosine and Qdrant."""

    def __init__(self, db: WhatsInPolicyDatabase | None = None) -> None:
        self.db = db or get_local_db()

    @property
    def active_backend(self) -> str:
        if settings.qdrant_enabled:
            return "qdrant_hybrid_with_local_fallback"
        if settings.supabase_enabled:
            return "supabase_pgvector_ready_local_mirror"
        return "local_sqlite_fts5_cosine_rrf"

    def _query_qdrant_optional(self, collection: str, query: str, limit: int) -> list[dict[str, Any]] | None:
        if not settings.qdrant_enabled:
            return None
        try:
            import httpx  # type: ignore[import-not-found]

            vec = compute_semantic_vector(query)
            headers = {"api-key": settings.qdrant_api_key} if settings.qdrant_api_key else {}
            resp = httpx.post(
                f"{settings.qdrant_url.rstrip('/')}/collections/{collection}/points/search",
                json={"vector": vec, "limit": limit, "with_payload": True},
                headers=headers,
                timeout=3.0,
            )
            if resp.status_code == 200:
                hits = resp.json().get("result", [])
                return [h.get("payload", {}) for h in hits if h.get("payload")]
        except Exception as exc:  # pragma: no cover
            logger.warning("Qdrant unavailable (%s); falling back to local SQLite+FTS5 vector store.", exc)
        return None

    def search_rulings(
        self,
        *,
        query: str = "",
        category: str = "all",
        court_filter: str = "all",
        hot_only: bool = False,
        limit: int = 40,
    ) -> list[dict[str, Any]]:
        if query.strip() and settings.qdrant_enabled and category == "all" and court_filter == "all":
            q_res = self._query_qdrant_optional("whatsinpolicy_rulings", query, limit)
            if q_res:
                return q_res
        return self.db.search_rulings(
            query=query,
            category=category,
            court_filter=court_filter,
            hot_only=hot_only,
            limit=limit,
        )

    def search_schemes(
        self,
        *,
        query: str = "",
        scheme_group: str = "all",
        state_code: str = "all",
        limit: int = 60,
    ) -> list[dict[str, Any]]:
        if query.strip() and settings.qdrant_enabled and scheme_group == "all" and state_code == "all":
            q_res = self._query_qdrant_optional("whatsinpolicy_schemes", query, limit)
            if q_res:
                return q_res
        return self.db.search_schemes(
            query=query,
            scheme_group=scheme_group,
            state_code=state_code,
            limit=limit,
        )
