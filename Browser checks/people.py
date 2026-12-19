import base64
import json
import sqlite3
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, "/tmp/e2e")
import start

n = bad = 0


def ok(c, m):
    global n, bad
    n += 1
    bad += not c
    print(("PASS " if c else "FAIL ") + m)


exec(open("/tmp/e2e/run.py").read().split("n=0")[0])  # api() and mk()


def put(path, body, tok):
    r = urllib.request.Request(A + path, data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + tok}, method="PUT")
    with urllib.request.urlopen(r) as x:
        return json.load(x)


env = start.start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"])
        errs = []
        ans = json.loads(open("/tmp/e2e/answers.json").read())
        people = {}
        for name in ("kemi", "bisi", "tunde"):
            s = people[name] = mk(f"{name}@example.com")
            api("/v1/leaderboard/membership", {"nickname": name.title() + "_runs", "country": "NG"}, s["access_token"])
        image = base64.b64encode(open("/tmp/e2e/pic.jpg", "rb").read()).decode()
        put("/v1/profile", {"nickname": "Bisi", "country": "NG", "state": "Kano", "bio": "Early morning walks, then jollof.", "height_cm": 171, "weight_kg": 64, "shown": True}, people["bisi"]["access_token"])
        put("/v1/profile/photo", {"image": image}, people["bisi"]["access_token"])
        # Kemi joined before profiles could be opened
        with sqlite3.connect(env["WORKOUT_APP_DB_PATH"]) as conn:
            conn.execute("UPDATE profiles SET shown = NULL WHERE user_id = ?", (people["kemi"]["user"]["id"],))

        def open_as(s):
            g = b.new_context(viewport={"width": 390, "height": 844}).new_page()
            g.on("pageerror", lambda e: errs.append(str(e)))
            g.goto("http://localhost:8081")
            auth = {"userId": s["user"]["id"], "accessToken": s["access_token"], "refreshToken": s["refresh_token"], "syncAllowed": True, "user": s["user"]}
            g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a)}", ["@workout_app_auth", json.dumps(auth), json.dumps(ans)])
            g.reload()
            g.wait_for_timeout(3500)
            x = g.get_by_role("button", name="Later", exact=True).locator("visible=true")
            if x.count():
                x.first.click()
            g.wait_for_timeout(800)
            return g

        g = open_as(people["kemi"])
        vis = lambda t, **k: g.get_by_text(t, **k).locator("visible=true")
        btn = lambda t: g.get_by_role("button", name=t, exact=True).locator("visible=true")
        fld = lambda t: g.get_by_label(t, exact=True).locator("visible=true").first
        shot = lambda name: g.screenshot(path=f"/tmp/e2e/{name}.png")

        g.get_by_role("tab", name="Progress").locator("visible=true").last.click()
        g.wait_for_timeout(900)
        x = g.get_by_role("tab", name="Points", exact=True).locator("visible=true")
        (x.first if x.count() else vis("Points", exact=True).first).click()
        g.wait_for_timeout(800)
        vis("Every week is a fresh start").first.click()
        g.wait_for_timeout(1500)
        shot("q1")
        ok(vis("Members can now see each other's profile").count() == 1, "an old member is asked first")
        btn("Show them").first.click()
        g.wait_for_timeout(1500)
        ok(vis("Members can now see each other's profile").count() == 0, "and only once")
        g.get_by_role("button", name=re.compile("Bisi_runs")).locator("visible=true").first.click()
        g.wait_for_timeout(1800)
        shot("q2")
        body = g.locator("body").inner_text()
        ok(g.get_by_label("Bisi_runs's picture").count() == 1 and "Early morning walks, then jollof." in body, "tapping someone shows their picture and bio")
        ok("Kano" not in body and "171" not in body and "64" not in body, "never their state, height or weight")
        btn("Report").first.click() if btn("Report").count() else vis("Report", exact=True).first.click()
        g.wait_for_timeout(500)
        btn("Bio").first.click()
        g.wait_for_timeout(300)
        shot("q3")
        btn("Report").last.click()
        g.wait_for_timeout(1500)
        g.get_by_role("button", name=re.compile("Bisi_runs")).locator("visible=true").first.click()
        g.wait_for_timeout(1500)
        ok("jollof" not in g.locator("body").inner_text(), "a reported bio is gone for the person who reported it")
        g.keyboard.press("Escape")
        g.wait_for_timeout(600)
        x = g.get_by_role("button", name="Close", exact=True).locator("visible=true")
        if x.count():
            x.first.click()
        g.wait_for_timeout(600)

        # my own profile
        g.goto("http://localhost:8081")
        g.wait_for_timeout(3500)
        x = btn("Later")
        if x.count():
            x.first.click()
        g.wait_for_timeout(800)
        g.get_by_role("tab", name="Me").locator("visible=true").last.click()
        g.wait_for_timeout(900)
        btn("Edit my profile").first.click()
        g.wait_for_timeout(1500)
        fld("Bio (optional)").fill("Follow me on insta.com")
        btn("Save").first.scroll_into_view_if_needed()
        btn("Save").first.click()
        g.wait_for_timeout(1200)
        ok(vis("leave links, email addresses").count() == 1, "a link in a bio is refused")
        fld("Bio (optional)").fill("Squats before breakfast.")
        fld("Height (cm)").fill("168")
        fld("Weight (kg)").fill("70,5")
        fld("Bio (optional)").scroll_into_view_if_needed()
        g.wait_for_timeout(300)
        shot("q4")
        btn("Save").first.click()
        g.wait_for_timeout(1300)
        got = api("/v1/profile", None, people["kemi"]["access_token"])[1]
        ok((got["bio"], got["height_cm"], got["weight_kg"], got["shown"]) == ("Squats before breakfast.", 168, 70.5, True) and vis("Saved.").count() == 1, f"bio, height and weight are saved {got['weight_kg']}")
        btn("Save").first.scroll_into_view_if_needed()
        g.wait_for_timeout(300)
        shot("q5")

        # staff
        api("/v1/leaderboard/reports", {"member_id": next(r["id"] for r in api("/v1/leaderboard/group", None, people["tunde"]["access_token"])[1]["rows"] if r["nickname"] == "Bisi_runs"), "kind": "picture"}, people["tunde"]["access_token"])
        a = b.new_context(viewport={"width": 1440, "height": 1000}).new_page()
        a.on("pageerror", lambda e: errs.append(str(e)))
        a.goto("http://127.0.0.1:8082/")
        a.wait_for_timeout(1500)
        a.locator("input").first.wait_for()
        for i in a.locator("input").all():
            t = i.get_attribute("type")
            i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        a.locator("button[type=submit]").first.click()
        a.wait_for_timeout(1500)
        a.goto("http://127.0.0.1:8082/")
        a.get_by_role("link", name="Requests").first.click()
        a.wait_for_timeout(900)
        a.get_by_role("button", name=re.compile("Reports")).click()
        a.wait_for_timeout(400)
        ok("Reports (2)" in a.locator("main").inner_text() and a.locator("main img").count() == 0, "staff see two reports, with the picture closed")
        a.get_by_role("button", name="Show the picture").click()
        a.wait_for_timeout(900)
        a.screenshot(path="/tmp/e2e/q6.png", full_page=True)
        ok(a.locator("main img").count() == 1, "the picture opens when asked for")
        a.get_by_role("button", name="Remove picture").click()
        a.wait_for_timeout(900)
        a.get_by_role("button", name="Dismiss").first.click()
        a.wait_for_timeout(900)
        ok("No open reports" in a.locator("main").inner_text(), "both are dealt with")
        a.get_by_role("link", name="Audit log", exact=True).click()
        a.wait_for_timeout(900)
        ok("reported_picture_viewed" in a.locator("main").inner_text(), "looking at it is in the audit log")
        g = open_as(people["bisi"])
        g.get_by_role("tab", name="Me").locator("visible=true").last.click()
        g.wait_for_timeout(900)
        btn("Edit my profile").first.click()
        g.wait_for_timeout(1500)
        shot("q7")
        ok(vis("Your picture broke our rules").count() == 1, "the person is told")
        ok(not errs, "no page errors " + str(errs[:3]))
        print(n, "checks", bad, "failed")
finally:
    start.stop()

shots = [Image.open(f"/tmp/e2e/{x}.png").convert("RGB") for x in ("q1", "q2", "q3", "q4", "q5")]
sheet = Image.new("RGB", (402 * len(shots), 844), "grey")
for i, x in enumerate(shots):
    sheet.paste(x, (402 * i, 0))
sheet.save("/tmp/e2e/sheet6.png")
