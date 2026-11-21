import unittest

import weekly_progression as model


class WeeklyProgressionTests(unittest.TestCase):
    def state(self, level="g", step=1, weeks=0, **counts):
        result = model.initial_state(level, step)
        result["weeks_on_step"] = weeks
        result["counts"].update(counts)
        return result

    def test_initial_state_is_explicit(self):
        self.assertEqual(model.initial_state(), {
            "level": "g", "step": 1, "sets": 1, "harder": 0, "weeks_on_step": 0,
            "counts": {"too_easy": 0, "just_right": 0, "too_hard": 0},
        })

    def test_records_saved_before_21_nov_still_work(self):
        old = {"level": "m", "step": 2, "weeks_on_step": 4, "counts": {"too_easy": 1, "just_right": 0, "too_hard": 0}}
        out = model.close_week(old, "too_easy")
        self.assertEqual(out["status"], "ok")
        self.assertEqual((out["state"]["level"], out["state"]["sets"]), ("m", 4))  # sets 3 (step 2) + 1

    def test_one_too_hard_does_not_change_step(self):
        out = model.close_week(self.state("m", 2), "too_hard")
        self.assertEqual(out["state"]["step"], 2)
        self.assertEqual(out["state"]["counts"]["too_hard"], 1)

    def test_two_too_hard_downshift_even_during_hold(self):
        state = self.state("m", 2, weeks=1, too_hard=1)
        out = model.close_week(state, "too_hard")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("m", 1))
        self.assertEqual(out["change_reason"], "two_too_hard_reviews")
        self.assertTrue(out["effective_next_week"])

    def test_too_hard_at_step_one_drops_level_and_resets_step_one(self):
        state = self.state("m", 1, weeks=2, too_hard=1)
        out = model.close_week(state, "too_hard")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("g", 1))

    def test_too_hard_at_minimum_does_not_go_below_gentle_one(self):
        out = model.close_week(self.state("g", 1, weeks=2, too_hard=1), "too_hard")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("g", 1))
        self.assertEqual(out["change_reason"], "minimum_reached")
        self.assertEqual(out["state"]["counts"], {"too_easy": 0, "just_right": 0, "too_hard": 0})

    def test_minimum_reached_does_not_deadlock_future_upshift(self):
        state = self.state("g", 1, weeks=2, too_hard=1)
        minimum = model.close_week(state, "too_hard")
        self.assertEqual(minimum["change_reason"], "minimum_reached")

        # The stale Too-hard threshold must not keep winning forever. After
        # the required hold, fresh Too-easy reviews can move the person up.
        current = minimum["state"]
        current["weeks_on_step"] = 3
        first = model.close_week(current, "too_easy")
        out = model.close_week(first["state"], "too_easy")
        self.assertEqual(out["change"], "up")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("g", 2))

    def test_two_too_easy_wait_until_after_week_four(self):
        s = self.state("g", 1, weeks=0, too_easy=1)
        first = model.close_week(s, "too_easy")
        self.assertEqual(first["change"], "none")
        second = model.close_week(first["state"], "too_easy")
        self.assertEqual(second["change"], "none")
        self.assertEqual(second["state"]["weeks_on_step"], 2)

    def test_qualified_upshift_after_easier_week_starts_week_five(self):
        s = self.state("g", 1, weeks=3, too_easy=1)
        out = model.close_week(s, "too_easy")
        self.assertEqual(out["completed_week_type"], "easier")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("g", 2))
        self.assertEqual(out["state"]["weeks_on_step"], 0)

    def test_three_just_right_ratings_qualify_upshift_after_hold(self):
        s = self.state("g", 1, weeks=3, just_right=2)
        out = model.close_week(s, "just_right")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("g", 2))
        self.assertEqual(out["change_reason"], "three_just_right_reviews")

    def test_week_four_is_easier_and_week_eight_repeats_easier(self):
        for weeks in (3, 7):
            out = model.close_week(self.state("g", 1, weeks=weeks), None)
            self.assertEqual(out["completed_week_type"], "easier")
            self.assertEqual(out["completed_week_policy"]["week_policy"], "one_set_fewer_per_exercise_never_below_level_minimum")

    def test_next_week_policy_marks_week_eight_as_easier(self):
        out = model.close_week(self.state("g", 1, weeks=6), None)
        self.assertEqual(out["completed_week_type"], "regular")
        self.assertEqual(out["next_week_type"], "easier")
        self.assertEqual(out["next_week_policy"]["week_policy"], "one_set_fewer_per_exercise_never_below_level_minimum")

    def test_no_review_adds_no_feedback_but_closes_week(self):
        out = model.close_week(self.state("g", 1), None)
        self.assertFalse(out["review_recorded"])
        self.assertEqual(out["state"]["weeks_on_step"], 1)
        self.assertEqual(sum(out["state"]["counts"].values()), 0)
        self.assertEqual(out["change"], "none")

    def test_go_lighter_is_not_a_weekly_rating(self):
        out = model.close_week(self.state(), "go_lighter")
        self.assertEqual(out["status"], "invalid_input")

    def test_too_hard_wins_when_both_directions_qualify(self):
        s = self.state("m", 2, weeks=4, too_hard=1, too_easy=1)
        out = model.close_week(s, "too_hard")
        self.assertEqual(out["change"], "down")
        self.assertEqual((out["state"]["level"], out["state"]["step"]), ("m", 1))

    def test_counters_reset_after_step_change(self):
        s = self.state("g", 1, weeks=4, too_easy=1)
        out = model.close_week(s, "too_easy")
        self.assertEqual(out["state"]["counts"], {"too_easy": 0, "just_right": 0, "too_hard": 0})

    # Owner decisions, 21 Nov 2026: +1 set per step-up; at the level's maximum (or the most sets the
    # person's minutes fit) move up a level, carrying the sets on; when sets can't grow, harder steps.
    def up(self, state, **limits):
        state["weeks_on_step"], state["counts"]["too_easy"] = 4, 1
        return model.close_week(state, "too_easy", **limits)

    def test_each_step_up_adds_a_set(self):
        out = self.up(self.state("m", 1))
        self.assertEqual((out["change_kind"], out["state"]["level"], out["state"]["sets"]), ("more_sets", "m", 3))

    def test_gentle_moves_to_moderate_at_3_sets(self):
        out = self.up(self.state("g", 3))
        self.assertEqual((out["change_kind"], out["state"]["level"], out["state"]["step"], out["state"]["sets"]),
                         ("next_level", "m", 1, 4))

    def test_moderate_moves_to_challenging_at_6_sets_and_carries_on(self):
        out = self.up(self.state("m", 5))  # 6 sets
        self.assertEqual((out["state"]["level"], out["state"]["sets"]), ("c", 7))

    def test_challenging_has_no_set_maximum(self):
        out = self.up(self.state("c", 9))
        self.assertEqual((out["change_kind"], out["state"]["sets"]), ("more_sets", 12))

    def test_the_persons_minutes_limit_the_sets(self):
        out = self.up(self.state("m", 2), max_sets=3, next_level_max_sets=3)  # 3 sets already fill their minutes
        self.assertEqual((out["change_kind"], out["state"]["level"], out["state"]["sets"]), ("next_level", "c", 3))
        out = self.up(self.state("c", 1), max_sets=3)
        self.assertEqual((out["change_kind"], out["state"]["sets"], out["state"]["harder"]), ("harder", 3, 1))
        out = self.up(self.state("m", 5), next_level_max_sets=5)  # carried on, but only 5 fit at Challenging
        self.assertEqual((out["state"]["level"], out["state"]["sets"]), ("c", 5))

    def test_no_next_level_if_its_minimum_doesnt_fit_or_safety_says_no(self):
        out = self.up(self.state("m", 1), max_sets=2, next_level_max_sets=2)  # Challenging needs 3
        self.assertEqual((out["change_kind"], out["state"]["level"], out["state"]["harder"]), ("harder", "m", 1))
        out = self.up(self.state("m", 5), max_level="m")  # 65+: Moderate at most
        self.assertEqual((out["change_kind"], out["state"]["level"]), ("harder", "m"))

    def test_too_hard_undoes_the_last_change(self):
        s = self.state("c", 3)
        s["harder"] = 2
        s["weeks_on_step"], s["counts"]["too_hard"] = 1, 1
        out = model.close_week(s, "too_hard")
        self.assertEqual((out["state"]["level"], out["state"]["sets"], out["state"]["harder"]), ("c", 5, 1))
        s = self.state("c", 2)  # 4 sets, no harder steps
        s["weeks_on_step"], s["counts"]["too_hard"] = 1, 1
        self.assertEqual(model.close_week(s, "too_hard")["state"]["sets"], 3)

    def test_invalid_state_and_rating_fail_closed(self):
        self.assertEqual(model.close_week({"level": "x"}, "just_right")["status"], "invalid_input")
        self.assertEqual(model.close_week(self.state(), ["too_hard"])["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main(verbosity=2)
