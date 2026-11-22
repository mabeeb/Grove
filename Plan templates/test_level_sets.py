"""Sets per exercise by level (owner decision, 21 Nov 2026; trainer review reported complete):
Gentle 1 to 3, Moderate 2 to 6, Challenging at least 3 with no maximum yet. Every plan keeps
them, trimming for time never cuts below the minimum, and when the minimum doesn't fit the
person's minutes, the plan says which minutes or days would work.
Run from the Plan templates folder:
    python -m unittest test_level_sets
"""

import importlib.util
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt, lt = pp.tt, pp.lt
_wp = importlib.util.spec_from_file_location("weekly_progression", HERE.parent / "Decision Model" / "weekly_progression.py")
wp = importlib.util.module_from_spec(_wp)
_wp.loader.exec_module(wp)

TODAY = date(2026, 11, 21)
BASE = dict(nickname="T", date_of_birth="1995-06-15", gender="male", red_flags=[], cleared_by_doctor=False,
            other_condition=False, injury_areas=[], sick_today=False, pregnancy_status="no", pregnancy=None,
            after_birth=None, stairs_ok=True, floor_ok=True, one_leg_ok=True, quit_reasons=None,
            activity="regular", tried_before="consistent", where="indoor_room",
            equipment=["wall", "doorway", "sturdy_chair", "backpack"], quiet=False, goals=["health"])
CHOICE = {"g": "very_gentle", "m": "moderate", "c": "challenging"}


class LevelSets(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.lib = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
        cls.data = tt.load(tt.TEMPLATES)
        cls.plans = {p["id"]: p for p in tt.expand(cls.data)}

    def pick(self, level, days, minutes, release=True, **change):
        u = dict(BASE, start_intensity=CHOICE[level], days=days, minutes=minutes, **change)
        return pp.pick(u, self.data, self.plans, self.lib, self.data["timing"], release_mode=release, today=TODAY)

    def test_the_rule_is_the_same_in_plans_and_progression(self):
        self.assertEqual(tt.LEVEL_SETS, wp.LEVEL_SETS)
        self.assertEqual(tt.LEVEL_SETS["g"][1], wp.GENTLE_CAPS["sets"])

    def test_every_plan_keeps_its_levels_sets(self):
        for level in ("g", "m", "c"):
            lo, hi = tt.LEVEL_SETS[level]
            for days in (2, 3, 4, 5):
                for minutes in (10, 20, 30, 45):
                    for release in (True, False):
                        r = self.pick(level, days, minutes, release)
                        with self.subTest(level=level, days=days, minutes=minutes, release=release):
                            if r["status"] == "time_fit_review_required":
                                continue  # checked in the next test
                            self.assertEqual(r["status"], "plan", r.get("message"))
                            self.assertLessEqual(r["longest"], minutes + tt.EXTRA_MINUTES)
                            for d in r["q"]["days"]:
                                for i in d["items"]:
                                    if self.lib[i["id"]]["category"] not in ("strength", "balance"):
                                        continue
                                    sets = tt.dose_sets(i["dose"])
                                    self.assertGreaterEqual(sets, lo, (d["name"], i))
                                    if hi is not None:
                                        self.assertLessEqual(sets, hi, (d["name"], i))

    def test_a_session_too_short_for_the_sets_says_what_works(self):
        r = self.pick("c", 3, 10)
        self.assertEqual(r["status"], "time_fit_review_required")
        self.assertIn("at least 3 sets", r["message"])
        self.assertTrue(r["fit_minutes"])
        self.assertIn(f"{r['fit_minutes'][0]} minutes", r["message"])
        self.assertEqual(self.pick("c", 3, r["fit_minutes"][0])["status"], "plan")
        m = self.pick("c", 3, 20)
        self.assertEqual(m["status"], "time_fit_review_required")
        self.assertTrue(m["fit_days"])
        for days in m["fit_days"]:
            self.assertEqual(self.pick("c", days, 20)["status"], "plan")
        self.assertTrue(m["fit_circuit"])  # circuit style fits 20 minutes (21 Nov 2026)
        self.assertIn("as a circuit", m["message"])
        self.assertEqual(self.pick("c", 3, 20, session_style="circuit")["status"], "plan")
        self.assertFalse(self.pick("c", 3, 10)["fit_circuit"])

    def test_up_to_5_extra_minutes_keep_the_exercises_and_the_plan_says_so(self):
        # Owner decision, 21 Nov 2026: a session may run up to 5 minutes over the chosen length.
        r = self.pick("m", 3, 10)  # needed 2+ sets on 3 days: didn't fit 10 minutes before
        self.assertEqual(r["status"], "plan")
        self.assertGreater(r["longest"], 10)
        self.assertLessEqual(r["longest"], 10 + tt.EXTRA_MINUTES)
        self.assertEqual(r["chosen_minutes"], 10)
        self.assertTrue(r["extra_minutes"])
        self.assertTrue(all(0 < x <= tt.EXTRA_MINUTES for x in r["extra_minutes"].values()))
        self.assertIn("longer than the 10 minutes you chose", r["notes"][0])
        for d in r["q"]["days"]:
            self.assertLessEqual(tt.session_minutes(r["q"], d, self.lib, self.data["timing"]), 10 + tt.EXTRA_MINUTES)

    def test_gentle_still_fits_every_session_length(self):
        for days in (2, 3, 4, 5):
            for minutes in (10, 20, 30, 45):
                with self.subTest(days=days, minutes=minutes):
                    self.assertEqual(self.pick("g", days, minutes)["status"], "plan")


class ProgressionSets(unittest.TestCase):
    def test_steps_and_easier_weeks_keep_the_levels_sets(self):
        for level, doses in (("g", ["1x8", "2x10", "2x20s"]), ("m", ["1x10", "2x10", "3x12", "6x10", "2xAMRAP"]),
                             ("c", ["1x10", "2x10", "3x10", "5xAMRAP", "3x30s", "8x10"])):
            lo, hi = wp.LEVEL_SETS[level]
            for dose in doses:
                for step in (1, 2, 3):
                    for easier in (False, True):
                        out = wp.progressed_dose(dose, level, step, easier_week=easier)
                        sets = int(out.split("x")[0])
                        with self.subTest(level=level, dose=dose, step=step, easier=easier):
                            self.assertGreaterEqual(sets, lo)
                            if hi is not None:
                                self.assertLessEqual(sets, hi)

    def test_sets_grow_over_the_steps(self):
        # Since 21 Nov 2026 every step-up adds a set (target = the level's minimum + step - 1).
        self.assertEqual(wp.progressed_dose("1x10", "m", 1), "2x10")   # raised to Moderate's minimum
        self.assertEqual(wp.progressed_dose("1x10", "m", 3), "4x10")   # two step-ups: two more sets
        self.assertEqual(wp.progressed_dose("2x10", "c", 1), "3x10")   # raised to Challenging's minimum
        self.assertEqual(wp.progressed_dose("2x10", "c", 3), "5x10")
        self.assertEqual(wp.progressed_dose("3x10", "c", 1, sets=12), "12x10")  # Challenging has no maximum yet
        self.assertEqual(wp.progressed_dose("3x10", "m", 9), "6x10")   # Moderate stops at 6

    def test_easier_week_at_the_minimum_eases_reps_instead(self):
        self.assertEqual(wp.progressed_dose("3x10", "c", 1, easier_week=True), "3x8")
        self.assertEqual(wp.progressed_dose("3x30s", "c", 1, easier_week=True), "3x20s")
        self.assertEqual(wp.progressed_dose("1x10", "g", 1, easier_week=True), "1x10")  # Gentle unchanged


if __name__ == "__main__":
    unittest.main()
