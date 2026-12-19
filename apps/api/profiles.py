"""Me > Your profile (owner, 18 Dec 2026): a picture, nickname, bio, where someone lives, height and weight.

Who sees what:
- Other members of the leaderboard (adults only) can open a person's picture and bio, if that person
  allows it (`shown`; leaderboard.person).
- The state, height and weight are only for the person. Staff see states as totals (Announcements,
  nothing under 10 people) and never see height or weight.
- Staff see a picture or bio only while someone's report about it is open (desk.py).
- Teens can have a picture, but nobody else ever sees it, and they aren't asked for a bio, height or
  weight. Nothing is stored for a teen whose guardian hasn't agreed to it.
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
BIO_MAX = 150
HEIGHT, WEIGHT = (100, 250), (30, 300)  # cm and kg
_LINK = re.compile(r"https?:|www\.|@|\b[\w-]+\.(com|ng|net|org|io|co|me|app|link|ly|africa)\b", re.IGNORECASE)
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
        "bio": row["bio"] if row else None,
        "height_cm": row["height_cm"] if row else None,
        "weight_kg": row["weight_kg"] if row else None,
        "shown": bool(row["shown"]) if row else False,
        "photo_removed": bool(row and row["photo_removed_at"]),
        "bio_removed": bool(row and row["bio_removed_at"]),
        "adult": _is_adult(user),
        "can_save": bool(user["sync_allowed"]),
    }


def _clean_bio(raw: Optional[str]) -> Optional[str]:
    """Other people read this, so no links, contact details or rude words."""
    bio = " ".join((raw or "").split())
    if not bio:
        return None
    if len(bio) > BIO_MAX or not bio.isprintable():
        raise ProfileError("invalid_bio", f"Keep your bio to {BIO_MAX} characters.")
    if _LINK.search(bio) or sum(c.isdigit() for c in bio) >= 7:
        raise ProfileError("bio_has_contact", "Please leave links, email addresses and phone numbers out of your bio.")
    if any(leaderboard.is_rude(word, in_text=True) for word in bio.split()):
        raise ProfileError("bio_not_allowed", "Please choose different words for your bio.")
    return bio


def _number(value: Optional[float], limits: tuple, what: str) -> Optional[float]:
    if value is None:
        return None
    if not limits[0] <= value <= limits[1]:
        raise ProfileError(f"invalid_{what}", f"Write your {what} as a number from {limits[0]} to {limits[1]}.")
    return round(value, 1)


def save(
    user_id: str, nickname: str, country: Optional[str] = None, state: Optional[str] = None, bio: Optional[str] = None,
    height_cm: Optional[float] = None, weight_kg: Optional[float] = None, shown: bool = False, db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """The whole profile except the picture: what isn't sent is cleared."""
    accounts.init_db(db_path)
    user = _user(user_id, db_path)
    adult = _is_adult(user)
    if not adult and (bio or height_cm or weight_kg or shown):
        raise ProfileError("adults_only", "That part of the profile is for ages 18 and over.", 403)
    bio = _clean_bio(bio)
    height = _number(height_cm, HEIGHT, "height")
    weight = _number(weight_kg, WEIGHT, "weight")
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
            """INSERT INTO profiles (user_id, country, state, bio, height_cm, weight_kg, shown, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET country = excluded.country, state = excluded.state, bio = excluded.bio,
               height_cm = excluded.height_cm, weight_kg = excluded.weight_kg, shown = excluded.shown, updated_at = excluded.updated_at,
               bio_removed_at = CASE WHEN excluded.bio IS NULL THEN bio_removed_at END""",
            (user_id, country or None, state or None, bio, round(height) if height else None, weight, int(shown) if adult else None, int(time.time())),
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
               ON CONFLICT(user_id) DO UPDATE SET photo_version = excluded.photo_version, updated_at = excluded.updated_at,
               photo_removed_at = NULL""",
            (user_id, version, int(time.time())),
        )


def save_photo(user_id: str, raw: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    if not _user(user_id, db_path)["sync_allowed"]:
        raise ProfileError("sync_not_allowed", "A guardian needs to agree before we can save your picture.", 403)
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


def show_to_members(user_id: str, shown: bool, db_path: Optional[Path] = None) -> None:
    """The answer to the leaderboard's question, for people who joined before profiles could be opened."""
    accounts.init_db(db_path)
    if not _is_adult(_user(user_id, db_path)):
        raise ProfileError("adults_only", "That part of the profile is for ages 18 and over.", 403)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """INSERT INTO profiles (user_id, shown, updated_at) VALUES (?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET shown = excluded.shown, updated_at = excluded.updated_at""",
            (user_id, int(shown), int(time.time())),
        )


def take_away(user_id: str, kind: str, db_path: Optional[Path] = None) -> None:
    """A moderator removed the picture or bio. The person is told in their profile (desk.py)."""
    if kind == "picture":
        delete_photo(user_id, db_path)
    column = {"picture": "photo_removed_at = ?", "bio": "bio = NULL, bio_removed_at = ?"}[kind]
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(f"UPDATE profiles SET {column} WHERE user_id = ?", (int(time.time()), user_id))
