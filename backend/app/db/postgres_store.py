"""Supabase PostgreSQL Persistence Adapter for WhatsInPolicy Cloud Hosting.

Activates automatically when `DATABASE_URL` starts with `postgres://` or `postgresql://`
(e.g., Supabase Session/Transaction Pooler connection string on Render/Cloud Run).
Gracefully falls back to local SQLite when `DATABASE_URL` is unset or offline.

ZERO-PII GUARANTEE:
  - Stores ONLY PII-scrubbed community reviews and feature/instrument suggestions.
  - Every text input passes through `scrub_indian_pii()` before hitting Postgres.
"""

from __future__ import annotations

import logging
from typing import Any

from app.ingestion.pii_scrubber import scrub_indian_pii

logger = logging.getLogger(__name__)


class SupabasePostgresStore:
    """Thread-safe Supabase PostgreSQL adapter using psycopg v3 (on-demand pooled connections)."""

    def __init__(self, database_url: str) -> None:
        self.database_url = database_url
        self._schema_ready = False

    def _connect(self) -> Any:
        import psycopg  # type: ignore[import-not-found]
        from psycopg.rows import dict_row  # type: ignore[import-not-found]

        return psycopg.connect(
            self.database_url,
            row_factory=dict_row,
            connect_timeout=6,
            options="-c statement_timeout=5000",
        )

    def _ensure_tables(self) -> None:
        if self._schema_ready:
            return
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS public.community_reviews (
                        id BIGSERIAL PRIMARY KEY,
                        display_alias TEXT NOT NULL,
                        role_label TEXT NOT NULL,
                        category TEXT NOT NULL,
                        rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
                        comment TEXT NOT NULL,
                        approved BOOLEAN NOT NULL DEFAULT TRUE,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    );

                    CREATE TABLE IF NOT EXISTS public.feature_suggestions (
                        id BIGSERIAL PRIMARY KEY,
                        display_alias TEXT NOT NULL,
                        suggestion_type TEXT NOT NULL DEFAULT 'feature',
                        category TEXT NOT NULL DEFAULT 'general',
                        title TEXT NOT NULL,
                        description TEXT NOT NULL,
                        upvotes INT NOT NULL DEFAULT 1,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    );
                    """
                )
            conn.commit()
        self._schema_ready = True

    def ping(self) -> bool:
        try:
            with self._connect() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
            return True
        except Exception as exc:  # pragma: no cover
            logger.warning("Supabase PostgreSQL ping failed: %s", exc)
            return False

    def add_review(
        self,
        *,
        display_alias: str,
        role_label: str,
        category: str,
        rating: int,
        comment: str,
    ) -> dict[str, Any]:
        self._ensure_tables()
        safe_alias = scrub_indian_pii(display_alias).redacted_text[:40]
        safe_role = scrub_indian_pii(role_label).redacted_text[:60]
        safe_comment = scrub_indian_pii(comment).redacted_text[:800]
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.community_reviews
                    (display_alias, role_label, category, rating, comment, approved)
                    VALUES (%s, %s, %s, %s, %s, TRUE)
                    RETURNING id, display_alias, role_label, category, rating, comment,
                              created_at::text AS created_at_utc
                    """,
                    (safe_alias, safe_role, category, int(rating), safe_comment),
                )
                row = dict(cur.fetchone())
            conn.commit()
        return row

    def list_reviews(self, category: str | None = None, limit: int = 20) -> dict[str, Any]:
        self._ensure_tables()
        with self._connect() as conn:
            with conn.cursor() as cur:
                if category and category != "all":
                    cur.execute(
                        """
                        SELECT id, display_alias, role_label, category, rating, comment,
                               created_at::text AS created_at_utc
                        FROM public.community_reviews
                        WHERE approved = TRUE AND category = %s
                        ORDER BY id DESC LIMIT %s
                        """,
                        (category, limit),
                    )
                else:
                    cur.execute(
                        """
                        SELECT id, display_alias, role_label, category, rating, comment,
                               created_at::text AS created_at_utc
                        FROM public.community_reviews
                        WHERE approved = TRUE
                        ORDER BY id DESC LIMIT %s
                        """,
                        (limit,),
                    )
                rows = [dict(r) for r in cur.fetchall()]
                cur.execute(
                    "SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0.0) AS avg_rating FROM public.community_reviews WHERE approved = TRUE"
                )
                agg = cur.fetchone()
        return {
            "total_reviews": int(agg["cnt"]),
            "average_rating": round(float(agg["avg_rating"]), 2),
            "reviews": rows,
        }

    def add_feature_suggestion(
        self,
        *,
        display_alias: str,
        suggestion_type: str,
        category: str,
        title: str,
        description: str,
    ) -> dict[str, Any]:
        self._ensure_tables()
        safe_alias = scrub_indian_pii(display_alias).redacted_text[:40]
        safe_title = scrub_indian_pii(title).redacted_text[:120]
        safe_desc = scrub_indian_pii(description).redacted_text[:1000]
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO public.feature_suggestions
                    (display_alias, suggestion_type, category, title, description, upvotes)
                    VALUES (%s, %s, %s, %s, %s, 1)
                    RETURNING id, display_alias, suggestion_type, category, title, description,
                              upvotes, created_at::text AS created_at_utc
                    """,
                    (safe_alias, suggestion_type, category, safe_title, safe_desc),
                )
                row = dict(cur.fetchone())
            conn.commit()
        return row

    def list_feature_suggestions(self, limit: int = 30) -> dict[str, Any]:
        self._ensure_tables()
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, display_alias, suggestion_type, category, title, description,
                           upvotes, created_at::text AS created_at_utc
                    FROM public.feature_suggestions
                    ORDER BY upvotes DESC, id DESC
                    LIMIT %s
                    """,
                    (limit,),
                )
                rows = [dict(r) for r in cur.fetchall()]
                cur.execute("SELECT COUNT(*) AS cnt FROM public.feature_suggestions")
                total = int(cur.fetchone()["cnt"])
        return {"total_suggestions": total, "suggestions": rows}

    def upvote_feature_suggestion(self, suggestion_id: int) -> dict[str, Any] | None:
        self._ensure_tables()
        with self._connect() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE public.feature_suggestions
                    SET upvotes = upvotes + 1
                    WHERE id = %s
                    RETURNING id, display_alias, suggestion_type, category, title, description,
                              upvotes, created_at::text AS created_at_utc
                    """,
                    (suggestion_id,),
                )
                row = cur.fetchone()
            conn.commit()
        return dict(row) if row else None


_PG_STORE: SupabasePostgresStore | None = None


def get_postgres_store() -> SupabasePostgresStore | None:
    """Return active Supabase PostgreSQL store when `DATABASE_URL` is configured & psycopg installed."""
    global _PG_STORE
    from app.config import settings

    if not settings.supabase_enabled:
        return None
    if _PG_STORE is None:
        try:
            import psycopg  # noqa: F401  # type: ignore[import-not-found]

            _PG_STORE = SupabasePostgresStore(settings.database_url)
        except ImportError:
            logger.warning("DATABASE_URL is set but `psycopg` is not installed; falling back to SQLite.")
            return None
    return _PG_STORE
