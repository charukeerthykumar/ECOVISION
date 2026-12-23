# EcoVision Architecture

## System overview

EcoVision is a browser-based waste-detection application. The React frontend communicates with a FastAPI backend through JSON and multipart HTTP requests. The backend uses the trained YOLOv8 checkpoint for inference, OpenCV for image handling and annotations, and SQLite for detection history and analytics.

```mermaid
flowchart TD
    U[User] -->|Browser interaction| FE[React + Vite frontend]
    FE -->|HTTP /api requests| API[FastAPI application]
    API -->|Image bytes| IMG[Pillow + OpenCV image decoding]
    IMG --> DET[Cached YOLOv8 detector]
    DET --> MODEL[models/best.pt]
    DET -->|Predictions + annotated image| API
    API -->|Persist detections| DB[(SQLite database)]
    API -->|Segregation lookup| GUIDE[7-category guidance]
    DB -->|History + aggregates| API
    API -->|JSON responses| FE
```

## Main components

| Component | Responsibility |
|---|---|
| `frontend/src/` | Dashboard, image detection, webcam, segregation guidance, history, analytics and about pages. |
| `frontend/src/api/client.js` | Centralized browser-side API requests and configurable API base URL. |
| `backend/main.py` | FastAPI routes, upload validation, CORS configuration and optional serving of the built frontend. |
| `backend/detector.py` | Loads and caches `models/best.pt`, decodes images, runs inference and draws annotations. |
| `backend/database.py` | SQLite schema, detection persistence, history queries, CSV export and analytics aggregation. |
| `backend/segregation.py` | Disposal and recycling guidance for the seven model categories. |
| `backend/webcam.py` | Local camera availability probe and standalone webcam helper. |

## Image-detection request flow

1. The user selects an image in the frontend.
2. The frontend sends it as multipart form data to `POST /api/detect/image`.
3. FastAPI checks the filename extension, MIME type, non-empty content and configured upload-size limit.
4. The detector decodes the image, runs YOLO inference and optionally returns a base64-encoded annotated image.
5. If history saving is enabled and at least one object is detected, the backend stores the detection and its individual objects in SQLite. An optional request key makes repeat submissions idempotent.
6. The API returns the detections, image dimensions, recommendations and saved-history record to the frontend.

The webcam page follows the same inference engine through `POST /api/detect/frame`; frames are submitted by the browser rather than exposing the server's camera to a remote browser.

## Data and model boundaries

- `models/best.pt` is the inference checkpoint included with the project.
- `data/ecovision.db` is created by the backend at runtime and is ignored by Git.
- `results/results.csv` and the evaluation plots are artifacts from the recorded training run. They are not proof of a separately reproduced test-set evaluation.
- The dataset archive and labelled train/validation/test splits are not included. See [`../datasets/README.md`](../datasets/README.md) before attempting to reproduce training or evaluation.

## Local development and deployment shape

During development, Vite serves the React application on port `5173` and proxies `/api` to FastAPI on `127.0.0.1:8000`. For a same-origin production setup, build the frontend and let FastAPI serve `frontend/dist` (or run `docker compose up --build` using the root `Dockerfile`). For a separately hosted frontend, set `VITE_API_BASE_URL` to the backend API base URL and configure `CORS_ORIGINS` with the exact frontend origin(s).

## Security & reliability controls

- **Upload validation**: Extension, MIME type, byte-size cap (streaming read capped at `ECOVISION_MAX_UPLOAD_MB + 1` bytes), Pillow format allow-list (`JPEG`, `PNG`, `MPO`), decompression-bomb pixel cap (`40M` px), and preservation of Pillow's original `Image.open` prior to Ultralytics import.
- **Database safety**: Parameterized SQLite queries, foreign-key cascades, `request_key` idempotency, strict `YYYY-MM-DD` date-range validation, and CSV formula-injection neutralization on export.
- **HTTP headers & CORS**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=()`, explicit allowed CORS methods/headers, and wildcard `*` rejection when credentials are enabled.
- **Frontend resilience**: React `ErrorBoundary`, shared `API_BASE` URL helpers, debounced history filtering, `Escape`-dismissible modals/sidebar, and mobile-responsive drawer backdrop.

This document describes the source configuration; it does not imply that the application has been deployed to a public hosting provider.
