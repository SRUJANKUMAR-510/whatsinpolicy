"""Runtime configuration for WhatsInPolicy backend.

Uses environment variables with safe zero-secret local defaults so the entire
deterministic backend and local Lakehouse mirror work out-of-the-box without
requiring external API keys during local development or CI.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path


def _default_data_dir() -> Path:
    # backend/app/config.py -> repo root / data
    repo_root = Path(__file__).resolve().parents[2]
    return repo_root / "data"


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
                "http://localhost:3000,https://whatsinpolicy.vercel.app,https://whatsinpolicy.in,https://whatsinpolicy.com",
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
    # Databricks Lakehouse settings (optional — falls back to local curated mirror when unset)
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
        default_factory=lambda: int(os.getenv("RATE_LIMIT_PER_MINUTE", "90"))
    )
    telemetry_db_path: str = field(
        default_factory=lambda: os.getenv("TELEMETRY_DB_PATH", ":memory:")
    )
    operator_api_key: str = field(
        default_factory=lambda: os.getenv("OPERATOR_API_KEY", "")
    )
    data_dir: Path = field(default_factory=_default_data_dir)

    @property
    def databricks_enabled(self) -> bool:
        return bool(self.databricks_host and self.databricks_http_path and self.databricks_token)

    @property
    def gemini_enabled(self) -> bool:
        return bool(self.gemini_api_key)


settings = Settings()
