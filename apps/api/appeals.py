"""An account Grove closed can ask for another look (owner, 19 Dec 2026: "they will take a selfie and write a
short why").

Only while it isn't erased yet, once for each closing, and only by someone who could sign in to it. The
account isn't erased while its appeal waits. Adults send a selfie, so staff can see there's a real person.
It is made small and clean, only staff who may delete accounts can see it, each look is in the audit log,
and it is thrown away as soon as the appeal is answered. People under 18, and accounts closed as "under
13", send words only: Grove doesn't collect pictures of children's faces.
"""

from contextlib import closing
from datetime import datetime
from pathlib import Path
import re
import secrets
import sqlite3
import time
from typing import Any, Dict, Optional

from apps.api import accounts, insights, mailer, privacy, profiles

LEAST, MOST = 10, 500  # letters


class AppealError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


def selfie_file(user_id: str) -> Path:
    if not re.fullmatch(r"[A-Za-z0-9_-]{8,80}", user_id):
        raise AppealError("not_found", "That appeal isn't here any more.", 404)
    return profiles._folder().parent / "appeal_selfies" / f"{user_id}.jpg"


def _closed(conn: sqlite3.Connection, user_id: str) -> sqlite3.Row:
    row = conn.execute("SELECT * FROM users WHERE id = ? AND removal IS NOT NULL AND removal != 'asked' AND delete_at > 0", (user_id,)).fetchone()
    if not row:
        raise AppealError("not_closed", "There's nothing to appeal. Try signing in again.", 409)
    return row


def _wants_selfie(user: sqlite3.Row) -> bool:
    return user["removal"] != "under_13" and accounts.age_on_date_of_birth(user["date_of_birth"]) >= 18


def state(user_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    """What the appeal page shows."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        user = _closed(conn, user_id)
        sent = conn.execute("SELECT status FROM account_appeals WHERE user_id = ? AND closed_at = ?", (user_id, user["removed_at"])).fetchone()
    return {"reason": user["removal"], "delete_at": user["delete_at"], "selfie": _wants_selfie(user), "status": sent["status"] if sent else None}


def send(user_id: str, text: str, selfie: Optional[str] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    words = " ".join(text.split())
    if not LEAST <= len(words) <= MOST:
        raise AppealError("too_short" if len(words) < LEAST else "too_long", f"Please write between {LEAST} and {MOST} letters.")
    with closing(accounts.connect(db_path)) as conn:
        user = _closed(conn, user_id)
    picture = None
    if _wants_selfie(user):
        if not selfie:
            raise AppealError("no_selfie", "Please take a selfie first.")
        try:
            picture = profiles._clean_picture(selfie)
        except profiles.ProfileError as err:
            raise AppealError(err.code, err.message, err.status)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        user = _closed(conn, user_id)
        try:
            conn.execute("INSERT INTO account_appeals (id, user_id, text, closed_at, created_at) VALUES (?, ?, ?, ?, ?)",
                         (f"apl_{secrets.token_hex(10)}", user_id, words, user["removed_at"], _now(now)))
        except sqlite3.IntegrityError:
            raise AppealError("already_sent", "You've already asked us to look again.", 409)
        if picture:
            target = selfie_file(user_id)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.parent.chmod(0o700)
            target.write_bytes(picture)
            target.chmod(0o600)
    mailer.send_notice("appeal_received", user["email"])
    return state(user_id, db_path)


# ------------------------------------------------------------------ staff (users.delete)

def _open(conn: sqlite3.Connection, user_id: str) -> sqlite3.Row:
    row = conn.execute(
        "SELECT a.*, u.removed_by, u.email FROM account_appeals a JOIN users u ON u.id = a.user_id WHERE a.user_id = ? AND a.status = 'open'", (user_id,)).fetchone()
    if not row:
        raise AppealError("not_found", "Someone has already answered that appeal.", 404)
    return row


def _alone(conn: sqlite3.Connection, staff_id: str) -> bool:
    """Nobody else on the team may answer."""
    return not conn.execute(
        """SELECT 1 FROM staff s JOIN staff_roles r ON r.staff_id = s.id JOIN role_permissions p ON p.role_id = r.role_id
           WHERE p.permission_key = 'users.delete' AND s.status = 'active' AND s.id != ? LIMIT 1""", (staff_id,)).fetchone()


def selfie(user_id: str, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None) -> bytes:
    """Only while the appeal is open. Each look is logged."""
    from apps.api import admin

    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = _open(conn, user_id)
    target = selfie_file(user_id)
    if not target.is_file():
        raise AppealError("not_found", "There's no selfie with that appeal.", 404)
    admin.log_audit("appeal_selfie_viewed", actor_id=staff["id"], actor_email=staff["email"], target_type="account_appeal", target_id=row["id"], ip=ip, db_path=db_path)
    return target.read_bytes()


def decide(user_id: str, accept: bool, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Final. Not by whoever closed the account, unless nobody else on the team can."""
    from apps.api import admin

    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = _open(conn, user_id)
        if row["removed_by"] == staff["id"] and not _alone(conn, staff["id"]):
            raise AppealError("not_yours", "You closed this account, so someone else decides.", 403)
        conn.execute("UPDATE account_appeals SET status = ?, decided_by = ?, decided_at = ? WHERE id = ?",
                     ("accepted" if accept else "refused", staff["id"], _now(now), row["id"]))
    selfie_file(user_id).unlink(missing_ok=True)
    admin.log_audit(f"account_appeal_{'accepted' if accept else 'refused'}", actor_id=staff["id"], actor_email=staff["email"],
                    target_type="account_appeal", target_id=row["id"], details={"email": insights._mask(row["email"])}, ip=ip, db_path=db_path)
    if accept:
        return privacy.keep(user_id, staff, ip=ip, db_path=db_path)
    return {"status": "refused", "email_sent": mailer.send_notice("appeal_refused", row["email"])}
