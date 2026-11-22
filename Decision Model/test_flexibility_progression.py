"""Flexibility in the weekly progression (owner decisions, 21 Nov 2026; trainer review reported complete):
single moves and body regions rated on their own, and coming back after a break.
Run from the Decision Model folder:
    python -m unittest test_flexibility_progression
"""

import unittest

import weekly_progression as wp


def state(level="m", step=1, **extra):
    s = wp.initial_state(level, step)
    s.update(extra)
    return s


class AdjustedDose(unittest.TestCase):
    def test_sets_stay_within_the_level(self):
        self.assertEqual(wp.adjusted_dose("3x10", "m", 1), "4x10")
        self.assertEqual(wp.adjusted_dose("6x10", "m", 1), "6x10")   # Moderate stops at 6
        self.assertEqual(wp.adjusted_dose("2x10", "m", -1), "2x10")  # never below Moderate's 2
        self.assertEqual(wp.adjusted_dose("3x10", "c", 4), "7x10")   # Challenging has no maximum
        self.assertEqual(wp.adjusted_dose("3x10", "g", 1), "3x10")   # Gentle stops at 3

    def test_effort_steps(self):
        self.assertEqual(wp.adjusted_dose("3x10", "m", 0, 1), "3x12")
        self.assertEqual(wp.adjusted_dose("3x30s", "m", 0, 1), "3x40s")
        self.assertEqual(wp.adjusted_dose("3x19", "c", 0, 2), "3x20")    # up to 20 reps
        self.assertEqual(wp.adjusted_dose("3x10", "m", 0, -1), "3x8")
        self.assertEqual(wp.adjusted_dose("3x7", "m", 0, -1), "3x6")     # down to 6 reps
        self.assertEqual(wp.adjusted_dose("3x20s", "m", 0, -1), "3x15s")  # down to 15 seconds
        self.assertEqual(wp.adjusted_dose("2x11", "g", 0, 1), "2x12")    # Gentle's 12-rep cap
        self.assertEqual(wp.adjusted_dose("3xAMRAP", "c", 1, 1), "4xAMRAP")
        self.assertEqual(wp.adjusted_dose("10min", "m", 1, 1), "10min")


class MoveFeedback(unittest.TestCase):
    def test_too_easy_adds_a_set_then_reps(self):
        s = state("m", 1)
        out = wp.move_feedback(s, "squat", "too_easy", "2x10")
        self.assertEqual((out["change"], out["state"]["moves"]["squat"]), ("one_more_set", {"sets": 1, "effort": 0}))
        out = wp.move_feedback(out["state"], "squat", "too_easy", "3x10")
        out = wp.move_feedback(out["state"], "squat", "too_easy", "4x10")  # already 2 above the target
        self.assertEqual((out["change"], out["state"]["moves"]["squat"]), ("more_reps_or_seconds", {"sets": 2, "effort": 1}))

    def test_too_hard_takes_a_set_off_then_reps_then_suggests_a_swap(self):
        s = state("m", 2)  # 3 sets
        out = wp.move_feedback(s, "push-up", "too_hard", "3x10")
        self.assertEqual(out["change"], "one_set_fewer")
        out = wp.move_feedback(out["state"], "push-up", "too_hard", "2x10")  # at Moderate's minimum
        self.assertEqual(out["change"], "fewer_reps_or_seconds")
        out = wp.move_feedback(out["state"], "push-up", "too_hard", "2x8")
        out = wp.move_feedback(out["state"], "push-up", "too_hard", "2x6")
        self.assertEqual((out["change"], out["reason"]), ("none", "try_swapping_this_move"))

    def test_just_right_and_back_to_zero_leave_no_entry(self):
        s = state("m", 2)
        self.assertNotIn("moves", wp.move_feedback(s, "squat", "just_right", "3x10")["state"])
        up = wp.move_feedback(s, "squat", "too_easy", "3x10")["state"]
        back = wp.move_feedback(up, "squat", "too_hard", "4x10")["state"]
        self.assertNotIn("moves", back)

    def test_bad_input_is_refused(self):
        for args in (("", "too_easy", "3x10"), ("squat", "great", "3x10"), ("squat", "too_easy", "ten")):
            with self.subTest(args=args):
                self.assertEqual(wp.move_feedback(state(), *args)["status"], "invalid_input")
        self.assertEqual(wp.move_feedback(state(), "walk", "too_easy", "10min")["change"], "none")


class RegionFeedback(unittest.TestCase):
    def test_a_region_goes_one_set_further_at_most(self):
        s = wp.region_feedback(state("m", 2), "upper", "too_easy")["state"]
        self.assertEqual(s["regions"], {"upper": 1})
        out = wp.region_feedback(s, "upper", "too_easy")
        self.assertEqual((out["change"], out["state"]["regions"]), ("none", {"upper": 1}))

    def test_a_region_goes_lighter_but_never_below_the_level(self):
        s = state("m", 3)  # 4 sets
        s = wp.region_feedback(s, "lower", "too_hard")["state"]
        s = wp.region_feedback(s, "lower", "too_hard")["state"]
        self.assertEqual(s["regions"], {"lower": -2})
        out = wp.region_feedback(s, "lower", "too_hard")  # 2 sets is Moderate's minimum
        self.assertEqual((out["change"], out["state"]["regions"]), ("none", {"lower": -2}))

    def test_moderate_maximum_limits_a_region(self):
        out = wp.region_feedback(state("m", 5), "core", "too_easy")  # 6 sets already
        self.assertEqual(out["change"], "none")

    def test_bad_input_is_refused(self):
        self.assertEqual(wp.region_feedback(state(), "arms", "too_easy")["status"], "invalid_input")
        self.assertEqual(wp.region_feedback(state(), "upper", "meh")["status"], "invalid_input")


class Adjustments(unittest.TestCase):
    def up(self, s):
        s["weeks_on_step"], s["counts"]["too_easy"] = 4, 1
        return wp.close_week(s, "too_easy")

    def test_carried_on_at_the_same_level_dropped_at_a_new_level(self):
        s = state("m", 1, moves={"squat": {"sets": 1, "effort": 0}}, regions={"upper": -1})
        out = self.up(s)
        self.assertEqual(out["change_kind"], "more_sets")
        self.assertEqual((out["state"].get("moves"), out["state"].get("regions")),
                         ({"squat": {"sets": 1, "effort": 0}}, {"upper": -1}))
        s = state("m", 5, moves={"squat": {"sets": 1, "effort": 0}})  # 6 sets: next is Challenging
        out = self.up(s)
        self.assertEqual(out["state"]["level"], "c")
        self.assertNotIn("moves", out["state"])

    def test_a_week_without_change_keeps_them(self):
        s = state("m", 1, regions={"lower": 1})
        out = wp.close_week(s, "just_right")
        self.assertEqual(out["state"]["regions"], {"lower": 1})

    def test_invalid_adjustments_are_refused(self):
        for extra in ({"moves": {"squat": {"sets": 9}}}, {"moves": {"squat": {"reps": 1}}},
                      {"regions": {"arms": 1}}, {"regions": {"upper": 2}}):
            with self.subTest(extra=extra):
                self.assertEqual(wp.close_week(state("m", 1, **extra), "just_right")["status"], "invalid_input")


class AfterBreak(unittest.TestCase):
    def test_under_two_weeks_nothing_changes(self):
        s = state("m", 3)
        self.assertEqual(wp.after_break(s, 1)["change"], "none")
        self.assertEqual(wp.after_break(s, 1)["state"]["sets"], 4)

    def test_two_to_seven_weeks_steps_back(self):
        s = state("m", 4)  # 5 sets
        self.assertEqual(wp.after_break(s, 2)["state"]["sets"], 4)
        self.assertEqual(wp.after_break(s, 4)["state"]["sets"], 3)
        h = state("c", 3, harder=1)
        out = wp.after_break(h, 3)
        self.assertEqual((out["state"]["sets"], out["state"]["harder"]), (5, 0))  # the harder step goes first

    def test_never_below_the_levels_minimum_before_eight_weeks(self):
        out = wp.after_break(state("c", 1), 6)
        self.assertEqual((out["state"]["level"], out["state"]["sets"], out["change"]), ("c", 3, "none"))

    def test_eight_weeks_or_more_starts_the_level_below(self):
        out = wp.after_break(state("c", 5), 8)
        self.assertEqual((out["state"]["level"], out["state"]["sets"], out["state"]["step"]), ("m", 2, 1))
        out = wp.after_break(state("g", 3), 20)
        self.assertEqual((out["state"]["level"], out["state"]["sets"]), ("g", 1))

    def test_the_weekly_reviews_start_again(self):
        s = state("m", 3)
        s["weeks_on_step"], s["counts"]["too_easy"] = 3, 1
        out = wp.after_break(s, 3)
        self.assertEqual((out["state"]["weeks_on_step"], out["state"]["counts"]["too_easy"]), (0, 0))

    def test_bad_input_is_refused(self):
        self.assertEqual(wp.after_break(state(), -1)["status"], "invalid_input")
        self.assertEqual(wp.after_break(state(), 2.5)["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main()
