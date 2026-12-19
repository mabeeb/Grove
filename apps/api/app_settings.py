"""Admin > Settings (build queue item 8): points values, feature switches, the minimum app version and
the maintenance message. Phones read them from GET /v1/app/config, which needs no sign-in, so nothing
private may ever go in it.

Only switches that really do something are here. The Google switch is added with the
feature it turns off (project rule: no switch that does nothing).
"""

from contextlib import closing
from datetime import datetime, timedelta
import json
from pathlib import Path
import re
import sqlite3
import time
from typing import Any, Dict, List, Optional

from apps.api import accounts, content_store, leaderboard

points = leaderboard.points

DEFAULTS: Dict[str, Any] = {"signups": True, "rankings": True, "alerts": True, "community": True, "min_version": "", "message": "", "blocked_words": "", "staff_reminder_minutes": 60}
PRIVATE = ("blocked_words", "staff_reminder_minutes")  # for staff only: never sent to phones
MESSAGE_MAX, WORDS_MAX = 200, 3000
REMINDER_MINUTES = (15, 30, 60, 180, 360, 720)
# The lowest and highest value each one can have.
LIMITS = {
    "session_week": (10, 300), "checkin": (1, 50), "checkin_limit": (1, 7), "review": (1, 50),
    "lesson": (1, 50), "lesson_limit": (1, 25), "quiz": (1, 50), "quiz_limit": (1, 25),
}
APP_JSON = Path(__file__).resolve().parents[1] / "web" / "app.json"


class SettingsError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code, self.message = code, message


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


def app_version() -> str:
    try:
        return str(json.loads(APP_JSON.read_text(encoding="utf-8"))["expo"]["version"])
    except (OSError, ValueError, KeyError):
        return ""


def _read(conn: sqlite3.Connection) -> Dict[str, Any]:
    saved = {r["key"]: json.loads(r["value"]) for r in conn.execute("SELECT key, value FROM app_settings")}
    return {key: saved.get(key, default) for key, default in DEFAULTS.items()}


def read(db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        return _read(conn)


def _weeks(now_s: int) -> tuple[str, str]:
    monday = points.week_start(now_s * 1000).date()
    return monday.isoformat(), (monday + timedelta(days=7)).isoformat()


def points_now_and_next(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    this_week, next_week = _weeks(_now(now))
    with closing(accounts.connect(db_path)) as conn:
        versions = leaderboard.points_versions(conn)
    return {
        "current": points.rules_for(this_week, versions),
        "next": next((v["rules"] for v in versions if v["from"] == next_week), None),
        "next_from": next_week,
    }


def config(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """What every phone may know."""
    settings = {k: v for k, v in read(db_path).items() if k not in PRIVATE}
    rules = points_now_and_next(db_path, now)
    this_week, next_week = _weeks(_now(now))
    versions: List[Dict[str, Any]] = [{"from": this_week, "rules": rules["current"]}]
    if rules["next"]:
        versions.append({"from": next_week, "rules": rules["next"]})
    return {**settings, "points": versions, "paused_exercises": content_store.paused_exercise_ids(db_path)}


def _parts(version: str) -> tuple[int, ...]:
    return tuple(int(p) for p in version.split("."))


def save(changes: Dict[str, Any], staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Switches, minimum version and message. Only what's sent changes."""
    from apps.api import admin

    clean: Dict[str, Any] = {}
    for key, value in changes.items():
        if key not in DEFAULTS:
            raise SettingsError("unknown_setting", "That setting doesn't exist.")
        if isinstance(DEFAULTS[key], bool):
            if not isinstance(value, bool):
                raise SettingsError("invalid_value", "A switch is either on or off.")
            clean[key] = value
            continue
        if key == "staff_reminder_minutes":
            if isinstance(value, bool) or value not in REMINDER_MINUTES:
                raise SettingsError("invalid_value", "Choose one of the times in the list.")
            clean[key] = value
            continue
        text = " ".join(str(value).split())
        if key == "message" and len(text) > MESSAGE_MAX:
            raise SettingsError("too_long", f"Keep the message to {MESSAGE_MAX} characters.")
        if key == "blocked_words" and len(text) > WORDS_MAX:
            raise SettingsError("too_long", f"Keep the list to {WORDS_MAX} characters.")
        if key == "min_version" and text:
            if not re.fullmatch(r"\d{1,3}\.\d{1,3}\.\d{1,3}", text):
                raise SettingsError("invalid_version", "Write the version like 1.0.0.")
            newest = app_version()
            if newest and _parts(text) > _parts(newest):
                # Otherwise one wrong number would lock everybody out of the app.
                raise SettingsError("version_too_new", f"The newest version is {newest}. A higher number would lock everyone out.")
        clean[key] = text
    accounts.init_db(db_path)
    now_s = int(time.time())
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        before = _read(conn)
        changed = {k: v for k, v in clean.items() if before[k] != v}
        for key, value in changed.items():
            conn.execute(
                """INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?)
                   ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at""",
                (key, json.dumps(value), staff["id"], now_s),
            )
    for key, value in changed.items():
        admin.log_audit(
            "setting_changed", actor_id=staff["id"], actor_email=staff["email"], target_type="setting", target_id=key,
            details={"from": before[key], "to": value}, ip=ip, db_path=db_path,
        )
    return {**before, **changed}


def save_points(
    rules: Optional[Dict[str, Any]], staff: Dict[str, Any], ip: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """New values from next Monday (Nigeria time), or None to cancel the change that's waiting."""
    from apps.api import admin

    clean = None
    if rules is not None:
        if set(rules) != set(LIMITS):
            raise SettingsError("invalid_value", "Every points value is needed.")
        clean = {}
        for key, (low, high) in LIMITS.items():
            value = rules[key]
            if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
                raise SettingsError("invalid_value", f"Use a whole number from {low} to {high}.")
            clean[key] = value
    accounts.init_db(db_path)
    now_s = _now(now)
    this_week, next_week = _weeks(now_s)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        conn.execute("DELETE FROM points_versions WHERE week_start = ?", (next_week,))
        current = points.rules_for(this_week, leaderboard.points_versions(conn))
        if clean and clean != current:
            conn.execute(
                "INSERT INTO points_versions (week_start, rules, created_by, created_at) VALUES (?, ?, ?, ?)",
                (next_week, json.dumps(clean, sort_keys=True), staff["id"], now_s),
            )
    changes = {k: [current[k], v] for k, v in (clean or {}).items() if current[k] != v}
    admin.log_audit(
        "points_changed" if changes else "points_change_cancelled", actor_id=staff["id"], actor_email=staff["email"],
        target_type="setting", target_id="points", details={"from_week": next_week, "changes": changes}, ip=ip, db_path=db_path,
    )
    return points_now_and_next(db_path, now)
