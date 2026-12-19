# Browser checks

These open the real app and the admin site in a browser, press the buttons like a person, and print PASS or FAIL for each thing. They use a throw-away database in `/tmp/e2e`, so your own accounts and data are never touched.

**Before the first time:**

```
cd ~/Documents/workout-app && .venv314/bin/python -m pip install playwright pillow && .venv314/bin/python -m playwright install chromium
```

**Each time:** stop the app first (Ctrl+C in its window), because the checks use the same addresses (8000, 8081 and 8082). Build, then run the ones you need:

```
cd ~/Documents/workout-app && (cd apps/web && npx expo export --platform web) && (cd apps/admin && npm run build) && .venv314/bin/python "Browser checks/check.py" del people
```

| Name | What it checks |
| --- | --- |
| `del` | Delete accounts, the appeal with a selfie, Undo |
| `pw` | Password boxes: always empty at the start, hidden again, shown with a tap |
| `ava` | The 3D avatar, saving it, what people under 18 are offered (slow: up to 6 minutes) |
| `alarm` | Staff alerts and the request counts |
| `safe` | Pain reports, safety alerts, feedback |
| `com` | The community and its moderation |
| `sys` | System health and backups |
| `prof` | Profile, pictures |
| `priv` | Password, download my data, delete my account |
| `people` | Other people's profiles, the leaderboard |
| `ann` | Announcements and phone alerts (with a pretend Expo) |
| `admtour` | Photographs every admin page at laptop and phone size into `/tmp/e2e/pages`, and checks the menu. Needs `apps/api/data/demo.sqlite3` (made by `apps/api/make_demo_data.py`) |

`start.py`, `run.py`, `fake_api.py` and `contact.py` are helpers. A check waits for fixed times, so on a slow computer one FAIL can be only that: run it again before you change code.
