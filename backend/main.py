"""FastAPI backend server for EcoVision — AI-Powered Smart Waste Classification and Segregation System."""

from __future__ import annotations

import csv
import os
import re
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from .config import (
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_MIME_TYPES,
    DEFAULT_IMAGE_CONFIDENCE,
    DEFAULT_IOU_THRESHOLD,
    DEFAULT_WEBCAM_CONFIDENCE,
    DEMO_DIR,
    FRONTEND_DIST_DIR,
    MAX_IMAGE_UPLOAD_BYTES,
    MAX_REQUEST_KEY_LENGTH,
    RESULTS_DIR,
    SUPPORTED_CLASSES,
)
from .database import (
    DatabaseError,
    clear_detections,
    count_detections,
    delete_detection,
    export_detections_csv,
    get_analytics_summary,
    get_detection_by_id,
    init_db,
    list_detections,
    record_detection,
)
from .detector import InferenceError, InvalidImageError, ModelLoadError, detector
from .segregation import get_all_segregation_guides, get_segregation_for_category
from .webcam import probe_local_camera


_DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _validate_date_range(start_date: Optional[str], end_date: Optional[str]) -> tuple[Optional[str], Optional[str]]:
    """Validate optional YYYY-MM-DD query dates and ensure start_date <= end_date."""
    s = start_date.strip() if start_date and start_date.strip() else None
    e = end_date.strip() if end_date and end_date.strip() else None

    for label, val in (("start_date", s), ("end_date", e)):
        if val is None:
            continue
        if not _DATE_PATTERN.match(val):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid {label} format. Use YYYY-MM-DD.",
            )
        try:
            datetime.strptime(val, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid {label} calendar date. Use YYYY-MM-DD.",
            )

    if s and e and s > e:
        raise HTTPException(
            status_code=400,
            detail="start_date cannot be later than end_date.",
        )
    return s, e


def _normalize_request_key(request_key: Optional[str]) -> Optional[str]:
    if not request_key:
        return None
    cleaned = request_key.strip()
    if not cleaned:
        return None
    if len(cleaned) > MAX_REQUEST_KEY_LENGTH:
        raise HTTPException(
            status_code=400,
            detail=f"request_key must be at most {MAX_REQUEST_KEY_LENGTH} characters.",
        )
    return cleaned


def _parse_training_metrics(checkpoint_metrics: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Read historical training CSV from results/results.csv if present."""
    csv_path = RESULTS_DIR / "results.csv"
    if not csv_path.exists():
        return {"available": False, "epochs": [], "final": None, "matches_loaded_checkpoint": False}

    epochs: List[Dict[str, Any]] = []
    try:
        with csv_path.open("r", encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            for row in reader:
                cleaned = {k.strip(): v.strip() for k, v in row.items() if k}
                epochs.append(
                    {
                        "epoch": int(float(cleaned.get("epoch", 0))),
                        "precision": round(float(cleaned.get("metrics/precision(B)", 0)) * 100, 2),
                        "recall": round(float(cleaned.get("metrics/recall(B)", 0)) * 100, 2),
                        "map50": round(float(cleaned.get("metrics/mAP50(B)", 0)) * 100, 2),
                        "map50_95": round(float(cleaned.get("metrics/mAP50-95(B)", 0)) * 100, 2),
                        "train_box_loss": round(float(cleaned.get("train/box_loss", 0)), 4),
                        "val_box_loss": round(float(cleaned.get("val/box_loss", 0)), 4),
                    }
                )
    except Exception:
        return {"available": False, "epochs": [], "final": None, "matches_loaded_checkpoint": False}

    final_row = epochs[-1] if epochs else None
    matches_checkpoint = False
    if final_row and checkpoint_metrics and "map50" in checkpoint_metrics:
        matches_checkpoint = abs(float(final_row["map50"]) - float(checkpoint_metrics["map50"])) < 1.0

    note = (
        None
        if matches_checkpoint or not checkpoint_metrics
        else (
            "results/results.csv appears to be from a different training run than the "
            "metrics embedded inside models/best.pt."
        )
    )

    return {
        "available": len(epochs) > 0,
        "total_epochs": len(epochs),
        "epochs": epochs,
        "final": final_row,
        "matches_loaded_checkpoint": matches_checkpoint,
        "provenance_note": note,
    }


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite database and warm up the YOLOv8 model at startup."""
    try:
        init_db()
    except DatabaseError:
        pass
    try:
        detector.load()
    except ModelLoadError:
        pass
    yield


app = FastAPI(
    title="EcoVision API",
    description="AI-Powered Smart Waste Classification and Segregation System",
    version="1.2.0",
    lifespan=lifespan,
)

# Keep local development origins available and allow explicit production frontend
# origins through the comma-separated CORS_ORIGINS environment variable.
# Example: CORS_ORIGINS=https://ecovision.example.com
_local_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]
_configured_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "").split(",")
    if origin.strip() and origin.strip() != "*"
]
_allowed_origins = list(dict.fromkeys(_local_origins + _configured_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept", "Authorization"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "camera=(self), microphone=()")
    return response


@app.exception_handler(DatabaseError)
async def database_exception_handler(_request, _exc: DatabaseError):
    return JSONResponse(
        status_code=500,
        content={"detail": "A database error occurred while processing your request."},
    )


def _validate_image_upload(file: UploadFile, content: bytes) -> str:
    """Validate uploaded image extension, MIME type, and size."""
    filename = (file.filename or "upload.jpg").strip()
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPG, JPEG, or PNG image.",
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_MIME_TYPES:
        if file.content_type.lower() != "application/octet-stream":
            raise HTTPException(
                status_code=400,
                detail="Unsupported image MIME type. Please upload a JPG, JPEG, or PNG image.",
            )

    if not content:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    if len(content) > MAX_IMAGE_UPLOAD_BYTES:
        max_mb = MAX_IMAGE_UPLOAD_BYTES // (1024 * 1024)
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds maximum allowed size of {max_mb} MB.",
        )

    return ext


@app.get("/api/health")
async def health_check() -> Dict[str, Any]:
    """Check backend health, YOLOv8 model availability, and database readiness."""
    model_ready = False
    model_error = None
    model_info = None
    try:
        model_info = detector.get_model_info()
        model_ready = True
    except ModelLoadError as exc:
        model_error = str(exc)

    db_ready = False
    try:
        init_db()
        db_ready = True
    except DatabaseError:
        db_ready = False

    return {
        "status": "ok" if (model_ready and db_ready) else "degraded",
        "version": app.version,
        "project": "EcoVision",
        "tagline": "See Waste. Sort Smart. Save the Planet.",
        "model_ready": model_ready,
        "model_error": model_error,
        "model_info": model_info,
        "database_ready": db_ready,
    }


@app.get("/api/diagnostics")
async def model_diagnostics() -> Dict[str, Any]:
    """Developer diagnostics endpoint verifying loaded .pt path, class IDs, and recent runs."""
    try:
        return detector.get_diagnostics()
    except ModelLoadError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@app.get("/api/model/info")
async def model_info() -> Dict[str, Any]:
    """Return YOLOv8 model metadata, checkpoint training metrics, and demo/evaluation assets."""
    try:
        info = detector.get_model_info()
    except ModelLoadError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    demo_files = []
    if DEMO_DIR.exists():
        demo_files = sorted(
            f.name
            for f in DEMO_DIR.iterdir()
            if f.is_file() and f.suffix.lower() in ALLOWED_IMAGE_EXTENSIONS
        )

    eval_files = []
    if RESULTS_DIR.exists():
        eval_files = sorted(
            f.name
            for f in RESULTS_DIR.iterdir()
            if f.is_file() and f.suffix.lower() in {".png", ".jpg", ".jpeg"}
        )

    ordered_classes = [info["class_names"][idx] for idx in sorted(info["class_names"].keys())]

    ckpt_metrics = (info.get("checkpoint") or {}).get("validation_metrics")
    return {
        "model": info,
        "training": _parse_training_metrics(checkpoint_metrics=ckpt_metrics),
        "demo_images": demo_files,
        "evaluation_assets": eval_files,
        "supported_classes": ordered_classes,
    }


@app.get("/api/demo-images/{filename}")
async def get_demo_image(filename: str):
    """Serve a sample waste image from the demo/ directory safely."""
    safe_name = Path(filename).name
    if safe_name.startswith(".") or Path(safe_name).suffix.lower() not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(status_code=404, detail="Demo image not found.")
    target = (DEMO_DIR / safe_name).resolve()
    if not DEMO_DIR.exists() or target.parent != DEMO_DIR.resolve() or not target.is_file():
        raise HTTPException(status_code=404, detail="Demo image not found.")
    return FileResponse(target)


@app.get("/api/evaluation-assets/{filename}")
async def get_evaluation_asset(filename: str):
    """Serve a YOLOv8 evaluation chart from the results/ directory safely."""
    safe_name = Path(filename).name
    if safe_name.startswith(".") or Path(safe_name).suffix.lower() not in {".png", ".jpg", ".jpeg"}:
        raise HTTPException(status_code=404, detail="Evaluation asset not found.")
    target = (RESULTS_DIR / safe_name).resolve()
    if not RESULTS_DIR.exists() or target.parent != RESULTS_DIR.resolve() or not target.is_file():
        raise HTTPException(status_code=404, detail="Evaluation asset not found.")
    return FileResponse(target)


@app.get("/api/dashboard")
async def get_dashboard() -> Dict[str, Any]:
    """Return live dashboard statistics calculated strictly from SQLite records."""
    summary = get_analytics_summary()
    try:
        info = detector.get_model_info()
        classes = [info["class_names"][k] for k in sorted(info["class_names"].keys())]
    except ModelLoadError:
        info = None
        classes = SUPPORTED_CLASSES

    return {
        "total_scans": summary["total_scans"],
        "total_objects": summary["total_objects"],
        "supported_categories_count": len(classes),
        "supported_categories": classes,
        "avg_confidence": summary["avg_confidence"],
        "most_detected_category": summary["most_detected_category"],
        "category_distribution": summary["category_distribution"],
        "daily_trends": summary["daily_trends"],
        "source_comparison": summary["source_comparison"],
        "recent_detections": summary["recent_detections"],
        "model_info": info,
    }


@app.post("/api/detect/image")
async def detect_uploaded_image(
    file: UploadFile = File(...),
    conf_threshold: float = Form(DEFAULT_IMAGE_CONFIDENCE),
    iou_threshold: float = Form(DEFAULT_IOU_THRESHOLD),
    save_history: bool = Form(True),
    request_key: Optional[str] = Form(None),
) -> Dict[str, Any]:
    """Run shared YOLOv8 inference on an uploaded image and optionally store in SQLite."""
    # Read at most one byte beyond the configured limit. This rejects oversized
    # uploads without buffering an arbitrarily large request into application memory.
    content = await file.read(MAX_IMAGE_UPLOAD_BYTES + 1)
    ext = _validate_image_upload(file, content)
    safe_request_key = _normalize_request_key(request_key)
    encode_ext = ".png" if ext == ".png" else ".jpg"

    try:
        prediction = detector.predict_image_bytes(
            image_bytes=content,
            conf_threshold=conf_threshold,
            iou_threshold=iou_threshold,
            include_annotated_image=True,
            encode_ext=encode_ext,
            source_label="image_upload",
        )
    except ModelLoadError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except InvalidImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except InferenceError:
        raise HTTPException(
            status_code=500,
            detail="Image detection failed due to an inference error.",
        )

    saved_record = None
    if save_history and prediction["total_objects"] > 0:
        saved_record = record_detection(
            detected_objects=prediction["detections"],
            source="image_upload",
            image_width=prediction["image_width"],
            image_height=prediction["image_height"],
            request_key=safe_request_key,
        )

    return {
        **prediction,
        "filename": Path(file.filename or "image").name,
        "saved_record": saved_record,
    }


@app.post("/api/detect/frame")
async def detect_webcam_frame(
    file: UploadFile = File(...),
    conf_threshold: float = Form(DEFAULT_WEBCAM_CONFIDENCE),
    iou_threshold: float = Form(DEFAULT_IOU_THRESHOLD),
    save_history: bool = Form(False),
    include_annotated: bool = Form(False),
    request_key: Optional[str] = Form(None),
) -> Dict[str, Any]:
    """Run shared YOLOv8 inference on a webcam frame."""
    # Bound webcam-frame reads as well as regular image uploads.
    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_MIME_TYPES:
        if file.content_type.lower() != "application/octet-stream":
            raise HTTPException(
                status_code=400,
                detail="Unsupported camera frame MIME type. Expected JPEG or PNG.",
            )
    content = await file.read(MAX_IMAGE_UPLOAD_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="Empty camera frame received.")
    if len(content) > MAX_IMAGE_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Camera frame exceeds maximum size.")
    safe_request_key = _normalize_request_key(request_key)

    try:
        prediction = detector.predict_image_bytes(
            image_bytes=content,
            conf_threshold=conf_threshold,
            iou_threshold=iou_threshold,
            include_annotated_image=include_annotated,
            encode_ext=".jpg",
            source_label="webcam",
        )
    except ModelLoadError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except InvalidImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except InferenceError:
        raise HTTPException(status_code=500, detail="Webcam frame inference failed.")

    saved_record = None
    if save_history and prediction["total_objects"] > 0:
        saved_record = record_detection(
            detected_objects=prediction["detections"],
            source="webcam",
            image_width=prediction["image_width"],
            image_height=prediction["image_height"],
            request_key=safe_request_key,
        )

    return {
        **prediction,
        "saved_record": saved_record,
    }


@app.get("/api/webcam/probe")
async def webcam_probe(camera_index: int = Query(0, ge=0, le=5)) -> Dict[str, Any]:
    """Probe local OpenCV camera availability."""
    return probe_local_camera(camera_index=camera_index)


@app.get("/api/segregation")
async def list_segregation_guides() -> Dict[str, Any]:
    """Return smart segregation guides for all supported YOLOv8 categories."""
    guides = get_all_segregation_guides()
    return {"categories": guides, "count": len(guides)}


@app.get("/api/segregation/{category}")
async def get_segregation_guide(category: str) -> Dict[str, Any]:
    """Return segregation guidance for a specific waste category."""
    guide = get_segregation_for_category(category)
    if not guide:
        raise HTTPException(
            status_code=404,
            detail=f"No segregation guide found for category '{category}'.",
        )
    return guide


@app.get("/api/history")
async def get_history(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    limit: int = Query(200, ge=1, le=1000),
) -> Dict[str, Any]:
    """Retrieve detection history from SQLite with search, category, date, and sort filters."""
    safe_start, safe_end = _validate_date_range(start_date, end_date)
    records = list_detections(
        search=search,
        category=category,
        source=source,
        start_date=safe_start,
        end_date=safe_end,
        sort_order=sort_order,
        limit=limit,
    )
    total_count = count_detections(
        search=search,
        category=category,
        source=source,
        start_date=safe_start,
        end_date=safe_end,
    )
    return {
        "records": records,
        "count": len(records),
        "total_count": total_count,
        "truncated": total_count > len(records),
    }


@app.get("/api/history/export")
async def export_history(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    source: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
):
    """Export filtered detection history as downloadable CSV."""
    safe_start, safe_end = _validate_date_range(start_date, end_date)
    csv_content = export_detections_csv(
        search=search,
        category=category,
        source=source,
        start_date=safe_start,
        end_date=safe_end,
        sort_order=sort_order,
    )
    return Response(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="ecovision_detection_history.csv"'
        },
    )


@app.get("/api/history/{record_id}")
async def get_history_record(record_id: int) -> Dict[str, Any]:
    """Retrieve full object-level details for one detection record."""
    record = get_detection_by_id(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Detection record not found.")

    seen = set()
    guides = []
    for obj in record.get("objects", []):
        cat = str(obj.get("category", "")).lower()
        if cat and cat not in seen:
            seen.add(cat)
            guide = get_segregation_for_category(cat)
            if guide:
                guides.append(guide)

    return {"record": record, "segregation_recommendations": guides}


@app.delete("/api/history/{record_id}")
async def delete_history_record(record_id: int) -> Dict[str, Any]:
    """Delete a single detection record."""
    deleted = delete_detection(record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Detection record not found.")
    return {"deleted": True, "id": record_id}


@app.delete("/api/history")
async def clear_all_history() -> Dict[str, Any]:
    """Clear all detection records from SQLite."""
    removed = clear_detections()
    return {"cleared": True, "removed_count": removed}


@app.get("/api/analytics")
async def get_analytics(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
) -> Dict[str, Any]:
    """Return interactive analytics data computed from SQLite detection records."""
    safe_start, safe_end = _validate_date_range(start_date, end_date)
    return get_analytics_summary(start_date=safe_start, end_date=safe_end)


# Optional production static frontend serving if `frontend/dist` has been built
if FRONTEND_DIST_DIR.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="frontend_assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = (FRONTEND_DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and FRONTEND_DIST_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        index_file = FRONTEND_DIST_DIR / "index.html"
        if index_file.exists():
            return FileResponse(index_file)
        raise HTTPException(status_code=404, detail="Frontend build not found.")
