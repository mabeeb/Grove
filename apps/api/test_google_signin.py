import os
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from apps.api import accounts, main


def _dob_for_age(years: int) -> str:
    today = date.today()
    try:
        return today.replace(year=today.year - years).isoformat()
    except ValueError:
        return today.replace(year=today.year - years, day=28).isoformat()


class GoogleSignInTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "test_google.sqlite3"
        accounts.init_db(self.db_path)
        self._orig_default_db = accounts.default_db_path
        accounts.default_db_path = lambda: self.db_path  # type: ignore[assignment]
        self._env_patch = patch.dict(os.environ, {"WORKOUT_APP_GOOGLE_CLIENT_ID": "test-client-id.apps.googleusercontent.com"})
        self._env_patch.start()
        main.limiter.enabled = False
        self.client = TestClient(main.app)

    def tearDown(self) -> None:
        main.limiter.enabled = True
        self._env_patch.stop()
        accounts.default_db_path = self._orig_default_db  # type: ignore[assignment]
        self._tmp.cleanup()

    def test_wrong_audience_refused(self) -> None:
        with patch.object(main.google_id_token, "verify_oauth2_token", side_effect=ValueError("Wrong recipient")):
            res = self.client.post("/v1/auth/google", json={"id_token": "bad", "nonce": "n1"})
        self.assertEqual(res.status_code, 401)

    def test_unverified_email_refused(self) -> None:
        claims = {
            "iss": "https://accounts.google.com",
            "email": "unverified@example.com",
            "email_verified": False,
            "nonce": "n1",
            "sub": "sub-1",
        }
        with patch.object(main.google_id_token, "verify_oauth2_token", return_value=claims):
            res = self.client.post("/v1/auth/google", json={"id_token": "tok", "nonce": "n1"})
        self.assertEqual(res.status_code, 401)
        self.assertEqual(res.json()["detail"]["code"], "email_not_verified")

    def test_nonce_mismatch_refused(self) -> None:
        claims = {
            "iss": "accounts.google.com",
            "email": "user@example.com",
            "email_verified": True,
            "nonce": "other-nonce",
            "sub": "sub-1",
        }
        with patch.object(main.google_id_token, "verify_oauth2_token", return_value=claims):
            res = self.client.post("/v1/auth/google", json={"id_token": "tok", "nonce": "expected-nonce"})
        self.assertEqual(res.status_code, 401)
        self.assertEqual(res.json()["detail"]["code"], "invalid_nonce")

    def test_existing_account_signs_straight_in(self) -> None:
        with patch.dict(os.environ, {"WORKOUT_APP_DEV_CODES": "true"}):
            _user, code = accounts.register_user(
                email="ada@example.com",
                password="Password1!",
                nickname="Ada",
                date_of_birth=_dob_for_age(28),
                db_path=self.db_path,
            )
        accounts.verify_email("ada@example.com", code, db_path=self.db_path)
        claims = {
            "iss": "https://accounts.google.com",
            "email": "ada@example.com",
            "email_verified": True,
            "nonce": "n-existing",
            "sub": "sub-ada",
        }
        with patch.object(main.google_id_token, "verify_oauth2_token", return_value=claims):
            res = self.client.post("/v1/auth/google", json={"id_token": "tok", "nonce": "n-existing"})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "authenticated")
        self.assertTrue(body["user"]["verified"])
        self.assertIn("access_token", body)

    def test_new_account_details_needed_and_complete(self) -> None:
        claims = {
            "iss": "https://accounts.google.com",
            "email": "newuser@example.com",
            "email_verified": True,
            "given_name": "Chidi",
            "name": "Chidi Okafor",
            "nonce": "n-new",
            "sub": "sub-new",
        }
        with patch.object(main.google_id_token, "verify_oauth2_token", return_value=claims):
            res = self.client.post("/v1/auth/google", json={"id_token": "tok", "nonce": "n-new"})
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "details_needed")
        self.assertEqual(data["email"], "newuser@example.com")
        self.assertEqual(data["suggested_nickname"], "Chidi")
        self.assertIsNone(data["suggested_dob"])

        done = self.client.post(
            "/v1/auth/google/complete",
            json={
                "signup_token": data["signup_token"],
                "nickname": "Chidi",
                "date_of_birth": _dob_for_age(25),
            },
        )
        self.assertEqual(done.status_code, 200)
        authed = done.json()
        self.assertEqual(authed["status"], "authenticated")
        self.assertEqual(authed["user"]["nickname"], "Chidi")
        self.assertTrue(authed["user"]["verified"])

    def test_under_13_refused_and_teen_without_consent_gets_sync_off(self) -> None:
        claims = {
            "iss": "https://accounts.google.com",
            "email": "young@example.com",
            "email_verified": True,
            "nonce": "n-age",
            "sub": "sub-age",
        }
        with patch.object(main.google_id_token, "verify_oauth2_token", return_value=claims):
            res = self.client.post("/v1/auth/google", json={"id_token": "tok", "nonce": "n-age"})
        token = res.json()["signup_token"]

        too_young = self.client.post(
            "/v1/auth/google/complete",
            json={"signup_token": token, "nickname": "Kid", "date_of_birth": _dob_for_age(11)},
        )
        self.assertEqual(too_young.status_code, 403)
        self.assertEqual(too_young.json()["detail"]["code"], "too_young")

        teen = self.client.post(
            "/v1/auth/google/complete",
            json={
                "signup_token": token,
                "nickname": "Teen",
                "date_of_birth": _dob_for_age(15),
                "teen_consent": {"given": False, "sync_allowed": False},
            },
        )
        self.assertEqual(teen.status_code, 200)
        self.assertFalse(teen.json()["user"]["sync_allowed"])

    def test_expired_or_wrong_purpose_signup_token_refused(self) -> None:
        wrong_purpose = main.create_access_token({"sub": "u1", "purpose": "other"})
        res1 = self.client.post(
            "/v1/auth/google/complete",
            json={"signup_token": wrong_purpose, "nickname": "A", "date_of_birth": _dob_for_age(22)},
        )
        self.assertEqual(res1.status_code, 401)

        expired = main.create_access_token(
            {"purpose": "google_signup", "email": "exp@example.com"},
            expires_delta=timedelta(minutes=-1),
        )
        res2 = self.client.post(
            "/v1/auth/google/complete",
            json={"signup_token": expired, "nickname": "A", "date_of_birth": _dob_for_age(22)},
        )
        self.assertEqual(res2.status_code, 401)


if __name__ == "__main__":
    unittest.main()
