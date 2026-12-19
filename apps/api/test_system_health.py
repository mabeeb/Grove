import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from google.auth.exceptions import RefreshError

from apps.api import accounts, admin, announcements, mailer, main, system_health

STAFF = {"id": "stf_1", "email": "staff@example.com", "permissions": ["system.view"]}


class SystemHealthTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "app.sqlite3"
        patcher = patch.dict(os.environ, {
            "WORKOUT_APP_DB_PATH": str(self.db), "WORKOUT_APP_DEV_CODES": "true", "GROVE_EMAIL_ENABLED": "0",
            "WORKOUT_APP_PHOTOS_DIR": f"{self.tmp.name}/photos", "WORKOUT_APP_PROFILE_PICTURES_DIR": f"{self.tmp.name}/pictures",
        })
        patcher.start()
        os.environ.pop("GROVE_BACKUP_DIR", None)
        self.addCleanup(self.tmp.cleanup)
        self.addCleanup(patcher.stop)
        self.addCleanup(main.app.dependency_overrides.clear)
        accounts.init_db(self.db)
        for counts in (system_health._stats, system_health._errors, system_health._opens):
            counts.clear()
        main.limiter.reset()
        self.client = TestClient(main.app, raise_server_exceptions=False)

    def staff(self, perms=("system.view",)):
        main.app.dependency_overrides[main.get_current_staff] = lambda: {**STAFF, "permissions": list(perms)}

    def backups(self):
        return [b.name for b in system_health._backups(self.db)]

    # ---------------------------------------------------------- counting

    def test_requests_and_errors_are_counted_without_ids(self):
        self.client.get("/v1/app/config?v=1.0.0")
        with patch.object(main.app_settings, "config", side_effect=RuntimeError("kemi@example.com")):
            self.assertEqual(self.client.get("/v1/app/config?v=1.0.0").status_code, 500)
        page = system_health.overview(self.db)
        self.assertEqual((page["server"]["total"], page["server"]["failed"]), (2, 1))
        self.assertEqual([(e["what"], e["times"]) for e in page["errors"]], [("GET /v1/app/config: error 500 (RuntimeError)", 1)])
        self.assertNotIn("kemi", str(page))

    def test_the_route_is_kept_not_the_id_in_it(self):
        self.staff(("announcements.send",))
        with patch.object(announcements, "take_down", side_effect=ValueError):
            self.client.post("/v1/admin/announcements/secret-id-123/take-down")
        what = system_health.overview(self.db)["errors"][0]["what"]
        self.assertIn("{announcement_id}", what)
        self.assertNotIn("secret-id-123", what)

    def test_a_refused_save_is_a_failed_sync_but_a_signed_out_phone_is_not(self):
        uid = accounts.create_google_user("k@example.com", "K", "1995-05-10", True, db_path=self.db)["id"]
        self.client.put("/v1/user/state", json={})  # no sign-in
        self.assertEqual(system_health.overview(self.db)["sync"]["failed"], 0)
        main.app.dependency_overrides[main.get_current_user] = lambda: {"sub": uid}
        self.assertEqual(self.client.put("/v1/user/state", json={"items": 5}).status_code, 422)
        page = system_health.overview(self.db)
        self.assertEqual((page["sync"]["total"], page["sync"]["failed"], page["server"]["failed"]), (2, 1, 0))

    def test_counts_add_up_and_old_ones_go(self):
        for _ in range(3):
            system_health.count("sync", False, what="x")
            system_health.write_down(self.db)
        system_health.count("app", now=1_000_000)
        system_health.write_down(self.db)
        with closing(accounts.connect(self.db)) as conn:
            self.assertEqual([tuple(r) for r in conn.execute("SELECT area, total, failed FROM health_stats")], [("sync", 3, 3)])
            self.assertEqual(conn.execute("SELECT times FROM health_errors").fetchone()[0], 3)

    def test_only_real_version_numbers_are_kept(self):
        for v in ("1.0.0", "1.0.0", "1.0.1", "", "kemi@example.com", "<script>", "1.0.0' OR 1"):
            system_health.count_open(v)
        self.assertEqual(system_health.overview(self.db)["versions"], [{"version": "1.0.0", "percent": 67}, {"version": "1.0.1", "percent": 33}])

    def test_health_checks_are_not_counted(self):
        self.client.get("/health")
        self.assertEqual(system_health.overview(self.db)["server"]["total"], 0)

    # ---------------------------------------------------------- email

    def test_an_expired_gmail_permission_shows_in_plain_words(self):
        with patch.object(mailer, "can_send_email", return_value=True), patch.object(mailer, "_load_credentials", side_effect=RefreshError("expired")):
            self.assertFalse(mailer.send_notice(next(iter(mailer.NOTICES)), "kemi@example.com"))
            page = system_health.overview(self.db)
        self.assertEqual((page["email"]["failed"], page["email"]["ok"]), (1, False))
        self.assertIn("gmail_authorize.py", page["errors"][0]["what"])
        self.assertNotIn("kemi", str(page))

    def test_an_alert_that_fails_later_is_not_counted_twice(self):
        system_health.count("alerts")
        system_health.count("alerts", False, what="late", again=True)
        alerts = system_health.overview(self.db)["alerts"]
        self.assertEqual((alerts["total"], alerts["failed"]), (1, 1))

    # ---------------------------------------------------------- backups

    def test_a_backup_holds_everything_and_opens(self):
        uid = accounts.create_google_user("k@example.com", "K", "1995-05-10", True, db_path=self.db)["id"]
        with closing(accounts.connect(self.db)) as still_open:  # the app is in use
            still_open.execute("SELECT 1 FROM users").fetchone()
            copy = system_health.back_up(self.db)
        with closing(sqlite3.connect(copy)) as conn:
            self.assertEqual(conn.execute("SELECT id FROM users").fetchone()[0], uid)
        self.assertEqual(copy.stat().st_mode & 0o777, 0o600)
        self.assertEqual(copy.parent.stat().st_mode & 0o777, 0o700)

    def test_a_backup_can_replace_the_real_database(self):
        accounts.create_google_user("k@example.com", "K", "1995-05-10", True, db_path=self.db)
        copy = system_health.back_up(self.db)
        restored = Path(self.tmp.name) / "restored.sqlite3"
        restored.write_bytes(copy.read_bytes())
        self.assertEqual(accounts.get_user_by_email("k@example.com", restored)["email"], "k@example.com")

    def test_fourteen_are_kept_and_nothing_else_is_touched(self):
        folder = Path(self.tmp.name) / "backups"
        folder.mkdir()
        (folder / "my-own-copy.sqlite3").write_text("mine")
        start = datetime(2026, 12, 1, 1, tzinfo=timezone.utc)
        for n in range(16):
            system_health.back_up(self.db, start + timedelta(days=n))
        self.assertEqual(len(self.backups()), 14)
        self.assertEqual(self.backups()[0], "app-20261216-010000.sqlite3")
        self.assertTrue((folder / "my-own-copy.sqlite3").exists())

    def test_due_at_two_in_nigeria_or_as_soon_as_the_server_is_back(self):
        at = lambda d, h, m=0: datetime(2026, 12, d, h, m, tzinfo=timezone.utc)
        self.assertTrue(system_health.backup_is_due(self.db, at(10, 12)))  # none yet
        system_health.back_up(self.db, at(10, 12))
        self.assertFalse(system_health.backup_is_due(self.db, at(11, 0, 59)))  # 01:59 in Nigeria
        self.assertTrue(system_health.backup_is_due(self.db, at(11, 1)))  # 02:00
        system_health.back_up(self.db, at(11, 1))
        self.assertFalse(system_health.backup_is_due(self.db, at(11, 20)))
        self.assertTrue(system_health.backup_is_due(self.db, at(14, 9)))  # the laptop was off for days

    def test_a_full_disk_stops_the_backup_and_leaves_nothing_behind(self):
        with patch.object(system_health, "SPARE", 10**18):
            with self.assertRaises(system_health.BackupError):
                system_health.back_up(self.db)
        self.assertEqual(list((Path(self.tmp.name) / "backups").iterdir()), [])

    # ---------------------------------------------------------- staff

    def test_only_staff_with_the_permission(self):
        self.assertEqual(self.client.get("/v1/admin/system").status_code, 401)
        self.staff(("announcements.send",))
        self.assertEqual(self.client.get("/v1/admin/system").status_code, 403)
        self.assertEqual(self.client.post("/v1/admin/system/backup").status_code, 403)
        self.assertEqual(self.backups(), [])

    def test_back_up_now_is_in_the_audit_log(self):
        self.staff()
        self.assertIsNone(self.client.get("/v1/admin/system").json()["backups"]["last"])
        page = self.client.post("/v1/admin/system/backup").json()
        self.assertEqual((page["backups"]["kept"], page["backups"]["ok"]), (1, True))
        self.assertNotIn(self.tmp.name, str(page))  # no folder names
        with closing(accounts.connect(self.db)) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM admin_audit_log WHERE action = 'system.backup'").fetchone()[0], 1)

    def test_a_failed_backup_says_so(self):
        self.staff()
        with patch.object(system_health, "SPARE", 10**18):
            answer = self.client.post("/v1/admin/system/backup")
        self.assertEqual(answer.status_code, 500)
        self.assertEqual(answer.json()["detail"]["message"], "Backup failed: not enough free space.")


if __name__ == "__main__":
    unittest.main()
