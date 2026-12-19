"""Me > Privacy (build queue item 9): download my data, and delete my account.

Both first ask for the password (or, for an account made with Google, a code sent to its email), because
an unlocked phone in someone else's hand must not be enough.

Download: one link that works for 15 minutes. The file is made while it's fetched and then thrown away.
Delete: everyone is signed out and the person disappears from the app at once. After 7 days everything is
erased, unless they sign in before that. Backups made before then are gone 14 days later.
"""

from contextlib import closing
from datetime import datetime, timezone
import hashlib
import html
import json
import logging
import os
from pathlib import Path
import secrets
import sqlite3
import tempfile
import time
from typing import Any, Dict, List, Optional
import zipfile

from apps.api import accounts, announcements, mailer, photos_store, profiles

logger = logging.getLogger(__name__)

DAY = 86400
WAIT_DAYS = 7
ERASING = 0  # users.delete_at: being erased right now, or tried again in an hour
LINK_SECONDS = 15 * 60
LINK_USES = 3  # some phones ask for a file twice before they save it


class PrivacyError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _count(conn: sqlite3.Connection, what: str, now_s: int) -> None:
    day = datetime.fromtimestamp(now_s, timezone.utc).date().isoformat()
    conn.execute("INSERT INTO privacy_counts (day, what, times) VALUES (?, ?, 1) ON CONFLICT(day, what) DO UPDATE SET times = times + 1", (day, what))


# ------------------------------------------------------------------ download my data

def make_link(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> str:
    accounts.init_db(db_path)
    now_s = _now(now)
    token = secrets.token_urlsafe(32)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM download_links WHERE expires_at < ? OR user_id = ?", (now_s, user_id))  # one at a time
        conn.execute("INSERT INTO download_links (token_hash, user_id, expires_at) VALUES (?, ?, ?)", (_hash(token), user_id, now_s + LINK_SECONDS))
    return token


def open_link(token: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> str:
    """Whose data the link is for. The account must still be there and not be on its way out."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            """SELECT d.user_id, d.uses FROM download_links d JOIN users u ON u.id = d.user_id
               WHERE d.token_hash = ? AND d.expires_at > ? AND d.uses < ? AND u.delete_at IS NULL""",
            (_hash(token), now_s, LINK_USES),
        ).fetchone()
        if not row:
            raise PrivacyError("link_ended", "This link has ended. Ask for a new one in Grove: Me, Privacy, Download my data.", 404)
        conn.execute("UPDATE download_links SET uses = uses + 1 WHERE token_hash = ?", (_hash(token),))
        if row["uses"] == 0:
            _count(conn, "downloaded", now_s)
    return row["user_id"]


def _at(seconds: Optional[int]) -> Optional[str]:
    return datetime.fromtimestamp(seconds, timezone.utc).isoformat(timespec="seconds") if seconds else None


def _read(value: Optional[str]) -> Any:
    try:
        return json.loads(value) if value else None
    except ValueError:
        return value


def collect(user_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Everything kept about this person, in words they can read. Left out: the scrambled password and
    codes, which would only help a thief, and who reported them, which is private to the other person."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = lambda sql, *args: [dict(r) for r in conn.execute(sql, args or (user_id,))]
        one = lambda sql: next(iter(rows(sql)), None)
        user = one("SELECT email, nickname, date_of_birth, verified, sync_allowed, backup_email, backup_email_verified, created_at, delete_at FROM users WHERE id = ?")
        if not user:
            raise PrivacyError("not_found", "That account isn't here any more.", 404)
        profile = one("SELECT * FROM profiles WHERE user_id = ?")
        board = one("SELECT nickname, country, joined_at, left_at, hidden_at FROM leaderboard_members WHERE user_id = ?")
        community = one("SELECT nickname, rules_version, agreed_at, joined_at, left_at, status, muted_until FROM community_members WHERE user_id = ?")
        progression = one("SELECT * FROM user_progression WHERE user_id = ?")
        data = {
            "made_at": _at(int(time.time())),
            "account": {
                "email": user["email"], "nickname": user["nickname"], "date_of_birth": user["date_of_birth"], "email_confirmed": bool(user["verified"]),
                "saved_to_account": bool(user["sync_allowed"]), "backup_email": user["backup_email"] if user["backup_email_verified"] else None,
                "created_at": user["created_at"] if isinstance(user["created_at"], str) else _at(user["created_at"]),
            },
            "profile": {k: v for k, v in profile.items() if k != "user_id"} if profile else None,
            # Answers (health answers too), plan, settings, streaks, points, runs, food and lessons: as the app saves them.
            "saved_by_the_app": {r["key"].removeprefix("@workout_app_"): _read(r["value"]) for r in rows("SELECT key, value FROM user_state WHERE user_id = ? ORDER BY key")},
            "progression": {k: _read(v) if isinstance(v, str) else v for k, v in progression.items() if k != "user_id"} if progression else None,
            "checkins_and_workouts": [
                {"what": r["kind"], "day": r["local_date"], "at": _at(r["occurred_at"]), "details": _read(r["payload"])}
                for r in rows("SELECT kind, local_date, occurred_at, payload FROM events WHERE user_id = ? ORDER BY occurred_at")
            ],
            "progress_photos": rows("SELECT id, photo_date, view, created_at FROM progress_photos WHERE user_id = ? ORDER BY photo_date, view"),
            "leaderboard": {**board, "joined_at": _at(board["joined_at"]), "left_at": _at(board["left_at"]), "hidden_at": _at(board["hidden_at"])} if board else None,
            "community": {
                "membership": {**community, **{k: _at(community[k]) for k in ("agreed_at", "joined_at", "left_at", "muted_until")}},
                "posts": [{**r, "card": _read(r["card"]), "created_at": _at(r["created_at"])} for r in rows("SELECT text, card, status, created_at FROM community_posts WHERE author_id = ? ORDER BY created_at")],
                "comments": [{**r, "created_at": _at(r["created_at"])} for r in rows("SELECT text, status, created_at FROM community_comments WHERE author_id = ? ORDER BY created_at")],
                "reactions": [{**r, "created_at": _at(r["created_at"])} for r in rows("SELECT kind, created_at FROM community_reactions WHERE user_id = ? ORDER BY created_at")],
                "people_you_blocked": conn.execute("SELECT COUNT(*) FROM community_blocks WHERE blocker_id = ?", (user_id,)).fetchone()[0],
                "reports_you_sent": [{**r, "created_at": _at(r["created_at"])} for r in rows("SELECT target_type, reason, note, created_at FROM community_reports WHERE reporter_id = ? ORDER BY created_at")],
                "decisions_about_you": [{**r, "created_at": _at(r["created_at"])} for r in rows("SELECT action, rule, created_at FROM community_actions WHERE user_id = ? ORDER BY created_at")],
            } if community else None,
            "messages_to_us": [{**r, "created_at": _at(r["created_at"])} for r in rows("SELECT kind, rating, text, app_version, platform, created_at FROM feedback WHERE user_id = ? ORDER BY created_at")],
            "signed_in_on": [{**r, "created_at": _at(r["created_at"]), "last_used_at": _at(r["last_used_at"])} for r in rows(
                "SELECT device_name, created_at, last_used_at FROM refresh_tokens WHERE user_id = ? AND revoked_at IS NULL ORDER BY last_used_at DESC")],
            "account_recovery_requests": [{**r, "created_at": _at(r["created_at"])} for r in rows(
                "SELECT new_email, nickname, details, status, created_at FROM recovery_requests WHERE old_email = ? ORDER BY created_at", user["email"])],
        }
    return data


_TITLES = {
    "account": "Your account", "profile": "Your profile", "saved_by_the_app": "Your answers, plan, settings and progress", "progression": "Your level week by week",
    "checkins_and_workouts": "Your check-ins and workouts", "progress_photos": "Your progress photos", "leaderboard": "Leaderboard", "community": "Community",
    "messages_to_us": "Messages you sent us", "signed_in_on": "Where you're signed in", "account_recovery_requests": "Account recovery requests",
}


def _page(value: Any) -> str:
    """Plain lists. Everything a person typed is escaped, so a post can't run as code in the file."""
    if isinstance(value, dict):
        return "<dl>" + "".join(f"<dt>{html.escape(str(k).replace('_', ' '))}</dt><dd>{_page(v)}</dd>" for k, v in value.items()) + "</dl>" if value else "Nothing"
    if isinstance(value, list):
        return "<ul>" + "".join(f"<li>{_page(v)}</li>" for v in value) + "</ul>" if value else "Nothing"
    return "Nothing" if value is None or value == "" else "Yes" if value is True else "No" if value is False else html.escape(str(value))


def build_file(user_id: str, db_path: Optional[Path] = None) -> Path:
    """A ZIP in the server's private temp folder. Whoever sends it must delete it afterwards."""
    data = collect(user_id, db_path)
    handle, name = tempfile.mkstemp(prefix="grove-data-", suffix=".zip")  # readable only by the server's own account
    path = Path(name)
    try:
        with os.fdopen(handle, "wb") as out, zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as bundle:
            body = "".join(f"<h2>{title}</h2>{_page(data[key])}" for key, title in _TITLES.items())
            bundle.writestr("Read me first.html", (
                '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">'
                "<title>Your Grove data</title><style>body{font:16px/1.5 sans-serif;max-width:760px;margin:24px auto;padding:0 16px}dt{font-weight:700;margin-top:6px}"
                "dd{margin:0 0 0 16px}</style><h1>Your Grove data</h1><p>Made on " + html.escape(data["made_at"]) + ". This is everything Grove keeps about you. "
                "Your health answers are in here, so keep this file somewhere safe. Left out: your password, which we only have in scrambled form, and the names of "
                "people who may have reported you.</p>" + body + "</html>"))
            bundle.writestr("data.json", json.dumps(data, indent=2, ensure_ascii=False))
            for photo in data["progress_photos"]:
                try:
                    content, _mime = photos_store.get_photo_file(user_id, photo["id"], db_path)
                except photos_store.PhotoError:
                    continue  # the list still says it existed
                bundle.writestr(zipfile.ZipInfo(f"Progress photos/{photo['photo_date']} {photo['view']} {photo['id'][-6:]}.jpg", (2026, 1, 1, 0, 0, 0)), content)
            try:
                bundle.writestr("Profile picture.jpg", profiles.photo(user_id, db_path))
            except profiles.ProfileError:
                pass
        return path
    except BaseException:
        path.unlink(missing_ok=True)
        raise


# ------------------------------------------------------------------ delete my account

def ask_to_delete(user_id: str, at_once: bool = False, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """In 7 days, or at once. Everyone is signed out straight away either way."""
    accounts.init_db(db_path)
    now_s = _now(now)
    when = now_s if at_once else now_s + WAIT_DAYS * DAY
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute("SELECT email FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise PrivacyError("not_found", "That account isn't here any more.", 404)
        conn.execute("UPDATE users SET delete_at = ? WHERE id = ?", (when, user_id))
        conn.execute("DELETE FROM download_links WHERE user_id = ?", (user_id,))
        _count(conn, "asked", now_s)
    accounts.revoke_all_sessions(user_id, db_path, now)
    announcements.forget_person(user_id, db_path)
    if at_once:
        # If a file is stuck, the hourly job goes on with it. They are signed out and gone from view already.
        return {"status": "deleted" if _delete(user_id, row["email"], db_path, now_s) else "deleting", "email": row["email"]}
    return {"status": "waiting", "delete_at": when, "email": row["email"]}


def back_again(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> bool:
    """Called at every sign-in: coming back is how someone changes their mind. True if it stopped a deletion."""
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT delete_at FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row or row["delete_at"] == ERASING:
            raise PrivacyError("account_deleted", "This account is being deleted, so you can't sign in to it any more.", 403)
        if row["delete_at"] is None:
            return False
        conn.execute("UPDATE users SET delete_at = NULL WHERE id = ?", (user_id,))
        _count(conn, "cancelled", now_s)
    return True


def _erased_list(db_path: Optional[Path]) -> Path:
    with closing(accounts.connect(db_path)) as conn:
        database = Path(conn.execute("PRAGMA database_list").fetchone()["file"])
    return database.with_name(f"{database.stem}-erased.txt")


# Rows with no link that would take them along when the account goes.
_LOOSE = ("events", "feedback", "user_state", "profiles", "push_tokens", "announcement_seen")


def _erase(user_id: str, email: str, db_path: Optional[Path]) -> None:
    # Files first: if one can't be removed, the account stays and it's tried again in an hour.
    photos_store.delete_all_photos(user_id, db_path)
    left = photos_store._user_dir(user_id, None)
    if left.exists():
        for file in left.iterdir():
            file.unlink()
        left.rmdir()
    profiles._file(user_id).unlink(missing_ok=True)
    # Only the account's random number, so putting back an older backup can't bring the person back (finish).
    noted = _erased_list(db_path)
    with open(noted, "a", encoding="utf-8") as out:
        out.write(f"{user_id}\n")
    noted.chmod(0o600)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM push_queue WHERE token IN (SELECT token FROM push_tokens WHERE user_id = ?)", (user_id,))
        for table in _LOOSE:
            conn.execute(f"DELETE FROM {table} WHERE user_id = ?", (user_id,))
        conn.execute("DELETE FROM email_codes WHERE email = ?", (email,))
        conn.execute("DELETE FROM recovery_requests WHERE old_email = ? OR new_email = ?", (email, email))
        for table in ("login_failures", "login_locks"):
            conn.execute(f"DELETE FROM {table} WHERE email_key = ?", (accounts._login_key(email),))
        conn.execute("DELETE FROM users WHERE id = ?", (user_id,))  # and everything that belongs to it


def _delete(user_id: str, email: str, db_path: Optional[Path], now_s: int) -> bool:
    from apps.api import admin

    with closing(accounts.connect(db_path)) as conn, conn:
        # From here on nobody can sign in to it: a half-erased account must not be used again.
        if not conn.execute("UPDATE users SET delete_at = ? WHERE id = ? AND delete_at <= ?", (ERASING, user_id, now_s)).rowcount:
            return False  # they signed in just now
    try:
        _erase(user_id, email, db_path)
    except Exception:  # noqa: BLE001 - the others go on, and this one is tried again
        logger.exception("An account could not be erased")
        return False
    with closing(accounts.connect(db_path)) as conn, conn:
        _count(conn, "deleted", now_s)
    admin.log_audit("account_deleted", target_type="account", db_path=db_path)  # no id, no email
    mailer.send_notice("account_deleted", email)
    return True


def finish(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> int:
    """Erases the accounts whose 7 days are over. Run by the server every hour (system_health.py)."""
    accounts.init_db(db_path)
    now_s = _now(now)
    noted = _erased_list(db_path)
    back = [(line,) for line in noted.read_text(encoding="utf-8").split()] if noted.is_file() else []
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.executemany("UPDATE users SET delete_at = 0 WHERE id = ?", back)  # an older backup was put back
        due = conn.execute("SELECT id, email FROM users WHERE delete_at <= ?", (now_s,)).fetchall()
    return sum(_delete(row["id"], row["email"], db_path, now_s) for row in due)


def summary(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Admin > Requests: how many, never who."""
    accounts.init_db(db_path)
    now_s = _now(now)
    since = datetime.fromtimestamp(now_s - 30 * DAY, timezone.utc).date().isoformat()
    with closing(accounts.connect(db_path)) as conn:
        counts = {r["what"]: r["n"] for r in conn.execute("SELECT what, SUM(times) AS n FROM privacy_counts WHERE day >= ? GROUP BY what", (since,))}
        waiting = conn.execute("SELECT COUNT(*) FROM users WHERE delete_at IS NOT NULL").fetchone()[0]
        late = conn.execute("SELECT COUNT(*) FROM users WHERE delete_at IS NOT NULL AND delete_at < ?", (now_s - 3 * 3600,)).fetchone()[0]
    return {"waiting": waiting, "late": late, **{k: counts.get(k, 0) for k in ("downloaded", "deleted", "cancelled")}}
