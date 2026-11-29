"""Issue 3 (12 Nov 2026): when an injury leaves a muscle group short, add a safe exercise if
one exists; otherwise pause that group and say why. Never an unexplained "no plan".

Also covers the issue 1 follow-up: the optional answers may be left out.
Run from the Plan templates folder:
    python -m unittest test_coverage_pauses
"""

import copy
import importlib.util
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
picker = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(picker)
tools, lib_tools = picker.tt, picker.lt

AREAS = ["neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows", "wrists",
         "core", "hips", "glutes", "thighs", "knees", "calves_shins", "ankles_feet"]


class InjuryCoverage(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.library = {e["id"]: e for e in lib_tools.load(lib_tools.LIBRARY)["exercises"]}
        cls.data = tools.load(tools.TEMPLATES)
        cls.plans = {p["id"]: p for p in tools.expand(cls.data)}
        cls.users = {u["id"]: u for u in tools.load(picker.USERS)["users"]}

    def pick(self, base, **changes):
        u = copy.deepcopy(self.users[base])
        u.update(changes)
        return picker.pick(u, self.data, self.plans, self.library, self.data["timing"],
                           release_mode=False, today=picker.FIXTURE_TODAY)

    def assert_every_short_group_is_explained(self, r):
        cov = tools.coverage(r["q"]["days"], self.library)
        explained = set(r["paused"]) | set(r["limited"]) | set(self.library_gaps(r))
        for area, days in cov.items():
            if days < 2:
                self.assertIn(area, explained, f"{area} is on {days} day(s) with no reason given")
        for area in r["limited"]:
            self.assertTrue(any(lib_tools.label(area) in n for n in r["notes"]), f"no note for {area}")

    def library_gaps(self, r):
        prof = tools.effective_profile(r["q"], r["profile"])
        return tools.library_gaps(prof, self.library)

    def test_upper_back_injury_on_gentle_pauses_shoulders_with_a_reason(self):
        r = self.pick("adult-reference", injury_areas=["upper_back"], start_intensity="very_gentle", days=2)
        self.assertEqual(r["status"], "plan")
        self.assertEqual(r["limited"]["shoulders"], {"cause": "injury", "injuries": ["upper_back"]})
        self.assertTrue(any("shoulders" in n and "upper back" in n for n in r["notes"]))
        self.assert_every_short_group_is_explained(r)

    def test_gentle_stays_beginner_only_when_repairing(self):
        # The pause must not be "fixed" by adding a harder move to a Gentle plan.
        r = self.pick("adult-reference", injury_areas=["upper_back"], start_intensity="very_gentle", days=2)
        added = {name for _, name in r["added"] if "(fallback)" not in name}
        by_name = {e["name"]: e for e in self.library.values()}
        self.assertEqual({n for n in added if by_name[n]["difficulty"] != "beginner"}, set())

    def test_moderate_plan_gets_a_safe_helper_move_instead_of_a_pause(self):
        # Neck injury, no backpack, no floor work: the only shoulder move left is Chair dip,
        # which works the shoulders as a heavy helper. Before 12 Nov this gave no plan at all.
        r = self.pick("adult-reference", injury_areas=["neck"], days=5, floor_ok=False,
                      equipment=["sturdy_chair", "table_or_counter", "stable_step"])
        self.assertEqual(r["status"], "plan")
        self.assertNotIn("shoulders", r["limited"])
        self.assertIn("Chair dip", [name for _, name in r["added"]])
        self.assertGreaterEqual(tools.coverage(r["q"]["days"], self.library)["shoulders"], 2)

    def test_no_unexplained_no_plan_for_any_single_injury(self):
        for base in ("adult-reference", "older-67", "pregnant-28"):
            for intensity in ("very_gentle", "moderate"):
                for days in (2, 3, 4, 5):
                    for area in AREAS:
                        with self.subTest(user=base, intensity=intensity, days=days, area=area):
                            r = self.pick(base, injury_areas=[area], start_intensity=intensity, days=days)
                            self.assertNotEqual(r["status"], "coverage_review_required", r.get("message"))
                            if r["status"] == "plan":
                                self.assert_every_short_group_is_explained(r)


class OptionalAnswersMayBeLeftOut(unittest.TestCase):
    """Issue 1 follow-up: validate_answers made these optional, so leaving one out must still give a plan."""

    @classmethod
    def setUpClass(cls):
        InjuryCoverage.setUpClass.__func__(cls)

    def test_each_optional_answer_can_be_missing(self):
        for name in ("preferred_time", "mostly_sitting", "sleep_hours", "sleep_quality"):
            with self.subTest(answer=name):
                u = copy.deepcopy(self.users["adult-reference"])
                u.pop(name)
                r = picker.pick(u, self.data, self.plans, self.library, self.data["timing"],
                                release_mode=False, today=picker.FIXTURE_TODAY)
                self.assertEqual(r["status"], "plan")

    def test_answers_no_longer_asked_can_all_be_missing(self):
        # Owner decisions, 29 Nov 2026: sign-up no longer asks "how active are you", "mostly sitting",
        # "when do you prefer to train" or "unwell right now", so a new sign-up sends none of the four.
        u = copy.deepcopy(self.users["adult-reference"])
        for name in ("activity", "mostly_sitting", "preferred_time", "sick_today"):
            u.pop(name)
        r = picker.pick(u, self.data, self.plans, self.library, self.data["timing"],
                        release_mode=False, today=picker.FIXTURE_TODAY)
        self.assertEqual(r["status"], "plan")
        reminders = [n for n in r["notes"] if n.startswith("Reminders")]
        self.assertTrue(reminders and "morning" not in reminders[0], reminders)


if __name__ == "__main__":
    unittest.main()
