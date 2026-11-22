import unittest
from apps.api import main as api_main


class TestCorsConfiguration(unittest.TestCase):
    def test_defaults_to_loopback_origins(self):
        origins = api_main._parse_allowed_origins(None)
        self.assertIn("http://localhost:8081", origins)
        self.assertIn("http://127.0.0.1:8081", origins)
        self.assertNotIn("*", origins)

    def test_parses_lan_origins_and_strips_wildcard(self):
        origins = api_main._parse_allowed_origins(
            "http://192.168.1.42:8081/, http://localhost:8081, *"
        )
        self.assertEqual(origins, ["http://192.168.1.42:8081", "http://localhost:8081"])
        self.assertNotIn("*", origins)

    def test_cors_middleware_disables_credentials_and_wildcards(self):
        cors_mw = [m for m in api_main.app.user_middleware if m.cls.__name__ == "CORSMiddleware"]
        self.assertEqual(len(cors_mw), 1)
        self.assertFalse(cors_mw[0].kwargs.get("allow_credentials"))
        self.assertNotIn("*", cors_mw[0].kwargs.get("allow_origins", []))


if __name__ == "__main__":
    unittest.main()
