from contextlib import closing
import importlib.util
from io import BytesIO
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


from PIL import Image, ImageOps

from apps.api import accounts, admin

ROOT_DIR = Path(__file__).resolve().parents[2]
LIB_DIR = ROOT_DIR / "Exercise library"
WRITTEN_DIR = ROOT_DIR / "Written content"
DEFAULT_MEDIA_DIR = Path(__file__).resolve().parent / "media_uploads"

VALID_STATUSES = ("draft", "in_review", "published", "paused", "retired")
ALLOWED_MEDIA_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
}
MAX_MEDIA_BYTES = 25 * 1024 * 1024  # 25 MB


def _load_lt():
    spec = importlib.util.spec_from_file_location("library_tools_admin", LIB_DIR / "library_tools.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


lt = _load_lt()


class ContentError(Exception):
    def __init__(self, code: str, message: str, status: int = 400, problems: Optional[List[str]] = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.problems = problems or []


def media_dir() -> Path:
    env_dir = os.environ.get("WORKOUT_APP_MEDIA_DIR")
    d = Path(env_dir) if env_dir else DEFAULT_MEDIA_DIR
    d.mkdir(parents=True, exist_ok=True)
    return d


def _slugify(raw: str, prefix: str = "item") -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", (raw or "").strip().lower()).strip("-")
    return cleaned[:64] if cleaned else f"{prefix}-{secrets.token_hex(4)}"


def _map_seed_review(raw_review: Optional[str]) -> str:
    val = (raw_review or "").strip().lower()
    if val in ("approved", "published"):
        return "published"
    if val in ("paused", "retired", "in_review"):
        return val
    return "draft"


def _review_for_engine(status: str) -> str:
    return "approved" if status == "published" else "draft"


def ensure_seeded(db_path: Optional[Path] = None) -> None:
    """Seed exercises, lessons, and daily tips from initial JSON files once if tables are empty.
    After seeding, the SQLite database is the sole source of truth."""
    accounts.init_db(db_path)
    now = int(time.time())
    with closing(accounts.connect(db_path)) as conn, conn:
        ex_count = conn.execute("SELECT COUNT(*) FROM content_exercises").fetchone()[0]
        if ex_count == 0 and (LIB_DIR / "exercises.json").exists():
            raw_lib = json.loads((LIB_DIR / "exercises.json").read_text(encoding="utf-8"))
            meta = {
                "version": raw_lib.get("version", "1.0-db"),
                "updated": raw_lib.get("updated", time.strftime("%Y-%m-%d")),
                "review_record": raw_lib.get("review_record"),
            }
            conn.execute(
                "INSERT OR REPLACE INTO content_meta (key, value_json) VALUES ('library_meta', ?)",
                (json.dumps(meta),),
            )
            for ex in raw_lib.get("exercises", []):
                st = _map_seed_review(ex.get("review"))
                ex_copy = dict(ex)
                ex_copy["review"] = _review_for_engine(st)
                conn.execute(
                    """
                    INSERT OR IGNORE INTO content_exercises
                    (id, name, category, group_name, difficulty, status, data_json, created_by, updated_by, reviewed_by, updated_at, published_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 'seed', 'seed', ?, ?, ?)
                    """,
                    (
                        ex_copy["id"],
                        ex_copy.get("name", ex_copy["id"]),
                        ex_copy.get("category", "strength"),
                        ex_copy.get("group", "push"),
                        ex_copy.get("difficulty", "beginner"),
                        st,
                        json.dumps(ex_copy),
                        "seed" if st == "published" else None,
                        now,
                        now if st == "published" else None,
                    ),
                )

        les_count = conn.execute("SELECT COUNT(*) FROM content_lessons").fetchone()[0]
        if les_count == 0 and (WRITTEN_DIR / "lessons.json").exists():
            raw_les = json.loads((WRITTEN_DIR / "lessons.json").read_text(encoding="utf-8"))
            les_meta = {
                "schema_version": raw_les.get("schema_version", "1.0"),
                "title": raw_les.get("title", "Grove Lessons"),
                "updated": raw_les.get("updated", time.strftime("%Y-%m-%d")),
                "quiz_format": raw_les.get("quiz_format", {}),
            }
            conn.execute(
                "INSERT OR REPLACE INTO content_meta (key, value_json) VALUES ('lessons_meta', ?)",
                (json.dumps(les_meta),),
            )
            for les in raw_les.get("lessons", []):
                st = _map_seed_review(les.get("review_status") or raw_les.get("status"))
                les_copy = dict(les)
                les_copy["review_status"] = "approved" if st == "published" else st
                conn.execute(
                    """
                    INSERT OR IGNORE INTO content_lessons
                    (id, title, module, status, data_json, created_by, updated_by, reviewed_by, updated_at, published_at)
                    VALUES (?, ?, ?, ?, ?, 'seed', 'seed', ?, ?, ?)
                    """,
                    (
                        les_copy["id"],
                        les_copy.get("title", les_copy["id"]),
                        les_copy.get("module", "General"),
                        st,
                        json.dumps(les_copy),
                        "seed" if st == "published" else None,
                        now,
                        now if st == "published" else None,
                    ),
                )

        tip_count = conn.execute("SELECT COUNT(*) FROM content_tips").fetchone()[0]
        if tip_count == 0 and (WRITTEN_DIR / "tips.json").exists():
            raw_tips = json.loads((WRITTEN_DIR / "tips.json").read_text(encoding="utf-8"))
            for tip in raw_tips.get("tips", []):
                st = _map_seed_review(tip.get("status"))
                tip_copy = dict(tip)
                tip_copy["status"] = "approved" if st == "published" else st
                conn.execute(
                    """
                    INSERT OR IGNORE INTO content_tips
                    (id, title, topic, status, data_json, created_by, updated_by, reviewed_by, updated_at, published_at)
                    VALUES (?, ?, ?, ?, ?, 'seed', 'seed', ?, ?, ?)
                    """,
                    (
                        tip_copy["id"],
                        tip_copy.get("title", tip_copy["id"]),
                        tip_copy.get("topic", "general"),
                        st,
                        json.dumps(tip_copy),
                        "seed" if st == "published" else None,
                        now,
                        now if st == "published" else None,
                    ),
                )


def refresh_seeds(db_path: Optional[Path] = None) -> int:
    """Lessons and tips corrected in `Written content` reach a database that was filled earlier, unless
    staff have changed that lesson or tip. Review status never changes here."""
    changed = 0
    with closing(accounts.connect(db_path)) as conn, conn:
        for table, name, key in (("content_lessons", "lessons.json", "lessons"), ("content_tips", "tips.json", "tips")):
            if not (WRITTEN_DIR / name).exists():
                continue
            for item in json.loads((WRITTEN_DIR / name).read_text(encoding="utf-8")).get(key, []):
                row = conn.execute(f"SELECT data_json FROM {table} WHERE id = ? AND updated_by = 'seed' AND created_by = 'seed'", (item["id"],)).fetchone()
                if not row:
                    continue
                saved = json.loads(row["data_json"])
                fresh = {**item, **{k: saved[k] for k in ("review_status", "status") if k in saved}}
                if fresh != saved:
                    conn.execute(f"UPDATE {table} SET title = ?, data_json = ? WHERE id = ?", (item.get("title", item["id"]), json.dumps(fresh), item["id"]))
                    changed += 1
        if changed:
            _touch_meta_updated(conn)  # phones fetch the new words
    return changed


def _touch_meta_updated(conn: sqlite3.Connection) -> None:
    today_str = time.strftime("%Y-%m-%d")
    for key in ("library_meta", "lessons_meta"):
        row = conn.execute("SELECT value_json FROM content_meta WHERE key = ?", (key,)).fetchone()
        if row:
            meta = json.loads(row["value_json"])
            meta["updated"] = today_str
            conn.execute("UPDATE content_meta SET value_json = ? WHERE key = ?", (json.dumps(meta), key))


# ============================================================
# Live App Bundle & Engine Readers (Full DB Takeover)
# ============================================================

def get_all_exercises_for_engine(include_drafts: bool = False, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT status, data_json FROM content_exercises ORDER BY rowid ASC").fetchall()
    out: List[Dict[str, Any]] = []
    for r in rows:
        st = r["status"]
        if st == "paused" or st == "retired":
            continue
        if st != "published" and not include_drafts:
            continue
        ex = json.loads(r["data_json"])
        ex["review"] = "approved" if st == "published" else "draft"
        out.append(ex)
    return out


def get_live_exercises_by_id(include_drafts: bool = True, db_path: Optional[Path] = None) -> Dict[str, Dict[str, Any]]:
    """The library for the plan engine. Exercises that aren't published (paused, retired, or being edited
    or reviewed) stay in it, marked `paused`: the ready-made plans still name them, and the mark makes the
    engine swap them for a similar move (library_tools.mode_for). Without them, anyone whose plan names
    one couldn't get a plan at all. `include_drafts`: a test server that shows drafts."""
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT status, data_json FROM content_exercises ORDER BY rowid ASC").fetchall()
    out: Dict[str, Dict[str, Any]] = {}
    for r in rows:
        st = r["status"]
        ex = json.loads(r["data_json"])
        if st == "published":
            ex["review"] = "approved"
        elif include_drafts and st in ("draft", "in_review"):
            ex["review"] = "draft"
        else:
            ex.update(paused=True, review="approved")
        out[ex["id"]] = ex
    return out


def paused_exercise_ids(db_path: Optional[Path] = None) -> List[str]:
    """For phones: these must not be in a session, even in a plan that was saved earlier. Paused, retired,
    and any that were published before and are being edited now: the app's library has none of them."""
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        return [r["id"] for r in conn.execute("SELECT id FROM content_exercises WHERE status IN ('paused', 'retired') OR (status != 'published' AND published_at IS NOT NULL) ORDER BY id")]


def get_content_bundle(include_drafts: bool = False, db_path: Optional[Path] = None) -> Dict[str, Any]:
    ensure_seeded(db_path)
    exercises = get_all_exercises_for_engine(include_drafts=include_drafts, db_path=db_path)
    with closing(accounts.connect(db_path)) as conn:
        lib_row = conn.execute("SELECT value_json FROM content_meta WHERE key = 'library_meta'").fetchone()
        les_meta_row = conn.execute("SELECT value_json FROM content_meta WHERE key = 'lessons_meta'").fetchone()
        les_rows = conn.execute("SELECT status, data_json FROM content_lessons ORDER BY rowid ASC").fetchall()
        tip_rows = conn.execute("SELECT status, data_json FROM content_tips ORDER BY rowid ASC").fetchall()

    lib_meta = json.loads(lib_row["value_json"]) if lib_row else {"version": "1.0-db", "updated": time.strftime("%Y-%m-%d")}
    les_meta = json.loads(les_meta_row["value_json"]) if les_meta_row else {"schema_version": "1.0", "title": "Grove Lessons"}

    lessons: List[Dict[str, Any]] = []
    quiz_count = 0
    for r in les_rows:
        st = r["status"]
        if st in ("paused", "retired"):
            continue
        if st != "published" and not include_drafts:
            continue
        les = json.loads(r["data_json"])
        les["review_status"] = "approved" if st == "published" else st
        quiz_count += len(les.get("quiz") or [])
        lessons.append(les)

    tips: List[Dict[str, Any]] = []
    for r in tip_rows:
        st = r["status"]
        if st in ("paused", "retired"):
            continue
        if st != "published" and not include_drafts:
            continue
        tip = json.loads(r["data_json"])
        tip["status"] = "approved" if st == "published" else st
        tips.append(tip)

    return {
        "version": lib_meta.get("version", "1.0-db"),
        "updated": lib_meta.get("updated", time.strftime("%Y-%m-%d")),
        "review_record": lib_meta.get("review_record"),
        "exercises_count": len(exercises),
        "exercises": exercises,
        "lessons": {
            "schema_version": les_meta.get("schema_version", "1.0"),
            "title": les_meta.get("title", "Grove Lessons"),
            "updated": les_meta.get("updated", time.strftime("%Y-%m-%d")),
            "lesson_count": len(lessons),
            "quiz_question_count": quiz_count,
            "status": "approved" if lessons else "empty",
            "quiz_format": les_meta.get("quiz_format", {}),
            "lessons": lessons,
        },
        "tips": tips,
    }


# ============================================================
# Admin Exercises CRUD + Validation + Super Admin Approval + Safety Pause
# ============================================================

def _serialize_exercise_row(r: Any) -> Dict[str, Any]:
    data = json.loads(r["data_json"])
    return {
        "id": r["id"],
        "name": r["name"],
        "category": r["category"],
        "group_name": r["group_name"],
        "difficulty": r["difficulty"],
        "status": r["status"],
        "data": data,
        "created_by": r["created_by"],
        "updated_by": r["updated_by"],
        "reviewed_by": r["reviewed_by"],
        "review_note": r["review_note"],
        "safety_pause_reason": r["safety_pause_reason"],
        "updated_at": r["updated_at"],
        "published_at": r["published_at"],
    }


def list_admin_exercises(status_filter: Optional[str] = None, q: Optional[str] = None, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT * FROM content_exercises ORDER BY name ASC").fetchall()
    items = [_serialize_exercise_row(r) for r in rows]
    if status_filter and status_filter != "all":
        items = [x for x in items if x["status"] == status_filter]
    if q and q.strip():
        needle = q.strip().lower()
        items = [
            x for x in items
            if needle in x["id"].lower() or needle in x["name"].lower() or needle in x["group_name"].lower()
        ]
    return items


def get_admin_exercise(exercise_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM content_exercises WHERE id = ?", (exercise_id,)).fetchone()
    if not row:
        raise ContentError("not_found", f"Exercise '{exercise_id}' not found.", 404)
    return _serialize_exercise_row(row)


def _normalize_exercise_payload(raw: Dict[str, Any], forced_id: Optional[str] = None) -> Dict[str, Any]:
    eid = forced_id or _slugify(raw.get("id") or raw.get("name") or "", prefix="ex")
    name = (raw.get("name") or "").strip()
    if len(name) < 2:
        raise ContentError("invalid_name", "Exercise name must be at least 2 characters.")
    position = raw.get("position", "standing")
    floor_work = bool(position in lt.FLOOR_POSITIONS)
    cautions = [str(c).strip() for c in (raw.get("cautions") or []) if str(c).strip()]
    primary = [str(a).strip() for a in (raw.get("primary") or []) if str(a).strip()]
    secondary_raw = raw.get("secondary") or {}
    secondary = {str(k).strip(): str(v).strip() for k, v in secondary_raw.items() if str(k).strip()}
    roles = [str(r).strip() for r in (raw.get("roles") or ["main"]) if str(r).strip()]
    equipment = [str(eq).strip() for eq in (raw.get("equipment") or []) if str(eq).strip()]
    family = (raw.get("family") or "").strip() or None
    rank = raw.get("rank")
    if family is None:
        rank = None
    elif rank is not None:
        rank = int(rank)

    balance = raw.get("balance", "low")
    balance_supported = raw.get("balance_supported") or None
    if balance == "low":
        balance_supported = None

    seated_version = (raw.get("seated_version") or "").strip() or None

    return {
        "id": eid,
        "name": name,
        "category": raw.get("category", "strength"),
        "roles": roles,
        "group": raw.get("group", "push"),
        "family": family,
        "rank": rank,
        "difficulty": raw.get("difficulty", "beginner"),
        "primary": primary,
        "secondary": secondary,
        "position": position,
        "floor_work": floor_work,
        "balance": balance,
        "balance_supported": balance_supported,
        "impact": raw.get("impact", "low"),
        "noise": raw.get("noise", "quiet"),
        "space": raw.get("space", "small"),
        "equipment": equipment,
        "format": raw.get("format", "reps"),
        "seated_ok": bool(raw.get("seated_ok", position == "seated")),
        "seated_version": seated_version,
        "cautions": cautions,
        "free_exercise_db": raw.get("free_exercise_db"),
        "media_ids": list(raw.get("media_ids") or []),
        "review": "draft",
    }


def validate_exercise_against_library(candidate: Dict[str, Any], db_path: Optional[Path] = None) -> List[str]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT id, status, data_json FROM content_exercises").fetchall()
    library_list: List[Dict[str, Any]] = []
    replaced = False
    for r in rows:
        if r["id"] == candidate["id"]:
            library_list.append(candidate)
            replaced = True
        elif r["status"] not in ("retired",):
            library_list.append(json.loads(r["data_json"]))
    if not replaced:
        library_list.append(candidate)
    return lt.validate(library_list)


def save_admin_exercise(
    *,
    exercise_id: Optional[str],
    payload: Dict[str, Any],
    submit_for_review: bool,
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_seeded(db_path)
    normalized = _normalize_exercise_payload(payload, forced_id=exercise_id)
    problems = validate_exercise_against_library(normalized, db_path)
    if problems:
        raise ContentError("validation_failed", "Exercise failed library checks.", 400, problems=problems)

    now = int(time.time())
    next_status = "in_review" if submit_for_review else "draft"

    with closing(accounts.connect(db_path)) as conn, conn:
        existing = conn.execute("SELECT * FROM content_exercises WHERE id = ?", (normalized["id"],)).fetchone()
        if existing and exercise_id is None:
            raise ContentError("duplicate_id", f"Exercise ID '{normalized['id']}' already exists.", 409)
        if not existing and exercise_id is not None:
            raise ContentError("not_found", f"Exercise '{exercise_id}' not found.", 404)

        if existing:
            conn.execute(
                """
                UPDATE content_exercises
                SET name = ?, category = ?, group_name = ?, difficulty = ?, status = ?,
                    data_json = ?, updated_by = ?, review_note = NULL, updated_at = ?
                WHERE id = ?
                """,
                (
                    normalized["name"],
                    normalized["category"],
                    normalized["group"],
                    normalized["difficulty"],
                    next_status,
                    json.dumps(normalized),
                    actor["email"],
                    now,
                    normalized["id"],
                ),
            )
            action = "exercise_submitted_for_review" if submit_for_review else "exercise_updated"
        else:
            conn.execute(
                """
                INSERT INTO content_exercises
                (id, name, category, group_name, difficulty, status, data_json, created_by, updated_by, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    normalized["id"],
                    normalized["name"],
                    normalized["category"],
                    normalized["group"],
                    normalized["difficulty"],
                    next_status,
                    json.dumps(normalized),
                    actor["email"],
                    actor["email"],
                    now,
                ),
            )
            action = "exercise_created"

    admin.log_audit(
        action,
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="exercise",
        target_id=normalized["id"],
        details={"status": next_status, "name": normalized["name"]},
        ip=ip,
        db_path=db_path,
    )
    return get_admin_exercise(normalized["id"], db_path)


def review_admin_exercise(
    *,
    exercise_id: str,
    decision: str,
    note: str = "",
    reviewer_type: str = "super_admin",
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Super admin (and future automated AI reviewer) approves/publishes or requests changes."""
    ensure_seeded(db_path)
    if decision not in ("approve", "reject", "retire"):
        raise ContentError("invalid_decision", "Decision must be approve, reject, or retire.")

    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute("SELECT * FROM content_exercises WHERE id = ?", (exercise_id,)).fetchone()
        if not row:
            raise ContentError("not_found", f"Exercise '{exercise_id}' not found.", 404)
        data = json.loads(row["data_json"])
        now = int(time.time())

        if decision == "approve":
            problems = validate_exercise_against_library(data, db_path)
            if problems:
                raise ContentError("validation_failed", "Cannot publish: exercise failed library checks.", 400, problems=problems)
            data["review"] = "approved"
            conn.execute(
                """
                UPDATE content_exercises
                SET status = 'published', data_json = ?, reviewed_by = ?, review_note = ?,
                    safety_pause_reason = NULL, updated_at = ?, published_at = ?
                WHERE id = ?
                """,
                (json.dumps(data), actor["email"], note.strip() or None, now, now, exercise_id),
            )
            _touch_meta_updated(conn)
            audit_action = "exercise_published"
        elif decision == "reject":
            data["review"] = "draft"
            conn.execute(
                """
                UPDATE content_exercises
                SET status = 'draft', data_json = ?, reviewed_by = ?, review_note = ?, updated_at = ?
                WHERE id = ?
                """,
                (json.dumps(data), actor["email"], note.strip() or "Changes requested", now, exercise_id),
            )
            audit_action = "exercise_changes_requested"
        else:
            data["review"] = "draft"
            conn.execute(
                """
                UPDATE content_exercises
                SET status = 'retired', data_json = ?, reviewed_by = ?, review_note = ?, updated_at = ?
                WHERE id = ?
                """,
                (json.dumps(data), actor["email"], note.strip() or None, now, exercise_id),
            )
            _touch_meta_updated(conn)
            audit_action = "exercise_retired"

    admin.log_audit(
        audit_action,
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="exercise",
        target_id=exercise_id,
        details={"reviewer_type": reviewer_type, "note": note.strip()},
        ip=ip,
        db_path=db_path,
    )
    return get_admin_exercise(exercise_id, db_path)


def safety_pause_exercise(
    *,
    exercise_id: str,
    reason: str,
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_seeded(db_path)
    clean_reason = (reason or "").strip()
    if len(clean_reason) < 3:
        raise ContentError("reason_required", "Enter a short safety pause reason.")
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute("SELECT * FROM content_exercises WHERE id = ?", (exercise_id,)).fetchone()
        if not row:
            raise ContentError("not_found", f"Exercise '{exercise_id}' not found.", 404)
        data = json.loads(row["data_json"])
        data["review"] = "draft"
        now = int(time.time())
        conn.execute(
            """
            UPDATE content_exercises
            SET status = 'paused', data_json = ?, safety_pause_reason = ?, updated_by = ?, updated_at = ?
            WHERE id = ?
            """,
            (json.dumps(data), clean_reason, actor["email"], now, exercise_id),
        )
        _touch_meta_updated(conn)

    admin.log_audit(
        "exercise_safety_paused",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="exercise",
        target_id=exercise_id,
        details={"reason": clean_reason},
        ip=ip,
        db_path=db_path,
    )
    return get_admin_exercise(exercise_id, db_path)


# ============================================================
# Admin Lessons & Quizzes CRUD + Super Admin Approval
# ============================================================

def _serialize_lesson_row(r: Any) -> Dict[str, Any]:
    return {
        "id": r["id"],
        "title": r["title"],
        "module": r["module"],
        "status": r["status"],
        "data": json.loads(r["data_json"]),
        "created_by": r["created_by"],
        "updated_by": r["updated_by"],
        "reviewed_by": r["reviewed_by"],
        "review_note": r["review_note"],
        "updated_at": r["updated_at"],
        "published_at": r["published_at"],
    }


def list_admin_lessons(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT * FROM content_lessons ORDER BY rowid ASC").fetchall()
    return [_serialize_lesson_row(r) for r in rows]


def get_admin_lesson(lesson_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM content_lessons WHERE id = ?", (lesson_id,)).fetchone()
    if not row:
        raise ContentError("not_found", f"Lesson '{lesson_id}' not found.", 404)
    return _serialize_lesson_row(row)


def _normalize_lesson_payload(raw: Dict[str, Any], forced_id: Optional[str] = None) -> Dict[str, Any]:
    lid = forced_id or _slugify(raw.get("id") or raw.get("title") or "", prefix="lesson")
    title = (raw.get("title") or "").strip()
    module = (raw.get("module") or "Foundations").strip()
    if len(title) < 2:
        raise ContentError("invalid_title", "Lesson title must be at least 2 characters.")
    subtopics = raw.get("subtopics") or []
    if not isinstance(subtopics, list) or len(subtopics) == 0:
        raise ContentError("missing_subtopics", "Add at least one subtopic section to the lesson.")
    clean_subs = []
    for idx, st in enumerate(subtopics):
        st_title = (st.get("title") or f"Part {idx + 1}").strip()
        st_body = (st.get("body") or st.get("summary") or "").strip()
        if not st_body:
            raise ContentError("empty_subtopic", f"Subtopic '{st_title}' needs body text.")
        clean_subs.append({**st, "id": st.get("id") or f"{lid}-s{idx + 1}", "title": st_title, "body": st_body})

    quiz_raw = raw.get("quiz") or []
    clean_quiz = []
    for q_idx, q in enumerate(quiz_raw):
        prompt = (q.get("question") or q.get("prompt") or "").strip()
        options = [str(o).strip() for o in (q.get("options") or []) if str(o).strip()]
        ans = int(q.get("answer_index", 0))
        if not prompt or len(options) < 2 or not (0 <= ans < len(options)):
            raise ContentError("invalid_quiz", f"Quiz question {q_idx + 1} needs a question, at least 2 options, and a valid answer.")
        clean_quiz.append({
            "id": q.get("id") or f"{lid}-q{q_idx + 1}",
            "question": prompt,
            "options": options,
            "answer_index": ans,
            "explanation": (q.get("explanation") or "").strip(),
        })

    return {
        "id": lid,
        "title": title,
        "module": module,
        "exercise_ids": [str(x).strip() for x in (raw.get("exercise_ids") or []) if str(x).strip()],
        "subtopics": clean_subs,
        "quiz": clean_quiz,
        "source_urls": [str(u).strip() for u in (raw.get("source_urls") or []) if str(u).strip()],
        "review_flags": list(raw.get("review_flags") or []),
        "review_status": "draft",
    }


def save_admin_lesson(
    *,
    lesson_id: Optional[str],
    payload: Dict[str, Any],
    submit_for_review: bool,
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_seeded(db_path)
    normalized = _normalize_lesson_payload(payload, forced_id=lesson_id)
    now = int(time.time())
    next_status = "in_review" if submit_for_review else "draft"

    with closing(accounts.connect(db_path)) as conn, conn:
        existing = conn.execute("SELECT * FROM content_lessons WHERE id = ?", (normalized["id"],)).fetchone()
        if existing and lesson_id is None:
            raise ContentError("duplicate_id", f"Lesson ID '{normalized['id']}' already exists.", 409)
        if not existing and lesson_id is not None:
            raise ContentError("not_found", f"Lesson '{lesson_id}' not found.", 404)

        if existing:
            conn.execute(
                """
                UPDATE content_lessons
                SET title = ?, module = ?, status = ?, data_json = ?, updated_by = ?, review_note = NULL, updated_at = ?
                WHERE id = ?
                """,
                (normalized["title"], normalized["module"], next_status, json.dumps(normalized), actor["email"], now, normalized["id"]),
            )
            action = "lesson_submitted_for_review" if submit_for_review else "lesson_updated"
        else:
            conn.execute(
                """
                INSERT INTO content_lessons
                (id, title, module, status, data_json, created_by, updated_by, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (normalized["id"], normalized["title"], normalized["module"], next_status, json.dumps(normalized), actor["email"], actor["email"], now),
            )
            action = "lesson_created"

    admin.log_audit(
        action,
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="lesson",
        target_id=normalized["id"],
        details={"status": next_status, "title": normalized["title"]},
        ip=ip,
        db_path=db_path,
    )
    return get_admin_lesson(normalized["id"], db_path)


def review_admin_lesson(
    *,
    lesson_id: str,
    decision: str,
    note: str = "",
    reviewer_type: str = "super_admin",
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_seeded(db_path)
    if decision not in ("approve", "reject", "pause", "retire"):
        raise ContentError("invalid_decision", "Decision must be approve, reject, pause, or retire.")
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute("SELECT * FROM content_lessons WHERE id = ?", (lesson_id,)).fetchone()
        if not row:
            raise ContentError("not_found", f"Lesson '{lesson_id}' not found.", 404)
        data = json.loads(row["data_json"])
        now = int(time.time())
        status_map = {"approve": "published", "reject": "draft", "pause": "paused", "retire": "retired"}
        next_status = status_map[decision]
        data["review_status"] = "approved" if next_status == "published" else next_status
        conn.execute(
            """
            UPDATE content_lessons
            SET status = ?, data_json = ?, reviewed_by = ?, review_note = ?, updated_at = ?,
                published_at = CASE WHEN ? = 'published' THEN ? ELSE published_at END
            WHERE id = ?
            """,
            (next_status, json.dumps(data), actor["email"], note.strip() or None, now, next_status, now, lesson_id),
        )
        _touch_meta_updated(conn)

    admin.log_audit(
        f"lesson_{decision}",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="lesson",
        target_id=lesson_id,
        details={"reviewer_type": reviewer_type, "status": next_status, "note": note.strip()},
        ip=ip,
        db_path=db_path,
    )
    return get_admin_lesson(lesson_id, db_path)


# ============================================================
# Admin Daily Tips CRUD + Super Admin Approval
# ============================================================

def _serialize_tip_row(r: Any) -> Dict[str, Any]:
    return {
        "id": r["id"],
        "title": r["title"],
        "topic": r["topic"],
        "status": r["status"],
        "data": json.loads(r["data_json"]),
        "created_by": r["created_by"],
        "updated_by": r["updated_by"],
        "reviewed_by": r["reviewed_by"],
        "review_note": r["review_note"],
        "updated_at": r["updated_at"],
        "published_at": r["published_at"],
    }


def list_admin_tips(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    ensure_seeded(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT * FROM content_tips ORDER BY rowid ASC").fetchall()
    return [_serialize_tip_row(r) for r in rows]


def save_admin_tip(
    *,
    tip_id: Optional[str],
    payload: Dict[str, Any],
    submit_for_review: bool,
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_seeded(db_path)
    tid = tip_id or _slugify(payload.get("id") or payload.get("title") or "", prefix="tip")
    title = (payload.get("title") or "").strip()
    text = (payload.get("text") or "").strip()
    topic = (payload.get("topic") or "general").strip()
    if len(title) < 2 or len(text) < 5:
        raise ContentError("invalid_tip", "Tip needs a title and at least 5 characters of body text.")

    normalized = {
        "id": tid,
        "title": title,
        "text": text,
        "topic": topic,
        "audience": list(payload.get("audience") or []),
        "not_for": list(payload.get("not_for") or []),
        "levels": list(payload.get("levels") or []),
        "day_type": payload.get("day_type") or "any",
        "check_in": list(payload.get("check_in") or []),
        "goal": list(payload.get("goal") or []),
        "pain_area": list(payload.get("pain_area") or []),
        "lesson_id": payload.get("lesson_id") or None,
        "spot_check": payload.get("spot_check") or None,
        "status": "draft",
    }

    now = int(time.time())
    next_status = "in_review" if submit_for_review else "draft"

    with closing(accounts.connect(db_path)) as conn, conn:
        existing = conn.execute("SELECT * FROM content_tips WHERE id = ?", (tid,)).fetchone()
        if existing and tip_id is None:
            raise ContentError("duplicate_id", f"Tip ID '{tid}' already exists.", 409)
        if not existing and tip_id is not None:
            raise ContentError("not_found", f"Tip '{tip_id}' not found.", 404)

        if existing:
            conn.execute(
                """
                UPDATE content_tips
                SET title = ?, topic = ?, status = ?, data_json = ?, updated_by = ?, review_note = NULL, updated_at = ?
                WHERE id = ?
                """,
                (title, topic, next_status, json.dumps(normalized), actor["email"], now, tid),
            )
            action = "tip_submitted_for_review" if submit_for_review else "tip_updated"
        else:
            conn.execute(
                """
                INSERT INTO content_tips
                (id, title, topic, status, data_json, created_by, updated_by, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (tid, title, topic, next_status, json.dumps(normalized), actor["email"], actor["email"], now),
            )
            action = "tip_created"

        row = conn.execute("SELECT * FROM content_tips WHERE id = ?", (tid,)).fetchone()

    admin.log_audit(
        action,
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="tip",
        target_id=tid,
        details={"status": next_status, "title": title},
        ip=ip,
        db_path=db_path,
    )
    return _serialize_tip_row(row)


def review_admin_tip(
    *,
    tip_id: str,
    decision: str,
    note: str = "",
    reviewer_type: str = "super_admin",
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_seeded(db_path)
    if decision not in ("approve", "reject", "pause", "retire"):
        raise ContentError("invalid_decision", "Decision must be approve, reject, pause, or retire.")
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute("SELECT * FROM content_tips WHERE id = ?", (tip_id,)).fetchone()
        if not row:
            raise ContentError("not_found", f"Tip '{tip_id}' not found.", 404)
        data = json.loads(row["data_json"])
        now = int(time.time())
        status_map = {"approve": "published", "reject": "draft", "pause": "paused", "retire": "retired"}
        next_status = status_map[decision]
        data["status"] = "approved" if next_status == "published" else next_status
        conn.execute(
            """
            UPDATE content_tips
            SET status = ?, data_json = ?, reviewed_by = ?, review_note = ?, updated_at = ?,
                published_at = CASE WHEN ? = 'published' THEN ? ELSE published_at END
            WHERE id = ?
            """,
            (next_status, json.dumps(data), actor["email"], note.strip() or None, now, next_status, now, tip_id),
        )
        updated_row = conn.execute("SELECT * FROM content_tips WHERE id = ?", (tip_id,)).fetchone()

    admin.log_audit(
        f"tip_{decision}",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="tip",
        target_id=tip_id,
        details={"reviewer_type": reviewer_type, "status": next_status, "note": note.strip()},
        ip=ip,
        db_path=db_path,
    )
    return _serialize_tip_row(updated_row)


# ============================================================
# Media Upload & Library
# ============================================================

def _really_is(ext: str, content: bytes) -> bool:
    """The first bytes of the file itself: its name and type are only what the sender says."""
    start = content[:16]
    return {
        ".jpg": start.startswith(b"\xff\xd8\xff"),
        ".png": start.startswith(b"\x89PNG\r\n\x1a\n"),
        ".gif": start.startswith((b"GIF87a", b"GIF89a")),
        ".webp": start.startswith(b"RIFF") and start[8:12] == b"WEBP",
        ".mp4": start[4:8] == b"ftyp",
        ".webm": start.startswith(b"\x1a\x45\xdf\xa3"),
    }.get(ext, False)


def _without_hidden_details(content: bytes, ext: str) -> bytes:
    """These files are public. A photo from a phone can hold where it was taken, so it's saved again
    from its pixels."""
    try:
        with Image.open(BytesIO(content), formats=("JPEG", "PNG", "WEBP")) as picture:
            if picture.width * picture.height > 50_000_000:
                raise ContentError("invalid_file_size", "That picture has too many pixels. Use a smaller one.", 400)
            clean = ImageOps.exif_transpose(picture)
            clean = clean.convert("RGB" if ext == ".jpg" else "RGBA")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise ContentError("unsupported_media_type", "We can't open that picture. Use a real JPG, PNG or WebP file.", 400)
    out = BytesIO()
    clean.info = {}
    clean.save(out, {".jpg": "JPEG", ".png": "PNG", ".webp": "WEBP"}[ext], **({} if ext == ".png" else {"quality": 92}))
    return out.getvalue()


def save_media_file(
    *,
    filename: str,
    mime_type: str,
    content: bytes,
    alt_text: str = "",
    exercise_id: Optional[str] = None,
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    accounts.init_db(db_path)
    ext = ALLOWED_MEDIA_TYPES.get((mime_type or "").lower())
    if not ext:
        raise ContentError("unsupported_media_type", "Only JPG, PNG, WebP, GIF, MP4, or WebM files are allowed.", 400)
    if not content or len(content) > MAX_MEDIA_BYTES:
        raise ContentError("invalid_file_size", "File must be between 1 byte and 25 MB.", 400)
    if not _really_is(ext, content):
        raise ContentError("unsupported_media_type", "That file isn't what its name says. Use a real JPG, PNG, WebP, GIF, MP4, or WebM file.", 400)

    if ext in (".jpg", ".png", ".webp"):
        content = _without_hidden_details(content, ext)
    mid = f"med_{secrets.token_hex(10)}"
    stored_name = f"{mid}{ext}"
    dest = media_dir() / stored_name
    dest.write_bytes(content)

    now = int(time.time())
    clean_orig = Path(filename or stored_name).name[:120]
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """
            INSERT INTO content_media (id, filename, mime_type, size_bytes, storage_path, alt_text, exercise_id, uploaded_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (mid, clean_orig, mime_type.lower(), len(content), stored_name, (alt_text or "").strip()[:240], exercise_id or None, actor["email"], now),
        )

    admin.log_audit(
        "media_uploaded",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="media",
        target_id=mid,
        details={"filename": clean_orig, "mime_type": mime_type.lower(), "size_bytes": len(content)},
        ip=ip,
        db_path=db_path,
    )
    return {
        "id": mid,
        "filename": clean_orig,
        "mime_type": mime_type.lower(),
        "size_bytes": len(content),
        "url": f"/v1/content/media/{mid}",
        "alt_text": (alt_text or "").strip()[:240],
        "exercise_id": exercise_id or None,
        "uploaded_by": actor["email"],
        "created_at": now,
    }


def list_media_files(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute("SELECT * FROM content_media ORDER BY created_at DESC").fetchall()
    return [
        {
            "id": r["id"],
            "filename": r["filename"],
            "mime_type": r["mime_type"],
            "size_bytes": r["size_bytes"],
            "url": f"/v1/content/media/{r['id']}",
            "alt_text": r["alt_text"],
            "exercise_id": r["exercise_id"],
            "uploaded_by": r["uploaded_by"],
            "created_at": r["created_at"],
        }
        for r in rows
    ]


def get_media_file_path(media_id: str, db_path: Optional[Path] = None) -> Tuple[Path, str]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT storage_path, mime_type FROM content_media WHERE id = ?", (media_id,)).fetchone()
    if not row:
        raise ContentError("not_found", "Media file not found.", 404)
    path = media_dir() / row["storage_path"]
    if not path.exists():
        raise ContentError("not_found", "Media file missing on disk.", 404)
    return path, row["mime_type"]
