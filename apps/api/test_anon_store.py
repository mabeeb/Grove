import tempfile
import unittest
from pathlib import Path

from apps.api import anon_store


class AnonStoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "anon_store.json"

    def tearDown(self):
        self.temp.cleanup()

    def test_client_id_validation(self):
        self.assertEqual(anon_store.normalize_client_id("  abcDEF123_  "), "abcDEF123_")
        for bad in ("", "short", "bad id", "x" * 129, 123):
            with self.assertRaises(ValueError):
                anon_store.normalize_client_id(bad)

    def test_missing_store_is_empty(self):
        self.assertEqual(anon_store.load_store(self.path), {"version": 1, "clients": {}})
        self.assertIsNone(anon_store.get_progression_state("client_123", self.path))

    def test_round_trip(self):
        state = {"level": "g", "step": 1, "sets": 1, "harder": 0, "weeks_on_step": 0,
                 "counts": {"too_easy": 0, "just_right": 0, "too_hard": 0}}
        self.assertEqual(anon_store.put_progression_state("client_123", state, self.path), state)
        self.assertEqual(anon_store.get_progression_state("client_123", self.path), state)
        self.assertTrue(self.path.exists())
        self.assertEqual(anon_store.load_store(self.path)["clients"]["client_123"]["progression_state"], state)

    def test_separate_clients(self):
        first = {"level": "g"}
        second = {"level": "m"}
        anon_store.put_progression_state("client_one", first, self.path)
        anon_store.put_progression_state("client_two", second, self.path)
        self.assertEqual(anon_store.get_progression_state("client_one", self.path), first)
        self.assertEqual(anon_store.get_progression_state("client_two", self.path), second)

    def test_invalid_state_is_rejected(self):
        with self.assertRaises(ValueError):
            anon_store.put_progression_state("client_123", [], self.path)


if __name__ == "__main__":
    unittest.main()
