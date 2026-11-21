"""Wall and doorway (12 Nov 2026): since 11 Nov they are choices on the equipment question,
so the plan uses them only when the person ticks them. When a muscle group is short only
because of missing equipment, the plan says which items would help.
Run from the Plan templates folder:
    python -m unittest test_wall_and_doorway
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

WALL_OR_DOORWAY = {"wall", "doorway"}


class WallAndDoorway(unittest.TestCase):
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

    def moves(self, r):
        q = r["q"]
        ids = [i["id"] for d in q["days"] for i in d["items"]]
        ids += [eid for d in q["days"] for role in ("warmup", "cooldown") for eid, _ in q["blocks"][(role, d[role])]]
        return ids

    def test_nothing_is_assumed_any_more(self):
        self.assertEqual(lib_tools.ALWAYS_AVAILABLE, set())
        wall_push_up = self.library["wall-push-up"]
        self.assertIsNone(lib_tools.mode_for(wall_push_up, {"equipment": {"sturdy_chair"}}))
        self.assertTrue(lib_tools.mode_for(wall_push_up, {"equipment": {"wall"}}))

    def test_no_wall_or_doorway_move_unless_ticked(self):
        for base in ("adult-reference", "older-67", "pregnant-28", "frail-82", "teen-15"):
            for minutes in (10, 30):
                with self.subTest(user=base, minutes=minutes):
                    items = [i for i in self.users[base]["equipment"] if i not in WALL_OR_DOORWAY]
                    r = self.pick(base, equipment=items or ["none"], minutes=minutes)
                    if r["status"] != "plan":
                        continue
                    needs = {eid for eid in self.moves(r) if WALL_OR_DOORWAY & set(self.library[eid]["equipment"])}
                    self.assertEqual(needs, set())

    def test_a_no_items_gentle_plan_says_which_item_would_help(self):
        # ticked nothing, not even a wall; Gentle chosen (since 21 Nov the chosen level is the level)
        r = self.pick("shy-19", start_intensity="very_gentle")
        self.assertEqual(r["status"], "plan")
        equipment_limited = {a: info for a, info in r["limited"].items() if info["cause"] == "equipment"}
        self.assertTrue(equipment_limited, r["limited"])
        for area, info in equipment_limited.items():
            self.assertIn(["wall"], info["needs"])
            self.assertTrue(any(lib_tools.label(area) in n and "a wall" in n and "Where and when" in n
                                for n in r["notes"]))

    def test_ticking_the_wall_brings_wall_moves_back(self):
        r = self.pick("shy-19", equipment=["wall"])
        self.assertEqual(r["status"], "plan")
        self.assertTrue(any("wall" in self.library[eid]["equipment"] for eid in self.moves(r)))
        self.assertFalse(any(info["cause"] == "equipment" and info["needs"] == [["wall"]]
                             for info in r["limited"].values()))


if __name__ == "__main__":
    unittest.main()
