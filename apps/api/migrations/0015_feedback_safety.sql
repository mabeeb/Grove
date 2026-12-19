-- Item 8, Feedback and safety. A "Something hurts" tap is kept without the person: the id is a one-way
-- code, there only so the same person, exercise and day count once.
CREATE TABLE IF NOT EXISTS hurt_reports (
    id TEXT PRIMARY KEY,
    exercise_id TEXT NOT NULL,
    area TEXT NOT NULL,
    strong INTEGER NOT NULL DEFAULT 0,
    at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS hurt_reports_exercise_idx ON hurt_reports(exercise_id, at);
CREATE TABLE IF NOT EXISTS safety_alerts (
    id TEXT PRIMARY KEY,
    exercise_id TEXT NOT NULL,
    opened_at INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',   -- open, paused, checked
    handled_by TEXT,
    handled_at INTEGER,
    note TEXT
);
CREATE INDEX IF NOT EXISTS safety_alerts_status_idx ON safety_alerts(status, exercise_id);
CREATE TABLE IF NOT EXISTS feedback (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    kind TEXT NOT NULL,                    -- feedback, idea, bug
    rating INTEGER,
    text TEXT NOT NULL,
    reply_ok INTEGER NOT NULL DEFAULT 0,
    app_version TEXT,
    platform TEXT,
    status TEXT NOT NULL DEFAULT 'open',   -- open, done
    handled_by TEXT,
    handled_at INTEGER,
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_status_idx ON feedback(status, created_at);
