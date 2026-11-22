"""Flexible plans (owner decisions, 21 Nov 2026; trainer review reported complete): the person's own
training days, minutes per day, circuit style, plans built from the weekly progression (with
ratings of single moves and body regions), the most sets that fit, and moving a session.
Run from the Plan templates folder:
    python -m unittest test_flexibility
"""

import importlib.util
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt, lt, wp = pp.tt, pp.lt, pp.wp

TODAY = date(2026, 11, 21)  # a Saturday
BASE = dict(nickname="T", date_of_birth="1995-06-15", gender="male", red_flags=[], cleared_by_doctor=False,
            other_condition=False, injury_areas=[], sick_today=False, pregnancy_status="no", pregnancy=None,
            after_birth=None, stairs_ok=True, floor_ok=True, one_leg_ok=True, quit_reasons=None,
            activity="regular", tried_before="consistent", where="indoor_room",
            equipment=["wall", "doorway", "sturdy_chair", "backpack"], quiet=False, goals=["health"],
            start_intensity="moderate", days=3, minutes=30)


class Flexibility(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lib = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
        cls.data = tt.load(tt.TEMPLATES)
        cls.plans = {p["id"]: p for p in tt.expand(cls.data)}
        cls.t = cls.data["timing"]

    def pick(self, today=TODAY, **change):
        return pp.pick(dict(BASE, **change), self.data, self.plans, self.lib, self.t, release_mode=True, today=today)

    def pick_prog(self, progression, easier_week=False, **change):
        return pp.pick(dict(BASE, **change), self.data, self.plans, self.lib, self.t, release_mode=True, today=TODAY,
                       progression=progression, easier_week=easier_week)

    def minutes_of(self, r):
        return {wd: tt.session_minutes(r["q"], d, self.lib, self.t) for d, wd in zip(r["q"]["days"], r["schedule"])}

    def main_sets(self, r):
        return [tt.dose_sets(i["dose"]) for d in r["q"]["days"] for i in d["items"]
                if self.lib[i["id"]]["category"] == "strength" and not tt.MINS.match(i["dose"])]

    # ------------------------------------------------------------ training days
    def test_the_person_picks_their_training_days(self):
        r = self.pick(training_days=["Tue", "Thu", "Sun"])
        self.assertEqual(r["status"], "plan")
        self.assertEqual(sorted(r["schedule"], key=tt.DAY_ORDER.index), ["Tue", "Thu", "Sun"])
        self.assertEqual(r["q"]["design"]["schedule"], r["schedule"])
        self.assertIn("Reminders: on Tue, Thu, Sun.", r["notes"])

    def test_back_to_back_days_get_the_fewest_shared_muscles_and_a_note(self):
        r = self.pick(training_days=["Mon", "Tue", "Wed"])
        self.assertEqual(r["status"], "plan")
        # Days are assigned on the template's sessions: the order with the fewest shared muscle groups.
        template = self.plans[r["plan_id"]]["days"]
        cost = lambda s: sum(len(x) for _, _, x in pp.back_to_back(template, s, self.lib))
        orders = [list(o) for o in __import__("itertools").permutations(["Mon", "Tue", "Wed"])]
        self.assertEqual(cost(pp.assign_days(template, ["Wed", "Mon", "Tue"], self.lib)), min(map(cost, orders)))
        pairs = pp.back_to_back(r["q"]["days"], r["schedule"], self.lib)
        self.assertEqual(bool(pairs), any(n.startswith("Back-to-back days:") for n in r["notes"]))
        spaced = self.pick(training_days=["Mon", "Wed", "Fri"])
        self.assertFalse(any(n.startswith("Back-to-back days:") for n in spaced["notes"]))

    def test_training_days_must_match_the_number_of_days(self):
        for days in (["Mon", "Tue"], ["Mon", "Mon", "Tue"], ["Mon", "Tue", "Funday"], "Mon"):
            with self.subTest(days=days):
                r = self.pick(training_days=days)
                self.assertEqual(r["status"], "invalid_answers")
                self.assertIn("training_days", r["invalid"])

    # ------------------------------------------------------------ minutes per day
    def test_each_day_keeps_its_own_minutes(self):
        r = self.pick(minutes=30, minutes_by_day={"Mon": 20, "Fri": 45})
        self.assertEqual(r["status"], "plan")
        self.assertEqual(r["day_minutes"], {"Mon": 20, "Wed": 30, "Fri": 45})
        for wd, took in self.minutes_of(r).items():
            self.assertLessEqual(took, r["day_minutes"][wd] + tt.EXTRA_MINUTES, wd)
        self.assertLess(self.minutes_of(r)["Mon"], self.minutes_of(self.pick(minutes=30))["Mon"] + 0.01)

    def test_minutes_by_day_only_for_training_days(self):
        r = self.pick(minutes_by_day={"Tue": 20})  # the template trains Mon, Wed, Fri
        self.assertEqual(r["status"], "invalid_answers")
        r = self.pick(training_days=["Mon", "Wed", "Fri"], minutes_by_day={"Tue": 20})
        self.assertEqual(r["status"], "invalid_answers")
        self.assertEqual(self.pick(minutes_by_day={"Mon": 25})["status"], "invalid_answers")  # 10, 20, 30, 45

    def test_a_ten_minute_day_is_a_circuit_and_the_others_are_not(self):
        r = self.pick(minutes=30, minutes_by_day={"Wed": 10})
        circuit = {wd: bool(d.get("circuit")) for d, wd in zip(r["q"]["days"], r["schedule"])}
        self.assertEqual(circuit, {"Mon": False, "Wed": True, "Fri": False})

    # ------------------------------------------------------------ circuit style
    def test_circuit_style_at_any_length_for_moderate_and_challenging(self):
        for level in ("moderate", "challenging"):
            with self.subTest(level=level):
                std = self.pick(start_intensity=level, minutes=45)
                r = self.pick(start_intensity=level, minutes=45, session_style="circuit")
                self.assertEqual(r["status"], "plan")
                self.assertTrue(all(d.get("circuit") for d in r["q"]["days"]))
                self.assertEqual(r["session_style"], "circuit")
                self.assertLessEqual(max(self.minutes_of(r).values()), max(self.minutes_of(std).values()))

    def test_gentle_keeps_its_rests(self):
        r = self.pick(start_intensity="very_gentle", minutes=30, session_style="circuit")
        self.assertEqual(r["status"], "plan")
        self.assertFalse(any(d.get("circuit") for d in r["q"]["days"]))
        self.assertTrue(any(n.startswith("Circuit style is used at Moderate and Challenging") for n in r["notes"]))

    # ------------------------------------------------------------ plans from the progression
    def test_the_progression_sets_the_week(self):
        r = self.pick_prog({"level": "m", "step": 3, "sets": 4, "harder": 0}, minutes=45)
        self.assertEqual((r["status"], r["level"]), ("plan", "m"))
        self.assertGreaterEqual(min(self.main_sets(r)), 4)
        self.assertEqual(r["progression"]["sets"], 4)
        easier = self.pick_prog({"level": "m", "step": 3, "sets": 4, "harder": 0}, easier_week=True, minutes=45)
        self.assertEqual(min(self.main_sets(easier)), 3)

    def test_safety_limits_cap_the_progression(self):
        r = self.pick_prog({"level": "c", "step": 2, "sets": 7, "harder": 0}, minutes=45, other_condition=True)
        self.assertEqual(r["status"], "plan")
        self.assertEqual(r["level"], "m")  # an ongoing condition: one level gentler than Challenging
        self.assertLessEqual(max(self.main_sets(r)), 6)
        self.assertTrue(any("keep you at Moderate at most" in w for w in r["why"]))

    def test_a_bad_progression_is_refused(self):
        for prog in ({"level": "x", "step": 1}, {"level": "m", "step": 0}, {"level": "m", "step": 1, "sets": 9},
                     {"level": "m", "step": 1, "regions": {"arms": 1}}):
            with self.subTest(prog=prog):
                self.assertEqual(self.pick_prog(prog)["status"], "invalid_input")

    def test_a_progression_too_big_for_the_minutes_is_cut_and_says_so(self):
        r = self.pick_prog({"level": "c", "step": 1, "sets": 9, "harder": 0}, start_intensity="challenging", minutes=45)
        self.assertEqual(r["status"], "plan")
        self.assertTrue(any("progression's extra sets were cut" in n for n in r["notes"]))
        for took in self.minutes_of(r).values():
            self.assertLessEqual(took, 45 + tt.EXTRA_MINUTES)

    def test_ratings_of_moves_and_regions_change_those_moves(self):
        prog = {"level": "m", "step": 2, "sets": 3, "harder": 0}
        base = self.pick_prog(prog, minutes=45)
        first = next(i for i in base["q"]["days"][0]["items"] if self.lib[i["id"]]["category"] == "strength")
        rated = self.pick_prog(dict(prog, moves={first["id"]: {"sets": -1, "effort": 0}}), minutes=45)
        dose = next(i["dose"] for i in rated["q"]["days"][0]["items"] if i["id"] == first["id"])
        self.assertEqual(tt.dose_sets(dose), tt.dose_sets(first["dose"]) - 1)
        self.assertTrue(any(n.startswith("Your own ratings adjust 1 move") for n in rated["notes"]))
        lighter = self.pick_prog(dict(prog, regions={"lower": -1}), minutes=45)
        for d in lighter["q"]["days"]:
            for i in d["items"]:
                e = self.lib[i["id"]]
                if e["category"] == "strength" and pp.region_of(e) == "lower" and not tt.MINS.match(i["dose"]):
                    self.assertEqual(tt.dose_sets(i["dose"]), 2, e["name"])

    def test_max_sets_that_fit(self):
        def most(level, minutes, days=3):
            return pp.max_sets_that_fit(dict(BASE, minutes=minutes, days=days), self.data, self.plans, self.lib,
                                        self.t, level, today=TODAY)
        self.assertEqual(most("g", 30), 3)                       # Gentle's maximum
        self.assertLessEqual(most("m", 20), most("m", 45))       # more minutes, at least as many sets
        self.assertLessEqual(most("m", 45), 6)
        self.assertEqual(most("c", 20), 0)                       # Challenging's 3 sets don't fit 20 minutes
        n = most("c", 45)
        self.assertGreaterEqual(n, 3)
        r = self.pick_prog({"level": "c", "step": 1, "sets": n, "harder": 0}, start_intensity="challenging", minutes=45)
        self.assertGreaterEqual(min(self.main_sets(r)), n)
        self.assertFalse(any("extra sets were cut" in x for x in r["notes"]))  # n sets really fit

    # ------------------------------------------------------------ moving a session
    def test_move_a_session_to_a_rest_day(self):
        r = self.pick()
        moved = pp.move_sessions(r, [{"from": "Mon", "to": "Tue"}], self.lib, today=date(2026, 11, 16))  # a Monday
        self.assertEqual(moved["status"], "plan")
        self.assertEqual(moved["schedule"], ["Tue", "Wed", "Fri"])
        self.assertEqual(moved["q"]["days"], r["q"]["days"])  # same sessions, new day
        self.assertIn("Tue", moved["day_minutes"])
        self.assertTrue(moved["notes"][0].startswith("This week only: Mon's session to Tue."))
        self.assertEqual(r["schedule"], ["Mon", "Wed", "Fri"])  # the original plan is untouched

    def test_never_two_sessions_on_one_day_or_a_day_that_has_passed(self):
        r = self.pick()
        self.assertEqual(pp.move_sessions(r, [{"from": "Mon", "to": "Wed"}], self.lib)["status"], "invalid_input")
        self.assertEqual(pp.move_sessions(r, [{"from": "Tue", "to": "Thu"}], self.lib)["status"], "invalid_input")
        late = pp.move_sessions(r, [{"from": "Fri", "to": "Thu"}], self.lib, today=date(2026, 11, 21))  # Saturday
        self.assertEqual(late["status"], "invalid_input")
        self.assertEqual(pp.move_sessions(r, [{"from": "Fri", "to": "Sun"}], self.lib, today=TODAY)["status"], "plan")


if __name__ == "__main__":
    unittest.main()
