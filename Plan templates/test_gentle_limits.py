"""Issue 4 (12 Nov 2026): in every Gentle plan the picker makes, including swapped, repaired and
topped-up exercises, (1) every strength move is a beginner move, and (2) no dose goes over the
Gentle caps at Step 1, 2 or 3, or in an easier week.
Run from the Plan templates folder:
    python -m unittest test_gentle_limits
"""

import copy
import importlib.util
import re
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
picker = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(picker)
tools, lib_tools = picker.tt, picker.lt
_wp_spec = importlib.util.spec_from_file_location("weekly_progression", HERE.parent / "Decision Model" / "weekly_progression.py")
progression = importlib.util.module_from_spec(_wp_spec)
_wp_spec.loader.exec_module(progression)

AREAS = ["neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows", "wrists",
         "core", "hips", "glutes", "thighs", "knees", "calves_shins", "ankles_feet"]
DOSE = re.compile(r"^(\d+)x(\d+|AMRAP)(s?)$")


class GentlePlans(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.library = {e["id"]: e for e in lib_tools.load(lib_tools.LIBRARY)["exercises"]}
        data = tools.load(tools.TEMPLATES)
        plans = {p["id"]: p for p in tools.expand(data)}
        users = {u["id"]: u for u in tools.load(picker.USERS)["users"]}
        cls.gentle = []
        # People whose thin sessions were topped up with harder moves before 12 Nov
        # (Lying leg raise, Pike push-up), from the 400-person model test (p097, p220, p314).
        for changes in (dict(injury_areas=["arms_elbows", "shoulders"], equipment=["none"], days=5, minutes=30),
                        dict(injury_areas=["hips", "lower_back"], equipment=["none"], days=4, minutes=20),
                        dict(injury_areas=["shoulders"], equipment=["none"], quiet=True, where="indoor_room",
                             days=3, minutes=45)):
            u = copy.deepcopy(users["adult-reference"])
            u.update(start_intensity="very_gentle", **changes)
            r = picker.pick(u, data, plans, cls.library, data["timing"],
                            release_mode=False, today=picker.FIXTURE_TODAY)
            assert r["status"] == "plan" and r["level"] == "g", r["status"]
            cls.gentle.append(r)
        for base in ("adult-reference", "older-67", "pregnant-28"):
            for days in (2, 3, 4, 5):
                for minutes in (10, 30):
                    for area in AREAS + [None]:
                        u = copy.deepcopy(users[base])
                        u.update(start_intensity="very_gentle", days=days, minutes=minutes,
                                 injury_areas=[area] if area else [])
                        r = picker.pick(u, data, plans, cls.library, data["timing"],
                                        release_mode=False, today=picker.FIXTURE_TODAY)
                        if r["status"] == "plan" and r["level"] == "g":
                            cls.gentle.append(r)

    def items(self):
        for r in self.gentle:
            for d in r["q"]["days"]:
                for i in d["items"]:
                    yield r, self.library[i["id"]], i["dose"]

    def test_enough_gentle_plans_were_made(self):
        self.assertGreater(len(self.gentle), 300)

    def test_every_gentle_strength_move_is_a_beginner_move(self):
        harder = {(e["name"], r["plan_id"]) for r, e, _ in self.items()
                  if e["category"] == "strength" and e["difficulty"] != "beginner"}
        self.assertEqual(harder, set())

    def test_no_gentle_dose_goes_over_the_caps_at_any_step(self):
        caps = progression.GENTLE_CAPS
        for r, e, dose in self.items():
            if e["category"] not in ("strength", "balance"):
                continue
            for step in (1, 2, 3):
                for easier in (False, True):
                    new = progression.progressed_dose(dose, "g", step, kind=e["category"], easier_week=easier)
                    m = DOSE.match(new)
                    with self.subTest(exercise=e["name"], dose=dose, step=step, easier=easier, result=new):
                        self.assertIsNotNone(m)
                        self.assertNotEqual(m[2], "AMRAP")
                        self.assertLessEqual(int(m[1]), caps["sets"])
                        limit = caps["seconds"] if m[3] else caps["reps"]
                        if e["category"] == "strength":
                            self.assertLessEqual(int(m[2]), limit)

    def test_only_one_top_up_function(self):
        source = (HERE / "template_tools.py").read_text(encoding="utf-8")
        self.assertEqual(source.count("def fill_thin_sessions"), 1)


if __name__ == "__main__":
    unittest.main()
