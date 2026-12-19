import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import Mock, patch

from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
import jwt

from apps.api import accounts, admin, app_settings, insights, main, staff_alerts, webpush

NOW = datetime(2026, 12, 19, 12, tzinfo=timezone.utc)
P256 = "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4"
AUTH = "BTBZMqHH6r4Tts7J_aSIgg"
ENDPOINT = "https://fcm.googleapis.com/fcm/send/abc"


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "alerts.sqlite3"
        names = ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "GROVE_EMAIL_ENABLED", "WORKOUT_APP_PUSH_KEY_FILE")
        self.env = {k: os.environ.get(k) for k in names}
        os.environ.update(WORKOUT_APP_DB_PATH=str(self.db), WORKOUT_APP_DEV_CODES="true", GROVE_EMAIL_ENABLED="0", WORKOUT_APP_PUSH_KEY_FILE=str(Path(self.tmp.name) / "push.key"))
        webpush._key = None
        accounts.init_db(self.db)
        insights._cache.clear()
        main.limiter.reset()
        self.sent, self.mails = [], []
        self.answer = Mock(status_code=201)
        for target, side in ((webpush.requests, None),):
            p = patch.object(target, "post", side_effect=self._post)
            p.start()
            self.addCleanup(p.stop)
        p = patch.object(staff_alerts.mailer, "send_staff_alert", side_effect=lambda to, title, body: self.mails.append((to, title, body)) or True)
        p.start()
        self.addCleanup(p.stop)

    def _post(self, url, **kwargs):
        self.sent.append((url, kwargs))
        if isinstance(self.answer, Exception):
            raise self.answer
        return self.answer

    def tearDown(self):
        webpush._key = None
        for key, value in self.env.items():
            os.environ.pop(key, None) if value is None else os.environ.__setitem__(key, value)
        self.tmp.cleanup()

    def staff(self, staff_id, role, email=None, status="active"):
        admin.ensure_built_in_roles(self.db)
        with accounts.connect(self.db) as conn:
            cols = {r["name"] for r in conn.execute("PRAGMA table_info(staff)")}
            row = {"id": staff_id, "email": email or f"{staff_id}@example.com", "name": staff_id, "password_hash": "x", "status": status, "created_at": 1}
            row = {k: v for k, v in row.items() if k in cols}
            conn.execute(f"INSERT INTO staff ({','.join(row)}) VALUES ({','.join('?' * len(row))})", list(row.values()))
            cols = {r["name"] for r in conn.execute("PRAGMA table_info(staff_roles)")}
            link = {k: v for k, v in {"staff_id": staff_id, "role_id": role, "granted_by": staff_id, "granted_at": 1, "created_at": 1}.items() if k in cols}
            conn.execute(f"INSERT INTO staff_roles ({','.join(link)}) VALUES ({','.join('?' * len(link))})", list(link.values()))

    def ask(self, old="old@example.com"):
        return accounts.create_recovery_request(old, "new@example.com", "Kay", "Joined in October, last workout Friday", self.db, NOW)["id"]

    def round(self, minutes=0):
        self.sent.clear(), self.mails.clear()
        return staff_alerts.one_round(self.db, NOW + timedelta(minutes=minutes))


class StaffAlertsTest(Base):
    def test_only_people_who_may_answer_are_told_and_again_until_it_is_done(self):
        self.staff("sup", "support"), self.staff("mod", "moderator"), self.staff("gone", "support", status="disabled")
        staff_alerts.add_device("sup", ENDPOINT, P256, AUTH, "Laptop", self.db)
        self.assertEqual(self.round(), 0)
        request = self.ask()
        self.assertEqual(self.round(1), 1)
        self.assertEqual(len(self.sent), 1)
        self.assertEqual(self.mails, [("sup@example.com", "New request", "1 account recovery.")])
        # Quiet in between, then again every hour; emails every three.
        self.assertEqual(self.round(30), 0)
        self.assertEqual((self.round(61), len(self.sent), self.mails), (1, 1, []))
        self.round(125)
        self.assertEqual((self.round(186), self.mails), (1, [("sup@example.com", "1 request is still waiting", "1 account recovery.")]))
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE recovery_requests SET status = 'rejected' WHERE id = ?", (request,))
        self.assertEqual((self.round(400), self.sent, self.mails), (0, [], []))

    def test_a_second_request_is_told_at_once_and_a_burst_comes_as_one(self):
        self.staff("sup", "support")
        staff_alerts.add_device("sup", ENDPOINT, P256, AUTH, "", self.db)
        self.ask()
        self.round()
        self.ask("two@example.com"), self.ask("three@example.com")
        self.round(0.5)
        self.assertEqual((self.sent, self.mails), ([], []))
        self.round(2)
        self.assertEqual((len(self.sent), self.mails), (1, []))
        self.round(11)
        self.assertEqual((self.sent, self.mails), ([], [("sup@example.com", "New request: 3 waiting", "3 account recoveries.")]))

    def test_the_time_between_reminders_is_a_setting_phones_never_see(self):
        boss = {"id": "boss", "email": "boss@example.com"}
        self.staff("sup", "support")
        staff_alerts.add_device("sup", ENDPOINT, P256, AUTH, "", self.db)
        app_settings.save({"staff_reminder_minutes": 15}, boss, db_path=self.db)
        for wrong in (1, True, "60", None):
            with self.assertRaises(app_settings.SettingsError):
                app_settings.save({"staff_reminder_minutes": wrong}, boss, db_path=self.db)
        self.assertNotIn("staff_reminder_minutes", app_settings.config(self.db))
        self.ask()
        self.round()
        self.assertEqual((self.round(16), len(self.sent)), (1, 1))

    def test_a_phone_with_the_same_email_rings_with_the_computer_off(self):
        self.staff("sup", "support", email="sup@example.com")
        accounts.register_user("sup@example.com", "StrongPass!1", "Sup", "1990-01-01", db_path=self.db)
        with accounts.connect(self.db) as conn:
            user = conn.execute("SELECT id FROM users").fetchone()["id"]
            conn.execute("INSERT INTO push_tokens (token, user_id, created_at) VALUES ('ExponentPushToken[aaaaaaaaaaaa]', ?, 1)", (user,))
        self.ask()
        with patch.object(staff_alerts.announcements, "_post") as post:
            self.round()
            post.assert_not_called()  # an address nobody proved is theirs gets nothing
            with accounts.connect(self.db) as conn:
                conn.execute("UPDATE users SET verified = 1")
            self.round(61)
        sent = post.call_args.args[1][0]
        self.assertEqual((sent["to"], sent["sound"], sent["priority"]), ("ExponentPushToken[aaaaaaaaaaaa]", "default", "high"))
        self.assertNotIn("old@example.com", str(sent))

    def test_a_browser_that_turned_alerts_off_is_forgotten_and_offline_tries_again_soon(self):
        self.staff("sup", "support")
        staff_alerts.add_device("sup", ENDPOINT, P256, AUTH, "", self.db)
        self.ask()
        self.answer = webpush.requests.ConnectionError()
        self.round()
        self.assertEqual((self.round(3), self.sent), (0, []))
        self.round(6)
        self.assertEqual(len(self.sent), 1)
        self.answer = Mock(status_code=410)
        self.round(12)
        self.round(90)
        self.assertEqual(self.sent, [])

    def test_the_alert_never_goes_to_an_address_that_is_not_a_browsers(self):
        self.staff("sup", "support")
        for bad in ("http://fcm.googleapis.com/x", "https://example.com/x", "https://127.0.0.1/x", "https://fcm.googleapis.com.evil.com/x", "https://a@fcm.googleapis.com/x", "https://fcm.googleapis.com:8000/x", "nonsense"):
            with self.assertRaises(staff_alerts.StaffAlertError, msg=bad):
                staff_alerts.add_device("sup", bad, P256, AUTH, "", self.db)
        with self.assertRaises(staff_alerts.StaffAlertError):
            staff_alerts.add_device("sup", ENDPOINT, "AAAA", AUTH, "", self.db)

    def test_one_person_cannot_remove_anothers_computer(self):
        self.staff("a", "support"), self.staff("b", "support")
        staff_alerts.add_device("a", ENDPOINT, P256, AUTH, "", self.db)
        staff_alerts.remove_device("b", ENDPOINT, self.db)
        self.assertEqual(len(staff_alerts.status({"id": "a", "email": "a@example.com"}, self.db)["devices"]), 1)
        staff_alerts.remove_device("a", ENDPOINT, self.db)
        self.assertEqual(staff_alerts.status({"id": "a", "email": "a@example.com"}, self.db)["devices"], [])

    def test_the_numbers_in_the_menu(self):
        self.ask()
        self.assertEqual(staff_alerts.for_staff(["users.recover"], self.db), {"kinds": {"recovery": 1}, "pages": {"/requests": 1}, "total": 1})
        self.assertEqual(staff_alerts.for_staff(["content.edit"], self.db)["total"], 0)
        self.assertEqual(TestClient(main.app).get("/v1/admin/waiting").status_code, 401)


class WebPushTest(Base):
    def test_the_seal_matches_the_example_in_the_standard(self):
        """RFC 8291, appendix A."""
        own = ec.derive_private_key(int.from_bytes(webpush.unb64("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw"), "big"), ec.SECP256R1())
        sealed = webpush.seal(b"When I grow up, I want to be a watermelon", P256, AUTH, webpush.unb64("DGv6ra1nlYgDCS1FRnbzlw"), own)
        self.assertEqual(webpush.b64(sealed), "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN")

    def test_every_message_is_signed_for_one_place_with_our_own_key(self):
        webpush.send({"endpoint": ENDPOINT, "p256dh": P256, "auth": AUTH}, {"title": "T"}, "coach@example.com")
        headers = self.sent[0][1]["headers"]
        ticket = headers["Authorization"].split("t=")[1].split(",")[0]
        claims = jwt.decode(ticket, webpush._load().public_key(), algorithms=["ES256"], audience="https://fcm.googleapis.com")
        self.assertEqual(claims["sub"], "mailto:coach@example.com")
        self.assertFalse(self.sent[0][1]["allow_redirects"])
        self.assertEqual(webpush.key_file().stat().st_mode & 0o777, 0o600)
        before = webpush.public_key()
        webpush._key = None
        self.assertEqual(webpush.public_key(), before)  # the same key after a restart


if __name__ == "__main__":
    unittest.main()
