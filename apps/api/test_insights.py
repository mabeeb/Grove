import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

from apps.api import accounts, admin, insights, leaderboard, main

UTC = timezone.utc
WED = datetime(2026, 12, 16, 12, 0, tzinfo=UTC)  # Wednesday, 13:00 in Nigeria


class InsightsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "insights.sqlite3"
        self.env = {k: os.environ.get(k) for k in ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_DEV_CODES", "GROVE_EMAIL_ENABLED")}
        os.environ.update(WORKOUT_APP_DB_PATH=str(self.db), WORKOUT_APP_DEV_CODES="true", GROVE_EMAIL_ENABLED="0")
        accounts.init_db(self.db)
        insights._cache.clear()
        main.limiter.reset()
        self.client = TestClient(main.app)
        self.made = 0

    def tearDown(self):
        for key, value in self.env.items():
            os.environ.pop(key, None) if value is None else os.environ.__setitem__(key, value)
        self.tmp.cleanup()

    def people(self, how_many, dob="1995-05-10", joined=WED - timedelta(days=1), **more):
        return [self.person(dob, joined, **more) for _ in range(how_many)]

    def person(self, dob="1995-05-10", joined=WED - timedelta(days=1), level="g", days=("Mon", "Wed", "Fri"), status="plan",
               activity=None, sync=True, plan=True):
        self.made += 1
        uid = accounts.create_google_user(f"p{self.made}@example.com", f"Person{self.made}", dob, sync, db_path=self.db, now=joined)["id"]
        if plan:
            accounts.put_user_state(uid, {
                leaderboard.PLAN_KEY: {"status": status, "level": level, "schedule": [{"weekday": d} for d in days]},
                leaderboard.ACTIVITY_KEY: activity or {"start": "2026-12-14", "done": [], "protected": []},
            }, self.db, WED)
        return uid

    def event(self, uid, what, when=WED, **payload):
        accounts.record_event(uid, what, payload, local_date=when.date().isoformat(), occurred_at=int(when.timestamp()), db_path=self.db)

    # --- nobody can be singled out ---

    def test_every_number_waits_for_ten_people(self):
        for uid in self.people(9):
            for kind in ("workout_done", "checkin"):
                self.event(uid, kind, checkin={"go_lighter_selected": True})
            self.event(uid, "points", kind="review", points=3, week="2026-12-14", rating="too_hard", change="down")
            leaderboard.join(uid, "Someone", "GH", self.db, WED)

        def numbers(found, path=""):
            """Every number in an answer, by where it is."""
            if isinstance(found, dict):
                return {k: v for key, value in found.items() for k, v in numbers(value, f"{path}.{key}").items()}
            if isinstance(found, list):
                return {k: v for i, value in enumerate(found) for k, v in numbers(value, f"{path}[{i}]").items()}
            return {path: found} if isinstance(found, (int, float)) and not isinstance(found, bool) else {}

        allowed = {".updated_at", ".people.accounts", ".accounts", ".countries"}
        content = (".library.", ".lessons.published", ".lessons.drafts", ".lessons.in_review")
        for page in (insights.overview("week", self.db, WED), insights.people(self.db, WED), insights.training("week", self.db, WED),
                     insights.leaderboard_page("week", "GH", self.db, WED)):
            shown = {k: v for k, v in numbers(page).items() if k not in allowed and not k.startswith(content)}
            shown = {k: v for k, v in shown.items() if ".rank" not in k and ".points" not in k}
            self.assertEqual(shown, {})
        # The tenth person makes the same numbers appear.
        tenth = self.person()
        self.event(tenth, "workout_done")
        self.assertEqual(insights.training("week", self.db, WED)["sessions"], 10)

    def test_what_is_missing_never_gives_a_small_group_away(self):
        self.people(30)
        self.people(10, dob="1970-01-01")
        self.people(3, dob="1940-01-01")
        ages = insights.people(self.db, WED)["ages"]
        self.assertEqual(ages["rows"], [{"label": "18 to 34", "percent": 75}, {"label": "35 to 64", "percent": 25}])
        self.assertTrue(ages["some_hidden"])

    def test_no_names_emails_or_health_answers(self):
        for uid in self.people(12):
            self.event(uid, "checkin", checkin={"body": "pain", "areas": ["knees"], "go_lighter_selected": False})
        text = json.dumps([insights.overview("all", self.db, WED), insights.people(self.db, WED), insights.training("all", self.db, WED)])
        for private in ("example.com", "Person", "knees", "pain", "1995"):
            self.assertNotIn(private, text)

    # --- the numbers ---

    def test_overview_compares_with_the_same_time_last_week(self):
        early = self.people(20, joined=WED - timedelta(days=40))
        for uid in early[:15]:
            self.event(uid, "workout_done", WED - timedelta(hours=2))
        for uid in early[:10]:
            self.event(uid, "workout_done", WED - timedelta(days=7, hours=2))
        for uid in early[:12]:
            self.event(uid, "workout_done", WED - timedelta(days=6, hours=20))  # later last week: not compared
        page = insights.overview("week", self.db, WED)
        self.assertEqual(page["tiles"]["active"], {"value": 15, "change": 50})
        self.assertEqual(page["tiles"]["workouts"], {"value": 15, "change": 50})
        self.assertEqual(page["tiles"]["signups"], {"value": None, "change": None})

    def test_finished_questions_and_back_in_week_two(self):
        self.people(12)
        self.people(4, plan=False)
        old = self.people(20, joined=WED - timedelta(days=15))
        for uid in old[:5]:
            self.event(uid, "checkin", WED - timedelta(days=15) + timedelta(days=9))
        self.event(old[6], "checkin", WED - timedelta(days=15) + timedelta(days=3))  # still the first week
        tiles = insights.overview("week", self.db, WED)["tiles"]
        self.assertEqual(tiles["finished_questions"]["value"], 75)
        self.assertEqual(tiles["back_in_week_2"]["value"], 25)

    def test_training(self):
        # Monday done, today (Wednesday) not yet: 1 of 1. A health rest day isn't missed.
        kept = {"start": "2026-12-14", "done": ["2026-12-14"], "protected": []}
        missed = {"start": "2026-12-14", "done": [], "protected": []}
        rested = {"start": "2026-12-14", "done": [], "protected": ["2026-12-14"]}
        trained = self.people(15, activity=kept, level="m")
        self.people(5, activity=missed)
        self.people(10, activity=rested, days=("Mon", "Thu"))
        self.people(11, status="see_doctor", days=())
        for i, uid in enumerate(trained):
            if i < 12:
                self.event(uid, "checkin", checkin={"go_lighter_selected": i < 3})
            self.event(uid, "workout_done")
            self.event(uid, "points", kind="review", points=3, week="2026-12-14", rating="just_right", change="up")
        page = insights.training("week", self.db, WED)
        self.assertEqual(
            {k: page[k] for k in ("sessions", "sessions_kept", "with_checkin", "went_lighter", "plans_on_hold", "rest_days")},
            {"sessions": 15, "sessions_kept": 75, "with_checkin": 80, "went_lighter": 25, "plans_on_hold": 11, "rest_days": 10},
        )
        self.assertEqual(page["levels"]["rows"], [{"label": "Gentle", "percent": 50}, {"label": "Moderate", "percent": 50}])
        self.assertEqual([r["label"] for r in page["days"]["rows"]], ["2 days", "3 days"])
        self.assertEqual((page["reviews"]["count"], page["reviews"]["up"], page["reviews"]["down"]), (15, 15, None))

    def test_daily_totals_catch_up_and_take_late_phones(self):
        people = self.people(12, joined=WED - timedelta(days=5))
        self.assertEqual(insights.build_daily_stats(self.db, WED), 5)
        self.assertEqual(insights.build_daily_stats(self.db, WED + timedelta(hours=2)), 0)  # once a day
        for uid in people:
            self.event(uid, "workout_done", WED - timedelta(days=3))  # sent late
        self.assertGreater(insights.build_daily_stats(self.db, WED + timedelta(days=1)), 0)
        chart = {d["date"]: d["value"] for d in insights.daily("active", self.db, WED + timedelta(days=1))}
        self.assertEqual((chart["2026-12-13"], chart["2026-12-12"], len(chart)), (12, None, 30))

    def test_a_day_ends_at_midnight_in_nigeria(self):
        for uid in self.people(10, joined=WED - timedelta(days=3)):
            self.event(uid, "workout_done", datetime(2026, 12, 14, 23, 30, tzinfo=UTC))  # already the 15th in Lagos
        insights.build_daily_stats(self.db, WED)
        chart = {d["date"]: d["value"] for d in insights.daily("active", self.db, WED)}
        self.assertEqual((chart["2026-12-14"], chart["2026-12-15"]), (None, 10))

    def test_leaderboard_page(self):
        for n, uid in enumerate(self.people(12)):
            leaderboard.join(uid, f"Ada {n}", "NG", self.db, WED)
            leaderboard.count_ledger(uid, {"events": [{"id": "checkin:2026-12-16", "at": int(WED.timestamp() - n) * 1000}]}, self.db, WED)
        kofi = self.person()
        leaderboard.join(kofi, "Kofi", "GH", self.db, WED)
        row = leaderboard.board(kofi, "everyone", "week", self.db, WED)["rows"][0]
        leaderboard.report(kofi, row["id"], db_path=self.db, now=WED)
        page = insights.leaderboard_page("week", "NG", self.db, WED)
        self.assertEqual((page["members"], page["countries"], len(page["nigeria"]), len(page["country"]["rows"])), (13, 2, 10, 12))
        self.assertEqual(page["leaders"], [
            {"country": "NG", "members": 12, "leader": {"rank": 1, "nickname": "Ada 11", "country": "NG", "points": 1}},
            {"country": "GH", "members": None, "leader": None},
        ])
        self.assertEqual([(r["nickname"], r["reports"], r["still_used"]) for r in page["reports"]], [("Ada 11", 1, True)])

    # --- who may see what ---

    def _staff(self, email, role):
        admin.ensure_built_in_roles(self.db)
        with accounts.connect(self.db) as conn:
            conn.execute("INSERT INTO staff (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, 1)",
                         (f"stf_{role}", email, role, accounts.hash_password("StrongPass!1")))
            conn.execute("INSERT INTO staff_roles (staff_id, role_id, granted_at) VALUES (?, ?, 1)", (f"stf_{role}", role))
        start = self.client.post("/v1/admin/auth/login", json={"email": email, "password": "StrongPass!1"}).json()
        done = self.client.post("/v1/admin/auth/verify", json={"email": email, "code": start["dev_code"]}).json()
        return {"Authorization": f"Bearer {done['access_token']}"}

    def test_permissions(self):
        pages = {name: f"/v1/admin/insights/{name}" for name in ("overview", "people", "training", "leaderboard")}
        see = lambda who: {name for name, path in pages.items() if self.client.get(path, headers=who).status_code == 200}
        search = lambda who, text="Person1": self.client.post("/v1/admin/people/search", headers=who, json={"text": text})
        self.person()
        owner, viewer = self._staff("o@example.com", "super_admin"), self._staff("v@example.com", "viewer")
        moderator, support = self._staff("m@example.com", "moderator"), self._staff("s@example.com", "support")
        self.assertEqual(see(owner), set(pages))
        self.assertEqual(see(viewer), {"overview", "people", "training"})
        self.assertEqual(see(moderator), {"leaderboard"})
        self.assertEqual(see(support), set())
        self.assertEqual([search(w).status_code for w in (owner, support, viewer, moderator)], [200, 200, 403, 403])
        self.assertEqual(self.client.get(pages["overview"]).status_code, 401)
        self.assertEqual(self.client.get(pages["overview"] + "?period=year", headers=owner).status_code, 400)
        self.assertEqual(self.client.get(pages["leaderboard"] + "?country=XX", headers=owner).status_code, 400)

        found = search(support).json()["people"]
        self.assertEqual([(p["nickname"], p["email"], p["status"], p["staff"]) for p in found], [("Person1", "p***@example.com", "Active", None)])
        self.assertEqual(set(found[0]), {"nickname", "email", "status", "joined", "staff"})
        self.assertEqual(len(search(support, "p1@example.com").json()["people"]), 1)
        self.assertEqual(search(support, "@example.com").json()["people"], [])  # only a whole address
        self.assertEqual(search(support, "%").json()["people"], [])
        self.assertEqual(search(support, "__").json()["people"], [])
        log = self.client.get("/v1/admin/audit", headers=owner).json()["entries"]
        searches = [e for e in log if e["action"] == "person_searched"]
        self.assertTrue(searches)
        self.assertNotIn("Person1", json.dumps(searches))


if __name__ == "__main__":
    unittest.main()
