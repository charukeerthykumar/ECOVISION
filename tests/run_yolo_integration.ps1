$ErrorActionPreference = 'Stop'

Write-Host 'EcoVision YOLO integration test runner' -ForegroundColor Cyan
Write-Host 'This requires internet access for installing Ultralytics if it is not already installed.'

$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) { throw 'Python was not found. Install Python 3.10–3.12 and retry.' }

python -c "import ultralytics; print('Ultralytics', ultralytics.__version__)" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Installing the project-pinned Ultralytics version 8.4.14...'
    python -m pip install "ultralytics==8.4.14"
    if ($LASTEXITCODE -ne 0) { throw 'Ultralytics installation failed. Check internet access and Python environment.' }
}

python -c "import ultralytics; v=ultralytics.__version__; print('Ultralytics', v); assert v == '8.4.14', f'Expected 8.4.14, got {v}'"
if ($LASTEXITCODE -ne 0) { throw 'Installed Ultralytics version does not match the project pin.' }

python -m pip install pytest httpx fastapi python-multipart pillow opencv-python
if ($LASTEXITCODE -ne 0) { throw 'Test dependencies could not be installed.' }

python -m pytest -v tests/test_database_unit.py tests/test_ecovision.py --tb=short
exit $LASTEXITCODE
