import importlib.util
import unittest
from copy import deepcopy
from datetime import date


SPEC = importlib.util.spec_from_file_location("plan_picker", "plan_picker.py")
PICKER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PICKER)
REFERENCE_TODAY = date(2026, 11, 7)


class PregnancyRoutingTests(unittest.TestCase):
    def base_user(self):
        return {
            "red_flags": False,
            "cleared_by_doctor": False,
            "after_birth": None,
        }

    def test_missing_status_does_not_mean_no(self):
        result = PICKER.safety_gate(self.base_user(), 30, REFERENCE_TODAY)
        self.assertEqual(result["status"], "safety_answers_required")

    def test_declined_status_keeps_personalized_plan_locked(self):
        user = self.base_user()
        user["pregnancy_status"] = "declined"
        result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
        self.assertEqual(result["status"], "safety_answers_required")

    def test_explicit_no_can_continue(self):
        user = self.base_user()
        user["pregnancy_status"] = "no"
        self.assertIsNone(PICKER.safety_gate(user, 30, REFERENCE_TODAY))

    def test_yes_requires_follow_up_details(self):
        user = self.base_user()
        user["pregnancy_status"] = "yes"
        result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
        self.assertEqual(result["status"], "safety_answers_required")

    def test_missing_pregnancy_fields_fail_closed(self):
        for pregnancy in (
            {},
            {"due_date": "2027-06-01"},
            {"complication": False},
        ):
            with self.subTest(pregnancy=pregnancy):
                user = self.base_user()
                user.update({"pregnancy_status": "yes", "pregnancy": pregnancy})
                result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
                self.assertEqual(result["status"], "safety_answers_required")

    def test_malformed_due_dates_fail_closed_without_raising(self):
        for due_date in (None, 20270601, "20270601", "2027-02-30", "tomorrow"):
            with self.subTest(due_date=due_date):
                user = self.base_user()
                user.update({
                    "pregnancy_status": "yes",
                    "pregnancy": {"due_date": due_date, "complication": False},
                })
                result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
                self.assertEqual(result["status"], "safety_answers_required")

    def test_complication_answer_must_be_explicit_boolean(self):
        for answer in (None, "no", 0, 1):
            with self.subTest(answer=answer):
                user = self.base_user()
                user.update({
                    "pregnancy_status": "yes",
                    "pregnancy": {"due_date": "2027-06-01", "complication": answer},
                })
                result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
                self.assertEqual(result["status"], "safety_answers_required")

    def test_malformed_exercise_history_fails_closed(self):
        user = self.base_user()
        user.update({
            "pregnancy_status": "yes",
            "pregnancy": {"due_date": "2027-06-01", "complication": False, "before": []},
        })
        result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
        self.assertEqual(result["status"], "safety_answers_required")

    def test_yes_with_complete_details_uses_existing_safety_rules(self):
        user = self.base_user()
        user.update({
            "pregnancy_status": "yes",
            "pregnancy": {
                "due_date": "2027-06-01",
                "complication": False,
            },
        })
        self.assertIsNone(PICKER.safety_gate(user, 30, REFERENCE_TODAY))

    def test_due_date_boundary_uses_the_supplied_local_date(self):
        user = self.base_user()
        user.update({
            "pregnancy_status": "yes",
            "pregnancy": {"due_date": "2026-11-10", "complication": False},
        })
        self.assertIsNone(PICKER.safety_gate(user, 30, date(2026, 11, 9)))
        self.assertEqual(PICKER.safety_gate(user, 30, date(2026, 11, 10))["status"], "ask_birth")

    def test_complication_requires_clearance(self):
        user = self.base_user()
        user.update({
            "pregnancy_status": "yes",
            "pregnancy": {"due_date": "2027-06-01", "complication": True},
        })
        self.assertEqual(PICKER.safety_gate(user, 30, REFERENCE_TODAY)["status"], "see_doctor")
        user["cleared_by_doctor"] = True
        self.assertIsNone(PICKER.safety_gate(user, 30, REFERENCE_TODAY))

    def test_empty_pregnancy_payload_conflicts_with_explicit_no(self):
        user = self.base_user()
        user.update({"pregnancy_status": "no", "pregnancy": {}})
        self.assertEqual(PICKER.safety_gate(user, 30, REFERENCE_TODAY)["status"], "safety_answers_required")

    def test_after_birth_payload_must_have_boolean_clearance(self):
        for after_birth in (True, {}, {"cleared": "yes"}):
            with self.subTest(after_birth=after_birth):
                user = self.base_user()
                user.update({"pregnancy_status": "no", "pregnancy": None, "after_birth": after_birth})
                result = PICKER.safety_gate(user, 30, REFERENCE_TODAY)
                self.assertEqual(result["status"], "safety_answers_required")

    def test_after_birth_waits_when_clearance_is_false(self):
        user = self.base_user()
        user.update({"pregnancy_status": "no", "pregnancy": None, "after_birth": {"cleared": False}})
        self.assertEqual(PICKER.safety_gate(user, 30, REFERENCE_TODAY)["status"], "wait_clearance")

    def test_pregnancy_week_estimate_uses_the_supplied_local_date(self):
        pregnancy = {"due_date": "2027-06-01"}
        earlier = PICKER.weeks_pregnant(pregnancy, date(2026, 11, 7))
        later = PICKER.weeks_pregnant(pregnancy, date(2026, 11, 14))
        self.assertAlmostEqual(later - earlier, 1.0)

    def test_safety_gate_fails_closed_without_a_local_date(self):
        result = PICKER.safety_gate(self.base_user(), 30)
        self.assertEqual(result["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main(verbosity=2)
