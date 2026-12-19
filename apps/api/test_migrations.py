import json
import os
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from starlette.requests import Request

from apps.api import accounts, anon_store, main as api_main, migrate


def _req(path: str) -> Request:
    return Request({
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": b"",
        "headers": [],
        "client": ("10.0.0.2", 50001),
        "server": ("127.0.0.1", 8000),
    })


class TestMigrationsAndEvents(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp.name) / "test_workout.sqlite3"
        self.prev_db = os.environ.get("WORKOUT_APP_DB_PATH")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)

    def tearDown(self):
        if self.prev_db is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self.prev_db
        self.temp.cleanup()

    def test_empty_database_built_by_migrations_alone(self):
        accounts.init_db(self.db_path)
        with closing(accounts.connect(self.db_path)) as conn:
            versions = [r["version"] for r in conn.execute("SELECT version FROM schema_migrations ORDER BY version").fetchall()]
            tables = {r["name"] for r in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'").fetchall()}

        self.assertEqual(versions, ["0001_baseline", "0002_events", "0003_progression", "0004_admin_shell", "0005_admin_content", "0006_account_recovery", "0007_pending_backup_email", "0008_leaderboard", "0009_insights", "0010_requests", "0011_settings", "0012_announcements", "0013_profiles", "0014_public_profiles", "0015_feedback_safety", "0016_system_health", "0017_security", "0018_community", "0019_privacy", "0020_staff_alerts", "0021_staff_deletes"])
        for expected in ("users", "email_codes", "login_failures", "login_locks", "user_state", "progress_photos", "events", "user_progression", "client_progression"):
            self.assertIn(expected, tables)

        with closing(accounts.connect(self.db_path)) as conn, conn:
            self.assertEqual(migrate.run_migrations(conn), [])

    def test_pre_migration_database_upgrades_with_all_accounts_and_state_intact(self):
        with closing(accounts.connect(self.db_path)) as conn, conn:
            conn.executescript(
                """
                CREATE TABLE users (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    nickname TEXT NOT NULL,
                    date_of_birth TEXT NOT NULL,
                    verified INTEGER NOT NULL DEFAULT 0,
                    created_at INTEGER NOT NULL
                );
                CREATE TABLE email_codes (
                    id TEXT PRIMARY KEY,
                    email TEXT NOT NULL,
                    purpose TEXT NOT NULL,
                    code_hash TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    expires_at INTEGER NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    consumed INTEGER NOT NULL DEFAULT 0,
                    FOREIGN KEY(email) REFERENCES users(email)
                );
                CREATE TABLE user_state (
                    user_id TEXT NOT NULL,
                    key TEXT NOT NULL,
                    value TEXT NOT NULL,
                    updated_at INTEGER NOT NULL,
                    PRIMARY KEY (user_id, key),
                    FOREIGN KEY(user_id) REFERENCES users(id)
                );
                """
            )
            conn.execute(
                "INSERT INTO users (id, email, password_hash, nickname, date_of_birth, verified, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                ("u_legacy_1", "ada@example.com", "$bcrypt-sha256$hash", "Ada", "1995-04-12", 1, 1700000000),
            )
            conn.execute(
                "INSERT INTO user_state (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)",
                ("u_legacy_1", "workout.answers.v1", '{"days":3}', 1700000100),
            )

        accounts.init_db(self.db_path)

        with closing(accounts.connect(self.db_path)) as conn:
            versions = [r["version"] for r in conn.execute("SELECT version FROM schema_migrations ORDER BY version").fetchall()]
            user = conn.execute("SELECT * FROM users WHERE id = ?", ("u_legacy_1",)).fetchone()
            state = conn.execute("SELECT * FROM user_state WHERE user_id = ? AND key = ?", ("u_legacy_1", "workout.answers.v1")).fetchone()

        self.assertEqual(versions, ["0001_baseline", "0002_events", "0003_progression", "0004_admin_shell", "0005_admin_content", "0006_account_recovery", "0007_pending_backup_email", "0008_leaderboard", "0009_insights", "0010_requests", "0011_settings", "0012_announcements", "0013_profiles", "0014_public_profiles", "0015_feedback_safety", "0016_system_health", "0017_security", "0018_community", "0019_privacy", "0020_staff_alerts", "0021_staff_deletes"])
        self.assertIsNotNone(user)
        self.assertEqual(user["email"], "ada@example.com")
        self.assertEqual(user["nickname"], "Ada")
        self.assertEqual(user["sync_allowed"], 1)
        self.assertEqual(user["token_version"], 0)
        self.assertEqual(state["value"], '{"days":3}')

    def test_checkin_and_workout_persist_in_events_per_user_and_deduplicate(self):
        accounts.init_db(self.db_path)
        plan_id = next(iter(api_main.PLANS_BY_ID))

        checkin_payload = api_main.CheckInRequest.model_validate({
            "plan_id": plan_id,
            "checkin": {"date": "2026-12-16", "skipped": False, "go_lighter_selected": False, "areas": [], "during_workout": False, "body": "fine", "energy": 4},
            "client_event_id": "chk_client_1",
        })
        res1 = api_main.sync_checkin(checkin_payload, _req("/v1/checkin/sync"), user={"sub": "user-alpha"})
        res1_dup = api_main.sync_checkin(checkin_payload, _req("/v1/checkin/sync"), user={"sub": "user-alpha"})

        self.assertEqual(res1["status"], "synced")
        self.assertFalse(res1["duplicate"])
        self.assertTrue(res1_dup["duplicate"])

        workout_payload = api_main.WorkoutCompleteRequest.model_validate({
            "plan_id": plan_id,
            "day_name": "Mon",
            "completed_items": [{"id": "squat", "sets": 2}],
            "completed_at": "2026-12-16T08:30:00Z",
            "client_event_id": "wk_client_1",
        })
        w1 = api_main.complete_workout(workout_payload, _req("/v1/workouts/complete"), user={"sub": "user-alpha"})
        w1_dup = api_main.complete_workout(workout_payload, _req("/v1/workouts/complete"), user={"sub": "user-alpha"})
        w2 = api_main.complete_workout(
            api_main.WorkoutCompleteRequest.model_validate({
                "plan_id": plan_id,
                "day_name": "Wed",
                "completed_items": [{"id": "pushup", "sets": 2}],
                "completed_at": "2026-12-18T08:30:00Z",
                "client_event_id": "wk_client_2",
            }),
            _req("/v1/workouts/complete"),
            user={"sub": "user-beta"},
        )

        self.assertFalse(w1["duplicate"])
        self.assertTrue(w1_dup["duplicate"])
        self.assertFalse(w2["duplicate"])

        alpha_events = accounts.list_user_events("user-alpha", db_path=self.db_path)
        beta_events = accounts.list_user_events("user-beta", db_path=self.db_path)

        self.assertEqual([e["kind"] for e in alpha_events], ["checkin", "workout_done"])
        self.assertEqual([e["kind"] for e in beta_events], ["workout_done"])
        self.assertEqual(beta_events[0]["payload"]["day_name"], "Wed")

    def test_progression_persists_in_sqlite_and_migrates_anon_store(self):
        legacy_json = Path(self.temp.name) / "anon_store.json"
        legacy_state = {"level": "g", "step": 2, "sets": 2, "harder": 0, "weeks_on_step": 1, "counts": {"too_easy": 0, "just_right": 1, "too_hard": 0}}
        anon_store.put_progression_state("client_legacy_99", legacy_state, legacy_json)

        with patch.object(anon_store, "DEFAULT_STORE_PATH", legacy_json):
            migrated = accounts.get_progression_record(client_id="client_legacy_99", db_path=self.db_path)
            self.assertEqual(migrated, legacy_state)

        with closing(accounts.connect(self.db_path)) as conn, conn:
            conn.execute(
                "INSERT INTO users (id, email, password_hash, nickname, date_of_birth, verified, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                ("u_prog_1", "prog@example.com", "!google", "Prog", "1992-01-01", 1, 1700000000),
            )
        user_state = {"level": "m", "step": 1, "sets": 2, "harder": 0, "weeks_on_step": 0, "counts": {"too_easy": 0, "just_right": 0, "too_hard": 0}}
        accounts.put_progression_record(user_state, user_id="u_prog_1", db_path=self.db_path)
        self.assertEqual(accounts.get_progression_record(user_id="u_prog_1", db_path=self.db_path), user_state)


if __name__ == "__main__":
    unittest.main()
