$ErrorActionPreference = "Stop"
$RepoDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$FrontendDir = Join-Path $RepoDir "frontend"

Write-Host "Starting EcoVision React Frontend on http://localhost:5173 ..." -ForegroundColor Green
Set-Location $FrontendDir
& npm.cmd run dev
