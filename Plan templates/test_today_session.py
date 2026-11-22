"""Today-only changes to a session (owner decisions, 21 Nov 2026; trainer review reported complete):
short on time, today's conditions, swapping a move, feeling strong, and splitting in two. None of
them changes the weekly plan or the progression.
Run from the Plan templates folder:
    python -m unittest test_today_session
"""

import importlib.util
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("today_session", HERE / "today_session.py")
ts = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ts)
pp, tt, lt = ts.pp, ts.tt, ts.lt

TODAY = date(2026, 11, 16)  # a Monday: the Mon, Wed, Fri templates train today
BASE = dict(nickname="T", date_of_birth="1995-06-15", gender="male", red_flags=[], cleared_by_doctor=False,
            other_condition=False, injury_areas=[], sick_today=False, pregnancy_status="no", pregnancy=None,
            after_birth=None, stairs_ok=True, floor_ok=True, one_leg_ok=True, quit_reasons=None,
            activity="regular", tried_before="consistent", where="indoor_room",
            equipment=["wall", "doorway", "sturdy_chair", "backpack"], quiet=False, goals=["health"],
            start_intensity="moderate", days=3, minutes=30)
FINE = {"body": "fine", "energy": 5}


class TodaySession(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lib = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
        cls.data = tt.load(tt.TEMPLATES)
        cls.plans = {p["id"]: p for p in tt.expand(cls.data)}
        cls.t = cls.data["timing"]

    def build(self, release_mode=True, **kw):
        u = dict(BASE, **kw.pop("answers", {}))
        return ts.build(u, self.data, self.plans, self.lib, self.t, today=TODAY, release_mode=release_mode, **kw)

    def sets(self, r):
        return {i["id"]: tt.dose_sets(i["dose"]) for i in r["items"] if not tt.MINS.match(i["dose"])}

    def test_plain_today_is_the_plans_session(self):
        r = self.build()
        week = pp.pick(BASE, self.data, self.plans, self.lib, self.t, release_mode=True, today=TODAY)
        self.assertEqual((r["status"], r["weekday"]), ("plan", "Mon"))
        self.assertEqual([i["dose"] for i in r["items"]], [i["dose"] for i in week["q"]["days"][0]["items"]])
        self.assertTrue(r["today_only"])
        self.assertEqual(r["changes"], [])

    def test_rest_day_says_when_the_next_session_is(self):
        r = self.build(weekday="Tue")
        self.assertEqual((r["status"], r["next_session"]), ("rest_day", "Wed"))

    # ------------------------------------------------------------ short on time
    def test_short_on_time_fits_today_and_keeps_the_levels_sets(self):
        for minutes in (10, 15, 20):
            with self.subTest(minutes=minutes):
                r = self.build(minutes=minutes)
                self.assertEqual(r["status"], "plan")
                self.assertIn("shorter", r["changes"])
                self.assertTrue(r["minutes"] <= minutes or "the shortest it can be" in r["notes"][-1])
                self.assertGreaterEqual(min(self.sets(r).values()), tt.LEVEL_SETS["m"][0])
                full = self.build()
                balance = [i["id"] for i in full["items"] if self.lib[i["id"]]["category"] == "balance"]
                self.assertTrue(set(balance) <= {i["id"] for i in r["items"]})  # balance work stays

    def test_ten_minutes_today_is_a_circuit(self):
        self.assertTrue(self.build(minutes=10)["circuit"])
        self.assertFalse(self.build()["circuit"])

    def test_more_time_than_the_session_changes_nothing(self):
        self.assertEqual(self.build(minutes=60)["changes"], [])

    # ------------------------------------------------------------ today's conditions
    def test_todays_conditions_rebuild_the_session_safely(self):
        cond = {"equipment": ["none"], "quiet": True, "where": "small_indoor"}
        r = self.build(conditions=cond)
        self.assertEqual(r["status"], "plan")
        age = pp.age_on(BASE, TODAY)
        prof = pp.build_profile(dict(BASE, **cond), age, TODAY)
        eff = tt.effective_profile(self.plans[r["plan_id"]], prof)
        for i in r["items"]:
            self.assertTrue(lt.mode_for(self.lib[i["id"]], eff), i["name"])
        self.assertEqual(self.build(conditions={"minutes": 10})["status"], "invalid_input")
        self.assertEqual(self.build(conditions={"equipment": ["jetpack"]})["status"], "invalid_answers")

    # ------------------------------------------------------------ swaps
    def test_swap_options_train_the_same_muscles_safely(self):
        r = self.build()
        for item in r["items"]:
            e = self.lib[item["id"]]
            if e["category"] != "strength":
                continue
            opts = ts.swap_options(BASE, self.data, self.plans, self.lib, self.t, today=TODAY, exercise_id=item["id"])
            self.assertEqual(opts["status"], "ok")
            for o in opts["options"]:
                c = self.lib[o["id"]]
                with self.subTest(move=e["name"], option=c["name"]):
                    self.assertEqual(c["review"], "approved")  # release mode: never a draft move
                    self.assertTrue(set(c["primary"]) & set(e["primary"]))
                    self.assertEqual(c["category"], e["category"])
                    self.assertNotIn(o["id"], {i["id"] for i in r["items"]})

    def test_a_swap_is_applied_for_today_only(self):
        r = self.build()
        first = r["items"][0]
        opts = ts.swap_options(BASE, self.data, self.plans, self.lib, self.t, today=TODAY, exercise_id=first["id"])
        self.assertTrue(opts["options"])
        to = opts["options"][0]
        s = self.build(swaps=[{"from": first["id"], "to": to["id"]}])
        self.assertEqual((s["items"][0]["id"], s["items"][0]["dose"]), (to["id"], to["dose"]))
        self.assertIn("swap", s["changes"])
        self.assertEqual(self.build(swaps=[{"from": first["id"], "to": "jump-squat"}])["status"], "invalid_input")
        self.assertEqual(self.build(swaps=[{"from": "nope", "to": to["id"]}])["status"], "invalid_input")

    # ------------------------------------------------------------ feeling strong
    def test_feeling_strong_adds_a_set_within_the_level(self):
        plain, strong = self.build(), self.build(feeling_strong=True, checkin=FINE)
        self.assertTrue(strong["feeling_strong_applied"])
        hi = tt.LEVEL_SETS["m"][1]
        for k, n in self.sets(strong).items():
            if self.lib[k]["category"] == "strength":
                self.assertIn(n, (self.sets(plain)[k], self.sets(plain)[k] + 1))
                self.assertLessEqual(n, hi)
        self.assertLessEqual(strong["minutes"], BASE["minutes"] + tt.EXTRA_MINUTES)
        gentle = self.build(answers={"start_intensity": "very_gentle"}, feeling_strong=True, checkin=FINE)
        self.assertLessEqual(max(self.sets(gentle).values()), 3)

    def test_feeling_strong_only_when_its_safe(self):
        for case in (dict(checkin={"body": "sore_muscles", "energy": 5}), dict(checkin={"body": "fine", "energy": 3}),
                     dict(checkin=None), dict(checkin=FINE, easier_week=True),
                     dict(checkin=FINE, answers={"other_condition": True}), dict(checkin=FINE, minutes=10)):
            with self.subTest(case=case):
                r = self.build(feeling_strong=True, **case)
                self.assertEqual(r["status"], "plan")
                self.assertFalse(r["feeling_strong_applied"])
                self.assertTrue(any(n.startswith("Feeling strong: not today") for n in r["notes"]))

    # ------------------------------------------------------------ split
    def test_split_keeps_every_move_in_order(self):
        r = self.build(split=True)
        self.assertEqual(len(r["parts"]), 2)
        self.assertEqual([i["id"] for p in r["parts"] for i in p["items"]], [i["id"] for i in r["items"]])
        for p in r["parts"]:
            self.assertTrue(p["items"])
            self.assertGreater(p["minutes"], 0)

    def test_bad_input_is_refused(self):
        for kw in (dict(minutes=2), dict(minutes="ten"), dict(split="yes"), dict(swaps="squat"),
                   dict(weekday="Funday")):
            with self.subTest(kw=kw):
                self.assertEqual(self.build(**kw)["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main()
