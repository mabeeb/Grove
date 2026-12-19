"""Admin > Delete accounts, and the emails people get (owner, 19 Dec 2026)."""

import base64
import io
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image

from apps.api import accounts, admin, appeals, community, leaderboard, mailer, main, privacy, staff_alerts

PW = "Old-pass.1"
BOSS_PW = "StrongPass!1"


class StaffDeletesTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.db = Path(tmp.name) / "d.sqlite3"
        env = patch.dict(os.environ, {
            "WORKOUT_APP_DB_PATH": str(self.db), "WORKOUT_APP_DEV_CODES": "true", "GROVE_EMAIL_ENABLED": "0",
            "WORKOUT_APP_PHOTOS_DIR": tmp.name + "/photos", "WORKOUT_APP_PROFILE_PICTURES_DIR": tmp.name + "/pictures",
        })
        env.start()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(env.stop)
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)
        self.sent = []
        mail = patch.object(mailer, "send_notice", side_effect=lambda kind, to: self.sent.append((kind, to)) or True)
        mail.start()
        self.addCleanup(mail.stop)
        self.boss = main._create_staff_token(admin.bootstrap_super_admin("boss@example.com", "Luke", BOSS_PW, db_path=self.db)["id"])

    def person(self, email="ada@example.com", nickname="Ada"):
        _user, code = accounts.register_user(email, PW, nickname, "1990-01-01", db_path=self.db)
        return accounts.verify_email(email, code, db_path=self.db)["id"]

    def sign_in(self, email="ada@example.com"):
        main.limiter.reset()
        return self.client.post("/v1/auth/login", json={"email": email, "password": PW})

    def call(self, path, body=None, token=None, method="POST"):
        main.limiter.reset()
        return self.client.request(method, f"/v1/admin/people/{path}", json=body, headers={"Authorization": f"Bearer {token or self.boss}"})

    def remove(self, uid, reason="rules", nickname="Ada", **extra):
        return self.call("remove", {"id": uid, "nickname": nickname, "reason": reason, **extra})

    def code(self, response):
        return response.json()["detail"]["code"]

    def with_role(self, role, email="helper@example.com"):
        staff = {"id": f"stf_{role}", "email": email, "permissions": next(r["permissions"] for r in admin.BUILT_IN_ROLES if r["id"] == role), "_auth_at": 2**40}
        main.app.dependency_overrides[main.get_current_staff] = lambda: staff
        self.addCleanup(main.app.dependency_overrides.clear)

    def test_the_whole_way(self):
        uid, ben = self.person(), self.person("ben@example.com", "Ben")
        session = self.sign_in().json()
        for who, name in ((uid, "AdaRuns"), (ben, "BenRuns")):
            leaderboard.join(who, name, "NG", self.db)
            community.join(who, name, community.RULES_VERSION, self.db)
        community.post(uid, main.PLANS_BY_ID, "Did it in my room!", db_path=self.db)
        found = self.call("search", {"text": "ada"}).json()["people"]
        self.assertEqual((found[0]["id"], found[0]["email"], found[0]["status"]), (uid, "a***@example.com", "Active"))
        self.sent.clear()
        done = self.remove(uid, nickname=" ada ").json()
        self.assertAlmostEqual(done["delete_at"], datetime.now(timezone.utc).timestamp() + 7 * 86400, delta=20)
        self.assertEqual(self.sent, [("removed_rules", "ada@example.com")])
        # Signed out, out of sight, and can't come back by signing in or with a new password.
        self.assertEqual(self.client.get("/v1/auth/me", headers={"Authorization": f"Bearer {session['access_token']}"}).status_code, 401)
        self.assertEqual(self.client.post("/v1/auth/refresh", json={"refresh_token": session["refresh_token"]}).status_code, 401)
        self.assertEqual(community.feed(ben, "everyone", "", self.db)["posts"], [])
        self.assertEqual((self.sign_in().status_code, self.code(self.sign_in())), (403, "account_removed"))
        code = self.client.post("/v1/auth/forgot-password", json={"email": "ada@example.com"}).json()["dev_code"]
        again = self.client.post("/v1/auth/reset-password", json={"email": "ada@example.com", "code": code, "new_password": "NewPass!22"})
        self.assertEqual((again.status_code, self.code(again)), (403, "account_removed"))
        self.assertEqual(self.call("search", {"text": "ada"}).json()["people"][0]["status"], "Being deleted")
        waiting = self.call("removals", method="GET").json()["removals"]
        self.assertEqual([(r["nickname"], r["email"], r["reason"], r["by"]) for r in waiting], [("Ada", "a***@example.com", "rules", "Luke")])
        self.assertEqual(self.code(self.remove(uid)), "already")
        # After 7 days nothing is left, and the last email doesn't invite them back.
        self.sent.clear()
        self.assertEqual(privacy.finish(self.db, datetime.now(timezone.utc) + timedelta(days=6, hours=23)), 0)
        self.assertEqual(privacy.finish(self.db, datetime.now(timezone.utc) + timedelta(days=7, minutes=1)), 1)
        self.assertEqual(self.sent, [("account_erased", "ada@example.com")])
        self.assertIsNone(accounts.get_user(uid, self.db))
        self.assertEqual(self.call("removals", method="GET").json()["removals"], [])
        log = json.dumps(admin.list_audit_log(db_path=self.db))
        self.assertIn("account_removed", log)
        self.assertNotIn("ada@example.com", log)

    def test_staff_can_stop_it(self):
        uid = self.person()
        self.remove(uid, "fake")
        self.sent.clear()
        self.assertEqual(self.call("keep", {"id": uid}).status_code, 200)
        self.assertEqual(self.sent, [("removal_stopped", "ada@example.com")])
        self.assertEqual(self.sign_in().status_code, 200)
        self.assertEqual(privacy.finish(self.db, datetime.now(timezone.utc) + timedelta(days=30)), 0)
        self.assertEqual(self.code(self.call("keep", {"id": uid})), "not_found")
        # Not for someone who asked in the app themselves: that's theirs to stop.
        privacy.ask_to_delete(uid, db_path=self.db)
        self.assertEqual(self.call("keep", {"id": uid}).status_code, 404)

    def test_someone_who_asked_can_change_their_mind(self):
        uid = self.person()
        self.remove(uid, "asked")
        self.assertEqual(self.sent[-1][0], "removed_asked")
        self.assertTrue(self.sign_in().json()["deletion_cancelled"])
        self.assertEqual(self.call("removals", method="GET").json()["removals"], [])

    def test_what_is_refused(self):
        uid, mate = self.person(), self.person("boss@example.com", "Luke")
        for expected, response in (
            ("wrong_nickname", self.remove(uid, nickname="Ben")), ("no_reason", self.remove(uid, "because")),
            ("not_found", self.remove("nobody")), ("on_the_team", self.remove(mate, nickname="Luke")),
        ):
            self.assertEqual(self.code(response), expected)
        self.assertEqual(self.sign_in().status_code, 200)
        with patch.object(admin, "REAUTH_WINDOW_SECONDS", -1):
            self.assertEqual(self.code(self.remove(uid)), "reauth_required")
            self.assertEqual(self.code(self.remove(uid, confirm_password="wrong")), "reauth_required")
            self.assertEqual(self.remove(uid, confirm_password=BOSS_PW).status_code, 200)

    def test_who_may(self):
        uid = self.person()
        self.with_role("admin")
        self.assertIn("id", self.call("search", {"text": "ada"}).json()["people"][0])
        self.with_role("support")
        self.assertNotIn("id", self.call("search", {"text": "ada"}).json()["people"][0])
        for path, body, method in (("remove", {"id": uid, "nickname": "Ada", "reason": "rules"}, "POST"), ("keep", {"id": uid}, "POST"), ("removals", None, "GET")):
            self.assertEqual(self.call(path, body, method=method).status_code, 403)
        main.app.dependency_overrides.clear()
        member = self.sign_in().json()["access_token"]
        self.assertIn(self.call("remove", {"id": uid, "nickname": "Ada", "reason": "rules"}, token=member).status_code, (401, 403))

    def test_emails_people_get(self):
        uid = self.person()
        self.sign_in()
        self.assertEqual(self.sent, [("new_sign_in", "ada@example.com")])
        self.assertEqual(self.client.post("/v1/auth/login", json={"email": "ada@example.com", "password": "nope"}).status_code, 401)
        code = self.client.post("/v1/auth/forgot-password", json={"email": "ada@example.com"}).json()["dev_code"]
        self.client.post("/v1/auth/reset-password", json={"email": "ada@example.com", "code": code, "new_password": PW})
        self.client.post("/v1/auth/recovery-request", json={"old_email": "ada@example.com", "new_email": "ada2@example.com", "nickname": "Ada", "details": "Joined in October"})
        self.assertEqual(self.sent[1:], [("password_changed", "ada@example.com"), ("recovery_received", "ada2@example.com")])
        # What moderators decide.
        self.sent.clear()
        boss = {"id": "stf_x", "email": "x@example.com"}
        community.join(uid, "AdaRuns", community.RULES_VERSION, self.db)
        ben = self.person("ben@example.com", "Ben")
        community.join(ben, "BenRuns", community.RULES_VERSION, self.db)
        more = patch.object(community, "POSTS_A_DAY", 20)
        more.start()
        self.addCleanup(more.stop)
        for action, kind in (("keep", None), ("remove", "community_remove"), ("mute", "community_mute"), ("danger", None), ("nickname", "nickname_reset"), ("remove_member", "community_remove_member")):
            with accounts.connect(self.db) as conn:
                conn.execute("UPDATE community_members SET muted_until = NULL")
            post = community.post(uid, main.PLANS_BY_ID, f"Hello {action}", db_path=self.db)
            community.report(ben, "post", post, "rude", db_path=self.db)
            self.sent.clear()
            community.act("post", post, action, 1, boss, db_path=self.db)
            self.assertEqual(self.sent, [(kind, "ada@example.com")] if kind else [], action)

    # ---------------------------------------------------------- "Ask us to look again"

    def picture(self):
        out = io.BytesIO()
        Image.effect_noise((900, 700), 60).convert("RGB").save(out, "JPEG")
        return base64.b64encode(out.getvalue()).decode()

    def appeal(self, info, text="I train every day, I'm real!", selfie=None):
        main.limiter.reset()
        return self.client.post("/v1/appeal", json={"text": text, "selfie": selfie}, headers={"Authorization": f"Bearer {info['token']}"})

    def closed(self, reason="fake", **person):
        uid = self.person(**person)
        self.remove(uid, reason, nickname=person.get("nickname", "Ada"))
        self.sent.clear()
        return uid, self.sign_in(person.get("email", "ada@example.com")).json()["detail"]["appeal"]

    def decide(self, uid, accept):
        return self.call("appeals/decide", {"id": uid, "accept": accept})

    def test_an_appeal_that_is_accepted(self):
        uid, info = self.closed()
        self.assertEqual((info["reason"], info["selfie"], info["status"]), ("fake", True, None))
        self.assertEqual(self.code(self.appeal(info)), "no_selfie")
        self.assertEqual(self.code(self.appeal(info, "hi", self.picture())), "too_short")
        self.assertEqual(self.code(self.appeal(info, selfie="bm90IGEgcGljdHVyZQ==")), "invalid_image")
        self.assertEqual(self.appeal(info, selfie=self.picture()).json()["status"], "open")
        self.assertEqual(self.sent, [("appeal_received", "ada@example.com")])
        self.assertEqual(self.code(self.appeal(info, selfie=self.picture())), "already_sent")
        self.assertEqual(self.sign_in().json()["detail"]["appeal"]["status"], "open")
        # Staff hear about it, and again until it's answered.
        self.assertEqual(staff_alerts.for_staff(["users.delete"], self.db), {"kinds": {"accounts": 1}, "pages": {"/accounts": 1}, "total": 1})
        self.assertEqual(staff_alerts.for_staff(["community.moderate"], self.db)["total"], 0)
        # Nothing is erased while it waits.
        late = datetime.now(timezone.utc) + timedelta(days=20)
        self.assertEqual(privacy.finish(self.db, late), 0)
        self.assertEqual(privacy.summary(self.db, late)["late"], 0)
        row = self.call("removals", method="GET").json()["removals"][0]
        self.assertEqual((row["appeal"]["text"], row["appeal"]["status"], row["appeal"]["selfie"]), ("I train every day, I'm real!", "open", True))
        image = self.call(f"appeals/{uid}/selfie", method="GET").json()["image"]
        with Image.open(io.BytesIO(base64.b64decode(image.split(",")[1]))) as seen:
            self.assertEqual(seen.size, (512, 512))
        self.assertIn("appeal_selfie_viewed", json.dumps(admin.list_audit_log(db_path=self.db)))
        self.sent.clear()
        self.assertEqual(self.decide(uid, True).json()["status"], "kept")
        self.assertEqual(self.sent, [("removal_stopped", "ada@example.com")])
        self.assertFalse(appeals.selfie_file(uid).exists())
        self.assertEqual(self.sign_in().status_code, 200)
        self.assertEqual(self.code(self.appeal(info, selfie=self.picture())), "not_closed")

    def test_an_appeal_that_is_refused(self):
        uid, info = self.closed("rules")
        self.appeal(info, selfie=self.picture())
        self.assertEqual(self.decide(uid, False).json()["status"], "refused")
        self.assertEqual(self.sent[-1], ("appeal_refused", "ada@example.com"))
        self.assertFalse(appeals.selfie_file(uid).exists())
        self.assertEqual(self.code(self.call(f"appeals/{uid}/selfie", method="GET")), "not_found")
        self.assertEqual(self.sign_in().json()["detail"]["appeal"]["status"], "refused")
        self.assertEqual(self.code(self.appeal(info, selfie=self.picture())), "already_sent")
        self.assertEqual(self.code(self.decide(uid, True)), "not_found")
        self.assertEqual(privacy.finish(self.db, datetime.now(timezone.utc) + timedelta(days=8)), 1)
        self.assertIsNone(accounts.get_user(uid, self.db))

    def test_no_pictures_of_children(self):
        uid, info = self.closed("under_13")
        self.assertFalse(info["selfie"])
        self.appeal(info, "I am 25 years old.", self.picture())  # sent anyway: thrown away
        self.assertFalse(appeals.selfie_file(uid).exists())
        with patch.object(accounts, "age_on_date_of_birth", return_value=16):
            teen, info = self.closed("rules", email="ife@example.com", nickname="Ife")
            self.assertFalse(info["selfie"])
            self.assertEqual(self.appeal(info, "Please let me back in.", self.picture()).status_code, 200)
        self.assertFalse(appeals.selfie_file(teen).exists())

    def test_the_key_opens_only_the_appeal(self):
        uid, info = self.closed()
        for method, path in (("GET", "/v1/auth/me"), ("GET", "/v1/user/state"), ("POST", "/v1/privacy/delete"), ("GET", "/v1/admin/people/removals")):
            main.limiter.reset()
            self.assertEqual(self.client.request(method, path, json={}, headers={"Authorization": f"Bearer {info['token']}"}).status_code, 401, path)
        ben = self.person("ben@example.com", "Ben")
        self.assertEqual(self.appeal({"token": self.sign_in("ben@example.com").json()["access_token"]}, selfie=self.picture()).status_code, 401)
        self.assertEqual(self.client.post("/v1/auth/login", json={"email": "ada@example.com", "password": "nope"}).status_code, 401)
        self.assertNotIn("appeal", json.dumps(self.client.post("/v1/auth/login", json={"email": "ada@example.com", "password": "nope"}).json()))
        privacy.ask_to_delete(ben, db_path=self.db)

    def test_someone_else_answers_when_they_can(self):
        uid, info = self.closed()
        self.appeal(info, selfie=self.picture())
        self.with_role("admin")
        boss = accounts.connect(self.db).execute("SELECT id FROM staff").fetchone()[0]
        other = {"id": "stf_other", "email": "o@example.com"}
        with patch.object(appeals, "_alone", return_value=False):
            with self.assertRaises(appeals.AppealError) as caught:
                appeals.decide(uid, False, {"id": boss, "email": "boss@example.com"}, db_path=self.db)
            self.assertEqual(caught.exception.code, "not_yours")
            self.assertEqual(appeals.decide(uid, True, other, db_path=self.db)["status"], "kept")
        with accounts.connect(self.db) as conn:
            self.assertTrue(appeals._alone(conn, boss))
            self.assertFalse(appeals._alone(conn, "stf_other"))

    def test_undo_and_erasing_take_the_selfie_along(self):
        uid, info = self.closed()
        self.appeal(info, selfie=self.picture())
        self.assertTrue(appeals.selfie_file(uid).exists())
        self.call("keep", {"id": uid})
        self.assertFalse(appeals.selfie_file(uid).exists())
        self.assertEqual(staff_alerts.waiting(self.db)["accounts"], set())
        self.remove(uid)  # closed again later: a new appeal is allowed
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE users SET removed_at = removed_at + 60")
        info = self.sign_in().json()["detail"]["appeal"]
        self.assertEqual(self.appeal(info, selfie=self.picture()).status_code, 200)
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE users SET delete_at = 0")
        privacy.finish(self.db)  # an older backup put back: erased whatever waits
        self.assertFalse(appeals.selfie_file(uid).exists())
        self.assertIsNone(accounts.get_user(uid, self.db))

    def test_every_email_has_words_and_gives_nothing_away(self):
        for kind in [f"removed_{r}" for r in privacy.REASONS] + ["picture_removed", "bio_removed", "community_restored", "community_kept", "community_let_back", "backup_added"]:
            self.assertIn(kind, mailer.NOTICES)
        for subject, text in mailer.NOTICES.values():
            self.assertTrue(text.endswith("— Grove") and len(subject) < 70)

    def test_nobody_being_deleted_gets_other_emails(self):
        uid = self.person()
        self.assertTrue(mailer.tell_person("bio_removed", uid, self.db))
        privacy.ask_to_delete(uid, db_path=self.db)
        self.assertFalse(mailer.tell_person("bio_removed", uid, self.db))


if __name__ == "__main__":
    unittest.main()
