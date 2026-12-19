import os
import tempfile
import time
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from apps.api import accounts, admin, main as api_main


class TestAdminShell(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.temp.name) / "admin_test.sqlite3"
        self.prev_db = os.environ.get("WORKOUT_APP_DB_PATH")
        self.prev_dev_codes = os.environ.get("WORKOUT_APP_DEV_CODES")
        os.environ["WORKOUT_APP_DB_PATH"] = str(self.db_path)
        os.environ["WORKOUT_APP_DEV_CODES"] = "true"
        self.prev_email = os.environ.get("GROVE_EMAIL_ENABLED")
        os.environ["GROVE_EMAIL_ENABLED"] = "0"
        accounts.init_db(self.db_path)
        self.client = TestClient(api_main.app, client=("127.0.0.1", 50000))

    def tearDown(self):
        if self.prev_db is None:
            os.environ.pop("WORKOUT_APP_DB_PATH", None)
        else:
            os.environ["WORKOUT_APP_DB_PATH"] = self.prev_db
        if self.prev_dev_codes is None:
            os.environ.pop("WORKOUT_APP_DEV_CODES", None)
        else:
            os.environ["WORKOUT_APP_DEV_CODES"] = self.prev_dev_codes
        if self.prev_email is None:
            os.environ.pop("GROVE_EMAIL_ENABLED", None)
        else:
            os.environ["GROVE_EMAIL_ENABLED"] = self.prev_email
        self.temp.cleanup()

    def _headers(self, token: str) -> dict:
        return {"Authorization": f"Bearer {token}"}

    def test_bootstrap_2step_signin_roles_reauth_and_audit_log(self):
        st = self.client.get("/v1/admin/auth/status").json()
        self.assertTrue(st["needs_bootstrap"])

        boot = self.client.post(
            "/v1/admin/auth/bootstrap",
            json={"email": "owner@example.com", "name": "Owner", "password": "StrongPass!1"},
        )
        self.assertEqual(boot.status_code, 200)
        owner_id = boot.json()["staff"]["id"]
        self.assertIn("superadmin.grant", boot.json()["staff"]["permissions"])

        boot2 = self.client.post(
            "/v1/admin/auth/bootstrap",
            json={"email": "other@example.com", "name": "Other", "password": "StrongPass!1"},
        )
        self.assertEqual(boot2.status_code, 409)

        login1 = self.client.post(
            "/v1/admin/auth/login",
            json={"email": "owner@example.com", "password": "StrongPass!1"},
        )
        self.assertEqual(login1.status_code, 200)
        self.assertEqual(login1.json()["status"], "code_required")
        code = login1.json()["dev_code"]
        self.assertEqual(len(code), 6)

        verify = self.client.post(
            "/v1/admin/auth/verify",
            json={"email": "owner@example.com", "code": code},
        )
        self.assertEqual(verify.status_code, 200)
        owner_token = verify.json()["access_token"]

        role_res = self.client.post(
            "/v1/admin/roles",
            headers=self._headers(owner_token),
            json={
                "name": "Lagos reviewer",
                "description": "Can review and pause content",
                "permissions": ["content.publish", "content.pause"],
            },
        )
        self.assertEqual(role_res.status_code, 200)
        custom_role_id = role_res.json()["role"]["id"]

        inv = self.client.post(
            "/v1/admin/team/invite",
            headers=self._headers(owner_token),
            json={"email": "editor@example.com", "name": "Ada Editor", "role_ids": ["content_editor"]},
        )
        self.assertEqual(inv.status_code, 200)
        invite_token = inv.json()["invite"]["invite_token"]

        acc = self.client.post(
            "/v1/admin/team/accept-invite",
            json={"token": invite_token, "password": "EditorPass!1"},
        )
        self.assertEqual(acc.status_code, 200)
        editor_token = acc.json()["access_token"]
        editor_id = acc.json()["staff"]["id"]

        self.assertEqual(self.client.get("/v1/admin/team", headers=self._headers(editor_token)).status_code, 403)
        self.assertEqual(self.client.get("/v1/admin/audit", headers=self._headers(editor_token)).status_code, 403)
        self.assertEqual(
            self.client.post(
                "/v1/admin/roles",
                headers=self._headers(editor_token),
                json={"name": "Hack", "permissions": ["insights.view"]},
            ).status_code,
            403,
        )

        rem_last = self.client.put(
            f"/v1/admin/team/{owner_id}/roles",
            headers=self._headers(owner_token),
            json={"role_ids": ["viewer"]},
        )
        self.assertEqual(rem_last.status_code, 400)
        self.assertEqual(rem_last.json()["detail"]["code"], "last_super_admin")

        stale_token = api_main._create_staff_token(owner_id, auth_at=int(time.time()) - 1000)
        stale_try = self.client.put(
            f"/v1/admin/team/{editor_id}/roles",
            headers=self._headers(stale_token),
            json={"role_ids": ["content_editor", custom_role_id]},
        )
        self.assertEqual(stale_try.status_code, 403)
        self.assertEqual(stale_try.json()["detail"]["code"], "reauth_required")

        confirmed_try = self.client.put(
            f"/v1/admin/team/{editor_id}/roles",
            headers=self._headers(stale_token),
            json={"role_ids": ["content_editor", custom_role_id], "confirm_password": "StrongPass!1"},
        )
        self.assertEqual(confirmed_try.status_code, 200)
        self.assertIn("content.publish", confirmed_try.json()["member"]["permissions"])

        audit_res = self.client.get("/v1/admin/audit", headers=self._headers(owner_token))
        self.assertEqual(audit_res.status_code, 200)
        actions = [e["action"] for e in audit_res.json()["entries"]]
        for expected_action in (
            "super_admin_bootstrapped",
            "staff_signed_in",
            "custom_role_created",
            "staff_invited",
            "staff_invite_accepted",
            "staff_roles_updated",
        ):
            self.assertIn(expected_action, actions)


if __name__ == "__main__":
    unittest.main()
