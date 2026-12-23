# Running the real YOLO integration suite (Windows)

The end-to-end suite loads the actual `models/best.pt` checkpoint and performs real inference against the included demo images. It is not a mocked model test.

From the EcoVision project root in PowerShell:

```powershell
.\tests\run_yolo_integration.ps1
```

Requirements:
- Python 3.10–3.12 recommended.
- Internet access on the first run if `ultralytics==8.4.14` is not installed.
- Sufficient disk space for the Python dependencies and PyTorch runtime.
- The original `models/best.pt` and `demo/` files must remain in place.

The script verifies the pinned Ultralytics version before running both the database and end-to-end API tests. A successful run should show all tests passing. If installation fails, retain the complete pip error output; do not replace the real-model tests with mocked predictions and report them as YOLO validation.
