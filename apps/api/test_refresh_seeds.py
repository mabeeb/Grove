from contextlib import closing
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from apps.api import accounts, content_store


class RefreshSeedsTest(unittest.TestCase):
    def test_corrected_words_arrive_and_staff_edits_stay(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "c.sqlite3"
            with patch.dict(os.environ, {"WORKOUT_APP_DB_PATH": str(db)}):
                content_store.ensure_seeded(db)
                self.assertEqual(content_store.refresh_seeds(db), 0)
                with closing(accounts.connect(db)) as conn, conn:
                    ids = [r["id"] for r in conn.execute("SELECT id FROM content_lessons ORDER BY id LIMIT 2")]
                    for i, lesson in enumerate(ids):
                        conn.execute("UPDATE content_lessons SET data_json = ?, status = 'published', updated_by = ? WHERE id = ?",
                                     (json.dumps({"id": lesson, "title": "Old words", "review_status": "approved"}), "seed" if i == 0 else "staff_1", lesson))
                self.assertEqual(content_store.refresh_seeds(db), 1)
                with closing(accounts.connect(db)) as conn:
                    rows = [(json.loads(r["data_json"]), r["status"]) for r in conn.execute("SELECT data_json, status FROM content_lessons ORDER BY id LIMIT 2")]
                self.assertNotEqual(rows[0][0]["title"], "Old words")
                self.assertEqual((rows[0][0]["review_status"], rows[0][1]), ("approved", "published"))  # never changes what's approved
                self.assertEqual(rows[1][0]["title"], "Old words")


if __name__ == "__main__":
    unittest.main()
