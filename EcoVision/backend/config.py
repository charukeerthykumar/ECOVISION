"""Configuration constants and path resolution for EcoVision."""

from pathlib import Path

# Root directory of the EcoVision project (parent of backend/)
PROJECT_ROOT = Path(__file__).resolve().parent.parent

MODEL_PATH = (PROJECT_ROOT / "models" / "best.pt").resolve()
DATA_DIR = PROJECT_ROOT / "data"
DATABASE_PATH = DATA_DIR / "ecovision.db"
RESULTS_DIR = PROJECT_ROOT / "results"
DEMO_DIR = PROJECT_ROOT / "demo"
DATASET_YAML_PATH = PROJECT_ROOT / "datasets" / "data.yaml"
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"

# Model & inference defaults
# 0.25 initial confidence threshold for testing; matches Ultralytics default iou=0.70 used in webcam.py
DEFAULT_IMAGE_CONFIDENCE = 0.25
DEFAULT_WEBCAM_CONFIDENCE = 0.25
DEFAULT_IOU_THRESHOLD = 0.70
MIN_CONFIDENCE = 0.05
MAX_CONFIDENCE = 0.95
MIN_IOU = 0.10
MAX_IOU = 0.95

# Upload validation
MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_IMAGE_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png"}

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
