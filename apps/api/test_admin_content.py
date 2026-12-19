from io import BytesIO
import os
import tempfile
import unittest
from pathlib import Path

from PIL import Image
from fastapi.testclient import TestClient

from apps.api import accounts, admin, main as api_main


class TestAdminContent(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp.name) / "content_test.sqlite3"
        self.media_path = Path(self.temp.name) / "media"
        self.prev_db = os.environ.get("WORKOUT_APP_DB_PATH")
        self.prev_media = os.environ.get("WORKOUT_APP_MEDIA_DIR")
        self.prev_email = os.environ.get("GROVE_EMAIL_ENABLED")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        os.environ["WORKOUT_APP_MEDIA_DIR"] = str(self.media_path)
        os.environ["GROVE_EMAIL_ENABLED"] = "0"
        accounts.init_db(self.db_path)
        self.client = TestClient(api_main.app)

        owner = admin.bootstrap_super_admin("owner@example.com", "Owner", "StrongPass!1", db_path=self.db_path)
        self.owner_token = api_main._create_staff_token(owner["id"])

        inv = admin.invite_staff(
            email="editor@example.com",
            name="Editor",
            role_ids=["content_editor"],
            actor=owner,
            db_path=self.db_path,
        )
        ed = admin.accept_staff_invite(token=inv["invite_token"], password="EditorPass!1", db_path=self.db_path)
        self.editor_token = api_main._create_staff_token(ed["id"])

    def tearDown(self):
        if self.prev_db is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self.prev_db
        if self.prev_media is None:
            os.environ.pop("WORKOUT_APP_MEDIA_DIR", None)
        else:
            os.environ["WORKOUT_APP_MEDIA_DIR"] = self.prev_media
        if self.prev_email is None:
            os.environ.pop("GROVE_EMAIL_ENABLED", None)
        else:
            os.environ["GROVE_EMAIL_ENABLED"] = self.prev_email
        self.temp.cleanup()

    def _h(self, token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    def test_db_takeover_editor_draft_super_admin_publish_and_safety_pause(self):
        # 1. Initial DB seed powers /v1/content/bundle
        bundle0 = self.client.get("/v1/content/bundle").json()
        base_count = bundle0["exercises_count"]
        self.assertGreater(base_count, 10)
        self.assertIn("lessons", bundle0)
        self.assertIn("tips", bundle0)

        # 2. Broken exercise fails library_tools validation
        bad = self.client.post(
            "/v1/admin/content/exercises",
            headers=self._h(self.editor_token),
            json={"data": {"id": "broken-move", "name": "Broken Move", "primary": []}, "submit_for_review": True},
        )
        self.assertEqual(bad.status_code, 400)
        self.assertEqual(bad.json()["detail"]["code"], "validation_failed")

        # 3. Valid exercise created by editor & submitted for review (not yet in live bundle)
        valid_move = {
            "id": "wall-angel-db-test",
            "name": "Wall Angel DB Test",
            "category": "mobility",
            "roles": ["warmup", "cooldown"],
            "group": "mobility",
            "family": None,
            "rank": None,
            "difficulty": "beginner",
            "primary": ["shoulders", "upper_back"],
            "secondary": {},
            "position": "standing",
            "floor_work": False,
            "balance": "low",
            "balance_supported": None,
            "impact": "low",
            "noise": "quiet",
            "space": "small",
            "equipment": ["wall"],
            "format": "reps",
            "seated_ok": True,
            "seated_version": None,
            "cautions": ["Keep lower back softly pressed toward the wall."],
        }
        created = self.client.post(
            "/v1/admin/content/exercises",
            headers=self._h(self.editor_token),
            json={"data": valid_move, "submit_for_review": True},
        )
        self.assertEqual(created.status_code, 200)
        self.assertEqual(created.json()["exercise"]["status"], "in_review")

        # Editor cannot publish directly
        ed_pub = self.client.post(
            "/v1/admin/content/exercises/wall-angel-db-test/review",
            headers=self._h(self.editor_token),
            json={"decision": "approve"},
        )
        self.assertEqual(ed_pub.status_code, 403)

        # Still hidden from live bundle before super admin approval
        bundle1 = self.client.get("/v1/content/bundle").json()
        self.assertEqual(bundle1["exercises_count"], base_count)

        # 4. Super admin approves & publishes -> appears immediately in /v1/content/bundle
        pub = self.client.post(
            "/v1/admin/content/exercises/wall-angel-db-test/review",
            headers=self._h(self.owner_token),
            json={"decision": "approve", "note": "Looks great"},
        )
        self.assertEqual(pub.status_code, 200)
        self.assertEqual(pub.json()["exercise"]["status"], "published")

        bundle2 = self.client.get("/v1/content/bundle").json()
        self.assertEqual(bundle2["exercises_count"], base_count + 1)
        self.assertTrue(any(e["id"] == "wall-angel-db-test" for e in bundle2["exercises"]))

        # 5. Safety pause immediately removes exercise from live bundle
        paused = self.client.post(
            "/v1/admin/content/exercises/wall-angel-db-test/pause",
            headers=self._h(self.owner_token),
            json={"reason": "Safety review on shoulder angle"},
        )
        self.assertEqual(paused.status_code, 200)
        bundle3 = self.client.get("/v1/content/bundle").json()
        self.assertEqual(bundle3["exercises_count"], base_count)

        # 6. Daily tip created by editor -> approved by super admin -> appears in live bundle
        tip_res = self.client.post(
            "/v1/admin/content/tips",
            headers=self._h(self.editor_token),
            json={
                "data": {"id": "hydrate-lagos", "title": "Hydrate in Lagos heat", "text": "Drink water before and after your session.", "topic": "hydration"},
                "submit_for_review": True,
            },
        )
        self.assertEqual(tip_res.status_code, 200)
        self.client.post(
            "/v1/admin/content/tips/hydrate-lagos/review",
            headers=self._h(self.owner_token),
            json={"decision": "approve"},
        )
        bundle4 = self.client.get("/v1/content/bundle").json()
        self.assertTrue(any(t["id"] == "hydrate-lagos" for t in bundle4["tips"]))

        # 7. Media upload & public retrieval
        out = BytesIO()
        Image.new("RGB", (2, 2), "green").save(out, "PNG")
        png_bytes = out.getvalue()
        up = self.client.post(
            "/v1/admin/content/media",
            headers=self._h(self.editor_token),
            files={"file": ("demo.png", png_bytes, "image/png")},
            data={"alt_text": "Demo pose", "exercise_id": "wall-angel-db-test"},
        )
        self.assertEqual(up.status_code, 200)
        media_url = up.json()["media"]["url"]
        fetched = self.client.get(media_url)
        self.assertEqual(fetched.status_code, 200)
        self.assertTrue(fetched.content.startswith(b"\x89PNG"))


if __name__ == "__main__":
    unittest.main()
