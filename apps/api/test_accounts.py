import asyncio

import bcrypt
import os
from contextlib import closing
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi import BackgroundTasks, HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from starlette.requests import Request

from apps.api import accounts
from apps.api.main import (
    LoginRequest,
    RegisterRequest,
    ResendCodeRequest,
    TeenConsent,
    UserStatePayload,
    VerifyEmailRequest,
    get_current_user,
    login_user,
    read_current_user,
    register_user,
    resend_verification_code,
    verify_user_email,
    write_user_state,
)


def _req(path: str, ip: str = "10.0.0.1") -> Request:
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
            "server": ("127.0.0.1", 8000),
        }
    )


class AccountsApiTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "test_accounts.sqlite3"
        self._prev_db = os.environ.get("WORKOUT_APP_DB_PATH")
        self._prev_dev = os.environ.get("WORKOUT_APP_DEV_CODES")
        self._prev_env = os.environ.get("WORKOUT_APP_ENV")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        os.environ["WORKOUT_APP_DEV_CODES"] = "true"
        os.environ["WORKOUT_APP_ENV"] = "development"

    def tearDown(self):
        for key, prev in [
            ("WORKOUT_APP_DB_PATH", self._prev_db),
            ("WORKOUT_APP_DEV_CODES", self._prev_dev),
            ("WORKOUT_APP_ENV", self._prev_env),
        ]:
            if prev is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = prev
        self._tmp.cleanup()

    def test_register_verify_login_and_me_flow(self):
        body = register_user(
            RegisterRequest(
                email="Ada@Example.com ",
                password="Password-123",
                nickname="Ada",
                date_of_birth="1996-05-10",
            ),
            _req("/v1/auth/register", "10.0.1.1"),
        )
        self.assertEqual(body["status"], "verification_required")
        self.assertEqual(body["user"]["email"], "ada@example.com")
        self.assertFalse(body["user"]["verified"])
        code = body.get("dev_code")
        self.assertEqual(len(code), 6)

        # Cannot log in before verifying email: the right password is told to verify first
        with self.assertRaises(HTTPException) as early_ctx:
            login_user(
                LoginRequest(email="ada@example.com", password="Password-123"),
                _req("/v1/auth/login", "10.0.1.2"), BackgroundTasks(),
            )
        self.assertEqual(early_ctx.exception.status_code, 403)
        self.assertEqual(early_ctx.exception.detail["code"], "email_not_verified")

        # ...but a wrong password on the unverified account says nothing about the account
        with self.assertRaises(HTTPException) as wrong_ctx:
            login_user(
                LoginRequest(email="ada@example.com", password="WrongPassword1"),
                _req("/v1/auth/login", "10.0.1.6"), BackgroundTasks(),
            )
        self.assertEqual(wrong_ctx.exception.status_code, 401)
        self.assertEqual(wrong_ctx.exception.detail["code"], "invalid_credentials")

        # Wrong code fails
        wrong_code = "000000" if code != "000000" else "111111"
        with self.assertRaises(HTTPException) as bad_ctx:
            verify_user_email(
                VerifyEmailRequest(email="ada@example.com", code=wrong_code),
                _req("/v1/auth/verify-email", "10.0.1.3"),
            )
        self.assertEqual(bad_ctx.exception.status_code, 400)

        # Valid code succeeds and issues token
        v_body = verify_user_email(
            VerifyEmailRequest(email="ada@example.com", code=code),
            _req("/v1/auth/verify-email", "10.0.1.4"),
        )
        self.assertTrue(v_body["user"]["verified"])
        token = v_body["access_token"]
        self.assertTrue(token)

        # GET /v1/auth/me works with Bearer token
        claims = asyncio.run(
            get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=token))
        )
        me = read_current_user(_req("/v1/auth/me"), user=claims)
        self.assertEqual(me["user"]["nickname"], "Ada")

        # Login succeeds after verification
        logged = login_user(
            LoginRequest(email="ada@example.com", password="Password-123"),
            _req("/v1/auth/login", "10.0.1.5"), BackgroundTasks(),
        )
        self.assertIn("access_token", logged)

    def test_new_passwords_need_8_characters_a_letter_a_number_and_a_symbol(self):
        message = "Password must be at least 8 characters, with a letter, a number and a symbol (like - . |)."
        for weak in ["Short-1", "Password123", "password-pass", "12345678-9", "Pass word 12"]:
            with self.assertRaises(HTTPException, msg=weak) as ctx:
                register_user(
                    RegisterRequest(email="rule@example.com", password=weak, nickname="R", date_of_birth="1990-01-01"),
                    _req("/v1/auth/register", "10.0.8.1"),
                )
            self.assertEqual(ctx.exception.status_code, 400)
            self.assertEqual(ctx.exception.detail, {"code": "weak_password", "message": message})
        for good in ["Pass-word1", "abc.1234", "x|y|z|1|2", "Ōkè-2024"]:
            self.assertTrue(accounts.password_meets_rule(good), good)

    def test_long_passwords_work_with_no_maximum(self):
        # bcrypt reads only 72 bytes and bcrypt 5 refuses more: before 10 Dec 2026 a long password was a 500.
        long_password = "Grove-" + "x9" * 150 + "é" * 40
        now = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)
        _, code = accounts.register_user("long@example.com", long_password, "L", "1990-01-01", db_path=self.db_path, now=now)
        accounts.verify_email("long@example.com", code, db_path=self.db_path, now=now)
        self.assertEqual(accounts.login("long@example.com", long_password, db_path=self.db_path, now=now)["email"], "long@example.com")
        # The first 72 bytes alone are not enough (plain bcrypt would have accepted them).
        with self.assertRaises(accounts.AccountError):
            accounts.login("long@example.com", long_password[:72], db_path=self.db_path, now=now + timedelta(seconds=1))

    def test_passwords_made_before_the_rule_still_sign_in(self):
        now = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)
        legacy_hash = bcrypt.hashpw(b"Password123", bcrypt.gensalt()).decode("ascii")  # how hashes looked before
        accounts.init_db(self.db_path)
        with closing(accounts.connect(self.db_path)) as conn, conn:
            conn.execute(
                """INSERT INTO users (id, email, password_hash, nickname, date_of_birth, verified, sync_allowed, created_at)
                   VALUES ('old1', 'old@example.com', ?, 'Old', '1990-01-01', 1, 1, ?)""",
                (legacy_hash, int(now.timestamp())),
            )
        self.assertEqual(accounts.login("old@example.com", "Password123", db_path=self.db_path, now=now)["id"], "old1")
        with self.assertRaises(accounts.AccountError):
            accounts.login("old@example.com", "Password124", db_path=self.db_path, now=now)
        new_hash = accounts.hash_password("Password-123")
        self.assertTrue(new_hash.startswith(accounts.PREHASH_PREFIX))
        self.assertTrue(accounts.check_password("Password-123", new_hash))
        self.assertFalse(accounts.check_password("Password-124", new_hash))

    def test_unknown_email_and_wrong_password_look_the_same(self):
        register_user(
            RegisterRequest(email="bo@example.com", password="Password-123", nickname="Bo", date_of_birth="1990-01-01"),
            _req("/v1/auth/register", "10.0.2.1"),
        )
        answers = []
        for email, password, ip in [
            ("nobody@example.com", "Password-123", "10.0.2.2"),
            ("bo@example.com", "NotThePassword", "10.0.2.3"),
        ]:
            with self.assertRaises(HTTPException) as ctx:
                login_user(LoginRequest(email=email, password=password), _req("/v1/auth/login", ip), BackgroundTasks())
            answers.append((ctx.exception.status_code, ctx.exception.detail))
        self.assertEqual(answers[0], answers[1])
        self.assertEqual(answers[0][0], 401)
        self.assertEqual(answers[0][1]["message"], "Email or password is incorrect.")

    def _verified_user(self, email: str, now: datetime) -> None:
        _, code = accounts.register_user(email, "Password-123", "Lock", "1990-01-01", db_path=self.db_path, now=now)
        accounts.verify_email(email, code, db_path=self.db_path, now=now)

    def _login_code(self, email: str, password: str, now: datetime) -> str:
        try:
            accounts.login(email, password, db_path=self.db_path, now=now)
        except accounts.AccountError as err:
            return err.code
        return "ok"

    def test_ten_wrong_passwords_lock_the_email_for_15_minutes(self):
        start = datetime(2026, 12, 9, 12, 0, tzinfo=timezone.utc)
        self._verified_user("lock@example.com", start)
        codes = [self._login_code("lock@example.com", "Wrong-guess", start + timedelta(seconds=i)) for i in range(10)]
        self.assertEqual(codes, ["invalid_credentials"] * 9 + ["too_many_attempts"])
        tenth = start + timedelta(seconds=9)
        # Locked even with the right password, until 15 minutes after the 10th wrong one.
        self.assertEqual(self._login_code("lock@example.com", "Password-123", tenth + timedelta(minutes=1)), "too_many_attempts")
        self.assertEqual(
            self._login_code("lock@example.com", "Password-123", tenth + timedelta(minutes=15, seconds=-1)),
            "too_many_attempts",
        )
        self.assertEqual(self._login_code("lock@example.com", "Password-123", tenth + timedelta(minutes=15)), "ok")
        # A good sign-in starts the count again.
        later = tenth + timedelta(minutes=16)
        codes = [self._login_code("lock@example.com", "Wrong-guess", later + timedelta(seconds=i)) for i in range(9)]
        self.assertEqual(codes, ["invalid_credentials"] * 9)
        self.assertEqual(self._login_code("lock@example.com", "Password-123", later + timedelta(seconds=10)), "ok")
        self.assertEqual(self._login_code("lock@example.com", "Wrong-guess", later + timedelta(seconds=11)), "invalid_credentials")

    def test_wrong_passwords_more_than_15_minutes_apart_dont_add_up(self):
        start = datetime(2026, 12, 9, 12, 0, tzinfo=timezone.utc)
        self._verified_user("slow@example.com", start)
        for i in range(9):
            self.assertEqual(self._login_code("slow@example.com", "Wrong", start + timedelta(seconds=i)), "invalid_credentials")
        later = start + timedelta(minutes=15, seconds=9)
        self.assertEqual(self._login_code("slow@example.com", "Wrong", later), "invalid_credentials")
        self.assertEqual(self._login_code("slow@example.com", "Password-123", later + timedelta(seconds=1)), "ok")

    def test_emails_without_an_account_lock_the_same_way_and_arent_stored(self):
        start = datetime(2026, 12, 9, 12, 0, tzinfo=timezone.utc)
        codes = [self._login_code("Nobody@Example.com", "Guess", start + timedelta(seconds=i)) for i in range(10)]
        self.assertEqual(codes, ["invalid_credentials"] * 9 + ["too_many_attempts"])
        self.assertEqual(self._login_code("nobody@example.com", "Guess", start + timedelta(minutes=5)), "too_many_attempts")
        # Another email isn't affected.
        self.assertEqual(self._login_code("someone@example.com", "Guess", start + timedelta(minutes=5)), "invalid_credentials")
        with closing(accounts.connect(self.db_path)) as conn:
            saved = [tuple(r) for r in conn.execute("SELECT * FROM login_failures UNION ALL SELECT * FROM login_locks")]
        self.assertTrue(saved)
        self.assertFalse(any("example.com" in str(value) for row in saved for value in row))

    def test_lock_answer_over_http(self):
        self._verified_user("http-lock@example.com", datetime.now(timezone.utc))
        for _ in range(9):
            with self.assertRaises(HTTPException) as ctx:
                login_user(LoginRequest(email="http-lock@example.com", password="Wrong"), _req("/v1/auth/login", "10.0.9.1"), BackgroundTasks())
            self.assertEqual(ctx.exception.status_code, 401)
        with self.assertRaises(HTTPException) as ctx:
            login_user(LoginRequest(email="http-lock@example.com", password="Wrong"), _req("/v1/auth/login", "10.0.9.1"), BackgroundTasks())
        self.assertEqual(ctx.exception.status_code, 429)
        self.assertEqual(ctx.exception.detail["code"], "too_many_attempts")
        self.assertEqual(
            ctx.exception.detail["message"], "Too many sign-in attempts. Please wait 15 minutes and try again."
        )
        self.assertEqual(ctx.exception.headers, {"Retry-After": "900"})

    def test_wrong_code_tries_are_counted(self):
        now = datetime(2026, 12, 9, 12, 0, tzinfo=timezone.utc)
        _, code = accounts.register_user("tries@example.com", "Password-123", "T", "1990-01-01", db_path=self.db_path, now=now)
        wrong = "000000" if code != "000000" else "111111"
        for _ in range(accounts.MAX_CODE_ATTEMPTS):
            with self.assertRaises(accounts.AccountError):
                accounts.verify_email("tries@example.com", wrong, db_path=self.db_path, now=now)
        with closing(accounts.connect(self.db_path)) as conn:
            attempts = conn.execute("SELECT attempts FROM email_codes WHERE email = ?", ("tries@example.com",)).fetchone()[0]
        self.assertEqual(attempts, accounts.MAX_CODE_ATTEMPTS)
        # After 5 wrong tries even the right code is refused; a new code is needed.
        with self.assertRaises(accounts.AccountError) as ctx:
            accounts.verify_email("tries@example.com", code, db_path=self.db_path, now=now)
        self.assertEqual(ctx.exception.code, "invalid_code")
        new_code = accounts.resend_code("tries@example.com", db_path=self.db_path, now=now)
        self.assertTrue(accounts.verify_email("tries@example.com", new_code, db_path=self.db_path, now=now)["verified"])

    def test_validation_and_duplicate_checks(self):
        # Under 13 blocked
        with self.assertRaises(HTTPException) as young_ctx:
            register_user(
                RegisterRequest(
                    email="kid@example.com",
                    password="Password-123",
                    nickname="Kid",
                    date_of_birth="2018-01-01",
                ),
                _req("/v1/auth/register", "10.0.2.1"),
            )
        self.assertEqual(young_ctx.exception.status_code, 403)

        # Weak password blocked
        with self.assertRaises(HTTPException) as weak_ctx:
            register_user(
                RegisterRequest(
                    email="weak@example.com",
                    password="short",
                    nickname="Weak",
                    date_of_birth="1995-01-01",
                ),
                _req("/v1/auth/register", "10.0.2.2"),
            )
        self.assertEqual(weak_ctx.exception.status_code, 400)

        # Duplicate email blocked
        first = register_user(
            RegisterRequest(
                email="dup@example.com",
                password="Password-123",
                nickname="One",
                date_of_birth="1995-01-01",
            ),
            _req("/v1/auth/register", "10.0.2.3"),
        )
        self.assertEqual(first["status"], "verification_required")

        with self.assertRaises(HTTPException) as dup_ctx:
            register_user(
                RegisterRequest(
                    email="DUP@example.com",
                    password="Password-123",
                    nickname="Two",
                    date_of_birth="1995-01-01",
                ),
                _req("/v1/auth/register", "10.0.2.4"),
            )
        self.assertEqual(dup_ctx.exception.status_code, 409)

    def test_resend_rate_limit_and_prod_hides_dev_code(self):
        os.environ["WORKOUT_APP_ENV"] = "production"
        reg = register_user(
            RegisterRequest(
                email="prod@example.com",
                password="Password-123",
                nickname="Prod",
                date_of_birth="1990-02-02",
            ),
            _req("/v1/auth/register", "10.0.3.1"),
        )
        self.assertNotIn("dev_code", reg)

        now = datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc)
        _, code = accounts.register_user(
            "limit@example.com", "Password-123", "Lim", "1990-02-02", db_path=self.db_path, now=now
        )
        self.assertIsNone(code)
        for minute in (1, 2, 3, 4):
            accounts.resend_code("limit@example.com", db_path=self.db_path, now=now + timedelta(minutes=minute))
        with self.assertRaises(accounts.AccountError) as ctx:
            accounts.resend_code("limit@example.com", db_path=self.db_path, now=now + timedelta(minutes=5))
        self.assertEqual(ctx.exception.code, "too_many_codes")
        accounts.resend_code(
            "limit@example.com",
            db_path=self.db_path,
            now=now + timedelta(hours=1, seconds=1),
        )

    def test_registration_succeeds_when_the_email_cannot_be_sent(self):
        with patch.object(accounts, "can_send_email", return_value=True), patch.object(
            accounts, "send_verification_email", side_effect=RuntimeError("gmail is down")
        ):
            with self.assertLogs("apps.api.accounts", level="ERROR"):
                user, code = accounts.register_user(
                    "mailfail@example.com",
                    "Password-123",
                    "Mail",
                    "1990-02-02",
                    db_path=self.db_path,
                )
        self.assertFalse(user["verified"])
        self.assertIsNotNone(code)
        self.assertIsNotNone(accounts.get_user(user["id"], db_path=self.db_path))


    def test_teen_guardian_consent_controls_sync_allowed(self):
        teen_dob = f"{datetime.now(timezone.utc).year - 15}-06-15"
        # Teen without guardian consent gets sync_allowed=False and cannot push user_state
        no_sync = register_user(
            RegisterRequest(
                email="teennosync@example.com",
                password="Password-123",
                nickname="TeenNoSync",
                date_of_birth=teen_dob,
                teen_consent=TeenConsent(given=False, sync_allowed=False),
            ),
            _req("/v1/auth/register", "10.0.4.1"),
        )
        self.assertFalse(no_sync["user"]["sync_allowed"])
        verified = verify_user_email(
            VerifyEmailRequest(email="teennosync@example.com", code=no_sync["dev_code"]),
            _req("/v1/auth/verify-email", "10.0.4.2"),
        )
        self.assertFalse(verified["user"]["sync_allowed"])
        claims = asyncio.run(
            get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=verified["access_token"]))
        )
        with self.assertRaises(HTTPException) as sync_ctx:
            write_user_state(
                UserStatePayload(items={"@workout_app_answers": {"goal": "strength"}}),
                _req("/v1/user/state", "10.0.4.3"),
                user=claims,
            )
        self.assertEqual(sync_ctx.exception.status_code, 403)

        # Teen with guardian consent but missing guardian email is rejected
        with self.assertRaises(HTTPException) as bad_consent:
            register_user(
                RegisterRequest(
                    email="teenbad@example.com",
                    password="Password-123",
                    nickname="TeenBad",
                    date_of_birth=teen_dob,
                    teen_consent=TeenConsent(given=True, guardian_name="Jane Doe", sync_allowed=True),
                ),
                _req("/v1/auth/register", "10.0.4.4"),
            )
        self.assertEqual(bad_consent.exception.status_code, 400)

        # Teen with valid guardian consent gets sync_allowed=True
        with_sync = register_user(
            RegisterRequest(
                email="teenyes@example.com",
                password="Password-123",
                nickname="TeenYes",
                date_of_birth=teen_dob,
                teen_consent=TeenConsent(
                    given=True,
                    guardian_name="Jane Doe",
                    guardian_email="jane@example.com",
                    consent_date="2026-12-04",
                    sync_allowed=True,
                ),
            ),
            _req("/v1/auth/register", "10.0.4.5"),
        )
        self.assertTrue(with_sync["user"]["sync_allowed"])


    def test_resend_invalidates_previous_code_and_wal_enabled(self):
        _, first_code = accounts.register_user(
            "rotate@example.com", "Password-123", "Rot", "1990-02-02", db_path=self.db_path
        )
        second_code = accounts.resend_code("rotate@example.com", db_path=self.db_path)
        self.assertNotEqual(first_code, second_code)
        with self.assertRaises(accounts.AccountError):
            accounts.verify_email("rotate@example.com", first_code, db_path=self.db_path)
        verified = accounts.verify_email("rotate@example.com", second_code, db_path=self.db_path)
        self.assertTrue(verified["verified"])
        with accounts.connect(self.db_path) as conn:
            mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        self.assertEqual(mode.lower(), "wal")


if __name__ == "__main__":
    unittest.main()
