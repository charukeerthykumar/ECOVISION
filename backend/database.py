"""SQLite persistence layer for EcoVision detection history and analytics."""

from __future__ import annotations

import csv
import io
import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, Generator, List, Optional

from .config import DATABASE_PATH, SUPPORTED_CLASSES


class DatabaseError(Exception):
    """Raised when a database operation fails."""


def _ensure_parent_dir(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)


@contextmanager
def get_connection(db_path: Path = DATABASE_PATH) -> Generator[sqlite3.Connection, None, None]:
    """Provide a SQLite connection with row factory and foreign keys enabled."""
    _ensure_parent_dir(db_path)
    conn = sqlite3.connect(str(db_path), timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        yield conn
        conn.commit()
    except sqlite3.Error as exc:
        conn.rollback()
        raise DatabaseError(f"Database operation failed: {exc}") from exc
    finally:
        conn.close()


def init_db(db_path: Path = DATABASE_PATH) -> None:
    """Create database tables and indexes automatically if they do not exist."""
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS detections (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                detection_uid TEXT UNIQUE NOT NULL,
                request_key TEXT UNIQUE,
                category TEXT NOT NULL,
                categories_summary TEXT NOT NULL,
                confidence REAL NOT NULL,
                detection_date TEXT NOT NULL,
                detection_time TEXT NOT NULL,
                created_at TEXT NOT NULL,
                source TEXT NOT NULL,
                object_count INTEGER NOT NULL,
                image_width INTEGER,
                image_height INTEGER,
                detections_json TEXT NOT NULL
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS detection_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                detection_id INTEGER NOT NULL,
                category TEXT NOT NULL,
                class_id INTEGER NOT NULL,
                confidence REAL NOT NULL,
                bbox_json TEXT NOT NULL,
                FOREIGN KEY (detection_id) REFERENCES detections (id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_detections_date ON detections (detection_date DESC, detection_time DESC);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_detections_category ON detections (category);"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_detection_items_cat ON detection_items (category);"
        )


def _format_detection_row(row: sqlite3.Row) -> Dict[str, Any]:
    """Convert a SQLite row from detections table into a clean JSON-serializable dict."""
    try:
        objects = json.loads(row["detections_json"])
    except (TypeError, json.JSONDecodeError):
        objects = []

    return {
        "id": row["id"],
        "detection_uid": row["detection_uid"],
        "category": row["category"],
        "categories_summary": row["categories_summary"],
        "confidence": round(float(row["confidence"]), 2),
        "detection_date": row["detection_date"],
        "detection_time": row["detection_time"],
        "created_at": row["created_at"],
        "source": row["source"],
        "object_count": int(row["object_count"]),
        "image_width": row["image_width"],
        "image_height": row["image_height"],
        "objects": objects,
    }


def record_detection(
    detected_objects: List[Dict[str, Any]],
    source: str,
    image_width: Optional[int] = None,
    image_height: Optional[int] = None,
    request_key: Optional[str] = None,
    db_path: Path = DATABASE_PATH,
) -> Optional[Dict[str, Any]]:
    """
    Persist a completed detection event when at least 1 object was detected.

    Uses optional request_key for idempotency so repeated UI renders never create duplicates.
    Returns the stored record dict, or None if detected_objects is empty.
    """
    if not detected_objects:
        return None

    init_db(db_path)

    now = datetime.now()
    detection_date = now.strftime("%Y-%m-%d")
    detection_time = now.strftime("%H:%M:%S")
    created_at = now.isoformat(timespec="seconds")

    # Determine primary category (highest confidence object) and summary
    sorted_objs = sorted(detected_objects, key=lambda o: float(o["confidence"]), reverse=True)
    primary_category = str(sorted_objs[0]["category"]).lower()
    avg_confidence = round(
        sum(float(o["confidence"]) for o in detected_objects) / len(detected_objects), 2
    )

    counts: Dict[str, int] = {}
    for obj in detected_objects:
        cat = str(obj["category"]).lower()
        counts[cat] = counts.get(cat, 0) + 1
    categories_summary = ", ".join(f"{cat} ({cnt})" for cat, cnt in counts.items())

    with get_connection(db_path) as conn:
        if request_key:
            existing = conn.execute(
                "SELECT * FROM detections WHERE request_key = ?;",
                (request_key,),
            ).fetchone()
            if existing is not None:
                return _format_detection_row(existing)

        detection_uid = f"EV-{now.strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
        cursor = conn.execute(
            """
            INSERT INTO detections (
                detection_uid, request_key, category, categories_summary,
                confidence, detection_date, detection_time, created_at,
                source, object_count, image_width, image_height, detections_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                detection_uid,
                request_key,
                primary_category,
                categories_summary,
                avg_confidence,
                detection_date,
                detection_time,
                created_at,
                source,
                len(detected_objects),
                image_width,
                image_height,
                json.dumps(detected_objects),
            ),
        )
        detection_id = cursor.lastrowid

        for obj in detected_objects:
            conn.execute(
                """
                INSERT INTO detection_items (
                    detection_id, category, class_id, confidence, bbox_json
                ) VALUES (?, ?, ?, ?, ?);
                """,
                (
                    detection_id,
                    str(obj["category"]).lower(),
                    int(obj.get("class_id", -1)),
                    round(float(obj["confidence"]), 2),
                    json.dumps(obj.get("bbox", [])),
                ),
            )

        stored = conn.execute(
            "SELECT * FROM detections WHERE id = ?;",
            (detection_id,),
        ).fetchone()
        return _format_detection_row(stored)


def _sanitize_csv_cell(value: Any) -> Any:
    """Neutralize leading formula characters to prevent CSV spreadsheet injection."""
    if isinstance(value, str) and value and value[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{value}"
    return value


def _build_history_filters(
    search: Optional[str] = None,
    category: Optional[str] = None,
    source: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> tuple[str, List[Any]]:
    clauses: List[str] = []
    params: List[Any] = []

    if search and search.strip():
        like_term = f"%{search.strip()}%"
        clauses.append(
            "(detection_uid LIKE ? OR category LIKE ? OR categories_summary LIKE ? OR source LIKE ?)"
        )
        params.extend([like_term, like_term, like_term, like_term])

    if category and category.strip().lower() != "all":
        cat_clean = category.strip().lower()
        clauses.append(
            "(LOWER(category) = ? OR EXISTS (SELECT 1 FROM detection_items di WHERE di.detection_id = detections.id AND LOWER(di.category) = ?))"
        )
        params.extend([cat_clean, cat_clean])

    if source and source.strip().lower() != "all":
        clauses.append("LOWER(source) = ?")
        params.append(source.strip().lower())

    if start_date and start_date.strip():
        clauses.append("detection_date >= ?")
        params.append(start_date.strip())

    if end_date and end_date.strip():
        clauses.append("detection_date <= ?")
        params.append(end_date.strip())

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    return where_sql, params


def count_detections(
    search: Optional[str] = None,
    category: Optional[str] = None,
    source: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db_path: Path = DATABASE_PATH,
) -> int:
    """Count total detection records matching the supplied filters."""
    init_db(db_path)
    where_sql, params = _build_history_filters(
        search=search,
        category=category,
        source=source,
        start_date=start_date,
        end_date=end_date,
    )
    with get_connection(db_path) as conn:
        row = conn.execute(f"SELECT COUNT(*) AS cnt FROM detections {where_sql};", params).fetchone()
        return int(row["cnt"]) if row else 0


def list_detections(
    search: Optional[str] = None,
    category: Optional[str] = None,
    source: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    sort_order: str = "desc",
    limit: int = 200,
    db_path: Path = DATABASE_PATH,
) -> List[Dict[str, Any]]:
    """Query detection history with parameterized filters and sorting."""
    init_db(db_path)

    where_sql, params = _build_history_filters(
        search=search,
        category=category,
        source=source,
        start_date=start_date,
        end_date=end_date,
    )
    order_dir = "ASC" if str(sort_order).lower() == "asc" else "DESC"
    safe_limit = max(1, min(int(limit), 1000))

    query = f"""
        SELECT * FROM detections
        {where_sql}
        ORDER BY detection_date {order_dir}, detection_time {order_dir}, id {order_dir}
        LIMIT ?;
    """
    params.append(safe_limit)

    with get_connection(db_path) as conn:
        rows = conn.execute(query, params).fetchall()
        return [_format_detection_row(row) for row in rows]


def get_detection_by_id(
    record_id: int,
    db_path: Path = DATABASE_PATH,
) -> Optional[Dict[str, Any]]:
    """Retrieve a single detection record by numeric ID."""
    init_db(db_path)
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM detections WHERE id = ?;", (record_id,)).fetchone()
        return _format_detection_row(row) if row else None


def delete_detection(record_id: int, db_path: Path = DATABASE_PATH) -> bool:
    """Delete a single detection record by ID. Returns True if deleted."""
    init_db(db_path)
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM detections WHERE id = ?;", (record_id,))
        return cursor.rowcount > 0


def clear_detections(db_path: Path = DATABASE_PATH) -> int:
    """Delete all detection records. Returns number of removed records."""
    init_db(db_path)
    with get_connection(db_path) as conn:
        cursor = conn.execute("DELETE FROM detections;")
        return int(cursor.rowcount)


def export_detections_csv(
    search: Optional[str] = None,
    category: Optional[str] = None,
    source: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    sort_order: str = "desc",
    db_path: Path = DATABASE_PATH,
) -> str:
    """Export filtered detection history records as a CSV string."""
    records = list_detections(
        search=search,
        category=category,
        source=source,
        start_date=start_date,
        end_date=end_date,
        sort_order=sort_order,
        limit=1000,
        db_path=db_path,
    )

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Detection ID",
            "Primary Category",
            "All Detected Categories",
            "Average Confidence (%)",
            "Detection Date",
            "Detection Time",
            "Detection Source",
            "Number of Objects",
        ]
    )
    for rec in records:
        writer.writerow(
            [
                _sanitize_csv_cell(rec["detection_uid"]),
                _sanitize_csv_cell(rec["category"]),
                _sanitize_csv_cell(rec["categories_summary"]),
                f"{rec['confidence']:.2f}",
                _sanitize_csv_cell(rec["detection_date"]),
                _sanitize_csv_cell(rec["detection_time"]),
                _sanitize_csv_cell(rec["source"]),
                rec["object_count"],
            ]
        )
    return buffer.getvalue()


def get_analytics_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    db_path: Path = DATABASE_PATH,
) -> Dict[str, Any]:
    """Compute real-time analytics directly from SQLite detection records."""
    init_db(db_path)

    clauses: List[str] = []
    params: List[Any] = []
    if start_date and start_date.strip():
        clauses.append("d.detection_date >= ?")
        params.append(start_date.strip())
    if end_date and end_date.strip():
        clauses.append("d.detection_date <= ?")
        params.append(end_date.strip())

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    with get_connection(db_path) as conn:
        totals_row = conn.execute(
            f"""
            SELECT
                COUNT(*) AS total_scans,
                COALESCE(SUM(d.object_count), 0) AS total_objects,
                COALESCE(AVG(d.confidence), 0.0) AS avg_confidence
            FROM detections d
            {where_sql};
            """,
            params,
        ).fetchone()

        total_scans = int(totals_row["total_scans"])
        total_objects = int(totals_row["total_objects"])
        avg_confidence = round(float(totals_row["avg_confidence"]), 2) if total_scans > 0 else 0.0

        # Category distribution across all individual detected objects
        cat_rows = conn.execute(
            f"""
            SELECT
                LOWER(di.category) AS category,
                COUNT(*) AS object_count,
                ROUND(AVG(di.confidence), 2) AS avg_confidence
            FROM detection_items di
            INNER JOIN detections d ON d.id = di.detection_id
            {where_sql}
            GROUP BY LOWER(di.category)
            ORDER BY object_count DESC;
            """,
            params,
        ).fetchall()

        cat_map: Dict[str, Dict[str, Any]] = {
            row["category"]: {
                "category": row["category"],
                "count": int(row["object_count"]),
                "avg_confidence": float(row["avg_confidence"]),
            }
            for row in cat_rows
        }

        category_distribution: List[Dict[str, Any]] = []
        for cls_name in SUPPORTED_CLASSES:
            entry = cat_map.get(
                cls_name,
                {"category": cls_name, "count": 0, "avg_confidence": 0.0},
            )
            pct = round((entry["count"] / total_objects) * 100, 1) if total_objects > 0 else 0.0
            entry["percentage"] = pct
            category_distribution.append(entry)

        # Sort descending for chart readability while keeping all 7 categories represented
        category_distribution_sorted = sorted(
            category_distribution, key=lambda x: (-x["count"], x["category"])
        )

        most_detected_category = None
        if cat_rows:
            most_detected_category = {
                "category": cat_rows[0]["category"],
                "count": int(cat_rows[0]["object_count"]),
                "percentage": round((int(cat_rows[0]["object_count"]) / total_objects) * 100, 1)
                if total_objects > 0
                else 0.0,
            }

        # Daily trends
        daily_rows = conn.execute(
            f"""
            SELECT
                d.detection_date AS date,
                COUNT(*) AS scans,
                COALESCE(SUM(d.object_count), 0) AS objects,
                ROUND(AVG(d.confidence), 2) AS avg_confidence
            FROM detections d
            {where_sql}
            GROUP BY d.detection_date
            ORDER BY d.detection_date ASC;
            """,
            params,
        ).fetchall()
        daily_trends = [
            {
                "date": r["date"],
                "scans": int(r["scans"]),
                "objects": int(r["objects"]),
                "avg_confidence": float(r["avg_confidence"] or 0.0),
            }
            for r in daily_rows
        ]

        # Weekly stats (last 7 days vs previous, or grouped by ISO week)
        week_cutoff = (datetime.now() - timedelta(days=6)).strftime("%Y-%m-%d")
        weekly_rows = conn.execute(
            f"""
            SELECT
                strftime('%Y-W%W', d.detection_date) AS week,
                COUNT(*) AS scans,
                COALESCE(SUM(d.object_count), 0) AS objects,
                ROUND(AVG(d.confidence), 2) AS avg_confidence
            FROM detections d
            {where_sql}
            GROUP BY strftime('%Y-W%W', d.detection_date)
            ORDER BY week ASC;
            """,
            params,
        ).fetchall()
        weekly_stats = [
            {
                "week": r["week"],
                "scans": int(r["scans"]),
                "objects": int(r["objects"]),
                "avg_confidence": float(r["avg_confidence"] or 0.0),
            }
            for r in weekly_rows
        ]

        last_7_days_row = conn.execute(
            """
            SELECT
                COUNT(*) AS scans,
                COALESCE(SUM(object_count), 0) AS objects
            FROM detections
            WHERE detection_date >= ?;
            """,
            (week_cutoff,),
        ).fetchone()

        # Source comparison
        source_rows = conn.execute(
            f"""
            SELECT
                d.source AS source,
                COUNT(*) AS scans,
                COALESCE(SUM(d.object_count), 0) AS objects,
                ROUND(AVG(d.confidence), 2) AS avg_confidence
            FROM detections d
            {where_sql}
            GROUP BY d.source
            ORDER BY scans DESC;
            """,
            params,
        ).fetchall()
        source_comparison = [
            {
                "source": r["source"],
                "scans": int(r["scans"]),
                "objects": int(r["objects"]),
                "avg_confidence": float(r["avg_confidence"] or 0.0),
            }
            for r in source_rows
        ]

        recent_detections = list_detections(
            start_date=start_date,
            end_date=end_date,
            sort_order="desc",
            limit=8,
            db_path=db_path,
        )

    return {
        "total_scans": total_scans,
        "total_objects": total_objects,
        "supported_categories_count": len(SUPPORTED_CLASSES),
        "avg_confidence": avg_confidence,
        "most_detected_category": most_detected_category,
        "last_7_days": {
            "scans": int(last_7_days_row["scans"]),
            "objects": int(last_7_days_row["objects"]),
        },
        "category_distribution": category_distribution_sorted,
        "daily_trends": daily_trends,
        "weekly_stats": weekly_stats,
        "source_comparison": source_comparison,
        "recent_detections": recent_detections,
    }
