"""Fast unit tests for SQLite persistence; these do not require the YOLO runtime."""
from pathlib import Path
import sys

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend import database


def _object(category='plastic', confidence=92.5):
    return {
        'class_id': 5,
        'category': category,
        'confidence': confidence,
        'bbox': [10.0, 20.0, 100.0, 120.0],
    }


def test_database_initializes_and_returns_empty_analytics(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    database.init_db(db)
    summary = database.get_analytics_summary(db_path=db)
    assert summary['total_scans'] == 0
    assert summary['total_objects'] == 0
    assert summary['supported_categories_count'] == 7


def test_record_detection_and_request_key_idempotency(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    first = database.record_detection([_object()], 'image', 640, 480, 'same-request', db)
    second = database.record_detection([_object(confidence=80)], 'image', 640, 480, 'same-request', db)
    assert first is not None
    assert second is not None
    assert first['id'] == second['id']
    assert len(database.list_detections(db_path=db)) == 1


def test_empty_detection_is_not_persisted(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    assert database.record_detection([], 'image', db_path=db) is None
    assert database.list_detections(db_path=db) == []


def test_delete_detection_removes_history(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    record = database.record_detection([_object()], 'webcam', db_path=db)
    assert record is not None
    assert database.delete_detection(record['id'], db_path=db) is True
    assert database.list_detections(db_path=db) == []


def test_history_filters_and_csv_export(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    database.record_detection([_object('plastic', 92.5)], 'image_upload', db_path=db)
    database.record_detection([_object('metal', 81.0)], 'webcam', db_path=db)

    plastic = database.list_detections(category='plastic', db_path=db)
    webcam = database.list_detections(source='webcam', db_path=db)
    assert len(plastic) == 1
    assert plastic[0]['category'] == 'plastic'
    assert len(webcam) == 1
    assert webcam[0]['source'] == 'webcam'

    csv_text = database.export_detections_csv(category='plastic', db_path=db)
    assert 'Detection ID' in csv_text
    assert 'plastic' in csv_text
    assert 'metal' not in csv_text


def test_analytics_counts_individual_objects(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    objects = [_object('plastic', 90.0), _object('metal', 80.0)]
    database.record_detection(objects, 'image_upload', db_path=db)

    summary = database.get_analytics_summary(db_path=db)
    assert summary['total_scans'] == 1
    assert summary['total_objects'] == 2
    counts = {row['category']: row['count'] for row in summary['category_distribution']}
    assert counts['plastic'] == 1
    assert counts['metal'] == 1


def test_csv_export_neutralizes_formula_injection(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    database.record_detection([_object('=HYPERLINK("http://evil")', 95.0)], '+cmd', db_path=db)
    csv_text = database.export_detections_csv(db_path=db)
    assert "'=hyperlink" in csv_text
    assert "'+cmd" in csv_text


def test_count_detections_and_clear(tmp_path: Path):
    db = tmp_path / 'ecovision-test.db'
    database.record_detection([_object('plastic', 90.0)], 'image_upload', db_path=db)
    database.record_detection([_object('glass', 85.0)], 'webcam', db_path=db)
    database.record_detection([_object('plastic', 88.0)], 'webcam', db_path=db)

    assert database.count_detections(db_path=db) == 3
    assert database.count_detections(category='plastic', db_path=db) == 2
    assert database.count_detections(source='webcam', db_path=db) == 2
    assert database.get_detection_by_id(999999, db_path=db) is None

    removed = database.clear_detections(db_path=db)
    assert removed == 3
    assert database.count_detections(db_path=db) == 0
