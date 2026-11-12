"""The messages a plan shows follow the decisions (cleared 12 Nov 2026; Plan engine.md section 12).
Run from the Plan templates folder:
    python -m unittest test_plan_messages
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


class PlanMessages(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.library = {e["id"]: e for e in lib_tools.load(lib_tools.LIBRARY)["exercises"]}
        cls.data = tools.load(tools.TEMPLATES)
        cls.plans = {p["id"]: p for p in tools.expand(cls.data)}
        cls.users = {u["id"]: u for u in tools.load(picker.USERS)["users"]}

    def pick(self, base="adult-reference", **changes):
        u = copy.deepcopy(self.users[base])
        u.update(changes)
        return picker.pick(u, self.data, self.plans, self.library, self.data["timing"],
                           release_mode=False, today=picker.FIXTURE_TODAY)

    def test_under_13_matches_the_screen_and_never_suggests_using_the_app(self):
        r = self.pick(date_of_birth="2016-01-01")
        self.assertEqual(r["status"], "no_account")
        self.assertIn("ages 13 and over", r["message"])
        self.assertNotIn("parent or guardian", r["message"])

    def test_sleep_answers_add_no_note_and_never_change_the_plan(self):
        good = self.pick(sleep_hours="6-8", sleep_quality="good")
        poor = self.pick(sleep_hours="<6", sleep_quality="poor")
        self.assertEqual(good["q"], poor["q"])
        self.assertEqual(good["level"], poor["level"])
        self.assertFalse(any("sleep" in n.lower() for n in poor["notes"]))

    def test_sore_or_hurt_quit_reason_is_context_only(self):
        without = self.pick(tried_before="tried_and_stopped", quit_reasons=[])
        sore = self.pick(tried_before="tried_and_stopped", quit_reasons=["sore_or_hurt"])
        self.assertEqual(without["q"], sore["q"])
        self.assertFalse(any("slower ramp" in n or "stretching" in n for n in sore["notes"]))

    def test_no_stale_goal_focus_note(self):
        r = self.pick(goals=["shape_area"], focus_area="arms")
        self.assertFalse(any("goal focus" in n.lower() or "rules tab" in n for n in r["notes"]))

    def test_the_indoors_note_appears_once(self):
        r = self.pick(quiet=True, where="indoor_room")
        self.assertEqual(sum(n.startswith("Your plan stays") for n in r["notes"]), 1)


if __name__ == "__main__":
    unittest.main()
