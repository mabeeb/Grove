import json, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/tmp/e2e")
import start
n = bad = 0
def ok(c, m):
    global n, bad
    n += 1; bad += not c; print(("PASS " if c else "FAIL ") + m)
exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
start.start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"], channel="chromium"); errs = []; dialogs = []
        cx = b.new_context(viewport={"width": 1440, "height": 1000}); cx.grant_permissions(["notifications"], origin="http://127.0.0.1:8082")
        a = cx.new_page(); a.on("pageerror", lambda e: errs.append(str(e))); a.on("console", lambda m: errs.append(m.text) if "Content Security Policy" in m.text else None); a.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))
        a.goto("http://127.0.0.1:8082/"); a.wait_for_timeout(1500); a.locator("input").first.wait_for()
        for i in a.locator("input").all():
            t = i.get_attribute("type"); i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        a.locator("button[type=submit]").first.click(); a.wait_for_timeout(1500); a.goto("http://127.0.0.1:8082/"); a.get_by_role("heading", name="Overview").wait_for(); a.wait_for_timeout(1200)
        ok(a.get_by_role("button", name="Turn on alerts", exact=True).count() == 1, "the site offers to turn alerts on"); ok(a.locator(".nav-count").count() == 0, "nothing waits yet")
        s = mk("kemi@example.com")
        st, _ = api("/v1/auth/recovery-request", {"old_email": "kemi@example.com", "new_email": "kemi2@example.com", "nickname": "Kemi", "details": "Joined in December, last workout Friday"}); print("recovery", st)
        a.reload(); a.wait_for_timeout(1500); ok(a.locator(".nav-count").first.inner_text() == "1" and a.title() == "(1) Grove Admin", "the menu and the tab show 1 waiting"); a.screenshot(path="/tmp/e2e/al1.png")
        a.get_by_role("button", name="Turn on alerts", exact=True).click(); a.wait_for_timeout(4000); msg = a.get_by_role("region", name="Turn on alerts"); print("turn on:", msg.inner_text() if msg.count() else "done")
        a.get_by_role("link", name="My admin profile").click(); a.wait_for_timeout(1000); a.screenshot(path="/tmp/e2e/al2.png")
        # a push arrives (the browser's own test door, since Google's service can't be reached from here)
        a.evaluate("navigator.serviceWorker.register('/alerts-sw.js',{scope:'/'}).then(()=>navigator.serviceWorker.ready)"); cd = cx.new_cdp_session(a); regs = []
        cd.on("ServiceWorker.workerRegistrationUpdated", lambda e: regs.extend(e["registrations"])); cd.send("ServiceWorker.enable"); a.wait_for_timeout(800)
        def push(data): cd.send("ServiceWorker.deliverPushMessage", {"origin": "http://127.0.0.1:8082", "registrationId": regs[-1]["registrationId"], "data": data}); a.wait_for_timeout(900); return a.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>({title:n.title,body:n.body,keep:n.requireInteraction,icon:n.icon,page:n.data.page})))")
        shown = push(json.dumps({"title": "New request", "body": "1 account recovery.", "page": "/requests"})); print(shown)
        ok(len(shown) == 1 and shown[0]["title"] == "New request" and shown[0]["keep"] and "localhost" not in json.dumps({k: shown[0][k] for k in ("title", "body")}), "it shows as a normal notification that stays until it is seen")
        shown = push(json.dumps({"title": "1 request is still waiting", "body": "1 account recovery.", "page": "//evil.com"})); ok(len(shown) == 1 and shown[0]["title"].startswith("1 request") and shown[0]["page"] == "/requests", "a reminder replaces the last one, and only opens our own pages")
        shown = push("not json"); ok(shown[0]["title"] == "Grove needs you", "a broken message still shows something")
        a.get_by_role("link", name="Settings", exact=True).click(); a.wait_for_timeout(900); a.get_by_label("Remind staff every").select_option("30"); a.wait_for_timeout(900)
        ok("The time between reminders is saved." in a.locator("main").inner_text() and a.get_by_label("Remind staff every").input_value() == "30", "the time between reminders can be changed"); a.screenshot(path="/tmp/e2e/al3.png", full_page=True)
        a.get_by_role("link", name="Exercises", exact=True).click(); a.wait_for_timeout(1500); x = a.get_by_role("button", name="Safety pause"); print("pause buttons", x.count())
        if x.count():
            x.first.click(); a.wait_for_timeout(400); a.screenshot(path="/tmp/e2e/al4.png"); ok(a.get_by_role("dialog").count() == 1 and a.get_by_role("button", name="Pause", exact=True).is_disabled(), "the reason is asked inside the page"); a.get_by_role("button", name="Cancel").click()
        ok(not dialogs, f"no browser pop-ups {dialogs}"); ok(not errs, f"no page errors {errs[:3]}"); print(n, "checks", bad, "failed")
finally:
    start.stop()
