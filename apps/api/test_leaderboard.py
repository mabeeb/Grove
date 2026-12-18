import json
import os
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient

os.environ["WORKOUT_APP_DEV_CODES"] = "true"
os.environ["WORKOUT_APP_ENV"] = "development"
os.environ["GROVE_EMAIL_ENABLED"] = "0"

from apps.api import accounts, leaderboard, main

ROOT = Path(__file__).resolve().parents[2]
UTC = timezone.utc
# Wednesday 16 Dec 2026, 13:00 in Nigeria. The points week began on Monday 14 Dec.
WED = datetime(2026, 12, 16, 12, 0, tzinfo=UTC)
ms = lambda when: int(when.timestamp() * 1000)


def entry(kind, ref, when, **more):
    return {"id": f"{kind}:{ref}", "kind": kind, "points": 999, "at": ms(when), **more}


def session(when, days=3, **more):
    return entry("session", when.date().isoformat(), when, days=days, **{"open": 1200, "planned": 1200, **more})


class PointsCasesTest(unittest.TestCase):
    """The same cases as the phone's pointsParity.test.ts."""

    def test_shared_cases(self):
        shared = json.loads((ROOT / "Decision Model" / "parity" / "points_cases.json").read_text())
        for steps, rules in zip(shared["cases"], shared["rules"]):
            counted = []
            for step in steps:
                earned, _ = leaderboard.points.decide(step, counted, rules or leaderboard.points.RULES)
                self.assertEqual(earned, step["expected"], step)
                if earned:
                    counted.append({"id": step["id"], "kind": step["id"].split(":")[0], "points": earned,
                                    "week": leaderboard.points.week_key(step["at"])})

    def test_week_turns_at_monday_midnight_in_nigeria(self):
        key = lambda *a: leaderboard.points.week_key(ms(datetime(*a, tzinfo=UTC)))
        self.assertEqual(key(2026, 12, 20, 22, 59), "2026-12-14")
        self.assertEqual(key(2026, 12, 20, 23, 0), "2026-12-21")


class LeaderboardTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "board.sqlite3"
        self._orig = os.environ.get("WORKOUT_APP_DB_PATH")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db)
        accounts.init_db(self.db)
        main.limiter.reset()
        self.client = TestClient(main.app)
        self.made = 0

    def tearDown(self):
        if self._orig is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self._orig
        self.tmp.cleanup()

    def person(self, nickname=None, country=None, dob="1995-05-10", joined=WED - timedelta(days=60)):
        self.made += 1
        user = accounts.create_google_user(f"p{self.made}@example.com", "Real Name", dob, True, db_path=self.db, now=joined)
        if nickname:
            leaderboard.join(user["id"], nickname, country, self.db, joined)
        return user["id"]

    def earn(self, uid, *events, now=WED):
        return leaderboard.count_ledger(uid, {"events": list(events)}, self.db, now)

    def board(self, uid, which="group", period="week", now=WED):
        return leaderboard.board(uid, which, period, self.db, now)

    def points_of(self, uid, **kw):
        return self.board(uid, **kw)["you"]["points"]

    # --- points ---

    def test_points_are_worked_out_here_and_counted_once(self):
        uid = self.person("Ada")
        events = [session(WED), entry("checkin", "2026-12-16", WED), entry("session_streak", "2026-12-16", WED)]
        self.assertEqual(self.earn(uid, *events), 3)
        self.assertEqual(self.earn(uid, *events), 0)
        self.assertEqual(self.points_of(uid), 20 + 1 + 1)  # not the 999s the phone claimed

    def test_refuses_what_cannot_be_true(self):
        uid = self.person("Ada")
        refused = [
            session(WED, open=500),                                       # open for under half the time
            entry("session_streak", "2026-12-15", WED),                   # no session that day
            entry("session", "2026-12-10", WED, days=1),                  # a day that isn't today
            entry("checkin", "2026-12-17", WED + timedelta(hours=20)),    # not yet
            entry("checkin", "2026-11-20", WED - timedelta(days=26)),     # too long ago
            entry("review", "2026-12-15", WED),                           # not a Monday
            entry("lesson", "made-up", WED), entry("walk", "2026-12-16", WED), entry("gift", "1", WED),
            {"id": "session:2026-12-16", "at": "soon"}, {"id": 5}, "x", None,
        ]
        main.content_store.ensure_seeded(self.db)
        self.assertEqual(self.earn(uid, *refused), 0)
        self.assertEqual(self.earn(uid, entry("lesson", "l01-how-your-plan-was-built", WED)), 1)

    def test_weekly_limits_hold_whatever_is_sent(self):
        uid = self.person("Ada")
        monday = datetime(2026, 12, 14, 1, 0, tzinfo=UTC)
        events = []
        for i in range(60):
            when = monday + timedelta(minutes=i)
            for days in (1, 2, 5):
                for away in (-1, 0, 1):
                    day = (when + timedelta(days=away)).date()
                    events.append(entry("session", day.isoformat(), when, days=days, open=1, planned=1))
                    events.append(entry("checkin", day.isoformat(), when))
            events.append(entry("lesson", f"x{i}", when))
            events.append(entry("quiz", f"x{i}", when))
        self.earn(uid, *events)
        self.assertLessEqual(self.points_of(uid), 60 + 6 + 6 + 9)

    def test_a_long_streak_needs_an_old_account(self):
        new = self.person("New", joined=WED - timedelta(days=3))
        old = self.person("Old", joined=WED - timedelta(days=400))
        claim = entry("week_streak", "2026-12-14", WED, streak=52)
        self.earn(new, claim)
        self.earn(old, claim)
        self.assertEqual((self.points_of(new), self.points_of(old)), (5, 18))

    def test_sessions_from_before_the_time_check_still_count(self):
        uid = self.person("Ada")
        self.earn(uid, {"id": "session:2026-12-15", "kind": "session", "points": 30, "week": "2026-12-14", "date": "2026-12-15"})
        self.assertEqual(self.points_of(uid), 30)

    # --- boards ---

    def test_order_ties_and_people_without_points(self):
        ada, bisi, chi, dayo = (self.person(n) for n in ("Ada", "Bisi", "Chi", "Dayo"))
        self.earn(ada, session(WED))
        self.earn(chi, session(WED - timedelta(hours=3)))  # the same points, earlier
        self.earn(bisi, session(WED), entry("checkin", "2026-12-16", WED))
        rows = self.board(ada)["rows"]
        self.assertEqual([(r["nickname"], r["rank"]) for r in rows], [("Bisi", 1), ("Chi", 2), ("Ada", 3), ("Dayo", None)])
        self.assertEqual([r["you"] for r in rows], [False, False, True, False])
        self.assertEqual([r["nickname"] for r in self.board(dayo, "everyone")["rows"]], ["Bisi", "Chi", "Ada"])

    def test_resets_on_monday_in_nigeria_and_keeps_the_month(self):
        uid = self.person("Ada")
        sunday = datetime(2026, 12, 20, 22, 30, tzinfo=UTC)
        self.earn(uid, session(sunday), now=sunday)
        self.assertEqual(self.points_of(uid, now=sunday), 20)
        monday = sunday + timedelta(minutes=30)  # 00:00 on Monday in Lagos
        self.assertEqual(self.points_of(uid, now=monday), 0)
        self.assertEqual(self.points_of(uid, which="everyone", period="month", now=monday), 20)
        january = datetime(2026, 12, 31, 23, 0, tzinfo=UTC)
        self.assertEqual(self.points_of(uid, which="everyone", period="month", now=january), 0)

    def test_groups_fill_to_30_in_joining_order(self):
        people = [self.person(f"Person {i}") for i in range(31)]
        self.assertEqual(self.board(people[0])["people"], 30)
        self.assertEqual(self.board(people[30])["people"], 1)

    def test_top_50_and_your_own_rank(self):
        people = [self.person(f"Person {i}") for i in range(52)]
        for i, uid in enumerate(people):
            self.earn(uid, session(WED + timedelta(seconds=i)))
        seen = self.board(people[51], "everyone", now=WED + timedelta(minutes=5))
        self.assertEqual((len(seen["rows"]), seen["people"], seen["you"]["rank"]), (50, 52, 52))

    def test_country_board(self):
        ng, ng2, gh, none = self.person("Ada", "NG"), self.person("Bisi", "NG"), self.person("Kofi", "GH"), self.person("Zed")
        for uid in (ng, ng2, gh, none):
            self.earn(uid, session(WED))
        self.assertEqual({r["nickname"] for r in self.board(ng, "country")["rows"]}, {"Ada", "Bisi"})
        with self.assertRaises(leaderboard.LeaderboardError) as caught:
            self.board(none, "country")
        self.assertEqual(caught.exception.code, "no_country")

    def test_teens_never_appear(self):
        teen = self.person(dob="2010-01-01")
        for action in (lambda: leaderboard.join(teen, "Teen", None, self.db, WED), lambda: self.board(teen),
                       lambda: leaderboard.membership(teen, self.db, WED)):
            with self.assertRaises(leaderboard.LeaderboardError) as caught:
                action()
            self.assertEqual(caught.exception.code, "adults_only")
        # Even a row that got in some other way stays hidden.
        adult = self.person("Ada")
        with accounts.connect(self.db) as conn:
            conn.execute(
                "INSERT INTO leaderboard_members (user_id, member_id, nickname, group_id, joined_at, consent_version) VALUES (?, 'm_t', 'Teen', 1, 1, 'x')",
                (teen,),
            )
        self.earn(teen, session(WED))
        self.assertEqual([r["nickname"] for r in self.board(adult)["rows"]], ["Ada"])
        self.assertEqual(self.board(adult, "everyone")["rows"], [])

    def test_a_row_shows_nothing_private(self):
        ada, bisi = self.person("Ada", "NG"), self.person("Bisi")
        row = next(r for r in self.board(bisi)["rows"] if r["nickname"] == "Ada")
        self.assertEqual(set(row), {"id", "rank", "nickname", "country", "points", "streak", "you"})
        text = json.dumps(self.board(bisi))
        for private in (ada, "Real Name", "example.com", "1995"):
            self.assertNotIn(private, text)

    # --- membership ---

    def test_leaving_erases_and_rejoining_keeps_a_moderators_hide(self):
        ada, bisi = self.person("Ada", "NG"), self.person("Bisi")
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE leaderboard_members SET hidden_at = 1 WHERE user_id = ?", (ada,))
        leaderboard.leave(ada, self.db, WED)
        with accounts.connect(self.db) as conn:
            row = conn.execute("SELECT nickname, country FROM leaderboard_members WHERE user_id = ?", (ada,)).fetchone()
        self.assertEqual(tuple(row), ("", None))
        with self.assertRaises(leaderboard.LeaderboardError):
            self.board(ada)
        leaderboard.join(ada, "Ada", None, self.db, WED)
        self.assertEqual([r["nickname"] for r in self.board(bisi)["rows"]], ["Bisi"])
        self.assertEqual({r["nickname"] for r in self.board(ada)["rows"]}, {"Ada", "Bisi"})

    def test_nicknames(self):
        for good in ("Tunde_runs", "Chi", "Titilayo", "Shittu", "Naziru", "Ẹ̀bùnolúwa", "Dayọ̀ 2", "O'Neil", "Jean-Luc", "Cassandra", "Nigerian Queen", "李小龙"):
            self.assertTrue(leaderboard.clean_nickname(good), good)
        for bad in ("", "A", "x" * 21, "ada@mail.com", "www.x/y", "0803 123 4567", "12", "🔥🔥", "a\u202eb", "Ada\nBisi\u200b", "_ada"):
            with self.assertRaises(leaderboard.LeaderboardError, msg=bad) as caught:
                leaderboard.clean_nickname(bad)
            self.assertEqual(caught.exception.code, "invalid_nickname", bad)
        for rude in ("FuCk", "f.u.c.k", "sh1t", "s h i t", "Fúck", "big whore", "Grove", "Grove Admin", "n1gg3r",
                     "fuuuuck", "Niggggger", "fu\u0441k", "Ass hole", "dickhead22", "pu55y", "Ashawo", "olodo", "MUMU",
                     "yahoo boy", "dan iska", "Boko Haram", "kill yourself", "p0rn", "bet9ja tips", "Official",
                     "Super Admin", "Moderator 1", "WhatsApp me", "xxx"):
            with self.assertRaises(leaderboard.LeaderboardError, msg=rude) as caught:
                leaderboard.clean_nickname(rude)
            self.assertEqual(caught.exception.code, "nickname_not_allowed", rude)

    def test_real_names_are_never_blocked(self):
        names = """Kike Sambo Titi Titilope Shittu Nazir Naziru Nazifa Fagbemi Fagunwa Fagbenle Dickson Cockburn
            Hancock Cassandra Cassidy Assumpta Hassan Bassey Essien Essex Analise Anali Cumberland Kumapayi Grover Groves
            Raphael Therapist Grape_ape Scunthorpe Penny Pennington Nigeria Nigerian Niger_Delta Nigel Nwachukwu
            Chukwuemeka Ifunanya Ngozi Uche Obong Obongo Toto_Ade Ode Oko Okocha Dyke Heroine Methuselah Buttercup
            Shitta Ashiru Uwais Ubani Mumuni Olodumare Adebayo Oluwaseun Temitope Damilola Babatunde Abdullahi Allahyar
            Maryam Musa Aminu Fatima Zainab Halima Hadiza Danladi Ikechukwu Obinna Chidinma Adaeze Nkechi Ekwueme
            Tosin Bisola Yewande Folasade Ayo Fola Coachella Staffordshire Systema Modupe Moderate Sussex Middlesex
            Christ_Jesus Faith Blessing Godswill Goodluck Success Peculiar Precious Kofi Kwame Akosua Wanjiru
            Mohammed Xxavier Aaliyah Hoebeke Clitheroe Pakistan Spice Spicy Gookin Cooney Thottam Cocky Peacock""".split()
        names.remove("Toto_Ade")  # "toto" on its own is a Pidgin sexual word
        for name in names:
            self.assertTrue(leaderboard.clean_nickname(name.replace("_", " ")), name)

    def test_reporting_hides_the_nickname_for_the_reporter_only(self):
        ada, bisi, chi = self.person("Ada"), self.person("Bisi"), self.person("Chi")
        target = next(r["id"] for r in self.board(bisi)["rows"] if r["nickname"] == "Ada")
        leaderboard.report(bisi, target, db_path=self.db, now=WED)
        leaderboard.report(bisi, target, db_path=self.db, now=WED)
        self.assertEqual({r["nickname"] for r in self.board(bisi)["rows"]}, {None, "Bisi", "Chi"})
        self.assertIn("Ada", {r["nickname"] for r in self.board(chi)["rows"]})
        with accounts.connect(self.db) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0], 1)
        leaderboard.join(ada, "Ada Two", None, self.db, WED)  # a new nickname shows again
        self.assertIn("Ada Two", {r["nickname"] for r in self.board(bisi)["rows"]})
        with self.assertRaises(leaderboard.LeaderboardError):
            leaderboard.report(ada, target, db_path=self.db, now=WED)

    def test_country_lists_match(self):
        names = json.loads((ROOT / "apps" / "web" / "data" / "countries.json").read_text(encoding="utf-8"))
        self.assertEqual({c["code"] for c in names}, set(leaderboard.COUNTRIES))

    # --- the streak flame ---

    def test_streak_and_the_day_it_ends(self):
        plan = {"schedule": [{"weekday": d} for d in ("Mon", "Wed", "Fri")]}
        wed = date(2026, 12, 16)
        work = lambda done, protected=(), today=wed: leaderboard.work_out_streak(
            {"start": "2026-12-07", "done": list(done), "protected": list(protected)}, plan, today
        )
        week = ["2026-12-07", "2026-12-09", "2026-12-11", "2026-12-14"]
        self.assertEqual(work(week), (4, "2026-12-16"))
        self.assertEqual(work([*week, "2026-12-16"]), (5, "2026-12-18"))
        self.assertEqual(work(week, ["2026-12-16"]), (4, "2026-12-18"))  # a health rest day is safe
        self.assertEqual(work(week[:3]), (0, None))  # Monday was missed
        self.assertEqual(leaderboard.work_out_streak(None, plan, wed), (0, None))
        self.assertEqual(leaderboard.work_out_streak({"start": "2026-12-07", "done": week}, {"schedule": [{"weekday": "?"}]}, wed), (0, None))

    def test_flame_goes_out_by_itself(self):
        uid = self.person("Ada")
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE leaderboard_members SET streak = 4, streak_until = '2026-12-16' WHERE user_id = ?", (uid,))
        flame = lambda now: self.board(uid, now=now)["rows"][0]["streak"]
        self.assertEqual(flame(WED), 4)
        self.assertEqual(flame(datetime(2026, 12, 17, 11, 0, tzinfo=UTC)), 4)  # still the 16th somewhere
        self.assertEqual(flame(datetime(2026, 12, 17, 12, 0, tzinfo=UTC)), 0)

    # --- over HTTP, as the app uses it ---

    def test_the_app_path(self):
        def sign_up(email, dob="1995-05-10"):
            reg = self.client.post("/v1/auth/register", json={"email": email, "password": "StrongPass!1", "nickname": "Kemi", "date_of_birth": dob, "teen_consent": {"given": True, "guardian_name": "G", "guardian_email": "g@example.com", "sync_allowed": True}})
            ver = self.client.post("/v1/auth/verify-email", json={"email": email, "code": reg.json()["dev_code"]})
            return {"Authorization": f"Bearer {ver.json()['access_token']}"}

        ada, bisi, teen = sign_up("a@example.com"), sign_up("b@example.com"), sign_up("t@example.com", "2011-01-01")
        now = datetime.now(UTC)
        save = lambda who, *events: self.client.put("/v1/user/state", headers=who, json={"items": {leaderboard.POINTS_KEY: {"events": list(events), "carried": 0}}})
        self.assertEqual(save(ada, session(now)).status_code, 200)  # earned before joining
        before = self.client.get("/v1/leaderboard/membership", headers=ada).json()
        self.assertEqual(before, {"member": None, "ask_to_show_profile": False, "notice": None, "suggested_nickname": "Kemi"})
        self.assertEqual(self.client.get("/v1/leaderboard/group", headers=ada).status_code, 403)
        self.assertEqual(self.client.post("/v1/leaderboard/membership", headers=ada, json={"nickname": "Ada", "country": "NG"}).status_code, 200)
        self.assertEqual(self.client.post("/v1/leaderboard/membership", headers=bisi, json={"nickname": "Bisi", "country": "XX"}).status_code, 400)
        self.client.post("/v1/leaderboard/membership", headers=bisi, json={"nickname": "Bisi"})
        save(bisi, entry("checkin", now.date().isoformat(), now))
        rows = self.client.get("/v1/leaderboard/group", headers=bisi).json()["rows"]
        self.assertEqual([(r["nickname"], r["points"]) for r in rows], [("Ada", 20), ("Bisi", 1)])
        self.assertEqual(self.client.post("/v1/leaderboard/reports", headers=bisi, json={"member_id": rows[0]["id"]}).status_code, 200)
        for path in ("membership", "group", "everyone"):
            self.assertEqual(self.client.get(f"/v1/leaderboard/{path}", headers=teen).status_code, 403)
            self.assertEqual(self.client.get(f"/v1/leaderboard/{path}").status_code, 401)
        self.assertEqual(save(teen, session(now)).status_code, 200)
        self.assertEqual(self.client.delete("/v1/leaderboard/membership", headers=ada).status_code, 200)
        self.assertEqual(len(self.client.get("/v1/leaderboard/group", headers=bisi).json()["rows"]), 1)
        # A strange ledger never breaks the save itself.
        self.assertEqual(save(bisi, {"id": "session:x", "at": 1e300}).status_code, 200)


if __name__ == "__main__":
    unittest.main()
