-- Me > Your profile: where someone lives (optional) and their picture. Pictures are files in
-- apps/api/data/profile_pictures, one per person.
CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY,
    country TEXT,
    state TEXT,
    photo_version INTEGER,      -- changes with every new picture; empty means no picture
    updated_at INTEGER NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS profiles_state_idx ON profiles(state);
