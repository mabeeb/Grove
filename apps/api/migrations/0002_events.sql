-- Append-only activity events per signed-in user (checkin, workout_done, points)
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    local_date TEXT,
    occurred_at INTEGER NOT NULL,
    payload TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_user_kind_occurred_idx
    ON events(user_id, kind, occurred_at);
