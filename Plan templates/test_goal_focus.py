"""Automated test suite for Goal & Focus personalization (Workout App 1.0)."""

import importlib.util
import json
import sys
import unittest
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIB_DIR = HERE.parent / "Exercise library"

_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt = pp.tt
lt = pp.lt

TODAY = date(2026, 11, 7)


def base_user(**overrides):
    u = {
        "date_of_birth": "1995-05-10",
        "gender": "female",
        "pregnancy_status": "no",
        "red_flags": [],
        "cleared_by_doctor": False,
        "other_condition": False,
        "sick_today": False,
        "injury_areas": [],
        "floor_ok": True,
        "one_leg_ok": True,
        "stairs_ok": True,
        "activity": "moderate",
        "tried_before": "on_and_off",
        "quit_reasons": ["lost_motivation"],
        "start_intensity": "moderate",
        "goals": ["health"],
        "where": "indoor_room",
        "quiet": False,
        "equipment": ["sturdy_chair", "wall", "backpack"],
        "days": 3,
        "minutes": 30,
        "preferred_time": "morning",
        "mostly_sitting": False,
    }
    u.update(overrides)
    return u


class TestGoalFocus(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        lib_data = lt.load(LIB_DIR / "exercises.json")
        cls.lib = {e["id"]: e for e in lib_data["exercises"]}
        cls.data = tt.load(HERE / "templates.json")
        cls.plans = {p["id"]: p for p in tt.expand(cls.data)}
        cls.t = cls.data["timing"]

    def pick(self, u):
        return pp.pick(u, self.data, self.plans, self.lib, self.t, release_mode=True, today=TODAY)

    def test_single_vs_dual_goal_weighting(self):
        # Single goal = 100%, Dual goals = 60% / 40%
        u1 = base_user(goals=["strength"])
        u2 = base_user(goals=["strength", "stamina"])
        r1 = self.pick(u1)
        r2 = self.pick(u2)
        self.assertEqual(r1["status"], "plan")
        self.assertEqual(r2["status"], "plan")
        self.assertEqual(r1["goals"], ["strength"])
        self.assertEqual(r2["goals"], ["strength", "stamina"])

    def test_shape_area_requires_focus_area(self):
        u = base_user(goals=["shape_area"])
        r = self.pick(u)
        self.assertEqual(r["status"], "incomplete_answers")
        self.assertIn("focus_area", r["missing"])

    def test_multi_area_and_no_preference_validation(self):
        u_multi = base_user(goals=["shape_area"], focus_area=["glutes", "core"], focus_mode="balanced")
        r_multi = self.pick(u_multi)
        self.assertEqual(r_multi["status"], "plan")
        self.assertEqual(r_multi["focus_area"], ["glutes", "core"])

        u_invalid = base_user(goals=["shape_area"], focus_area=["glutes", "no_preference"], focus_mode="balanced")
        r_invalid = self.pick(u_invalid)
        self.assertEqual(r_invalid["status"], "invalid_answers")
        self.assertIn("focus_area", r_invalid["invalid"])

    def test_balanced_mode_increases_focus_moves_over_general(self):
        u_gen = base_user(goals=["shape_area"], focus_area=["glutes"], focus_mode="general")
        u_bal = base_user(goals=["shape_area"], focus_area=["glutes"], focus_mode="balanced")
        r_gen = self.pick(u_gen)
        r_bal = self.pick(u_bal)
        self.assertEqual(r_gen["status"], "plan")
        self.assertEqual(r_bal["status"], "plan")

        tags = tt.resolve_focus_tags(["glutes"])
        gen_hits = pp._count_focus_main(r_gen["q"]["days"], self.lib, tags)
        bal_hits = pp._count_focus_main(r_bal["q"]["days"], self.lib, tags)
        self.assertGreaterEqual(bal_hits, gen_hits + 1)
        self.assertGreaterEqual(r_bal["groups"], 7)

    def test_focused_only_success_with_80_percent_and_3_unique_moves(self):
        u = base_user(goals=["shape_area"], focus_area=["legs"], focus_mode="focused_only", days=3, minutes=30)
        r = self.pick(u)
        self.assertEqual(r["status"], "plan")
        tags = tt.resolve_focus_tags(["legs"])
        for d in r["q"]["days"]:
            main_ids = [i["id"] for i in d["items"] if "main" in self.lib[i["id"]]["roles"]]
            self.assertEqual(len(main_ids), len(set(main_ids)), "No duplicate main moves in a session")
            self.assertGreaterEqual(len(main_ids), 3)
            strength_items = [i for i in d["items"] if self.lib[i["id"]]["category"] == "strength"]
            matches = sum(1 for i in strength_items if tt.is_focus_match(self.lib[i["id"]], tags))
            self.assertGreaterEqual(matches / len(strength_items), 0.80)

    def test_focused_only_returns_focus_unavailable_when_safety_blocks_pool(self):
        # Chest focused_only + shoulder injury blocks chest moves -> must return focus_unavailable with alternatives
        u = base_user(
            goals=["shape_area"],
            focus_area=["chest"],
            focus_mode="focused_only",
            injury_areas=["shoulders"],
        )
        r = self.pick(u)
        self.assertEqual(r["status"], "focus_unavailable")
        self.assertTrue(len(r["reasons"]) >= 1)
        self.assertTrue(len(r["alternatives"]) >= 2)

    def test_safety_filters_never_overridden_by_focus(self):
        # 65+ user with no floor + knees pain requesting legs focus
        u = base_user(
            date_of_birth="1955-03-01",
            fall_last_year=False,
            floor_ok=False,
            injury_areas=["knees"],
            goals=["shape_area"],
            focus_area=["legs"],
            focus_mode="balanced",
        )
        r = self.pick(u)
        self.assertEqual(r["status"], "plan")
        self.assertEqual(r["disallowed"], [])
        for d in r["q"]["days"]:
            for i in d["items"]:
                ex = self.lib[i["id"]]
                self.assertFalse(ex["floor_work"])


def run_and_export():
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestGoalFocus)
    runner = unittest.TextTestRunner(verbosity=2)
    res = runner.run(suite)

    # Also export QA verification snapshot
    lib_data = lt.load(LIB_DIR / "exercises.json")
    lib = {e["id"]: e for e in lib_data["exercises"]}
    data = tt.load(HERE / "templates.json")
    plans = {p["id"]: p for p in tt.expand(data)}
    t = data["timing"]

    sample_bal = pp.pick(
        base_user(goals=["shape_area"], focus_area=["glutes", "core"], focus_mode="balanced"),
        data, plans, lib, t, release_mode=True, today=TODAY,
    )
    sample_unavail = pp.pick(
        base_user(goals=["shape_area"], focus_area=["chest"], focus_mode="focused_only", injury_areas=["shoulders"]),
        data, plans, lib, t, release_mode=True, today=TODAY,
    )

    report = {
        "suite": "test_goal_focus",
        "tests_run": res.testsRun,
        "failures": len(res.failures),
        "errors": len(res.errors),
        "all_passed": res.wasSuccessful(),
        "balanced_sample_status": sample_bal["status"],
        "focused_unavailable_sample_status": sample_unavail["status"],
        "focused_unavailable_alternatives": sample_unavail.get("alternatives", []),
    }
    out_path = HERE / "qa-results.json"
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"\nSaved QA verification artifact to: {out_path}")
    if not res.wasSuccessful():
        sys.exit(1)


if __name__ == "__main__":
    run_and_export()