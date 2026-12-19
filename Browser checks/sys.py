import glob, json, sqlite3, sys, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/tmp/e2e")
import start
n = bad = 0
def ok(c, m):
    global n, bad
    n += 1; bad += not c; print(("PASS " if c else "FAIL ") + m)
exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
env = start.start(); DB = env["WORKOUT_APP_DB_PATH"]; stem = DB.split("/")[-1][:-8]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"]); errs = []
        s = mk("kemi@example.com")
        g = b.new_context(viewport={"width": 390, "height": 844}).new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
        g.goto("http://localhost:8081"); g.wait_for_timeout(2500)
        for _ in range(7):  # saves the server refuses
            r = urllib.request.Request(A + "/v1/user/state", data=b'{"items": 5}', headers={"Content-Type": "application/json", "Authorization": "Bearer " + s["access_token"]}, method="PUT")
            try: urllib.request.urlopen(r)
            except urllib.error.HTTPError as e: assert e.code == 422, e.code
        a = b.new_context(viewport={"width": 1440, "height": 1000}).new_page(); a.on("pageerror", lambda e: errs.append(str(e)))
        a.goto("http://127.0.0.1:8082/"); a.wait_for_timeout(1500); a.locator("input").first.wait_for()
        for i in a.locator("input").all():
            t = i.get_attribute("type"); i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        a.locator("button[type=submit]").first.click(); a.wait_for_timeout(1500)
        a.goto("http://127.0.0.1:8082/"); a.get_by_role("heading", name="Overview").wait_for(); a.wait_for_timeout(1500)
        ok("Check: Sync, Email" in a.locator("main").inner_text(), "Overview says what to check")
        made = glob.glob(f"/tmp/e2e/backups/{stem}-*.sqlite3")
        ok(len(made) == 1, "the server made a backup by itself after starting")
        a.get_by_role("link", name="System health", exact=True).click(); a.wait_for_timeout(1200)
        a.screenshot(path="/tmp/e2e/y1.png", full_page=True); t = a.locator("main").inner_text()
        ok("PUT /v1/user/state: refused 422" in t and "\t7" in t, "the refused saves are listed with how many times")
        ok("1.0.0: 100%" in t, "the app's version is counted")
        ok("Off on this server" in t, "email says it is off")
        ok("kemi" not in t and "/tmp" not in t, "no people and no folder names")
        a.get_by_role("button", name="Back up now").click(); a.get_by_text("Backup made and checked.").wait_for(timeout=5000)
        made = glob.glob(f"/tmp/e2e/backups/{stem}-*.sqlite3")
        ok(len(made) == 2 and "2 now" in a.locator("main").inner_text(), "Back up now makes one more")
        ok(sqlite3.connect(sorted(made)[-1]).execute("SELECT COUNT(*) FROM users").fetchone()[0] == 1, "the copy holds the account")
        a.set_viewport_size({"width": 800, "height": 1000}); a.wait_for_timeout(300); a.screenshot(path="/tmp/e2e/y2.png", full_page=True)
        ok(not errs, "no page errors " + str(errs[:3])); print(n, "checks", bad, "failed")
finally:
    start.stop()
