"""Focus workouts (17 Nov 2026): one-off sessions for one body area, built by focus_workouts.py.
They must keep every safety rule of the weekly plan, train the chosen area, fit the minutes,
and keep unreviewed content hidden in release mode.
Run from the Plan templates folder:
    python -m unittest test_focus_workouts
"""

import importlib.util
import re
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("focus_workouts", HERE / "focus_workouts.py")
fw = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(fw)
pp, tt, lt = fw.pp, fw.tt, fw.lt

TODAY = date(2026, 11, 17)
DOSE = re.compile(r"^(\d+)x(\d+|AMRAP)(s?)$")
GENTLE_CAPS = {"sets": 3, "reps": 12, "seconds": 30}
ADULT = dict(nickname="T", date_of_birth="1995-06-15", gender="male", red_flags=[], cleared_by_doctor=False,
             other_condition=False, injury_areas=[], sick_today=False, pregnancy_status="no", pregnancy=None,
             after_birth=None, activity="moderate", stairs_ok=True, floor_ok=True, one_leg_ok=True,
             tried_before="on_and_off", quit_reasons=[], start_intensity="moderate", goals=["health"],
             where="indoor_room", equipment=["wall", "doorway", "sturdy_chair", "stable_step", "backpack",
                                             "table_or_counter"], quiet=False, days=3, minutes=20)
LEVELS = {"g": dict(activity="light", tried_before="never", start_intensity="very_gentle"),
          "m": dict(activity="moderate", tried_before="on_and_off", start_intensity="moderate"),
          "c": dict(activity="regular", tried_before="consistent", start_intensity="challenging")}


class FocusWorkouts(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lib = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
        cls.data = tt.load(tt.TEMPLATES)
        cls.plans = {p["id"]: p for p in tt.expand(cls.data)}
        cls.focus = fw.load_focus()
        cls.doses = fw.template_doses(cls.data)

    def build(self, u, workout="glutes", minutes=20, **kw):
        kw.setdefault("release_mode", False)
        return fw.build(u, workout, minutes, self.data, self.plans, self.lib, self.data["timing"], self.focus,
                        today=TODAY, **kw)

    def every_workout(self, u):
        for w in self.focus["workouts"]:
            for minutes in self.focus["minutes"]:
                yield w, minutes, self.build(u, w["id"], minutes)

    # ------------------------------------------------------------ what a workout contains

    def test_moves_train_the_area_fit_the_minutes_and_suit_the_level(self):
        for lv, answers in LEVELS.items():
            u = dict(ADULT, **answers)
            for w, minutes, r in self.every_workout(u):
                with self.subTest(level=lv, workout=w["id"], minutes=minutes):
                    self.assertEqual(r["status"], "focus_workout", r.get("message"))
                    self.assertGreaterEqual(len(r["items"]), self.focus["min_moves"])
                    self.assertLessEqual(r["minutes"], minutes + tt.EXTRA_MINUTES)
                    self.assertEqual(r["circuit"], minutes <= 10)
                    tags = tt.resolve_focus_tags([w["focus_area"]])
                    for item in r["items"]:
                        e = self.lib[item["id"]]
                        self.assertTrue(tt.is_focus_match(e, tags), e["name"])
                        # these tests build with release_mode off, where draft moves are allowed
                        self.assertIn(e["review"], ("approved", "draft"), e["name"])
                        self.assertTrue(tt.suits_level(e, r["level"]), e["name"])
                    self.assertEqual(len({i["id"] for i in r["items"]}), len(r["items"]), "a move repeated")

    def test_doses_come_from_the_templates_or_the_standard_added_move_dose(self):
        for lv, answers in LEVELS.items():
            for w, minutes, r in self.every_workout(dict(ADULT, **answers)):
                for item in r["items"]:
                    e = self.lib[item["id"]]
                    kind = "reps" if e["format"] in ("reps", "per_side_reps") else "timed"
                    start = self.doses.get((e["id"], lv), tt.REPAIR_DOSE[kind][lv])
                    with self.subTest(level=lv, workout=w["id"], minutes=minutes, move=e["name"]):
                        # Fitting the minutes may only lower a dose (fewer sets, fewer reps, shorter holds),
                        # except that sets are first raised to the level's minimum (21 Nov 2026).
                        got, base = DOSE.match(item["dose"]), DOSE.match(start)
                        self.assertLessEqual(int(got[1]), max(int(base[1]), tt.LEVEL_SETS[lv][0]))
                        self.assertGreaterEqual(int(got[1]), tt.LEVEL_SETS[lv][0])
                        if got[2] != "AMRAP":
                            self.assertLessEqual(int(got[2]), int(base[2]))

    def test_gentle_gets_beginner_moves_within_the_gentle_caps(self):
        for w, minutes, r in self.every_workout(dict(ADULT, **LEVELS["g"])):
            for item in r["items"]:
                with self.subTest(workout=w["id"], minutes=minutes, move=item["name"]):
                    self.assertEqual(self.lib[item["id"]]["difficulty"], "beginner")
                    m = DOSE.match(item["dose"])
                    self.assertNotEqual(m[2], "AMRAP")
                    self.assertLessEqual(int(m[1]), GENTLE_CAPS["sets"])
                    self.assertLessEqual(int(m[2]), GENTLE_CAPS["seconds" if m[3] else "reps"])

    def test_same_answers_give_the_same_workout(self):
        u = dict(ADULT, **LEVELS["m"])
        self.assertEqual(self.build(u, "core", 20), self.build(dict(u), "core", 20))

    def test_challenging_starts_with_harder_moves_than_gentle(self):
        hard = self.build(dict(ADULT, **LEVELS["c"]), "upper_body", 30)
        easy = self.build(dict(ADULT, **LEVELS["g"]), "upper_body", 30)
        self.assertNotEqual([i["id"] for i in hard["items"]], [i["id"] for i in easy["items"]])

    # ------------------------------------------------------------ the weekly plan's safety rules

    def test_same_gates_as_the_weekly_plan(self):
        cases = {
            "no_account": dict(date_of_birth="2015-01-01"),
            "see_doctor": dict(red_flags=["chest_pain"]),
            "incomplete_answers": dict(floor_ok=None),
            "safety_answers_required": dict(pregnancy_status="prefer_not_to_say", gender="female"),
            "wait_clearance": dict(gender="female", after_birth={"cleared": False, "before": None}),
        }
        for status, change in cases.items():
            u = dict(ADULT, **change)
            if change.get("floor_ok", 1) is None:
                u.pop("floor_ok")
            with self.subTest(status):
                self.assertEqual(self.build(u)["status"], status)

    def test_filters_match_the_weekly_plan(self):
        profiles = {
            "no floor": dict(floor_ok=False),
            "pregnant after the first trimester": dict(gender="female", pregnancy_status="yes", pregnancy={
                "due_date": "2027-03-01", "complication": False, "before": "regular_strength"}),
            "knee and lower back pain": dict(injury_areas=["knees", "lower_back"]),
            "quiet, small room": dict(quiet=True, where="small_indoor"),
            "no items at all": dict(equipment=["none"]),
            "65+": dict(date_of_birth="1955-05-05", fall_last_year=False),
        }
        for name, change in profiles.items():
            u = dict(ADULT, **change)
            age = pp.age_on(u, TODAY)
            eff = tt.effective_profile({"design": {"family": "65+" if age >= 65 else "standard"}},
                                       pp.build_profile(u, age, TODAY))
            for w, minutes, r in self.every_workout(u):
                if r["status"] != "focus_workout":
                    self.assertEqual(r["status"], "focus_unavailable", r.get("message"))
                    continue
                moves = r["items"] + r["warmup"] + r["cooldown"]
                for item in moves:
                    with self.subTest(profile=name, workout=w["id"], minutes=minutes, move=item["name"]):
                        self.assertTrue(lt.mode_for(self.lib[item["id"]], eff))

    def test_sore_areas_today_are_left_out(self):
        r = self.build(dict(ADULT), "legs", 30, pain_areas=["knees"])
        self.assertEqual(r["status"], "focus_workout")
        for item in r["items"]:
            self.assertNotIn("knees", self.lib[item["id"]]["primary"], item["name"])
        self.assertTrue(any("left out today" in n for n in r["notes"]))

    def test_an_injured_focus_area_explains_why_there_is_no_workout(self):
        r = self.build(dict(ADULT, injury_areas=["glutes"]), "glutes", 20)
        if r["status"] == "focus_unavailable":
            self.assertIn("glute", r["message"].lower())
        else:
            for item in r["items"]:
                self.assertNotIn("glutes", self.lib[item["id"]]["primary"])

    def test_under_18_never_gets_max_sets(self):
        u = dict(ADULT, date_of_birth="2010-01-01", **LEVELS["c"])
        for w, minutes, r in self.every_workout(u):
            for item in r.get("items", []):
                with self.subTest(workout=w["id"], minutes=minutes, move=item["name"]):
                    self.assertNotIn("AMRAP", item["dose"])

    def test_65_plus_is_capped_at_moderate_and_uses_the_older_warm_up(self):
        u = dict(ADULT, date_of_birth="1955-05-05", fall_last_year=False, **LEVELS["c"])
        r = self.build(u, "legs", 30)
        self.assertEqual(r["status"], "focus_workout", r.get("message"))
        self.assertEqual(r["level"], "m")
        self.assertEqual([w["id"] for w in r["warmup"]][0], self.data["warmups"]["older"][0][0])

    # ------------------------------------------------------------ plan, rest days and release

    def test_rest_day_rule_at_gentle_and_moderate(self):
        for lv in ("g", "m"):
            with self.subTest(lv):
                self.assertEqual(self.build(dict(ADULT, **LEVELS[lv]), rest_day=True)["status"], "rest_day")
        self.assertEqual(self.build(dict(ADULT, **LEVELS["c"]), rest_day=True)["status"], "focus_workout")

    def test_never_harder_than_the_persons_own_level(self):
        u = dict(ADULT, **LEVELS["g"])
        self.assertEqual(self.build(u, level="c")["status"], "invalid_input")
        self.assertEqual(self.build(dict(ADULT, **LEVELS["c"]), level="g")["level"], "g")

    def test_trainer_reviewed_focus_workouts_are_available_in_release_mode(self):
        self.assertEqual(self.focus["review"], "approved")
        result = self.build(dict(ADULT), release_mode=True)
        self.assertEqual(result["status"], "focus_workout")
        self.assertFalse(result["draft"])

    def test_unreviewed_focus_workouts_stay_hidden_in_release_mode(self):
        unreviewed = dict(self.focus, review="pending_trainer_review")
        result = fw.build(dict(ADULT), "glutes", 20, self.data, self.plans, self.lib,
                          self.data["timing"], unreviewed, today=TODAY, release_mode=True)
        self.assertEqual(result["status"], "content_not_approved")

    def test_it_never_touches_the_answers(self):
        u = dict(ADULT)
        before = repr(u)
        self.build(u, "core", 30, pain_areas=["knees"])
        self.assertEqual(repr(u), before)

    def test_bad_input(self):
        self.assertEqual(self.build(dict(ADULT), "biceps")["status"], "invalid_input")
        self.assertEqual(self.build(dict(ADULT), "core", 15)["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main()
