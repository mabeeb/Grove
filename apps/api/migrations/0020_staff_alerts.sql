-- Alerts for staff when someone asks for something, repeated until it is answered (19 Dec 2026).
-- Nothing about the person who asked is kept here: only which kind of request, and its id.
CREATE TABLE IF NOT EXISTS staff_devices (
    id TEXT PRIMARY KEY,
    staff_id TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_staff_devices_staff ON staff_devices(staff_id);

CREATE TABLE IF NOT EXISTS staff_alert_items (
    kind TEXT NOT NULL,
    item TEXT NOT NULL,
    first_at INTEGER NOT NULL,
    PRIMARY KEY (kind, item)
);

CREATE TABLE IF NOT EXISTS staff_told (
    staff_id TEXT PRIMARY KEY REFERENCES staff(id) ON DELETE CASCADE,
    app_at INTEGER NOT NULL DEFAULT 0,
    email_at INTEGER NOT NULL DEFAULT 0,
    owed_app INTEGER NOT NULL DEFAULT 0,
    owed_email INTEGER NOT NULL DEFAULT 0
);
