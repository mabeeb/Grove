import unittest

import daily_adjustments as model


LIB = {
    "press": {"id": "press", "primary": ["chest"], "secondary": {"shoulders": "light"}, "review": "approved"},
    "row": {"id": "row", "primary": ["upper_back"], "secondary": {"arms_elbows": "heavy", "shoulders": "medium"}, "review": "approved"},
    "march": {"id": "march", "primary": ["hips"], "secondary": {"knees": "light"}, "review": "approved"},
    "draft": {"id": "draft", "primary": ["core"], "secondary": {}, "review": "draft"},
}
PLAN = [{"id": "press", "dose": "2x8"}, {"id": "row", "dose": "2x8"}, {"id": "march", "dose": "2x1min"}]


def checkin(body="fine", **kwargs):
    return {"body": body, "energy": 3, **kwargs}


class DailyAdjustmentTests(unittest.TestCase):
    def test_skipped_checkin_leaves_plan_unchanged(self):
        out = model.evaluate({"skipped": True}, PLAN, LIB)
        self.assertEqual(out["status"], "unchanged")
        self.assertTrue(out["plan_ready_for_display"])
        self.assertTrue(all(a["action"] == "keep_as_planned" for a in out["actions"]))

    def test_safety_stop_wins_even_when_energy_is_missing(self):
        out = model.evaluate({"body": "something_else_feels_wrong"}, [{"id": "draft"}], LIB)
        self.assertEqual(out["status"], "safety_stop")
        self.assertFalse(out["plan_ready_for_display"])
        self.assertTrue(out["seek_medical_help"])

    def test_unwell_recommends_rest_without_failed_workout(self):
        out = model.evaluate({"body": "unwell"}, PLAN, LIB)
        self.assertEqual(out["status"], "rest_recommended")
        self.assertFalse(out["planned_workout_failed"])
        self.assertTrue(out["user_confirmation_required"])

    def test_unreviewed_content_blocks_personalized_output_by_default(self):
        out = model.evaluate(checkin(), [{"id": "draft"}], LIB)
        self.assertEqual(out["status"], "content_not_approved")
        self.assertFalse(out["plan_ready_for_display"])

    def test_development_bypass_is_labeled_development_only(self):
        out = model.evaluate(checkin(), [{"id": "draft"}], LIB, require_approved=False)
        self.assertTrue(out["development_only"])

    def test_mild_soreness_replaces_only_primary_movers(self):
        out = model.evaluate(checkin("sore_muscles", areas=["shoulders"], severity="mild"), PLAN, LIB)
        actions = {a["item_id"]: a["action"] for a in out["actions"]}
        self.assertEqual(actions["press"], "keep_as_planned")
        self.assertEqual(actions["row"], "keep_as_planned")

    def test_mild_soreness_on_primary_area_requires_replacement(self):
        out = model.evaluate(checkin("sore_muscles", areas=["chest"], severity="mild"), PLAN, LIB)
        action = next(a for a in out["actions"] if a["item_id"] == "press")
        self.assertEqual(action["action"], "replace_or_drop")
        self.assertFalse(out["plan_ready_for_display"])

    def test_moderate_soreness_replaces_heavy_but_not_light_or_medium_helpers(self):
        out = model.evaluate(checkin("sore_muscles", areas=["arms_elbows"], severity="moderate"), PLAN, LIB)
        self.assertEqual(next(a["action"] for a in out["actions"] if a["item_id"] == "row"), "replace_or_drop")
        out = model.evaluate(checkin("sore_muscles", areas=["shoulders"], severity="moderate"), PLAN, LIB)
        self.assertEqual(next(a["action"] for a in out["actions"] if a["item_id"] == "row"), "keep_as_planned")

    def test_strong_soreness_and_pain_replace_any_load(self):
        strong = model.evaluate(checkin("sore_muscles", areas=["shoulders"], severity="strong"), PLAN, LIB)
        pain = model.evaluate(checkin("pain", areas=["shoulders"]), PLAN, LIB)
        self.assertEqual(next(a["action"] for a in strong["actions"] if a["item_id"] == "row"), "replace_or_drop")
        self.assertEqual(next(a["action"] for a in pain["actions"] if a["item_id"] == "row"), "replace_or_drop")

    def test_multiple_areas_are_evaluated_per_exercise(self):
        out = model.evaluate(checkin("pain", areas=["chest", "hips"]), PLAN, LIB)
        actions = {a["item_id"]: a["action"] for a in out["actions"]}
        self.assertEqual(actions, {"press": "replace_or_drop", "row": "keep_as_planned", "march": "replace_or_drop"})

    def test_low_energy_offers_but_does_not_force_lighter_choice(self):
        out = model.evaluate(checkin(energy=1), PLAN, LIB)
        self.assertTrue(out["offer_go_lighter"])
        self.assertFalse(out["go_lighter_selected"])
        self.assertTrue(out["plan_ready_for_display"])

    def test_selected_go_lighter_requires_host_configured_rule(self):
        out = model.evaluate(checkin(energy=2, go_lighter_selected=True), PLAN, LIB)
        self.assertTrue(out["go_lighter_selected"])
        self.assertFalse(out["plan_ready_for_display"])
        self.assertEqual(out["actions"][0]["additional_adjustment"], "apply_configured_reviewed_go_lighter_rule")

    def test_return_after_soreness_is_half_sets_once(self):
        out = model.evaluate(checkin(), PLAN, LIB, returning_areas=["chest"])
        self.assertEqual(next(a["action"] for a in out["actions"] if a["item_id"] == "press"), "half_sets_once")

    def test_goal_area_soreness_note(self):
        out = model.evaluate(checkin("sore_muscles", areas=["chest"], severity="mild"), PLAN, LIB, goal_areas=["chest"])
        self.assertIn("returns when soreness fades", out["goal_area_note"])

    def test_persistent_or_worsening_pain_advises_professional(self):
        long = model.evaluate(checkin("pain", areas=["knees"], pain_duration_days=7, pain_worsening=False), PLAN, LIB)
        worsening = model.evaluate(checkin("pain", areas=["knees"], pain_duration_days=1, pain_worsening=True), PLAN, LIB)
        self.assertIsNotNone(long["professional_advice"])
        self.assertIsNotNone(worsening["professional_advice"])

    def test_missing_pain_history_requests_follow_up_without_forcing_rest(self):
        out = model.evaluate(checkin("pain", areas=["knees"]), PLAN, LIB)
        self.assertTrue(out["pain_follow_up_needed"])
        self.assertTrue(out["plan_ready_for_display"] is False)

    def test_midworkout_pain_carries_area_forward_and_only_affects_remaining_items(self):
        event = {"body": "pain", "areas": ["chest"], "during_workout": True}
        out = model.evaluate(event, PLAN, LIB)
        self.assertEqual(out["carry_forward_areas"], ["chest"])
        actions = {a["item_id"]: a["action"] for a in out["actions"]}
        self.assertEqual(actions["press"], "replace_or_drop")
        self.assertEqual(actions["march"], "keep_as_planned")

    def test_replacement_picker_requires_approved_and_all_filters(self):
        candidates = [
            {"id": "bad", "review": "draft", "passes_all_filters": True},
            {"id": "filtered", "review": "approved", "passes_all_filters": False},
            {"id": "good", "review": "approved", "passes_all_filters": True},
        ]
        self.assertEqual(model.choose_safe_replacement(candidates)["exercise_id"], "good")
        self.assertEqual(model.choose_safe_replacement(candidates, excluded_id="good")["status"], "no_safe_replacement")

    def test_no_safe_replacement_falls_back_without_filler(self):
        out = model.choose_safe_replacement([{"id": "x", "review": "draft", "passes_all_filters": False}])
        self.assertEqual(out["fallback"], "shorten_session_or_recommend_rest")

    def test_invalid_answers_and_malformed_area_types_do_not_crash(self):
        self.assertEqual(model.evaluate(checkin("sore_muscles", areas=[[]], severity="mild"), PLAN, LIB)["status"], "invalid_input")
        self.assertEqual(model.evaluate(checkin("pain", areas=[]), PLAN, LIB)["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main(verbosity=2)
