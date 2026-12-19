import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from apps.api import accounts, admin, app_settings, leaderboard, main

STAFF = {"id": "stf_1", "email": "staff@example.com"}
FRIDAY = datetime(2026, 12, 18, 12, tzinfo=timezone.utc)


class SettingsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "settings.sqlite3"
        self.env = {k: os.environ.get(k) for k in ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "GROVE_EMAIL_ENABLED")}
        os.environ.update(WORKOUT_APP_DB_PATH=str(self.db), WORKOUT_APP_DEV_CODES="true", GROVE_EMAIL_ENABLED="0")
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)

    def tearDown(self):
        for key, value in self.env.items():
            os.environ.pop(key, None) if value is None else os.environ.__setitem__(key, value)
        self.tmp.cleanup()

    def save(self, **changes):
        return app_settings.save(changes, STAFF, db_path=self.db)

    def register(self, email="new@example.com"):
        return self.client.post("/v1/auth/register", json={"email": email, "password": "StrongPass!1", "nickname": "Kay", "date_of_birth": "1995-05-10"})

    def test_config_is_public_and_says_only_this(self):
        config = self.client.get("/v1/app/config").json()
        self.assertEqual(set(config), {"signups", "rankings", "alerts", "community", "min_version", "message", "points", "paused_exercises"})
        self.assertEqual((config["signups"], config["rankings"], config["min_version"], config["message"]), (True, True, "", ""))
        self.assertEqual([v["rules"] for v in config["points"]], [leaderboard.points.RULES])

    def test_closing_sign_ups_stops_new_accounts_only(self):
        code = self.register("old@example.com").json()["dev_code"]
        self.client.post("/v1/auth/verify-email", json={"email": "old@example.com", "code": code})
        self.save(signups=False)
        refused = self.register()
        self.assertEqual((refused.status_code, refused.json()["detail"]["code"]), (403, "signups_closed"))
        self.assertIsNone(accounts.get_user_by_email("new@example.com", self.db))
        self.assertEqual(self.client.post("/v1/auth/login", json={"email": "old@example.com", "password": "StrongPass!1"}).status_code, 200)
        token = main.create_access_token({"purpose": "google_signup", "email": "g@example.com"})
        google = self.client.post("/v1/auth/google/complete", json={"signup_token": token, "nickname": "G", "date_of_birth": "1995-05-10"})
        self.assertEqual(google.json()["detail"]["code"], "signups_closed")

    def test_rankings_off_leaves_the_group(self):
        uid = accounts.create_google_user("a@example.com", "A", "1995-05-10", True, db_path=self.db)["id"]
        leaderboard.join(uid, "Ada", "NG", self.db)
        self.save(rankings=False)
        self.assertEqual(len(leaderboard.board(uid, "group", db_path=self.db)["rows"]), 1)
        for which in ("country", "everyone"):
            with self.assertRaises(leaderboard.LeaderboardError) as caught:
                leaderboard.board(uid, which, db_path=self.db)
            self.assertEqual(caught.exception.code, "rankings_off")
        self.save(rankings=True)
        self.assertEqual(leaderboard.board(uid, "everyone", db_path=self.db)["board"], "everyone")

    def test_a_wrong_value_never_gets_in(self):
        newest = app_settings.app_version()
        self.assertRegex(newest, r"^\d+\.\d+\.\d+$")
        for changes in ({"min_version": "99.0.0"}, {"min_version": "one"}, {"message": "x" * 201}, {"signups": "no"}, {"secret": True}):
            with self.assertRaises(app_settings.SettingsError):
                self.save(**changes)
        self.assertEqual(app_settings.read(self.db), app_settings.DEFAULTS)
        self.assertEqual(self.save(min_version=newest, message="  Fixing  things ")["message"], "Fixing things")

    def test_new_points_start_next_monday_and_old_weeks_keep_theirs(self):
        uid = accounts.create_google_user("a@example.com", "A", "1995-05-10", True, db_path=self.db, now=FRIDAY - timedelta(days=30))["id"]
        new = {**leaderboard.points.RULES, "session_week": 90, "checkin": 4}
        out = app_settings.save_points(new, STAFF, db_path=self.db, now=FRIDAY)
        self.assertEqual((out["next_from"], out["next"]["checkin"], out["current"]["checkin"]), ("2026-12-21", 4, 1))
        ms = lambda when: int(when.timestamp() * 1000)
        tuesday = FRIDAY + timedelta(days=4)
        ledger = {"events": [
            {"id": "checkin:2026-12-18", "at": ms(FRIDAY)}, {"id": "session:2026-12-18", "at": ms(FRIDAY), "days": 3, "open": 1200, "planned": 1200},
            {"id": "checkin:2026-12-22", "at": ms(tuesday)}, {"id": "session:2026-12-22", "at": ms(tuesday), "days": 3, "open": 1200, "planned": 1200},
        ]}
        leaderboard.count_ledger(uid, ledger, self.db, tuesday)
        with accounts.connect(self.db) as conn:
            got = {r["id"].split("|")[1]: __import__("json").loads(r["payload"])["points"] for r in conn.execute("SELECT id, payload FROM events WHERE kind = 'points'")}
        self.assertEqual(got, {"checkin:2026-12-18": 1, "session:2026-12-18": 20, "checkin:2026-12-22": 4, "session:2026-12-22": 30})

    def test_points_can_be_changed_again_or_cancelled_before_monday(self):
        rules = leaderboard.points.RULES
        app_settings.save_points({**rules, "quiz": 9}, STAFF, db_path=self.db, now=FRIDAY)
        self.assertEqual(app_settings.save_points({**rules, "quiz": 5}, STAFF, db_path=self.db, now=FRIDAY)["next"]["quiz"], 5)
        self.assertEqual([v["from"] for v in app_settings.config(self.db, FRIDAY)["points"]], ["2026-12-14", "2026-12-21"])
        self.assertIsNone(app_settings.save_points(None, STAFF, db_path=self.db, now=FRIDAY)["next"])
        for bad in ({"quiz": 5}, {**rules, "quiz": 0}, {**rules, "quiz": 2.5}, {**rules, "quiz": True}, {**rules, "session_week": 1000}):
            with self.assertRaises(app_settings.SettingsError):
                app_settings.save_points(bad, STAFF, db_path=self.db, now=FRIDAY)

    def test_who_may_change_settings(self):
        admin.ensure_built_in_roles(self.db)

        def staff(role):
            email = f"{role}@example.com"
            with accounts.connect(self.db) as conn:
                conn.execute("INSERT INTO staff (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, 1)", (role, email, role, accounts.hash_password("StrongPass!1")))
                conn.execute("INSERT INTO staff_roles (staff_id, role_id, granted_at) VALUES (?, ?, 1)", (role, role))
            code = self.client.post("/v1/admin/auth/login", json={"email": email, "password": "StrongPass!1"}).json()["dev_code"]
            return {"Authorization": f"Bearer {self.client.post('/v1/admin/auth/verify', json={'email': email, 'code': code}).json()['access_token']}"}

        owner, plain = staff("super_admin"), staff("admin")
        url = "/v1/admin/settings"
        self.assertEqual([self.client.get(url, headers=h).status_code for h in (owner, plain, {})], [200, 403, 401])
        for path, body in ((url, {"changes": {"signups": False}}), (f"{url}/points", {"rules": None})):
            self.assertEqual(self.client.put(path, headers=plain, json=body).status_code, 403)
        with patch.object(admin, "REAUTH_WINDOW_SECONDS", -1):
            self.assertEqual(self.client.put(url, headers=owner, json={"changes": {"signups": False}}).json()["detail"]["code"], "reauth_required")
            self.assertFalse(self.client.put(url, headers=owner, json={"changes": {"signups": False}, "confirm_password": "StrongPass!1"}).json()["signups"])
        log = self.client.get("/v1/admin/audit", headers=owner).json()["entries"]
        self.assertIn("setting_changed", [e["action"] for e in log])


if __name__ == "__main__":
    unittest.main()
