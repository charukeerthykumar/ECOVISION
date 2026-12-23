"""Automated end-to-end test suite for EcoVision backend, YOLOv8 engine, and SQLite persistence."""

from __future__ import annotations

import io
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend import database as db_module  # noqa: E402
from backend.config import DEMO_DIR, SUPPORTED_CLASSES  # noqa: E402
from backend.detector import detector  # noqa: E402
from backend.main import app  # noqa: E402


@pytest.fixture()
def temp_db(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    """Isolate each test run with a fresh temporary SQLite database."""
    test_db_path = tmp_path / "test_ecovision.db"
    monkeypatch.setattr(db_module, "DATABASE_PATH", test_db_path)

    # Patch default argument bindings for database helper functions imported in main.py
    import backend.main as main_module

    def wrap_with_db(fn):
        def wrapper(*args, **kwargs):
            kwargs.setdefault("db_path", test_db_path)
            return fn(*args, **kwargs)
        return wrapper

    monkeypatch.setattr(main_module, "init_db", lambda: db_module.init_db(test_db_path))
    monkeypatch.setattr(main_module, "record_detection", wrap_with_db(db_module.record_detection))
    monkeypatch.setattr(main_module, "list_detections", wrap_with_db(db_module.list_detections))
    monkeypatch.setattr(main_module, "count_detections", wrap_with_db(db_module.count_detections))
    monkeypatch.setattr(main_module, "get_detection_by_id", wrap_with_db(db_module.get_detection_by_id))
    monkeypatch.setattr(main_module, "delete_detection", wrap_with_db(db_module.delete_detection))
    monkeypatch.setattr(main_module, "clear_detections", wrap_with_db(db_module.clear_detections))
    monkeypatch.setattr(main_module, "export_detections_csv", wrap_with_db(db_module.export_detections_csv))
    monkeypatch.setattr(main_module, "get_analytics_summary", wrap_with_db(db_module.get_analytics_summary))

    db_module.init_db(test_db_path)
    return test_db_path


@pytest.fixture()
def client(temp_db: Path) -> TestClient:
    with TestClient(app) as c:
        yield c


def test_health_and_model_loaded(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    payload = res.json()
    assert payload["status"] == "ok"
    assert payload["project"] == "EcoVision"
    assert payload["model_ready"] is True
    assert payload["database_ready"] is True

    info_res = client.get("/api/model/info")
    assert info_res.status_code == 200
    info = info_res.json()
    assert info["model"]["num_classes"] == 7
    actual_classes = [info["model"]["class_names"][str(i)] for i in range(7)]
    assert actual_classes == SUPPORTED_CLASSES
    assert info["training"]["available"] is True


def test_segregation_guides_cover_all_seven_classes(client: TestClient) -> None:
    res = client.get("/api/segregation")
    assert res.status_code == 200
    data = res.json()
    assert data["count"] == 7
    returned_classes = [c["model_class"] for c in data["categories"]]
    assert returned_classes == SUPPORTED_CLASSES

    for cls_name in SUPPORTED_CLASSES:
        single = client.get(f"/api/segregation/{cls_name}")
        assert single.status_code == 200
        guide = single.json()
        assert guide["disposal_method"]
        assert guide["recycling_info"]
        assert guide["environmental_benefits"]
        assert "municipal" in guide["municipal_note"].lower()


def test_real_image_detection_and_idempotent_history(client: TestClient) -> None:
    sample_path = DEMO_DIR / "plastic_demo.png"
    assert sample_path.exists()
    image_bytes = sample_path.read_bytes()

    # First detection with request_key
    res1 = client.post(
        "/api/detect/image",
        files={"file": ("plastic_demo.png", image_bytes, "image/png")},
        data={"conf_threshold": "0.45", "save_history": "true", "request_key": "req-001"},
    )
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["total_objects"] >= 1
    assert body1["detections"][0]["category"] == "plastic"
    assert body1["detections"][0]["confidence"] > 50.0
    assert body1["annotated_image"].startswith("data:image/png;base64,")
    assert body1["saved_record"] is not None
    assert len(body1["segregation_recommendations"]) >= 1

    # Duplicate request_key must not create a second SQLite record
    res2 = client.post(
        "/api/detect/image",
        files={"file": ("plastic_demo.png", image_bytes, "image/png")},
        data={"conf_threshold": "0.45", "save_history": "true", "request_key": "req-001"},
    )
    assert res2.status_code == 200
    assert res2.json()["saved_record"]["id"] == body1["saved_record"]["id"]

    hist = client.get("/api/history").json()
    assert hist["count"] == 1


def test_no_detection_at_strict_threshold_and_blank_image(client: TestClient) -> None:
    blank = Image.new("RGB", (320, 240), color=(255, 255, 255))
    buf = io.BytesIO()
    blank.save(buf, format="JPEG")
    blank_bytes = buf.getvalue()

    res = client.post(
        "/api/detect/image",
        files={"file": ("blank.jpg", blank_bytes, "image/jpeg")},
        data={"conf_threshold": "0.85", "save_history": "true"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total_objects"] == 0
    assert body["saved_record"] is None


def test_invalid_upload_validation(client: TestClient) -> None:
    bad_ext = client.post(
        "/api/detect/image",
        files={"file": ("malware.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400

    corrupt_img = client.post(
        "/api/detect/image",
        files={"file": ("broken.png", b"not-a-valid-png-payload", "image/png")},
    )
    assert corrupt_img.status_code == 400


def test_webcam_frame_history_analytics_and_csv_export(client: TestClient) -> None:
    metal_bytes = (DEMO_DIR / "metal_demo.png").read_bytes()
    frame_res = client.post(
        "/api/detect/frame",
        files={"file": ("frame.jpg", metal_bytes, "image/jpeg")},
        data={"conf_threshold": "0.50", "save_history": "true", "request_key": "wb-1"},
    )
    assert frame_res.status_code == 200
    frame_body = frame_res.json()
    assert frame_body["total_objects"] >= 1
    assert frame_body["saved_record"]["source"] == "webcam"

    # Analytics reflects real DB record
    analytics = client.get("/api/analytics").json()
    assert analytics["total_scans"] == 1
    assert analytics["total_objects"] == frame_body["total_objects"]
    assert analytics["avg_confidence"] > 0

    # Filter & CSV export
    hist = client.get("/api/history?source=webcam").json()
    assert hist["count"] == 1
    rec_id = hist["records"][0]["id"]

    detail = client.get(f"/api/history/{rec_id}")
    assert detail.status_code == 200
    assert detail.json()["record"]["id"] == rec_id

    csv_res = client.get("/api/history/export")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "Detection ID" in csv_res.text
    assert hist["records"][0]["detection_uid"] in csv_res.text

    # Delete single & clear
    del_res = client.delete(f"/api/history/{rec_id}")
    assert del_res.status_code == 200
    assert client.get("/api/history").json()["count"] == 0

    clear_res = client.delete("/api/history")
    assert clear_res.status_code == 200


def test_dashboard_demo_and_evaluation_assets(client: TestClient) -> None:
    dash = client.get("/api/dashboard")
    assert dash.status_code == 200
    d = dash.json()
    assert d["supported_categories_count"] == 7
    assert d["total_scans"] == 0

    demo_img = client.get("/api/demo-images/plastic_demo.png")
    assert demo_img.status_code == 200

    eval_img = client.get("/api/evaluation-assets/results.png")
    assert eval_img.status_code == 200

    probe = client.get("/api/webcam/probe")
    assert probe.status_code == 200
    assert "available" in probe.json()

    diag = client.get("/api/diagnostics")
    assert diag.status_code == 200
    diag_body = diag.json()
    assert diag_body["model"]["model_filename"] == "best.pt"
    assert diag_body["model"]["num_classes"] == 7
    assert diag_body["defaults"]["confidence_threshold"] == 0.25
    assert diag_body["defaults"]["iou_threshold"] == 0.70


def test_parity_between_original_yolo_and_web_endpoints(client: TestClient) -> None:
    """Verify /api/detect/image and /api/detect/frame match direct YOLO(best.pt) predictions."""
    import cv2
    from ultralytics import YOLO
    from backend.config import MODEL_PATH

    direct_model = YOLO(str(MODEL_PATH))
    sample_path = DEMO_DIR / "plastic_demo.png"
    image_bytes = sample_path.read_bytes()
    bgr = cv2.imread(str(sample_path))

    direct_res = direct_model(bgr, conf=0.25, iou=0.70, verbose=False)[0]
    direct_preds = sorted(
        (int(b.cls[0].item()), direct_model.names[int(b.cls[0].item())], round(float(b.conf[0].item()) * 100, 2))
        for b in direct_res.boxes
    )

    img_res = client.post(
        "/api/detect/image",
        files={"file": ("plastic_demo.png", image_bytes, "image/png")},
        data={"conf_threshold": "0.25", "iou_threshold": "0.70", "save_history": "false"},
    ).json()
    img_preds = sorted((d["class_id"], d["category"], d["confidence"]) for d in img_res["detections"])

    frame_res = client.post(
        "/api/detect/frame",
        files={"file": ("frame.png", image_bytes, "image/png")},
        data={"conf_threshold": "0.25", "iou_threshold": "0.70", "save_history": "false"},
    ).json()
    frame_preds = sorted((d["class_id"], d["category"], d["confidence"]) for d in frame_res["detections"])

    assert img_preds == direct_preds
    assert frame_preds == direct_preds


def test_security_headers_and_training_provenance(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert "camera=(self)" in res.headers.get("permissions-policy", "")

    info = client.get("/api/model/info").json()
    assert "matches_loaded_checkpoint" in info["training"]
    if not info["training"]["matches_loaded_checkpoint"]:
        assert info["training"]["provenance_note"]


def test_date_validation_and_history_metadata(client: TestClient) -> None:
    assert client.get("/api/history?start_date=2026/01/01").status_code == 400
    assert client.get("/api/history?start_date=2026-02-30").status_code == 400
    assert client.get("/api/history?start_date=2026-12-10&end_date=2026-12-01").status_code == 400
    assert client.get("/api/analytics?start_date=2026-12-10&end_date=2026-12-01").status_code == 400
    assert client.get("/api/history/export?start_date=invalid").status_code == 400

    hist = client.get("/api/history").json()
    assert "total_count" in hist
    assert "truncated" in hist
    assert hist["total_count"] == hist["count"]


def test_upload_hardening_and_missing_resources(client: TestClient) -> None:
    # Disguised BMP renamed to .jpg must be rejected cleanly with 400
    bmp_img = Image.new("RGB", (64, 64), color=(100, 150, 200))
    buf = io.BytesIO()
    bmp_img.save(buf, format="BMP")
    disguised = client.post(
        "/api/detect/image",
        files={"file": ("fake.jpg", buf.getvalue(), "image/jpeg")},
    )
    assert disguised.status_code == 400

    # Empty image upload -> 400
    empty_res = client.post(
        "/api/detect/image",
        files={"file": ("empty.png", b"", "image/png")},
    )
    assert empty_res.status_code == 400

    # Overlong request_key -> 400
    valid_buf = io.BytesIO()
    Image.new("RGB", (64, 64), color=(20, 40, 60)).save(valid_buf, format="PNG")
    long_key_res = client.post(
        "/api/detect/image",
        files={"file": ("ok.png", valid_buf.getvalue(), "image/png")},
        data={"request_key": "x" * 200},
    )
    assert long_key_res.status_code == 400

    # Frame endpoint rejects non-image MIME type
    bad_frame_mime = client.post(
        "/api/detect/frame",
        files={"file": ("frame.jpg", b"not-an-image", "text/plain")},
    )
    assert bad_frame_mime.status_code == 400

    # 404 for unknown resources and dotfiles/traversal
    assert client.get("/api/segregation/unknown-material").status_code == 404
    assert client.get("/api/history/999999").status_code == 404
    assert client.delete("/api/history/999999").status_code == 404
    assert client.get("/api/demo-images/.hidden.png").status_code == 404
    assert client.get("/api/demo-images/nonexistent.png").status_code == 404
    assert client.get("/api/evaluation-assets/nonexistent.png").status_code == 404


def test_webcam_probe_respects_camera_index(client: TestClient) -> None:
    probe = client.get("/api/webcam/probe?camera_index=4")
    assert probe.status_code == 200
    body = probe.json()
    assert body["camera_index"] == 4
    if not body["available"]:
        assert "4" in body["message"]
