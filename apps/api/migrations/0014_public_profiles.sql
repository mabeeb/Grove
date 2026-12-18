-- Profiles other members can open (owner, 18 Dec 2026). Height and weight are only ever for the person.
ALTER TABLE profiles ADD COLUMN bio TEXT;
ALTER TABLE profiles ADD COLUMN height_cm INTEGER;
ALTER TABLE profiles ADD COLUMN weight_kg REAL;
-- May other members see the picture and bio? Empty: not asked yet, so no.
ALTER TABLE profiles ADD COLUMN shown INTEGER;
-- What a moderator took away, so the person can be told.
ALTER TABLE profiles ADD COLUMN photo_removed_at INTEGER;
ALTER TABLE profiles ADD COLUMN bio_removed_at INTEGER;
