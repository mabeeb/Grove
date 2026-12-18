"""Me > Your profile (owner, 18 Dec 2026): nickname, where someone lives, and a picture.

Only the person sees their own profile. Staff see no pictures, and states only as totals (the
Announcements page, nothing under 10 people). Pictures are for adults, like progress photos; teens keep
the drawn avatar. Where someone lives is optional and isn't stored for a teen whose guardian hasn't
agreed to it.
"""

import base64
import binascii
from contextlib import closing
from io import BytesIO
import json
import os
from pathlib import Path
import re
import time
from typing import Any, Dict, Optional

from PIL import Image, ImageOps

from apps.api import accounts, leaderboard

STATES = tuple(json.loads((Path(__file__).resolve().parent / "nigeria_states.json").read_text(encoding="utf-8")))
NICKNAME_MAX = 60
UPLOAD_MAX = 8 * 1024 * 1024
SIZE = 512  # pixels, square
MOST_PIXELS = 50_000_000  # a small file can unpack into a huge picture


class ProfileError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _folder() -> Path:
    override = os.environ.get("WORKOUT_APP_PROFILE_PICTURES_DIR")
    return Path(override) if override else Path(__file__).resolve().parent / "data" / "profile_pictures"


def _file(user_id: str) -> Path:
    if not re.fullmatch(r"[A-Za-z0-9_-]{8,80}", user_id):
        raise ProfileError("not_found", "Profile not found.", 404)
    return _folder() / f"{user_id}.jpg"


def _user(user_id: str, db_path: Optional[Path]) -> Dict[str, Any]:
    user = accounts.get_user(user_id, db_path)
    if not user:
        raise ProfileError("not_found", "Profile not found.", 404)
    return user


def _is_adult(user: Dict[str, Any]) -> bool:
    return accounts.age_on_date_of_birth(user["date_of_birth"]) >= 18


def read(user_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    user = _user(user_id, db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
    return {
        "nickname": user["nickname"],
        "date_of_birth": user["date_of_birth"],
        "joined": user["created_at"],
        "country": row["country"] if row else None,
        "state": row["state"] if row else None,
        "photo": row["photo_version"] if row else None,
        "can_have_photo": _is_adult(user),
        "can_save_place": bool(user["sync_allowed"]),
    }


def save(user_id: str, nickname: str, country: Optional[str], state: Optional[str], db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    user = _user(user_id, db_path)
    name = " ".join(nickname.split())
    if not name or len(name) > NICKNAME_MAX or not name.isprintable():
        raise ProfileError("invalid_nickname", f"Write a nickname of up to {NICKNAME_MAX} characters.")
    if country and country not in leaderboard.COUNTRIES:
        raise ProfileError("invalid_country", "Please choose a country from the list.")
    if state and (country != "NG" or state not in STATES):
        raise ProfileError("invalid_state", "Please choose a state from the list.")
    if (country or state) and not user["sync_allowed"]:
        raise ProfileError("sync_not_allowed", "A guardian needs to agree before we can save where you live.", 403)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("UPDATE users SET nickname = ? WHERE id = ?", (name, user_id))
        conn.execute(
            """INSERT INTO profiles (user_id, country, state, updated_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET country = excluded.country, state = excluded.state, updated_at = excluded.updated_at""",
            (user_id, country or None, state or None, int(time.time())),
        )
    return read(user_id, db_path)


def _clean_picture(raw: str) -> bytes:
    """A small square JPEG made from scratch, so nothing hidden in the original (such as the place it
    was taken) is kept, and nothing that only pretends to be a picture gets in."""
    payload = raw.split(",", 1)[-1] if raw.startswith("data:") else raw
    if len(payload) > UPLOAD_MAX * 4 // 3 + 4:
        raise ProfileError("image_too_large", "Please choose a picture of up to 8 MB.", 413)
    try:
        with Image.open(BytesIO(base64.b64decode(payload, validate=True)), formats=("JPEG", "PNG", "WEBP")) as picture:
            if picture.width * picture.height > MOST_PIXELS:
                raise ProfileError("image_too_large", "That picture is too big. Please choose a smaller one.", 413)
            upright = ImageOps.exif_transpose(picture).convert("RGBA")
    except (binascii.Error, OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        raise ProfileError("invalid_image", "We can't open that picture. Please choose a JPEG or PNG.")
    small = ImageOps.fit(upright, (SIZE, SIZE))
    flat = Image.new("RGB", small.size, "white")
    flat.paste(small, mask=small.getchannel("A"))
    out = BytesIO()
    flat.save(out, "JPEG", quality=85)
    return out.getvalue()


def _set_photo(user_id: str, version: Optional[int], db_path: Optional[Path]) -> None:
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """INSERT INTO profiles (user_id, photo_version, updated_at) VALUES (?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET photo_version = excluded.photo_version, updated_at = excluded.updated_at""",
            (user_id, version, int(time.time())),
        )


def save_photo(user_id: str, raw: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    if not _is_adult(_user(user_id, db_path)):
        raise ProfileError("adults_only", "Profile pictures are for ages 18 and over for now.", 403)
    picture = _clean_picture(raw)
    target = _file(user_id)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.parent.chmod(0o700)
    part = target.with_suffix(".part")
    part.write_bytes(picture)
    part.chmod(0o600)
    part.replace(target)
    _set_photo(user_id, time.time_ns() // 1_000_000, db_path)
    return read(user_id, db_path)


def photo(user_id: str, db_path: Optional[Path] = None) -> bytes:
    target = _file(user_id)
    if read(user_id, db_path)["photo"] is None or not target.is_file():
        raise ProfileError("not_found", "There's no picture.", 404)
    return target.read_bytes()


def delete_photo(user_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    _file(user_id).unlink(missing_ok=True)
    _set_photo(user_id, None, db_path)
    return read(user_id, db_path)
