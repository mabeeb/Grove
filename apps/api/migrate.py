from pathlib import Path
import sqlite3
import time

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"
BASELINE_VERSION = "0001_baseline"


def _table_exists(conn: sqlite3.Connection, name: str) -> bool:
    row = conn.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
        (name,),
    ).fetchone()
    return row is not None


def _ensure_pre_migration_columns(conn: sqlite3.Connection) -> None:
    cols = {r["name"] for r in conn.execute("PRAGMA table_info(users)").fetchall()}
    if "sync_allowed" not in cols:
        conn.execute("ALTER TABLE users ADD COLUMN sync_allowed INTEGER NOT NULL DEFAULT 1")
    if "token_version" not in cols:
        conn.execute("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS login_failures (
            email_key TEXT NOT NULL,
            failed_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS login_failures_key_idx ON login_failures(email_key, failed_at);
        CREATE TABLE IF NOT EXISTS login_locks (
            email_key TEXT PRIMARY KEY,
            locked_until INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS user_state (
            user_id TEXT NOT NULL,
            key TEXT NOT NULL,
            value TEXT NOT NULL,
            updated_at INTEGER NOT NULL,
            PRIMARY KEY (user_id, key),
            FOREIGN KEY(user_id) REFERENCES users(id)
        );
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


def run_migrations(conn: sqlite3.Connection, migrations_dir: Path | None = None) -> list[str]:
    folder = migrations_dir or MIGRATIONS_DIR
    had_schema_migrations = _table_exists(conn, "schema_migrations")
    had_existing_users = _table_exists(conn, "users")

    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version TEXT PRIMARY KEY,
            applied_at INTEGER NOT NULL
        )
        """
    )

    applied = {
        row["version"]
        for row in conn.execute("SELECT version FROM schema_migrations").fetchall()
    }

    if not had_schema_migrations and had_existing_users and BASELINE_VERSION not in applied:
        _ensure_pre_migration_columns(conn)
        conn.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
            (BASELINE_VERSION, int(time.time())),
        )
        applied.add(BASELINE_VERSION)

    newly_applied: list[str] = []
    for sql_file in sorted(folder.glob("*.sql")):
        version = sql_file.stem
        if version in applied:
            continue
        sql_text = sql_file.read_text(encoding="utf-8")
        conn.executescript(sql_text)
        conn.execute(
            "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
            (version, int(time.time())),
        )
        applied.add(version)
        newly_applied.append(version)

    return newly_applied
