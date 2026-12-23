$ErrorActionPreference = "Stop"
$RepoDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$WorkspaceRoot = Split-Path -Parent $RepoDir
$LocalVenvPython = Join-Path $RepoDir ".venv\Scripts\python.exe"
$ParentVenvPython = Join-Path $WorkspaceRoot ".venv\Scripts\python.exe"

if (Test-Path $LocalVenvPython) {
    $PythonExe = $LocalVenvPython
} elseif (Test-Path $ParentVenvPython) {
    $PythonExe = $ParentVenvPython
} else {
    $PythonExe = "python"
}

Write-Host "Starting EcoVision FastAPI Backend using $PythonExe on http://127.0.0.1:8000 ..." -ForegroundColor Green
& $PythonExe -m uvicorn backend.main:app --app-dir $RepoDir --host 127.0.0.1 --port 8000
