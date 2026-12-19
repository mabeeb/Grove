import base64
import binascii
from contextlib import closing
from datetime import date, datetime, timedelta, timezone
from io import BytesIO
import os
from pathlib import Path
import re
import secrets
import sqlite3
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageOps

from apps.api import accounts

ROOT_DIR = Path(__file__).resolve().parents[2]
REQUIRED_VIEWS = ("front", "left", "right")
MAX_PHOTO_BYTES = 8 * 1024 * 1024  # 8 MB per photo
MOST_PIXELS = 50_000_000
MAX_PHOTOS_A_DAY = 30  # 10 albums
SAFE_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{8,80}$")


class PhotoError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def default_photos_dir() -> Path:
    override = os.environ.get("WORKOUT_APP_PHOTOS_DIR")
    return Path(override) if override else ROOT_DIR / "apps" / "api" / "data" / "progress_photos"


def _safe_segment(value: str) -> str:
    if not SAFE_ID_RE.match(value or ""):
        raise PhotoError("not_found", "Photo not found.")
    return value


def _user_dir(user_id: str, photos_dir: Optional[Path] = None) -> Path:
    base = (Path(photos_dir) if photos_dir else default_photos_dir()).resolve()
    safe_uid = _safe_segment(user_id)
    target = (base / safe_uid).resolve()
    if target.parent != base:
        raise PhotoError("not_found", "Invalid storage path.")
    return target


def init_photos_db(db_path: Optional[Path] = None) -> None:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS progress_photos (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                photo_date TEXT NOT NULL,
                view TEXT NOT NULL,
                mime_type TEXT NOT NULL,
                ext TEXT NOT NULL,
                size_bytes INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS progress_photos_user_idx
                ON progress_photos(user_id, photo_date DESC, created_at DESC);
            """
        )


def _decode_image(raw_b64: str) -> Tuple[bytes, str, str]:
    if not isinstance(raw_b64, str) or not raw_b64.strip():
        raise PhotoError("invalid_image", "Missing image data.")
    payload = raw_b64.strip()
    if payload.startswith("data:"):
        comma = payload.find(",")
        if comma == -1:
            raise PhotoError("invalid_image", "Invalid image data URL.")
        payload = payload[comma + 1 :]
    try:
        data = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError):
        raise PhotoError("invalid_image", "Image must be valid base64.")
    if len(data) == 0:
        raise PhotoError("invalid_image", "Image file is empty.")
    if len(data) > MAX_PHOTO_BYTES:
        raise PhotoError("image_too_large", "Each progress photo must be 8 MB or smaller.")
    # Saved again from its pixels, so a phone's hidden details, such as where the photo was taken, are
    # never kept, and nothing that only pretends to be a picture gets in.
    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG")) as picture:
            if picture.width * picture.height > MOST_PIXELS:
                raise PhotoError("image_too_large", "That picture is too big. Please choose a smaller one.")
            clean = ImageOps.exif_transpose(picture).convert("RGB")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise PhotoError("invalid_image", "Progress photos must be JPEG or PNG images.")
    out = BytesIO()
    clean.save(out, "JPEG", quality=92)
    return out.getvalue(), "image/jpeg", "jpg"


def _validate_iso_date(value: str) -> str:
    try:
        parsed = date.fromisoformat(value)
    except (TypeError, ValueError):
        raise PhotoError("invalid_date", "Album date must be YYYY-MM-DD.")
    return parsed.isoformat()


def _public_photo(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "date": row["photo_date"],
        "view": row["view"],
        "mime_type": row["mime_type"],
        "size_bytes": row["size_bytes"],
        "created_at": row["created_at"],
    }


def save_album(
    user_id: str,
    photo_date: str,
    photos_b64: Dict[str, str],
    db_path: Optional[Path] = None,
    photos_dir: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> List[Dict[str, Any]]:
    init_photos_db(db_path)
    clean_date = _validate_iso_date(photo_date)
    if not isinstance(photos_b64, dict):
        raise PhotoError("incomplete_album", "All three views (front, left, right) are required.")
    missing = [v for v in REQUIRED_VIEWS if v not in photos_b64 or not str(photos_b64.get(v) or "").strip()]
    if missing:
        raise PhotoError("incomplete_album", "All three views (front, left, right) are required.")

    since = ((now or datetime.now(timezone.utc)) - timedelta(days=1)).isoformat()
    with closing(accounts.connect(db_path)) as conn:
        today = conn.execute("SELECT COUNT(*) FROM progress_photos WHERE user_id = ? AND created_at > ?", (user_id, since)).fetchone()[0]
    if today >= MAX_PHOTOS_A_DAY:
        raise PhotoError("too_many_photos", "You've saved a lot of photos today. Please try again tomorrow.")

    decoded: Dict[str, Tuple[bytes, str, str]] = {}
    for view in REQUIRED_VIEWS:
        decoded[view] = _decode_image(photos_b64[view])

    user_folder = _user_dir(user_id, photos_dir)
    user_folder.mkdir(parents=True, exist_ok=True)
    user_folder.parent.chmod(0o700)
    user_folder.chmod(0o700)
    ts = (now or datetime.now(timezone.utc)).isoformat()
    written_files: List[Path] = []
    records: List[Tuple[str, str, str, str, str, str, int, str]] = []

    try:
        for view in REQUIRED_VIEWS:
            raw_bytes, mime_type, ext = decoded[view]
            photo_id = f"ph_{secrets.token_hex(12)}"
            target = (user_folder / f"{photo_id}.{ext}").resolve()
            if target.parent != user_folder:
                raise PhotoError("invalid_image", "Invalid photo path.")
            target.write_bytes(raw_bytes)
            target.chmod(0o600)
            written_files.append(target)
            records.append((photo_id, user_id, clean_date, view, mime_type, ext, len(raw_bytes), ts))

        with closing(accounts.connect(db_path)) as conn, conn:
            conn.executemany(
                """INSERT INTO progress_photos
                   (id, user_id, photo_date, view, mime_type, ext, size_bytes, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                records,
            )
            ids = [r[0] for r in records]
            placeholders = ",".join("?" for _ in ids)
            rows = conn.execute(
                f"SELECT * FROM progress_photos WHERE user_id = ? AND id IN ({placeholders})",
                [user_id, *ids],
            ).fetchall()
        by_id = {row["id"]: _public_photo(row) for row in rows}
        return [by_id[r[0]] for r in records]
    except Exception:
        for fp in written_files:
            try:
                fp.unlink(missing_ok=True)
            except OSError:
                pass
        raise


def list_photos(user_id: str, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    init_photos_db(db_path)
    _safe_segment(user_id)
    with closing(accounts.connect(db_path)) as conn, conn:
        rows = conn.execute(
            """SELECT * FROM progress_photos
               WHERE user_id = ?
               ORDER BY photo_date DESC, created_at DESC""",
            (user_id,),
        ).fetchall()
    return [_public_photo(row) for row in rows]


def get_photo_file(
    user_id: str,
    photo_id: str,
    db_path: Optional[Path] = None,
    photos_dir: Optional[Path] = None,
) -> Tuple[bytes, str]:
    init_photos_db(db_path)
    safe_uid = _safe_segment(user_id)
    safe_pid = _safe_segment(photo_id)
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute(
            "SELECT * FROM progress_photos WHERE id = ? AND user_id = ?",
            (safe_pid, safe_uid),
        ).fetchone()
    if not row:
        raise PhotoError("not_found", "Photo not found.")
    user_folder = _user_dir(safe_uid, photos_dir)
    file_path = (user_folder / f"{safe_pid}.{row['ext']}").resolve()
    if file_path.parent != user_folder or not file_path.is_file():
        raise PhotoError("not_found", "Photo file not found.")
    return file_path.read_bytes(), row["mime_type"]


def delete_photo(
    user_id: str,
    photo_id: str,
    db_path: Optional[Path] = None,
    photos_dir: Optional[Path] = None,
) -> bool:
    init_photos_db(db_path)
    safe_uid = _safe_segment(user_id)
    safe_pid = _safe_segment(photo_id)
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute(
            "SELECT * FROM progress_photos WHERE id = ? AND user_id = ?",
            (safe_pid, safe_uid),
        ).fetchone()
        if not row:
            return False
        conn.execute("DELETE FROM progress_photos WHERE id = ? AND user_id = ?", (safe_pid, safe_uid))
    user_folder = _user_dir(safe_uid, photos_dir)
    file_path = (user_folder / f"{safe_pid}.{row['ext']}").resolve()
    if file_path.parent == user_folder:
        try:
            file_path.unlink(missing_ok=True)
        except OSError:
            pass
    return True


def delete_all_photos(
    user_id: str,
    db_path: Optional[Path] = None,
    photos_dir: Optional[Path] = None,
) -> int:
    init_photos_db(db_path)
    safe_uid = _safe_segment(user_id)
    with closing(accounts.connect(db_path)) as conn, conn:
        rows = conn.execute(
            "SELECT id, ext FROM progress_photos WHERE user_id = ?",
            (safe_uid,),
        ).fetchall()
        conn.execute("DELETE FROM progress_photos WHERE user_id = ?", (safe_uid,))
    user_folder = _user_dir(safe_uid, photos_dir)
    for row in rows:
        file_path = (user_folder / f"{row['id']}.{row['ext']}").resolve()
        if file_path.parent == user_folder:
            try:
                file_path.unlink(missing_ok=True)
            except OSError:
                pass
    try:
        if user_folder.exists():
            user_folder.rmdir()
    except OSError:
        pass
    return len(rows)
