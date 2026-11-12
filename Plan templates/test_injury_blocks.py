"""Issue 2 (12 Nov 2026): no move that loads an injured area may stay in a plan.

That includes the warm-ups and cool-downs, and the short ones that 10-minute circuits
switch to. Run from the Plan templates folder:
    python -m unittest test_injury_blocks
"""

import copy
import importlib.util
import unittest
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
picker = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(picker)
tools, lib_tools = picker.tt, picker.lt

AREAS = ["neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows", "wrists",
         "core", "hips", "glutes", "thighs", "knees", "calves_shins", "ankles_feet"]


class InjuredAreasInEveryPartOfTheSession(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.library = {e["id"]: e for e in lib_tools.load(lib_tools.LIBRARY)["exercises"]}
        cls.data = tools.load(tools.TEMPLATES)
        cls.plans = {p["id"]: p for p in tools.expand(cls.data)}
        cls.users = {u["id"]: u for u in tools.load(picker.USERS)["users"]}

    def pick(self, u):
        return picker.pick(u, self.data, self.plans, self.library, self.data["timing"],
                           release_mode=False, today=picker.FIXTURE_TODAY)

    def person(self, base, area, minutes):
        u = copy.deepcopy(self.users[base])
        u["injury_areas"] = [area]
        u["minutes"] = minutes
        return u

    def moves_not_allowed(self, r):
        """Every move in the week (main items, warm-ups, cool-downs) that the person's filters rule out."""
        prof = tools.effective_profile(r["q"], r["profile"])
        bad = []
        for d in r["q"]["days"]:
            ids = [i["id"] for i in d["items"]]
            ids += [eid for role in ("warmup", "cooldown") for eid, _ in r["q"]["blocks"][(role, d[role])]]
            bad += [eid for eid in ids if not lib_tools.mode_for(self.library[eid], prof)]
        return bad

    def test_no_injured_area_at_any_session_length(self):
        for base in ("adult-reference", "older-67", "pregnant-28"):
            for minutes in (10, 20, 30, 45):
                for area in AREAS:
                    with self.subTest(user=base, minutes=minutes, area=area):
                        r = self.pick(self.person(base, area, minutes))
                        if r["status"] == "plan":
                            self.assertEqual(self.moves_not_allowed(r), [])

    def test_10_minute_knee_injury_gets_a_safe_short_warm_up(self):
        r = self.pick(self.person("adult-reference", "knees", 10))
        self.assertEqual(r["status"], "plan")
        warm_ups = [eid for d in r["q"]["days"] for eid, _ in r["q"]["blocks"][("warmup", d["warmup"])]]
        self.assertNotIn("march-in-place", warm_ups)
        self.assertIn(("Warm-up", "March in place"), [(s[0], s[1]) for s in r["swaps"]] + list(r["dropped"]))

    def test_a_disallowed_move_never_comes_back_as_a_plan(self):
        # The backstop: if a filter were ever skipped again, pick() must stop, not hand back the plan.
        unfiltered = lambda role, block, p, lib: ([list(x) for x in block], [], [])
        with patch.object(tools, "filter_block", unfiltered):
            r = self.pick(self.person("adult-reference", "knees", 10))
        self.assertEqual(r["status"], "safety_review_required")
        self.assertNotIn("q", r)
        self.assertIn("March in place", r["disallowed"])


if __name__ == "__main__":
    unittest.main()
