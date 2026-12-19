"""Admin > Requests (build queue item 8): account recovery and reported nicknames.

Account recovery hands an account to another email address, so it's the most dangerous thing staff can
do here. What protects the real owner: their address is emailed when the request arrives
(accounts.send_recovery_notice); a request waits 24 hours unless staff choose to approve it early (that's in the audit log); and if a code sent to
that address is used after the request, someone can still read it, so the request can't be approved.
Staff never see health answers, and the old email is masked.
"""

from contextlib import closing
from datetime import datetime
import json
import logging
from pathlib import Path
import secrets
import sqlite3
import time
from typing import Any, Dict, List, Optional

from apps.api import accounts, insights, leaderboard, mailer, profiles

logger = logging.getLogger(__name__)

WAIT_SECONDS = 24 * 3600
# Never matches a password: after a recovery the only way in is a new password, set with a code sent
# to the new address. That also proves the new address is right.
PASSWORD_AFTER_RECOVERY = "!recovered"


class DeskError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


# ------------------------------------------------------------------ account recovery

def _last_workout(conn: sqlite3.Connection, user_id: str) -> Optional[str]:
    """The day only, as the design shows it: never what they did or how they felt."""
    saved = conn.execute(
        "SELECT value FROM user_state WHERE user_id = ? AND key = ?", (user_id, leaderboard.ACTIVITY_KEY)
    ).fetchone()
    days = [d for d in (insights._read(saved["value"]).get("done") or []) if isinstance(d, str)] if saved else []
    event = conn.execute(
        "SELECT MAX(local_date) FROM events WHERE user_id = ? AND kind = 'workout_done'", (user_id,)
    ).fetchone()[0]
    return max([*days, *([event] if event else [])], default=None)


def _used_since(conn: sqlite3.Connection, user_id: str, since: int) -> bool:
    """Signed in, or saved something, after the request: the owner may still have the account."""
    return conn.execute(
        """SELECT EXISTS (SELECT 1 FROM refresh_tokens WHERE user_id = ? AND MAX(created_at, last_used_at) > ?)
               OR EXISTS (SELECT 1 FROM user_state WHERE user_id = ? AND updated_at > ?)""",
        (user_id, since, user_id, since),
    ).fetchone()[0] == 1


def _account(conn: sqlite3.Connection, email: str) -> Optional[sqlite3.Row]:
    return conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()


def recovery_requests(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    accounts.init_db(db_path)
    out = []
    with closing(accounts.connect(db_path)) as conn:
        for row in conn.execute("SELECT * FROM recovery_requests WHERE status = 'pending' ORDER BY created_at LIMIT 100"):
            user = _account(conn, row["old_email"])
            account = None
            if user:
                names = {user["nickname"].strip().casefold()}
                board = conn.execute("SELECT nickname FROM leaderboard_members WHERE user_id = ?", (user["id"],)).fetchone()
                if board and board["nickname"]:
                    names.add(board["nickname"].strip().casefold())
                account = {
                    "nickname_matches": row["nickname"].strip().casefold() in names,
                    "joined": user["created_at"],
                    "last_workout": _last_workout(conn, user["id"]),
                    "used_since": _used_since(conn, user["id"], row["created_at"]),
                    "has_backup_email": bool(user["backup_email"] and user["backup_email_verified"]),
                }
            out.append({
                "id": row["id"],
                "old_email": insights._mask(row["old_email"]),
                "new_email": row["new_email"],
                "nickname": row["nickname"],
                "details": row["details"],
                "asked_at": row["created_at"],
                "owner_told": bool(row["owner_told"]),
                "account": account,
                "blocked": _why_not(conn, row, user, _now(now)),
            })
    return out


def _why_not(conn: sqlite3.Connection, row: sqlite3.Row, user: Optional[sqlite3.Row], now_s: int) -> Optional[str]:
    """Why this request can't be approved, or None."""
    if not user:
        return "no_account"
    # A day before counts too: the owner hears about only the first request in a day, so a second one
    # sent after they answered the first must be stopped as well.
    if user["email_code_used_at"] is not None and user["email_code_used_at"] >= row["created_at"] - WAIT_SECONDS:
        return "old_email_works"
    if _account(conn, row["new_email"]):
        return "new_email_taken"
    if now_s < row["created_at"] + WAIT_SECONDS:
        return "too_soon"
    return None


BLOCKED = {
    "no_account": "No account uses that email.",
    "old_email_works": "Someone used a code sent to the old email around the time of this request, so the owner can still read it.",
    "new_email_taken": "The new email already has its own account.",
    "too_soon": "Wait 24 hours after a request, so the owner has time to see our email.",
}


def decide_recovery(
    request_id: str, decision: str, staff: Dict[str, Any], ip: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None, early: bool = False,
) -> Dict[str, Any]:
    """approve, more (ask for more) or reject. Returns whether the emails went out. `early`: staff chose
    not to wait the 24 hours (owner, 18 Dec 2026). Nothing is ever approved without a person."""
    from apps.api import admin

    statuses = {"approve": "approved", "more": "more_needed", "reject": "rejected"}
    if decision not in statuses:
        raise DeskError("unknown_decision", "Choose approve, ask for more or reject.")
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")  # two people on staff can't both decide
        row = conn.execute("SELECT * FROM recovery_requests WHERE id = ?", (request_id,)).fetchone()
        if not row:
            raise DeskError("not_found", "That request isn't here any more.", 404)
        if row["status"] != "pending":
            raise DeskError("already_decided", "Someone has already answered that request.", 409)
        old, new = row["old_email"], row["new_email"]
        if decision == "approve":
            user = _account(conn, old)
            blocked = _why_not(conn, row, user, now_s)
            early = early and blocked == "too_soon"
            if blocked and not early:
                raise DeskError(blocked, BLOCKED[blocked], 409)
            conn.execute("DELETE FROM email_codes WHERE email = ?", (old,))
            conn.execute(
                """UPDATE users SET email = ?, password_hash = ?, verified = 0, backup_email = NULL, backup_email_verified = 0,
                   pending_backup_email = NULL, token_version = token_version + 1 WHERE id = ?""",
                (new, PASSWORD_AFTER_RECOVERY, user["id"]),
            )
            conn.execute("UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL", (now_s, user["id"]))
            conn.execute("DELETE FROM push_tokens WHERE user_id = ?", (user["id"],))
            for key in (accounts._login_key(old), accounts._login_key(new)):
                conn.execute("DELETE FROM login_failures WHERE email_key = ?", (key,))
                conn.execute("DELETE FROM login_locks WHERE email_key = ?", (key,))
            # Any other request about the same account is answered by this one.
            conn.execute(
                "UPDATE recovery_requests SET status = 'closed', reviewed_by = ?, reviewed_at = ? WHERE old_email = ? AND status = 'pending' AND id != ?",
                (staff["id"], now_s, old, request_id),
            )
        conn.execute(
            "UPDATE recovery_requests SET status = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?",
            (statuses[decision], staff["id"], now_s, request_id),
        )
    admin.log_audit(
        f"recovery_{statuses[decision]}", actor_id=staff["id"], actor_email=staff["email"], target_type="recovery_request",
        target_id=request_id, details={"early": True} if decision == "approve" and early else None, ip=ip, db_path=db_path,
    )
    emails = {
        "approve": [("recovery_approved_new", new), ("recovery_approved_old", old)],
        "more": [("recovery_more", new)],
        "reject": [("recovery_rejected", new)],
    }[decision]
    return {"status": statuses[decision], "email_sent": all([mailer.send_notice(kind, to) for kind, to in emails])}


# ------------------------------------------------------------------ reported nicknames

def nickname_reports(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    """Reported nicknames that are still in use, most reported first. Never who reported them."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            """SELECT m.member_id, r.target_text AS nickname, COUNT(*) AS reports, MIN(r.created_at) AS first_at,
                      m.hidden_at IS NOT NULL AS hidden
               FROM reports r JOIN leaderboard_members m ON m.user_id = r.target_user_id
               WHERE r.status = 'open' AND r.target_type = 'nickname' AND m.left_at IS NULL AND m.nickname = r.target_text
               GROUP BY m.member_id ORDER BY reports DESC, first_at LIMIT 100"""
        ).fetchall()
    return [{**dict(r), "hidden": bool(r["hidden"])} for r in rows]


def hidden_members(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            "SELECT member_id, nickname, hidden_at FROM leaderboard_members WHERE hidden_at IS NOT NULL AND left_at IS NULL ORDER BY hidden_at DESC LIMIT 100"
        ).fetchall()
    return [dict(r) for r in rows]


def decide_nickname(
    member_id: str, nickname: str, decision: str, staff: Dict[str, Any], ip: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """reset (a new neutral nickname), hide (off the boards), show (back on them) or dismiss."""
    from apps.api import admin

    if decision not in ("reset", "hide", "show", "dismiss"):
        raise DeskError("unknown_decision", "Choose reset, hide or dismiss.")
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        member = conn.execute("SELECT * FROM leaderboard_members WHERE member_id = ? AND left_at IS NULL", (member_id,)).fetchone()
        if not member or member["nickname"] != nickname:
            raise DeskError("not_found", "That person has left or changed their nickname.", 404)
        uid = member["user_id"]
        if decision == "reset":
            conn.execute(
                "UPDATE leaderboard_members SET nickname = ?, refused_nickname = ?, nickname_reset_at = ? WHERE user_id = ?",
                (f"Member {1000 + secrets.randbelow(9000)}", nickname, now_s, uid),
            )
            # The community uses the same one, also after they leave the leaderboard.
            conn.execute("UPDATE community_members SET nickname = ?, refused_nickname = ? WHERE user_id = ?",
                         (f"Member {1000 + secrets.randbelow(9000)}", nickname, uid))
        elif decision in ("hide", "show"):
            conn.execute("UPDATE leaderboard_members SET hidden_at = ? WHERE user_id = ?", (now_s if decision == "hide" else None, uid))
        if decision != "show":
            conn.execute(
                """UPDATE reports SET status = ?, handled_by = ?, handled_at = ?
                   WHERE target_user_id = ? AND target_text = ? AND target_type = 'nickname' AND status = 'open'""",
                ("kept" if decision == "dismiss" else "removed", staff["id"], now_s, uid, nickname),
            )
    insights._cache.clear()  # the dashboards show the same reports
    admin.log_audit(
        f"nickname_{decision}", actor_id=staff["id"], actor_email=staff["email"], target_type="leaderboard_member",
        target_id=member_id, details={"nickname": nickname}, ip=ip, db_path=db_path,
    )
    if decision == "reset":
        mailer.tell_person("nickname_reset", uid, db_path)


# ------------------------------------------------------------------ reported pictures and bios

def _reported(conn: sqlite3.Connection, member_id: Optional[str] = None) -> List[sqlite3.Row]:
    """Open reports about a picture or bio that is still there."""
    return conn.execute(
        """SELECT m.user_id, m.member_id, m.nickname, r.target_type AS kind, r.target_text AS text, COUNT(*) AS reports, MIN(r.created_at) AS first_at
           FROM reports r JOIN leaderboard_members m ON m.user_id = r.target_user_id JOIN profiles p ON p.user_id = r.target_user_id
           WHERE r.status = 'open' AND m.left_at IS NULL AND (? IS NULL OR m.member_id = ?)
                 AND ((r.target_type = 'picture' AND CAST(p.photo_version AS TEXT) = r.target_text) OR (r.target_type = 'bio' AND p.bio = r.target_text))
           GROUP BY m.member_id, r.target_type ORDER BY reports DESC, first_at LIMIT 100""",
        (member_id, member_id),
    ).fetchall()


def profile_reports(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    """Most reported first. Never who reported them."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        return [{"member_id": r["member_id"], "nickname": r["nickname"], "kind": r["kind"], "bio": r["text"] if r["kind"] == "bio" else None,
                 "reports": r["reports"], "first_at": r["first_at"]} for r in _reported(conn)]


def reported_picture(member_id: str, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None) -> bytes:
    """The only way staff can see a person's picture: while a report about it is open. Each look is logged."""
    from apps.api import admin

    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = next((r for r in _reported(conn, member_id) if r["kind"] == "picture"), None)
    if not row:
        raise DeskError("not_found", "There's no open report about that picture.", 404)
    admin.log_audit("reported_picture_viewed", actor_id=staff["id"], actor_email=staff["email"], target_type="leaderboard_member",
                    target_id=member_id, ip=ip, db_path=db_path)
    try:
        return profiles.photo(row["user_id"], db_path)
    except profiles.ProfileError as err:
        raise DeskError(err.code, err.message, err.status)


def decide_profile(
    member_id: str, kind: str, decision: str, staff: Dict[str, Any], ip: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """remove (the person is told, never who reported it) or dismiss."""
    from apps.api import admin

    if kind not in ("picture", "bio") or decision not in ("remove", "dismiss"):
        raise DeskError("unknown_decision", "Choose remove or dismiss.")
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = next((r for r in _reported(conn, member_id) if r["kind"] == kind), None)
        if not row:
            raise DeskError("not_found", "That report is closed, or they've changed it already.", 404)
        conn.execute(
            """UPDATE reports SET status = ?, handled_by = ?, handled_at = ?
               WHERE target_user_id = ? AND target_type = ? AND target_text = ? AND status = 'open'""",
            ("removed" if decision == "remove" else "kept", staff["id"], _now(now), row["user_id"], kind, row["text"]),
        )
    if decision == "remove":
        profiles.take_away(row["user_id"], kind, db_path)
    admin.log_audit(f"{kind}_{'removed' if decision == 'remove' else 'kept'}", actor_id=staff["id"], actor_email=staff["email"],
                    target_type="leaderboard_member", target_id=member_id, ip=ip, db_path=db_path)
    if decision == "remove":
        mailer.tell_person(f"{kind}_removed", row["user_id"], db_path)
