-- Item 5: a new backup email waits here until its code is entered, so changing it (or a typo)
-- never removes the confirmed one.
ALTER TABLE users ADD COLUMN pending_backup_email TEXT;
