-- Item 6: the leaderboard (adults only, opt-in). Points themselves are `events` rows of kind 'points'.
CREATE TABLE IF NOT EXISTS leaderboard_groups (
    id INTEGER PRIMARY KEY,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS leaderboard_members (
    user_id TEXT PRIMARY KEY,
    member_id TEXT NOT NULL UNIQUE,      -- the only id other people's phones ever see
    nickname TEXT NOT NULL,
    country TEXT,                        -- ISO code the person picked, or null; never from GPS
    group_id INTEGER NOT NULL,
    joined_at INTEGER NOT NULL,
    consent_version TEXT NOT NULL,       -- which Join page wording they agreed to
    left_at INTEGER,
    hidden_at INTEGER,                   -- set by a moderator (admin, item 8); survives leaving
    streak INTEGER NOT NULL DEFAULT 0,
    streak_until TEXT,                   -- the last day this streak is still alive
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(group_id) REFERENCES leaderboard_groups(id)
);
CREATE INDEX IF NOT EXISTS leaderboard_members_group_idx ON leaderboard_members(group_id, left_at);
CREATE INDEX IF NOT EXISTS leaderboard_members_country_idx ON leaderboard_members(country, left_at);

-- Shared with community reports later (item 8), so the target has a type.
CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    reporter_id TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_user_id TEXT NOT NULL,
    target_text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    handled_by TEXT,
    handled_at INTEGER,
    created_at INTEGER NOT NULL,
    UNIQUE(reporter_id, target_type, target_user_id, target_text),
    FOREIGN KEY(reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(target_user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS reports_status_idx ON reports(status, created_at);
