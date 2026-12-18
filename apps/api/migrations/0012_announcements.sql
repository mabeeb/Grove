-- Item 8, Announcements: a card in the app and, if the person wants it, an alert on the phone.
CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    audience TEXT NOT NULL,             -- everyone, adults, or level:g / level:m / level:c
    push INTEGER NOT NULL DEFAULT 0,
    send_at INTEGER NOT NULL,
    created_by TEXT,
    created_at INTEGER NOT NULL,
    cancelled_at INTEGER,
    alerts_queued_at INTEGER
);
CREATE INDEX IF NOT EXISTS announcements_send_idx ON announcements(send_at);
CREATE TABLE IF NOT EXISTS announcement_seen (
    announcement_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    seen_at INTEGER NOT NULL,
    closed_at INTEGER,
    PRIMARY KEY (announcement_id, user_id)
);
-- Phones that said yes to "News from Grove". One phone belongs to one account at a time.
CREATE TABLE IF NOT EXISTS push_tokens (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS push_tokens_user_idx ON push_tokens(user_id);
-- Alerts still to send, so a restart in the middle doesn't lose any or send any twice.
CREATE TABLE IF NOT EXISTS push_queue (
    announcement_id TEXT NOT NULL,
    token TEXT NOT NULL,
    PRIMARY KEY (announcement_id, token)
);
-- Expo says 15 minutes later whether each alert arrived, and which phones removed the app.
CREATE TABLE IF NOT EXISTS push_tickets (
    id TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
