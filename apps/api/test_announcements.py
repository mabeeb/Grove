import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import MagicMock, patch

import requests
from fastapi.testclient import TestClient

from apps.api import accounts, admin, announcements, app_settings, leaderboard, main

STAFF = {"id": "stf_1", "email": "staff@example.com"}
NOW = datetime.now(timezone.utc)


def phone(n):
    return f"ExponentPushToken[{'a' * 20}{n:02d}]"


class AnnouncementsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "ann.sqlite3"
        self.env = {k: os.environ.get(k) for k in ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "GROVE_EMAIL_ENABLED")}
        os.environ.update(WORKOUT_APP_DB_PATH=str(self.db), WORKOUT_APP_DEV_CODES="true", GROVE_EMAIL_ENABLED="0")
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)
        self.sent = []
        self.answer = None  # what Expo answers instead of "ok"
        patcher = patch.object(announcements, "_post", side_effect=self.expo)
        patcher.start()
        self.addCleanup(patcher.stop)

    def tearDown(self):
        for key, value in self.env.items():
            os.environ.pop(key, None) if value is None else os.environ.__setitem__(key, value)
        self.tmp.cleanup()

    def expo(self, path, body):
        if isinstance(self.answer, Exception):
            raise self.answer
        if path == "getReceipts":
            return {i: {"status": "ok"} if i != "t0" else {"status": "error", "details": {"error": "DeviceNotRegistered"}} for i in body["ids"]}
        self.sent += body
        return self.answer or [{"status": "ok", "id": f"t{n}"} for n in range(len(body))]

    def person(self, n, born="1995-05-10", sync=True, level=None, token=None):
        uid = accounts.create_google_user(f"p{n}@example.com", "P", born, sync, db_path=self.db, now=NOW - timedelta(days=30))["id"]
        if level:
            accounts.put_user_state(uid, {leaderboard.PLAN_KEY: {"status": "plan", "level": level}}, self.db)
        if token:
            announcements.save_phone(uid, token, self.db)
        return uid

    def make(self, audience="everyone", push=True, send_at=None, title="Yoruba lessons", now=NOW):
        return announcements.create(title, "They are in the Library.", audience, push, send_at, STAFF, db_path=self.db, now=now)

    def cards(self, uid, now=NOW):
        return [c["title"] for c in announcements.for_person(uid, self.db, now)["cards"]]

    def test_who_sees_a_card(self):
        teen_born = (NOW - timedelta(days=15 * 366)).date().isoformat()
        adult, teen, gentle = self.person(1), self.person(2, teen_born), self.person(3, level="g")
        self.make(title="All")
        self.make("adults", title="Adults")
        self.make("level:g", title="Gentle")
        see = lambda uid: set(self.cards(uid))
        self.assertEqual((see(adult), see(teen), see(gentle)), ({"All", "Adults"}, {"All"}, {"All", "Adults", "Gentle"}))
        # Someone who joins later doesn't get old news, and cards go away by themselves.
        new = accounts.create_google_user("new@example.com", "N", "1990-01-01", True, db_path=self.db, now=NOW + timedelta(hours=1))["id"]
        self.assertEqual(self.cards(new, NOW + timedelta(hours=2)), [])
        self.assertEqual(self.cards(adult, NOW + timedelta(days=15)), [])

    def test_closing_a_card_and_teens_without_sync(self):
        adult, teen = self.person(1), self.person(2, "2012-01-01", sync=False)
        one = self.make()
        for uid in (adult, teen):
            announcements.mark_seen(uid, one, False, self.db)
            self.assertEqual(len(self.cards(uid)), 1)
            announcements.mark_seen(uid, one, True, self.db)
        self.assertEqual((self.cards(adult), len(self.cards(teen))), ([], 1))  # the phone remembers for the teen
        with accounts.connect(self.db) as conn:
            self.assertEqual([r["user_id"] for r in conn.execute("SELECT user_id FROM announcement_seen")], [adult])
        with self.assertRaises(announcements.AnnouncementError):
            announcements.save_phone(teen, phone(1), self.db)

    def test_alerts_go_once_to_the_right_phones(self):
        self.person(1, token=phone(1))
        self.person(2, "2012-01-01", token=phone(2))
        self.person(3)  # never said yes
        self.make("adults")
        self.assertTrue(announcements.send_due(self.db, NOW))
        self.assertFalse(announcements.send_due(self.db, NOW))
        self.assertEqual([(m["to"], m["title"], m["channelId"]) for m in self.sent], [(phone(1), "Yoruba lessons", "news")])
        self.make(push=False)
        announcements.send_due(self.db, NOW)
        self.assertEqual(len(self.sent), 1)

    def test_scheduled_waits_and_can_be_cancelled(self):
        uid = self.person(1, token=phone(1))
        later = int((NOW + timedelta(hours=3)).timestamp())
        one, two = self.make(send_at=later, title="One"), self.make(send_at=later, title="Two")
        announcements.send_due(self.db, NOW)
        self.assertEqual((self.sent, self.cards(uid)), ([], []))
        self.assertEqual(len(announcements.for_person(uid, self.db, NOW)["upcoming"]), 2)
        announcements.take_down(two, STAFF, db_path=self.db)
        announcements.send_due(self.db, NOW + timedelta(hours=3, seconds=5))
        self.assertEqual([m["data"]["announcement"] for m in self.sent], [one])
        self.assertEqual(self.cards(uid, NOW + timedelta(hours=4)), ["One"])

    def test_more_than_a_hundred_phones(self):
        uid = self.person(1)
        with accounts.connect(self.db) as conn:
            conn.executemany("INSERT INTO push_tokens VALUES (?, ?, 1)", [(f"ExponentPushToken[{n:022d}]", uid) for n in range(250)])
        self.make()
        while announcements.send_due(self.db, NOW):
            pass
        self.assertEqual((len(self.sent), len({m["to"] for m in self.sent})), (250, 250))

    def test_when_expo_is_down_it_tries_again_but_not_for_ever(self):
        self.person(1, token=phone(1))
        self.make()
        self.answer = requests.ConnectionError()
        self.assertFalse(announcements.send_due(self.db, NOW))
        self.answer = None
        announcements.send_due(self.db, NOW + timedelta(minutes=5))
        self.assertEqual(len(self.sent), 1)
        self.make()
        self.answer = requests.ConnectionError()
        announcements.send_due(self.db, NOW)
        self.answer = None
        announcements.send_due(self.db, NOW + timedelta(hours=7))
        self.assertEqual(len(self.sent), 1)

    def test_a_bad_request_or_timeout_is_never_sent_twice(self):
        self.person(1, token=phone(1))
        for error in (requests.HTTPError(response=MagicMock(status_code=400)), requests.ReadTimeout()):
            self.make()
            self.answer = error
            announcements.send_due(self.db, NOW)
            self.answer = None
            announcements.send_due(self.db, NOW + timedelta(minutes=1))
        self.assertEqual(self.sent, [])

    def test_phones_that_removed_the_app_are_forgotten(self):
        self.person(1, token=phone(1))
        self.person(2, token=phone(2))
        tokens = lambda: {r["token"] for r in accounts.connect(self.db).execute("SELECT token FROM push_tokens")}
        self.answer = [{"status": "ok", "id": "t9"}, {"status": "error", "details": {"error": "DeviceNotRegistered"}}]
        self.make()
        announcements.send_due(self.db, NOW)
        self.assertEqual(len(tokens()), 1)
        self.answer = None
        self.make()
        announcements.send_due(self.db, NOW)
        announcements.check_receipts(self.db, NOW + timedelta(minutes=10))
        self.assertEqual(len(tokens()), 1)  # too early to ask
        announcements.check_receipts(self.db, NOW + timedelta(minutes=16))
        self.assertEqual(tokens(), set())

    def test_the_switch_stops_alerts_and_keeps_cards(self):
        uid = self.person(1, token=phone(1))
        self.make()
        app_settings.save({"alerts": False}, STAFF, db_path=self.db)
        announcements.send_due(self.db, NOW)
        self.assertEqual((self.sent, len(self.cards(uid))), ([], 1))
        with self.assertRaises(announcements.AnnouncementError):
            self.make()
        app_settings.save({"alerts": True}, STAFF, db_path=self.db)
        announcements.send_due(self.db, NOW)
        self.assertEqual(self.sent, [])  # nothing old goes out when it's turned on again

    def test_a_phone_belongs_to_whoever_signed_in_last(self):
        one, two = self.person(1, token=phone(1)), self.person(2)
        announcements.save_phone(two, phone(1), self.db)
        with accounts.connect(self.db) as conn:
            self.assertEqual([r["user_id"] for r in conn.execute("SELECT user_id FROM push_tokens")], [two])
        for bad in ("", "hello", "ExponentPushToken[a b]", "https://evil.example"):
            with self.assertRaises(announcements.AnnouncementError):
                announcements.save_phone(one, bad, self.db)

    def test_signing_out_forgets_the_phone(self):
        uid = self.person(1, token=phone(1))
        count = lambda: accounts.connect(self.db).execute("SELECT COUNT(*) FROM push_tokens").fetchone()[0]
        self.client.post("/v1/auth/logout", json={"refresh_token": "x", "push_token": phone(1)})
        self.assertEqual(count(), 0)
        headers = {"Authorization": f"Bearer {main.create_access_token({'sub': uid, 'age': 31, 'tv': 0})}"}
        self.assertEqual(self.client.put("/v1/push/phone", headers=headers, json={"token": phone(1)}).status_code, 200)
        self.client.post("/v1/auth/logout-all", headers=headers)
        self.assertEqual(count(), 0)
        self.assertEqual(self.client.get("/v1/announcements").status_code, 401)

    def test_staff_list_hides_small_numbers(self):
        people = [self.person(n, token=phone(n)) for n in range(9)]
        one = self.make()
        announcements.mark_seen(people[0], one, False, self.db)
        self.assertEqual((announcements.for_staff(self.db)["items"][0]["seen_percent"], announcements.for_staff(self.db)["audiences"][0]["people"]), (None, None))
        announcements.mark_seen(self.person(9), one, True, self.db)
        out = announcements.for_staff(self.db)
        self.assertEqual((out["items"][0]["seen_percent"], out["audiences"][0]["people"], out["audiences"][0]["phones"]), (20, 10, None))

    def test_wrong_values_and_permissions(self):
        for kwargs in ({"audience": "pregnant"}, {"title": ""}, {"title": "x" * 61}, {"send_at": 5}, {"send_at": int((NOW + timedelta(days=90)).timestamp())}):
            with self.assertRaises(announcements.AnnouncementError):
                self.make(**kwargs)
        admin.ensure_built_in_roles(self.db)
        url, body = "/v1/admin/announcements", {"title": "Hi", "body": "There", "audience": "everyone"}

        def staff(role):
            with accounts.connect(self.db) as conn:
                conn.execute("INSERT INTO staff (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, 1)", (role, f"{role}@example.com", role, accounts.hash_password("StrongPass!1")))
                conn.execute("INSERT INTO staff_roles (staff_id, role_id, granted_at) VALUES (?, ?, 1)", (role, role))
            code = self.client.post("/v1/admin/auth/login", json={"email": f"{role}@example.com", "password": "StrongPass!1"}).json()["dev_code"]
            return {"Authorization": f"Bearer {self.client.post('/v1/admin/auth/verify', json={'email': f'{role}@example.com', 'code': code}).json()['access_token']}"}

        owner, moderator = staff("super_admin"), staff("moderator")
        self.assertEqual([self.client.post(url, headers=h, json=body).status_code for h in (owner, moderator, {})], [200, 403, 401])
        with patch.object(admin, "REAUTH_WINDOW_SECONDS", -1):
            self.assertEqual(self.client.post(url, headers=owner, json=body).json()["detail"]["code"], "reauth_required")
        new_id = self.client.get(url, headers=owner).json()["items"][0]["id"]
        self.assertEqual([self.client.post(f"{url}/{new_id}/take-down", headers=owner).status_code for _ in range(2)], [200, 404])


if __name__ == "__main__":
    unittest.main()
