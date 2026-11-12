"""Issue 4 (12 Nov 2026): progressed_dose() applies Steps 2 and 3 and easier weeks to a dose,
and never takes a Gentle dose over 3 sets, 12 reps or 30 seconds (or the trainer's lower cap).
Run from the Decision Model folder:
    python -m unittest test_gentle_caps
"""

import unittest

from weekly_progression import GENTLE_CAPS, progressed_dose


class StepsAndCaps(unittest.TestCase):
    def test_step_1_is_the_template_dose(self):
        self.assertEqual(progressed_dose("2x10", "g", 1), "2x10")
        self.assertEqual(progressed_dose("2x20s", "g", 1), "2x20s")

    def test_step_2_adds_2_reps_or_10_seconds(self):
        self.assertEqual(progressed_dose("2x8", "g", 2), "2x10")
        self.assertEqual(progressed_dose("2x20s", "g", 2), "2x30s")

    def test_step_3_also_adds_a_set_to_strength(self):
        self.assertEqual(progressed_dose("2x8", "g", 3), "3x10")
        self.assertEqual(progressed_dose("1x10", "g", 3), "2x12")

    def test_gentle_holds_at_the_caps(self):
        self.assertEqual(progressed_dose("1x12", "g", 2), "1x12")    # already at 12 reps: holds
        self.assertEqual(progressed_dose("2x30s", "g", 2), "2x30s")  # already at 30 s: holds
        self.assertEqual(progressed_dose("3x10", "g", 3), "3x12")    # never a 4th set
        self.assertEqual(progressed_dose("2x11", "g", 2), "2x12")    # +2 would pass 12: stops at 12

    def test_gentle_caps_are_the_agreed_numbers(self):
        self.assertEqual(GENTLE_CAPS, {"sets": 3, "reps": 12, "seconds": 30})

    def test_a_lower_trainer_cap_wins(self):
        self.assertEqual(progressed_dose("2x10", "g", 2, cap={"reps": 10}), "2x10")
        self.assertEqual(progressed_dose("2x8", "g", 3, cap={"sets": 2}), "2x10")
        self.assertEqual(progressed_dose("2x20s", "g", 2, cap={"seconds": 25}), "2x25s")

    def test_gentle_never_uses_max(self):
        with self.assertRaises(ValueError):
            progressed_dose("2xAMRAP", "g", 1)

    def test_other_levels_have_no_gentle_caps(self):
        self.assertEqual(progressed_dose("3x12", "m", 2), "3x14")
        self.assertEqual(progressed_dose("3x12", "c", 3), "4x14")
        self.assertEqual(progressed_dose("3xAMRAP", "c", 3), "4xAMRAP")

    def test_easier_week_takes_one_set_off_never_below_one(self):
        self.assertEqual(progressed_dose("2x10", "g", 1, easier_week=True), "1x10")
        self.assertEqual(progressed_dose("1x10", "g", 1, easier_week=True), "1x10")
        self.assertEqual(progressed_dose("2x8", "g", 3, easier_week=True), "2x10")

    def test_balance_and_cardio_get_no_step_increase(self):
        self.assertEqual(progressed_dose("2x20s", "g", 3, kind="balance"), "2x20s")
        self.assertEqual(progressed_dose("2x45s", "g", 1, kind="balance"), "2x45s")  # own dose, not the 30 s cap
        self.assertEqual(progressed_dose("2x20s", "g", 1, kind="balance", easier_week=True), "1x20s")
        self.assertEqual(progressed_dose("10min", "g", 3, kind="cardio"), "10min")

    def test_bad_input_is_refused(self):
        for dose, level, step in (("ten", "g", 1), ("2x10", "x", 1), ("2x10", "g", 4)):
            with self.subTest(dose=dose, level=level, step=step):
                with self.assertRaises(ValueError):
                    progressed_dose(dose, level, step)


if __name__ == "__main__":
    unittest.main()
