"""Webcam detection module reusing EcoVision's shared YOLOv8 engine."""

from __future__ import annotations

import cv2

from .config import DEFAULT_IOU_THRESHOLD, DEFAULT_WEBCAM_CONFIDENCE
from .detector import WasteDetector, detector


def probe_local_camera(camera_index: int = 0) -> dict:
    """Check whether a local OpenCV camera device can be opened."""
    cap = cv2.VideoCapture(camera_index)
    try:
        opened = bool(cap.isOpened())
        if not opened:
            return {
                "available": False,
                "camera_index": camera_index,
                "message": f"No local OpenCV camera accessible at index {camera_index}.",
            }
        ret, frame = cap.read()
        if not ret or frame is None:
            return {
                "available": False,
                "camera_index": camera_index,
                "message": "Camera opened but failed to capture a frame.",
            }
        h, w = frame.shape[:2]
        return {
            "available": True,
            "camera_index": camera_index,
            "resolution": f"{w}x{h}",
            "message": "Local camera is accessible.",
        }
    finally:
        cap.release()


def run_standalone_webcam(
    camera_index: int = 0,
    conf_threshold: float = DEFAULT_WEBCAM_CONFIDENCE,
    iou_threshold: float = DEFAULT_IOU_THRESHOLD,
    engine: WasteDetector = detector,
) -> None:
    """Run real-time YOLOv8 waste detection in an OpenCV window using the shared engine."""
    engine.load()
    cap = cv2.VideoCapture(camera_index)

    if not cap.isOpened():
        print("ERROR: Webcam not accessible")
        return

    window_title = "EcoVision - Live Detection"
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                print("Failed to grab frame")
                break

            prediction = engine.detect(
                bgr_image=frame,
                conf_threshold=conf_threshold,
                iou_threshold=iou_threshold,
                include_annotated_image=False,
                source_label="standalone_webcam",
            )
            annotated_frame = engine.draw_annotations(frame, prediction["detections"])
            cv2.imshow(window_title, annotated_frame)

            if cv2.waitKey(60) & 0xFF == ord("q"):
                break
    finally:
        cap.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    run_standalone_webcam()
