import importlib.util
import unittest
from datetime import date


SPEC = importlib.util.spec_from_file_location("plan_picker", "plan_picker.py")
PICKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PICKER)
REFERENCE_TODAY = date(2026, 11, 7)


class AgeRoutingTests(unittest.TestCase):
    def test_turning_65_on_today_is_65_plus(self):
        self.assertEqual(PICKER.age_on({"date_of_birth": "1961-11-07"}, REFERENCE_TODAY), 65)

    def test_birthday_tomorrow_is_still_64(self):
        self.assertEqual(PICKER.age_on({"date_of_birth": "1961-11-08"}, REFERENCE_TODAY), 64)

    def test_65_plus_boundary_is_not_based_on_year_alone_when_date_exists(self):
        self.assertEqual(PICKER.age_on({"date_of_birth": "1960-12-31"}, REFERENCE_TODAY), 65)
        self.assertEqual(PICKER.age_on({"date_of_birth": "1961-12-31"}, REFERENCE_TODAY), 64)

    def test_invalid_or_future_date_of_birth_fails_closed(self):
        with self.assertRaises(ValueError):
            PICKER.age_on({"date_of_birth": "not-a-date"}, REFERENCE_TODAY)
        with self.assertRaises(ValueError):
            PICKER.age_on({"date_of_birth": "2027-01-01"}, REFERENCE_TODAY)

    def test_a_birth_year_alone_is_not_enough(self):
        # Decided 12 Nov 2026: a full date of birth (day, month and year), no fallback.
        with self.assertRaises(ValueError):
            PICKER.age_on({"birth_year": 1961}, REFERENCE_TODAY)

    def test_the_old_name_birth_date_is_not_read(self):
        # Renamed to date_of_birth on 12 Nov 2026; an answer under the old name counts as missing.
        with self.assertRaises(ValueError):
            PICKER.age_on({"birth_date": "1961-11-07"}, REFERENCE_TODAY)

    def test_too_easy_modifier_cannot_raise_65_plus_user_above_moderate(self):
        user = {
            "activity": "regular",
            "tried_before": "consistent",
            "start_intensity": "challenging",
            "stairs_ok": True,
            "red_flags": False,
            "cleared_by_doctor": False,
            "quit_reasons": ["too_easy"],
            "other_condition": False,
        }
        level, _ = PICKER.starting_level(user, 65)
        self.assertEqual(level, "m")

    def test_too_easy_modifier_can_still_raise_under_65_user(self):
        user = {
            "activity": "regular",
            "tried_before": "consistent",
            "start_intensity": "moderate",
            "stairs_ok": True,
            "red_flags": False,
            "cleared_by_doctor": False,
            "quit_reasons": ["too_easy"],
            "other_condition": False,
        }
        level, _ = PICKER.starting_level(user, 64)
        self.assertEqual(level, "c")

    def test_age_changes_at_birthday_using_the_supplied_local_date(self):
        user = {"date_of_birth": "2000-11-11"}
        self.assertEqual(PICKER.age_on(user, date(2026, 11, 10)), 25)
        self.assertEqual(PICKER.age_on(user, date(2026, 11, 11)), 26)


if __name__ == "__main__":
    unittest.main(verbosity=2)
