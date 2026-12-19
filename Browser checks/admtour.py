"""Photographs every admin page. Usage: admtour.py <prefix> [build]"""
import json, os, shutil, sqlite3, subprocess, sys, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
pre = sys.argv[1]; R = "/home/claude/wa"; stamp = str(int(time.time())); DB = f"/tmp/e2e/run-{stamp}.sqlite3"; OUT = f"/tmp/e2e/{pre}"; os.makedirs(OUT, exist_ok=True)
shutil.copy(f"{R}/apps/api/data/demo.sqlite3", DB)
env = {**os.environ, "WORKOUT_APP_DB_PATH": DB, "WORKOUT_APP_PROFILE_PICTURES_DIR": f"/tmp/e2e/pictures-{stamp}", "WORKOUT_APP_PHOTOS_DIR": f"/tmp/e2e/photos-{stamp}", "WORKOUT_APP_SECRET_KEY_FILE": "/tmp/e2e/secret.key", "WORKOUT_APP_DEV_CODES": "true", "WORKOUT_APP_ENV": "development", "GROVE_EMAIL_ENABLED": "0", "NO_PROXY": "127.0.0.1,localhost"}
_srv = subprocess.Popen([f"{R}/.venv/bin/python", "-m", "uvicorn", "apps.api.main:app", "--port", "8000"], cwd=R, env=env, stdout=open("/tmp/e2e/adm.log", "w"), stderr=subprocess.STDOUT)
web = subprocess.Popen(["npx", "vite", "preview", "--port", "8082", "--host", "127.0.0.1"], cwd=f"{R}/apps/admin", stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
PAGES = ["insights/overview", "insights/people", "insights/training", "insights/leaderboard", "content/exercises", "content/exercises/new", "content/lessons", "content/lessons/new", "content/tips", "content/media", "requests", "community", "accounts", "announcements", "safety", "settings", "system", "team", "roles", "roles/new", "audit", "profile"]
bad = []
try:
    time.sleep(7); s = mk("kemi@example.com")
    print("recovery", api("/v1/auth/recovery-request", {"old_email": "kemi@example.com", "new_email": "kemi2@example.com", "nickname": "Kemi", "details": "Joined in December, last workout Friday"})[0])
    con = sqlite3.connect(DB); now = int(time.time())
    con.execute("INSERT INTO feedback (id,kind,rating,text,created_at,platform,app_version) VALUES ('f1','idea',4,'Please add more workouts for small rooms.',?,'ios','1.0.0')", (now - 4000,)); con.commit()
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"])
        cx = b.new_context(viewport={"width": 1440, "height": 900}); g = cx.new_page(); seen = []; g.on("request", lambda r: seen.append(r.url)); g.on("pageerror", lambda e: bad.append(str(e))); g.on("console", lambda m: m.type == "error" and bad.append(m.text[:160]))
        g.goto("http://127.0.0.1:8082/"); g.wait_for_timeout(1800); g.screenshot(path=f"{OUT}/00-first.png")
        for i in g.locator("input").all():
            t = i.get_attribute("type"); i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        g.locator("button[type=submit]").first.click(); g.wait_for_timeout(1500)
        for w, h in ((1440, 900), (390, 844)):
            g.set_viewport_size({"width": w, "height": h})
            for n, path in enumerate(PAGES, 1):
                g.goto(f"http://127.0.0.1:8082/{path}"); g.wait_for_timeout(1100)
                wide = g.evaluate("document.documentElement.scrollWidth"); wide > w and bad.append(f"{path} is {wide} wide at {w}")
                g.screenshot(path=f"{OUT}/{w}-{n:02d}-{path.replace('/', '-')}.png", full_page=True)
        n = [0, 0]
        def ok(c, m): n[0] += 1; n[1] += not c; print(("PASS " if c else "FAIL ") + m)
        g.goto("http://127.0.0.1:8082/insights/overview"); g.wait_for_timeout(1200)
        link = g.get_by_role("link", name="Requests"); side = g.locator(".sidebar")
        ok(not side.is_visible() and g.locator("nav a:visible").count() == 0, "on a phone the menu is put away")
        g.get_by_role("button", name="Menu", exact=False).first.click(); g.wait_for_timeout(500); ok(side.is_visible() and g.evaluate("document.activeElement.getAttribute('aria-label')") == "Close menu", "Menu opens it, and the keyboard goes there"); g.screenshot(path=f"{OUT}/menu.png")
        ok(g.evaluate("document.querySelector('.main-area').inert") is True, "the page behind can't be used meanwhile")
        g.keyboard.press("Escape"); g.wait_for_timeout(500); ok(not side.is_visible(), "Escape closes it")
        g.get_by_role("button", name="Menu", exact=False).first.click(); g.wait_for_timeout(400); side.get_by_role("link", name="Requests", exact=False).first.click(); g.wait_for_timeout(900)
        ok("/requests" in g.url and not side.is_visible() and g.evaluate("document.querySelector('.main-area').inert") is False, "choosing a page opens it and closes the menu")
        q = g.get_by_role("button", name="Ask for more").first; q.scroll_into_view_if_needed(); box = q.bounding_box(); g.mouse.move(box["x"] + 20, box["y"] + 15); g.mouse.down(); g.wait_for_timeout(60); ok(g.locator(".ripple").count() == 1, "a press makes a water ring"); g.mouse.move(2, 2); g.mouse.up(); g.wait_for_timeout(1000); ok(g.locator(".ripple").count() == 0, "and it goes away"); g.set_viewport_size({"width": 1440, "height": 900}); g.get_by_role("button", name="Reject").first.click(); g.wait_for_timeout(600); g.screenshot(path=f"{OUT}/reject.png")
        g.set_viewport_size({"width": 1366, "height": 700}); g.goto("http://127.0.0.1:8082/audit"); g.wait_for_timeout(1200); a = g.locator(".nav-link.active").bounding_box(); ok(a["y"] > 0 and a["y"] + a["height"] <= 700, "on a short laptop the chosen page is in sight in the menu"); ok(g.get_by_role("button", name="Menu", exact=False).count() == 0 and g.get_by_role("button", name="Close menu").count() == 0, "no menu button on a laptop"); g.screenshot(path=f"{OUT}/short.png")
        ok(g.evaluate("document.fonts.check('700 20px \"Bricolage Grotesque\"') && [...document.fonts].some(f => f.status === 'loaded' && f.family.includes('Bricolage'))"), "the fonts load from Grove itself")
        ok(not [u for u in seen if "127.0.0.1" not in u and not u.startswith(("data:", "blob:"))], "nothing is asked from anywhere else"); print(n[0], "checks", n[1], "failed")
        g2 = b.new_context(viewport={"width": 1440, "height": 900}).new_page(); g2.goto("http://127.0.0.1:8082/login"); g2.wait_for_timeout(1500); g2.screenshot(path=f"{OUT}/00-login.png"); g2.set_viewport_size({"width": 390, "height": 844}); g2.wait_for_timeout(300); g2.screenshot(path=f"{OUT}/00-login-390.png")
finally:
    _srv.terminate(); web.terminate()
print(len(bad), "problems"); [print(" -", x) for x in dict.fromkeys(bad)]
