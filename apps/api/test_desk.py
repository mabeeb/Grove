import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from apps.api import accounts, admin, desk, insights, leaderboard, main

NOW = datetime.now(timezone.utc)
STAFF = {"id": "stf_1", "email": "staff@example.com"}


class RequestsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "desk.sqlite3"
        self.env = {k: os.environ.get(k) for k in ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "GROVE_EMAIL_ENABLED")}
        os.environ.update(WORKOUT_APP_DB_PATH=str(self.db), WORKOUT_APP_DEV_CODES="true", GROVE_EMAIL_ENABLED="0")
        accounts.init_db(self.db)
        insights._cache.clear()
        main.limiter.reset()
        self.client = TestClient(main.app)

    def tearDown(self):
        for key, value in self.env.items():
            os.environ.pop(key, None) if value is None else os.environ.__setitem__(key, value)
        self.tmp.cleanup()

    def sign_up(self, email="old@example.com", nickname="Kay"):
        code = self.client.post("/v1/auth/register", json={"email": email, "password": "StrongPass!1", "nickname": nickname, "date_of_birth": "1995-05-10"}).json()["dev_code"]
        return self.client.post("/v1/auth/verify-email", json={"email": email, "code": code}).json()

    def ask(self, old="old@example.com", new="new@example.com", when=NOW - timedelta(hours=25)):
        return accounts.create_recovery_request(old, new, "kay ", "Joined in October, last workout Friday", self.db, when)["id"]

    def decide(self, request_id, decision="approve", now=NOW):
        with patch.object(desk.mailer, "send_notice", return_value=True) as send:
            out = desk.decide_recovery(request_id, decision, STAFF, db_path=self.db, now=now)
        self.emails = [c.args for c in send.call_args_list]
        return out

    def refused(self, code, *args, **kwargs):
        with self.assertRaises(desk.DeskError) as caught:
            self.decide(*args, **kwargs)
        self.assertEqual(caught.exception.code, code)

    # --- account recovery ---

    def test_approving_moves_the_account_and_locks_everyone_else_out(self):
        session = self.sign_up()
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        self.client.put("/v1/user/state", headers=headers, json={"items": {"@workout_app_runs": [1]}})
        first, second = self.ask(), self.ask(new="third@example.com")
        self.assertEqual(self.decide(first), {"status": "approved", "email_sent": True})
        self.assertEqual(self.emails, [("recovery_approved_new", "new@example.com"), ("recovery_approved_old", "old@example.com")])
        # Signed out everywhere, and the old password opens nothing.
        self.assertEqual(self.client.get("/v1/auth/me", headers=headers).status_code, 401)
        self.assertEqual(self.client.post("/v1/auth/refresh", json={"refresh_token": session["refresh_token"]}).status_code, 401)
        for email in ("old@example.com", "new@example.com"):
            for password in ("StrongPass!1", desk.PASSWORD_AFTER_RECOVERY, ""):
                self.assertEqual(self.client.post("/v1/auth/login", json={"email": email, "password": password}).status_code, 401)
        # The person gets in with a code sent to the new address, and everything is still there.
        code = self.client.post("/v1/auth/forgot-password", json={"email": "new@example.com"}).json()["dev_code"]
        back = self.client.post("/v1/auth/reset-password", json={"email": "new@example.com", "code": code, "new_password": "NewPass!22"}).json()
        self.assertEqual(back["user"]["id"], session["user"]["id"])
        items = self.client.get("/v1/user/state", headers={"Authorization": f"Bearer {back['access_token']}"}).json()["items"]
        self.assertEqual(items, {"@workout_app_runs": [1]})
        self.refused("already_decided", first)
        self.refused("already_decided", second)  # answered by the first

    def test_the_owner_can_stop_it_from_the_old_email(self):
        self.sign_up()
        first = self.ask(when=NOW - timedelta(hours=30))
        with patch.object(accounts.time, "time", return_value=(NOW - timedelta(hours=20)).timestamp()):
            code = accounts.request_password_reset("old@example.com", self.db)
            accounts.reset_password("old@example.com", code, "StillMine!1", self.db)
        self.refused("old_email_works", first)
        # A second request sent just after the owner answered is stopped too.
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE recovery_requests SET created_at = ? WHERE id = ?", (int((NOW - timedelta(days=9)).timestamp()), first))
        later = self.ask(when=NOW - timedelta(hours=19))
        self.refused("old_email_works", later, now=NOW + timedelta(hours=6))
        self.assertEqual(self.client.post("/v1/auth/login", json={"email": "old@example.com", "password": "StillMine!1"}).status_code, 200)

    def test_what_cannot_be_approved(self):
        self.sign_up()
        self.sign_up("taken@example.com", "Other")
        self.refused("too_soon", self.ask(when=NOW - timedelta(hours=23)))
        self.refused("new_email_taken", self.ask(new="taken@example.com"))
        self.refused("no_account", self.ask(old="nobody@example.com"))
        self.refused("not_found", "rec_nope")
        # Staff may skip the wait, and nothing else.
        for old, new, code in (("old@example.com", "taken@example.com", "new_email_taken"), ("nobody@example.com", "n@example.com", "no_account")):
            with self.assertRaises(desk.DeskError) as caught:
                desk.decide_recovery(self.ask(old=old, new=new), "approve", STAFF, db_path=self.db, now=NOW, early=True)
            self.assertEqual(caught.exception.code, code)
        early = self.ask(when=NOW - timedelta(minutes=5))
        self.assertEqual(desk.decide_recovery(early, "approve", STAFF, db_path=self.db, now=NOW, early=True)["status"], "approved")
        with accounts.connect(self.db) as conn:
            self.assertEqual(conn.execute("SELECT details FROM admin_audit_log WHERE target_id = ?", (early,)).fetchone()[0], '{"early":true}')
        self.refused("unknown_decision", self.ask(), decision="delete")

    def test_asking_for_more_and_rejecting_change_nothing(self):
        self.sign_up()
        self.assertEqual(self.decide(self.ask(), "more")["status"], "more_needed")
        self.assertEqual(self.emails, [("recovery_more", "new@example.com")])
        self.assertEqual(self.decide(self.ask(), "reject")["status"], "rejected")
        self.assertEqual(self.client.post("/v1/auth/login", json={"email": "old@example.com", "password": "StrongPass!1"}).status_code, 200)
        self.assertEqual(desk.recovery_requests(self.db), [])

    def test_staff_see_enough_to_compare_and_nothing_private(self):
        session = self.sign_up()
        self.client.put("/v1/user/state", headers={"Authorization": f"Bearer {session['access_token']}"}, json={"items": {
            leaderboard.ACTIVITY_KEY: {"start": "2026-12-01", "done": ["2026-12-04", "2026-12-11"], "protected": ["2026-12-12"]},
            "@workout_app_answers": {"red_flags": ["chest_pain"]},
        }})
        self.ask()
        row = desk.recovery_requests(self.db, NOW)[0]
        self.assertEqual((row["old_email"], row["new_email"], row["blocked"]), ("o***@example.com", "new@example.com", None))
        self.assertEqual((row["account"]["nickname_matches"], row["account"]["last_workout"], row["account"]["has_backup_email"]), (True, "2026-12-11", False))
        self.assertTrue(row["account"]["used_since"])  # signed up and saved just now, after the (back-dated) request
        later = desk.recovery_requests(self.db, NOW)[0]["id"]
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE recovery_requests SET created_at = ? WHERE id = ?", (int((NOW + timedelta(hours=1)).timestamp()), later))
        self.assertFalse(desk.recovery_requests(self.db, NOW)[0]["account"]["used_since"])
        for private in ("chest_pain", "1995", "old@example.com", "2026-12-12"):
            self.assertNotIn(private, str(row))

    def test_staff_see_whether_the_owner_was_told(self):
        self.sign_up()
        body = {"old_email": "old@example.com", "new_email": "n@example.com", "nickname": "Kay", "details": "October"}
        self.client.post("/v1/auth/recovery-request", json=body)
        self.assertFalse(desk.recovery_requests(self.db)[0]["owner_told"])  # email is off here
        with accounts.connect(self.db) as conn:
            conn.execute("DELETE FROM recovery_requests")
        with patch("apps.api.mailer.send_recovery_notice_email", return_value={"id": "1"}) as send:
            self.client.post("/v1/auth/recovery-request", json=body)
            self.client.post("/v1/auth/recovery-request", json=body)
        self.assertEqual(send.call_count, 1)
        self.assertEqual([r["owner_told"] for r in desk.recovery_requests(self.db)], [True, True])

    # --- nicknames ---

    def member(self, email, nickname):
        uid = accounts.create_google_user(email, "Real", "1995-05-10", True, db_path=self.db)["id"]
        leaderboard.join(uid, nickname, None, self.db)
        return uid

    def test_nickname_decisions(self):
        bad, other = self.member("a@example.com", "Meanie"), self.member("b@example.com", "Bisi")
        target = next(r["id"] for r in leaderboard.board(other, "group", db_path=self.db)["rows"] if r["nickname"] == "Meanie")
        names = lambda who: {r["nickname"] for r in leaderboard.board(who, "group", db_path=self.db)["rows"]}
        act = lambda decision, nickname="Meanie": desk.decide_nickname(target, nickname, decision, STAFF, db_path=self.db)

        leaderboard.report(other, target, db_path=self.db)
        listed = desk.nickname_reports(self.db)
        self.assertEqual([(r["nickname"], r["reports"]) for r in listed], [("Meanie", 1)])
        self.assertNotIn(other, str(listed))
        act("dismiss")
        self.assertEqual(desk.nickname_reports(self.db), [])

        act("hide")
        self.assertEqual(names(other), {"Bisi"})
        self.assertEqual(leaderboard.membership(bad, self.db)["notice"], "hidden")
        self.assertEqual([h["nickname"] for h in desk.hidden_members(self.db)], ["Meanie"])
        act("show")
        self.assertEqual(leaderboard.membership(bad, self.db)["notice"], None)

        act("reset")
        new = leaderboard.membership(bad, self.db)
        self.assertRegex(new["member"]["nickname"], r"^Member \d{4}$")
        self.assertEqual(new["notice"], "nickname_reset")
        with self.assertRaises(leaderboard.LeaderboardError):
            leaderboard.join(bad, "MEANIE", None, self.db)  # not the same one again
        leaderboard.join(bad, "Kinder", None, self.db)
        self.assertEqual(leaderboard.membership(bad, self.db)["notice"], None)
        with self.assertRaises(desk.DeskError):
            act("hide")  # the nickname on screen is no longer theirs

    # --- who may do what ---

    def test_permissions_password_and_audit(self):
        admin.ensure_built_in_roles(self.db)

        def staff(role):
            email = f"{role}@example.com"
            with accounts.connect(self.db) as conn:
                conn.execute("INSERT INTO staff (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, 1)", (role, email, role, accounts.hash_password("StrongPass!1")))
                conn.execute("INSERT INTO staff_roles (staff_id, role_id, granted_at) VALUES (?, ?, 1)", (role, role))
            code = self.client.post("/v1/admin/auth/login", json={"email": email, "password": "StrongPass!1"}).json()["dev_code"]
            token = self.client.post("/v1/admin/auth/verify", json={"email": email, "code": code}).json()["access_token"]
            return {"Authorization": f"Bearer {token}"}

        support, moderator, viewer, owner = staff("support"), staff("moderator"), staff("viewer"), staff("super_admin")
        self.sign_up()
        request_id = self.ask()
        see = lambda who: {k for k, v in self.client.get("/v1/admin/requests", headers=who).json().items() if v is not None}
        self.assertEqual((see(support), see(moderator), see(owner)), ({"recovery", "privacy"}, {"nicknames", "profiles", "hidden"}, {"recovery", "nicknames", "profiles", "hidden", "privacy"}))
        self.assertEqual(self.client.get("/v1/admin/requests", headers=viewer).status_code, 403)
        self.assertEqual(self.client.get("/v1/admin/requests").status_code, 401)
        path = f"/v1/admin/requests/recovery/{request_id}"
        self.assertEqual(self.client.post(path, headers=moderator, json={"decision": "approve"}).status_code, 403)
        self.assertEqual(self.client.post("/v1/admin/requests/nicknames", headers=support, json={"member_id": "m", "nickname": "n", "decision": "hide"}).status_code, 403)
        # A sign-in older than 15 minutes must confirm the password before moving an account.
        with patch.object(admin, "REAUTH_WINDOW_SECONDS", -1):
            self.assertEqual(self.client.post(path, headers=support, json={"decision": "approve"}).json()["detail"]["code"], "reauth_required")
            self.assertEqual(self.client.post(path, headers=support, json={"decision": "approve", "confirm_password": "nope"}).status_code, 403)
            done = self.client.post(path, headers=support, json={"decision": "approve", "confirm_password": "StrongPass!1"})
        self.assertEqual(done.json(), {"status": "approved", "email_sent": False})
        log = [(e["action"], e["actor_email"]) for e in self.client.get("/v1/admin/audit", headers=owner).json()["entries"]]
        self.assertIn(("recovery_approved", "support@example.com"), log)


if __name__ == "__main__":
    unittest.main()
