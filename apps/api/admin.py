from contextlib import closing
import hashlib
import hmac
import json
import logging
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

from apps.api import accounts

logger = logging.getLogger(__name__)

REAUTH_WINDOW_SECONDS = 15 * 60
INVITE_EXPIRY_SECONDS = 7 * 24 * 3600

ALL_PERMISSIONS: List[Dict[str, str]] = [
    {"key": "insights.view", "area": "Insights", "description": "See overview, people, and training dashboards (totals only)"},
    {"key": "content.edit", "area": "Content", "description": "Write and edit exercises, lessons, quizzes, and tips"},
    {"key": "content.publish", "area": "Content", "description": "Review and publish others' content edits"},
    {"key": "content.pause", "area": "Content", "description": "Pause exercises flagged by safety alerts"},
    {"key": "media.upload", "area": "Content", "description": "Upload and manage exercise images and videos"},
    {"key": "users.view", "area": "People", "description": "Search member account details (never health answers or photos)"},
    {"key": "users.recover", "area": "People", "description": "Handle account recovery requests"},
    {"key": "users.suspend", "area": "People", "description": "Suspend or restore member accounts"},
    {"key": "users.delete", "area": "People", "description": "Delete a member's account (erased after 7 days, and the person is told)"},
    {"key": "privacy.handle", "area": "People", "description": "Handle data export and account deletion requests"},
    {"key": "leaderboard.view", "area": "Leaderboard", "description": "View leaderboard standings and reports"},
    {"key": "leaderboard.moderate", "area": "Leaderboard", "description": "Hide or reset reported leaderboard nicknames"},
    {"key": "feedback.handle", "area": "Community", "description": "Review user feedback, bug reports, and safety alerts"},
    {"key": "announcements.send", "area": "Community", "description": "Write and send in-app cards or push announcements"},
    {"key": "community.moderate", "area": "Community", "description": "Moderate reported community posts, comments, and appeals"},
    {"key": "staff.invite", "area": "Team", "description": "Invite new staff members"},
    {"key": "roles.grant", "area": "Team", "description": "Grant or revoke non-admin staff roles"},
    {"key": "roles.grant_admin", "area": "Team", "description": "Grant or revoke the Admin role"},
    {"key": "roles.create", "area": "Team", "description": "Create or edit custom roles"},
    {"key": "superadmin.grant", "area": "Team", "description": "Grant or revoke Super admin"},
    {"key": "settings.points", "area": "Settings", "description": "Edit points values"},
    {"key": "settings.switches", "area": "Settings", "description": "Toggle feature switches"},
    {"key": "settings.legal", "area": "Settings", "description": "Publish terms and privacy document versions"},
    {"key": "system.view", "area": "Settings", "description": "View system health, backups, and error metrics"},
    {"key": "audit.view", "area": "Records", "description": "View the staff audit log"},
    {"key": "plans.assign", "area": "2.0", "description": "Assign plans to consenting clients (2.0)"},
    {"key": "clients.view", "area": "2.0", "description": "View consenting client progress (2.0)"},
]

ALL_PERMISSION_KEYS = {p["key"] for p in ALL_PERMISSIONS}

BUILT_IN_ROLES: List[Dict[str, Any]] = [
    {
        "id": "super_admin",
        "name": "Super admin",
        "description": "Everything, including custom roles, granting any role, and adding a backup super admin.",
        "permissions": sorted(ALL_PERMISSION_KEYS),
    },
    {
        "id": "admin",
        "name": "Admin",
        "description": "Everything except granting admin/super admin, creating roles, and system settings.",
        "permissions": sorted(
            ALL_PERMISSION_KEYS
            - {"roles.grant_admin", "roles.create", "superadmin.grant", "settings.points", "settings.switches", "settings.legal", "system.view"}
        ),
    },
    {
        "id": "content_editor",
        "name": "Content editor",
        "description": "Write and edit exercises, lessons and quizzes, and upload media. Cannot publish.",
        "permissions": ["content.edit", "media.upload"],
    },
    {
        "id": "content_reviewer",
        "name": "Content reviewer",
        "description": "Check and publish others' edits. Can pause an exercise flagged by a safety alert.",
        "permissions": ["content.publish", "content.pause"],
    },
    {
        "id": "moderator",
        "name": "Moderator",
        "description": "Moderate leaderboard reports, community posts, and appeals.",
        "permissions": ["leaderboard.view", "leaderboard.moderate", "community.moderate"],
    },
    {
        "id": "support",
        "name": "Support",
        "description": "Account details (never health answers), recovery, data download/deletion, and feedback inbox.",
        "permissions": ["users.view", "users.recover", "privacy.handle", "feedback.handle"],
    },
    {
        "id": "communications",
        "name": "Communications",
        "description": "Write and send announcements.",
        "permissions": ["announcements.send"],
    },
    {
        "id": "viewer",
        "name": "Viewer",
        "description": "See aggregate dashboards (totals only).",
        "permissions": ["insights.view"],
    },
    {
        "id": "trainer",
        "name": "Trainer",
        "description": "Assign plans to consenting clients and see what they chose to share (2.0).",
        "permissions": ["plans.assign", "clients.view"],
    },
]


class AdminError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status


def _hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def ensure_built_in_roles(db_path: Optional[Path] = None) -> None:
    accounts.init_db(db_path)
    now = int(time.time())
    with closing(accounts.connect(db_path)) as conn, conn:
        for role in BUILT_IN_ROLES:
            conn.execute(
                """
                INSERT INTO roles (id, name, description, built_in, created_at)
                VALUES (?, ?, ?, 1, ?)
                ON CONFLICT(id) DO UPDATE SET name = excluded.name, description = excluded.description, built_in = 1
                """,
                (role["id"], role["name"], role["description"], now),
            )
            conn.execute("DELETE FROM role_permissions WHERE role_id = ?", (role["id"],))
            for perm in role["permissions"]:
                conn.execute(
                    "INSERT OR IGNORE INTO role_permissions (role_id, permission_key) VALUES (?, ?)",
                    (role["id"], perm),
                )


def log_audit(
    action: str,
    *,
    actor_id: Optional[str] = None,
    actor_email: Optional[str] = None,
    target_type: Optional[str] = None,
    target_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> str:
    accounts.init_db(db_path)
    row_id = f"aud_{secrets.token_hex(12)}"
    now = int(time.time())
    payload = json.dumps(details or {}, separators=(",", ":"), sort_keys=True)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """
            INSERT INTO admin_audit_log (id, actor_id, actor_email, action, target_type, target_id, details, ip, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (row_id, actor_id, actor_email, action, target_type, target_id, payload, ip, now),
        )
    return row_id


def active_super_admin_count(db_path: Optional[Path] = None) -> int:
    ensure_built_in_roles(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute(
            """
            SELECT COUNT(DISTINCT s.id) AS cnt
            FROM staff s
            JOIN staff_roles sr ON sr.staff_id = s.id
            WHERE s.status = 'active' AND sr.role_id = 'super_admin'
            """
        ).fetchone()
        return int(row["cnt"]) if row else 0


def get_staff_profile(staff_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    ensure_built_in_roles(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM staff WHERE id = ?", (staff_id,)).fetchone()
        if not row:
            return None
        role_rows = conn.execute(
            """
            SELECT r.id, r.name, r.description, r.built_in
            FROM roles r
            JOIN staff_roles sr ON sr.role_id = r.id
            WHERE sr.staff_id = ?
            ORDER BY r.built_in DESC, r.name ASC
            """,
            (staff_id,),
        ).fetchall()
        perm_rows = conn.execute(
            """
            SELECT DISTINCT rp.permission_key
            FROM role_permissions rp
            JOIN staff_roles sr ON sr.role_id = rp.role_id
            WHERE sr.staff_id = ?
            ORDER BY rp.permission_key ASC
            """,
            (staff_id,),
        ).fetchall()
    return {
        "id": row["id"],
        "email": row["email"],
        "name": row["name"],
        "status": row["status"],
        "created_at": row["created_at"],
        "last_login_at": row["last_login_at"],
        "roles": [
            {"id": r["id"], "name": r["name"], "description": r["description"], "built_in": bool(r["built_in"])}
            for r in role_rows
        ],
        "permissions": [p["permission_key"] for p in perm_rows],
    }


def bootstrap_super_admin(
    email: str,
    name: str,
    password: str,
    *,
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    if active_super_admin_count(db_path) > 0:
        raise AdminError("already_bootstrapped", "A super admin already exists. Sign in instead.", 409)
    try:
        norm_email = accounts.normalize_email(email)
    except accounts.AccountError:
        raise AdminError("invalid_email", "Enter a valid email address.", 400)
    if not accounts.password_meets_rule(password):
        raise AdminError(
            "weak_password",
            "Password must be at least 8 characters, with a letter, a number and a symbol.",
            400,
        )
    clean_name = (name or "").strip()[:80] or norm_email.split("@")[0]
    now = int(time.time())
    staff_id = f"stf_{secrets.token_hex(12)}"
    pw_hash = accounts.hash_password(password)
    with closing(accounts.connect(db_path)) as conn, conn:
        if conn.execute("SELECT 1 FROM staff WHERE email = ?", (norm_email,)).fetchone():
            raise AdminError("email_taken", "A staff account with that email already exists.", 409)
        conn.execute(
            """
            INSERT INTO staff (id, email, name, password_hash, status, created_at, last_login_at)
            VALUES (?, ?, ?, ?, 'active', ?, ?)
            """,
            (staff_id, norm_email, clean_name, pw_hash, now, now),
        )
        conn.execute(
            "INSERT INTO staff_roles (staff_id, role_id, granted_by, granted_at) VALUES (?, 'super_admin', ?, ?)",
            (staff_id, staff_id, now),
        )
    log_audit(
        "super_admin_bootstrapped",
        actor_id=staff_id,
        actor_email=norm_email,
        target_type="staff",
        target_id=staff_id,
        details={"role": "super_admin"},
        ip=ip,
        db_path=db_path,
    )
    return get_staff_profile(staff_id, db_path)


def _issue_staff_code(conn: sqlite3.Connection, email: str, now_ts: int, purpose: str = "staff_login") -> str:
    recent = conn.execute(
        "SELECT COUNT(*) FROM staff_codes WHERE email = ? AND created_at >= ?",
        (email, now_ts - 3600),
    ).fetchone()[0]
    if recent >= accounts.MAX_CODES_PER_HOUR:
        raise AdminError("too_many_codes", "Too many codes requested. Try again later.", 429)
    conn.execute(
        "UPDATE staff_codes SET consumed = 1 WHERE email = ? AND purpose = ? AND consumed = 0",
        (email, purpose),
    )
    code = f"{secrets.randbelow(1000000):06d}"
    conn.execute(
        """
        INSERT INTO staff_codes (id, email, purpose, code_hash, created_at, expires_at, attempts, consumed)
        VALUES (?, ?, ?, ?, ?, ?, 0, 0)
        """,
        (
            secrets.token_hex(12),
            email,
            purpose,
            accounts.hash_code(f"staff:{email}", code),
            now_ts,
            now_ts + accounts.CODE_EXPIRY_SECONDS,
        ),
    )
    return code



def _check_staff_lock(conn: sqlite3.Connection, lock_key: str, now_ts: int) -> None:
    lock = conn.execute("SELECT locked_until FROM login_locks WHERE email_key = ?", (lock_key,)).fetchone()
    if lock and int(lock["locked_until"]) > now_ts:
        raise AdminError("account_locked", "Too many failed attempts. Try again in 15 minutes.", 429)


def _record_staff_failure(conn: sqlite3.Connection, lock_key: str, now_ts: int) -> None:
    conn.execute("INSERT INTO login_failures (email_key, failed_at) VALUES (?, ?)", (lock_key, now_ts))
    cutoff = now_ts - 900
    conn.execute("DELETE FROM login_failures WHERE email_key = ? AND failed_at < ?", (lock_key, cutoff))
    cnt = conn.execute("SELECT COUNT(*) FROM login_failures WHERE email_key = ?", (lock_key,)).fetchone()[0]
    if cnt >= 5:
        conn.execute(
            "INSERT OR REPLACE INTO login_locks (email_key, locked_until) VALUES (?, ?)",
            (lock_key, now_ts + 900),
        )


def _count_staff_failure(lock_key: str, now_ts: int, db_path: Optional[Path]) -> None:
    with closing(accounts.connect(db_path)) as conn, conn:
        _record_staff_failure(conn, lock_key, now_ts)


def token_version(staff_id: str, db_path: Optional[Path] = None) -> int:
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT token_version FROM staff WHERE id = ?", (staff_id,)).fetchone()
    return int(row["token_version"]) if row else -1


def end_sessions(staff_id: str, db_path: Optional[Path] = None) -> None:
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("UPDATE staff SET token_version = token_version + 1 WHERE id = ?", (staff_id,))


def _permissions_of(conn: sqlite3.Connection, role_ids: Iterable[str]) -> set:
    return {
        r["permission_key"] for role_id in role_ids
        for r in conn.execute("SELECT permission_key FROM role_permissions WHERE role_id = ?", (role_id,))
    }


def _refuse_more_than_own(actor: Dict[str, Any], permissions: Iterable[str]) -> None:
    """Nobody can hand out, or take away, power they don't have themselves. Without this an Admin could
    give themselves a custom role that holds the Super admin's permissions (19 Dec 2026)."""
    if set(permissions) - set(actor.get("permissions", [])):
        raise AdminError("forbidden", "That includes permissions you don't have yourself.", 403)


def start_staff_login(
    email: str,
    password: str,
    *,
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Tuple[Dict[str, Any], Optional[str], bool]:
    ensure_built_in_roles(db_path)
    try:
        norm_email = accounts.normalize_email(email)
    except accounts.AccountError:
        raise AdminError("invalid_credentials", "Email or password is incorrect.", 401)

    now_ts = int(time.time())
    lock_key = f"staff:{norm_email}"
    with closing(accounts.connect(db_path)) as conn, conn:
        _check_staff_lock(conn, lock_key, now_ts)
        row = conn.execute("SELECT * FROM staff WHERE email = ?", (norm_email,)).fetchone()
    # A wrong email takes as long as a wrong password, so nobody can find out who is on staff.
    active = row is not None and row["status"] == "active"
    right = accounts.check_password(password, row["password_hash"] if active else accounts._DUMMY_PASSWORD_HASH) and active
    if not right:
        # Saved in its own step: raising inside "with conn" undoes it. Until 19 Dec 2026 it did, so wrong
        # staff passwords were never counted and the lock never closed.
        _count_staff_failure(lock_key, now_ts, db_path)
        raise AdminError("invalid_credentials", "Email or password is incorrect.", 401)
    with closing(accounts.connect(db_path)) as conn, conn:
        code = _issue_staff_code(conn, norm_email, now_ts, purpose="staff_login")
        staff_info = {"id": row["id"], "email": row["email"], "name": row["name"]}

    sent = accounts.deliver_code(norm_email, code, purpose="verify_email")
    log_audit(
        "staff_login_step1",
        actor_id=staff_info["id"],
        actor_email=norm_email,
        target_type="staff",
        target_id=staff_info["id"],
        details={"email_sent": sent},
        ip=ip,
        db_path=db_path,
    )
    return staff_info, (code if accounts.dev_codes_enabled() else None), sent


def verify_staff_login_code(
    email: str,
    code: str,
    *,
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    try:
        norm_email = accounts.normalize_email(email)
    except accounts.AccountError:
        raise AdminError("invalid_code", "That verification code is invalid or expired.", 400)
    digits = "".join(ch for ch in (code or "") if ch.isdigit())
    if len(digits) != 6:
        raise AdminError("invalid_code", "Enter the 6-digit code.", 400)

    now_ts = int(time.time())
    invalid_reason: Optional[str] = None
    staff_id: Optional[str] = None

    with closing(accounts.connect(db_path)) as conn, conn:
        staff = conn.execute("SELECT * FROM staff WHERE email = ?", (norm_email,)).fetchone()
        if not staff or staff["status"] != "active":
            invalid_reason = "invalid_code"
        else:
            staff_id = staff["id"]
            rows = conn.execute(
                """
                SELECT * FROM staff_codes
                WHERE email = ? AND purpose = 'staff_login' AND consumed = 0
                ORDER BY created_at DESC LIMIT 1
                """,
                (norm_email,),
            ).fetchall()
            if not rows:
                invalid_reason = "invalid_code"
            else:
                rec = rows[0]
                if rec["expires_at"] < now_ts:
                    conn.execute("UPDATE staff_codes SET consumed = 1 WHERE id = ?", (rec["id"],))
                    invalid_reason = "code_expired"
                elif rec["attempts"] >= accounts.MAX_CODE_ATTEMPTS:
                    conn.execute("UPDATE staff_codes SET consumed = 1 WHERE id = ?", (rec["id"],))
                    invalid_reason = "too_many_attempts"
                elif not accounts.check_code(f"staff:{norm_email}", digits, rec["code_hash"]):
                    new_attempts = rec["attempts"] + 1
                    consumed = 1 if new_attempts >= accounts.MAX_CODE_ATTEMPTS else 0
                    conn.execute(
                        "UPDATE staff_codes SET attempts = ?, consumed = ? WHERE id = ?",
                        (new_attempts, consumed, rec["id"]),
                    )
                    invalid_reason = "too_many_attempts" if consumed else "invalid_code"
                else:
                    conn.execute("UPDATE staff_codes SET consumed = 1 WHERE id = ?", (rec["id"],))
                    conn.execute("UPDATE staff SET last_login_at = ? WHERE id = ?", (now_ts, staff_id))

    if invalid_reason:
        raise AdminError(invalid_reason, "That verification code is invalid or expired.", 400)

    log_audit(
        "staff_signed_in",
        actor_id=staff_id,
        actor_email=norm_email,
        target_type="staff",
        target_id=staff_id,
        details={},
        ip=ip,
        db_path=db_path,
    )
    return get_staff_profile(staff_id, db_path)


def verify_staff_password(staff_id: str, password: str, db_path: Optional[Path] = None) -> bool:
    """The password again, before something sensitive. Wrong ones count towards the sign-in lock, so a
    stolen open session can't be used to guess it."""
    if not password:
        return False
    now_ts = int(time.time())
    with closing(accounts.connect(db_path)) as conn:
        row = conn.execute("SELECT email, password_hash, status FROM staff WHERE id = ?", (staff_id,)).fetchone()
        if not row or row["status"] != "active":
            return False
        _check_staff_lock(conn, f"staff:{row['email']}", now_ts)
    if accounts.check_password(password, row["password_hash"]):
        return True
    _count_staff_failure(f"staff:{row['email']}", now_ts, db_path)
    return False


def list_roles(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    ensure_built_in_roles(db_path)
    with closing(accounts.connect(db_path)) as conn:
        roles = conn.execute("SELECT * FROM roles ORDER BY built_in DESC, name ASC").fetchall()
        perms = conn.execute("SELECT role_id, permission_key FROM role_permissions ORDER BY permission_key ASC").fetchall()
        counts = conn.execute(
            """
            SELECT sr.role_id, COUNT(DISTINCT s.id) AS cnt
            FROM staff_roles sr
            JOIN staff s ON s.id = sr.staff_id
            WHERE s.status = 'active'
            GROUP BY sr.role_id
            """
        ).fetchall()
    by_role: Dict[str, List[str]] = {}
    for p in perms:
        by_role.setdefault(p["role_id"], []).append(p["permission_key"])
    count_map = {c["role_id"]: int(c["cnt"]) for c in counts}
    return [
        {
            "id": r["id"],
            "name": r["name"],
            "description": r["description"],
            "built_in": bool(r["built_in"]),
            "permissions": by_role.get(r["id"], []),
            "member_count": count_map.get(r["id"], 0),
        }
        for r in roles
    ]


def save_custom_role(
    *,
    role_id: Optional[str],
    name: str,
    description: str,
    permissions: Iterable[str],
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    clean_name = (name or "").strip()[:60]
    if len(clean_name) < 2:
        raise AdminError("invalid_name", "Role name must be at least 2 characters.", 400)
    clean_desc = (description or "").strip()[:240]
    valid_perms = sorted({p for p in permissions if p in ALL_PERMISSION_KEYS})
    if not valid_perms:
        raise AdminError("no_permissions", "Pick at least one permission.", 400)
    _refuse_more_than_own(actor, valid_perms)

    now = int(time.time())
    with closing(accounts.connect(db_path)) as conn, conn:
        if role_id:
            _refuse_more_than_own(actor, _permissions_of(conn, [role_id]))
        if role_id:
            existing = conn.execute("SELECT * FROM roles WHERE id = ?", (role_id,)).fetchone()
            if not existing:
                raise AdminError("not_found", "Role not found.", 404)
            if existing["built_in"]:
                raise AdminError("built_in_locked", "Built-in roles cannot be edited.", 400)
            dup = conn.execute("SELECT 1 FROM roles WHERE LOWER(name) = LOWER(?) AND id != ?", (clean_name, role_id)).fetchone()
            if dup:
                raise AdminError("duplicate_name", "Another role already has that name.", 409)
            conn.execute("UPDATE roles SET name = ?, description = ? WHERE id = ?", (clean_name, clean_desc, role_id))
            target_id = role_id
            action = "custom_role_updated"
        else:
            dup = conn.execute("SELECT 1 FROM roles WHERE LOWER(name) = LOWER(?)", (clean_name,)).fetchone()
            if dup:
                raise AdminError("duplicate_name", "Another role already has that name.", 409)
            target_id = f"role_{secrets.token_hex(8)}"
            conn.execute(
                "INSERT INTO roles (id, name, description, built_in, created_at) VALUES (?, ?, ?, 0, ?)",
                (target_id, clean_name, clean_desc, now),
            )
            action = "custom_role_created"

        conn.execute("DELETE FROM role_permissions WHERE role_id = ?", (target_id,))
        for perm in valid_perms:
            conn.execute("INSERT INTO role_permissions (role_id, permission_key) VALUES (?, ?)", (target_id, perm))

    log_audit(
        action,
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="role",
        target_id=target_id,
        details={"name": clean_name, "permissions": valid_perms},
        ip=ip,
        db_path=db_path,
    )
    return next(r for r in list_roles(db_path) if r["id"] == target_id)


def list_team(db_path: Optional[Path] = None) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    with closing(accounts.connect(db_path)) as conn:
        staff_rows = conn.execute("SELECT * FROM staff ORDER BY created_at ASC").fetchall()
        sr_rows = conn.execute(
            """
            SELECT sr.staff_id, r.id AS role_id, r.name AS role_name
            FROM staff_roles sr
            JOIN roles r ON r.id = sr.role_id
            ORDER BY r.built_in DESC, r.name ASC
            """
        ).fetchall()
        invites = conn.execute(
            "SELECT id, email, name, role_ids, created_at, expires_at FROM staff_invites WHERE accepted_at IS NULL ORDER BY created_at DESC"
        ).fetchall()

    roles_by_staff: Dict[str, List[Dict[str, str]]] = {}
    for sr in sr_rows:
        roles_by_staff.setdefault(sr["staff_id"], []).append({"id": sr["role_id"], "name": sr["role_name"]})

    members = [
        {
            "id": s["id"],
            "email": s["email"],
            "name": s["name"],
            "status": s["status"],
            "created_at": s["created_at"],
            "last_login_at": s["last_login_at"],
            "roles": roles_by_staff.get(s["id"], []),
        }
        for s in staff_rows
    ]
    pending_invites = [
        {
            "id": inv["id"],
            "email": inv["email"],
            "name": inv["name"],
            "role_ids": json.loads(inv["role_ids"]),
            "created_at": inv["created_at"],
            "expires_at": inv["expires_at"],
        }
        for inv in invites
    ]
    return {"members": members, "pending_invites": pending_invites}


def invite_staff(
    *,
    email: str,
    name: str,
    role_ids: List[str],
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    try:
        norm_email = accounts.normalize_email(email)
    except accounts.AccountError:
        raise AdminError("invalid_email", "Enter a valid email address.", 400)
    clean_name = (name or "").strip()[:80] or norm_email.split("@")[0]
    actor_perms = set(actor.get("permissions", []))
    clean_roles = list(dict.fromkeys(r for r in role_ids if isinstance(r, str) and r.strip()))
    if not clean_roles:
        raise AdminError("no_roles", "Select at least one role.", 400)
    if "super_admin" in clean_roles and "superadmin.grant" not in actor_perms:
        raise AdminError("forbidden", "Only a super admin can grant Super admin.", 403)
    if "admin" in clean_roles and "roles.grant_admin" not in actor_perms:
        raise AdminError("forbidden", "You don't have permission to grant Admin.", 403)

    now = int(time.time())
    raw_token = secrets.token_urlsafe(24)
    invite_id = f"inv_{secrets.token_hex(10)}"

    with closing(accounts.connect(db_path)) as conn, conn:
        if conn.execute("SELECT 1 FROM staff WHERE email = ?", (norm_email,)).fetchone():
            raise AdminError("already_staff", "That email already has a staff account.", 409)
        known = {r["id"] for r in conn.execute("SELECT id FROM roles").fetchall()}
        for rid in clean_roles:
            if rid not in known:
                raise AdminError("unknown_role", f"Unknown role: {rid}", 400)
        _refuse_more_than_own(actor, _permissions_of(conn, clean_roles))
        conn.execute(
            """
            INSERT INTO staff_invites (id, email, name, role_ids, invited_by, token_hash, created_at, expires_at, accepted_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)
            """,
            (invite_id, norm_email, clean_name, json.dumps(clean_roles), actor["id"], _hash_token(raw_token), now, now + INVITE_EXPIRY_SECONDS),
        )

    log_audit(
        "staff_invited",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="staff_invite",
        target_id=invite_id,
        details={"email": norm_email, "role_ids": clean_roles},
        ip=ip,
        db_path=db_path,
    )
    return {
        "id": invite_id,
        "email": norm_email,
        "name": clean_name,
        "role_ids": clean_roles,
        "invite_token": raw_token,
        "expires_at": now + INVITE_EXPIRY_SECONDS,
    }


def accept_staff_invite(
    *,
    token: str,
    password: str,
    name: Optional[str] = None,
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    if not token or not token.strip():
        raise AdminError("invalid_invite", "Invite link is invalid or expired.", 400)
    if not accounts.password_meets_rule(password):
        raise AdminError(
            "weak_password",
            "Password must be at least 8 characters, with a letter, a number and a symbol.",
            400,
        )
    now = int(time.time())
    t_hash = _hash_token(token.strip())
    staff_id = f"stf_{secrets.token_hex(12)}"
    pw_hash = accounts.hash_password(password)

    with closing(accounts.connect(db_path)) as conn, conn:
        inv = conn.execute(
            "SELECT * FROM staff_invites WHERE token_hash = ? AND accepted_at IS NULL",
            (t_hash,),
        ).fetchone()
        inviter = conn.execute("SELECT status FROM staff WHERE id = ?", (inv["invited_by"],)).fetchone() if inv else None
        # An invite from someone who has since been removed stops working too.
        if not inv or inv["expires_at"] < now or not inviter or inviter["status"] != "active":
            raise AdminError("invalid_invite", "Invite link is invalid or expired.", 400)
        if conn.execute("SELECT 1 FROM staff WHERE email = ?", (inv["email"],)).fetchone():
            raise AdminError("already_staff", "A staff account already exists for that email.", 409)
        final_name = (name or "").strip()[:80] or inv["name"]
        role_ids = json.loads(inv["role_ids"])
        conn.execute(
            """
            INSERT INTO staff (id, email, name, password_hash, status, created_at, last_login_at)
            VALUES (?, ?, ?, ?, 'active', ?, NULL)
            """,
            (staff_id, inv["email"], final_name, pw_hash, now),
        )
        for rid in role_ids:
            conn.execute(
                "INSERT OR IGNORE INTO staff_roles (staff_id, role_id, granted_by, granted_at) VALUES (?, ?, ?, ?)",
                (staff_id, rid, inv["invited_by"], now),
            )
        conn.execute("UPDATE staff_invites SET accepted_at = ? WHERE id = ?", (now, inv["id"]))
        inv_email = inv["email"]

    log_audit(
        "staff_invite_accepted",
        actor_id=staff_id,
        actor_email=inv_email,
        target_type="staff",
        target_id=staff_id,
        details={"role_ids": role_ids},
        ip=ip,
        db_path=db_path,
    )
    return get_staff_profile(staff_id, db_path)


def set_staff_roles(
    *,
    target_staff_id: str,
    role_ids: List[str],
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    ensure_built_in_roles(db_path)
    actor_perms = set(actor.get("permissions", []))
    new_roles = set(r for r in role_ids if isinstance(r, str) and r.strip())
    if not new_roles:
        raise AdminError("no_roles", "A staff member must keep at least one role.", 400)

    with closing(accounts.connect(db_path)) as conn, conn:
        target = conn.execute("SELECT * FROM staff WHERE id = ?", (target_staff_id,)).fetchone()
        if not target:
            raise AdminError("not_found", "Staff member not found.", 404)
        known = {r["id"] for r in conn.execute("SELECT id FROM roles").fetchall()}
        for rid in new_roles:
            if rid not in known:
                raise AdminError("unknown_role", f"Unknown role: {rid}", 400)
        old_roles = {
            r["role_id"]
            for r in conn.execute("SELECT role_id FROM staff_roles WHERE staff_id = ?", (target_staff_id,)).fetchall()
        }
        changed = old_roles ^ new_roles
        if "super_admin" in changed and "superadmin.grant" not in actor_perms:
            raise AdminError("forbidden", "Only a super admin can grant or remove Super admin.", 403)
        if "admin" in changed and "roles.grant_admin" not in actor_perms:
            raise AdminError("forbidden", "You don't have permission to grant or remove Admin.", 403)
        _refuse_more_than_own(actor, _permissions_of(conn, changed))

        if "super_admin" in old_roles and "super_admin" not in new_roles:
            other_supers = conn.execute(
                """
                SELECT COUNT(DISTINCT s.id) AS cnt
                FROM staff s
                JOIN staff_roles sr ON sr.staff_id = s.id
                WHERE s.status = 'active' AND sr.role_id = 'super_admin' AND s.id != ?
                """,
                (target_staff_id,),
            ).fetchone()["cnt"]
            if int(other_supers) == 0:
                raise AdminError("last_super_admin", "The last super admin cannot be removed.", 400)

        now = int(time.time())
        conn.execute("DELETE FROM staff_roles WHERE staff_id = ?", (target_staff_id,))
        for rid in sorted(new_roles):
            conn.execute(
                "INSERT INTO staff_roles (staff_id, role_id, granted_by, granted_at) VALUES (?, ?, ?, ?)",
                (target_staff_id, rid, actor["id"], now),
            )
        target_email = target["email"]

    log_audit(
        "staff_roles_updated",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="staff",
        target_id=target_staff_id,
        details={"target_email": target_email, "before": sorted(old_roles), "after": sorted(new_roles)},
        ip=ip,
        db_path=db_path,
    )
    return get_staff_profile(target_staff_id, db_path)


def set_staff_status(
    *,
    target_staff_id: str,
    status: str,
    actor: Dict[str, Any],
    ip: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    if status not in ("active", "disabled"):
        raise AdminError("invalid_status", "Status must be active or disabled.", 400)
    with closing(accounts.connect(db_path)) as conn, conn:
        target = conn.execute("SELECT * FROM staff WHERE id = ?", (target_staff_id,)).fetchone()
        if not target:
            raise AdminError("not_found", "Staff member not found.", 404)
        held = [r["role_id"] for r in conn.execute("SELECT role_id FROM staff_roles WHERE staff_id = ?", (target_staff_id,))]
        _refuse_more_than_own(actor, _permissions_of(conn, held))
        if status == "disabled":
            is_super = conn.execute(
                "SELECT 1 FROM staff_roles WHERE staff_id = ? AND role_id = 'super_admin'",
                (target_staff_id,),
            ).fetchone()
            if is_super:
                other_supers = conn.execute(
                    """
                    SELECT COUNT(DISTINCT s.id) AS cnt
                    FROM staff s
                    JOIN staff_roles sr ON sr.staff_id = s.id
                    WHERE s.status = 'active' AND sr.role_id = 'super_admin' AND s.id != ?
                    """,
                    (target_staff_id,),
                ).fetchone()["cnt"]
                if int(other_supers) == 0:
                    raise AdminError("last_super_admin", "The last super admin cannot be disabled.", 400)
        conn.execute("UPDATE staff SET status = ?, token_version = token_version + 1 WHERE id = ?", (status, target_staff_id))
        target_email = target["email"]

    log_audit(
        "staff_status_changed",
        actor_id=actor["id"],
        actor_email=actor["email"],
        target_type="staff",
        target_id=target_staff_id,
        details={"target_email": target_email, "status": status},
        ip=ip,
        db_path=db_path,
    )
    return get_staff_profile(target_staff_id, db_path)


def list_audit_log(limit: int = 100, db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    accounts.init_db(db_path)
    safe_limit = max(1, min(int(limit or 100), 500))
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            """
            SELECT id, actor_id, actor_email, action, target_type, target_id, details, ip, created_at
            FROM admin_audit_log
            ORDER BY created_at DESC, rowid DESC
            LIMIT ?
            """,
            (safe_limit,),
        ).fetchall()
    return [
        {
            "id": r["id"],
            "actor_id": r["actor_id"],
            "actor_email": r["actor_email"],
            "action": r["action"],
            "target_type": r["target_type"],
            "target_id": r["target_id"],
            "details": json.loads(r["details"]),
            "ip": r["ip"],
            "created_at": r["created_at"],
        }
        for r in rows
    ]
