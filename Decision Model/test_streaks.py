"""Streaks (owner decision, 23 Nov 2026): sessions in a row and weeks in a row, which never punish
a rest day or a sick day.
Run from the Decision Model folder:
    python -m unittest test_streaks
"""

import unittest
from datetime import date, timedelta

from streaks import compute_streaks

MON = date(2026, 11, 2)  # a Monday


def day(offset, planned=True, done=False, protected=False):
    return {"date": (MON + timedelta(days=offset)).isoformat(), "planned": planned, "done": done,
            "protected": protected}


def mwf(weeks, done=True, skip=()):
    """Monday, Wednesday and Friday sessions for `weeks` weeks, done unless their offset is in skip."""
    return [day(w * 7 + d, done=done and (w * 7 + d) not in skip) for w in range(weeks) for d in (0, 2, 4)]


class SessionStreak(unittest.TestCase):
    def test_no_history(self):
        r = compute_streaks([], MON)
        self.assertEqual((r["status"], r["session_streak"], r["week_streak"]), ("ok", 0, 0))
        self.assertEqual(r["message"], "Your first session starts your streak.")

    def test_rest_days_never_break_it(self):
        r = compute_streaks(mwf(1), MON + timedelta(days=6))  # Sunday
        self.assertEqual(r["session_streak"], 3)
        self.assertEqual(r["message"], "3 sessions in a row.")

    def test_a_missed_session_ends_it_and_the_best_is_kept(self):
        r = compute_streaks(mwf(2, skip={7}), MON + timedelta(days=13))  # missed the second Monday
        self.assertEqual((r["session_streak"], r["best_session_streak"]), (2, 3))
        r = compute_streaks(mwf(1, skip={4}), MON + timedelta(days=5))
        self.assertEqual(r["session_streak"], 0)
        self.assertEqual(r["message"], "A new streak starts with your next session. Your best is 2 sessions.")

    def test_a_sick_day_is_protected(self):
        history = [day(0, done=True), day(2, protected=True), day(4, done=True)]
        r = compute_streaks(history, MON + timedelta(days=4))
        self.assertEqual(r["session_streak"], 2)
        r = compute_streaks(history, MON + timedelta(days=2))
        self.assertEqual(r["message"], "Rest day for your health. Your streak is safe.")
        self.assertFalse(r["at_risk"])

    def test_today_is_at_risk_not_missed(self):
        r = compute_streaks([day(0, done=True), day(2)], MON + timedelta(days=2))
        self.assertEqual((r["session_streak"], r["at_risk"]), (1, True))
        self.assertEqual(r["message"], "Today's session keeps your 1-session streak going.")

    def test_extra_workouts_neither_add_nor_break(self):
        history = [day(0, done=True), day(1, planned=False, done=True), day(2, done=True)]
        self.assertEqual(compute_streaks(history, MON + timedelta(days=2))["session_streak"], 2)

    def test_future_days_are_ignored(self):
        r = compute_streaks(mwf(1), MON)
        self.assertEqual(r["session_streak"], 1)  # only Monday has happened
        self.assertEqual(r["this_week"], {"planned": 3, "done": 3, "protected": 0, "left": 0})


class WeekStreak(unittest.TestCase):
    def test_full_weeks_count(self):
        r = compute_streaks(mwf(3), MON + timedelta(days=20))  # the third Sunday
        self.assertEqual((r["week_streak"], r["best_week_streak"]), (3, 3))

    def test_this_week_counts_only_when_complete(self):
        history = mwf(2)[:4] + [day(9), day(11)]  # week 2: Monday done, Wednesday today, Friday later
        history[3]["done"] = True
        r = compute_streaks(history, MON + timedelta(days=9))
        self.assertEqual(r["week_streak"], 1)
        self.assertEqual(r["this_week"], {"planned": 3, "done": 1, "protected": 0, "left": 2})

    def test_a_missed_session_this_week_ends_the_week_streak(self):
        history = mwf(1) + [day(7), day(9), day(11)]
        r = compute_streaks(history, MON + timedelta(days=9))  # the second Monday was missed
        self.assertEqual((r["week_streak"], r["best_week_streak"]), (0, 1))

    def test_a_protected_day_still_completes_the_week(self):
        history = [day(0, done=True), day(2, protected=True), day(4, done=True)]
        self.assertEqual(compute_streaks(history, MON + timedelta(days=6))["week_streak"], 1)

    def test_a_week_with_nothing_planned_neither_adds_nor_breaks(self):
        history = mwf(1) + [day(14 + d, done=True) for d in (0, 2, 4)]  # week 2 paused
        self.assertEqual(compute_streaks(history, MON + timedelta(days=20))["week_streak"], 2)

    def test_goal_progress(self):
        r = compute_streaks(mwf(3), MON + timedelta(days=20), goal_weeks=4)
        self.assertEqual(r["goal"], {"weeks": 4, "progress": 3, "reached": False})
        r = compute_streaks(mwf(3), MON + timedelta(days=20), goal_weeks=2)
        self.assertTrue(r["goal"]["reached"])


class BadInput(unittest.TestCase):
    def test_refused(self):
        cases = [("not a list", MON, None), ([{"date": "23/11/2026"}], MON, None),
                 ([{"date": "2026-11-02", "done": "yes"}], MON, None),
                 ([day(0), day(0)], MON, None), ([], "2026-11-02", None), ([], MON, 3)]
        for history, today, goal in cases:
            with self.subTest(history=history, today=today, goal=goal):
                self.assertEqual(compute_streaks(history, today, goal)["status"], "invalid_input")


if __name__ == "__main__":
    unittest.main()
