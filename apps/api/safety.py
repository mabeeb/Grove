"""Feedback and safety (build queue item 8).

Safety alerts: the app counts "Something hurts" taps for each exercise, without who tapped. Staff get an
alert at 5 people in a week that are also at least 3 times the usual number (owner, 18 Dec 2026). A
person decides whether to pause the exercise; nothing is paused by itself.

Feedback: what people write in Me. An email address shows only when they ticked "You can reply to me".
"""

from contextlib import closing
from datetime import datetime
import hashlib
import hmac
from pathlib import Path
import secrets
import sqlite3
import time
from typing import Any, Dict, List, Optional

from apps.api import accounts, content_store

WEEK = 7 * 86400
ALERT_AT = 5
TIMES_USUAL = 3
AREAS = {"knees": "knee", "lower_back": "lower back", "shoulders": "shoulder", "ankles_feet": "ankle", "wrists": "wrist", "hips": "hip"}
KINDS = ("feedback", "idea", "bug")
TEXT_MAX = 1000
LATE = 14 * 86400  # a phone that was offline may still send taps this old


class SafetyError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


# ------------------------------------------------------------------ "Something hurts"

def report_hurt(
    user_id: str, exercise_id: str, area: str, strong: bool, at: int, key: str,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> bool:
    """Count one tap. The same person, exercise and day count once. Returns whether an alert was opened."""
    content_store.ensure_seeded(db_path)
    now_s = _now(now)
    if area not in AREAS or not now_s - LATE <= at <= now_s + 86400:
        raise SafetyError("invalid_report", "That report can't be counted.")
    at = min(at, now_s)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        if not conn.execute("SELECT 1 FROM content_exercises WHERE id = ?", (exercise_id,)).fetchone():
            raise SafetyError("invalid_report", "That report can't be counted.")
        person_day = hmac.new(key.encode(), f"hurt|{user_id}|{exercise_id}|{at // 86400}".encode(), hashlib.sha256).hexdigest()
        new = conn.execute(
            "INSERT OR IGNORE INTO hurt_reports (id, exercise_id, area, strong, at) VALUES (?, ?, ?, ?, ?)",
            (person_day, exercise_id, area, int(strong), at),
        ).rowcount
        if not new or conn.execute("SELECT 1 FROM safety_alerts WHERE exercise_id = ? AND status IN ('open', 'paused')", (exercise_id,)).fetchone():
            return False
        count, usual = _counts(conn, exercise_id, now_s)
        if count < ALERT_AT or count < TIMES_USUAL * usual:
            return False
        conn.execute("INSERT INTO safety_alerts (id, exercise_id, opened_at) VALUES (?, ?, ?)", (f"alr_{secrets.token_hex(8)}", exercise_id, now_s))
    return True


def _counts(conn: sqlite3.Connection, exercise_id: str, now_s: int) -> tuple[int, float]:
    """Taps in the last 7 days, or since staff last checked this exercise, and the usual number a week
    (the 4 weeks before)."""
    checked = conn.execute("SELECT MAX(handled_at) FROM safety_alerts WHERE exercise_id = ? AND status = 'checked'", (exercise_id,)).fetchone()[0] or 0
    count = conn.execute("SELECT COUNT(*) FROM hurt_reports WHERE exercise_id = ? AND at > ?", (exercise_id, max(now_s - WEEK, checked))).fetchone()[0]
    before = conn.execute("SELECT COUNT(*) FROM hurt_reports WHERE exercise_id = ? AND at > ? AND at <= ?", (exercise_id, now_s - 5 * WEEK, now_s - WEEK)).fetchone()[0]
    return count, before / 4


def alerts(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """Open alerts, and exercises paused by one, most taps first."""
    content_store.ensure_seeded(db_path)
    now_s = _now(now)
    out = []
    with closing(accounts.connect(db_path)) as conn:
        # An exercise that staff published again is no longer paused: its alert is finished.
        with conn:
            conn.execute(
                """UPDATE safety_alerts SET status = 'checked', handled_at = ? WHERE status = 'paused'
                   AND exercise_id IN (SELECT id FROM content_exercises WHERE status = 'published')""",
                (now_s,),
            )
        for row in conn.execute(
            """SELECT a.*, e.name FROM safety_alerts a JOIN content_exercises e ON e.id = a.exercise_id
               WHERE a.status IN ('open', 'paused')"""
        ).fetchall():
            count, usual = _counts(conn, row["exercise_id"], now_s)
            top = conn.execute(
                "SELECT area, COUNT(*) AS n, SUM(strong) AS strong FROM hurt_reports WHERE exercise_id = ? AND at > ? GROUP BY area ORDER BY n DESC, area",
                (row["exercise_id"], row["opened_at"] - WEEK),
            ).fetchall()
            out.append({
                "id": row["id"], "exercise_id": row["exercise_id"], "name": row["name"], "state": row["status"], "opened_at": row["opened_at"],
                "area": AREAS[top[0]["area"]] if top else None, "this_week": count, "usual": round(usual, 1),
                "strong": sum(r["strong"] for r in top),
            })
    return sorted(out, key=lambda a: (a["state"] != "open", -a["this_week"]))


def decide(
    alert_id: str, decision: str, staff: Dict[str, Any], note: str = "", ip: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """pause (out of every session until a reviewer publishes it again) or checked (it's fine)."""
    from apps.api import admin

    if decision not in ("pause", "checked"):
        raise SafetyError("unknown_decision", "Choose pause or mark as checked.")
    content_store.ensure_seeded(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM safety_alerts WHERE id = ? AND status = 'open'", (alert_id,)).fetchone()
        if not row:
            raise SafetyError("not_found", "Someone has already handled that alert.", 404)
        count, usual = _counts(conn, row["exercise_id"], now_s)
    if decision == "pause":
        content_store.safety_pause_exercise(
            exercise_id=row["exercise_id"], reason=f"Safety alert: \"Something hurts\" {count} times in a week (usually {usual:g}).",
            actor=staff, ip=ip, db_path=db_path,
        )
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            "UPDATE safety_alerts SET status = ?, handled_by = ?, handled_at = ?, note = ? WHERE id = ?",
            ("paused" if decision == "pause" else "checked", staff["id"], now_s, note.strip()[:300] or None, alert_id),
        )
    admin.log_audit(
        "safety_alert_paused" if decision == "pause" else "safety_alert_checked", actor_id=staff["id"], actor_email=staff["email"],
        target_type="exercise", target_id=row["exercise_id"], details={"this_week": count, "usual": usual}, ip=ip, db_path=db_path,
    )


# ------------------------------------------------------------------ feedback

def send_feedback(
    user_id: str, kind: str, rating: Optional[int], text: str, reply_ok: bool, app_version: str, platform: str,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    text = text.strip()
    if kind not in KINDS:
        raise SafetyError("invalid_kind", "Choose what kind of message it is.")
    if not text or len(text) > TEXT_MAX:
        raise SafetyError("invalid_text", f"Write a message of up to {TEXT_MAX} characters.")
    if rating is not None and not 1 <= rating <= 5:
        raise SafetyError("invalid_rating", "Choose 1 to 5 stars.")
    accounts.init_db(db_path)
    user = accounts.get_user(user_id, db_path)
    known = bool(user and user["sync_allowed"])  # a teen without a guardian's OK: the words only
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """INSERT INTO feedback (id, user_id, kind, rating, text, reply_ok, app_version, platform, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (f"fb_{secrets.token_hex(8)}", user_id if known else None, kind, rating, text, int(reply_ok and known),
             app_version[:20], platform[:20], _now(now)),
        )


def inbox(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    """What hasn't been dealt with, newest first."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            """SELECT f.*, u.email FROM feedback f LEFT JOIN users u ON u.id = f.user_id
               WHERE f.status = 'open' ORDER BY f.created_at DESC LIMIT 200"""
        ).fetchall()
    return [{
        "id": r["id"], "kind": r["kind"], "rating": r["rating"], "text": r["text"], "app_version": r["app_version"], "platform": r["platform"],
        "at": r["created_at"], "reply_to": r["email"] if r["reply_ok"] else None,
    } for r in rows]


def finish(feedback_id: str, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None) -> None:
    from apps.api import admin

    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        done = conn.execute(
            "UPDATE feedback SET status = 'done', handled_by = ?, handled_at = ? WHERE id = ? AND status = 'open'",
            (staff["id"], int(time.time()), feedback_id),
        ).rowcount
    if not done:
        raise SafetyError("not_found", "Someone has already handled that message.", 404)
    admin.log_audit("feedback_done", actor_id=staff["id"], actor_email=staff["email"], target_type="feedback", target_id=feedback_id, ip=ip, db_path=db_path)
