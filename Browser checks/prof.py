import json
import sys

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

sys.path.insert(0, "/tmp/e2e")
import start

n = 0
bad = 0


def ok(c, m):
    global n, bad
    n += 1
    bad += not c
    print(("PASS " if c else "FAIL ") + m)


exec(open("/tmp/e2e/run.py").read().split("n=0")[0])  # api() and mk()

im = Image.new("RGB", (900, 700), (120, 190, 170))
d = ImageDraw.Draw(im)
d.rectangle((250, 400, 650, 700), fill=(240, 180, 40))
d.ellipse((330, 150, 570, 390), fill=(122, 74, 42))
im.save("/tmp/e2e/pic.jpg")

start.start()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"])
        errs = []
        ans = json.loads(open("/tmp/e2e/answers.json").read())

        def later(g):
            x = g.get_by_role("button", name="Later", exact=True).locator("visible=true")
            if x.count():
                x.first.click()
            g.wait_for_timeout(800)

        def open_as(s, **extra):
            g = b.new_context(viewport={"width": 390, "height": 844}).new_page()
            g.on("pageerror", lambda e: errs.append(str(e)))
            g.goto("http://localhost:8081")
            auth = {"userId": s["user"]["id"], "accessToken": s["access_token"], "refreshToken": s["refresh_token"], "syncAllowed": True, "user": s["user"]}
            g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a)}", ["@workout_app_auth", json.dumps(auth), json.dumps({**ans, **extra})])
            g.reload()
            g.wait_for_timeout(3500)
            later(g)
            return g

        s = mk("kemi@example.com")
        g = open_as(s)
        vis = lambda t, **k: g.get_by_text(t, **k).locator("visible=true")
        btn = lambda t: g.get_by_role("button", name=t, exact=True).locator("visible=true")
        fld = lambda t: g.get_by_label(t, exact=True).locator("visible=true").first
        pic = lambda: g.get_by_label("Your picture").locator("visible=true").count()
        shot = lambda name: g.screenshot(path=f"/tmp/e2e/{name}.png")

        def me():
            g.get_by_role("tab", name="Me").locator("visible=true").last.click()
            g.wait_for_timeout(1000)

        me()
        btn("Edit my profile").first.click()
        g.wait_for_timeout(1300)
        shot("p1")
        ok(btn("Save").first.is_disabled(), "nothing to save yet")
        with g.expect_file_chooser() as fc:
            btn("Add a picture").first.click()
        fc.value.set_files("/tmp/e2e/pic.jpg")
        g.wait_for_timeout(2500)
        shot("p2")
        ok(pic() > 0 and btn("Change picture").count() == 1, "a picture can be added")
        fld("Nickname").fill("Kemi A")
        btn("Nigeria").first.click()
        fld("State").fill("lag")
        g.wait_for_timeout(300)
        btn("Lagos").first.click()
        btn("Save").first.scroll_into_view_if_needed()
        g.wait_for_timeout(300)
        shot("p3")
        btn("Save").first.click()
        g.wait_for_timeout(1300)
        ok(vis("Saved.").count() == 1, "it says saved")
        pr = api("/v1/profile", None, s["access_token"])[1]
        ok((pr["nickname"], pr["country"], pr["state"]) == ("Kemi A", "NG", "Lagos") and bool(pr["photo"]), "the server has it")
        vis("Answer my health questions again").first.scroll_into_view_if_needed()
        g.wait_for_timeout(400)
        shot("p4")
        ok(vis("10 May 1995").count() == 1, "date of birth is shown")
        btn("Back").first.click()
        g.wait_for_timeout(1000)
        shot("p5")
        ok(vis("Lagos, Nigeria").count() > 0 and vis("Kemi A").count() > 0 and pic() > 0, "Me shows the new name, state and picture")
        g.reload()
        g.wait_for_timeout(3500)
        later(g)
        shot("p6")
        ok(pic() > 0 and vis("Kemi A").count() > 0, "Today shows them after a restart")
        me()
        btn("Edit my profile").first.click()
        g.wait_for_timeout(1300)
        vis("Remove picture").first.click()
        g.wait_for_timeout(1300)
        ok(pic() == 0 and api("/v1/profile", None, s["access_token"])[1]["photo"] is None, "a picture can be taken off again")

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
        a.get_by_role("link", name="Announcements", exact=True).click()
        a.wait_for_timeout(800)
        a.get_by_label("Title").fill("Walk in Lagos")
        a.get_by_label("Message").last.fill("Saturday at 7.")
        a.get_by_role("button", name="One state").click()
        a.get_by_label("State", exact=True).select_option("state:Lagos")
        a.get_by_role("button", name="Send", exact=True).click()
        a.wait_for_timeout(300)
        a.screenshot(path="/tmp/e2e/p8.png", full_page=True)
        ok(a.get_by_text("Send this to people in Lagos now?").count() == 1, "one state can be chosen")
        a.get_by_role("button", name="Yes, send it").click()
        a.wait_for_timeout(1000)
        other = mk("bisi@example.com")
        titles = lambda who: [c["title"] for c in api("/v1/announcements", None, who["access_token"])[1]["cards"]]
        ok(titles(s) == ["Walk in Lagos"] and titles(other) == [], "only that state gets it")
        ok(not errs, "no page errors " + str(errs[:3]))
        print(n, "checks", bad, "failed")
finally:
    start.stop()

names = ["p5", "p2", "p3", "p4", "p6"]
shots = [Image.open(f"/tmp/e2e/{x}.png").convert("RGB") for x in names]
sheet = Image.new("RGB", (402 * len(shots), 844), "grey")
for i, x in enumerate(shots):
    sheet.paste(x, (402 * i, 0))
sheet.save("/tmp/e2e/sheet5.png")
