"""DPDP-Safe Cookie-Less Traffic Analytics, Usage Popularity & Public Trust Engine.

Measures everything an operator needs to monitor traffic, unique daily visitors,
tool popularity, category demand, latency, and real consumer trust counters —
WITHOUT logins, cookies, third-party trackers, or storing raw IP addresses.

How Unique Visitors Work (Plausible / Fathom Cryptographic Model):
  visitor_token = HMAC_SHA256(daily_random_256bit_salt, utc_day | ip | ua)[:16]
  - Salt lives only in RAM and rotates automatically at UTC midnight.
  - Mathematically impossible to reverse back to an IP or track across days.
"""

from __future__ import annotations

import json
import sqlite3
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app.ingestion.pii_scrubber import scrub_indian_pii
from app.security.hardening import DailySaltedHasher


class PrivacyFirstTelemetryStore:
    """Thread-safe SQLite-backed zero-PII traffic, popularity, and trust store."""

    def __init__(self, db_path: str | Path = ":memory:") -> None:
        self._db_path = str(db_path)
        self._lock = threading.Lock()
        self._hasher = DailySaltedHasher()
        if self._db_path != ":memory:":
            Path(self._db_path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(self._db_path, timeout=15.0, check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA busy_timeout=15000;")
        self._conn.execute("PRAGMA journal_mode=WAL;")
        self._conn.execute("PRAGMA synchronous=NORMAL;")
        self._conn.execute("PRAGMA temp_store=MEMORY;")
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock:
            self._conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS daily_visitors (
                    utc_day TEXT NOT NULL,
                    visitor_token TEXT NOT NULL,
                    first_seen_utc TEXT NOT NULL,
                    request_count INTEGER NOT NULL DEFAULT 1,
                    PRIMARY KEY (utc_day, visitor_token)
                );

                CREATE TABLE IF NOT EXISTS feature_events (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    utc_day TEXT NOT NULL,
                    created_at_utc TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT 'general',
                    tool_name TEXT NOT NULL,
                    latency_ms REAL NOT NULL DEFAULT 0.0,
                    status_code INTEGER NOT NULL DEFAULT 200,
                    traps_found INTEGER NOT NULL DEFAULT 0,
                    savings_flagged_inr REAL NOT NULL DEFAULT 0.0
                );

                CREATE TABLE IF NOT EXISTS community_reviews (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    display_alias TEXT NOT NULL,
                    role_label TEXT NOT NULL,
                    category TEXT NOT NULL,
                    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
                    comment TEXT NOT NULL,
                    verified_zero_pii INTEGER NOT NULL DEFAULT 1,
                    approved INTEGER NOT NULL DEFAULT 1,
                    created_at_utc TEXT NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_events_day ON feature_events(utc_day);
                CREATE INDEX IF NOT EXISTS idx_events_tool ON feature_events(tool_name);
                CREATE INDEX IF NOT EXISTS idx_events_cat ON feature_events(category);
                """
            )
            self._conn.commit()

    def record_visit_and_event(
        self,
        *,
        client_ip: str,
        user_agent: str,
        event_type: str,
        tool_name: str,
        category: str = "general",
        latency_ms: float = 0.0,
        status_code: int = 200,
        traps_found: int = 0,
        savings_flagged_inr: float = 0.0,
    ) -> None:
        """Record an anonymous request, unique daily visitor, and impact counter (Zero PII)."""
        utc_day, visitor_token = self._hasher.hash_visitor(client_ip, user_agent)
        now_iso = datetime.now(UTC).isoformat()
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO daily_visitors (utc_day, visitor_token, first_seen_utc, request_count)
                VALUES (?, ?, ?, 1)
                ON CONFLICT(utc_day, visitor_token)
                DO UPDATE SET request_count = request_count + 1
                """,
                (utc_day, visitor_token, now_iso),
            )
            self._conn.execute(
                """
                INSERT INTO feature_events (
                    utc_day, created_at_utc, event_type, category, tool_name,
                    latency_ms, status_code, traps_found, savings_flagged_inr
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    utc_day,
                    now_iso,
                    event_type,
                    category,
                    tool_name,
                    round(float(latency_ms), 2),
                    int(status_code),
                    max(0, int(traps_found)),
                    max(0.0, round(float(savings_flagged_inr), 2)),
                ),
            )
            self._conn.commit()

    def add_review(
        self,
        *,
        display_alias: str,
        role_label: str,
        category: str,
        rating: int,
        comment: str,
    ) -> dict[str, Any]:
        """Store a community review after scrubbing any accidental Indian PII."""
        safe_alias = scrub_indian_pii(display_alias).redacted_text[:40]
        safe_role = scrub_indian_pii(role_label).redacted_text[:60]
        safe_comment = scrub_indian_pii(comment).redacted_text[:800]
        now_iso = datetime.now(UTC).isoformat()
        with self._lock:
            cur = self._conn.execute(
                """
                INSERT INTO community_reviews (
                    display_alias, role_label, category, rating, comment,
                    verified_zero_pii, approved, created_at_utc
                )
                VALUES (?, ?, ?, ?, ?, 1, 1, ?)
                """,
                (safe_alias, safe_role, category, int(rating), safe_comment, now_iso),
            )
            self._conn.commit()
            review_id = cur.lastrowid
        return {
            "id": review_id,
            "display_alias": safe_alias,
            "role_label": safe_role,
            "category": category,
            "rating": int(rating),
            "comment": safe_comment,
            "created_at_utc": now_iso,
        }

    def list_reviews(self, category: str | None = None, limit: int = 20) -> dict[str, Any]:
        with self._lock:
            if category and category != "all":
                rows = self._conn.execute(
                    """
                    SELECT id, display_alias, role_label, category, rating, comment, created_at_utc
                    FROM community_reviews
                    WHERE approved = 1 AND category = ?
                    ORDER BY id DESC LIMIT ?
                    """,
                    (category, limit),
                ).fetchall()
            else:
                rows = self._conn.execute(
                    """
                    SELECT id, display_alias, role_label, category, rating, comment, created_at_utc
                    FROM community_reviews
                    WHERE approved = 1
                    ORDER BY id DESC LIMIT ?
                    """,
                    (limit,),
                ).fetchall()
            agg = self._conn.execute(
                "SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0.0) AS avg_rating FROM community_reviews WHERE approved = 1"
            ).fetchone()
        return {
            "total_reviews": int(agg["cnt"]),
            "average_rating": round(float(agg["avg_rating"]), 2),
            "reviews": [dict(r) for r in rows],
        }

    def get_public_trust_stats(
        self,
        *,
        insurers_indexed: int,
        plans_indexed: int,
        court_rulings_indexed: int,
    ) -> dict[str, Any]:
        """Truthful live public trust & usage strip for the landing page (zero inflated numbers)."""
        today = datetime.now(UTC).strftime("%Y-%m-%d")
        with self._lock:
            dau = self._conn.execute(
                "SELECT COUNT(*) FROM daily_visitors WHERE utc_day = ?", (today,)
            ).fetchone()[0]
            total_sessions = self._conn.execute(
                "SELECT COUNT(*) FROM daily_visitors"
            ).fetchone()[0]
            audits = self._conn.execute(
                "SELECT COUNT(*) FROM feature_events WHERE event_type = 'policy_audit'"
            ).fetchone()[0]
            recs = self._conn.execute(
                "SELECT COUNT(*) FROM feature_events WHERE event_type = 'recommendation'"
            ).fetchone()[0]
            sims = self._conn.execute(
                "SELECT COUNT(*) FROM feature_events WHERE event_type = 'simulation'"
            ).fetchone()[0]
            confirms = self._conn.execute(
                "SELECT COUNT(*) FROM feature_events WHERE event_type = 'decision_confirm'"
            ).fetchone()[0]
            impact = self._conn.execute(
                """
                SELECT COALESCE(SUM(traps_found), 0) AS traps,
                       COALESCE(SUM(savings_flagged_inr), 0.0) AS savings
                FROM feature_events
                """
            ).fetchone()
            review_agg = self._conn.execute(
                "SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0.0) AS avg_r FROM community_reviews WHERE approved = 1"
            ).fetchone()

        return {
            "privacy_pledge": {
                "logins_required": 0,
                "phone_numbers_collected": 0,
                "insurer_commissions_accepted_inr": 0,
                "user_pdfs_stored_on_server": 0,
                "tracking_cookies_used": 0,
                "dpdp_2023_zero_pii_mode": True,
            },
            "verified_catalog_coverage": {
                "irdai_insurers_benchmarked": insurers_indexed,
                "public_cis_plans_indexed": plans_indexed,
                "supreme_court_rulings_indexed": court_rulings_indexed,
            },
            "live_usage_counters": {
                "unique_visitors_today": int(dau),
                "cumulative_daily_unique_sessions": int(total_sessions),
                "policies_audited": int(audits),
                "recommendations_generated": int(recs),
                "claim_and_exit_simulations_run": int(sims),
                "safe_plan_confirmations": int(confirms),
                "hidden_traps_flagged": int(impact["traps"]),
                "potential_oop_risk_flagged_inr": round(float(impact["savings"]), 2),
                "community_reviews_count": int(review_agg["cnt"]),
                "community_average_rating": round(float(review_agg["avg_r"]), 2),
            },
        }

    def get_operator_analytics(self) -> dict[str, Any]:
        """Operator traffic, funnel, category demand, latency & error dashboard (zero PII)."""
        with self._lock:
            daily_rows = self._conn.execute(
                """
                SELECT utc_day, COUNT(*) AS unique_visitors, SUM(request_count) AS total_requests
                FROM daily_visitors
                GROUP BY utc_day
                ORDER BY utc_day DESC LIMIT 30
                """
            ).fetchall()
            tool_rows = self._conn.execute(
                """
                SELECT tool_name, event_type, COUNT(*) AS hits,
                       ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
                       SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS error_count
                FROM feature_events
                GROUP BY tool_name, event_type
                ORDER BY hits DESC
                """
            ).fetchall()
            cat_rows = self._conn.execute(
                """
                SELECT category, COUNT(*) AS hits
                FROM feature_events
                GROUP BY category
                ORDER BY hits DESC
                """
            ).fetchall()
            latencies = [
                float(r[0])
                for r in self._conn.execute(
                    "SELECT latency_ms FROM feature_events ORDER BY latency_ms ASC"
                ).fetchall()
            ]

        p50 = 0.0
        p95 = 0.0
        if latencies:
            p50 = round(latencies[int(0.50 * (len(latencies) - 1))], 2)
            p95 = round(latencies[int(0.95 * (len(latencies) - 1))], 2)

        return {
            "telemetry_privacy_mode": "cookie_less_rotating_daily_hmac_salt_zero_ip_stored",
            "latency_summary_ms": {"p50_ms": p50, "p95_ms": p95, "sample_count": len(latencies)},
            "daily_traffic_30d": [dict(r) for r in daily_rows],
            "tool_popularity": [dict(r) for r in tool_rows],
            "category_demand": [dict(r) for r in cat_rows],
        }

    def export_aggregate_for_databricks(self, output_path: Path) -> int:
        """Export zero-PII daily aggregate rows to JSONL for Databricks Bronze/Gold ingestion."""
        with self._lock:
            rows = self._conn.execute(
                """
                SELECT utc_day, event_type, category, tool_name,
                       COUNT(*) AS event_count,
                       ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
                       SUM(traps_found) AS total_traps_found,
                       ROUND(SUM(savings_flagged_inr), 2) AS total_savings_flagged_inr
                FROM feature_events
                GROUP BY utc_day, event_type, category, tool_name
                ORDER BY utc_day ASC
                """
            ).fetchall()
        output_path.parent.mkdir(parents=True, exist_ok=True)
        with output_path.open("w", encoding="utf-8") as fh:
            for r in rows:
                fh.write(json.dumps(dict(r)) + "\n")
        return len(rows)

    def close(self) -> None:
        with self._lock:
            self._conn.close()


_DEFAULT_STORE: PrivacyFirstTelemetryStore | None = None


def get_telemetry_store(db_path: str | Path | None = None) -> PrivacyFirstTelemetryStore:
    global _DEFAULT_STORE
    if _DEFAULT_STORE is None:
        target = db_path if db_path is not None else ":memory:"
        _DEFAULT_STORE = PrivacyFirstTelemetryStore(db_path=target)
    return _DEFAULT_STORE
