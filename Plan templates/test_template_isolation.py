import copy
import json
import unittest

import template_tools as tools


class TemplateIsolationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = tools.load(tools.TEMPLATES)
        cls.library = {e["id"]: e for e in tools.load(tools.LIB_DIR / "exercises.json")["exercises"]}
        cls.plan = next(
            plan for plan in tools.expand(data)
            if any("AMRAP" in item["dose"] for day in plan["days"] for item in day["items"])
        )

    def test_profile_transform_does_not_share_item_dicts_with_template(self):
        original = copy.deepcopy(self.plan)
        transformed, *_ = tools.apply_profile(self.plan, {}, self.library)
        transformed["days"][0]["items"][0]["dose"] = "1x4"
        self.assertEqual(self.plan, original)

    def test_teen_then_adult_reuse_keeps_adult_amrap(self):
        # Simulate the teen rule changing the selected result, then select the
        # same shared plan for an adult. The adult must still see AMRAP.
        teen_result, *_ = tools.apply_profile(self.plan, {}, self.library)
        teen_item = next(
            item for day in teen_result["days"] for item in day["items"] if "AMRAP" in item["dose"]
        )
        teen_item["dose"] = "3x6"

        adult_result, *_ = tools.apply_profile(self.plan, {}, self.library)
        adult_amraps = [
            item["dose"]
            for day in adult_result["days"]
            for item in day["items"]
            if "AMRAP" in item["dose"]
        ]
        self.assertTrue(adult_amraps)


if __name__ == "__main__":
    unittest.main(verbosity=2)
