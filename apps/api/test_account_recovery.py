import os
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

os.environ["WORKOUT_APP_DEV_CODES"] = "true"
os.environ["WORKOUT_APP_ENV"] = "development"
os.environ["GROVE_EMAIL_ENABLED"] = "0"

from apps.api import accounts, main


class TestAccountRecoveryAndTokens(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp.name) / "recovery.sqlite3"
        self._orig_db = os.environ.get("WORKOUT_APP_DB_PATH")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        accounts.init_db(self.db_path)
        self.client = TestClient(main.app)

    def tearDown(self):
        if self._orig_db is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self._orig_db
        self.tmp.cleanup()

    def _register_verified(self, email: str, dob: str = "1995-05-10", teen_consent=None):
        payload = {
            "email": email,
            "password": "StrongPass!1",
            "nickname": "Kemi",
            "date_of_birth": dob,
        }
        if teen_consent is not None:
            payload["teen_consent"] = teen_consent
        reg = self.client.post("/v1/auth/register", json=payload)
        self.assertEqual(reg.status_code, 200, reg.text)
        code = reg.json()["dev_code"]
        ver = self.client.post("/v1/auth/verify-email", json={"email": email, "code": code})
        self.assertEqual(ver.status_code, 200, ver.text)
        return ver.json()

    def test_refresh_token_renews_expired_access_token_and_logout_all_revokes(self):
        session = self._register_verified("ada@example.com")
        access_token = session["access_token"]
        refresh_token = session["refresh_token"]
        self.assertTrue(refresh_token)

        # Simulate expired access token via short-lived JWT
        expired_jwt = main.create_access_token(
            {"sub": session["user"]["id"], "age": 31, "tv": 0},
            expires_delta=timedelta(seconds=-10),
        )
        me_expired = self.client.get("/v1/auth/me", headers={"Authorization": f"Bearer {expired_jwt}"})
        self.assertEqual(me_expired.status_code, 401)

        # Refresh token seamlessly issues a brand-new access + refresh pair
        ref = self.client.post("/v1/auth/refresh", json={"refresh_token": refresh_token, "device_name": "iPhone"})
        self.assertEqual(ref.status_code, 200, ref.text)
        new_access = ref.json()["access_token"]
        new_refresh = ref.json()["refresh_token"]
        self.assertNotEqual(new_refresh, refresh_token)

        # Old refresh token cannot be reused (rotation protection)
        replay = self.client.post("/v1/auth/refresh", json={"refresh_token": refresh_token})
        self.assertEqual(replay.status_code, 401)

        # New access token works
        me_ok = self.client.get("/v1/auth/me", headers={"Authorization": f"Bearer {new_access}"})
        self.assertEqual(me_ok.status_code, 200)

        # Sign out on all devices invalidates both access and refresh tokens
        out_all = self.client.post("/v1/auth/logout-all", headers={"Authorization": f"Bearer {new_access}"})
        self.assertEqual(out_all.status_code, 200)
        self.assertEqual(self.client.get("/v1/auth/me", headers={"Authorization": f"Bearer {new_access}"}).status_code, 401)
        self.assertEqual(self.client.post("/v1/auth/refresh", json={"refresh_token": new_refresh}).status_code, 401)

    def test_backup_email_and_manual_recovery_request(self):
        session = self._register_verified("lost@example.com")
        headers = {"Authorization": f"Bearer {session['access_token']}"}

        # Add and verify backup email
        req_b = self.client.post("/v1/auth/backup-email", headers=headers, json={"backup_email": "backup@example.com"})
        self.assertEqual(req_b.status_code, 200)
        ver_b = self.client.post("/v1/auth/backup-email/verify", headers=headers, json={"code": req_b.json()["dev_code"]})
        self.assertEqual(ver_b.status_code, 200)
        self.assertEqual(ver_b.json()["user"]["backup_email"], "backup@example.com")

        # Recover via backup email and promote backup email to primary
        rec_req = self.client.post("/v1/auth/backup-recovery/request", json={"account_email": "lost@example.com"})
        self.assertEqual(rec_req.status_code, 200)
        rec_done = self.client.post(
            "/v1/auth/backup-recovery/complete",
            json={
                "account_email": "lost@example.com",
                "code": rec_req.json()["dev_code"],
                "new_password": "NewStrongPass!2",
                "switch_to_backup_email": True,
            },
        )
        self.assertEqual(rec_done.status_code, 200)
        self.assertEqual(rec_done.json()["user"]["email"], "backup@example.com")

        # Manual recovery request for someone without a backup email
        manual = self.client.post(
            "/v1/auth/recovery-request",
            json={
                "old_email": "old@example.com",
                "new_email": "new@example.com",
                "nickname": "Tunde",
                "details": "Joined in October, last workout Friday",
            },
        )
        self.assertEqual(manual.status_code, 200)
        self.assertEqual(manual.json()["status"], "received")

    def test_teen_turning_18_automatically_unlocks_sync(self):
        # Register a 17-year-old whose guardian has not yet allowed sync
        session = self._register_verified(
            "teen@example.com",
            dob="2009-06-01",
            teen_consent={"given": False, "sync_allowed": False},
        )
        self.assertFalse(session["user"]["sync_allowed"])

        # Simulate the day after the 18th birthday (2027-06-01)
        future_now = datetime(2027, 6, 2, 12, 0, tzinfo=timezone.utc)
        refreshed_user = accounts.login("teen@example.com", "StrongPass!1", db_path=self.db_path, now=future_now)
        self.assertTrue(refreshed_user["sync_allowed"])

    # 18 Dec 2026: security gaps found while checking Step 2.

    def test_forgot_password_also_ends_renewal_on_other_phones(self):
        """A reset signs every other phone out (owner, 9 Dec 2026), so an old phone's refresh token
        must stop working too, not only its access token."""
        other_phone = self._register_verified("reset@example.com")
        code = self.client.post("/v1/auth/forgot-password", json={"email": "reset@example.com"}).json()["dev_code"]
        done = self.client.post(
            "/v1/auth/reset-password",
            json={"email": "reset@example.com", "code": code, "new_password": "NewStrongPass!2"},
        )
        self.assertEqual(done.status_code, 200, done.text)
        old = self.client.post("/v1/auth/refresh", json={"refresh_token": other_phone["refresh_token"]})
        self.assertEqual(old.status_code, 401)
        here = self.client.post("/v1/auth/refresh", json={"refresh_token": done.json()["refresh_token"]})
        self.assertEqual(here.status_code, 200)

    def test_backup_recovery_answer_does_not_show_whether_an_account_exists(self):
        session = self._register_verified("known@example.com")
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        code = self.client.post(
            "/v1/auth/backup-email", headers=headers, json={"backup_email": "spare@example.com"}
        ).json()["dev_code"]
        self.client.post("/v1/auth/backup-email/verify", headers=headers, json={"code": code})
        with patch.object(accounts, "dev_codes_enabled", return_value=False):
            known = self.client.post("/v1/auth/backup-recovery/request", json={"account_email": "known@example.com"})
            unknown = self.client.post("/v1/auth/backup-recovery/request", json={"account_email": "nobody@example.com"})
        self.assertEqual(known.status_code, unknown.status_code)
        self.assertEqual(known.json(), unknown.json())

    def test_recovery_notice_goes_only_to_real_accounts_and_once_a_day(self):
        self._register_verified("real@example.com")

        def ask(old):
            res = self.client.post(
                "/v1/auth/recovery-request",
                json={"old_email": old, "new_email": "new@example.com", "nickname": "Kemi", "details": "Joined in May"},
            )
            self.assertEqual(res.status_code, 200, res.text)
            return res.json()["status"]

        with patch("apps.api.mailer.send_recovery_notice_email") as send:
            self.assertEqual(ask("stranger@example.com"), "received")
            send.assert_not_called()
            self.assertEqual(ask("real@example.com"), "received")
            self.assertEqual(ask("real@example.com"), "received")
            send.assert_called_once_with("real@example.com", "new@example.com")

    def test_changing_backup_email_keeps_the_old_one_until_the_new_one_is_confirmed(self):
        session = self._register_verified("swap@example.com")
        headers = {"Authorization": f"Bearer {session['access_token']}"}

        def ask(email):
            res = self.client.post("/v1/auth/backup-email", headers=headers, json={"backup_email": email})
            self.assertEqual(res.status_code, 200, res.text)
            return res.json()["dev_code"]

        def me():
            return self.client.get("/v1/auth/me", headers=headers).json()["user"]["backup_email"]

        self.client.post("/v1/auth/backup-email/verify", headers=headers, json={"code": ask("first@example.com")})
        self.assertEqual(me(), "first@example.com")
        code = ask("second@example.com")
        self.assertEqual(me(), "first@example.com")  # a typo must not cost the working one
        self.client.post("/v1/auth/backup-email/verify", headers=headers, json={"code": code})
        self.assertEqual(me(), "second@example.com")


if __name__ == "__main__":
    unittest.main()
