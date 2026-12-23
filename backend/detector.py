"""Reusable YOLOv8 waste classification and detection engine for EcoVision."""

from __future__ import annotations

import base64
import hashlib
import io
import logging
import threading
import time
from collections import deque
from datetime import datetime
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional, Tuple

import cv2
import numpy as np
import torch
from PIL import Image, ImageOps, UnidentifiedImageError

# Preserve Pillow's original Image.open before Ultralytics monkey-patches it
# (newer Ultralytics versions attempt to import/install pi-heif on UnidentifiedImageError).
_PIL_IMAGE_OPEN = Image.open

from ultralytics import YOLO

from .config import (
    ALLOWED_PIL_FORMATS,
    DEFAULT_IMAGE_CONFIDENCE,
    DEFAULT_IOU_THRESHOLD,
    MAX_CONFIDENCE,
    MAX_IMAGE_PIXELS,
    MAX_IOU,
    MIN_CONFIDENCE,
    MIN_IOU,
    MODEL_PATH,
)

# Guard against decompression-bomb images across Pillow decoding
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
from .segregation import get_segregation_for_category

logger = logging.getLogger("ecovision.detector")
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(
        logging.Formatter("[%(asctime)s] %(levelname)s %(name)s: %(message)s")
    )
    logger.addHandler(handler)
logger.setLevel(logging.INFO)


class ModelLoadError(Exception):
    """Raised when the YOLOv8 weights file is missing or cannot be loaded."""


class InvalidImageError(Exception):
    """Raised when uploaded or captured image bytes cannot be decoded safely."""


class InferenceError(Exception):
    """Raised when YOLOv8 prediction fails unexpectedly."""


# Distinct BGR colors per waste category for high-contrast OpenCV bounding boxes
CATEGORY_BGR_COLORS: Dict[str, Tuple[int, int, int]] = {
    "cardboard": (9, 83, 180),       # Warm amber/brown
    "glass": (199, 132, 2),          # Sky blue
    "kitchen waste": (105, 150, 5),  # Emerald green
    "metal": (105, 85, 71),          # Slate steel
    "paper": (235, 99, 37),          # Cobalt blue
    "plastic": (136, 148, 13),       # Teal
    "rubber": (237, 58, 124),        # Violet
}


def _compute_file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


class WasteDetector:
    """Thread-safe cached wrapper around the user's original trained YOLOv8 model."""

    def __init__(self, model_path: Path = MODEL_PATH) -> None:
        self.model_path = Path(model_path).resolve()
        self._model: Optional[YOLO] = None
        self._load_lock = threading.Lock()
        self._infer_lock = threading.Lock()
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self._model_sha256: Optional[str] = None
        self._checkpoint_meta: Dict[str, Any] = {}
        self._recent_logs: Deque[Dict[str, Any]] = deque(maxlen=25)

    def load(self) -> YOLO:
        """Load and cache the trained YOLOv8 model once, emitting startup diagnostics."""
        if self._model is not None:
            return self._model

        with self._load_lock:
            if self._model is not None:
                return self._model

            if not self.model_path.exists():
                logger.error("Model weights missing at '%s'", self.model_path)
                raise ModelLoadError(
                    f"Trained YOLOv8 model weights not found at '{self.model_path}'."
                )

            try:
                model = YOLO(str(self.model_path))
                self._model_sha256 = _compute_file_sha256(self.model_path)
                self._checkpoint_meta = self._extract_checkpoint_metadata(self.model_path)
                self._model = model

                names = {int(k): str(v) for k, v in model.names.items()}
                logger.info(
                    "Loaded YOLOv8 model | path=%s | sha256=%s | task=%s | classes=%d | names=%s | device=%s",
                    self.model_path,
                    self._model_sha256[:12],
                    getattr(model, "task", "detect"),
                    len(names),
                    names,
                    self.device,
                )
                return model
            except Exception as exc:
                logger.exception("Failed to load YOLOv8 model from '%s'", self.model_path)
                raise ModelLoadError(f"Failed to load YOLOv8 model: {exc}") from exc

    @staticmethod
    def _extract_checkpoint_metadata(model_path: Path) -> Dict[str, Any]:
        """Inspect embedded training metrics and epoch curves directly from best.pt."""
        try:
            ckpt = torch.load(str(model_path), map_location="cpu", weights_only=False)
            train_args = ckpt.get("train_args") or {}
            train_metrics = ckpt.get("train_metrics") or {}
            train_results = ckpt.get("train_results") or {}

            epochs_list: List[Dict[str, Any]] = []
            raw_epochs = train_results.get("epoch") or []
            prec_list = train_results.get("metrics/precision(B)") or []
            rec_list = train_results.get("metrics/recall(B)") or []
            map50_list = train_results.get("metrics/mAP50(B)") or []
            map95_list = train_results.get("metrics/mAP50-95(B)") or []

            for i, ep in enumerate(raw_epochs):
                epochs_list.append(
                    {
                        "epoch": int(ep),
                        "precision": round(float(prec_list[i]) * 100, 2) if i < len(prec_list) else 0.0,
                        "recall": round(float(rec_list[i]) * 100, 2) if i < len(rec_list) else 0.0,
                        "map50": round(float(map50_list[i]) * 100, 2) if i < len(map50_list) else 0.0,
                        "map50_95": round(float(map95_list[i]) * 100, 2) if i < len(map95_list) else 0.0,
                    }
                )

            return {
                "trained_at": ckpt.get("date"),
                "ultralytics_version": ckpt.get("version"),
                "base_model": train_args.get("model"),
                "imgsz": train_args.get("imgsz"),
                "epochs": train_args.get("epochs"),
                "default_iou": train_args.get("iou", DEFAULT_IOU_THRESHOLD),
                "validation_metrics": {
                    "precision": round(float(train_metrics.get("metrics/precision(B)", 0.0)) * 100, 2),
                    "recall": round(float(train_metrics.get("metrics/recall(B)", 0.0)) * 100, 2),
                    "map50": round(float(train_metrics.get("metrics/mAP50(B)", 0.0)) * 100, 2),
                    "map50_95": round(float(train_metrics.get("metrics/mAP50-95(B)", 0.0)) * 100, 2),
                }
                if train_metrics
                else None,
                "epoch_history": epochs_list,
            }
        except Exception as exc:
            logger.warning("Could not read optional checkpoint metadata: %s", exc)
            return {}

    def get_class_names(self) -> Dict[int, str]:
        """Return the authoritative class_id -> class_name mapping from the loaded YOLOv8 model."""
        model = self.load()
        return {int(k): str(v) for k, v in model.names.items()}

    def get_model_info(self) -> Dict[str, Any]:
        """Return metadata about the loaded YOLOv8 model and runtime device."""
        model = self.load()
        names = self.get_class_names()
        gpu_name = None
        if self.device == "cuda":
            try:
                gpu_name = torch.cuda.get_device_name(0)
            except Exception:
                gpu_name = "CUDA GPU"

        return {
            "model_path": str(self.model_path),
            "model_filename": self.model_path.name,
            "model_sha256": self._model_sha256,
            "task": getattr(model, "task", "detect"),
            "num_classes": len(names),
            "class_names": names,
            "device": self.device,
            "gpu_name": gpu_name,
            "model_size_mb": round(self.model_path.stat().st_size / (1024 * 1024), 2),
            "checkpoint": self._checkpoint_meta,
        }

    def get_diagnostics(self) -> Dict[str, Any]:
        """Return developer diagnostics for verifying loaded weights, class IDs, and recent runs."""
        info = self.get_model_info()
        return {
            "model": info,
            "defaults": {
                "confidence_threshold": DEFAULT_IMAGE_CONFIDENCE,
                "iou_threshold": DEFAULT_IOU_THRESHOLD,
            },
            "recent_inferences": list(self._recent_logs),
        }

    @staticmethod
    def clamp_confidence(conf_threshold: float) -> float:
        return max(MIN_CONFIDENCE, min(float(conf_threshold), MAX_CONFIDENCE))

    @staticmethod
    def clamp_iou(iou_threshold: float) -> float:
        return max(MIN_IOU, min(float(iou_threshold), MAX_IOU))

    @staticmethod
    def decode_image_bytes(image_bytes: bytes) -> np.ndarray:
        """
        Safely decode uploaded/captured image bytes to a BGR OpenCV ndarray.
        Restricts decoded formats to JPEG/PNG, guards against decompression bombs,
        respects EXIF orientation, and handles RGBA/palette/grayscale images cleanly.
        """
        if not image_bytes:
            raise InvalidImageError("Uploaded file is empty.")

        try:
            with _PIL_IMAGE_OPEN(io.BytesIO(image_bytes)) as pil_img:
                img_format = (pil_img.format or "").upper()
                if img_format not in ALLOWED_PIL_FORMATS:
                    raise InvalidImageError(
                        "Unsupported image content format. Please upload a valid JPG, JPEG, or PNG image."
                    )
                pil_img = ImageOps.exif_transpose(pil_img)
                rgb_img = pil_img.convert("RGB")
                rgb_array = np.array(rgb_img)
        except InvalidImageError:
            raise
        except Image.DecompressionBombError as exc:
            raise InvalidImageError(
                "Image resolution is too large to process safely."
            ) from exc
        except (UnidentifiedImageError, OSError, ValueError) as exc:
            raise InvalidImageError(
                "Invalid or corrupted image file. Please upload a valid JPG, JPEG, or PNG image."
            ) from exc

        if rgb_array.ndim != 3 or rgb_array.shape[0] < 8 or rgb_array.shape[1] < 8:
            raise InvalidImageError("Image dimensions are too small or unsupported.")

        # Convert RGB (Pillow) -> BGR (OpenCV / Ultralytics numpy convention)
        return cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)

    @staticmethod
    def draw_annotations(bgr_image: np.ndarray, detections: List[Dict[str, Any]]) -> np.ndarray:
        """Draw crisp bounding boxes, category names, and confidence labels on a BGR copy."""
        annotated = bgr_image.copy()
        height, width = annotated.shape[:2]
        scale = max(0.55, min(width, height) / 900.0)
        thickness = max(2, int(round(scale * 3)))
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = max(0.55, min(1.0, scale * 0.85))
        font_thickness = max(1, int(round(scale * 2)))

        for det in detections:
            x1, y1, x2, y2 = [int(round(v)) for v in det["bbox"]]
            x1 = max(0, min(x1, width - 1))
            y1 = max(0, min(y1, height - 1))
            x2 = max(0, min(x2, width - 1))
            y2 = max(0, min(y2, height - 1))

            category = str(det["category"])
            conf = float(det["confidence"])
            color = CATEGORY_BGR_COLORS.get(category.lower(), (105, 150, 5))

            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, thickness)

            label = f"{category.title()} {conf:.1f}%"
            (text_w, text_h), baseline = cv2.getTextSize(label, font, font_scale, font_thickness)
            pad_x = 8
            pad_y = 6
            label_y1 = y1 - text_h - pad_y * 2
            if label_y1 < 0:
                label_y1 = y1
            label_y2 = label_y1 + text_h + pad_y * 2
            label_x2 = min(width, x1 + text_w + pad_x * 2)

            cv2.rectangle(annotated, (x1, label_y1), (label_x2, label_y2), color, -1)
            cv2.putText(
                annotated,
                label,
                (x1 + pad_x, label_y2 - pad_y - baseline // 2),
                font,
                font_scale,
                (255, 255, 255),
                font_thickness,
                cv2.LINE_AA,
            )

        return annotated

    @staticmethod
    def encode_bgr_to_base64(bgr_image: np.ndarray, ext: str = ".jpg", quality: int = 90) -> str:
        """Encode a BGR image into a data URI string."""
        params = [cv2.IMWRITE_JPEG_QUALITY, quality] if ext.lower() in {".jpg", ".jpeg"} else []
        ok, buffer = cv2.imencode(ext, bgr_image, params)
        if not ok:
            raise InferenceError("Failed to encode annotated image.")
        mime = "image/png" if ext.lower() == ".png" else "image/jpeg"
        b64 = base64.b64encode(buffer.tobytes()).decode("ascii")
        return f"data:{mime};base64,{b64}"

    def detect(
        self,
        bgr_image: np.ndarray,
        conf_threshold: float = DEFAULT_IMAGE_CONFIDENCE,
        iou_threshold: float = DEFAULT_IOU_THRESHOLD,
        include_annotated_image: bool = True,
        encode_ext: str = ".jpg",
        source_label: str = "image",
    ) -> Dict[str, Any]:
        """
        Single shared YOLOv8 inference function used by image upload, webcam web frames,
        and standalone webcam mode.

        Uses the exact model.names metadata from the loaded .pt checkpoint as the source of truth.
        """
        model = self.load()
        conf = self.clamp_confidence(conf_threshold)
        iou = self.clamp_iou(iou_threshold)
        height, width = bgr_image.shape[:2]

        start = time.perf_counter()
        try:
            with self._infer_lock:
                # Matches original webcam.py invocation: model(frame, conf=..., iou=...)
                results = model(
                    bgr_image,
                    conf=conf,
                    iou=iou,
                    device=self.device,
                    verbose=False,
                )
        except Exception as exc:
            logger.exception(
                "YOLOv8 inference error | source=%s | dims=%dx%d | conf=%.2f | iou=%.2f",
                source_label,
                width,
                height,
                conf,
                iou,
            )
            raise InferenceError(f"YOLOv8 inference failed: {exc}") from exc
        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)

        result = results[0]
        names = {int(k): str(v) for k, v in model.names.items()}
        detections: List[Dict[str, Any]] = []
        category_counts: Dict[str, int] = {}

        boxes = result.boxes
        if boxes is not None and len(boxes) > 0:
            for box in boxes:
                cls_id = int(box.cls[0].item())
                conf_score = float(box.conf[0].item())
                xyxy = [round(float(v), 2) for v in box.xyxy[0].tolist()]
                cls_name = names.get(cls_id, f"class_{cls_id}")
                conf_pct = round(conf_score * 100.0, 2)

                detections.append(
                    {
                        "class_id": cls_id,
                        "category": cls_name,
                        "confidence": conf_pct,
                        "bbox": xyxy,
                    }
                )
                category_counts[cls_name] = category_counts.get(cls_name, 0) + 1

        detections.sort(key=lambda item: item["confidence"], reverse=True)

        segregation_recommendations = []
        seen_cats = set()
        for det in detections:
            cat_key = det["category"].lower()
            if cat_key not in seen_cats:
                seen_cats.add(cat_key)
                guide = get_segregation_for_category(cat_key)
                if guide:
                    segregation_recommendations.append(guide)

        annotated_data_url: Optional[str] = None
        if include_annotated_image:
            annotated_bgr = self.draw_annotations(bgr_image, detections)
            annotated_data_url = self.encode_bgr_to_base64(annotated_bgr, ext=encode_ext)

        diag_entry = {
            "timestamp": datetime.now().isoformat(timespec="seconds"),
            "source": source_label,
            "dimensions": f"{width}x{height}",
            "conf_threshold": round(conf, 2),
            "iou_threshold": round(iou, 2),
            "total_objects": len(detections),
            "predictions": [
                {
                    "class_id": d["class_id"],
                    "category": d["category"],
                    "confidence": d["confidence"],
                }
                for d in detections
            ],
            "inference_time_ms": elapsed_ms,
        }
        self._recent_logs.appendleft(diag_entry)

        logger.info(
            "Inference | source=%s | dims=%dx%d | conf=%.2f | iou=%.2f | objs=%d | preds=%s | %.2fms",
            source_label,
            width,
            height,
            conf,
            iou,
            len(detections),
            [(d["class_id"], d["category"], d["confidence"]) for d in detections],
            elapsed_ms,
        )

        return {
            "total_objects": len(detections),
            "confidence_threshold": round(conf * 100.0, 1),
            "iou_threshold": round(iou * 100.0, 1),
            "inference_time_ms": elapsed_ms,
            "image_width": width,
            "image_height": height,
            "detections": detections,
            "category_counts": category_counts,
            "segregation_recommendations": segregation_recommendations,
            "annotated_image": annotated_data_url,
            "model_classes": names,
        }

    # Backwards-compatible alias
    def predict_bgr(
        self,
        bgr_image: np.ndarray,
        conf_threshold: float = DEFAULT_IMAGE_CONFIDENCE,
        iou_threshold: float = DEFAULT_IOU_THRESHOLD,
        include_annotated_image: bool = True,
        encode_ext: str = ".jpg",
        source_label: str = "bgr",
    ) -> Dict[str, Any]:
        return self.detect(
            bgr_image=bgr_image,
            conf_threshold=conf_threshold,
            iou_threshold=iou_threshold,
            include_annotated_image=include_annotated_image,
            encode_ext=encode_ext,
            source_label=source_label,
        )

    def predict_image_bytes(
        self,
        image_bytes: bytes,
        conf_threshold: float = DEFAULT_IMAGE_CONFIDENCE,
        iou_threshold: float = DEFAULT_IOU_THRESHOLD,
        include_annotated_image: bool = True,
        encode_ext: str = ".png",
        source_label: str = "image_upload",
    ) -> Dict[str, Any]:
        """Decode image bytes safely and run the shared YOLOv8 inference function."""
        bgr_image = self.decode_image_bytes(image_bytes)
        return self.detect(
            bgr_image=bgr_image,
            conf_threshold=conf_threshold,
            iou_threshold=iou_threshold,
            include_annotated_image=include_annotated_image,
            encode_ext=encode_ext,
            source_label=source_label,
        )


# Singleton detector instance cached across backend requests
detector = WasteDetector()
