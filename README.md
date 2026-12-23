![EcoVision Banner](assets/ecovision-banner.png)

[![EcoVision Python Tests](https://github.com/charukeerthykumar/ECOVISION/actions/workflows/python-app.yml/badge.svg)](https://github.com/charukeerthykumar/ECOVISION/actions/workflows/python-app.yml)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[![GitHub Discussions](https://img.shields.io/github/discussions/charukeerthykumar/ECOVISION)](https://github.com/charukeerthykumar/ECOVISION/discussions)

# EcoVision — AI-Powered Smart Waste Classification and Segregation System

**Tagline:** *See Waste. Sort Smart. Save the Planet.*

EcoVision is a full-stack computer vision web application powered by a custom-trained **YOLOv8** object detection model (`models/best.pt`), **FastAPI**, **OpenCV**, **PyTorch**, **SQLite**, and **React**. It transforms automated waste identification into an interactive platform with real-time image upload detection, live webcam inference, intelligent segregation guidance, persistent detection history, and data-driven analytics.

---

## 💬 Community & Discussions

Have questions, suggestions, or ideas about EcoVision?

Join the [GitHub Discussions](https://github.com/charukeerthykumar/ECOVISION/discussions) community to ask questions, share feedback, and discuss improvements.

## 📑 Table of Contents

- [Key Features](#key-features)
- [Technology Stack](#️-technology-stack)
- [Supported Waste Categories](#supported-waste-categories-7-classes)
- [Project Architecture](#project-architecture)
- [Installation & Setup](#installation--setup-windows-powershell)
- [Running EcoVision](#running-ecovision)
- [Dataset Recovery and Reproducible Evaluation](#dataset-recovery-and-reproducible-evaluation)
- [Automated Tests](#automated-tests)
- [Model Evaluation Discrepancy & Provenance Notes](#model-evaluation-discrepancy--provenance-notes)
- [Deployment](#deployment)
- [Application Screenshots](#application-screenshots)
- [Author](#-author)

## 🌟 Project Highlights

- **AI-Powered Detection:** Uses a custom-trained YOLOv8 model to identify and classify waste.
- **Real-Time Experience:** Supports image uploads and live webcam-based detection.
- **Seven Waste Categories:** Recognizes cardboard, glass, kitchen waste, metal, paper, plastic, and rubber.
- **Smart Segregation Guidance:** Provides category-based waste disposal recommendations.
- **Detection History:** Stores detection records using SQLite.
- **Interactive Analytics:** Presents waste detection insights through a dashboard.

## 🎯 Project Objectives

- Automate waste identification and classification using computer vision.
- Reduce manual effort involved in sorting different types of waste.
- Encourage proper waste segregation through intelligent disposal guidance.
- Provide an accessible interface for image-based and webcam-based waste detection.
- Maintain detection records for monitoring and analyzing waste classification activity.
- Demonstrate how AI and deep learning can contribute to sustainable waste management.

## Key Features

1. **Home Dashboard** — Real-time metrics computed from SQLite detection logs, category statistics, recent scan feed, and quick navigation.
2. **AI Image Detection** — Drag-and-drop JPG/JPEG/PNG upload (plus built-in sample waste images), adjustable confidence threshold, multi-object YOLOv8 bounding boxes, confidence scores, downloadable annotated output, and automatic segregation guidance.
3. **Live Webcam AI Detection** — Browser `getUserMedia` live stream paired with non-blocking YOLOv8 frame inference, real-time bounding-box overlay, snapshot capture, optional auto-logging, and local camera probing. *(Original standalone `webcam.py` is preserved intact.)*
4. **Smart Waste Segregation Assistant** — Tailored disposal, recycling, environmental benefit, and handling precaution guides for all 7 trained categories (`cardboard`, `glass`, `kitchen waste`, `metal`, `paper`, `plastic`, `rubber`), with explicit recognition that municipal bin colors vary by location.
5. **Detection History (SQLite)** — Persistent records with unique detection IDs, category summaries, confidence percentages, dates/times, sources, object counts, search, filters, detail modal, delete/clear confirmations, and CSV export.
6. **Advanced Analytics Dashboard** — Interactive Recharts pie chart, bar chart, daily trends, weekly stats, source comparison, and category-wise percentage breakdown computed strictly from SQLite records.
7. **About EcoVision** — Exhibition-ready overview covering problem statement, methodology, YOLOv8n architecture, real `results/results.csv` training progression, evaluation plots, limitations, and future scope.

---

## 🛠️ Technology Stack

### Frontend
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)

### Backend
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![Uvicorn](https://img.shields.io/badge/Uvicorn-4051B5?style=for-the-badge&logo=gunicorn&logoColor=white)

### AI / Machine Learning & Computer Vision
![YOLOv8](https://img.shields.io/badge/YOLOv8-111F68?style=for-the-badge&logo=ultralytics&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)

### Database
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)

### Development & Deployment Tools
![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)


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
├── datasets/              # Dataset YAML and recovery instructions
├── notebooks/             # Colab training notebook
├── docs/
│   └── architecture.md   # Component map and request/data flows
├── tests/
│   ├── test_database_unit.py  # Fast SQLite tests (no YOLO runtime)
│   └── test_ecovision.py      # API/model integration suite using real YOLOv8 inference
├── webcam.py              # Original standalone OpenCV webcam script (preserved)
├── .env.example           # Backend environment configuration template
├── .dockerignore
├── Dockerfile             # Multi-stage production container (React build + FastAPI/YOLO)
├── docker-compose.yml     # Single-command deployment with persistent SQLite volume
├── requirements.txt
├── run_backend.ps1
└── run_frontend.ps1
```

### System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]

    B -->|Image Upload / Webcam Frames| C[FastAPI Backend]

    C --> D[YOLOv8 Detection Engine]
    D --> E[OpenCV Image Processing]
    E --> F[Detection Results]

    F --> C
    C -->|Detection Records| G[(SQLite Database)]

    C --> H[Waste Segregation Assistant]

    G -->|History and Analytics Data| C

    C -->|API Responses| B
    B --> I[Dashboard and Results]
    B --> J[Detection History]
    B --> K[Analytics Dashboard]
    B --> L[Segregation Guidance]
```

### AI Waste Detection Workflow

```mermaid
flowchart TD
    A([Start]) --> B[User Uploads Waste Image]
    B --> C[Image Validation]
    C --> D[Image Preprocessing]
    D --> E[Load Trained YOLOv8 Model]
    E --> F[Object Detection and Classification]
    F --> G[Generate Bounding Boxes and Confidence Scores]
    G --> H[Identify Waste Category]
    H --> I[Provide Segregation Guidance]
    I --> J[Save Detection Details in SQLite]
    J --> K[Display Results on Dashboard]
    K --> L([End])
```

### Database Entity Relationship Diagram

EcoVision uses SQLite to persist detection history and individual detected objects.

```mermaid
erDiagram
    DETECTIONS ||--o{ DETECTION_ITEMS : contains

    DETECTIONS {
        INTEGER id PK
        TEXT detection_uid UK
        TEXT request_key UK
        TEXT category
        TEXT categories_summary
        REAL confidence
        TEXT detection_date
        TEXT detection_time
        TEXT created_at
        TEXT source
        INTEGER object_count
        INTEGER image_width
        INTEGER image_height
        TEXT detections_json
    }

    DETECTION_ITEMS {
        INTEGER id PK
        INTEGER detection_id FK
        TEXT category
        INTEGER class_id
        REAL confidence
        TEXT bbox_json
    }
```
---

## Installation & Setup (Windows PowerShell)

Run the following commands from inside the `EcoVision` project root directory:

### 1. Create Virtual Environment & Install Backend Dependencies

The training notebook records **Ultralytics 8.4.14**. `requirements.txt` pins this exact release so inference matches the training checkpoint (`models/best.pt`). If you need CUDA GPU acceleration, install the matching PyTorch CUDA wheel before running `pip install -r requirements.txt`.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -c "import ultralytics; print('Ultralytics', ultralytics.__version__)"
```

> **Note:** On Windows systems where PowerShell blocks script activation (`Activate.ps1`), invoking `.\.venv\Scripts\python.exe` directly avoids changing execution policy. The SQLite database (`data/ecovision.db`) is excluded from Git (`data/*.db`) and is created and initialized automatically on first run.

### 2. Install Frontend Dependencies

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run build
Set-Location ..
```

*(Use `npm.cmd` if PowerShell blocks `npm.ps1`.)*

---

## Running EcoVision (Windows PowerShell)

From the `EcoVision` project root directory:

### Option A: Development Mode (Recommended — FastAPI + Vite Hot Reload)

**Terminal 1 — Start Backend (Port 8000):**

```powershell
.\run_backend.ps1
```
*(Or manually: `.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000`)*

**Terminal 2 — Start Frontend (Port 5173):**

```powershell
.\run_frontend.ps1
```
*(Or manually: `Set-Location .\frontend; npm.cmd run dev`)*

Open in browser: **http://localhost:5173**

### Option B: Single-Server Production Mode (FastAPI serving built React `dist/`)

After running `npm.cmd run build` inside `frontend/`:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open in browser: **http://127.0.0.1:8000**

### Standalone OpenCV Webcam Script (Original)

```powershell
.\.venv\Scripts\python.exe webcam.py
```

---

- **Developer Diagnostics Endpoint**: `GET /api/diagnostics` exposes the resolved `models/best.pt` path, SHA-256 checksum, authoritative `model.names` class mapping, default thresholds (`conf=0.25`, `iou=0.70`), and recent inference telemetry.

## Dataset recovery and reproducible evaluation

The training notebook identifies the training archive as `trashnet-materials.v3i.yolov8.zip` (TrashNet Materials, version 3, YOLOv8 format). The archive and labelled `train/`, `valid/`, and `test/` image/label folders are not included in this source package. See [`datasets/README.md`](datasets/README.md) for the source reference, expected folder layout, recovery steps, and evaluation guidance.

The metrics in `results/results.csv` are from the recorded training run. They must not be described as independently reproduced test-set metrics until the original labelled test split is restored and evaluated.

## Automated tests

Run the fast SQLite persistence tests without importing or loading the YOLO model:

```powershell
.\.venv\Scripts\python.exe -m pytest -v tests/test_database_unit.py
```

Run the full API/model integration suite against the real `models/best.pt` checkpoint and demo images (requires `.venv` dependencies installed):

```powershell
$env:YOLO_CONFIG_DIR = "$env:TEMP\ultralytics"  # optional when AppData is restricted
.\.venv\Scripts\python.exe -m pytest -v tests/test_ecovision.py
```

The integration suite uses the real checkpoint and performs actual inference; it is not a mocked-model test. It verifies model loading, parity between direct `YOLO("models/best.pt")` and `/api/detect/image` + `/api/detect/frame`, upload format/size validation, CSV injection neutralization, date validation, security headers, history/analytics aggregation, and 404/error handling. See [`tests/YOLO_INTEGRATION_TESTS.md`](tests/YOLO_INTEGRATION_TESTS.md) for the Windows runner.

For the frontend, install dependencies from `frontend/package-lock.json` with `npm.cmd ci`, then run `npm.cmd run build` from the `frontend/` directory.

See [`docs/architecture.md`](docs/architecture.md) for the system components and request flow.

## Model Evaluation Discrepancy & Provenance Notes

> **Important:** Do **not** cite `results/results.csv` (`mAP@50 = 98.9%`) as the accuracy of the included `models/best.pt` checkpoint. The two artifacts do not match and appear to come from different training runs.

| Artifact | Precision | Recall | mAP@50 | mAP@50-95 | Status |
|---|---:|---:|---:|---:|---|
| **`models/best.pt`** (embedded metadata) | **58.11%** | **47.68%** | **49.23%** | **34.60%** | **Actual included checkpoint** (7 classes, YOLOv8n, Ultralytics `8.4.14`) |
| `results/results.csv` (epoch 50) | 99.29% | 97.40% | 98.9% | 89.48% | Different training run — **not** the accuracy of `models/best.pt` |

- The **About** page plots validation metrics extracted directly from the loaded `models/best.pt` checkpoint.
- `GET /api/model/info` explicitly returns `matches_loaded_checkpoint: false` and a `provenance_note` flagging this mismatch.
- **`demo/` images** are pre-annotated screenshots from an earlier session; upload clean, unannotated photos for best detection accuracy.
- **Database initialization**: No personal detection database is bundled in this public package. A fresh `data/ecovision.db` is created automatically on first startup or first database operation (`data/*.db` is ignored by Git).
- **Ultralytics runtime note**: `requirements.txt` pins `ultralytics==8.4.14` to match training. On newer Ultralytics versions (e.g., `8.4.220`), EcoVision preserves Pillow's original `Image.open` prior to importing Ultralytics so corrupt uploads return HTTP `400` cleanly instead of triggering an auto-install attempt for `pi-heif`.

## Deployment (Docker & Environment Variables)

### Option C: Production Container (Docker Compose)

Build and run the single-server container (multi-stage React build served by FastAPI with a persistent SQLite volume):

```powershell
docker compose up --build -d
```

Open **http://localhost:8000**. Health check runs against `GET /api/health`.

### Backend environment configuration

Copy `.env.example` to `.env` for local overrides or inject environment variables directly in your host/container. Available variables:

| Variable | Default | Purpose |
|---|---|---|
| `CORS_ORIGINS` | *(empty — localhost defaults only)* | Comma-separated exact browser origins (no `*` with credentials) |
| `ECOVISION_MODEL_PATH` | `./models/best.pt` | Path to trained YOLOv8 weights |
| `ECOVISION_DB_PATH` | `./data/ecovision.db` | Path to persistent SQLite database |
| `ECOVISION_DEFAULT_CONF` | `0.25` | Default image confidence threshold (`0.05`–`0.95`) |
| `ECOVISION_DEFAULT_WEBCAM_CONF` | `0.25` | Default webcam confidence threshold (`0.05`–`0.95`) |
| `ECOVISION_DEFAULT_IOU` | `0.70` | Default NMS IoU threshold (`0.10`–`0.95`) |
| `ECOVISION_MAX_UPLOAD_MB` | `15` | Maximum uploaded image size in MB (`1`–`100`) |

Do not commit `.env` or private secrets to the repository.

### Frontend API URL configuration

The frontend defaults to `/api` for same-origin deployments and local Vite
proxying. When hosting the frontend and backend separately, set
`frontend/.env` with `VITE_API_BASE_URL=https://your-backend.example.com/api`
and configure backend CORS to allow the frontend origin. See
`frontend/README.md` for details. Do not put secrets in `VITE_` variables.


## Application Screenshots

The following screenshots showcase the latest EcoVision interface, AI-powered waste detection, segregation guidance, analytics, and model information.

### 1. Home Dashboard
![EcoVision Home Dashboard](screenshots/01-home-dashboard.png)

### 2. AI Image Detection
![AI Image Detection](screenshots/02-ai-image-detection.png)

### 3. Image Detection Results

**Banana Detection**
![Banana Detection Result](screenshots/03-detection-result-banana.png)

**Cardboard Detection**
![Cardboard Detection Result](screenshots/04-detection-result-cardboard.png)

### 4. Live Webcam Detection
![Live Webcam Detection](screenshots/05-live-webcam-detection.png)

### 5. Smart Segregation Assistant

**Segregation Overview**
![Segregation Assistant Overview](screenshots/06-segregation-assistant-overview.png)

**Segregation Details**
![Segregation Assistant Details](screenshots/07-segregation-assistant-details.png)

### 6. Detection History
![EcoVision Detection History](screenshots/08-detection-history.png)

### 7. Analytics Dashboard

**Analytics Overview**
![Analytics Dashboard Overview](screenshots/09-analytics-overview.png)

**Detailed Analytics**
![Analytics Dashboard Details](screenshots/10-analytics-details.png)

### 8. About EcoVision
![About EcoVision](screenshots/11-about-ecovision.png)

### 9. Model Validation

**Additional Model Validation Details**
![Model Validation Details](screenshots/12-about-model-validation-details.png)

---

## 🚀 Future Enhancements

- Expand the dataset to support more waste categories and improve model generalization.
- Explore real-time waste segregation using IoT-enabled smart bins.
- Integrate automated waste collection and segregation mechanisms.
- Develop a mobile application for waste detection on the go.
- Enhance analytics with more detailed waste classification trends and insights.
- Explore cloud-based deployment for improved accessibility and scalability.

## Contributing

Contributions, issues, and feature requests are welcome!

If you would like to contribute:

1. Fork this repository.
2. Create a new branch (`git checkout -b feature/your-feature`).
3. Make your changes.
4. Commit your changes (`git commit -m "Add your feature"`).
5. Push to your branch (`git push origin feature/your-feature`).
6. Open a Pull Request.

Please ensure your changes are tested before submitting a Pull Request.

## 👩‍💻 Author

**Charukeerthy K**  
Computer Science and Engineering Undergraduate

- **GitHub:** [@charukeerthykumar](https://github.com/charukeerthykumar)
- **Project:** EcoVision — AI-Powered Smart Waste Classification and Segregation System

Designed and developed EcoVision to demonstrate the application of computer vision and deep learning in intelligent waste identification, classification, and segregation.

---

⭐ If you find this project interesting, consider giving it a star!
