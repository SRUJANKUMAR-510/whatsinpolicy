<#
.SYNOPSIS
    Launches WhatsInPolicy v2 (FastAPI + Local SQLite/FTS5/Vector DB + Knowledge Graph on :8000
    and Next.js Editorial Paper Frontend on :3000) cleanly on Windows.
#>

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $RepoRoot "backend"
$FrontendDir = Join-Path $RepoRoot "frontend"

Write-Host "==> Starting WhatsInPolicy v2 Full-Stack Web App..." -ForegroundColor Green

# Ensure local SQLite data dir exists
$DbDir = Join-Path $BackendDir "data"
if (-not (Test-Path $DbDir)) { New-Item -ItemType Directory -Path $DbDir | Out-Null }

# Check for backend venv or fallback to global python
$VenvPython = Join-Path $BackendDir ".venv\Scripts\python.exe"
$PythonExe = if (Test-Path $VenvPython) { $VenvPython } else { "python" }

Write-Host "==> Launching FastAPI + SQLite/FTS5/Vector DB + Knowledge Graph on http://127.0.0.1:8000" -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$BackendDir'; & '$PythonExe' -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

Write-Host "==> Launching Next.js Editorial Frontend on http://localhost:3000" -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$FrontendDir'; npm run dev"

Write-Host ""
Write-Host "WhatsInPolicy v2 is starting!" -ForegroundColor Green
Write-Host "  Frontend Web App : http://localhost:3000"
Write-Host "  Backend API Docs : http://127.0.0.1:8000/docs"
Write-Host "  Health & DB Info : http://127.0.0.1:8000/health"
