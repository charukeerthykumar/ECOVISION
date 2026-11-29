# EcoVision — AI-Powered Smart Waste Classification and Segregation System

**Tagline:** *See Waste. Sort Smart. Save the Planet.*

EcoVision is a full-stack computer vision web application powered by a custom-trained **YOLOv8** object detection model (`models/best.pt`), **FastAPI**, **OpenCV**, **PyTorch**, **SQLite**, and **React**. It transforms automated waste identification into an interactive platform with real-time image upload detection, live webcam inference, intelligent segregation guidance, persistent detection history, and data-driven analytics.

---

## Key Features

1. **Home Dashboard** — Real-time metrics computed from SQLite detection logs, category statistics, recent scan feed, and quick navigation.
2. **AI Image Detection** — Drag-and-drop JPG/JPEG/PNG upload (plus built-in sample waste images), adjustable confidence threshold, multi-object YOLOv8 bounding boxes, confidence scores, downloadable annotated output, and automatic segregation guidance.
3. **Live Webcam AI Detection** — Browser `getUserMedia` live stream paired with non-blocking YOLOv8 frame inference, real-time bounding-box overlay, snapshot capture, optional auto-logging, and local camera probing. *(Original standalone `webcam.py` is preserved intact and backed up in `backup/`.)*
4. **Smart Waste Segregation Assistant** — Tailored disposal, recycling, environmental benefit, and handling precaution guides for all 7 trained categories (`cardboard`, `glass`, `kitchen waste`, `metal`, `paper`, `plastic`, `rubber`), with explicit recognition that municipal bin colors vary by location.
5. **Detection History (SQLite)** — Persistent records with unique detection IDs, category summaries, confidence percentages, dates/times, sources, object counts, search, filters, detail modal, delete/clear confirmations, and CSV export.
6. **Advanced Analytics Dashboard** — Interactive Recharts pie chart, bar chart, daily trends, weekly stats, source comparison, and category-wise percentage breakdown computed strictly from SQLite records.
7. **About EcoVision** — Exhibition-ready overview covering problem statement, methodology, YOLOv8n architecture, real `results/results.csv` training progression, evaluation plots, limitations, and future scope.

---

## Supported Waste Categories (7 Classes)

| Class ID | Model Class | Display Name |
|---:|---|---|
| `0` | `cardboard` | Cardboard |
| `1` | `glass` | Glass |
| `2` | `kitchen waste` | Kitchen Waste |
| `3` | `metal` | Metal |
| `4` | `paper` | Paper |
| `5` | `plastic` | Plastic |
| `6` | `rubber` | Rubber |

---

## Project Architecture

```text
EcoVision/
├── backend/
│   ├── __init__.py
│   ├── config.py          # Paths, thresholds, upload validation rules
│   ├── database.py        # SQLite schema, parameterized queries, CSV export, analytics
│   ├── detector.py        # Cached YOLOv8 inference engine & OpenCV annotation
│   ├── main.py            # FastAPI REST API + optional built frontend static serving
│   ├── segregation.py     # 7-category smart waste segregation knowledge base
│   └── webcam.py          # Shared webcam inference & local OpenCV camera helper
├── frontend/
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/
│   │   ├── pages/
│   │   ├── styles/ecovision.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── models/
│   └── best.pt            # Existing trained YOLOv8n weights
├── demo/                  # Sample waste images for testing
├── results/               # Training CSV & evaluation plots
├── datasets/              # Dataset YAML and references
├── notebooks/             # Colab training notebook
├── backup/                # Untouched backup of original webcam.py, README.md, requirements.txt
├── tests/
│   └── test_ecovision.py  # Pytest integration suite using real YOLOv8 inference
├── webcam.py              # Original standalone OpenCV webcam script (preserved)
├── requirements.txt
├── run_backend.ps1
└── run_frontend.ps1
```

---

## Installation & Setup (Windows PowerShell)

From the parent workspace directory containing `.venv` and `EcoVision`:

### 1. Install Python Backend Dependencies

```powershell
.\.venv\Scripts\python.exe -m pip install -r .\EcoVision\requirements.txt
```

### 2. Install Frontend Dependencies

```powershell
Set-Location .\EcoVision\frontend
npm.cmd install
npm.cmd run build
Set-Location ..\..
```

---

## Running EcoVision (Windows PowerShell)

### Option A: Development Mode (Recommended — FastAPI + Vite Hot Reload)

**Terminal 1 — Start Backend (Port 8000):**

```powershell
.\EcoVision\run_backend.ps1
```
*(Or manually: `.\.venv\Scripts\python.exe -m uvicorn backend.main:app --app-dir .\EcoVision --host 127.0.0.1 --port 8000`)*

**Terminal 2 — Start Frontend (Port 5173):**

```powershell
.\EcoVision\run_frontend.ps1
```
*(Or manually: `Set-Location .\EcoVision\frontend; npm.cmd run dev`)*

Open in browser: **http://localhost:5173**

### Option B: Single-Server Production Mode (FastAPI serving built React `dist/`)

After running `npm.cmd run build` inside `EcoVision\frontend`:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --app-dir .\EcoVision --host 127.0.0.1 --port 8000
```

Open in browser: **http://127.0.0.1:8000**

### Standalone OpenCV Webcam Script (Original)

```powershell
Set-Location .\EcoVision
..\.venv\Scripts\python.exe webcam.py
```

---

- **Developer Diagnostics Endpoint**: `GET /api/diagnostics` exposes the resolved `models/best.pt` path, SHA-256 checksum, authoritative `model.names` class mapping, default thresholds (`conf=0.25`, `iou=0.70`), and recent inference telemetry.

## Running Automated Tests

```powershell
.\.venv\Scripts\python.exe -m pytest .\EcoVision\tests\test_ecovision.py -v
```
## Shortcut to run

.\.venv\Scripts\python.exe -m uvicorn backend.main:app --app-dir .\EcoVision --host 127.0.0.1 --port 8001

or

Development Mode (Two VS Code Terminals):

Terminal 1 (Backend):
powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --app-dir .\EcoVision --host 127.0.0.1 --port 8000

Terminal 2 (Frontend):
powershell
cd .\EcoVision\frontend
npm.cmd run dev

Open: http://localhost:5173