<#
.SYNOPSIS
  Syncs verified WhatsInPolicy backend, Databricks Lakehouse, datasets, CI, and tests
  into D:\whatsinpolicy and creates 8 clean, atomic, corporate-styled Conventional Commits.

.NOTES
  Run AFTER reviewing the code in D:\whatsinpolicy. Does NOT auto-push so you can
  inspect `git log --stat` before running `git push origin main`.
#>

param(
    [string]$SourceRoot = "C:\Users\Srujan Kumar T N\.gemini\antigravity\scratch\whatsinpolicy",
    [string]$TargetRepo = "D:\whatsinpolicy",
    [switch]$PushAfterCommit
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path (Join-Path $TargetRepo ".git"))) {
    throw "Target Git repository not found at $TargetRepo"
}

Write-Host "==> 1. Syncing verified folders from $SourceRoot -> $TargetRepo" -ForegroundColor Cyan
foreach ($dir in @("backend", "databricks", "data", ".github", "docs", "scripts")) {
    $src = Join-Path $SourceRoot $dir
    $dst = Join-Path $TargetRepo $dir
    if (Test-Path $src) {
        robocopy $src $dst /E /XD __pycache__ .pytest_cache .ruff_cache .venv /XF *.pyc | Out-Null
    }
}

Push-Location $TargetRepo
try {
    function Commit-Milestone {
        param([string]$Message, [string[]]$Paths)
        foreach ($p in $Paths) {
            if (Test-Path $p) {
                git add -- $p
            }
        }
        $staged = git diff --cached --name-only
        if ($staged) {
            git commit -m $Message
            Write-Host "Committed: $Message" -ForegroundColor Green
        } else {
            Write-Host "Skipped (no changes): $Message" -ForegroundColor Yellow
        }
    }

    # Milestone 1: Curated Public IRDAI Datasets, 64 CIS Plans, Supreme Court Rulings & IRDAI Guides
    Commit-Milestone -Message "feat(data): add 26-insurer IRDAI NL-37 analytics, 64 CIS plans, SC rulings, and IRDAI process guides" `
        -Paths @("data")

    # Milestone 2: Domain Models, Defense-in-Depth Indian PII Scrubber & OWASP/DPDP Security Hardening
    Commit-Milestone -Message "feat(security): add Indian PII scrubber, PDF safety validator, official URL registry, and OWASP/DPDP hardening" `
        -Paths @("backend/app/__init__.py", "backend/app/config.py", "backend/app/domain", "backend/app/ingestion", "backend/app/security")

    # Milestone 3: Pure-Python Deterministic Math, Recommender, Auditor & Corporate/Govt Engines
    Commit-Milestone -Message "feat(engines): implement deterministic health, motor/EV, LIC IRR exit, corporate GHI, and 6-category Top-10 recommenders" `
        -Paths @("backend/app/integrations", "backend/app/engines/__init__.py", "backend/app/engines/claim_simulator.py", "backend/app/engines/motor_simulator.py", "backend/app/engines/exit_analyzer.py", "backend/app/engines/policy_auditor.py", "backend/app/engines/policy_recommender.py", "backend/app/engines/corporate_gov_engine.py", "backend/app/engines/market_pulse_engine.py")

    # Milestone 4: Hybrid BM25+Vector RRF Search & 7-Node LangGraph Policy X-Ray Orchestrator
    Commit-Milestone -Message "feat(agents): implement 7-node LangGraph policy auditor, BM25+Vector RRF RAG, and verbatim citation guardrail" `
        -Paths @("backend/app/retrieval", "backend/app/agents")

    # Milestone 5: DPDP-Safe Cookie-less Traffic Telemetry, Public Trust Strip & Zero-Data Plan Confirmation Gate
    Commit-Milestone -Message "feat(analytics): add DPDP-safe cookie-less traffic telemetry, trust counters, reviews, and zero-data confirmation gate" `
        -Paths @("backend/app/analytics", "backend/app/engines/decision_engine.py")

    # Milestone 6: Databricks Medallion Lakehouse (Bronze -> Silver -> Gold), Asset Bundle & MLflow Quality Gate
    Commit-Milestone -Message "feat(databricks): add Medallion Bronze/Silver/Gold Lakehouse pipelines, Asset Bundle, and MLflow agent eval gate" `
        -Paths @("databricks")

    # Milestone 7: FastAPI v1 Routes, Strict Zero-PII Schemas, Supabase pgvector SQL, Docker & CI
    Commit-Milestone -Message "feat(api): wire FastAPI v1 routes, Supabase pgvector schema, Cloud Run Dockerfile, and CI quality gates" `
        -Paths @("backend/app/schemas", "backend/app/api", "backend/app/main.py", "backend/db", "backend/Dockerfile", "backend/docker-compose.yml", "backend/pyproject.toml", "backend/requirements.txt", "backend/README.md", ".github/workflows/ci-backend.yml")

    # Milestone 8: Exhaustive Test Suites & Milestone Docs
    Commit-Milestone -Message "test(backend): add exhaustive unit, security, telemetry, decision-gate, and FastAPI HTTP contract test suites" `
        -Paths @("backend/tests", "docs/GIT_MILESTONE_PLAN.md", "scripts/sync_and_commit_milestones.ps1")

    Write-Host "`n==> Milestone Git Log:" -ForegroundColor Cyan
    git log -n 10 --oneline

    if ($PushAfterCommit) {
        git push origin main
    } else {
        Write-Host "`nReview with 'git log --stat' and push when ready: git push origin main" -ForegroundColor Magenta
    }
}
finally {
    Pop-Location
}
