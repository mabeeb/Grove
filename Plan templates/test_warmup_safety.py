import importlib.util
import unittest

import template_tools as tools


class WarmupSafetyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = tools.load(tools.TEMPLATES)
        cls.library = {e["id"]: e for e in tools.load(tools.LIB_DIR / "exercises.json")["exercises"]}
        cls.plans = tools.expand(data)

    def test_injured_area_never_survives_warmup_filter(self):
        for area in ("hips", "knees", "ankles_feet"):
            with self.subTest(area=area):
                profile = {"avoid": {area: "pain"}}
                for plan in self.plans:
                    filtered, *_ = tools.apply_profile(plan, profile, self.library)
                    for (role, name), items in filtered["blocks"].items():
                        if role != "warmup":
                            continue
                        for exercise_id, _dose in items:
                            self.assertIsNotNone(
                                tools.lt.mode_for(self.library[exercise_id], profile),
                                f"{plan['id']} warm-up {name} kept {exercise_id} for {area} pain",
                            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
