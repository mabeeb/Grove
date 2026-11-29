"""Tests for validate_answers.

Runs every check required by the brief.  Uses standard library only.
Run from the Plan templates folder:
    python -m unittest test_validate_answers
"""

import copy
import json
import unittest
from datetime import date
from pathlib import Path

import importlib.util

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)

USERS_PATH = HERE / "test_users.json"
TODAY = pp.FIXTURE_TODAY


def load_users():
    with open(USERS_PATH, encoding="utf-8") as f:
        return {u["id"]: u for u in json.load(f)["users"]}


def valid_user():
    """Return a deep copy of adult-reference — a fully valid user."""
    return copy.deepcopy(load_users()["adult-reference"])


def pick(u):
    import importlib.util as ilu
    _spec2 = ilu.spec_from_file_location("template_tools", HERE / "template_tools.py")
    tt = ilu.module_from_spec(_spec2)
    _spec2.loader.exec_module(tt)
    lib = {e["id"]: e for e in tt.lt.load(tt.lt.LIBRARY)["exercises"]}
    data = tt.load(tt.TEMPLATES)
    plans = {p["id"]: p for p in tt.expand(data)}
    return pp.pick(u, data, plans, lib, data["timing"], today=TODAY)


# ---------------------------------------------------------------------------
# 1. Each required answer, when removed, gives incomplete_answers
# ---------------------------------------------------------------------------
REQUIRED_FIELDS = [
    "gender", "red_flags", "cleared_by_doctor", "other_condition",
    "floor_ok", "one_leg_ok", "stairs_ok", "quiet",
    "injury_areas", "tried_before", "start_intensity",
    "goals", "where", "equipment", "days", "minutes",
]


class TestMissingRequired(unittest.TestCase):
    def _check(self, field):
        u = valid_user()
        del u[field]
        r = pick(u)
        self.assertEqual(r["status"], "incomplete_answers",
                         f"removing {field!r} should give incomplete_answers, got {r['status']!r}")
        self.assertIn(field, r["missing"],
                      f"{field!r} should be in missing list")
        self.assertNotIn("KeyError", str(r))

    def test_gender(self):          self._check("gender")
    def test_red_flags(self):       self._check("red_flags")
    def test_cleared_by_doctor(self): self._check("cleared_by_doctor")
    def test_other_condition(self): self._check("other_condition")
    def test_floor_ok(self):        self._check("floor_ok")
    def test_one_leg_ok(self):      self._check("one_leg_ok")
    def test_stairs_ok(self):       self._check("stairs_ok")
    def test_quiet(self):           self._check("quiet")
    def test_injury_areas(self):    self._check("injury_areas")
    def test_tried_before(self):    self._check("tried_before")
    def test_start_intensity(self): self._check("start_intensity")
    def test_goals(self):           self._check("goals")
    def test_where(self):           self._check("where")
    def test_equipment(self):       self._check("equipment")
    def test_days(self):            self._check("days")
    def test_minutes(self):         self._check("minutes")


class TestActivityNotAsked(unittest.TestCase):
    """Owner decision, 29 Nov 2026: "how active are you" is no longer asked (since 21 Nov it doesn't
    change the level). A plan is made without it; an old saved value must still be a valid one."""

    def test_plan_without_activity(self):
        u = valid_user()
        del u["activity"]
        r = pick(u)
        self.assertEqual(r["status"], "plan", r.get("message"))

    def test_same_plan_with_or_without_activity(self):
        with_it, without = valid_user(), valid_user()
        del without["activity"]
        a, b = pick(with_it), pick(without)
        self.assertEqual(a["status"], "plan")
        self.assertEqual(a["level"], b["level"])
        self.assertEqual(a["plan_id"], b["plan_id"])
        self.assertEqual(a["schedule"], b["schedule"])

    def test_old_invalid_activity_still_rejected(self):
        u = valid_user()
        u["activity"] = "sometimes"
        r = pick(u)
        self.assertEqual(r["status"], "invalid_answers")
        self.assertIn("activity", r["invalid"])


class TestSickTodayNotAsked(unittest.TestCase):
    """Owner decision, 29 Nov 2026: "unwell right now" left sign-up (the daily check-in asks it fresh).
    A plan is made without it; an old saved value must still be a yes/no."""

    def test_plan_without_sick_today(self):
        u = valid_user()
        del u["sick_today"]
        self.assertEqual(pick(u)["status"], "plan")

    def test_old_invalid_sick_today_still_rejected(self):
        u = valid_user()
        u["sick_today"] = "maybe"
        r = pick(u)
        self.assertEqual(r["status"], "invalid_answers")
        self.assertIn("sick_today", r["invalid"])


# ---------------------------------------------------------------------------
# 2. Missing red_flags never gives status="plan"
# ---------------------------------------------------------------------------
class TestMissingRedFlagsNotSilent(unittest.TestCase):
    def test_missing_red_flags_is_not_no(self):
        u = valid_user()
        del u["red_flags"]
        r = pick(u)
        self.assertNotEqual(r["status"], "plan",
                            "missing red_flags must not silently become 'no red flags'")
        self.assertEqual(r["status"], "incomplete_answers")


# ---------------------------------------------------------------------------
# 3. Wrong values give invalid_answers
# ---------------------------------------------------------------------------
class TestInvalidValues(unittest.TestCase):
    def _check_invalid(self, field, value):
        u = valid_user()
        u[field] = value
        r = pick(u)
        self.assertEqual(r["status"], "invalid_answers",
                         f"{field}={value!r} should give invalid_answers, got {r['status']!r}")
        self.assertIn(field, r["invalid"],
                      f"{field!r} should appear in invalid list")

    def test_days_7(self):          self._check_invalid("days", 7)
    def test_days_true(self):       self._check_invalid("days", True)
    def test_days_1(self):          self._check_invalid("days", 1)
    def test_minutes_15(self):      self._check_invalid("minutes", 15)
    def test_where_home(self):      self._check_invalid("where", "home")
    def test_red_flags_false(self): self._check_invalid("red_flags", False)

    def test_equipment_none_and_backpack(self):
        self._check_invalid("equipment", ["none", "backpack"])

    def test_goals_three_items(self):
        self._check_invalid("goals", ["health", "strength", "stamina"])

    def test_goals_string(self):
        self._check_invalid("goals", "health")

    def test_cleared_by_doctor_string(self):
        self._check_invalid("cleared_by_doctor", "no")


# ---------------------------------------------------------------------------
# 4. shape_area without focus_area gives incomplete_answers
# ---------------------------------------------------------------------------
class TestShapeAreaNeedsFocusArea(unittest.TestCase):
    def test_shape_area_missing_focus(self):
        u = valid_user()
        u["goals"] = ["shape_area"]
        u.pop("focus_area", None)
        r = pick(u)
        self.assertEqual(r["status"], "incomplete_answers")
        self.assertIn("focus_area", r["missing"])


# ---------------------------------------------------------------------------
# 5. Age 65+ without fall_last_year gives incomplete_answers;
#    under 65 without it still gets a plan
# ---------------------------------------------------------------------------
class TestFallLastYear(unittest.TestCase):
    def test_age_65_missing_fall_last_year(self):
        users = load_users()
        u = copy.deepcopy(users["older-67"])
        del u["fall_last_year"]
        r = pick(u)
        self.assertEqual(r["status"], "incomplete_answers")
        self.assertIn("fall_last_year", r["missing"])

    def test_under_65_missing_fall_last_year_gets_plan(self):
        u = valid_user()
        u.pop("fall_last_year", None)
        r = pick(u)
        self.assertIn(r["status"], ("plan", "content_not_approved"),
                      "under-65 without fall_last_year should still get a plan")


# ---------------------------------------------------------------------------
# 6. tried_before="never" with no quit_reasons still gets a plan
# ---------------------------------------------------------------------------
class TestQuitReasonsNotRequired(unittest.TestCase):
    def test_never_tried_no_quit_reasons(self):
        u = valid_user()
        u["tried_before"] = "never"
        u.pop("quit_reasons", None)
        r = pick(u)
        self.assertIn(r["status"], ("plan", "content_not_approved"),
                      "tried_before=never without quit_reasons should still get a plan")


# ---------------------------------------------------------------------------
# 7. Under-13 with missing answers still gets no_account
# ---------------------------------------------------------------------------
class TestUnder13WinsEvenWithMissingAnswers(unittest.TestCase):
    def test_under_13_missing_answers(self):
        u = valid_user()
        u["date_of_birth"] = "2020-01-01"   # age 6 on FIXTURE_TODAY
        del u["days"]
        del u["minutes"]
        del u["gender"]
        r = pick(u)
        self.assertEqual(r["status"], "no_account",
                         "under-13 must give no_account even when other answers are missing")


# ---------------------------------------------------------------------------
# 8. Every user in test_users.json keeps the same status and plan_id
# ---------------------------------------------------------------------------
EXPECTED = {
    "baseline-adult-10m":    ("plan",       "std-4-moderate"),  # fits with up to 5 extra minutes (21 Nov 2026)
    "adult-reference":       ("plan",       "std-4-moderate"),
    "shy-19":                ("plan",       "std-3-moderate"),  # chose Moderate (owner decision 21 Nov 2026)
    "older-67":              ("plan",       "older-3-gentle"),
    "teen-15":               ("plan",       "std-4-challenging"),
    "pregnant-28":           ("plan",       "std-3-moderate"),
    "chest-pain-35":         ("see_doctor", None),
    "chest-pain-35-cleared": ("plan",       "std-3-gentle"),
    "frail-82":              ("plan",       "older-2-gentle"),
    "busy-student":          ("plan",       "std-3-moderate"),  # chose Moderate (owner decision 21 Nov 2026)
}


class TestNothingElseChanges(unittest.TestCase):
    def test_all_users_keep_same_status_and_plan_id(self):
        users = load_users()
        for uid, (exp_status, exp_plan_id) in EXPECTED.items():
            with self.subTest(user=uid):
                r = pick(users[uid])
                self.assertEqual(r["status"], exp_status,
                                 f"{uid}: expected status {exp_status!r}, got {r['status']!r}")
                if exp_plan_id is not None:
                    self.assertEqual(r.get("plan_id"), exp_plan_id,
                                     f"{uid}: expected plan_id {exp_plan_id!r}, got {r.get('plan_id')!r}")


# ---------------------------------------------------------------------------
# 9. Answers in the wrong shape are reported as invalid, never crash
# ---------------------------------------------------------------------------
class TestWrongShapesDontCrash(unittest.TestCase):
    CASES = [
        ("activity", ["moderate"]),   # a list where a word is expected
        ("gender", {"x": 1}),         # a dict where a word is expected
        ("where", ["anywhere"]),
        ("goals", [["health"]]),      # a list inside the list
        ("equipment", [{"item": "backpack"}]),
        ("sleep_hours", ["6-8"]),
        ("days", "4"),                # a word where a number is expected
        ("minutes", 20.0),            # a decimal where a whole number is expected
    ]

    def test_wrong_shapes_are_invalid_not_crashes(self):
        for field, value in self.CASES:
            with self.subTest(field=field, value=value):
                u = valid_user()
                u[field] = value
                r = pick(u)
                self.assertEqual(r["status"], "invalid_answers")
                self.assertIn(field, r["invalid"])

    def test_garbled_red_flags_never_give_a_plan(self):
        # The safety gate runs first, so this stops at "see_doctor": safe, and no crash.
        u = valid_user()
        u["red_flags"] = [["chest_pain"]]
        r = pick(u)
        self.assertNotEqual(r["status"], "plan")


if __name__ == "__main__":
    unittest.main()
