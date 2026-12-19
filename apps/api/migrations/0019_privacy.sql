-- Item 9, privacy tools.
ALTER TABLE users ADD COLUMN delete_at INTEGER;  -- set when the person asked to delete the account; signing in clears it
CREATE INDEX IF NOT EXISTS users_delete_at_idx ON users(delete_at) WHERE delete_at IS NOT NULL;
-- A download link works for 15 minutes. The file is made while it's being fetched, so no copy of a
-- person's data waits on the server.
CREATE TABLE IF NOT EXISTS download_links (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    uses INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
-- Counts for Admin > Requests. Never who.
CREATE TABLE IF NOT EXISTS privacy_counts (
    day TEXT NOT NULL,
    what TEXT NOT NULL,               -- downloaded, asked, cancelled, deleted
    times INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, what)
);
