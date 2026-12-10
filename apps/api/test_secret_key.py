"""The key that signs sign-in tokens (main.load_secret_key)."""
import os
import stat
import tempfile
import unittest
from pathlib import Path

from apps.api.main import load_secret_key


class SecretKeyTests(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.key_file = Path(self._tmp.name) / "secret.key"

    def tearDown(self):
        self._tmp.cleanup()

    def test_environment_key_wins_and_no_file_is_made(self):
        key = load_secret_key("development", "  " + "e" * 40 + " ", self.key_file)
        self.assertEqual(key, "e" * 40)
        self.assertFalse(self.key_file.exists())

    def test_production_never_uses_or_makes_a_key_file(self):
        self.key_file.write_text("f" * 64)
        self.assertEqual(load_secret_key("production", None, self.key_file), "")
        self.assertEqual(load_secret_key("production", "", Path(self._tmp.name) / "other.key"), "")
        self.assertFalse((Path(self._tmp.name) / "other.key").exists())

    def test_laptop_makes_one_random_key_and_keeps_it(self):
        first = load_secret_key("development", None, self.key_file)
        self.assertEqual(len(first), 64)
        int(first, 16)  # hex
        self.assertEqual(load_secret_key("development", None, self.key_file), first)
        self.assertEqual(self.key_file.read_text().strip(), first)
        other_laptop = load_secret_key("development", None, Path(self._tmp.name) / "b" / "secret.key")
        self.assertNotEqual(other_laptop, first)
        # No temporary files are left behind.
        self.assertEqual(sorted(p.name for p in Path(self._tmp.name).iterdir()), ["b", "secret.key"])

    @unittest.skipUnless(os.name == "posix", "file modes are Linux and Mac only")
    def test_key_file_is_readable_by_its_owner_only(self):
        load_secret_key("development", None, self.key_file)
        self.assertEqual(stat.S_IMODE(self.key_file.stat().st_mode), 0o600)
        os.chmod(self.key_file, 0o644)
        load_secret_key("development", None, self.key_file)
        self.assertEqual(stat.S_IMODE(self.key_file.stat().st_mode), 0o600)

    def test_a_short_or_broken_key_file_is_replaced(self):
        self.key_file.write_text("short")
        key = load_secret_key("development", None, self.key_file)
        self.assertEqual(len(key), 64)
        self.assertEqual(self.key_file.read_text().strip(), key)
        self.key_file.write_bytes(b"\xff\xfe not text")
        self.assertNotEqual(load_secret_key("development", None, self.key_file), key)


if __name__ == "__main__":
    unittest.main()
