"""POST /v1/checkin/evaluate runs daily_adjustments.evaluate on today's session items.
Run from the project folder: python -m unittest apps.api.test_checkin"""
import json
import socket
import subprocess
import sys
import time
import unittest
import urllib.request
from pathlib import Path

from apps.api import main as api_main

ROOT = Path(__file__).resolve().parents[2]

BASE = {"skipped": False, "go_lighter_selected": False, "areas": [], "during_workout": False}


class TestCheckinEvaluate(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.items = [{"id": i, "dose": "2x10"} for i in list(api_main.LIB_BY_ID)[:3]]
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            cls.port = s.getsockname()[1]
        cls.server = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "apps.api.main:app", "--host", "127.0.0.1", "--port", str(cls.port)],
            cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(100):
            try:
                urllib.request.urlopen(f"http://127.0.0.1:{cls.port}/health", timeout=1)
                break
            except OSError:
                time.sleep(0.1)
        else:
            cls.server.kill()
            raise RuntimeError("the API didn't start")

    @classmethod
    def tearDownClass(cls):
        cls.server.terminate()
        cls.server.wait(timeout=10)

    def post(self, checkin, items=None):
        body = json.dumps({"checkin": {**BASE, **checkin}, "plan_items": items or self.items}).encode()
        req = urllib.request.Request(f"http://127.0.0.1:{self.port}/v1/checkin/evaluate", data=body,
                                     headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=10) as r:
            self.assertEqual(r.status, 200)
            return json.loads(r.read())

    def test_same_answer_as_the_python_module(self):
        checkin = {**BASE, "body": "fine", "energy": 3}
        expected = api_main.da.evaluate(checkin, self.items, api_main.LIB_BY_ID, require_approved=True)
        self.assertEqual(self.post(checkin), api_main._to_json_safe(expected))

    def test_safety_stop(self):
        self.assertEqual(self.post({"body": "something_else_feels_wrong", "energy": 3})["status"], "safety_stop")

    def test_unknown_exercise_is_refused(self):
        result = self.post({"body": "fine", "energy": 3}, [{"id": "no-such-move", "dose": "2x10"}])
        self.assertEqual(result["status"], "invalid_plan")




def _sync_request() -> "Request":
    from starlette.requests import Request
    return Request({
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": "POST",
        "scheme": "http", "path": "/v1/checkin/sync", "raw_path": b"/v1/checkin/sync",
        "query_string": b"", "headers": [], "client": ("10.0.0.2", 50001), "server": ("127.0.0.1", 8000),
    })


class TestCheckinSync(unittest.TestCase):
    """POST /v1/checkin/sync takes the user from the token, so the body has no user_id
    (owner's OK, 4 Dec 2026). Before, user_id was required and every sync from the app got 422."""

    def setUp(self):
        self.plan_id = next(iter(api_main.PLANS_BY_ID))
        self.checkin = {**BASE, "body": "fine", "energy": 4}

    def test_accepts_a_check_in_without_user_id(self):
        payload = api_main.CheckInRequest.model_validate({"plan_id": self.plan_id, "checkin": self.checkin})
        result = api_main.sync_checkin(payload, _sync_request(), user={"sub": "user-one"})
        self.assertEqual(result["status"], "synced")

    def test_ignores_a_user_id_sent_by_an_older_app(self):
        payload = api_main.CheckInRequest.model_validate(
            {"user_id": "someone-else", "plan_id": self.plan_id, "checkin": self.checkin})
        self.assertFalse(hasattr(payload, "user_id"))
        result = api_main.sync_checkin(payload, _sync_request(), user={"sub": "user-one"})
        self.assertEqual(result["status"], "synced")


if __name__ == "__main__":
    unittest.main()
