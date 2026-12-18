import base64
from io import BytesIO
import json
import os
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient
from PIL import Image

from apps.api import accounts, announcements, main, profiles

ROOT = Path(__file__).resolve().parents[2]
TEEN = (datetime.now(timezone.utc) - timedelta(days=15 * 366)).date().isoformat()


def picture(size=(900, 600), kind="JPEG", color=(200, 30, 30), **extra):
    out = BytesIO()
    Image.new("RGB", size, color).save(out, kind, **extra)
    return base64.b64encode(out.getvalue()).decode()


class ProfilesTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "p.sqlite3"
        self.pictures = Path(self.tmp.name) / "pictures"
        names = ("WORKOUT_APP_DB_PATH", "WORKOUT_APP_PROFILE_PICTURES_DIR")
        self.env = {k: os.environ.get(k) for k in names}
        os.environ.update(WORKOUT_APP_DB_PATH=str(self.db), WORKOUT_APP_PROFILE_PICTURES_DIR=str(self.pictures))
        main.limiter.reset()
        self.client = TestClient(main.app)

    def tearDown(self):
        for key, value in self.env.items():
            os.environ.pop(key, None) if value is None else os.environ.__setitem__(key, value)
        self.tmp.cleanup()

    def person(self, email="a@example.com", born="1995-05-10", sync=True):
        uid = accounts.create_google_user(email, "Ada", born, sync, db_path=self.db)["id"]
        return uid, {"Authorization": f"Bearer {main.create_access_token({'sub': uid, 'age': 31, 'tv': 0})}"}

    def test_saving_and_clearing_where_someone_lives(self):
        uid, me = self.person()
        first = self.client.get("/v1/profile", headers=me).json()
        self.assertEqual((first["nickname"], first["country"], first["state"], first["photo"]), ("Ada", None, None, None))
        saved = self.client.put("/v1/profile", headers=me, json={"nickname": "  Ada  B ", "country": "NG", "state": "Lagos"}).json()
        self.assertEqual((saved["nickname"], saved["country"], saved["state"]), ("Ada B", "NG", "Lagos"))
        self.assertEqual(accounts.get_user(uid, self.db)["nickname"], "Ada B")
        cleared = self.client.put("/v1/profile", headers=me, json={"nickname": "Ada"}).json()
        self.assertEqual((cleared["country"], cleared["state"]), (None, None))

    def test_wrong_values(self):
        _, me = self.person()
        for body in ({"nickname": " "}, {"nickname": "x" * 61}, {"nickname": "A", "country": "XX"}, {"nickname": "A", "country": "GH", "state": "Lagos"},
                     {"nickname": "A", "state": "Lagos"}, {"nickname": "A", "country": "NG", "state": "Texas"}):
            self.assertEqual(self.client.put("/v1/profile", headers=me, json=body).status_code, 400, body)
        self.assertEqual(self.client.get("/v1/profile").status_code, 401)

    def test_a_picture_is_small_square_and_has_nothing_hidden(self):
        uid, me = self.person()
        exif = Image.Exif()
        exif[0x010F] = "SecretPhone"
        exif.get_ifd(0x8825)[2] = (6.0, 27.0, 14.0)  # GPS latitude
        exif[0x0112] = 6  # taken sideways
        saved = self.client.put("/v1/profile/photo", headers=me, json={"image": "data:image/jpeg;base64," + picture(exif=exif)}).json()
        self.assertIsNotNone(saved["photo"])
        got = self.client.get("/v1/profile/photo", headers=me)
        self.assertEqual((got.headers["content-type"], got.headers["cache-control"]), ("image/jpeg", "private, no-store"))
        with Image.open(BytesIO(got.content)) as image:
            self.assertEqual((image.size, dict(image.getexif())), ((512, 512), {}))
        self.assertNotIn(b"SecretPhone", got.content)
        # A new one replaces it, and the app can tell.
        again = self.client.put("/v1/profile/photo", headers=me, json={"image": picture(kind="PNG")}).json()
        self.assertGreater(again["photo"], saved["photo"])
        self.assertEqual([p.name for p in self.pictures.iterdir()], [f"{uid}.jpg"])
        # Saving the rest of the profile keeps the picture.
        self.assertEqual(self.client.put("/v1/profile", headers=me, json={"nickname": "Ada"}).json()["photo"], again["photo"])
        self.assertIsNone(self.client.delete("/v1/profile/photo", headers=me).json()["photo"])
        self.assertEqual((self.client.get("/v1/profile/photo", headers=me).status_code, list(self.pictures.iterdir())), (404, []))

    def test_only_the_person_gets_their_picture(self):
        _, ada = self.person()
        _, bisi = self.person("b@example.com")
        self.client.put("/v1/profile/photo", headers=ada, json={"image": picture()})
        self.assertEqual([self.client.get("/v1/profile/photo", headers=h).status_code for h in (ada, bisi, {})], [200, 404, 401])

    def test_not_a_picture(self):
        _, me = self.person()
        svg = base64.b64encode(b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>").decode()
        for bad in ("", "hello", svg, picture()[:200], picture(kind="BMP")):
            self.assertEqual(self.client.put("/v1/profile/photo", headers=me, json={"image": bad}).status_code, 400)
        self.assertEqual(self.client.put("/v1/profile/photo", headers=me, json={"image": "A" * (12 * 1024 * 1024)}).status_code, 413)
        self.assertEqual(self.client.put("/v1/profile/photo", headers=me, json={"image": picture((9000, 9000), "PNG")}).status_code, 413)
        self.assertFalse(self.pictures.exists())

    def test_teens(self):
        _, teen = self.person(born=TEEN)
        seen = self.client.get("/v1/profile", headers=teen).json()
        self.assertEqual((seen["can_have_photo"], seen["can_save_place"]), (False, True))
        self.assertEqual(self.client.put("/v1/profile/photo", headers=teen, json={"image": picture()}).status_code, 403)
        _, no_sync = self.person("c@example.com", TEEN, sync=False)
        self.assertEqual(self.client.put("/v1/profile", headers=no_sync, json={"nickname": "Zee", "country": "NG", "state": "Kano"}).status_code, 403)
        self.assertEqual(self.client.put("/v1/profile", headers=no_sync, json={"nickname": "Zee"}).json()["nickname"], "Zee")

    def test_an_announcement_for_one_state(self):
        (lagos, me), (kano, other) = self.person(), self.person("b@example.com")
        self.client.put("/v1/profile", headers=me, json={"nickname": "A", "country": "NG", "state": "Lagos"})
        self.client.put("/v1/profile", headers=other, json={"nickname": "B", "country": "NG", "state": "Kano"})
        announcements.create("Walk", "Meet at the park.", "state:Lagos", False, None, {"id": "s", "email": "s@example.com"}, db_path=self.db)
        self.assertEqual([len(announcements.for_person(u, self.db)["cards"]) for u in (lagos, kano)], [1, 0])
        with self.assertRaises(announcements.AnnouncementError):
            announcements.create("Walk", "x", "state:Texas", False, None, {"id": "s", "email": "s"}, db_path=self.db)

    def test_the_three_lists_of_states_are_the_same(self):
        lists = [json.loads((ROOT / p).read_text()) for p in ("apps/api/nigeria_states.json", "apps/web/data/nigeriaStates.json", "apps/admin/src/nigeria-states.json")]
        self.assertEqual((lists[0], lists[0], len(set(lists[0]))), (lists[1], lists[2], 37))


if __name__ == "__main__":
    unittest.main()
