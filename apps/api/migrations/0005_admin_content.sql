-- Admin content management & full DB takeover for exercises, lessons/quizzes, daily tips, and media
CREATE TABLE IF NOT EXISTS content_exercises (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    group_name TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    data_json TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT,
    reviewed_by TEXT,
    review_note TEXT,
    safety_pause_reason TEXT,
    updated_at INTEGER NOT NULL,
    published_at INTEGER
);
CREATE INDEX IF NOT EXISTS content_exercises_status_idx ON content_exercises(status);

CREATE TABLE IF NOT EXISTS content_lessons (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    module TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    data_json TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT,
    reviewed_by TEXT,
    review_note TEXT,
    updated_at INTEGER NOT NULL,
    published_at INTEGER
);
CREATE INDEX IF NOT EXISTS content_lessons_status_idx ON content_lessons(status);

CREATE TABLE IF NOT EXISTS content_tips (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    topic TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    data_json TEXT NOT NULL,
    created_by TEXT,
    updated_by TEXT,
    reviewed_by TEXT,
    review_note TEXT,
    updated_at INTEGER NOT NULL,
    published_at INTEGER
);
CREATE INDEX IF NOT EXISTS content_tips_status_idx ON content_tips(status);

CREATE TABLE IF NOT EXISTS content_media (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    storage_path TEXT NOT NULL,
    alt_text TEXT NOT NULL DEFAULT '',
    exercise_id TEXT,
    uploaded_by TEXT,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS content_meta (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL
);
