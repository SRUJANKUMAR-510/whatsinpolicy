"""Local SQLite Operational, Catalog, FTS5 & Vector Store for WhatsInPolicy.

Provides zero-install full-stack database persistence on Windows/Linux/macOS:
  - Seeds & syncs verified public reference catalogs (IRDAI insurers, CIS plans,
    Supreme Court / HC / NCDRC / Ombudsman rulings, Central/State/LIC/India Post schemes)
    into structured SQLite tables + FTS5 full-text indexes + hashed dense vector store.
  - Persists user-submitted Reviews & Feature Suggestions (100% PII-scrubbed, starting
    COMPLETELY EMPTY on fresh launch — zero fake/prefilled user reviews!).
  - Supports clean drop-in upgrade to Supabase PostgreSQL + pgvector via `DATABASE_URL`
    and Qdrant via `QDRANT_URL`.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import sqlite3
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.ingestion.pii_scrubber import scrub_indian_pii

_WORD_RE = re.compile(r"[a-z0-9]+")
_VECTOR_DIM = 128


def compute_semantic_vector(text: str, dim: int = _VECTOR_DIM) -> list[float]:
    """Deterministic lightweight hashed n-gram embedding (zero external ML runtime required).

    Produces L2-normalized dense vectors over unigrams, bigrams, and character 4-grams so
    both exact legal phrases ('Section 45', 'hydrostatic lock') and fuzzy Indian terms
    ('diabetes claim rejected', 'Karnataka health card') achieve high cosine similarity.
    """
    vec = [0.0] * dim
    tokens = _WORD_RE.findall(text.lower())
    if not tokens:
        return vec

    features: list[tuple[str, float]] = []
    for tok in tokens:
        if len(tok) > 1:
            features.append((f"w:{tok}", 1.5))
        if len(tok) >= 4:
            for i in range(len(tok) - 3):
                features.append((f"c:{tok[i:i+4]}", 0.5))
    for i in range(len(tokens) - 1):
        features.append((f"b:{tokens[i]}_{tokens[i+1]}", 1.8))

    for feat, weight in features:
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        idx = int.from_bytes(digest[:4], "little") % dim
        sign = 1.0 if (digest[4] & 1) == 0 else -1.0
        vec[idx] += sign * weight

    norm = math.sqrt(sum(v * v for v in vec))
    if norm > 0.0:
        vec = [round(v / norm, 6) for v in vec]
    return vec


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    return sum(x * y for x, y in zip(a, b, strict=False))


class WhatsInPolicyDatabase:
    """Thread-safe SQLite + FTS5 + Vector store powering all WhatsInPolicy catalogs & user feedback."""

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = str(db_path)
        self._lock = threading.Lock()
        if self.db_path != ":memory:":
            Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(self.db_path, timeout=15.0, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA busy_timeout=15000;")
        self._conn.execute("PRAGMA journal_mode=WAL;")
        self._conn.execute("PRAGMA synchronous=NORMAL;")
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock:
            self._conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS catalog_insurers (
                    insurer_id TEXT PRIMARY KEY,
                    display_name TEXT NOT NULL,
                    short_name TEXT NOT NULL,
                    segment TEXT NOT NULL,
                    composite_trust_score REAL NOT NULL DEFAULT 0.0,
                    payload_json TEXT NOT NULL,
                    updated_at_utc TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS catalog_plans (
                    plan_id TEXT PRIMARY KEY,
                    insurer_id TEXT NOT NULL,
                    category TEXT NOT NULL,
                    plan_name TEXT NOT NULL,
                    uin TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    updated_at_utc TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS catalog_rulings (
                    ruling_id TEXT PRIMARY KEY,
                    case_name TEXT NOT NULL,
                    court TEXT NOT NULL,
                    year INTEGER NOT NULL,
                    stance TEXT NOT NULL,
                    is_hot INTEGER NOT NULL DEFAULT 0,
                    categories_json TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    search_text TEXT NOT NULL,
                    vector_json TEXT NOT NULL,
                    updated_at_utc TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS catalog_schemes (
                    scheme_id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    scheme_group TEXT NOT NULL,
                    state_code TEXT NOT NULL DEFAULT 'ALL_INDIA',
                    category TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    search_text TEXT NOT NULL,
                    vector_json TEXT NOT NULL,
                    updated_at_utc TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS feature_suggestions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    display_alias TEXT NOT NULL,
                    suggestion_type TEXT NOT NULL DEFAULT 'feature',
                    category TEXT NOT NULL DEFAULT 'general',
                    title TEXT NOT NULL,
                    description TEXT NOT NULL,
                    upvotes INTEGER NOT NULL DEFAULT 1,
                    created_at_utc TEXT NOT NULL
                );

                CREATE VIRTUAL TABLE IF NOT EXISTS fts_rulings USING fts5(
                    ruling_id UNINDEXED,
                    case_name,
                    court,
                    search_text
                );

                CREATE VIRTUAL TABLE IF NOT EXISTS fts_schemes USING fts5(
                    scheme_id UNINDEXED,
                    name,
                    scheme_group,
                    state_code,
                    search_text
                );

                CREATE INDEX IF NOT EXISTS idx_plans_cat ON catalog_plans(category);
                CREATE INDEX IF NOT EXISTS idx_plans_insurer ON catalog_plans(insurer_id);
                CREATE INDEX IF NOT EXISTS idx_schemes_group ON catalog_schemes(scheme_group);
                CREATE INDEX IF NOT EXISTS idx_schemes_state ON catalog_schemes(state_code);
                """
            )
            self._conn.commit()

    def sync_reference_catalogs(
        self,
        *,
        insurers: list[dict[str, Any]],
        plans: list[dict[str, Any]],
        rulings: list[dict[str, Any]],
        schemes: list[dict[str, Any]],
    ) -> dict[str, int]:
        """Idempotently upsert verified public reference catalogs into SQLite + FTS5 + Vector tables."""
        now_iso = datetime.now(timezone.utc).isoformat()
        with self._lock:
            cur = self._conn.cursor()

            # Insurers
            cur.execute("DELETE FROM catalog_insurers")
            for ins in insurers:
                score = float(ins.get("derived_analytics", {}).get("composite_trust_score", 0.0))
                cur.execute(
                    """
                    INSERT OR REPLACE INTO catalog_insurers
                    (insurer_id, display_name, short_name, segment, composite_trust_score, payload_json, updated_at_utc)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        ins["insurer_id"],
                        ins["display_name"],
                        ins["short_name"],
                        ins["segment"],
                        score,
                        json.dumps(ins),
                        now_iso,
                    ),
                )

            # Public CIS Plans
            cur.execute("DELETE FROM catalog_plans")
            for p in plans:
                cur.execute(
                    """
                    INSERT OR REPLACE INTO catalog_plans
                    (plan_id, insurer_id, category, plan_name, uin, payload_json, updated_at_utc)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        p["plan_id"],
                        p["insurer_id"],
                        p["category"],
                        p["plan_name"],
                        p.get("uin", ""),
                        json.dumps(p),
                        now_iso,
                    ),
                )

            # Rulings + FTS5 + Dense Vectors
            cur.execute("DELETE FROM catalog_rulings")
            cur.execute("DELETE FROM fts_rulings")
            for r in rulings:
                search_text = " ".join(
                    [
                        r.get("case_name", ""),
                        r.get("court", ""),
                        str(r.get("year", "")),
                        " ".join(r.get("categories", [])),
                        " ".join(r.get("trap_codes", [])),
                        " ".join(r.get("topic_tags", [])),
                        " ".join(r.get("insurers_named", [])),
                        r.get("holding_plain_english", ""),
                        r.get("how_to_use_in_dispute", ""),
                    ]
                )
                vec = compute_semantic_vector(search_text)
                cur.execute(
                    """
                    INSERT OR REPLACE INTO catalog_rulings
                    (ruling_id, case_name, court, year, stance, is_hot, categories_json, payload_json, search_text, vector_json, updated_at_utc)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        r["ruling_id"],
                        r["case_name"],
                        r["court"],
                        int(r.get("year", 2024)),
                        r.get("stance", "policyholder_protection"),
                        1 if r.get("is_hot") else 0,
                        json.dumps(r.get("categories", [])),
                        json.dumps(r),
                        search_text,
                        json.dumps(vec),
                        now_iso,
                    ),
                )
                cur.execute(
                    "INSERT INTO fts_rulings (ruling_id, case_name, court, search_text) VALUES (?, ?, ?, ?)",
                    (r["ruling_id"], r["case_name"], r["court"], search_text),
                )

            # Schemes + FTS5 + Dense Vectors
            cur.execute("DELETE FROM catalog_schemes")
            cur.execute("DELETE FROM fts_schemes")
            for s in schemes:
                scheme_group = s.get("scheme_group", "central_govt")
                state_code = s.get("state_code", "ALL_INDIA")
                search_text = " ".join(
                    [
                        s.get("name", ""),
                        scheme_group,
                        state_code,
                        s.get("state_name", ""),
                        s.get("category", ""),
                        s.get("eligibility", ""),
                        " ".join(s.get("what_is_covered", [])),
                        " ".join(s.get("critical_gaps_and_watchouts", [])),
                        s.get("smart_pairing_advice", ""),
                    ]
                )
                vec = compute_semantic_vector(search_text)
                cur.execute(
                    """
                    INSERT OR REPLACE INTO catalog_schemes
                    (scheme_id, name, scheme_group, state_code, category, payload_json, search_text, vector_json, updated_at_utc)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        s["scheme_id"],
                        s["name"],
                        scheme_group,
                        state_code,
                        s.get("category", "govt_health"),
                        json.dumps(s),
                        search_text,
                        json.dumps(vec),
                        now_iso,
                    ),
                )
                cur.execute(
                    "INSERT INTO fts_schemes (scheme_id, name, scheme_group, state_code, search_text) VALUES (?, ?, ?, ?, ?)",
                    (s["scheme_id"], s["name"], scheme_group, state_code, search_text),
                )

            self._conn.commit()

        return {
            "insurers_synced": len(insurers),
            "plans_synced": len(plans),
            "rulings_synced": len(rulings),
            "schemes_synced": len(schemes),
        }

    # --- Hybrid FTS5 + Dense Vector RRF Search over Rulings ---
    def search_rulings(
        self,
        *,
        query: str = "",
        category: str = "all",
        court_filter: str = "all",
        hot_only: bool = False,
        limit: int = 40,
    ) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT ruling_id, court, year, is_hot, categories_json, payload_json, vector_json FROM catalog_rulings ORDER BY is_hot DESC, year DESC"
            ).fetchall()

            fts_ranks: dict[str, int] = {}
            q_clean = " ".join(_WORD_RE.findall(query.lower()))
            if q_clean:
                fts_query = " OR ".join(f"{tok}*" for tok in q_clean.split()[:10])
                try:
                    fts_rows = self._conn.execute(
                        "SELECT ruling_id FROM fts_rulings WHERE fts_rulings MATCH ? ORDER BY bm25(fts_rulings) LIMIT 50",
                        (fts_query,),
                    ).fetchall()
                    for idx, fr in enumerate(fts_rows, start=1):
                        fts_ranks[fr["ruling_id"]] = idx
                except sqlite3.OperationalError:
                    pass

        q_vec = compute_semantic_vector(query) if query.strip() else None
        candidates: list[tuple[float, dict[str, Any]]] = []

        for row in rows:
            cats = json.loads(row["categories_json"])
            if category and category != "all" and category not in cats:
                continue
            if hot_only and not row["is_hot"]:
                continue
            if court_filter and court_filter != "all":
                c_low = row["court"].lower()
                if court_filter == "supreme_court" and "supreme court" not in c_low:
                    continue
                if court_filter == "high_court" and "high court" not in c_low:
                    continue
                if court_filter == "ncdrc" and "ncdrc" not in c_low:
                    continue
                if court_filter == "ombudsman" and "ombudsman" not in c_low and "irdai" not in c_low:
                    continue

            payload = json.loads(row["payload_json"])
            if q_vec is not None:
                vec = json.loads(row["vector_json"])
                cos = cosine_similarity(q_vec, vec)
                fts_r = fts_ranks.get(row["ruling_id"])
                rrf = (1.0 / (40 + fts_r)) if fts_r else 0.0
                q_low = query.strip().lower()
                raw_blob = f"{payload.get('case_name', '')} {payload.get('court', '')} {payload.get('holding_plain_english', '')} {payload.get('how_to_use_in_dispute', '')} {' '.join(payload.get('topic_tags', []))}".lower()
                sub_hit = q_low in raw_blob
                score = cos * 0.65 + rrf * 12.0 + (0.35 if sub_hit else 0.0) + (0.04 if row["is_hot"] else 0.0)
                if fts_r is None and not sub_hit and cos < 0.14:
                    continue
                payload["relevance_score"] = round(min(1.0, score), 3)
                candidates.append((score, payload))
            else:
                base_order = (1000.0 if row["is_hot"] else 0.0) + float(row["year"])
                candidates.append((base_order, payload))

        candidates.sort(key=lambda x: x[0], reverse=True)
        return [item for _, item in candidates[:limit]]

    # --- Hybrid FTS5 + Dense Vector RRF Search over Govt / State / LIC / Post Office Schemes ---
    def search_schemes(
        self,
        *,
        query: str = "",
        scheme_group: str = "all",
        state_code: str = "all",
        limit: int = 60,
    ) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT scheme_id, scheme_group, state_code, payload_json, vector_json FROM catalog_schemes ORDER BY scheme_group ASC, name ASC"
            ).fetchall()

            fts_ranks: dict[str, int] = {}
            q_clean = " ".join(_WORD_RE.findall(query.lower()))
            if q_clean:
                fts_query = " OR ".join(f"{tok}*" for tok in q_clean.split()[:10])
                try:
                    fts_rows = self._conn.execute(
                        "SELECT scheme_id FROM fts_schemes WHERE fts_schemes MATCH ? ORDER BY bm25(fts_schemes) LIMIT 60",
                        (fts_query,),
                    ).fetchall()
                    for idx, fr in enumerate(fts_rows, start=1):
                        fts_ranks[fr["scheme_id"]] = idx
                except sqlite3.OperationalError:
                    pass

        q_vec = compute_semantic_vector(query) if query.strip() else None
        candidates: list[tuple[float, dict[str, Any]]] = []

        for row in rows:
            if scheme_group and scheme_group != "all" and row["scheme_group"] != scheme_group:
                continue
            if state_code and state_code != "all":
                # When a user picks a state, show that state's schemes PLUS all-India schemes if scheme_group == 'all'
                if scheme_group == "state_govt":
                    if row["state_code"].upper() != state_code.upper():
                        continue
                else:
                    if row["state_code"].upper() not in (state_code.upper(), "ALL_INDIA"):
                        continue

            payload = json.loads(row["payload_json"])
            if q_vec is not None:
                vec = json.loads(row["vector_json"])
                cos = cosine_similarity(q_vec, vec)
                fts_r = fts_ranks.get(row["scheme_id"])
                rrf = (1.0 / (40 + fts_r)) if fts_r else 0.0
                q_low = query.strip().lower()
                raw_blob = f"{payload.get('name', '')} {payload.get('state_name', '')} {payload.get('eligibility', '')} {' '.join(payload.get('what_is_covered', []))} {payload.get('smart_pairing_advice', '')}".lower()
                sub_hit = q_low in raw_blob
                score = cos * 0.65 + rrf * 12.0 + (0.35 if sub_hit else 0.0)
                if fts_r is None and not sub_hit and cos < 0.14:
                    continue
                payload["relevance_score"] = round(min(1.0, score), 3)
                candidates.append((score, payload))
            else:
                # Prioritize selected state's own schemes first when a state is picked
                boost = 100.0 if (state_code != "all" and row["state_code"].upper() == state_code.upper()) else 0.0
                candidates.append((boost, payload))

        candidates.sort(key=lambda x: x[0], reverse=True)
        return [item for _, item in candidates[:limit]]

    # --- Live Feature Suggestions & Change Requests (Starts Clean Empty!) ---
    def add_feature_suggestion(
        self,
        *,
        display_alias: str,
        suggestion_type: str,
        category: str,
        title: str,
        description: str,
    ) -> dict[str, Any]:
        safe_alias = scrub_indian_pii(display_alias).redacted_text[:40]
        safe_title = scrub_indian_pii(title).redacted_text[:120]
        safe_desc = scrub_indian_pii(description).redacted_text[:1000]
        now_iso = datetime.now(timezone.utc).isoformat()
        with self._lock:
            cur = self._conn.execute(
                """
                INSERT INTO feature_suggestions
                (display_alias, suggestion_type, category, title, description, upvotes, created_at_utc)
                VALUES (?, ?, ?, ?, ?, 1, ?)
                """,
                (safe_alias, suggestion_type, category, safe_title, safe_desc, now_iso),
            )
            self._conn.commit()
            row_id = cur.lastrowid
        return {
            "id": row_id,
            "display_alias": safe_alias,
            "suggestion_type": suggestion_type,
            "category": category,
            "title": safe_title,
            "description": safe_desc,
            "upvotes": 1,
            "created_at_utc": now_iso,
        }

    def list_feature_suggestions(self, limit: int = 30) -> dict[str, Any]:
        with self._lock:
            rows = self._conn.execute(
                """
                SELECT id, display_alias, suggestion_type, category, title, description, upvotes, created_at_utc
                FROM feature_suggestions
                ORDER BY upvotes DESC, id DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
            total = self._conn.execute("SELECT COUNT(*) FROM feature_suggestions").fetchone()[0]
        return {"total_suggestions": int(total), "suggestions": [dict(r) for r in rows]}

    def upvote_feature_suggestion(self, suggestion_id: int) -> dict[str, Any] | None:
        with self._lock:
            cur = self._conn.execute(
                "UPDATE feature_suggestions SET upvotes = upvotes + 1 WHERE id = ?",
                (suggestion_id,),
            )
            self._conn.commit()
            if cur.rowcount == 0:
                return None
            row = self._conn.execute(
                "SELECT id, display_alias, suggestion_type, category, title, description, upvotes, created_at_utc FROM feature_suggestions WHERE id = ?",
                (suggestion_id,),
            ).fetchone()
        return dict(row) if row else None

    def get_db_health(self) -> dict[str, Any]:
        with self._lock:
            counts = {
                "insurers": self._conn.execute("SELECT COUNT(*) FROM catalog_insurers").fetchone()[0],
                "plans": self._conn.execute("SELECT COUNT(*) FROM catalog_plans").fetchone()[0],
                "rulings": self._conn.execute("SELECT COUNT(*) FROM catalog_rulings").fetchone()[0],
                "schemes": self._conn.execute("SELECT COUNT(*) FROM catalog_schemes").fetchone()[0],
                "feature_suggestions": self._conn.execute("SELECT COUNT(*) FROM feature_suggestions").fetchone()[0],
            }
        return {
            "engine": "sqlite_wal_fts5_vector",
            "db_path": self.db_path,
            "vector_dimensions": _VECTOR_DIM,
            "indexed_counts": counts,
        }

    def close(self) -> None:
        with self._lock:
            self._conn.close()


_DEFAULT_DB: WhatsInPolicyDatabase | None = None


def get_local_db(db_path: str | Path | None = None) -> WhatsInPolicyDatabase:
    global _DEFAULT_DB
    if _DEFAULT_DB is None:
        from app.config import settings

        target = db_path if db_path is not None else settings.sqlite_db_path
        _DEFAULT_DB = WhatsInPolicyDatabase(target)
    return _DEFAULT_DB
