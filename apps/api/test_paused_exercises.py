"""Pausing an exercise must take it out of every session and never stop anyone getting a plan."""
import json
import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from apps.api import accounts, content_store, main

PERSON = {'activity': 'moderate',
 'after_birth': None,
 'cleared_by_doctor': False,
 'date_of_birth': '1995-05-10',
 'days': 4,
 'equipment': ['sturdy_chair', 'backpack', 'wall', 'doorway'],
 'fall_last_year': False,
 'floor_ok': True,
 'focus_area': None,
 'gender': 'male',
 'goals': ['health'],
 'id': 'baseline-adult-10m',
 'injury_areas': [],
 'minutes': 10,
 'mostly_sitting': False,
 'name': 'Baseline adult',
 'one_leg_ok': True,
 'other_condition': False,
 'preferred_time': 'morning',
 'pregnancy': None,
 'pregnancy_status': 'no',
 'quiet': False,
 'quit_reasons': [],
 'red_flags': [],
 'sick_today': False,
 'sleep_hours': '6-8',
 'sleep_quality': 'good',
 'stairs_ok': True,
 'start_intensity': 'moderate',
 'tried_before': 'on_and_off',
 'where': 'anywhere'}


def ids(value, known):
    """Every exercise id in an answer, except in the ready-made plan's own notes (`design`)."""
    if isinstance(value, dict):
        found = {value["id"]} if isinstance(value.get("id"), str) and value["id"] in known else set()
        return found.union(*(ids(v, known) for k, v in value.items() if k != "design")) if value else found
    if isinstance(value, list):
        if len(value) == 2 and isinstance(value[0], str) and value[0] in known:  # a warm-up or cool-down move and its dose
            return {value[0]}
        return set().union(*(ids(v, known) for v in value)) if value else set()
    return set()


class PausedExercisesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "p.sqlite3"
        self.before = os.environ.get("WORKOUT_APP_DB_PATH")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db)
        self.client = TestClient(main.app)
        content_store.ensure_seeded(self.db)
        self.known = set(main.LIB_BY_ID)

    def tearDown(self):
        os.environ.pop("WORKOUT_APP_DB_PATH") if self.before is None else os.environ.__setitem__("WORKOUT_APP_DB_PATH", self.before)
        self.tmp.cleanup()

    def plan(self, **changes):
        main.limiter.reset()
        res = self.client.post("/v1/plan/pick", json={"answers": {**PERSON, **changes}})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "plan", body.get("message"))
        self.assertTrue(all(day["items"] for day in body["formatted_schedule"]))
        return body

    def set_paused(self, *exercise_ids, status="paused"):
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE content_exercises SET status = 'published'")
            conn.executemany("UPDATE content_exercises SET status = ? WHERE id = ?", [(status, e) for e in exercise_ids])

    def test_every_exercise_can_be_paused(self):
        people = ({}, {"days": 4, "minutes": 45, "start_intensity": "challenging"}, {"date_of_birth": "1955-01-01", "start_intensity": "very_gentle"},
                  {"injury_areas": ["knees"], "equipment": [], "quiet": True, "where": "small_indoor"})
        for person in people:
            used = ids(self.plan(**person), self.known)
            self.assertGreater(len(used), 12)  # warm-up and cool-down too
            for exercise in sorted(used):
                self.set_paused(exercise)
                self.assertNotIn(exercise, ids(self.plan(**person), self.known), f"{exercise} is still in the plan of {person}")
            self.set_paused()

    def test_editing_or_reviewing_one_never_stops_a_plan(self):
        for status in ("draft", "in_review", "retired"):
            for exercise in sorted(ids(self.plan(), self.known)):
                self.set_paused(exercise, status=status)
                self.assertNotIn(exercise, ids(self.plan(), self.known), (exercise, status))
                self.assertEqual(content_store.paused_exercise_ids(self.db), [exercise])  # phones leave it out too
            self.set_paused()

    def test_several_at_once_and_back_again(self):
        used = sorted(ids(self.plan(), self.known))
        self.set_paused(*used[:6])
        self.assertFalse(set(used[:6]) & ids(self.plan(), self.known))
        self.assertEqual(self.client.get("/v1/app/config").json()["paused_exercises"], used[:6])
        self.set_paused()
        self.assertEqual(sorted(ids(self.plan(), self.known)), used)
        self.assertEqual(self.client.get("/v1/app/config").json()["paused_exercises"], [])

    def test_today_and_the_check_in(self):
        body = self.plan()
        weekday = body["formatted_schedule"][0]["weekday"]
        ask = lambda: self.client.post("/v1/today", json={"answers": PERSON, "weekday": weekday}).json()
        items = sorted(i["id"] for i in body["formatted_schedule"][0]["items"])
        for exercise in items:
            self.set_paused(exercise)
            main.limiter.reset()
            got = ask()
            self.assertEqual(got["status"], "plan" if got["status"] == "plan" else "ok", got.get("message"))
            self.assertNotIn(exercise, ids(got, self.known))
        # Pain at the check-in: the paused move is never what another one is swapped for.
        self.set_paused("sit-to-stand", "glute-bridge")
        plan_items = [{"id": i["id"], "dose": i["dose"]} for i in body["formatted_schedule"][0]["items"]]
        res = self.client.post("/v1/checkin/evaluate", json={"checkin": {"body": "sore", "energy": 3, "sore_areas": ["knees"], "soreness": "moderate"}, "plan_items": plan_items})
        self.assertNotIn('"glute-bridge"', res.text)

    def test_it_is_never_offered_as_a_swap_or_in_the_library(self):
        self.set_paused("push-up")
        self.assertNotIn("push-up", ids(self.client.get("/v1/content/bundle").json().get("exercises", []), self.known))


if __name__ == "__main__":
    unittest.main()
