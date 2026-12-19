import base64
import bcrypt
from contextlib import closing
import hashlib
import json
import logging
import os
import re
import secrets
import sqlite3
import time
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from apps.api import anon_store, migrate

logger = logging.getLogger(__name__)

ROOT_DIR = Path(__file__).resolve().parents[2]
CODE_EXPIRY_SECONDS = 20 * 60
MAX_CODE_ATTEMPTS = 5
MAX_CODES_PER_HOUR = 5
# Wrong-password limit for each email (welcome spec 11.15): 10 wrong passwords within 15 minutes stop
# sign-in for that email for 15 minutes, even with the right password. It works the same for emails
# with and without an account, so it can't be used to find out who has one.
MAX_LOGIN_FAILURES = 10
LOGIN_FAILURE_WINDOW_SECONDS = 15 * 60
LOGIN_LOCK_SECONDS = 15 * 60
PASSWORD_MIN_LENGTH = 8
# Password rule for new passwords (owner, 10 Dec 2026): at least 8 characters, with at least one letter,
# one number and one symbol "like - . |" (anything that isn't a letter, a number or a space). Signing in
# doesn't check it, so passwords made before the rule still work.
#
# bcrypt only reads 72 bytes and bcrypt 5 refuses longer passwords (found 9 Dec 2026: a long sign-up
# password made the server fail). The owner wants no maximum, so new passwords are first turned into a
# fixed 44-character SHA-256 digest (base64) and that is bcrypt-hashed; the stored hash starts with
# PREHASH_PREFIX. Hashes made before 10 Dec 2026 are plain bcrypt and are still checked as before.
PREHASH_PREFIX = "$bcrypt-sha256$"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class AccountError(Exception):
    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def default_db_path() -> Path:
    override = os.environ.get("WORKOUT_APP_DB_PATH")
    return Path(override) if override else ROOT_DIR / "apps" / "api" / "data" / "workout.sqlite3"


def dev_codes_enabled() -> bool:
    enabled = os.environ.get("WORKOUT_APP_DEV_CODES", "false").strip().lower() == "true"
    environment = os.environ.get("WORKOUT_APP_ENV", "development").strip().lower()
    return enabled and environment != "production"


def connect(db_path: Optional[Path] = None) -> sqlite3.Connection:
    path = Path(db_path) if db_path else default_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 5000")
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = NORMAL")
    return conn


def make_private(db_path: Optional[Path] = None) -> None:
    """The database holds health answers: only the account the server runs as may open it."""
    database = Path(db_path) if db_path else default_db_path()
    for file in (database, Path(f"{database}-wal"), Path(f"{database}-shm")):
        try:
            file.chmod(0o600)
        except OSError:
            pass  # not made yet, or a disk without permissions


def init_db(db_path: Optional[Path] = None) -> None:
    with closing(connect(db_path)) as conn, conn:
        migrate.run_migrations(conn)


def normalize_email(email: str) -> str:
    value = (email or "").strip().lower()
    if len(value) > 254 or not EMAIL_RE.match(value):
        raise AccountError("invalid_email")
    return value


def password_meets_rule(password: str) -> bool:
    """At least 8 characters, with a letter, a number and a symbol (not a letter, number or space)."""
    password = password or ""
    return (
        len(password) >= PASSWORD_MIN_LENGTH
        and any(ch.isalpha() for ch in password)
        and any(ch.isdecimal() for ch in password)
        # The app checks the same way (utils/auth.ts: \p{L}, \p{Nd}, \s).
        and any(not ch.isalpha() and not ch.isdecimal() and not ch.isspace() for ch in password)
    )


def _prehash(password: str) -> bytes:
    # 44 ASCII bytes whatever the password's length, well under bcrypt's 72.
    return base64.b64encode(hashlib.sha256(password.encode("utf-8")).digest())


def hash_password(password: str) -> str:
    if not password_meets_rule(password):
        raise AccountError("weak_password")
    return PREHASH_PREFIX + bcrypt.hashpw(_prehash(password), bcrypt.gensalt()).decode("ascii")


# Stored for accounts made with Google: they have no password, and nothing ever matches this.
GOOGLE_PASSWORD_HASH = "!google"


def check_password(password: str, password_hash: str) -> bool:
    try:
        if password_hash.startswith(PREHASH_PREFIX):
            stored = password_hash[len(PREHASH_PREFIX):].encode("ascii")
            return bcrypt.checkpw(_prehash(password or ""), stored)
        # A hash made before 10 Dec 2026: plain bcrypt of the password.
        return bcrypt.checkpw((password or "").encode("utf-8"), password_hash.encode("ascii"))
    except (ValueError, TypeError):
        return False


def hash_code(email: str, code: str) -> str:
    return bcrypt.hashpw(f"{email}:{code}".encode("utf-8"), bcrypt.gensalt()).decode("ascii")


def check_code(email: str, code: str, code_hash: str) -> bool:
    try:
        return bcrypt.checkpw(f"{email}:{code}".encode("utf-8"), code_hash.encode("ascii"))
    except (ValueError, TypeError):
        return False


def age_on_date_of_birth(value: str, today: Optional[date] = None) -> int:
    try:
        born = date.fromisoformat(value)
    except (TypeError, ValueError):
        raise AccountError("invalid_date_of_birth")
    now = today or datetime.now(timezone.utc).date()
    if born > now:
        raise AccountError("invalid_date_of_birth")
    return now.year - born.year - ((now.month, now.day) < (born.month, born.day))


def _auto_unlock_adult_sync(conn: sqlite3.Connection, row: sqlite3.Row, now: Optional[datetime] = None) -> sqlite3.Row:
    """Owner decision (17 Dec 2026): when a teen turns 18 based on stored date_of_birth,
    cloud sync unlocks automatically."""
    sync_val = row["sync_allowed"] if "sync_allowed" in row.keys() else 1
    if int(sync_val) == 0:
        try:
            age = age_on_date_of_birth(row["date_of_birth"], now.date() if now else None)
        except AccountError:
            age = 0
        if age >= 18:
            conn.execute("UPDATE users SET sync_allowed = 1 WHERE id = ?", (row["id"],))
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone()
            if updated:
                return updated
    return row


def public_user(row: sqlite3.Row) -> Dict[str, Any]:
    keys = row.keys()
    sync_val = row["sync_allowed"] if "sync_allowed" in keys else 1
    backup_email = row["backup_email"] if "backup_email" in keys else None
    backup_verified = bool(row["backup_email_verified"]) if "backup_email_verified" in keys else False
    return {
        "id": row["id"],
        "email": row["email"],
        "nickname": row["nickname"],
        "date_of_birth": row["date_of_birth"],
        "verified": bool(row["verified"]),
        "sync_allowed": bool(sync_val),
        "backup_email": backup_email if backup_verified else None,
        "backup_email_verified": backup_verified,
        "has_password": row["password_hash"] != GOOGLE_PASSWORD_HASH,
        "created_at": row["created_at"],
    }


try:
    from .mailer import can_send_email, send_backup_confirm_email, send_password_reset_email, send_verification_email
except ImportError:
    from mailer import can_send_email, send_backup_confirm_email, send_password_reset_email, send_verification_email


def deliver_code(email: str, code: str, purpose: str = "verify_email") -> bool:
    """Best-effort email delivery: a mail failure must not fail registration.

    The account and the code are already saved, so the user can still ask for a
    new code with "resend". The error is logged for the server operator. Returns
    whether the email went out, so the app can say so when it didn't (10 Dec 2026:
    the Gmail sender's permission had expired and codes silently stopped).
    It is called after the database is saved, never while holding it.
    """
    try:
        if not can_send_email():
            logger.info("Email sending is off or not set up (apps/api/token.json)")
            return False
        if purpose == "reset_password":
            send_password_reset_email(email, code)
        elif purpose == "confirm_backup_email":
            send_backup_confirm_email(email, code)
        else:
            send_verification_email(email, code)
        return True
    except Exception:  # noqa: BLE001 - any mail or network error is non-fatal here
        logger.exception("Could not send the %s email", purpose)
        return False


def _issue_code(conn: sqlite3.Connection, email: str, now_ts: int, purpose: str = "verify_email") -> str:
    """Save a new 6-digit code (only its hash) and cancel older ones of the same kind.
    The caller emails it once the database is saved."""
    recent = conn.execute(
        "SELECT COUNT(*) FROM email_codes WHERE email = ? AND created_at >= ?",
        (email, now_ts - 3600),
    ).fetchone()[0]
    if recent >= MAX_CODES_PER_HOUR:
        raise AccountError("too_many_codes")
    conn.execute(
        "UPDATE email_codes SET consumed = 1 WHERE email = ? AND purpose = ? AND consumed = 0",
        (email, purpose),
    )
    code = f"{secrets.randbelow(1000000):06d}"
    conn.execute(
        """INSERT INTO email_codes (id, email, purpose, code_hash, created_at, expires_at, attempts, consumed)
           VALUES (?, ?, ?, ?, ?, ?, 0, 0)""",
        (secrets.token_hex(12), email, purpose, hash_code(email, code), now_ts, now_ts + CODE_EXPIRY_SECONDS),
    )
    return code


def register_user(
    email: str,
    password: str,
    nickname: str,
    date_of_birth: str,
    sync_allowed: bool = True,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Tuple[Dict[str, Any], Optional[str]]:
    user, dev_code, _sent = register_user_and_send(
        email, password, nickname, date_of_birth, sync_allowed=sync_allowed, db_path=db_path, now=now
    )
    return user, dev_code


def register_user_and_send(
    email: str,
    password: str,
    nickname: str,
    date_of_birth: str,
    sync_allowed: bool = True,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Tuple[Dict[str, Any], Optional[str], bool]:
    """Make the account, save a code and email it. Returns the user, the code when test codes
    are on (never in production), and whether the email went out."""
    init_db(db_path)
    email = normalize_email(email)
    age = age_on_date_of_birth(date_of_birth, now.date() if now else None)
    if age < 13:
        raise AccountError("too_young")
    effective_sync = 1 if (age >= 18 or bool(sync_allowed)) else 0
    password_hash = hash_password(password)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise AccountError("email_taken")
        user_id = secrets.token_hex(16)
        conn.execute(
            """INSERT INTO users (id, email, password_hash, nickname, date_of_birth, verified, sync_allowed, created_at)
               VALUES (?, ?, ?, ?, ?, 0, ?, ?)""",
            (user_id, email, password_hash, (nickname or "").strip()[:60], date_of_birth, effective_sync, now_ts),
        )
        code = _issue_code(conn, email, now_ts)
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    sent = deliver_code(email, code)
    return public_user(row), (code if dev_codes_enabled() else None), sent


def resend_code(email: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Optional[str]:
    dev_code, _sent = resend_code_and_send(email, db_path=db_path, now=now)
    return dev_code


def resend_code_and_send(
    email: str, db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> Tuple[Optional[str], bool]:
    """A fresh sign-up code for an account that isn't verified yet: (test code or None, email sent)."""
    init_db(db_path)
    email = normalize_email(email)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        row = conn.execute("SELECT verified FROM users WHERE email = ?", (email,)).fetchone()
        if not row:
            raise AccountError("unknown_email")
        if row["verified"]:
            raise AccountError("already_verified")
        code = _issue_code(conn, email, now_ts)
    sent = deliver_code(email, code)
    return (code if dev_codes_enabled() else None), sent


def verify_email(
    email: str,
    code: str,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    init_db(db_path)
    email = normalize_email(email)
    now_ts = int(now.timestamp()) if now else int(time.time())
    # "with conn" undoes every change when an error is raised inside it, so the wrong try is saved
    # first and the error raised after the block (before 9 Dec 2026 the 5-try limit never counted).
    with closing(connect(db_path)) as conn, conn:
        user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not user or user["verified"]:
            rows = []
        else:
            rows = conn.execute(
                """SELECT * FROM email_codes
                   WHERE email = ? AND purpose = 'verify_email' AND consumed = 0 AND attempts < ? AND expires_at > ?
                   ORDER BY created_at DESC""",
                (email, MAX_CODE_ATTEMPTS, now_ts),
            ).fetchall()
        for row in rows:
            if check_code(email, code or "", row["code_hash"]):
                conn.execute("UPDATE email_codes SET consumed = 1 WHERE id = ?", (row["id"],))
                conn.execute("UPDATE users SET verified = 1 WHERE email = ?", (email,))
                verified = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
                return public_user(verified)
        for row in rows:
            conn.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
    raise AccountError("invalid_code")


def request_password_reset(
    email: str, db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> Optional[str]:
    """"Forgot password?": save a reset code for the email if it has an account.

    Returns the code to email (the caller sends it after answering, so the answer takes the same
    time either way), or None when there's no account or it has had too many codes this hour.
    The app always says the same thing, so nobody can find out who has an account (spec 5.1).
    """
    init_db(db_path)
    email = normalize_email(email)
    now_ts = int(now.timestamp()) if now else int(time.time())
    try:
        with closing(connect(db_path)) as conn, conn:
            if not conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
                return None
            return _issue_code(conn, email, now_ts, purpose="reset_password")
    except AccountError as err:
        if err.code == "too_many_codes":
            logger.info("Password reset code not sent: too many codes this hour")
            return None
        raise


def reset_password(
    email: str,
    code: str,
    new_password: str,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Set a new password with a reset code. Also: the email counts as verified (the code proves
    it), the wrong-password lock is cleared, and token_version goes up by 1, which signs the
    account out everywhere else (owner, 9 Dec 2026). A wrong code counts as one of its 5 tries."""
    init_db(db_path)
    email = normalize_email(email)
    if not password_meets_rule(new_password):
        raise AccountError("weak_password")  # checked first, so a typo here doesn't use up a try
    password_hash = hash_password(new_password)
    now_ts = int(now.timestamp()) if now else int(time.time())
    key = _login_key(email)
    # Errors are raised after the block: "with conn" would undo a counted wrong try otherwise.
    with closing(connect(db_path)) as conn, conn:
        rows = conn.execute(
            """SELECT * FROM email_codes
               WHERE email = ? AND purpose = 'reset_password' AND consumed = 0 AND attempts < ? AND expires_at > ?
               ORDER BY created_at DESC""",
            (email, MAX_CODE_ATTEMPTS, now_ts),
        ).fetchall()
        for row in rows:
            if check_code(email, code or "", row["code_hash"]):
                conn.execute(
                    "UPDATE email_codes SET consumed = 1 WHERE email = ? AND purpose = 'reset_password'", (email,)
                )
                conn.execute(
                    """UPDATE users SET password_hash = ?, verified = 1, token_version = token_version + 1,
                       email_code_used_at = ? WHERE email = ?""",
                    (password_hash, now_ts, email),
                )
                # The other phones' refresh tokens too, or they could sign themselves back in.
                conn.execute(
                    """UPDATE refresh_tokens SET revoked_at = ?
                       WHERE revoked_at IS NULL AND user_id = (SELECT id FROM users WHERE email = ?)""",
                    (now_ts, email),
                )
                conn.execute("DELETE FROM login_failures WHERE email_key = ?", (key,))
                conn.execute("DELETE FROM login_locks WHERE email_key = ?", (key,))
                user = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
                return public_user(user)
        for row in rows:
            conn.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
    raise AccountError("invalid_code")


def token_version(user_id: str, db_path: Optional[Path] = None) -> Optional[int]:
    """The account's current token_version, or None when there's no such account."""
    init_db(db_path)
    with closing(connect(db_path)) as conn:
        row = conn.execute("SELECT token_version FROM users WHERE id = ?", (user_id,)).fetchone()
    return int(row["token_version"]) if row else None


# A fixed bcrypt hash to check against when an email has no account, so a sign-in takes the same
# time whether or not the account exists (no one can use the timing to learn who has an account).
_DUMMY_PASSWORD_HASH = PREHASH_PREFIX + bcrypt.hashpw(_prehash("no-account-here"), bcrypt.gensalt()).decode("ascii")


def _login_key(email: str) -> str:
    """The wrong-password counter is keyed by a hash, so typed emails of strangers aren't stored."""
    return hashlib.sha256(f"login-limit:{email}".encode("utf-8")).hexdigest()


def login(
    email: str,
    password: str,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Check an email and password.

    A wrong email or a wrong password gives the same answer, so nobody can find out who has an
    account. Only someone with the right password learns that the email isn't verified yet
    ("email_not_verified"), so the app can take them to the 6-digit code step (welcome spec 4.2).
    After MAX_LOGIN_FAILURES wrong passwords the email is locked ("too_many_attempts").
    """
    init_db(db_path)
    email = normalize_email(email)
    now_ts = int(now.timestamp()) if now else int(time.time())
    key = _login_key(email)
    # Errors are raised outside the "with conn" blocks, which would undo a saved wrong try. The slow
    # password check runs between the two short blocks so other sign-ins don't wait on it.
    with closing(connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM login_failures WHERE failed_at <= ?", (now_ts - LOGIN_FAILURE_WINDOW_SECONDS,))
        conn.execute("DELETE FROM login_locks WHERE locked_until <= ?", (now_ts,))
        locked = conn.execute("SELECT 1 FROM login_locks WHERE email_key = ?", (key,)).fetchone() is not None
        row = None if locked else conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if locked:
        raise AccountError("too_many_attempts")  # no password check while locked, right or wrong

    if row:
        password_ok = check_password(password or "", row["password_hash"])
    else:
        check_password(password or "", _DUMMY_PASSWORD_HASH)
        password_ok = False

    with closing(connect(db_path)) as conn, conn:
        if password_ok:
            conn.execute("DELETE FROM login_failures WHERE email_key = ?", (key,))
            outcome = None if row["verified"] else "email_not_verified"
        else:
            conn.execute("INSERT INTO login_failures (email_key, failed_at) VALUES (?, ?)", (key, now_ts))
            failures = conn.execute("SELECT COUNT(*) FROM login_failures WHERE email_key = ?", (key,)).fetchone()[0]
            if failures >= MAX_LOGIN_FAILURES:
                conn.execute(
                    "INSERT OR REPLACE INTO login_locks (email_key, locked_until) VALUES (?, ?)",
                    (key, now_ts + LOGIN_LOCK_SECONDS),
                )
                conn.execute("DELETE FROM login_failures WHERE email_key = ?", (key,))
                outcome = "too_many_attempts"  # said on the 10th, so nobody keeps typing
            else:
                outcome = "invalid_credentials"
    if outcome:
        raise AccountError(outcome)
    with closing(connect(db_path)) as conn, conn:
        fresh = conn.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone()
        row = _auto_unlock_adult_sync(conn, fresh or row, now=now)
    return public_user(row)


def get_user(user_id: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with closing(connect(db_path)) as conn, conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            return None
        row = _auto_unlock_adult_sync(conn, row)
        return public_user(row)


def get_user_state(user_id: str, db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Return every stored key for one account as a plain dict.

    Values are stored as JSON text so any shape the app saves (objects, arrays,
    numbers) round-trips unchanged. A corrupt row is skipped rather than
    breaking the whole account's restore."""
    init_db(db_path)
    with closing(connect(db_path)) as conn:
        rows = conn.execute(
            "SELECT key, value FROM user_state WHERE user_id = ?", (user_id,)
        ).fetchall()
    state: Dict[str, Any] = {}
    for row in rows:
        try:
            state[row["key"]] = json.loads(row["value"])
        except (TypeError, ValueError):
            logging.warning("Skipping unreadable user_state row for user %s", user_id)
    return state


# One account can't fill the server's disk: a busy year of use is far below this.
MAX_STATE_KEYS = 300
MAX_STATE_BYTES = 8_000_000
MAX_STATE_KEY_LENGTH = 120


def put_user_state(
    user_id: str,
    items: Dict[str, Any],
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> int:
    """Upsert one or more key/value pairs for an account. Returns how many were saved."""
    if not isinstance(items, dict):
        raise AccountError("invalid_state")
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    saved = 0
    with closing(connect(db_path)) as conn, conn:
        for key, value in items.items():
            if not isinstance(key, str) or not key or len(key) > MAX_STATE_KEY_LENGTH:
                raise AccountError("invalid_state_key")
            payload = json.dumps(value, ensure_ascii=False)
            conn.execute(
                """INSERT INTO user_state (user_id, key, value, updated_at)
                   VALUES (?, ?, ?, ?)
                   ON CONFLICT(user_id, key)
                   DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at""",
                (user_id, key, payload, now_ts),
            )
            saved += 1
        keys, size = conn.execute("SELECT COUNT(*), COALESCE(SUM(LENGTH(CAST(value AS BLOB))), 0) FROM user_state WHERE user_id = ?", (user_id,)).fetchone()
        if keys > MAX_STATE_KEYS or size > MAX_STATE_BYTES:
            raise AccountError("state_full")  # nothing from this save is kept
    return saved


def get_user_by_email(email: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    norm = normalize_email(email)
    with closing(connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (norm,)).fetchone()
        return public_user(row) if row else None


def create_google_user(
    email: str,
    nickname: str,
    date_of_birth: str,
    sync_allowed: bool = True,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Create a verified account signed in via Google with an unusable password hash (!google)."""
    init_db(db_path)
    norm = normalize_email(email)
    age = age_on_date_of_birth(date_of_birth, now.date() if now else None)
    if age < 13:
        raise AccountError("too_young")
    effective_sync = 1 if (age >= 18 or bool(sync_allowed)) else 0
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        taken = conn.execute("SELECT id, verified FROM users WHERE email = ?", (norm,)).fetchone()
        if taken and taken["verified"]:
            raise AccountError("email_taken")
        if taken:
            # Made with this address but never confirmed, so nobody has ever been inside it. Whoever made
            # it knows its password, so it goes, and the owner Google vouched for gets a new one.
            conn.execute("DELETE FROM email_codes WHERE email = ?", (norm,))
            conn.execute("DELETE FROM users WHERE id = ?", (taken["id"],))
        user_id = secrets.token_hex(16)
        conn.execute(
            """INSERT INTO users (id, email, password_hash, nickname, date_of_birth, verified, sync_allowed, created_at)
               VALUES (?, ?, ?, ?, ?, 1, ?, ?)""",
            (user_id, norm, GOOGLE_PASSWORD_HASH, (nickname or "").strip()[:60], date_of_birth, effective_sync, now_ts),
        )
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return public_user(row)


ALLOWED_EVENT_KINDS = {"checkin", "workout_done", "points"}


def record_event(
    user_id: str,
    kind: str,
    payload: Dict[str, Any],
    *,
    event_id: Optional[str] = None,
    local_date: Optional[str] = None,
    occurred_at: Optional[int] = None,
    db_path: Optional[Path] = None,
) -> Tuple[str, bool]:
    """Persist an activity event idempotently. Returns (event_id, inserted)."""
    if kind not in ALLOWED_EVENT_KINDS:
        raise ValueError(f"Unsupported event kind: {kind}")
    now = int(time.time())
    occ = int(occurred_at) if occurred_at is not None else now
    if event_id and event_id.strip():
        eid = event_id.strip()[:128]
    else:
        eid = f"evt_{secrets.token_hex(16)}"
    serialized = json.dumps(payload, separators=(",", ":"), sort_keys=True)
    init_db(db_path)
    with closing(connect(db_path)) as conn, conn:
        cur = conn.execute(
            """
            INSERT OR IGNORE INTO events (id, user_id, kind, local_date, occurred_at, payload, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (eid, user_id, kind, local_date, occ, serialized, now),
        )
        if not cur.rowcount:
            # The phone picks the id. If someone else used the same one, theirs mustn't hide this one.
            if conn.execute("SELECT user_id FROM events WHERE id = ?", (eid,)).fetchone()["user_id"] != user_id:
                eid = f"{user_id}:{eid}"
                cur = conn.execute(
                    "INSERT OR IGNORE INTO events (id, user_id, kind, local_date, occurred_at, payload, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (eid, user_id, kind, local_date, occ, serialized, now),
                )
        return eid, cur.rowcount > 0


def list_user_events(
    user_id: str,
    kind: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> list[Dict[str, Any]]:
    init_db(db_path)
    with closing(connect(db_path)) as conn:
        if kind:
            rows = conn.execute(
                "SELECT id, user_id, kind, local_date, occurred_at, payload, created_at FROM events WHERE user_id = ? AND kind = ? ORDER BY occurred_at ASC, created_at ASC",
                (user_id, kind),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT id, user_id, kind, local_date, occurred_at, payload, created_at FROM events WHERE user_id = ? ORDER BY occurred_at ASC, created_at ASC",
                (user_id,),
            ).fetchall()
    out: list[Dict[str, Any]] = []
    for r in rows:
        out.append({
            "id": r["id"],
            "user_id": r["user_id"],
            "kind": r["kind"],
            "local_date": r["local_date"],
            "occurred_at": r["occurred_at"],
            "payload": json.loads(r["payload"]),
            "created_at": r["created_at"],
        })
    return out


def _import_legacy_anon_progression(conn: sqlite3.Connection) -> None:
    """One-time copy of legacy anon_store.json client progression into SQLite."""
    legacy_path = anon_store.default_store_path()
    if not legacy_path.exists():
        return
    try:
        data = anon_store.load_store(legacy_path)
    except ValueError:
        return
    now = int(time.time())
    for cid, rec in data.get("clients", {}).items():
        if not isinstance(rec, dict):
            continue
        state = rec.get("progression_state")
        if not isinstance(state, dict):
            continue
        conn.execute(
            "INSERT OR IGNORE INTO client_progression (client_id, state, updated_at) VALUES (?, ?, ?)",
            (cid, json.dumps(state, separators=(",", ":"), sort_keys=True), now),
        )


def get_progression_record(
    *,
    user_id: Optional[str] = None,
    client_id: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    init_db(db_path)
    with closing(connect(db_path)) as conn, conn:
        _import_legacy_anon_progression(conn)
        if user_id:
            row = conn.execute(
                "SELECT state FROM user_progression WHERE user_id = ?",
                (user_id,),
            ).fetchone()
            if row:
                return json.loads(row["state"])
        if client_id:
            row = conn.execute(
                "SELECT state FROM client_progression WHERE client_id = ?",
                (client_id,),
            ).fetchone()
            if row:
                return json.loads(row["state"])
    return None


def put_progression_record(
    state: Dict[str, Any],
    *,
    user_id: Optional[str] = None,
    client_id: Optional[str] = None,
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    init_db(db_path)
    now = int(time.time())
    serialized = json.dumps(state, separators=(",", ":"), sort_keys=True)
    with closing(connect(db_path)) as conn, conn:
        if user_id:
            exists = conn.execute("SELECT 1 FROM users WHERE id = ?", (user_id,)).fetchone()
            if exists:
                conn.execute(
                    """
                    INSERT INTO user_progression (user_id, state, updated_at)
                    VALUES (?, ?, ?)
                    ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at
                    """,
                    (user_id, serialized, now),
                )
        if client_id:
            conn.execute(
                """
                INSERT INTO client_progression (client_id, state, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(client_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at
                """,
                (client_id, serialized, now),
            )
    return state


REFRESH_TOKEN_EXPIRY_SECONDS = 60 * 24 * 3600  # 60 days ("Stay signed in" on that device)


# Two browser tabs can renew at the same moment; that isn't a thief.
REUSE_GRACE_SECONDS = 60


def _hash_refresh_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def issue_refresh_token(
    user_id: str,
    device_name: str = "This device",
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> str:
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    raw_token = secrets.token_urlsafe(36)
    token_hash = _hash_refresh_token(raw_token)
    clean_device = (device_name or "This device").strip()[:80] or "This device"
    with closing(connect(db_path)) as conn, conn:
        conn.execute(
            """INSERT INTO refresh_tokens (id, user_id, token_hash, device_name, created_at, expires_at, last_used_at, revoked_at, family)
               VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)""",
            (secrets.token_hex(12), user_id, token_hash, clean_device, now_ts, now_ts + REFRESH_TOKEN_EXPIRY_SECONDS, now_ts, secrets.token_hex(12)),
        )
    return raw_token


def rotate_refresh_token(
    raw_token: str,
    device_name: Optional[str] = None,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Tuple[Dict[str, Any], str]:
    """Validate and rotate a refresh token, returning (public_user, new_refresh_token)."""
    init_db(db_path)
    if not raw_token or not isinstance(raw_token, str):
        raise AccountError("invalid_refresh_token")
    now_ts = int(now.timestamp()) if now else int(time.time())
    token_hash = _hash_refresh_token(raw_token.strip())
    with closing(connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")  # the same token sent twice at once still works only once
        tok = conn.execute("SELECT * FROM refresh_tokens WHERE token_hash = ?", (token_hash,)).fetchone()
        if tok and tok["revoked_at"] is not None and now_ts - int(tok["revoked_at"]) > REUSE_GRACE_SECONDS:
            # Each token works once. Seeing an old one again means two people hold this sign-in, the owner
            # and a thief, and we can't tell which is which: it ends for both, and the owner signs in again.
            ended = conn.execute("UPDATE refresh_tokens SET revoked_at = ? WHERE family = ? AND revoked_at IS NULL", (now_ts, tok["family"])).rowcount
            if ended:
                conn.execute("UPDATE users SET token_version = token_version + 1 WHERE id = ?", (tok["user_id"],))
                logger.warning("A used renewal token came back: that sign-in was ended")
            conn.commit()
        if not tok or tok["revoked_at"] is not None or int(tok["expires_at"]) <= now_ts:
            raise AccountError("invalid_refresh_token")
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (tok["user_id"],)).fetchone()
        if not user_row:
            raise AccountError("invalid_refresh_token")
        conn.execute(
            "UPDATE refresh_tokens SET revoked_at = ?, last_used_at = ? WHERE id = ?",
            (now_ts, now_ts, tok["id"]),
        )
        new_raw = secrets.token_urlsafe(36)
        new_hash = _hash_refresh_token(new_raw)
        dev = (device_name or tok["device_name"] or "This device").strip()[:80]
        conn.execute(
            """INSERT INTO refresh_tokens (id, user_id, token_hash, device_name, created_at, expires_at, last_used_at, revoked_at, family)
               VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)""",
            (secrets.token_hex(12), user_row["id"], new_hash, dev, now_ts, now_ts + REFRESH_TOKEN_EXPIRY_SECONDS, now_ts, tok["family"]),
        )
        user_row = _auto_unlock_adult_sync(conn, user_row, now=now)
        return public_user(user_row), new_raw


def revoke_refresh_token(raw_token: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    if not raw_token:
        return
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        conn.execute(
            "UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL",
            (now_ts, _hash_refresh_token(raw_token.strip())),
        )


def revoke_all_sessions(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Sign out on all devices: bump token_version and revoke every active refresh token."""
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        conn.execute("UPDATE users SET token_version = token_version + 1 WHERE id = ?", (user_id,))
        conn.execute(
            "UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL",
            (now_ts, user_id),
        )
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise AccountError("unknown_email")
        return public_user(row)


def list_active_devices(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> list[Dict[str, Any]]:
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn:
        rows = conn.execute(
            """SELECT id, device_name, created_at, last_used_at
               FROM refresh_tokens
               WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
               ORDER BY last_used_at DESC LIMIT 10""",
            (user_id, now_ts),
        ).fetchall()
    return [dict(r) for r in rows]


def request_backup_confirm_code(
    user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> Tuple[Optional[str], bool]:
    """For an account made with Google, which has no password: email a code to its main address that
    allows adding a backup email. Returns (dev_code_or_none, email_sent)."""
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise AccountError("unknown_email")
        if row["password_hash"] != GOOGLE_PASSWORD_HASH:
            raise AccountError("wrong_password")
        code = _issue_code(conn, row["email"], now_ts, purpose="confirm_backup_email")
    sent = deliver_code(row["email"], code, purpose="confirm_backup_email")
    return (code if dev_codes_enabled() else None), sent


def _confirm_it_is_the_owner(
    user: sqlite3.Row,
    password: Optional[str],
    confirm_code: Optional[str],
    db_path: Optional[Path],
    now: Optional[datetime],
) -> None:
    """A backup email can take over the account, so being signed in isn't enough (owner, 18 Dec 2026):
    the password, or for a Google account the code sent to its main email. Wrong passwords count
    towards the same lock as signing in."""
    if user["password_hash"] != GOOGLE_PASSWORD_HASH:
        if not password:
            raise AccountError("wrong_password")
        try:
            login(user["email"], password, db_path=db_path, now=now)
        except AccountError as err:
            raise AccountError("wrong_password") if err.code == "invalid_credentials" else err
        return
    now_ts = int(now.timestamp()) if now else int(time.time())
    # The error is raised after the block: "with conn" would undo a counted wrong try otherwise.
    with closing(connect(db_path)) as conn, conn:
        row = conn.execute(
            """SELECT * FROM email_codes
               WHERE email = ? AND purpose = 'confirm_backup_email' AND consumed = 0 AND attempts < ? AND expires_at > ?
               ORDER BY created_at DESC""",
            (user["email"], MAX_CODE_ATTEMPTS, now_ts),
        ).fetchone()
        if row and confirm_code:
            if check_code(user["email"], confirm_code, row["code_hash"]):
                conn.execute("UPDATE email_codes SET consumed = 1 WHERE id = ?", (row["id"],))
                return
            conn.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
    raise AccountError("invalid_code")


def prove_owner(
    user_id: str, password: Optional[str], confirm_code: Optional[str], db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """Before something that can't be undone or that gives everything away: the password, or the code
    sent to a Google account's email."""
    init_db(db_path)
    with closing(connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        raise AccountError("unknown_email")
    _confirm_it_is_the_owner(row, password, confirm_code, db_path, now)


def change_password(
    user_id: str, new_password: str, password: Optional[str] = None, confirm_code: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Me > Account. Like a reset, it signs out every other phone. A Google account gets its first
    password this way, and can then use either."""
    init_db(db_path)
    if not password_meets_rule(new_password):
        raise AccountError("weak_password")  # first, so a typo here doesn't use up the code
    prove_owner(user_id, password, confirm_code, db_path, now)
    with closing(connect(db_path)) as conn, conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (hash_password(new_password), user_id))
        # A reset code someone asked for with the old password in mind stops working too.
        conn.execute(
            "UPDATE email_codes SET consumed = 1 WHERE purpose = 'reset_password' AND email = (SELECT email FROM users WHERE id = ?)", (user_id,)
        )
    return revoke_all_sessions(user_id, db_path, now)


def request_backup_email(
    user_id: str,
    backup_email: str,
    password: Optional[str] = None,
    confirm_code: Optional[str] = None,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Tuple[Optional[str], bool]:
    init_db(db_path)
    norm_backup = normalize_email(backup_email)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise AccountError("unknown_email")
        if row["email"] == norm_backup:
            raise AccountError("backup_same_as_primary")
        # "Resend code": this exact address was already allowed, and its last code hasn't run out.
        resend = row["pending_backup_email"] == norm_backup and conn.execute(
            "SELECT 1 FROM email_codes WHERE email = ? AND purpose = 'verify_backup_email' AND expires_at > ?",
            (row["email"], now_ts),
        ).fetchone()
    if not resend:
        _confirm_it_is_the_owner(row, password, confirm_code, db_path, now)
    with closing(connect(db_path)) as conn, conn:
        code = _issue_code(conn, row["email"], now_ts, purpose="verify_backup_email")
        # A confirmed backup email stays in use until the new one is confirmed.
        conn.execute("UPDATE users SET pending_backup_email = ? WHERE id = ?", (norm_backup, user_id))
    sent = False
    try:
        from .mailer import can_send_email, send_backup_verification_email
    except ImportError:
        from mailer import can_send_email, send_backup_verification_email
    try:
        if can_send_email():
            send_backup_verification_email(norm_backup, code)
            sent = True
    except Exception:  # noqa: BLE001
        logger.exception("Could not send backup email verification")
    return (code if dev_codes_enabled() else None), sent


def verify_backup_email(
    user_id: str,
    code: str,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    init_db(db_path)
    now_ts = int(now.timestamp()) if now else int(time.time())
    with closing(connect(db_path)) as conn, conn:
        user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not user or not user["pending_backup_email"]:
            raise AccountError("invalid_code")
        rows = conn.execute(
            """SELECT * FROM email_codes
               WHERE email = ? AND purpose = 'verify_backup_email' AND consumed = 0 AND attempts < ? AND expires_at > ?
               ORDER BY created_at DESC""",
            (user["email"], MAX_CODE_ATTEMPTS, now_ts),
        ).fetchall()
        for row in rows:
            if check_code(user["email"], code or "", row["code_hash"]):
                conn.execute("UPDATE email_codes SET consumed = 1 WHERE id = ?", (row["id"],))
                conn.execute(
                    """UPDATE users SET backup_email = pending_backup_email, backup_email_verified = 1,
                       pending_backup_email = NULL WHERE id = ?""",
                    (user_id,),
                )
                fresh = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
                return public_user(fresh)
        for row in rows:
            conn.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
    raise AccountError("invalid_code")


def request_backup_recovery(
    account_email: str,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Tuple[Optional[str], Optional[str]]:
    """Make a 6-digit recovery code for the account's verified backup email.
    Returns (code, backup_email), or (None, None) when there's nothing to send. The caller emails it
    after answering and never shows which of the two it was, so nobody can find out who has an account."""
    init_db(db_path)
    norm_email = normalize_email(account_email)
    now_ts = int(now.timestamp()) if now else int(time.time())
    try:
        with closing(connect(db_path)) as conn, conn:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (norm_email,)).fetchone()
            if not row or not row["backup_email"] or not int(row["backup_email_verified"] or 0):
                return None, None
            code = _issue_code(conn, norm_email, now_ts, purpose="backup_recovery")
            backup = row["backup_email"]
    except AccountError as err:
        if err.code == "too_many_codes":
            return None, None
        raise
    return code, backup


def complete_backup_recovery(
    account_email: str,
    code: str,
    new_password: str,
    switch_to_backup_email: bool = False,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Verify the code sent to the backup email, reset the password, revoke all prior sessions,
    and optionally promote the backup email to the primary sign-in email."""
    init_db(db_path)
    norm_email = normalize_email(account_email)
    if not password_meets_rule(new_password):
        raise AccountError("weak_password")
    password_hash = hash_password(new_password)
    now_ts = int(now.timestamp()) if now else int(time.time())
    key = _login_key(norm_email)
    with closing(connect(db_path)) as conn, conn:
        user = conn.execute("SELECT * FROM users WHERE email = ?", (norm_email,)).fetchone()
        if not user or not user["backup_email"] or not int(user["backup_email_verified"] or 0):
            raise AccountError("invalid_code")
        rows = conn.execute(
            """SELECT * FROM email_codes
               WHERE email = ? AND purpose = 'backup_recovery' AND consumed = 0 AND attempts < ? AND expires_at > ?
               ORDER BY created_at DESC""",
            (norm_email, MAX_CODE_ATTEMPTS, now_ts),
        ).fetchall()
        for row in rows:
            if check_code(norm_email, code or "", row["code_hash"]):
                conn.execute(
                    "UPDATE email_codes SET consumed = 1 WHERE email = ? AND purpose = 'backup_recovery'",
                    (norm_email,),
                )
                target_email = user["backup_email"] if switch_to_backup_email else norm_email
                if switch_to_backup_email:
                    clash = conn.execute(
                        "SELECT 1 FROM users WHERE email = ? AND id != ?",
                        (target_email, user["id"]),
                    ).fetchone()
                    if clash:
                        raise AccountError("email_taken")
                    conn.execute("DELETE FROM email_codes WHERE email = ?", (norm_email,))
                    conn.execute(
                        """UPDATE users SET email = ?, backup_email = NULL, backup_email_verified = 0,
                           pending_backup_email = NULL, password_hash = ?, verified = 1, token_version = token_version + 1
                           WHERE id = ?""",
                        (target_email, password_hash, user["id"]),
                    )
                else:
                    conn.execute(
                        """UPDATE users SET password_hash = ?, verified = 1, token_version = token_version + 1
                           WHERE id = ?""",
                        (password_hash, user["id"]),
                    )
                conn.execute(
                    "UPDATE refresh_tokens SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL",
                    (now_ts, user["id"]),
                )
                conn.execute("DELETE FROM login_failures WHERE email_key = ?", (key,))
                conn.execute("DELETE FROM login_locks WHERE email_key = ?", (key,))
                fresh = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
                return public_user(fresh)
        for row in rows:
            conn.execute("UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?", (row["id"],))
    raise AccountError("invalid_code")


def create_recovery_request(
    old_email: str,
    new_email: str,
    nickname: str,
    details: str,
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Create a manual account recovery request for Support review (RecoverAccount.dc.html)."""
    init_db(db_path)
    clean_old = normalize_email(old_email)
    clean_new = normalize_email(new_email)
    if clean_old == clean_new:
        raise AccountError("same_recovery_email")
    clean_nick = (nickname or "").strip()[:60]
    clean_details = (details or "").strip()[:500]
    if len(clean_nick) < 1 or len(clean_details) < 3:
        raise AccountError("invalid_recovery_details")
    now_ts = int(now.timestamp()) if now else int(time.time())
    req_id = f"rec_{secrets.token_hex(8)}"
    with closing(connect(db_path)) as conn, conn:
        # The same request sent again and again doesn't fill the staff's list. Answered the same either way.
        waiting = conn.execute(
            "SELECT COUNT(*) FROM recovery_requests WHERE old_email = ? AND new_email = ? AND status = 'pending'", (clean_old, clean_new)
        ).fetchone()[0]
        if waiting < 3:
            conn.execute(
                """INSERT INTO recovery_requests (id, old_email, new_email, nickname, details, status, created_at)
                   VALUES (?, ?, ?, ?, ?, 'pending', ?)""",
                (req_id, clean_old, clean_new, clean_nick, clean_details, now_ts),
            )
    return {
        "id": req_id,
        "old_email": clean_old,
        "new_email": clean_new,
        "status": "pending",
        "created_at": now_ts,
    }


def send_recovery_notice(old_email: str, new_email: str, db_path: Optional[Path] = None) -> bool:
    """Tell the account's own address that someone asked to recover it. Only a real account gets the
    email, and only for the first request in 24 hours, so the form can't be used to fill a stranger's
    inbox. Runs after answering: a mail failure is logged and never reaches the person."""
    try:
        with closing(connect(db_path)) as conn:
            known = conn.execute("SELECT 1 FROM users WHERE email = ?", (old_email,)).fetchone()
            recent = conn.execute(
                "SELECT COUNT(*) FROM recovery_requests WHERE old_email = ? AND created_at > ?",
                (old_email, int(time.time()) - 24 * 3600),
            ).fetchone()[0]
        if not known:
            return False
        since = int(time.time()) - 24 * 3600
        sent = False
        if recent <= 1:
            try:
                from . import mailer
            except ImportError:
                import mailer
            result = mailer.send_recovery_notice_email(old_email, new_email)
            sent = not (isinstance(result, dict) and result.get("skipped"))
        with closing(connect(db_path)) as conn, conn:
            # Staff see whether the owner was told (admin, Requests); one email covers the whole day.
            if sent or conn.execute(
                "SELECT 1 FROM recovery_requests WHERE old_email = ? AND created_at > ? AND owner_told = 1", (old_email, since)
            ).fetchone():
                conn.execute("UPDATE recovery_requests SET owner_told = 1 WHERE old_email = ? AND created_at > ?", (old_email, since))
        return sent
    except Exception:  # noqa: BLE001 - any mail or network error is non-fatal here
        logger.exception("Could not send the recovery notice")
        return False
