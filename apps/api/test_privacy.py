"""Item 9: change password, download my data, delete my account."""

from contextlib import closing
from datetime import datetime, timedelta, timezone
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

from fastapi.testclient import TestClient
from PIL import Image

from apps.api import accounts, admin, community, leaderboard, main, photos_store, privacy, profiles

PW = "Old-pass.1"
NOW = datetime(2026, 12, 19, 12, tzinfo=timezone.utc)


def picture():
    import base64
    out = io.BytesIO()
    Image.new("RGB", (300, 300), "teal").save(out, "JPEG")
    return base64.b64encode(out.getvalue()).decode()


class PrivacyTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        folder = Path(self.tmp.name)
        self.db = folder / "c.sqlite3"
        patcher = patch.dict(os.environ, {
            "WORKOUT_APP_DB_PATH": str(self.db), "WORKOUT_APP_DEV_CODES": "true", "GROVE_EMAIL_ENABLED": "0",
            "WORKOUT_APP_PHOTOS_DIR": str(folder / "photos"), "WORKOUT_APP_PROFILE_PICTURES_DIR": str(folder / "pictures"),
        })
        patcher.start()
        self.addCleanup(self.tmp.cleanup)
        self.addCleanup(patcher.stop)
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)

    def person(self, email="ada@example.com", password=PW):
        _user, code = accounts.register_user(email, password, "Ada", "1990-01-01", db_path=self.db)
        accounts.verify_email(email, code, db_path=self.db)
        return self.sign_in(email, password)

    def sign_in(self, email="ada@example.com", password=PW):
        main.limiter.reset()
        got = self.client.post("/v1/auth/login", json={"email": email, "password": password})
        return got.json() if got.status_code == 200 else got

    def call(self, me, path, body=None, method="POST"):
        main.limiter.reset()
        return self.client.request(method, path, json=body, headers={"Authorization": f"Bearer {me['access_token']}"})

    def rows_about(self, uid, email):
        """Every place in the whole database where this person's id or email still is."""
        found = []
        with closing(accounts.connect(self.db)) as conn:
            for (table,) in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'").fetchall():
                for row in conn.execute(f"SELECT * FROM {table}"):
                    if any(uid in str(v) or email in str(v) for v in tuple(row)):
                        found.append(table)
        return sorted(set(found))

    def fill(self, me):
        """Something in every place that keeps a person's things."""
        uid = me["user"]["id"]
        now_s = int(datetime.now(timezone.utc).timestamp())
        profiles.save(uid, "Ada", "NG", "Lagos", "I train at home", 170, 65, True, self.db)
        profiles.save_photo(uid, picture(), self.db)
        photos_store.save_album(uid, "2026-12-01", {v: picture() for v in photos_store.REQUIRED_VIEWS}, self.db)
        leaderboard.join(uid, "AdaRuns", "NG", self.db)
        community.join(uid, "AdaRuns", community.RULES_VERSION, self.db)
        community.post(uid, main.PLANS_BY_ID, "<script>alert(1)</script> Did it in my room!", db_path=self.db)
        with closing(accounts.connect(self.db)) as conn, conn:
            conn.execute("INSERT INTO user_state (user_id, key, value, updated_at) VALUES (?, '@workout_app_user_answers', ?, ?)", (uid, json.dumps({"conditions": ["asthma"]}), now_s))
            conn.execute("INSERT INTO events (id, user_id, kind, local_date, occurred_at, payload, created_at) VALUES ('e1', ?, 'checkin', '2026-12-18', ?, '{\"mood\":\"ok\"}', ?)", (uid, now_s, now_s))
            conn.execute("INSERT INTO feedback (id, user_id, kind, text, created_at) VALUES ('f1', ?, 'idea', 'More walks', ?)", (uid, now_s))
            conn.execute("INSERT INTO announcement_seen (announcement_id, user_id, seen_at) VALUES ('a1', ?, ?)", (uid, now_s))
            conn.execute("INSERT INTO push_tokens (token, user_id, created_at) VALUES ('ExponentPushToken[x]', ?, ?)", (uid, now_s))
            conn.execute("INSERT INTO user_progression (user_id, state, updated_at) VALUES (?, '{\"level\":2}', ?)", (uid, now_s))
        accounts.request_password_reset("ada@example.com", db_path=self.db)
        with self.assertRaises(accounts.AccountError):
            accounts.login("ada@example.com", "wrong", db_path=self.db)
        return uid

    # ---------------------------------------------------------- change password

    def test_change_password_signs_the_other_phones_out(self):
        me, other = self.person(), self.sign_in()
        self.assertEqual(self.call(me, "/v1/auth/change-password", {"new_password": "New-pass.2", "password": "nope"}).json()["detail"]["code"], "wrong_password")
        self.assertEqual(self.call(me, "/v1/auth/change-password", {"new_password": "New-pass.2"}).status_code, 400)
        self.assertEqual(self.call(me, "/v1/auth/change-password", {"new_password": "short", "password": PW}).json()["detail"]["code"], "weak_password")
        got = self.call(me, "/v1/auth/change-password", {"new_password": "New-pass.2", "password": PW}).json()
        self.assertEqual(self.call(got, "/v1/auth/me", method="GET").status_code, 200)
        self.assertEqual(self.call(other, "/v1/auth/me", method="GET").status_code, 401)
        self.assertEqual(self.client.post("/v1/auth/refresh", json={"refresh_token": other["refresh_token"]}).status_code, 401)
        self.assertEqual(self.client.post("/v1/auth/refresh", json={"refresh_token": got["refresh_token"]}).status_code, 200)
        self.assertEqual(self.sign_in().status_code, 401)
        self.assertIn("access_token", self.sign_in(password="New-pass.2"))

    def test_a_stolen_open_phone_cannot_guess_the_password(self):
        me = self.person()
        codes = [self.call(me, p, {"password": f"guess{i}", "new_password": "New-pass.2"}).json()["detail"]["code"]
                 for i, p in enumerate(["/v1/auth/change-password", "/v1/privacy/download", "/v1/privacy/delete"] * 5)]
        self.assertEqual(codes[-1], "too_many_attempts")
        self.assertEqual(self.call(me, "/v1/privacy/delete", {"password": PW}).status_code, 429)  # even the right one, for 15 minutes

    def test_a_google_account_uses_a_code_and_can_set_a_password(self):
        user = accounts.create_google_user("g@example.com", "Gee", "1990-01-01", True, db_path=self.db)
        me = main._auth_token_response(user)
        self.assertEqual(self.call(me, "/v1/auth/change-password", {"new_password": "New-pass.2"}).json()["detail"]["code"], "invalid_code")
        code = self.call(me, "/v1/auth/backup-email/confirm-code").json()["dev_code"]
        self.assertEqual(self.call(me, "/v1/auth/change-password", {"new_password": "weak", "confirm_code": code}).json()["detail"]["code"], "weak_password")
        got = self.call(me, "/v1/auth/change-password", {"new_password": "New-pass.2", "confirm_code": code})
        self.assertTrue(got.json()["user"]["has_password"])
        self.assertIn("access_token", self.sign_in("g@example.com", "New-pass.2"))
        self.assertEqual(self.call(got.json(), "/v1/privacy/delete", {"confirm_code": code}).status_code, 400)  # used up

    # ---------------------------------------------------------- download

    def test_the_file_holds_everything_and_nothing_secret(self):
        me = self.person()
        uid = self.fill(me)
        self.assertEqual(self.call(me, "/v1/privacy/download", {}).status_code, 400)
        path = self.call(me, "/v1/privacy/download", {"password": PW}).json()["path"]
        got = self.client.get(path)
        self.assertEqual((got.status_code, got.headers["cache-control"]), (200, "private, no-store"))
        bundle = zipfile.ZipFile(io.BytesIO(got.content))
        self.assertEqual(len([n for n in bundle.namelist() if n.startswith("Progress photos/")]), 3)
        self.assertIn("Profile picture.jpg", bundle.namelist())
        text, page = bundle.read("data.json").decode(), bundle.read("Read me first.html").decode()
        data = json.loads(text)
        self.assertEqual(data["saved_by_the_app"]["user_answers"], {"conditions": ["asthma"]})
        self.assertEqual((data["profile"]["bio"], data["leaderboard"]["nickname"], len(data["community"]["posts"])), ("I train at home", "AdaRuns", 1))
        self.assertEqual((data["checkins_and_workouts"][0]["what"], data["messages_to_us"][0]["text"]), ("checkin", "More walks"))
        for secret in ("pbkdf2", "scrypt", "password_hash", "token_hash", "code_hash", "ExponentPushToken", uid):
            self.assertNotIn(secret, text)
        self.assertNotIn("<script>", page)
        self.assertEqual(list(Path(tempfile.gettempdir()).glob("grove-data-*")), [])  # nothing stays on the server

    def test_the_link_ends(self):
        me = self.person()
        uid = me["user"]["id"]
        first = privacy.make_link(uid, self.db, NOW)
        second = privacy.make_link(uid, self.db, NOW)
        for token, when in ((first, NOW), (second, NOW + timedelta(minutes=16)), ("made-up", NOW)):
            with self.assertRaises(privacy.PrivacyError):
                privacy.open_link(token, self.db, when)
        for _ in range(3):
            self.assertEqual(privacy.open_link(second, self.db, NOW), uid)
        with self.assertRaises(privacy.PrivacyError):
            privacy.open_link(second, self.db, NOW)

    # ---------------------------------------------------------- delete

    def test_seven_days_to_change_your_mind(self):
        me, other = self.person(), self.sign_in()
        uid = self.fill(me)
        ben = accounts.create_google_user("ben@example.com", "Ben", "1990-01-01", True, db_path=self.db)["id"]
        leaderboard.join(ben, "BenRuns", "NG", self.db)
        community.join(ben, "BenRuns", community.RULES_VERSION, self.db)
        self.assertEqual(len(community.feed(ben, "everyone", "", self.db)["posts"]), 1)
        got = self.call(me, "/v1/privacy/delete", {"password": PW}).json()
        self.assertEqual(got["status"], "waiting")
        for session in (me, other):
            self.assertEqual(self.call(session, "/v1/auth/me", method="GET").status_code, 401)
        # Gone from view straight away.
        self.assertEqual(community.feed(ben, "everyone", "", self.db)["posts"], [])
        self.assertNotIn("AdaRuns", json.dumps(leaderboard.board(ben, "everyone", "week", self.db)))
        self.assertEqual(privacy.finish(self.db), 0)
        back = self.sign_in()
        self.assertTrue(back["deletion_cancelled"])
        self.assertNotIn("deletion_cancelled", self.sign_in())
        self.assertEqual(privacy.finish(self.db, datetime.now(timezone.utc) + timedelta(days=30)), 0)
        self.assertIsNotNone(accounts.get_user(uid, self.db))
        self.assertEqual(len(community.feed(ben, "everyone", "", self.db)["posts"]), 1)

    def test_after_seven_days_nothing_is_left(self):
        me = self.person()
        uid = self.fill(me)
        self.assertGreaterEqual(len(self.rows_about(uid, "ada@example.com")), 14)
        self.call(me, "/v1/privacy/delete", {"password": PW})
        self.assertEqual(privacy.finish(self.db, datetime.now(timezone.utc) + timedelta(days=7, minutes=1)), 1)
        self.assertEqual(self.rows_about(uid, "ada@example.com"), [])
        self.assertEqual([str(f) for f in Path(self.tmp.name).rglob("*") if uid in str(f) or f.suffix == ".jpg"], [])
        with closing(accounts.connect(self.db)) as conn:
            note = conn.execute("SELECT * FROM admin_audit_log WHERE action = 'account_deleted'").fetchone()
        self.assertEqual((note["target_id"], note["details"], note["ip"]), (None, "{}", None))
        self.assertEqual(self.sign_in().status_code, 401)
        self.person()  # the address is free again

    def test_at_once(self):
        me = self.person()
        uid = self.fill(me)
        self.assertEqual(self.call(me, "/v1/privacy/delete", {"password": PW, "at_once": True}).json(), {"status": "deleted"})
        self.assertEqual(self.rows_about(uid, "ada@example.com"), [])

    def test_a_stuck_file_is_tried_again_and_nobody_gets_back_in(self):
        me = self.person()
        uid = self.fill(me)
        with patch.object(profiles, "_file", side_effect=OSError("stuck")):
            self.assertEqual(self.call(me, "/v1/privacy/delete", {"password": PW, "at_once": True}).json(), {"status": "deleting"})
        self.assertEqual(self.sign_in().json()["detail"]["code"], "account_deleted")
        later = datetime.now(timezone.utc) + timedelta(hours=4)
        self.assertEqual(privacy.summary(self.db, later)["late"], 1)
        self.assertEqual(privacy.finish(self.db, later), 1)
        self.assertEqual(self.rows_about(uid, "ada@example.com"), [])

    def test_an_older_backup_does_not_bring_someone_back(self):
        me = self.person()
        uid = me["user"]["id"]
        self.call(me, "/v1/privacy/delete", {"password": PW, "at_once": True})
        with closing(accounts.connect(self.db)) as conn, conn:  # as if last night's copy was put back
            conn.execute("INSERT INTO users (id, email, password_hash, nickname, date_of_birth, sync_allowed, verified, created_at) VALUES (?, 'ada@example.com', 'x', 'Ada', '1990-01-01', 1, 1, 1)", (uid,))
        self.assertEqual(privacy.finish(self.db), 1)
        self.assertIsNone(accounts.get_user(uid, self.db))

    def test_staff_see_only_how_many(self):
        self.call(self.person(), "/v1/privacy/delete", {"password": PW})
        ben = self.person("ben@example.com")
        self.client.get(self.call(ben, "/v1/privacy/download", {"password": PW}).json()["path"])
        got = privacy.summary(self.db)
        self.assertEqual(got, {"waiting": 1, "late": 0, "downloaded": 1, "deleted": 0, "cancelled": 0})
        self.assertNotIn("@", json.dumps(got))


if __name__ == "__main__":
    unittest.main()
