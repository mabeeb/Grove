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

from apps.api import accounts, announcements, desk, leaderboard, main, profiles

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
        self.assertEqual((seen["adult"], seen["can_save"]), (False, True))
        # Anyone with an account can have a picture (owner, 18 Dec 2026), but a teen's is only for them.
        self.assertEqual(self.client.put("/v1/profile/photo", headers=teen, json={"image": picture()}).status_code, 200)
        for extra in ({"bio": "Hi"}, {"height_cm": 150}, {"weight_kg": 50}, {"shown": True}):
            self.assertEqual(self.client.put("/v1/profile", headers=teen, json={"nickname": "T", **extra}).status_code, 403, extra)
        self.assertEqual(self.client.put("/v1/profile/shown", headers=teen, json={"shown": True}).status_code, 403)
        _, no_sync = self.person("c@example.com", TEEN, sync=False)
        self.assertEqual(self.client.put("/v1/profile", headers=no_sync, json={"nickname": "Zee", "country": "NG", "state": "Kano"}).status_code, 403)
        self.assertEqual(self.client.put("/v1/profile/photo", headers=no_sync, json={"image": picture()}).status_code, 403)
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

    # --- bio, height and weight ---

    def test_bio_height_and_weight(self):
        _, me = self.person()
        body = {"nickname": "Ada", "bio": "  I walk  before work. Assess me kindly, classmates! ", "height_cm": 168, "weight_kg": 70.25}
        saved = self.client.put("/v1/profile", headers=me, json=body).json()
        self.assertEqual((saved["bio"], saved["height_cm"], saved["weight_kg"]), ("I walk before work. Assess me kindly, classmates!", 168, 70.2))
        for bad, code in (({"bio": "x" * 151}, "invalid_bio"), ({"bio": "see grove.com"}, "bio_has_contact"), ({"bio": "call 0803 123 4567"}, "bio_has_contact"),
                          ({"bio": "ig: @ada"}, "bio_has_contact"), ({"bio": "you are sh1t"}, "bio_not_allowed"), ({"height_cm": 20}, "invalid_height"),
                          ({"weight_kg": 900}, "invalid_weight")):
            self.assertEqual(self.client.put("/v1/profile", headers=me, json={"nickname": "Ada", **bad}).json()["detail"]["code"], code, bad)

    # --- other people's profiles ---

    def member(self, n, nickname, photo=True, bio="I like walks"):
        uid, me = self.person(f"m{n}@example.com")
        if photo:
            profiles.save_photo(uid, picture(), self.db)
        profiles.save(uid, "Private name", "NG", "Lagos", bio, 168, 70, False, self.db)
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE profiles SET shown = NULL WHERE user_id = ?", (uid,))  # never asked
        leaderboard.join(uid, nickname, "NG", self.db)
        with accounts.connect(self.db) as conn:
            member_id = conn.execute("SELECT member_id FROM leaderboard_members WHERE user_id = ?", (uid,)).fetchone()[0]
        return uid, me, member_id

    def look(self, headers, member_id):
        return self.client.get(f"/v1/leaderboard/people/{member_id}", headers=headers)

    def test_members_see_what_someone_shows_and_nothing_else(self):
        (_, ada, _), (bisi_id, _, bisi) = self.member(1, "Ada_runs"), self.member(2, "Bisi")
        got = self.look(ada, bisi).json()
        self.assertEqual((got["nickname"], got["bio"], got["country"], got["you"]), ("Bisi", "I like walks", "NG", False))
        self.assertEqual(set(got), {"id", "nickname", "bio", "photo", "country", "streak", "joined", "you"})
        for private in ("Private name", "Lagos", "168", "70", "1995", "example.com", bisi_id):
            self.assertNotIn(private, str({k: v for k, v in got.items() if k not in ("id", "photo", "joined")}))
        self.assertEqual(self.client.get(f"/v1/leaderboard/people/{bisi}/photo", headers=ada).status_code, 200)
        profiles.show_to_members(bisi_id, False, self.db)
        hidden = self.look(ada, bisi).json()
        self.assertEqual((hidden["nickname"], hidden["bio"], hidden["photo"]), ("Bisi", None, None))
        self.assertEqual(self.client.get(f"/v1/leaderboard/people/{bisi}/photo", headers=ada).status_code, 404)

    def test_who_cannot_look(self):
        (_, ada, ada_id), (bisi_uid, _, bisi) = self.member(1, "Ada_runs"), self.member(2, "Bisi")
        _, outsider = self.person("o@example.com")
        _, teen = self.person("t@example.com", TEEN)
        self.assertEqual([self.look(h, bisi).status_code for h in (outsider, teen, {})], [403, 403, 401])
        leaderboard.leave(bisi_uid, self.db)
        self.assertEqual(self.look(ada, bisi).status_code, 404)
        self.assertTrue(self.look(ada, ada_id).json()["you"])

    def test_people_who_joined_before_are_asked_first(self):
        (uid, me, member_id), (_, ada, _) = self.member(1, "Old_member"), self.member(2, "Ada_runs")
        with accounts.connect(self.db) as conn:
            conn.execute("UPDATE profiles SET shown = NULL WHERE user_id = ?", (uid,))
        self.assertTrue(leaderboard.membership(uid, self.db)["ask_to_show_profile"])
        self.assertIsNone(self.look(ada, member_id).json()["photo"])
        leaderboard.join(uid, "Old_member2", "NG", self.db)  # only changing the nickname is not a yes
        self.assertIsNone(self.look(ada, member_id).json()["photo"])
        self.client.put("/v1/profile/shown", headers=me, json={"shown": True})
        self.assertFalse(leaderboard.membership(uid, self.db)["ask_to_show_profile"])
        self.assertIsNotNone(self.look(ada, member_id).json()["photo"])

    def test_reporting_a_picture_or_bio(self):
        target_uid, target, target_id = self.member(0, "Target")
        others = [self.member(n, f"Person{chr(64 + n)}") for n in range(1, 5)]
        staff = {"id": "s", "email": "s@example.com"}
        report = lambda who, kind: self.client.post("/v1/leaderboard/reports", headers=who[1], json={"member_id": target_id, "kind": kind}).status_code
        with self.assertRaises(desk.DeskError):  # staff can't look without a report
            desk.reported_picture(target_id, staff, db_path=self.db)
        self.assertEqual((report(others[0], "picture"), report(others[0], "bio"), report(others[0], "bio")), (200, 200, 200))
        self.assertEqual((self.look(others[0][1], target_id).json()["photo"], self.look(others[0][1], target_id).json()["bio"]), (None, None))
        self.assertIsNotNone(self.look(others[3][1], target_id).json()["photo"])
        # Three different people: hidden for everyone until it's checked.
        report(others[1], "picture"), report(others[2], "picture")
        self.assertIsNone(self.look(others[3][1], target_id).json()["photo"])
        listed = desk.profile_reports(self.db)
        self.assertEqual([(r["kind"], r["reports"], r["bio"]) for r in listed], [("picture", 3, None), ("bio", 1, "I like walks")])
        self.assertNotIn(others[0][0], str(listed))
        self.assertTrue(desk.reported_picture(target_id, staff, db_path=self.db).startswith(b"\xff\xd8"))
        # Dismissed: it shows again, but not to the people who reported it.
        desk.decide_profile(target_id, "picture", "dismiss", staff, db_path=self.db)
        self.assertEqual([self.look(others[n][1], target_id).json()["photo"] is None for n in (0, 3)], [True, False])
        with self.assertRaises(desk.DeskError):
            desk.reported_picture(target_id, staff, db_path=self.db)
        # Removed: gone, and the person is told until they add another one.
        desk.decide_profile(target_id, "bio", "remove", staff, db_path=self.db)
        report(others[3], "picture")
        desk.decide_profile(target_id, "picture", "remove", staff, db_path=self.db)
        mine = self.client.get("/v1/profile", headers=target).json()
        self.assertEqual((mine["photo"], mine["bio"], mine["photo_removed"], mine["bio_removed"]), (None, None, True, True))
        profiles.save_photo(target_uid, picture(), self.db)
        profiles.save(target_uid, "T", bio="Hello", db_path=self.db)
        mine = profiles.read(target_uid, self.db)
        self.assertEqual((mine["photo_removed"], mine["bio_removed"]), (False, False))

    def test_only_moderators_handle_reports(self):
        main.app.dependency_overrides[main.get_current_staff] = lambda: {"id": "support", "email": "s@example.com", "permissions": ["users.recover"]}
        self.addCleanup(main.app.dependency_overrides.clear)
        self.assertEqual(self.client.get("/v1/admin/requests/pictures/m_1").status_code, 403)
        self.assertEqual(self.client.post("/v1/admin/requests/profiles", json={"member_id": "m", "kind": "bio", "decision": "remove"}).status_code, 403)
        self.assertIsNone(self.client.get("/v1/admin/requests").json()["profiles"])


if __name__ == "__main__":
    unittest.main()
