import unittest
from unittest.mock import patch

import plan_picker as picker
import template_tools as tools


class TimeFitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = tools.load(tools.TEMPLATES)
        cls.library = {
            exercise["id"]: exercise
            for exercise in tools.load(tools.LIB_DIR / "exercises.json")["exercises"]
        }
        cls.plans = {plan["id"]: plan for plan in tools.expand(cls.data)}

    def test_all_templates_fit_the_10_minute_choice_without_losing_coverage(self):
        for plan in self.plans.values():
            with self.subTest(plan=plan["id"]):
                trimmed, log, fits, longest = tools.trim_plan(
                    plan, 10, self.data, self.library, self.data["timing"]
                )
                self.assertTrue(fits)
                self.assertLessEqual(longest, 10)
                coverage = tools.coverage(trimmed["days"], self.library)
                self.assertEqual(sum(count >= 2 for count in coverage.values()), 9)
                for day in trimmed["days"]:
                    for item in day["items"]:
                        reps = tools.REPS.match(item["dose"])
                        if reps and reps[2] != "AMRAP":
                            self.assertGreaterEqual(int(reps[2]), 6)
                        timed = tools.TIMED.match(item["dose"])
                        if timed:
                            self.assertGreaterEqual(int(timed[2]), 15)

    def test_unfittable_session_is_not_returned_as_a_plan(self):
        user = tools.load(picker.USERS)["users"][0]
        plan = self.plans["std-4-moderate"]
        log = {"sets": 0, "cardio": 0, "dropped": [], "shorter": 0, "circuit": False}
        with patch.object(picker.tt, "trim_plan", return_value=(plan, log, False, 10.1)):
            result = picker.pick(
                user,
                self.data,
                self.plans,
                self.library,
                self.data["timing"],
                release_mode=False,
                today=picker.FIXTURE_TODAY,
            )
        self.assertEqual(result["status"], "time_fit_review_required")
        self.assertNotIn("q", result)

    def test_picker_fails_closed_when_caller_omits_local_date(self):
        user = tools.load(picker.USERS)["users"][0]
        result = picker.pick(
            user,
            self.data,
            self.plans,
            self.library,
            self.data["timing"],
            release_mode=False,
        )
        self.assertEqual(result["status"], "invalid_input")
        self.assertNotIn("q", result)

    def test_approved_library_can_pass_content_gate_for_fitting_fixture(self):
        # 20 minutes: since 21 Nov 2026 Moderate keeps 2+ sets, which don't fit 10 minutes on 4 days
        user = dict(tools.load(picker.USERS)["users"][0], minutes=20)
        result = picker.pick(
            user,
            self.data,
            self.plans,
            self.library,
            self.data["timing"],
            release_mode=True,
            today=picker.FIXTURE_TODAY,
        )
        self.assertEqual(result["status"], "plan")
        self.assertTrue(result["fits"])
        self.assertFalse(result["development_only"])

    def test_65_plus_too_easy_answer_does_not_release_challenging_plan(self):
        user = tools.load(picker.USERS)["users"][0].copy()
        user.update({
            "date_of_birth": "1961-01-01",
            "activity": "regular",
            "tried_before": "consistent",
            "start_intensity": "challenging",
            "quit_reasons": ["too_easy"],
            "minutes": 30,
        })
        result = picker.pick(
            user,
            self.data,
            self.plans,
            self.library,
            self.data["timing"],
            release_mode=False,
            today=picker.FIXTURE_TODAY,
        )
        self.assertEqual(result["status"], "plan")
        self.assertEqual(result["age"], 65)
        self.assertEqual(result["level"], "m")


if __name__ == "__main__":
    unittest.main(verbosity=2)
