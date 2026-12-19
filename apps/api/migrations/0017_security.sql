-- Security review, 19 Dec 2026.
-- Each sign-in is one family of renewal tokens, so a stolen copy that is used twice ends that sign-in.
ALTER TABLE refresh_tokens ADD COLUMN family TEXT;
UPDATE refresh_tokens SET family = id WHERE family IS NULL;
-- Going up by 1 ends every open staff session of that person.
ALTER TABLE staff ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
