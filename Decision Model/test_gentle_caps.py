"""progressed_dose(): this week's dose for one exercise.

Issue 4 (12 Nov 2026): a Gentle dose never goes over 3 sets, 12 reps or 30 seconds (or the
trainer's lower cap), and Gentle never uses "max".
Owner decisions, 21 Nov 2026 (trainer review reported complete): every step-up adds a set to the main
exercises (the person's target sets); each level keeps its sets (Gentle 1 to 3, Moderate 2 to 6,
Challenging 3 or more); a "harder" step adds 2 reps or 10 seconds per set, up to 20 reps or 60
seconds; an easier week is one set fewer, never below the level's minimum.
Run from the Decision Model folder:
    python -m unittest test_gentle_caps
"""

import unittest

from weekly_progression import GENTLE_CAPS, HARDER_MAX_REPS, HARDER_MAX_SECONDS, progressed_dose


class StepsAndCaps(unittest.TestCase):
    def test_step_1_is_the_template_dose(self):
        self.assertEqual(progressed_dose("2x10", "g", 1), "2x10")
        self.assertEqual(progressed_dose("2x20s", "g", 1), "2x20s")

    def test_each_step_adds_a_set_to_strength(self):
        # Step k means target sets = the level's minimum + (k - 1); a move below the target rises to it.
        self.assertEqual(progressed_dose("1x10", "g", 2), "2x10")
        self.assertEqual(progressed_dose("1x10", "g", 3), "3x10")
        self.assertEqual(progressed_dose("2x10", "m", 2), "3x10")
        self.assertEqual(progressed_dose("2x10", "m", 4), "5x10")
        self.assertEqual(progressed_dose("3x10", "c", 5), "7x10")

    def test_an_explicit_target_and_harder_steps(self):
        self.assertEqual(progressed_dose("3x10", "c", 1, sets=7), "7x10")      # carried on from Moderate's 6
        self.assertEqual(progressed_dose("3x10", "c", 2, sets=5, harder=1), "5x12")
        self.assertEqual(progressed_dose("3x30s", "c", 2, sets=3, harder=2), "3x50s")
        self.assertEqual(progressed_dose("3x10", "c", 9, sets=3, harder=8), f"3x{HARDER_MAX_REPS}")
        self.assertEqual(progressed_dose("3x30s", "c", 9, sets=3, harder=8), f"3x{HARDER_MAX_SECONDS}s")
        self.assertEqual(progressed_dose("3x25", "c", 2, sets=3, harder=1), "3x25")  # already past the limit: holds
        self.assertEqual(progressed_dose("3xAMRAP", "c", 2, sets=4, harder=1), "4xAMRAP")

    def test_gentle_holds_at_the_caps(self):
        self.assertEqual(progressed_dose("1x12", "g", 1, harder=1), "1x12")    # already at 12 reps: holds
        self.assertEqual(progressed_dose("2x30s", "g", 1, harder=1), "2x30s")  # already at 30 s: holds
        self.assertEqual(progressed_dose("3x10", "g", 3), "3x10")              # never a 4th set
        self.assertEqual(progressed_dose("2x11", "g", 2, harder=1), "2x12")    # +2 would pass 12: stops at 12

    def test_gentle_caps_are_the_agreed_numbers(self):
        self.assertEqual(GENTLE_CAPS, {"sets": 3, "reps": 12, "seconds": 30})

    def test_a_lower_trainer_cap_wins(self):
        self.assertEqual(progressed_dose("2x10", "g", 1, harder=1, cap={"reps": 10}), "2x10")
        self.assertEqual(progressed_dose("2x8", "g", 3, cap={"sets": 2}), "2x8")
        self.assertEqual(progressed_dose("2x20s", "g", 1, harder=1, cap={"seconds": 25}), "2x25s")

    def test_gentle_never_uses_max(self):
        with self.assertRaises(ValueError):
            progressed_dose("2xAMRAP", "g", 1)

    def test_moderate_stops_at_6_sets_and_challenging_has_no_maximum(self):
        self.assertEqual(progressed_dose("3x12", "m", 9), "6x12")
        self.assertEqual(progressed_dose("3x12", "c", 9), "11x12")
        self.assertEqual(progressed_dose("3xAMRAP", "c", 3), "5xAMRAP")

    def test_easier_week_takes_one_set_off_never_below_the_level_minimum(self):
        self.assertEqual(progressed_dose("2x10", "g", 1, easier_week=True), "1x10")
        self.assertEqual(progressed_dose("1x10", "g", 1, easier_week=True), "1x10")  # Gentle: a 1-set move stays
        self.assertEqual(progressed_dose("2x8", "g", 3, easier_week=True), "2x8")
        self.assertEqual(progressed_dose("3x10", "c", 1, easier_week=True), "3x8")   # at Challenging's 3: 2 fewer reps
        self.assertEqual(progressed_dose("3x10", "c", 2, easier_week=True), "3x10")  # 4 sets this step, 3 in the easier week

    def test_balance_and_cardio_get_no_step_increase(self):
        self.assertEqual(progressed_dose("2x20s", "g", 3, kind="balance"), "2x20s")
        self.assertEqual(progressed_dose("2x45s", "g", 1, kind="balance"), "2x45s")  # own dose, not the 30 s cap
        self.assertEqual(progressed_dose("2x20s", "g", 1, kind="balance", easier_week=True), "1x20s")
        self.assertEqual(progressed_dose("10min", "g", 3, kind="cardio"), "10min")

    def test_bad_input_is_refused(self):
        for dose, level, step in (("ten", "g", 1), ("2x10", "x", 1), ("2x10", "g", 0)):
            with self.subTest(dose=dose, level=level, step=step):
                with self.assertRaises(ValueError):
                    progressed_dose(dose, level, step)
        with self.assertRaises(ValueError):
            progressed_dose("2x10", "c", 1, harder=-1)


if __name__ == "__main__":
    unittest.main()
