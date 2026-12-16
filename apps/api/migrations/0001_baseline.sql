-- Baseline schema matching accounts.py init_db and photos_store.py
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    nickname TEXT NOT NULL,
    date_of_birth TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0,
    sync_allowed INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    token_version INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS email_codes (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL,
    purpose TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    consumed INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(email) REFERENCES users(email)
);
CREATE INDEX IF NOT EXISTS email_codes_email_idx ON email_codes(email, purpose, consumed);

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
