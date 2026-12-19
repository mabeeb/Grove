"""Tries to break in, the way an attacker would. Each test is a hole that was open, or must never open."""

import base64
from contextlib import closing
from datetime import datetime, timedelta, timezone
from io import BytesIO
import os
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
import jwt
from PIL import Image

from apps.api import accounts, admin, main, shield

PASSWORD = "StrongPass!1"
DAY = 86400


class SecurityTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "app.sqlite3"
        patcher = patch.dict(os.environ, {
            "WORKOUT_APP_DB_PATH": str(self.db), "WORKOUT_APP_DEV_CODES": "true", "GROVE_EMAIL_ENABLED": "0",
            "WORKOUT_APP_PHOTOS_DIR": f"{self.tmp.name}/photos",
        })
        patcher.start()
        os.environ.pop("GROVE_SETUP_CODE", None)
        self.addCleanup(self.tmp.cleanup)
        self.addCleanup(patcher.stop)
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app, client=("203.0.113.9", 4000), raise_server_exceptions=False)

    def member(self, email="kemi@example.com"):
        _user, code = accounts.register_user(email, PASSWORD, "Kemi", "1995-05-10", db_path=self.db)
        return accounts.verify_email(email, code, db_path=self.db)

    def signed_in(self, email="kemi@example.com"):
        user = self.member(email)
        return user, {"Authorization": f"Bearer {main._auth_token_response(user)['access_token']}"}

    def staff(self, email="owner@example.com"):
        owner = admin.bootstrap_super_admin(email, "Owner", PASSWORD, db_path=self.db)
        return owner, {"Authorization": f"Bearer {main._create_staff_token(owner['id'])}"}

    def hire(self, owner, email, *roles):
        invite = admin.invite_staff(email=email, name="", role_ids=list(roles), actor=owner, db_path=self.db)
        return admin.accept_staff_invite(token=invite["invite_token"], password=PASSWORD, db_path=self.db)

    # ---------------------------------------------------------- made-up and mixed-up tokens

    def test_only_a_members_own_token_counts_as_a_member(self):
        user, headers = self.signed_in()
        self.assertEqual(self.client.get("/v1/auth/me", headers=headers).status_code, 200)
        soon = datetime.now(timezone.utc) + timedelta(hours=1)
        _owner, staff_headers = self.staff()
        bad = {
            "signed with another key": jwt.encode({"sub": user["id"], "tv": 0, "exp": soon}, "x" * 40, algorithm="HS256"),
            "not signed": jwt.encode({"sub": user["id"], "tv": 0, "exp": soon}, "", algorithm="none"),
            "never ends": jwt.encode({"sub": user["id"], "tv": 0}, main.SECRET_KEY, algorithm="HS256"),
            "already ended": main.create_access_token({"sub": user["id"], "tv": 0}, timedelta(seconds=-5)),
            "nobody's": main.create_access_token({"sub": "f" * 32, "tv": 0}),
            "no person in it": main.create_access_token({"tv": 0}),
            "a Google sign-up": main.create_access_token({"purpose": "google_signup", "email": user["email"], "sub": user["id"], "tv": 0}),
            "staff": staff_headers["Authorization"][7:],
        }
        for why, token in bad.items():
            with self.subTest(why):
                self.assertEqual(self.client.get("/v1/user/state", headers={"Authorization": f"Bearer {token}"}).status_code, 401)

    def test_a_member_is_never_staff(self):
        self.staff()
        _user, headers = self.signed_in()
        routes = [r for r in main.app.routes if getattr(r, "path", "").startswith("/v1/admin/") and "/auth/" not in r.path and "accept-invite" not in r.path]
        self.assertGreater(len(routes), 40)
        for route in routes:
            for method in route.methods - {"HEAD"}:
                for who in ({}, headers):
                    main.limiter.reset()
                    with self.subTest(f"{method} {route.path}", signed_in=bool(who)):
                        self.assertEqual(self.client.request(method, route.path, headers=who, json={}).status_code, 401)

    def test_every_private_address_asks_for_a_sign_in(self):
        """A new address must be added here on purpose before it can be open to everyone."""
        open_to_all = {
            "/", "/health", "/docs", "/docs/oauth2-redirect", "/redoc", "/openapi.json", "/v1/app/config", "/v1/content/bundle", "/v1/content/media/{media_id}",
            "/v1/focus-workouts", "/v1/focus-workouts/{workout_id}", "/v1/plan/pick", "/v1/checkin/evaluate", "/v1/today", "/v1/today/swap-options",
            "/v1/streaks", "/v1/progression/state", "/v1/progression/start", "/v1/progression/close-week", "/v1/progression/move-feedback",
            "/v1/progression/return", "/v1/auth/register", "/v1/auth/verify-email", "/v1/auth/resend-code", "/v1/auth/forgot-password",
            "/v1/auth/reset-password", "/v1/auth/login", "/v1/auth/google", "/v1/auth/google/complete", "/v1/auth/refresh", "/v1/auth/logout",
            "/v1/privacy/file/{token}", "/v1/auth/backup-recovery/request", "/v1/auth/backup-recovery/complete", "/v1/auth/recovery-request", "/v1/admin/auth/status",
            "/v1/admin/auth/bootstrap", "/v1/admin/auth/login", "/v1/admin/auth/verify", "/v1/admin/team/accept-invite",
        }
        for route in main.app.routes:
            for method in (getattr(route, "methods", None) or set()) - {"HEAD"}:
                if route.path in open_to_all:
                    continue
                main.limiter.reset()
                with self.subTest(f"{method} {route.path}"):
                    self.assertEqual(self.client.request(method, route.path, json={}).status_code, 401)

    def test_every_address_has_a_speed_limit(self):
        limited = set(main.limiter._route_limits) | set(main.limiter._dynamic_route_limits)
        for route in main.app.routes:
            endpoint = getattr(route, "endpoint", None)
            if endpoint and endpoint.__module__ == main.__name__:
                with self.subTest(route.path):
                    self.assertIn(f"{endpoint.__module__}.{endpoint.__name__}", limited)

    # ---------------------------------------------------------- taking over an account

    def test_an_account_made_with_your_email_first_is_worthless(self):
        """An attacker signs up with the owner's address and waits for them to come in with Google."""
        accounts.register_user("ada@gmail.com", "Attacker!1", "Attacker", "1990-01-01", db_path=self.db)
        claims = {"iss": "https://accounts.google.com", "email": "ada@gmail.com", "email_verified": True, "nonce": "n", "sub": "s"}
        with patch.object(main, "GOOGLE_CLIENT_ID", "id"), patch.dict(os.environ, {"WORKOUT_APP_GOOGLE_CLIENT_ID": "id"}), \
             patch.object(main.google_id_token, "verify_oauth2_token", return_value=claims):
            first = self.client.post("/v1/auth/google", json={"id_token": "t", "nonce": "n"}).json()
            self.assertEqual(first["status"], "details_needed")
            done = self.client.post("/v1/auth/google/complete", json={"signup_token": first["signup_token"], "nickname": "Ada", "date_of_birth": "1995-05-10"})
            self.assertEqual((done.status_code, done.json()["user"]["nickname"]), (200, "Ada"))
            again = self.client.post("/v1/auth/google", json={"id_token": "t", "nonce": "n"}).json()
            self.assertEqual((again["status"], again["user"]["id"]), ("authenticated", done.json()["user"]["id"]))
        with self.assertRaises(accounts.AccountError):
            accounts.login("ada@gmail.com", "Attacker!1", db_path=self.db)

    def test_a_stolen_renewal_token_ends_the_sign_in(self):
        user = self.member()
        now = datetime.now(timezone.utc)
        stolen = accounts.issue_refresh_token(user["id"], db_path=self.db, now=now)
        other_phone = accounts.issue_refresh_token(user["id"], db_path=self.db, now=now)
        _u, thief = accounts.rotate_refresh_token(stolen, db_path=self.db, now=now + timedelta(hours=1))
        with self.assertRaises(accounts.AccountError):  # the owner's phone comes back with the same one
            accounts.rotate_refresh_token(stolen, db_path=self.db, now=now + timedelta(hours=2))
        with self.assertRaises(accounts.AccountError):
            accounts.rotate_refresh_token(thief, db_path=self.db, now=now + timedelta(hours=3))
        self.assertEqual(accounts.token_version(user["id"], self.db), 1)  # the thief's open session too
        accounts.rotate_refresh_token(other_phone, db_path=self.db, now=now + timedelta(hours=3))  # this one is fine

    def test_two_tabs_renewing_at_once_is_not_a_thief(self):
        user = self.member()
        now = datetime.now(timezone.utc)
        token = accounts.issue_refresh_token(user["id"], db_path=self.db, now=now)
        _u, fresh = accounts.rotate_refresh_token(token, db_path=self.db, now=now)
        with self.assertRaises(accounts.AccountError):
            accounts.rotate_refresh_token(token, db_path=self.db, now=now + timedelta(seconds=5))
        accounts.rotate_refresh_token(fresh, db_path=self.db, now=now + timedelta(seconds=9))

    # ---------------------------------------------------------- staff

    def test_wrong_staff_passwords_close_the_door(self):
        self.staff()
        for _ in range(5):
            main.limiter.reset()
            self.assertEqual(self.client.post("/v1/admin/auth/login", json={"email": "owner@example.com", "password": "Wrong!123"}).status_code, 401)
        main.limiter.reset()
        self.assertEqual(self.client.post("/v1/admin/auth/login", json={"email": "owner@example.com", "password": PASSWORD}).status_code, 429)

    def test_a_stolen_session_cannot_guess_the_password(self):
        _owner, headers = self.staff()
        for _ in range(5):
            main.limiter.reset()
            self.assertEqual(self.client.post("/v1/admin/auth/reauth", headers=headers, json={"password": "Wrong!123"}).status_code, 401)
        main.limiter.reset()
        self.assertEqual(self.client.post("/v1/admin/auth/reauth", headers=headers, json={"password": PASSWORD}).status_code, 429)

    def test_signing_out_ends_the_session_on_the_server(self):
        _owner, headers = self.staff()
        self.assertEqual(self.client.post("/v1/admin/auth/logout", headers=headers).status_code, 200)
        self.assertEqual(self.client.get("/v1/admin/me", headers=headers).status_code, 401)

    def test_an_admin_cannot_become_super_admin_through_a_custom_role(self):
        owner, _h = self.staff()
        owner_now = admin.get_staff_profile(owner["id"], self.db)
        role = admin.save_custom_role(role_id=None, name="Deputy", description="", permissions=["superadmin.grant", "settings.switches"], actor=owner_now, db_path=self.db)
        helper = self.hire(owner_now, "helper@example.com", "admin")
        for attack in (
            lambda: admin.set_staff_roles(target_staff_id=helper["id"], role_ids=["admin", role["id"]], actor=helper, db_path=self.db),
            lambda: admin.invite_staff(email="friend@example.com", name="", role_ids=[role["id"]], actor=helper, db_path=self.db),
            lambda: admin.save_custom_role(role_id=None, name="Mine", description="", permissions=["superadmin.grant"], actor=helper, db_path=self.db),
            lambda: admin.save_custom_role(role_id=role["id"], name="Weaker", description="", permissions=["insights.view"], actor=helper, db_path=self.db),
            lambda: admin.set_staff_status(target_staff_id=owner["id"], status="disabled", actor=helper, db_path=self.db),
        ):
            with self.assertRaises(admin.AdminError) as got:
                attack()
            self.assertEqual(got.exception.status, 403)

    def test_removing_someone_also_stops_their_sessions_and_invites(self):
        owner, _h = self.staff()
        owner = admin.get_staff_profile(owner["id"], self.db)
        helper = self.hire(owner, "helper@example.com", "admin")
        headers = {"Authorization": f"Bearer {main._create_staff_token(helper['id'])}"}
        invite = admin.invite_staff(email="friend@example.com", name="", role_ids=["viewer"], actor=helper, db_path=self.db)
        admin.set_staff_status(target_staff_id=helper["id"], status="disabled", actor=owner, db_path=self.db)
        admin.set_staff_status(target_staff_id=helper["id"], status="active", actor=owner, db_path=self.db)
        self.assertEqual(self.client.get("/v1/admin/me", headers=headers).status_code, 401)  # back, but must sign in again
        admin.set_staff_status(target_staff_id=helper["id"], status="disabled", actor=owner, db_path=self.db)
        with self.assertRaises(admin.AdminError):
            admin.accept_staff_invite(token=invite["invite_token"], password=PASSWORD, db_path=self.db)

    def test_a_stranger_cannot_make_the_first_admin(self):
        me = {"email": "x@example.com", "password": PASSWORD}
        tunnel = TestClient(main.app, client=("127.0.0.1", 4000))
        self.assertEqual(self.client.post("/v1/admin/auth/bootstrap", json=me).status_code, 403)
        self.assertEqual(tunnel.post("/v1/admin/auth/bootstrap", json=me, headers={"CF-Connecting-IP": "203.0.113.9"}).status_code, 403)
        with patch.dict(os.environ, {"GROVE_SETUP_CODE": "short"}):
            self.assertEqual(tunnel.post("/v1/admin/auth/bootstrap", json={**me, "setup_code": "short"}).status_code, 403)
        with patch.dict(os.environ, {"GROVE_SETUP_CODE": "a-long-secret-setup-code"}):
            self.assertEqual(self.client.post("/v1/admin/auth/bootstrap", json={**me, "setup_code": "guess"}).status_code, 403)
            self.assertEqual(self.client.post("/v1/admin/auth/bootstrap", json={**me, "setup_code": "a-long-secret-setup-code"}).status_code, 200)

    # ---------------------------------------------------------- filling the server up

    def test_too_much_is_stopped_before_it_is_read(self):
        big = "x" * (shield.SMALL + 1)
        self.assertEqual(self.client.post("/v1/auth/login", json={"email": big, "password": ""}).status_code, 413)
        self.assertEqual(self.client.put("/v1/user/state", json={"items": {"a": big}}).status_code, 413)  # signed out
        _user, headers = self.signed_in()
        self.assertEqual(self.client.put("/v1/user/state", headers=headers, json={"items": {"a": big}}).status_code, 200)

        def without_a_size():
            for _ in range(80):
                yield b"x" * 8192
        sent = self.client.post("/v1/auth/login", content=without_a_size(), headers={"Content-Type": "application/json"})
        self.assertEqual(sent.status_code, 413)

    def test_one_account_cannot_fill_the_disk(self):
        _user, headers = self.signed_in()
        with patch.object(accounts, "MAX_STATE_BYTES", 5000):
            self.assertEqual(self.client.put("/v1/user/state", headers=headers, json={"items": {"a": "x" * 3000}}).status_code, 200)
            self.assertEqual(self.client.put("/v1/user/state", headers=headers, json={"items": {"b": "x" * 3000}}).status_code, 413)
        self.assertEqual(list(self.client.get("/v1/user/state", headers=headers).json()["items"]), ["a"])
        self.assertEqual(self.client.put("/v1/user/state", headers=headers, json={"items": {"k" * 500: 1}}).status_code, 400)

    def test_nobody_can_block_someone_elses_workout(self):
        one, two = self.member("a@example.com"), self.member("b@example.com")
        self.assertTrue(accounts.record_event(one["id"], "workout_done", {}, event_id="same", db_path=self.db)[1])
        self.assertTrue(accounts.record_event(two["id"], "workout_done", {}, event_id="same", db_path=self.db)[1])
        self.assertFalse(accounts.record_event(two["id"], "workout_done", {}, event_id="same", db_path=self.db)[1])
        self.assertEqual([len(accounts.list_user_events(u["id"], db_path=self.db)) for u in (one, two)], [1, 1])

    # ---------------------------------------------------------- pictures

    def test_photos_lose_where_they_were_taken(self):
        _user, headers = self.signed_in()
        out, exif = BytesIO(), Image.Exif()
        exif[0x010E] = "taken at home"
        Image.new("RGB", (40, 40), "green").save(out, "JPEG", exif=exif)
        picture = base64.b64encode(out.getvalue()).decode()
        self.assertIn(b"taken at home", out.getvalue())
        saved = self.client.post("/v1/photos/album", headers=headers, json={"date": "2026-12-19", "photos": {v: picture for v in ("front", "left", "right")}})
        self.assertEqual(saved.status_code, 201)
        files = [f for f in Path(self.tmp.name, "photos").rglob("*") if f.is_file()]
        self.assertEqual(len(files), 3)
        for file in files:
            self.assertNotIn(b"taken at home", file.read_bytes())
            self.assertEqual(file.stat().st_mode & 0o777, 0o600)

    def test_a_page_dressed_as_a_picture_is_refused(self):
        _owner, headers = self.staff()
        sent = self.client.post("/v1/admin/content/media", headers=headers, files={"file": ("a.png", b"<script>alert(1)</script>", "image/png")})
        self.assertEqual(sent.status_code, 400)

    # ---------------------------------------------------------- answers

    def test_answers_tell_the_browser_to_be_careful(self):
        _user, headers = self.signed_in()
        got = self.client.get("/v1/auth/me", headers=headers).headers
        self.assertEqual((got["x-content-type-options"], got["x-frame-options"], got["cache-control"]), ("nosniff", "DENY", "no-store"))
        self.assertIn("default-src 'none'", got["content-security-policy"])

    def test_the_database_is_private_on_the_computer(self):
        self.db.chmod(0o644)
        accounts.make_private(self.db)
        self.assertEqual(self.db.stat().st_mode & 0o777, 0o600)

    def test_production_refuses_a_weak_key_and_hides_the_map(self):
        import subprocess
        import sys
        root = Path(__file__).resolve().parents[2]
        def start(key, code):
            return subprocess.run([sys.executable, "-c", code], cwd=root, capture_output=True, text=True, env={
                **os.environ, "WORKOUT_APP_ENV": "production", "WORKOUT_APP_SECRET_KEY": key, "WORKOUT_APP_SECRET_KEY_FILE": f"{self.tmp.name}/none.key"})
        self.assertNotEqual(start("", "import apps.api.main").returncode, 0)
        shown = start("k" * 40, "from apps.api import main, accounts; print([r.path for r in main.app.routes if 'openapi' in r.path or 'docs' in r.path], accounts.dev_codes_enabled())")
        self.assertEqual(shown.stdout.strip().splitlines()[-1], "[] False")


if __name__ == "__main__":
    unittest.main()
