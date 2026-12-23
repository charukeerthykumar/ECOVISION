"""Configuration constants and path resolution for EcoVision."""

import os
from pathlib import Path


def _env_float(name: str, default: float, minimum: float, maximum: float) -> float:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    try:
        value = float(raw)
    except ValueError:
        return default
    return max(minimum, min(value, maximum))


def _env_int(name: str, default: int, minimum: int, maximum: int) -> int:
    raw = os.getenv(name)
    if raw is None or not raw.strip():
        return default
    try:
        value = int(raw)
    except ValueError:
        return default
    return max(minimum, min(value, maximum))


# Root directory of the EcoVision project (parent of backend/)
PROJECT_ROOT = Path(__file__).resolve().parent.parent

_default_model_path = PROJECT_ROOT / "models" / "best.pt"
MODEL_PATH = Path(os.getenv("ECOVISION_MODEL_PATH", str(_default_model_path))).expanduser().resolve()

DATA_DIR = PROJECT_ROOT / "data"
_default_db_path = DATA_DIR / "ecovision.db"
DATABASE_PATH = Path(os.getenv("ECOVISION_DB_PATH", str(_default_db_path))).expanduser().resolve()

RESULTS_DIR = PROJECT_ROOT / "results"
DEMO_DIR = PROJECT_ROOT / "demo"
DATASET_YAML_PATH = PROJECT_ROOT / "datasets" / "data.yaml"
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"

# Model & inference defaults
# 0.25 initial confidence threshold for testing; matches Ultralytics default iou=0.70 used in webcam.py
MIN_CONFIDENCE = 0.05
MAX_CONFIDENCE = 0.95
MIN_IOU = 0.10
MAX_IOU = 0.95
DEFAULT_IMAGE_CONFIDENCE = _env_float("ECOVISION_DEFAULT_CONF", 0.25, MIN_CONFIDENCE, MAX_CONFIDENCE)
DEFAULT_WEBCAM_CONFIDENCE = _env_float("ECOVISION_DEFAULT_WEBCAM_CONF", 0.25, MIN_CONFIDENCE, MAX_CONFIDENCE)
DEFAULT_IOU_THRESHOLD = _env_float("ECOVISION_DEFAULT_IOU", 0.70, MIN_IOU, MAX_IOU)

# Upload validation
MAX_IMAGE_UPLOAD_MB = _env_int("ECOVISION_MAX_UPLOAD_MB", 15, 1, 100)
MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024
MAX_IMAGE_PIXELS = 40_000_000  # Decompression-bomb guard (~40 megapixels)
MAX_REQUEST_KEY_LENGTH = 128
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "MPO"}

# Fallback reference class list (runtime source of truth is loaded from model.names)
SUPPORTED_CLASSES = [
    "cardboard",
    "glass",
    "kitchen waste",
    "metal",
    "paper",
    "plastic",
    "rubber",
]
