import os
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from starlette.requests import Request

from apps.api import accounts
from apps.api.main import UserStatePayload, read_user_state, write_user_state


def _req(path: str = "/v1/user/state") -> Request:
    return Request(
        {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "PUT",
            "scheme": "http",
            "path": path,
            "raw_path": path.encode("ascii"),
            "query_string": b"",
            "headers": [],
            "client": ("10.0.0.1", 50000),
            "server": ("127.0.0.1", 8000),
        }
    )


class UserStateTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self._tmp.name) / "test_user_state.sqlite3"
        self._prev_db = os.environ.get("WORKOUT_APP_DB_PATH")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        accounts.init_db(self.db_path)
        with closing(accounts.connect(self.db_path)) as conn, conn:
            for user_id, email in (("user-one", "one@example.com"), ("user-two", "two@example.com")):
                conn.execute(
                    """INSERT INTO users
                       (id, email, password_hash, nickname, date_of_birth, verified, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?)""",
                    (user_id, email, "x", "Nick", "2000-01-01", 1, 0),
                )

    def tearDown(self):
        if self._prev_db is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self._prev_db
        self._tmp.cleanup()

    def test_round_trips_objects_arrays_and_numbers(self):
        accounts.put_user_state(
            "user-one",
            {
                "USER_ANSWERS": {"goal": "strength", "days": 3},
                "RUNS": [{"date": "2026-12-01", "km": 5.2}],
                "LAST_REVIEWED_WEEK": 4,
            },
            db_path=self.db_path,
        )
        state = accounts.get_user_state("user-one", db_path=self.db_path)
        self.assertEqual(state["USER_ANSWERS"], {"goal": "strength", "days": 3})
        self.assertEqual(state["RUNS"][0]["km"], 5.2)
        self.assertEqual(state["LAST_REVIEWED_WEEK"], 4)

    def test_upsert_replaces_an_existing_key(self):
        accounts.put_user_state("user-one", {"CURRENT_PLAN": {"week": 1}}, db_path=self.db_path)
        accounts.put_user_state("user-one", {"CURRENT_PLAN": {"week": 2}}, db_path=self.db_path)
        state = accounts.get_user_state("user-one", db_path=self.db_path)
        self.assertEqual(state["CURRENT_PLAN"], {"week": 2})

    def test_accounts_do_not_see_each_others_data(self):
        accounts.put_user_state("user-one", {"AVATAR": "one"}, db_path=self.db_path)
        accounts.put_user_state("user-two", {"AVATAR": "two"}, db_path=self.db_path)
        self.assertEqual(accounts.get_user_state("user-one", db_path=self.db_path)["AVATAR"], "one")
        self.assertEqual(accounts.get_user_state("user-two", db_path=self.db_path)["AVATAR"], "two")

    def test_unknown_account_has_empty_state(self):
        self.assertEqual(accounts.get_user_state("nobody", db_path=self.db_path), {})

    def test_endpoints_write_then_read(self):
        user = {"sub": "user-one"}
        result = write_user_state(
            UserStatePayload(items={"LESSON_PROGRESS": {"intro": True}}),
            _req(),
            user,
        )
        self.assertEqual(result["saved"], 1)
        read = read_user_state(_req(), user)
        self.assertEqual(read["items"]["LESSON_PROGRESS"], {"intro": True})

    def test_rejects_an_oversized_payload(self):
        user = {"sub": "user-one"}
        huge = {"BIG": "x" * 2_100_000}
        with self.assertRaises(Exception) as ctx:
            write_user_state(UserStatePayload(items=huge), _req(), user)
        self.assertEqual(getattr(ctx.exception, "status_code", None), 413)

    def test_rejects_too_many_keys(self):
        user = {"sub": "user-one"}
        items = {f"K{i}": i for i in range(101)}
        with self.assertRaises(Exception) as ctx:
            write_user_state(UserStatePayload(items=items), _req(), user)
        self.assertEqual(getattr(ctx.exception, "status_code", None), 400)


if __name__ == "__main__":
    unittest.main()
