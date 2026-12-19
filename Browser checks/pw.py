"""Password boxes: they start empty every time, hide again, and can be shown with a tap (owner, 19 Dec 2026)."""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/tmp/e2e")
import start
n = bad = 0
def ok(c, m):
    global n, bad
    n += 1; bad += not c; print(("PASS " if c else "FAIL ") + m)
exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
env = start.start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"]); errs = []; s = mk("kemi@example.com")
        a = b.new_context(viewport={"width": 1440, "height": 900}).new_page(); a.on("pageerror", lambda e: errs.append(str(e)))
        a.goto("http://127.0.0.1:8082/"); a.wait_for_timeout(1500); a.locator("input").first.wait_for()
        for i in a.locator("input").all():
            t = i.get_attribute("type"); i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        pw = a.locator(".password-box input"); a.get_by_role("button", name="Show password").click(); ok(pw.get_attribute("type") == "text" and pw.input_value() == "StrongPass!1", "admin: a tap shows the password"); a.screenshot(path="/tmp/e2e/pw1.png")
        a.get_by_role("button", name="Hide password").click(); ok(pw.get_attribute("type") == "password", "and hides it again"); a.locator("button[type=submit]").first.click(); a.wait_for_timeout(1500)
        # A sign-in of 20 minutes ago: the next important change asks for the password.
        old = subprocess.run([f"{start.PYTHON}", "-W", "ignore", "-c", "import time, sqlite3, os\nfrom apps.api import main\nprint(main._create_staff_token(sqlite3.connect(os.environ['WORKOUT_APP_DB_PATH']).execute('SELECT id FROM staff').fetchone()[0], int(time.time()) - 1200))"], cwd=start.ROOT, env=env, capture_output=True, text=True).stdout.split()[-1]
        a.evaluate("t => sessionStorage.setItem('grove_admin_token', t)", old); a.goto("http://127.0.0.1:8082/settings"); a.wait_for_timeout(1200)
        box = a.get_by_role("dialog").locator("input"); ask = lambda: (a.get_by_role("switch").first.click(), box.wait_for(), a.wait_for_timeout(200))
        ask(); ok(box.input_value() == "" and box.get_attribute("autocomplete") == "new-password", "the question starts empty, and the browser isn't asked to fill it in")
        box.fill("Half-typed!9"); a.get_by_role("button", name="Show password").click(); a.screenshot(path="/tmp/e2e/pw2.png"); a.get_by_role("button", name="Cancel").click(); a.wait_for_timeout(300)
        ask(); ok(box.input_value() == "" and box.get_attribute("type") == "password", "closed and opened again: empty and hidden")
        box.fill("Wrong!pass1"); a.get_by_role("button", name="Confirm").click(); a.wait_for_timeout(900); ok(box.input_value() == "" and a.get_by_text("That password is incorrect.").count() == 1, "a wrong one is emptied, and it says so")
        a.keyboard.press("Escape"); a.wait_for_timeout(300); ask(); ok(a.get_by_text("That password is incorrect.").count() == 0, "the old message is gone next time")
        box.fill("StrongPass!1"); a.get_by_role("button", name="Confirm").click(); a.wait_for_timeout(1200); ok(a.get_by_role("dialog").count() == 0, "the right one works")
        a.evaluate("sessionStorage.clear()"); a.goto("http://127.0.0.1:8082/login"); a.wait_for_timeout(1000); a.locator("input[type=email]").fill("owner@example.com"); a.locator(".password-box input").fill("Nope!1234"); a.locator("button[type=submit]").click(); a.wait_for_timeout(1200)
        ok(a.locator(".password-box input").input_value() == "", "staff sign-in empties a wrong password")
        # The app
        g = b.new_context(viewport={"width": 390, "height": 844}).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); vb = lambda t: g.get_by_role("button", name=t, exact=True).locator("visible=true").first; fld = lambda t: g.get_by_label(t, exact=True).locator("visible=true").first
        g.add_locator_handler(g.get_by_role("button", name="Later", exact=True).locator("visible=true"), lambda l: l.first.click())
        g.goto("http://localhost:8081"); g.wait_for_timeout(2500); vb("Sign in").click(); g.wait_for_timeout(700); fld("Email address").fill("kemi@example.com"); fld("Password").fill("Nope!1234"); vb("Show password").click(); ok(fld("Password").get_attribute("type") != "password", "app: a tap shows the password")
        vb("Sign in").click(); g.wait_for_timeout(1500); ok(fld("Password").input_value() == "" and fld("Password").get_attribute("type") == "password" and fld("Email address").input_value() == "kemi@example.com", "a wrong one is emptied and hidden, the email stays")
        fld("Password").fill("Typed!123"); g.get_by_text("Forgot password?").locator("visible=true").first.click(); g.wait_for_timeout(800); vb("Back").click(); g.wait_for_timeout(800); ok(fld("Password").input_value() == "", "leaving the page and coming back: empty")
        ans = open("/tmp/e2e/answers.json").read(); g.evaluate("([v,a])=>{localStorage.setItem('@workout_app_auth',v);localStorage.setItem('@workout_app_answers',a)}", [json.dumps({"userId": s["user"]["id"], "accessToken": s["access_token"], "refreshToken": s["refresh_token"], "syncAllowed": True, "user": s["user"]}), ans]); g.reload(); g.wait_for_timeout(3000)
        g.get_by_role("tab", name="Me").locator("visible=true").last.click(); g.wait_for_timeout(700); g.get_by_role("button", name="kemi@example.com", exact=False).or_(g.get_by_text("kemi@example.com")).locator("visible=true").first.click(); g.wait_for_timeout(900); g.get_by_role("button", name="Delete my account").locator("visible=true").first.click(); g.wait_for_timeout(900)
        f = fld("Your password"); ok(f.input_value() == "" and f.get_attribute("autocomplete") == "new-password", "Delete my account asks fresh"); f.fill("Typed!123"); g.get_by_text("Want a copy first? Download my data").locator("visible=true").first.click(); g.wait_for_timeout(900); ok(fld("Your password").input_value() == "", "the next page is empty too"); g.screenshot(path="/tmp/e2e/pw3.png")
        vb("Back").click(); g.wait_for_timeout(900); ok(fld("Your password").input_value() == "", "and so is the one before, after going back")
        g.get_by_label("Type DELETE to confirm").locator("visible=true").first.fill("DELETE"); fld("Your password").fill("Nope!1234"); vb("Delete my account").click(); g.wait_for_timeout(1500); ok(fld("Your password").input_value() == "" and "incorrect" in g.locator("body").inner_text(), "a wrong one is emptied, and it says so")
        ok(not errs, "no page errors " + str(errs[:3])); print(n, "checks", bad, "failed")
finally:
    start.stop()
