-- Item 8, Community (adults only). Phones only ever see member_id, never user_id.
CREATE TABLE IF NOT EXISTS community_members (
    user_id TEXT PRIMARY KEY,
    member_id TEXT NOT NULL UNIQUE,
    nickname TEXT NOT NULL,              -- used while the person isn't on the leaderboard, which has its own
    refused_nickname TEXT,
    rules_version TEXT NOT NULL,         -- the rules they agreed to, and when
    agreed_at INTEGER NOT NULL,
    joined_at INTEGER NOT NULL,
    left_at INTEGER,
    status TEXT NOT NULL DEFAULT 'active', -- active, removed
    muted_until INTEGER,
    dot_on INTEGER NOT NULL DEFAULT 1,
    seen_at INTEGER NOT NULL DEFAULT 0,  -- when they last opened the community, for the dot
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS community_posts (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    card TEXT,                           -- JSON made by the server, or null
    text TEXT NOT NULL DEFAULT '',
    comments_on INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'visible', -- visible, auto_hidden, removed, deleted
    created_at INTEGER NOT NULL,
    changed_at INTEGER NOT NULL,
    FOREIGN KEY(author_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS community_posts_feed_idx ON community_posts(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS community_posts_author_idx ON community_posts(author_id, created_at);
CREATE TABLE IF NOT EXISTS community_comments (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL,
    author_id TEXT NOT NULL,
    text TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'visible',
    created_at INTEGER NOT NULL,
    changed_at INTEGER NOT NULL,
    FOREIGN KEY(post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
    FOREIGN KEY(author_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS community_comments_post_idx ON community_comments(post_id, created_at);
CREATE INDEX IF NOT EXISTS community_comments_author_idx ON community_comments(author_id, created_at);
CREATE TABLE IF NOT EXISTS community_reactions (
    post_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    kind TEXT NOT NULL,                  -- well_done, strong, keep_going
    created_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id),
    FOREIGN KEY(post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS community_blocks (
    blocker_id TEXT NOT NULL,
    blocked_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (blocker_id, blocked_id),
    FOREIGN KEY(blocker_id) REFERENCES community_members(user_id) ON DELETE CASCADE,
    FOREIGN KEY(blocked_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS community_reports (
    id TEXT PRIMARY KEY,
    reporter_id TEXT NOT NULL,
    target_type TEXT NOT NULL,           -- post, comment
    target_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    counts INTEGER NOT NULL DEFAULT 1,   -- 0: doesn't count towards hiding it automatically
    status TEXT NOT NULL DEFAULT 'open', -- open, kept, removed
    handled_by TEXT,
    handled_at INTEGER,
    created_at INTEGER NOT NULL,
    UNIQUE(reporter_id, target_type, target_id),
    FOREIGN KEY(reporter_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS community_reports_target_idx ON community_reports(target_type, target_id, status);
CREATE TABLE IF NOT EXISTS community_actions (
    id TEXT PRIMARY KEY,
    moderator_id TEXT NOT NULL,
    user_id TEXT NOT NULL,               -- whose post, comment or membership it is
    target_type TEXT NOT NULL,           -- post, comment, member
    target_id TEXT NOT NULL,
    action TEXT NOT NULL,                -- keep, remove, mute, remove_member, danger, nickname, let_back, restored, kept_removed
    rule INTEGER,
    created_at INTEGER NOT NULL,
    seen_at INTEGER,                     -- when the person saw the notice
    FOREIGN KEY(user_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS community_actions_user_idx ON community_actions(user_id, created_at);
CREATE TABLE IF NOT EXISTS community_appeals (
    id TEXT PRIMARY KEY,
    action_id TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open', -- open, restored, kept
    decided_by TEXT,
    decided_at INTEGER,
    created_at INTEGER NOT NULL,
    FOREIGN KEY(action_id) REFERENCES community_actions(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES community_members(user_id) ON DELETE CASCADE
);
