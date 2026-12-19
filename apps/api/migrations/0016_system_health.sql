-- Item 8, System health: counts only. Never a person, an email address or what was in a request.
CREATE TABLE IF NOT EXISTS health_stats (
    hour INTEGER NOT NULL,          -- seconds since 1970, rounded down to the hour
    area TEXT NOT NULL,             -- app, sync, admin, email, alerts
    total INTEGER NOT NULL DEFAULT 0,
    failed INTEGER NOT NULL DEFAULT 0,
    ms INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (hour, area)
);
CREATE TABLE IF NOT EXISTS health_errors (
    hour INTEGER NOT NULL,
    area TEXT NOT NULL,
    what TEXT NOT NULL,
    times INTEGER NOT NULL DEFAULT 0,
    last_at INTEGER NOT NULL,
    PRIMARY KEY (hour, area, what)
);
CREATE TABLE IF NOT EXISTS app_opens (
    day TEXT NOT NULL,
    version TEXT NOT NULL,
    times INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, version)
);
