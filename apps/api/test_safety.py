import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from apps.api import accounts, content_store, main, safety

NOW = datetime.now(timezone.utc)
STAFF = {"id": "stf_1", "email": "staff@example.com"}
KEY = "k" * 40


class SafetyTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "s.sqlite3"
        self.before = os.environ.get("WORKOUT_APP_DB_PATH")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db)
        content_store.ensure_seeded(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)
        self.addCleanup(main.app.dependency_overrides.clear)

    def tearDown(self):
        os.environ.pop("WORKOUT_APP_DB_PATH") if self.before is None else os.environ.__setitem__("WORKOUT_APP_DB_PATH", self.before)
        self.tmp.cleanup()

    def tap(self, person, when=NOW, exercise="push-up", area="wrists", strong=False, now=None):
        return safety.report_hurt(f"person-{person}", exercise, area, strong, int(when.timestamp()), KEY, self.db, now or max(when, NOW))

    def names(self, now=NOW):
        return [(a["name"], a["state"], a["this_week"]) for a in safety.alerts(self.db, now)]

    def test_five_different_people_open_one_alert(self):
        self.assertEqual([self.tap(n) for n in range(4)], [False] * 4)
        self.assertFalse(any(self.tap(0) for _ in range(5)))  # one person tapping again and again
        self.assertEqual(self.names(), [])
        self.assertTrue(self.tap(4, area="shoulders", strong=True))
        self.assertFalse(self.tap(5))  # already open
        alert = safety.alerts(self.db, NOW)[0]
        self.assertEqual((alert["area"], alert["this_week"], alert["usual"], alert["strong"], alert["state"]), ("wrist", 6, 0, 1, "open"))

    def test_it_must_also_be_three_times_the_usual(self):
        # 3 a week is usual for this one, so it takes 9.
        for week in (4, 3, 2, 1):
            for n in range(3):
                safety.report_hurt(f"old-{week}-{n}", "push-up", "wrists", False, int((NOW - timedelta(days=7 * week + 1)).timestamp()), KEY, self.db,
                                   NOW - timedelta(days=7 * week + 1))
        self.assertEqual(self.names(), [])
        self.assertEqual([self.tap(n) for n in range(9)], [False] * 8 + [True])
        self.assertEqual(safety.alerts(self.db, NOW)[0]["usual"], 3)

    def test_old_taps_and_other_exercises_do_not_add_up(self):
        for n in range(4):
            self.tap(n)
            self.tap(n, exercise="squat")
            self.tap(n + 10, when=NOW - timedelta(days=9), now=NOW)
        self.assertEqual(self.names(), [])

    def test_nothing_says_who_tapped(self):
        self.tap("ada")
        with accounts.connect(self.db) as conn:
            row = dict(conn.execute("SELECT * FROM hurt_reports").fetchone())
        self.assertEqual(set(row), {"id", "exercise_id", "area", "strong", "at"})
        self.assertNotIn("ada", str(row))

    def test_marking_as_checked_starts_the_count_again(self):
        for n in range(6):
            self.tap(n)
        alert = safety.alerts(self.db, NOW)[0]["id"]
        later = NOW + timedelta(hours=1)
        safety.decide(alert, "checked", STAFF, "Looked at the video, it's fine", db_path=self.db, now=later)
        self.assertEqual(self.names(later), [])
        with self.assertRaises(safety.SafetyError):
            safety.decide(alert, "pause", STAFF, db_path=self.db, now=later)
        next_day = NOW + timedelta(days=1)
        self.assertEqual([self.tap(n, when=next_day) for n in range(5)], [False] * 4 + [True])

    def test_pausing_takes_it_out_until_someone_publishes_it_again(self):
        for n in range(5):
            self.tap(n)
        safety.decide(safety.alerts(self.db, NOW)[0]["id"], "pause", STAFF, db_path=self.db, now=NOW)
        self.assertEqual(content_store.paused_exercise_ids(self.db), ["push-up"])
        self.assertEqual(self.names(), [("Push-up", "paused", 5)])
        self.assertIn("Something hurts", content_store.get_admin_exercise("push-up", self.db)["safety_pause_reason"])
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE content_exercises SET status = 'published' WHERE id = 'push-up'")
        self.assertEqual((self.names(), content_store.paused_exercise_ids(self.db)), ([], []))

    def person(self, email="a@example.com", born="1995-05-10", sync=True):
        uid = accounts.create_google_user(email, "Ada", born, sync, db_path=self.db)["id"]
        return {"Authorization": f"Bearer {main.create_access_token({'sub': uid, 'age': 31, 'tv': 0})}"}

    def test_the_phone_can_send_a_tap(self):
        me, body = self.person(), {"exercise_id": "push-up", "area": "wrists", "strong": False, "at": int(NOW.timestamp())}
        send = lambda headers, **more: self.client.post("/v1/safety/hurt", headers=headers, json={**body, **more})
        self.assertEqual(send(me).json()["status"], "counted")
        self.assertEqual([send(me, **bad).status_code for bad in ({"area": "heart"}, {"exercise_id": "nope"}, {"at": 5})], [400, 400, 400])
        self.assertEqual(send({}).status_code, 401)
        teen = self.person("t@example.com", (NOW - timedelta(days=15 * 366)).date().isoformat(), sync=False)
        self.assertEqual(send(teen).json()["status"], "not_counted")

    def as_staff(self, *permissions):
        main.app.dependency_overrides[main.get_current_staff] = lambda: {**STAFF, "permissions": list(permissions)}

    def test_feedback(self):
        me, other = self.person(), self.person("b@example.com")
        send = lambda headers, **body: self.client.post("/v1/feedback", headers=headers, json={"kind": "feedback", "text": "Great timer", **body}).status_code
        self.assertEqual([send(me, rating=5, reply_ok=True, app_version="1.0.0", platform="ios"), send(other, kind="bug", text="Video won't play")], [201, 201])
        self.assertEqual([send(me, **bad) for bad in ({"text": " "}, {"text": "x" * 1001}, {"rating": 9}, {"kind": "spam"})], [400] * 4)
        self.as_staff("feedback.handle")
        items = {f["text"]: f for f in self.client.get("/v1/admin/safety").json()["feedback"]}
        self.assertEqual((items["Great timer"]["reply_to"], items["Great timer"]["rating"], items["Great timer"]["app_version"]), ("a@example.com", 5, "1.0.0"))
        self.assertIsNone(items["Video won't play"]["reply_to"])
        self.assertNotIn("b@example.com", str(items))
        done = f"/v1/admin/safety/feedback/{items['Great timer']['id']}/done"
        self.assertEqual([self.client.post(done).status_code for _ in range(2)], [200, 404])
        self.assertEqual(len(safety.inbox(self.db)), 1)

    def test_who_may_do_what(self):
        for n in range(5):
            self.tap(n)
        alert = safety.alerts(self.db, NOW)[0]["id"]
        self.as_staff("insights.view")
        self.assertEqual(self.client.get("/v1/admin/safety").status_code, 403)
        self.as_staff("feedback.handle")  # sees alerts, can't pause
        self.assertEqual(len(self.client.get("/v1/admin/safety").json()["alerts"]), 1)
        self.assertEqual(self.client.post(f"/v1/admin/safety/alerts/{alert}", json={"decision": "pause"}).status_code, 403)
        self.as_staff("content.pause")
        self.assertIsNone(self.client.get("/v1/admin/safety").json()["feedback"])
        self.assertEqual(self.client.post(f"/v1/admin/safety/alerts/{alert}", json={"decision": "pause"}).status_code, 200)


if __name__ == "__main__":
    unittest.main()
