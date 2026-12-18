-- Item 8, Requests: what a moderator decided about a nickname, so the person can be told and can't
-- pick the same one again. Recovery requests and reports already have their own status columns.
ALTER TABLE leaderboard_members ADD COLUMN refused_nickname TEXT;
ALTER TABLE leaderboard_members ADD COLUMN nickname_reset_at INTEGER;
-- The last time a code sent to the account's own email was used: proof that its owner can read it.
ALTER TABLE users ADD COLUMN email_code_used_at INTEGER;
-- Whether our "someone asked to recover your account" email really went to the old address.
ALTER TABLE recovery_requests ADD COLUMN owner_told INTEGER NOT NULL DEFAULT 0;
