"""Runtime configuration for WhatsInPolicy backend.

Uses environment variables with safe zero-secret local defaults so the entire
deterministic backend, local SQLite + FTS5 + Vector DB, Knowledge Graph, and
Lakehouse mirror work out-of-the-box without requiring external API keys,
while supporting one-env-var upgrades to Supabase pgvector, Qdrant, and Databricks.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path


def _default_data_dir() -> Path:
    repo_root = Path(__file__).resolve().parents[2]
    return repo_root / "data"


def _default_sqlite_path() -> str:
    repo_root = Path(__file__).resolve().parents[2]
    db_file = repo_root / "backend" / "data" / "whatsinpolicy_catalog.db"
    return str(db_file)


def _default_telemetry_path() -> str:
    repo_root = Path(__file__).resolve().parents[2]
    db_file = repo_root / "backend" / "data" / "whatsinpolicy_telemetry.db"
    return str(db_file)


@dataclass(frozen=True)
class Settings:
    app_name: str = "WhatsInPolicy API"
    app_env: str = field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    api_prefix: str = "/api/v1"
    allowed_origins: tuple[str, ...] = field(
        default_factory=lambda: tuple(
            origin.strip()
            for origin in os.getenv(
                "ALLOWED_ORIGINS",
                "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001,"
                "https://whatsinpolicy.vercel.app,"
                "https://whatsinpolicy.in,https://www.whatsinpolicy.in,"
                "https://whatsinpolicy.app,https://www.whatsinpolicy.app,"
                "https://whatsinpolicy.com,https://www.whatsinpolicy.com,"
                "https://whatsinpolicy.me,https://whatsinpolicy.org",
            ).split(",")
            if origin.strip()
        )
    )
    # AI / Gemini settings (optional — deterministic fallback runs automatically when unset)
    gemini_api_key: str = field(default_factory=lambda: os.getenv("GEMINI_API_KEY", ""))
    gemini_fast_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_FAST_MODEL", "gemini-2.5-flash")
    )
    gemini_pro_model: str = field(
        default_factory=lambda: os.getenv("GEMINI_PRO_MODEL", "gemini-2.5-pro")
    )
    # Database & Vector DB settings (Local SQLite+FTS5+Cosine by default; one-env-var switch to Supabase/Qdrant)
    database_url: str = field(default_factory=lambda: os.getenv("DATABASE_URL", ""))
    sqlite_db_path: str = field(
        default_factory=lambda: os.getenv("WHATSINPOLICY_DB_PATH", _default_sqlite_path())
    )
    qdrant_url: str = field(default_factory=lambda: os.getenv("QDRANT_URL", ""))
    qdrant_api_key: str = field(default_factory=lambda: os.getenv("QDRANT_API_KEY", ""))

    # Databricks Lakehouse settings (optional — falls back to local SQLite/JSON Lakehouse mirror when unset)
    databricks_host: str = field(default_factory=lambda: os.getenv("DATABRICKS_HOST", ""))
    databricks_http_path: str = field(
        default_factory=lambda: os.getenv("DATABRICKS_HTTP_PATH", "")
    )
    databricks_token: str = field(default_factory=lambda: os.getenv("DATABRICKS_TOKEN", ""))
    databricks_catalog: str = field(
        default_factory=lambda: os.getenv("DATABRICKS_CATALOG", "whatsinpolicy")
    )
    databricks_schema: str = field(
        default_factory=lambda: os.getenv("DATABRICKS_SCHEMA", "gold")
    )

    # Zero-PII & Ephemeral Policy Controls
    ephemeral_cache_ttl_seconds: int = field(
        default_factory=lambda: int(os.getenv("EPHEMERAL_CACHE_TTL_SECONDS", "900"))
    )
    max_upload_bytes: int = field(
        default_factory=lambda: int(os.getenv("MAX_UPLOAD_BYTES", str(15 * 1024 * 1024)))
    )
    rate_limit_per_minute: int = field(
        default_factory=lambda: int(os.getenv("RATE_LIMIT_PER_MINUTE", "120"))
    )
    telemetry_db_path: str = field(
        default_factory=lambda: os.getenv("TELEMETRY_DB_PATH", _default_telemetry_path())
    )
    operator_api_key: str = field(
        default_factory=lambda: os.getenv("OPERATOR_API_KEY", "")
    )
    turnstile_secret_key: str = field(
        default_factory=lambda: os.getenv("TURNSTILE_SECRET_KEY", "").strip()
    )
    data_dir: Path = field(default_factory=_default_data_dir)

    @property
    def databricks_enabled(self) -> bool:
        return bool(self.databricks_host and self.databricks_http_path and self.databricks_token)

    @property
    def supabase_enabled(self) -> bool:
        return self.database_url.startswith(("postgres://", "postgresql://"))

    @property
    def qdrant_enabled(self) -> bool:
        return bool(self.qdrant_url)

    @property
    def gemini_enabled(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def turnstile_enabled(self) -> bool:
        return bool(self.turnstile_secret_key)


settings = Settings()
