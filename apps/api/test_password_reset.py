"""'Forgot password?' (build queue item 1, step 4d) and whether codes were emailed."""
import os
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi import BackgroundTasks, HTTPException
from starlette.requests import Request

from apps.api import accounts
from apps.api.main import (
    ForgotPasswordRequest,
    RegisterRequest,
    ResendCodeRequest,
    ResetPasswordRequest,
    create_access_token,
    forgot_password,
    register_user,
    resend_verification_code,
    reset_password,
    verify_token,
)


def _req(path: str, ip: str) -> Request:
    return Request(
        {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "POST",
            "scheme": "http",
            "path": path,
            "raw_path": path.encode("ascii"),
            "query_string": b"",
            "headers": [],
            "client": (ip, 50000),
            "server": ("testserver", 80),
        }
    )


class PasswordResetTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "reset.sqlite3"
        self._prev = {k: os.environ.get(k) for k in ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "WORKOUT_APP_ENV")}
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        os.environ["WORKOUT_APP_DEV_CODES"] = "true"
        os.environ["WORKOUT_APP_ENV"] = "development"
        self.now = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)
        _, code = accounts.register_user("ada@example.com", "Old-pass1", "Ada", "1990-01-01", db_path=self.db_path, now=self.now)
        accounts.verify_email("ada@example.com", code, db_path=self.db_path, now=self.now)

    def tearDown(self):
        for key, prev in self._prev.items():
            if prev is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = prev
        self._tmp.cleanup()

    def _token(self):
        return accounts.login("ada@example.com", "Old-pass1", db_path=self.db_path, now=self.now)

    def test_forgot_password_answers_the_same_for_every_email(self):
        answers = []
        for email, ip in [("ada@example.com", "10.1.0.1"), ("nobody@example.com", "10.1.0.2")]:
            tasks = BackgroundTasks()
            resp = forgot_password(ForgotPasswordRequest(email=email), _req("/v1/auth/forgot-password", ip), tasks)
            answers.append((resp["status"], len(tasks.tasks)))
            if email == "ada@example.com":
                self.assertRegex(resp["dev_code"], r"^\d{6}$")  # laptop test codes only
                self.assertEqual(tasks.tasks[0].args[2], "reset_password")
            else:
                self.assertNotIn("dev_code", resp)
        self.assertEqual(answers, [("code_sent_if_account", 1), ("code_sent_if_account", 0)])

    def test_test_codes_never_show_in_production(self):
        os.environ["WORKOUT_APP_ENV"] = "production"
        resp = forgot_password(ForgotPasswordRequest(email="ada@example.com"), _req("/v1/auth/forgot-password", "10.1.0.3"), BackgroundTasks())
        self.assertEqual(resp, {"status": "code_sent_if_account"})

    def test_reset_sets_the_new_password_and_signs_other_phones_out(self):
        old_session = verify_token(create_access_token({"sub": accounts.login("ada@example.com", "Old-pass1", db_path=self.db_path, now=self.now)["id"], "tv": 0}))
        self.assertIsNotNone(old_session)
        old_style = create_access_token({"sub": old_session["sub"]})  # a token from before 10 Dec 2026, no "tv"
        self.assertIsNotNone(verify_token(old_style))

        code = accounts.request_password_reset("ada@example.com", db_path=self.db_path)  # real time: the route uses it
        resp = reset_password(
            ResetPasswordRequest(email="ada@example.com", code=code, new_password="New-pass2"),
            _req("/v1/auth/reset-password", "10.1.0.4"), BackgroundTasks(),
        )
        self.assertIn("access_token", resp)  # signed in straight away
        self.assertIsNotNone(verify_token(resp["access_token"]))
        self.assertIsNone(verify_token(old_style))  # other phones are signed out
        self.assertEqual(accounts.login("ada@example.com", "New-pass2", db_path=self.db_path)["email"], "ada@example.com")
        with self.assertRaises(accounts.AccountError):
            accounts.login("ada@example.com", "Old-pass1", db_path=self.db_path)
        # The code works once.
        with self.assertRaises(accounts.AccountError) as ctx:
            accounts.reset_password("ada@example.com", code, "Other-pass3", db_path=self.db_path)
        self.assertEqual(ctx.exception.code, "invalid_code")

    def test_wrong_codes_count_and_a_weak_password_does_not_use_a_try(self):
        code = accounts.request_password_reset("ada@example.com", db_path=self.db_path, now=self.now)
        wrong = "000000" if code != "000000" else "111111"
        with self.assertRaises(HTTPException) as ctx:
            reset_password(
                ResetPasswordRequest(email="ada@example.com", code=code, new_password="password"),
                _req("/v1/auth/reset-password", "10.1.0.5"), BackgroundTasks(),
            )
        self.assertEqual(ctx.exception.detail["code"], "weak_password")
        for _ in range(accounts.MAX_CODE_ATTEMPTS):
            with self.assertRaises(accounts.AccountError):
                accounts.reset_password("ada@example.com", wrong, "New-pass2", db_path=self.db_path, now=self.now)
        with self.assertRaises(accounts.AccountError):
            accounts.reset_password("ada@example.com", code, "New-pass2", db_path=self.db_path, now=self.now)
        self.assertEqual(accounts.login("ada@example.com", "Old-pass1", db_path=self.db_path, now=self.now)["email"], "ada@example.com")

    def test_codes_expire_and_unknown_emails_get_the_wrong_code_answer(self):
        code = accounts.request_password_reset("ada@example.com", db_path=self.db_path, now=self.now)
        with self.assertRaises(accounts.AccountError) as ctx:
            accounts.reset_password("ada@example.com", code, "New-pass2", db_path=self.db_path, now=self.now + timedelta(minutes=21))
        self.assertEqual(ctx.exception.code, "invalid_code")
        with self.assertRaises(accounts.AccountError) as ctx:
            accounts.reset_password("nobody@example.com", "123456", "New-pass2", db_path=self.db_path, now=self.now)
        self.assertEqual(ctx.exception.code, "invalid_code")

    def test_reset_clears_the_wrong_password_lock_and_verifies_the_email(self):
        for i in range(accounts.MAX_LOGIN_FAILURES):
            try:
                accounts.login("ada@example.com", "Wrong-1", db_path=self.db_path, now=self.now + timedelta(seconds=i))
            except accounts.AccountError:
                pass
        with self.assertRaises(accounts.AccountError) as ctx:
            accounts.login("ada@example.com", "Old-pass1", db_path=self.db_path, now=self.now + timedelta(minutes=1))
        self.assertEqual(ctx.exception.code, "too_many_attempts")
        code = accounts.request_password_reset("ada@example.com", db_path=self.db_path, now=self.now + timedelta(minutes=1))
        accounts.reset_password("ada@example.com", code, "New-pass2", db_path=self.db_path, now=self.now + timedelta(minutes=1))
        self.assertEqual(accounts.login("ada@example.com", "New-pass2", db_path=self.db_path, now=self.now + timedelta(minutes=2))["email"], "ada@example.com")

        _, first = accounts.register_user("bo@example.com", "Bo-pass1", "Bo", "1990-01-01", db_path=self.db_path, now=self.now)
        code = accounts.request_password_reset("bo@example.com", db_path=self.db_path, now=self.now)
        self.assertTrue(accounts.reset_password("bo@example.com", code, "Bo-pass22", db_path=self.db_path, now=self.now)["verified"])

    def test_too_many_codes_still_answers_the_same(self):
        for minute in range(accounts.MAX_CODES_PER_HOUR - 1):  # the sign-up code in setUp counts too
            self.assertIsNotNone(accounts.request_password_reset("ada@example.com", db_path=self.db_path, now=self.now + timedelta(minutes=minute)))
        self.assertIsNone(accounts.request_password_reset("ada@example.com", db_path=self.db_path, now=self.now + timedelta(minutes=10)))
        resp = forgot_password(ForgotPasswordRequest(email="ada@example.com"), _req("/v1/auth/forgot-password", "10.1.0.6"), BackgroundTasks())
        self.assertEqual(resp["status"], "code_sent_if_account")


class EmailSentTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self._prev = {k: os.environ.get(k) for k in ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "WORKOUT_APP_ENV")}
        os.environ["WORKOUT_APP_DB_PATH"] = str(Path(self._tmp.name) / "mail.sqlite3")
        os.environ["WORKOUT_APP_DEV_CODES"] = "false"
        os.environ["WORKOUT_APP_ENV"] = "development"

    def tearDown(self):
        for key, prev in self._prev.items():
            if prev is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = prev
        self._tmp.cleanup()

    def test_sign_up_and_resend_say_whether_the_email_went_out(self):
        with patch.object(accounts, "can_send_email", return_value=True), patch.object(
            accounts, "send_verification_email", side_effect=RuntimeError("invalid_grant: Token has been expired or revoked.")
        ), self.assertLogs("apps.api.accounts", level="ERROR"):
            resp = register_user(
                RegisterRequest(email="mail@example.com", password="Mail-pass1", nickname="M", date_of_birth="1990-01-01"),
                _req("/v1/auth/register", "10.2.0.1"),
            )
        self.assertIs(resp["email_sent"], False)
        self.assertNotIn("dev_code", resp)
        with patch.object(accounts, "can_send_email", return_value=True), patch.object(accounts, "send_verification_email") as sent:
            resp = resend_verification_code(ResendCodeRequest(email="mail@example.com"), _req("/v1/auth/resend-code", "10.2.0.2"))
        self.assertIs(resp["email_sent"], True)
        self.assertEqual(sent.call_args.args[0], "mail@example.com")
        self.assertRegex(sent.call_args.args[1], r"^\d{6}$")

    def test_reset_emails_use_the_reset_wording(self):
        with patch.object(accounts, "can_send_email", return_value=True), patch.object(
            accounts, "send_password_reset_email"
        ) as reset_mail, patch.object(accounts, "send_verification_email") as verify_mail:
            self.assertTrue(accounts.deliver_code("a@example.com", "123456", "reset_password"))
        reset_mail.assert_called_once_with("a@example.com", "123456")
        verify_mail.assert_not_called()


if __name__ == "__main__":
    unittest.main()
