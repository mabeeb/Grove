import json
import sqlite3
import sys
import time as clock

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


exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
env = start.start()
DB = env["WORKOUT_APP_DB_PATH"]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"])
        errs = []
        ans = {**json.loads(open("/tmp/e2e/answers.json").read()), "days": 5, "minutes": 20}

        def open_as(s):
            g = b.new_context(viewport={"width": 390, "height": 844}).new_page()
            g.on("pageerror", lambda e: errs.append(str(e)))
            g.goto("http://localhost:8081")
            auth = {"userId": s["user"]["id"], "accessToken": s["access_token"], "refreshToken": s["refresh_token"], "syncAllowed": True, "user": s["user"]}
            g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a)}", ["@workout_app_auth", json.dumps(auth), json.dumps(ans)])
            g.reload()
            g.wait_for_timeout(3500)
            return g

        s = mk("kemi@example.com")
        g = open_as(s)
        vis = lambda t, **k: g.get_by_text(t, **k).locator("visible=true")
        btn = lambda t: g.get_by_role("button", name=t, exact=True).locator("visible=true")
        shot = lambda name: g.screenshot(path=f"/tmp/e2e/{name}.png")

        def press(*labels):
            for label in labels:
                if btn(label).count():
                    btn(label).first.click()
                    g.wait_for_timeout(700)
                    return label

        # a plan day for today, whatever today is
        g.evaluate("""()=>{const k='@workout_app_plan',p=JSON.parse(localStorage.getItem(k)),today=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()];
          for(const s of [p.schedule,p.raw&&p.raw.formatted_schedule]){if(!s||s.some(d=>d.weekday===today))continue;s[0].weekday=today} localStorage.setItem(k,JSON.stringify(p))}""")
        g.reload()
        g.wait_for_timeout(3500)
        press("Later")
        press("OK")
        press("Check in and start")
        press("Start today's workout")
        g.wait_for_timeout(1200)
        press("Next: Move 1")
        first = g.evaluate("()=>{const p=JSON.parse(localStorage.getItem('@workout_app_plan'));const t=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date().getDay()];return p.schedule.find(d=>d.weekday===t).items.map(i=>[i.id,i.name])}")
        print("today:", first)
        press("Something hurts")
        shot("h1")
        ok(vis("We count this without your name").count() == 1, "says it's counted without a name")
        press("Wrist")
        x = g.get_by_text("Skip this move").locator("visible=true")
        (x.first if x.count() else g.get_by_text("Skip").locator("visible=true").first).click()
        g.wait_for_timeout(1500)
        with sqlite3.connect(DB) as conn:
            rows = conn.execute("SELECT exercise_id, area, strong FROM hurt_reports").fetchall()
        ok(len(rows) == 1 and rows[0][0] in [i for i, _ in first] and rows[0][1] == "wrists", f"the tap reached the server {rows}")
        hurting = rows[0][0]
        now = int(clock.time())
        with sqlite3.connect(DB) as conn:  # three more people, then the app's own rule opens the alert at the fifth
            conn.executemany("INSERT INTO hurt_reports VALUES (?,?,?,0,?)", [(f"x{i}", hurting, "wrists", now - 3600 * i) for i in range(1, 4)])
        other = mk("bisi@example.com")
        r = api("/v1/safety/hurt", {"exercise_id": hurting, "area": "wrists", "strong": True, "at": now}, other["access_token"])
        ok(r[0] == 200, "the fifth person")

        # feedback
        g.goto("http://localhost:8081")
        g.wait_for_timeout(3500)
        press("Later")
        g.get_by_role("tab", name="Me").locator("visible=true").last.click()
        g.wait_for_timeout(900)
        vis("Tell us what you think").first.click()
        g.wait_for_timeout(900)
        btn("4 stars").first.click()
        g.get_by_label("What do you like, or not?").locator("visible=true").first.fill("The rest timer is perfect.")
        g.wait_for_timeout(300)
        shot("h2")
        btn("Send").first.click()
        g.wait_for_timeout(1200)
        ok(vis("A person on our team reads every message").count() == 1, "feedback is sent")

        # staff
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
        a.get_by_role("heading", name="Overview").wait_for()
        a.wait_for_timeout(1000)
        text = a.locator("main").inner_text()
        ok("1 safety alert" in text and "1 new message" in text, "Overview shows the alert and the message")
        a.get_by_role("link", name="Feedback and safety").first.click()
        a.wait_for_timeout(900)
        a.screenshot(path="/tmp/e2e/h3.png", full_page=True)
        ok("5 times" in a.locator("main").inner_text() and "Strong pain: 1 time" in a.locator("main").inner_text(), "the alert says what happened")
        a.get_by_role("button", name="Pause until checked").click()
        a.get_by_role("button", name="Yes, pause it").click()
        a.wait_for_timeout(1000)
        ok("Paused" in a.locator("main").inner_text(), "a person pauses it")
        a.get_by_role("button", name=re.compile("^Feedback")).click()
        a.wait_for_timeout(300)
        a.screenshot(path="/tmp/e2e/h4.png", full_page=True)
        ok("The rest timer is perfect." in a.locator("main").inner_text() and "kemi@example.com" not in a.content(), "feedback is there, without the email")
        a.get_by_role("button", name="Mark as done").click()
        a.wait_for_timeout(800)
        ok("Nothing new" in a.locator("main").inner_text(), "and can be finished")

        # the phone with the old plan: first offline from the server's plan, then with a fresh one
        saved = "()=>JSON.stringify(JSON.parse(localStorage.getItem('@workout_app_plan')).schedule)"
        ok(f'"{hurting}"' in g.evaluate(saved), "the saved plan still has it")
        g.route("**/v1/plan/pick", lambda r: r.abort())
        g.goto("http://localhost:8081")
        g.wait_for_timeout(4000)
        press("Later")
        press("Check in and start", "Start workout")
        press("Start today's workout")
        g.wait_for_timeout(1500)
        shot("h5")
        ok(vis("Our team is checking").count() >= 1, "even if the plan can't be replaced, the workout leaves it out and says so")
        g.unroute("**/v1/plan/pick")
        g.goto("http://localhost:8081")
        g.wait_for_timeout(5000)
        ok(f'"{hurting}"' not in g.evaluate(saved), "back online, the plan is replaced by itself")
        ok(not errs, "no page errors " + str(errs[:3]))
        print(n, "checks", bad, "failed")
finally:
    start.stop()

import os
shots = [Image.open(f"/tmp/e2e/{x}.png").convert("RGB") for x in ("h1", "h2", "h5") if os.path.exists(f"/tmp/e2e/{x}.png")]
adm = Image.open("/tmp/e2e/h3.png").convert("RGB")
sheet = Image.new("RGB", (402 * len(shots) + adm.width, max(844, adm.height)), "grey")
for i, x in enumerate(shots):
    sheet.paste(x, (402 * i, 0))
sheet.paste(adm, (402 * len(shots), 0))
sheet.save("/tmp/e2e/sheet7.png")
