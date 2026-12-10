import asyncio
import base64
import os
from pathlib import Path
import tempfile
import unittest

from fastapi import HTTPException
from starlette.requests import Request

from apps.api import accounts, main as api_main, photos_store


TINY_PNG = base64.b64encode(
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc``\x00\x00\x00\x02\x00\x01H\xaf\xa4q"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
).decode("ascii")

TINY_JPEG = base64.b64encode(
    b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9"
).decode("ascii")


def _dummy_request() -> Request:
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/v1/photos",
        "headers": [],
        "client": ("127.0.0.1", 12345),
    }
    return Request(scope)


class PrivatePhotosApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp.name) / "test.sqlite3"
        self.photos_dir = Path(self.tmp.name) / "photos"
        self._old_db = os.environ.get("WORKOUT_APP_DB_PATH")
        self._old_photos = os.environ.get("WORKOUT_APP_PHOTOS_DIR")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        os.environ["WORKOUT_APP_PHOTOS_DIR"] = str(self.photos_dir)

    def tearDown(self) -> None:
        if self._old_db is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self._old_db
        if self._old_photos is None:
            os.environ.pop("WORKOUT_APP_PHOTOS_DIR", None)
        else:
            os.environ["WORKOUT_APP_PHOTOS_DIR"] = self._old_photos
        self.tmp.cleanup()

    def _create_verified_user(self, email: str, dob: str, nickname: str = "User") -> dict:
        user, _ = accounts.register_user(email, "Strong-Pass123", nickname, dob, db_path=self.db_path)
        with accounts.connect(self.db_path) as conn:
            conn.execute("UPDATE users SET verified = 1 WHERE id = ?", (user["id"],))
            conn.commit()
        logged = accounts.login(email, "Strong-Pass123", db_path=self.db_path)
        auth = api_main._auth_token_response(logged)
        payload = api_main.verify_token(auth["access_token"])
        self.assertIsNotNone(payload)
        return payload

    def test_requires_authentication(self) -> None:
        with self.assertRaises(HTTPException) as ctx:
            asyncio.run(api_main.get_current_user(None))
        self.assertEqual(ctx.exception.status_code, 401)

    def test_blocks_under_18_users(self) -> None:
        teen_payload = self._create_verified_user("teen@example.com", "2010-05-10", "Teen")
        req = _dummy_request()

        with self.assertRaises(HTTPException) as ctx_list:
            api_main.list_user_photos(req, user=teen_payload)
        self.assertEqual(ctx_list.exception.status_code, 403)
        self.assertEqual(ctx_list.exception.detail["code"], "adults_only")

        with self.assertRaises(HTTPException) as ctx_up:
            api_main.upload_user_photo_album(
                api_main.PhotoAlbumUploadRequest(
                    date="2026-12-02",
                    photos={"front": TINY_JPEG, "left": TINY_JPEG, "right": TINY_JPEG},
                ),
                req,
                user=teen_payload,
            )
        self.assertEqual(ctx_up.exception.status_code, 403)
        self.assertEqual(ctx_up.exception.detail["code"], "adults_only")

    def test_album_upload_fetch_and_strict_owner_isolation(self) -> None:
        user_a = self._create_verified_user("alice@example.com", "1995-04-12", "Alice")
        user_b = self._create_verified_user("bob@example.com", "1992-08-20", "Bob")
        req = _dummy_request()

        # Incomplete album rejected
        with self.assertRaises(HTTPException) as ctx_inc:
            api_main.upload_user_photo_album(
                api_main.PhotoAlbumUploadRequest(
                    date="2026-12-02",
                    photos={"front": TINY_JPEG, "left": TINY_PNG},
                ),
                req,
                user=user_a,
            )
        self.assertEqual(ctx_inc.exception.status_code, 400)
        self.assertEqual(ctx_inc.exception.detail["code"], "incomplete_album")

        # Invalid image bytes rejected
        with self.assertRaises(HTTPException) as ctx_img:
            api_main.upload_user_photo_album(
                api_main.PhotoAlbumUploadRequest(
                    date="2026-12-02",
                    photos={
                        "front": base64.b64encode(b"not-an-image").decode("ascii"),
                        "left": TINY_JPEG,
                        "right": TINY_PNG,
                    },
                ),
                req,
                user=user_a,
            )
        self.assertEqual(ctx_img.exception.status_code, 400)
        self.assertEqual(ctx_img.exception.detail["code"], "invalid_image")

        # Complete 3-photo album succeeds
        saved_resp = api_main.upload_user_photo_album(
            api_main.PhotoAlbumUploadRequest(
                date="2026-12-02",
                photos={
                    "front": f"data:image/jpeg;base64,{TINY_JPEG}",
                    "left": TINY_PNG,
                    "right": TINY_JPEG,
                },
            ),
            req,
            user=user_a,
        )
        self.assertEqual(saved_resp["status"], "saved")
        saved = saved_resp["photos"]
        self.assertEqual([p["view"] for p in saved], ["front", "left", "right"])
        front_id = saved[0]["id"]
        left_id = saved[1]["id"]

        # Owner A can list and stream file
        listed_a = api_main.list_user_photos(req, user=user_a)
        self.assertEqual(len(listed_a["photos"]), 3)

        file_resp = api_main.download_user_photo_file(left_id, req, user=user_a)
        self.assertEqual(file_resp.media_type, "image/png")
        self.assertEqual(file_resp.headers.get("cache-control"), "private, no-store")
        self.assertEqual(file_resp.body, base64.b64decode(TINY_PNG))

        # User B sees nothing and gets 404 on User A's file and delete endpoints
        listed_b = api_main.list_user_photos(req, user=user_b)
        self.assertEqual(listed_b["photos"], [])

        with self.assertRaises(HTTPException) as ctx_b_file:
            api_main.download_user_photo_file(front_id, req, user=user_b)
        self.assertEqual(ctx_b_file.exception.status_code, 404)

        with self.assertRaises(HTTPException) as ctx_b_del:
            api_main.delete_user_photo(front_id, req, user=user_b)
        self.assertEqual(ctx_b_del.exception.status_code, 404)

        # Owner A deletes one photo, then deletes all remaining photos
        del_one = api_main.delete_user_photo(front_id, req, user=user_a)
        self.assertEqual(del_one["status"], "deleted")

        with self.assertRaises(HTTPException) as ctx_gone:
            api_main.download_user_photo_file(front_id, req, user=user_a)
        self.assertEqual(ctx_gone.exception.status_code, 404)

        del_all = api_main.delete_all_user_photos(req, user=user_a)
        self.assertEqual(del_all["deleted_count"], 2)
        self.assertEqual(api_main.list_user_photos(req, user=user_a)["photos"], [])
        self.assertFalse((self.photos_dir / user_a["sub"]).exists())

    def test_cors_allows_delete(self) -> None:
        cors_mw = [m for m in api_main.app.user_middleware if m.cls.__name__ == "CORSMiddleware"]
        self.assertEqual(len(cors_mw), 1)
        self.assertIn("DELETE", cors_mw[0].kwargs.get("allow_methods", []))


if __name__ == "__main__":
    unittest.main()
