-- Staff can delete a person's account (19 Dec 2026). Same 7 days as when people ask for it themselves.
-- removal says why; unless the person asked for it, signing in doesn't stop it. Gone with the account.
ALTER TABLE users ADD COLUMN removal TEXT;
ALTER TABLE users ADD COLUMN removed_by TEXT;
ALTER TABLE users ADD COLUMN removed_at INTEGER;

-- "Ask us to look again", while the account is closed and not yet erased. The selfie is a file beside the
-- profile pictures, thrown away as soon as staff answer (appeals.py).
CREATE TABLE IF NOT EXISTS account_appeals (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',   -- open, accepted, refused
    closed_at INTEGER NOT NULL,            -- which closing it is about: one appeal each
    created_at INTEGER NOT NULL,
    decided_by TEXT,
    decided_at INTEGER,
    UNIQUE (user_id, closed_at)
);
CREATE INDEX IF NOT EXISTS idx_account_appeals_open ON account_appeals(status);
