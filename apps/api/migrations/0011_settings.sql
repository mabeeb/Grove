-- Item 8, Settings: what the Super admin can change without a new version of the app.
CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_by TEXT,
    updated_at INTEGER NOT NULL
);
-- Points values, by the Monday they start from. A week keeps the values it had.
CREATE TABLE IF NOT EXISTS points_versions (
    week_start TEXT PRIMARY KEY,
    rules TEXT NOT NULL,
    created_by TEXT,
    created_at INTEGER NOT NULL
);
