import unittest

import template_tools as tools


class InjuryCoverageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = tools.load(tools.TEMPLATES)
        cls.library = {e["id"]: e for e in tools.load(tools.LIB_DIR / "exercises.json")["exercises"]}
        cls.plans = tools.expand(data)

    def test_injured_area_is_classified_as_paused(self):
        for injured_area in tools.lt.COVERAGE_AREAS:
            with self.subTest(injured_area=injured_area):
                profile = {"avoid": {injured_area: "pain"}}
                for plan in self.plans:
                    report = tools.coverage_report(
                        tools.apply_profile(plan, profile, self.library)[0]["days"],
                        tools.effective_profile(plan, profile),
                        self.library,
                    )
                    with self.subTest(plan=plan["id"]):
                        self.assertIn(injured_area, report["paused"])
                        self.assertNotIn(injured_area, report["unresolved"])

    def test_unaffected_shortfall_is_not_silently_accepted(self):
        plan = next(p for p in self.plans if p["id"] == "std-4-gentle")
        profile = {"avoid": {"upper_back": "pain"}}
        filtered, *_ = tools.apply_profile(plan, profile, self.library)
        report = tools.coverage_report(
            filtered["days"],
            tools.effective_profile(plan, profile),
            self.library,
        )

        # Shoulder coverage is affected by the upper-back restriction but is
        # not itself the injured area, so it must be reported for review.
        self.assertIn("shoulders", report["unresolved"])
        self.assertNotIn("shoulders", report["paused"])

    def test_non_injury_library_gaps_are_distinguished(self):
        profile = {"avoid": {"upper_back": "pain"}}
        plan = next(p for p in self.plans if p["id"] == "std-4-gentle")
        filtered, *_ = tools.apply_profile(plan, profile, self.library)
        report = tools.coverage_report(
            filtered["days"],
            tools.effective_profile(plan, profile),
            self.library,
        )
        self.assertEqual(report["library_gaps"] & report["paused"], set())


if __name__ == "__main__":
    unittest.main(verbosity=2)
