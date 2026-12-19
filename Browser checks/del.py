import json, sys, urllib.request, urllib.error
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
        b = p.chromium.launch(args=["--no-proxy-server", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]); errs = []
        mk("kemi@example.com"); mk("tunde@example.com")
        a = b.new_context(viewport={"width": 1440, "height": 900}).new_page(); a.on("pageerror", lambda e: errs.append(str(e))); a.on("dialog", lambda d: errs.append("browser pop-up"))
        a.goto("http://127.0.0.1:8082/"); a.wait_for_timeout(1500); a.locator("input").first.wait_for()
        for i in a.locator("input").all():
            t = i.get_attribute("type"); i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        a.locator("button[type=submit]").first.click(); a.wait_for_timeout(1500)
        a.goto("http://127.0.0.1:8082/"); a.get_by_role("link", name="Delete accounts").click(); a.get_by_role("heading", name="Delete accounts").wait_for(); a.wait_for_timeout(800)
        ok(a.get_by_text("Nobody.", exact=True).count() == 1, "nobody is waiting at first")
        a.get_by_label("Nickname or whole email address").fill("kemi@example.com"); a.get_by_role("button", name="Search").click(); a.wait_for_timeout(700)
        ok("k***@example.com" in a.locator("main").inner_text() and "kemi@" not in a.locator("main").inner_text(), "the email stays masked")
        a.get_by_role("button", name="Delete Kemi's account").click(); go = a.get_by_role("button", name="Delete account", exact=True)
        ok(go.is_disabled(), "not without a reason and the nickname"); a.get_by_role("button", name="Broke the rules").click(); a.get_by_label("Type the nickname", exact=False).fill("Tunde"); ok(go.is_disabled(), "not with the wrong nickname")
        a.get_by_label("Type the nickname", exact=False).fill("kemi"); a.wait_for_timeout(300); a.screenshot(path="/tmp/e2e/del1.png"); go.click(); a.wait_for_timeout(1000)
        t = a.locator("main").inner_text(); ok("closed and will be erased on" in t and "Being deleted" in t and "by Luke" in t, "it's closed, and listed with who did it"); a.screenshot(path="/tmp/e2e/del2.png")
        g = b.new_context(viewport={"width": 390, "height": 844}).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.goto("http://localhost:8081"); vb = lambda t: g.get_by_role("button", name=t, exact=True).locator("visible=true").first
        def enter():
            vb("Sign in").click(); g.wait_for_timeout(700); g.get_by_label("Email address", exact=True).locator("visible=true").first.fill("kemi@example.com"); g.get_by_label("Password", exact=True).locator("visible=true").first.fill("StrongPass!1"); vb("Sign in").click(); g.wait_for_timeout(1800)
        g.wait_for_timeout(2000); enter(); body = lambda: g.locator("body").inner_text()
        ok("Your account is closed" in body() and "breaks our rules" in body() and not g.evaluate("localStorage.getItem('@workout_app_auth')"), "the person can't sign in, and is told why"); g.screenshot(path="/tmp/e2e/del3.png")
        vb("Send").click(); g.wait_for_timeout(300); ok("Please take a selfie first." in body(), "a selfie is asked for")
        vb("Open the camera").click(); g.wait_for_timeout(2500); g.screenshot(path="/tmp/e2e/ap1.png"); vb("Take the selfie").click(); g.wait_for_timeout(1500); ok(g.get_by_label("Your selfie").locator("visible=true").count() >= 1, "the selfie shows"); vb("Send").click(); g.wait_for_timeout(300); ok("write a little more" in body(), "and a few words")
        g.get_by_label("Why should we open it again?").locator("visible=true").first.fill("I only answered someone who was rude to me. Please look at it again."); g.screenshot(path="/tmp/e2e/ap2.png", full_page=True); vb("Send").click(); g.wait_for_timeout(2500); ok("We have your appeal" in body(), "the appeal is sent"); g.screenshot(path="/tmp/e2e/ap3.png")
        a.reload(); a.wait_for_timeout(1500); t = a.locator("main").inner_text(); ok("Appeal waiting" in t and "rude to me" in t, "staff see what was written"); ok("1" in a.get_by_role("link", name="Delete accounts").inner_text(), "with a number in the menu")
        a.get_by_role("button", name="Show the selfie").click(); a.wait_for_timeout(900); ok(a.get_by_alt_text("Selfie of Kemi").evaluate("i => i.naturalWidth") == 512, "and the selfie, when they ask"); a.screenshot(path="/tmp/e2e/ap4.png", full_page=True)
        a.get_by_role("button", name="Keep it closed").click(); a.wait_for_timeout(900); ok("stays closed" in a.locator("main").inner_text(), "staff can say no")
        g.reload(); g.wait_for_timeout(2000); enter(); ok("it stays closed" in body() and g.get_by_role("button", name="Send", exact=True).locator("visible=true").count() == 0, "the answer is final"); g.screenshot(path="/tmp/e2e/ap5.png")
        a.get_by_role("button", name="Undo", exact=False).click(); a.wait_for_timeout(900); ok("account stays" in a.locator("main").inner_text() and a.get_by_text("Nobody.", exact=True).count() == 1, "Undo keeps the account")
        g.reload(); g.wait_for_timeout(2000); enter(); ok(bool(g.evaluate("localStorage.getItem('@workout_app_auth')")), "and then they can sign in again")
        a.set_viewport_size({"width": 390, "height": 844}); a.wait_for_timeout(400); ok(a.evaluate("document.documentElement.scrollWidth") <= 390, "fits a phone"); a.screenshot(path="/tmp/e2e/del4.png")
        ok(not errs, "no page errors " + str(errs[:3])); print(n, "checks", bad, "failed")
finally:
    start.stop()
