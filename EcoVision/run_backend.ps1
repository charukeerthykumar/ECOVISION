$ErrorActionPreference = "Stop"
$RepoDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$WorkspaceRoot = Split-Path -Parent $RepoDir
$PythonExe = Join-Path $WorkspaceRoot ".venv\Scripts\python.exe"

if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python"
}

Write-Host "Starting EcoVision FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
& $PythonExe -m uvicorn backend.main:app --app-dir $RepoDir --host 127.0.0.1 --port 8000
