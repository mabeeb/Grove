import json, sqlite3, sys, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/tmp/e2e")
import start
n = bad = 0
def ok(c, m):
    global n, bad
    n += 1; bad += not c; print(("PASS " if c else "FAIL ") + m)
exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
env = start.start(); DB = env["WORKOUT_APP_DB_PATH"]
def call(s, method, path, body=None):
    r = urllib.request.Request(A + "/v1/community/" + path, data=json.dumps(body).encode() if body is not None else None, headers={"Content-Type": "application/json", "Authorization": "Bearer " + s["access_token"]}, method=method)
    return json.loads(urllib.request.urlopen(r).read())
def made(email, dob):
    _, r = api("/v1/auth/register", {"email": email, "password": "StrongPass!1", "nickname": email.split("@")[0], "date_of_birth": dob, "teen_consent": {"given": True, "guardian_name": "G", "guardian_email": "g@example.com", "sync_allowed": True}})
    return api("/v1/auth/verify-email", {"email": email, "code": r["dev_code"]})[1]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"]); errs = []
        ans = {**json.loads(open("/tmp/e2e/answers.json").read()), "days": 5, "minutes": 20}
        def open_as(s):
            g = b.new_context(viewport={"width": 390, "height": 844}).new_page(); g.on("pageerror", lambda e: errs.append(str(e)))
            g.goto("http://localhost:8081")
            auth = {"userId": s["user"]["id"], "accessToken": s["access_token"], "refreshToken": s["refresh_token"], "syncAllowed": True, "user": s["user"]}
            g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a)}", ["@workout_app_auth", json.dumps(auth), json.dumps({**ans, "date_of_birth": s["user"]["date_of_birth"]})])
            g.reload(); g.wait_for_timeout(3500)
            l = g.get_by_role("button", name="Later", exact=True).locator("visible=true")
            if l.count(): l.first.click(); g.wait_for_timeout(400)
            return g
        vis = lambda g, t, **k: g.get_by_text(t, **k).locator("visible=true")
        btn = lambda g, t, **k: g.get_by_role("button", name=t, **{"exact": True, **k}).locator("visible=true")
        shot = lambda g, s: (g.wait_for_timeout(500), g.screenshot(path=f"/tmp/e2e/{s}.png", full_page=True))
        tab = lambda g, t: (g.get_by_role("tab", name=t).locator("visible=true").last.click(), g.wait_for_timeout(900))
        teen = open_as(made("teen@example.com", "2011-01-01")); tab(teen, "Me")
        ok(btn(teen, "Community", exact=False).count() == 0, "a teen never sees Community")
        ada_s = made("ada@example.com", "1995-05-10")
        con = sqlite3.connect(DB); now = int(time.time())
        plan = api("/v1/plan/pick", {"answers": ans})[1]
        con.execute("INSERT INTO events (id,user_id,kind,local_date,occurred_at,payload,created_at) VALUES ('e1',?,'workout_done','2026-12-19',?,?,?)", (ada_s["user"]["id"], now - 600, json.dumps({"plan_id": plan["plan_id"], "day_name": plan["formatted_schedule"][0]["name"], "completed_items": [{"id": "a"}] * 6, "minutes": 19}), now)); con.commit()
        g = open_as(ada_s); tab(g, "Me"); btn(g, "Community", exact=False).first.click(); g.wait_for_timeout(1200)
        ok(vis(g, "Join the community?").count() > 0 and vis(g, "Never shown").count() > 0, "an adult is asked to join first"); shot(g, "c1")
        ok(btn(g, "Join").is_disabled(), "not without agreeing to the rules")
        g.get_by_role("checkbox", name="I agree to the community rules").click(); g.get_by_label("Nickname").fill("Ada_runs"); btn(g, "Join").click(); g.wait_for_timeout(1500)
        ok(vis(g, "No posts yet", exact=False).count() == 1, "the feed opens, empty"); btn(g, "New post").click(); g.wait_for_timeout(1500)
        ok(vis(g, "19 min", exact=False).count() == 1, "the last workout can be shared"); vis(g, "My last workout").first.click()
        g.get_by_label("Say something (optional)").fill("Call me on 0803 123 4567"); btn(g, "Post").click(); g.wait_for_timeout(900); ok(vis(g, "take out the phone number", exact=False).count() == 1, "a phone number is stopped"); shot(g, "c2")
        g.get_by_label("Say something (optional)").fill("Did it in my small room with just a chair."); btn(g, "Post").click(); g.wait_for_timeout(1800)
        ok(vis(g, "Did it in my small room", exact=False).count() == 1 and vis(g, "Workout done").count() == 1, "the post is in the feed"); shot(g, "c3")
        others = [made(f"m{i}@example.com", "1990-01-01") for i in range(4)]
        v = call(others[0], "GET", "membership")["rules_version"]
        for i, s in enumerate(others): call(s, "POST", "membership", {"nickname": f"Fan {i}", "rules_version": v})
        pid = call(others[0], "GET", "feed")["posts"][0]["id"]
        call(others[0], "POST", f"posts/{pid}/comments", {"text": "Well done!"}); call(others[0], "PUT", f"posts/{pid}/reaction", {"kind": "strong"})
        bad_id = call(others[1], "POST", "posts", {"text": "Buy my slimming tea and drop 5 kg in a week!"})["id"]
        g.goto("http://localhost:8081"); g.wait_for_timeout(3000); l = btn(g, "Later"); l.count() and l.first.click(); tab(g, "Me")
        ok(vis(g, "1 new comment on your posts").count() == 1, "Me shows the new comment"); btn(g, "Community", exact=False).first.click(); g.wait_for_timeout(1500)
        btn(g, "1 comment, new", exact=False).click(); g.wait_for_timeout(1200); ok(vis(g, "Well done!", exact=True).count() >= 1, "the comment opens")
        g.get_by_label("Your comment").fill("Thank you Fan"); btn(g, "Send").click(); g.wait_for_timeout(1200); ok(vis(g, "2 comments").count() == 1, "and can be answered"); shot(g, "c4")
        btn(g, "Back").last.click(); g.wait_for_timeout(1200)
        btn(g, "Well done: 0").first.click(); g.wait_for_timeout(700); ok(btn(g, "Well done: 1, yours").count() == 1, "a reaction counts")
        g.get_by_role("button", name="More about Fan 1's post").click(); g.wait_for_timeout(500); btn(g, "Report").click(); g.wait_for_timeout(300); btn(g, "Selling or spam").click(); shot(g, "c5")
        btn(g, "Send report").click(); g.wait_for_timeout(1500); ok(vis(g, "slimming tea", exact=False).count() == 0, "the reported post is gone for her")
        btn(g, "Settings").click(); g.wait_for_timeout(1200); ok(vis(g, "How we treat each other").count() == 1 and vis(g, "Blocked people").count() == 1, "settings open"); shot(g, "c6")
        for s in (others[2], others[3]): call(s, "POST", "reports", {"kind": "post", "id": bad_id, "reason": "spam"})
        ok(all(p["id"] != bad_id for p in call(others[0], "GET", "feed")["posts"]), "three reports hide it for everyone")
        a = b.new_context(viewport={"width": 1440, "height": 1000}).new_page(); a.on("pageerror", lambda e: errs.append(str(e))); blocked = []; a.on("console", lambda m: "Content Security" in m.text and blocked.append(m.text))
        a.goto("http://127.0.0.1:8082/"); a.wait_for_timeout(1500); a.locator("input").first.wait_for()
        for i in a.locator("input").all():
            t = i.get_attribute("type"); i.fill("StrongPass!1" if t == "password" else "owner@example.com" if t == "email" else "Luke")
        a.locator("button[type=submit]").first.click(); a.wait_for_timeout(1500); a.goto("http://127.0.0.1:8082/"); a.get_by_role("heading", name="Overview").wait_for(); a.wait_for_timeout(1200)
        ok("1 reported" in a.locator("main").inner_text(), "Overview shows it"); a.get_by_role("link", name="Community posts").first.click(); a.wait_for_timeout(1000)
        t = a.locator("main").inner_text(); ok("Hidden automatically" in t and "Selling or spam (3)" in t, "the queue shows why"); ok(a.get_by_role("button", name="Remove", exact=True).is_disabled(), "a rule must be picked")
        a.locator("select").select_option("5"); a.screenshot(path="/tmp/e2e/c7.png", full_page=True); a.get_by_role("button", name="Remove", exact=True).click(); a.wait_for_timeout(1000); ok("No open reports" in a.locator("main").inner_text(), "removed")
        f = open_as(others[1]); ok(vis(f, "There's a message from our moderators").count() == 1, "Today tells the person"); btn(f, "Read it").click(); f.wait_for_timeout(1500)
        ok(vis(f, "Rule 5", exact=False).count() == 1, "with the rule"); f.get_by_label("Tell us why (optional)").fill("It is my small shop"); shot(f, "c8"); btn(f, "Ask us to look again").click(); f.wait_for_timeout(1500)
        a.reload(); a.wait_for_timeout(1500); a.get_by_role("button", name="Second looks (1)").click(); a.wait_for_timeout(400); ok("It is my small shop" in a.locator("main").inner_text(), "the second look arrives"); a.screenshot(path="/tmp/e2e/c9.png", full_page=True)
        a.get_by_role("button", name="Keep it removed").click(); a.wait_for_timeout(900)
        a.get_by_role("link", name="Settings", exact=True).click(); a.wait_for_timeout(700); a.get_by_role("switch", name="Community").click(); a.wait_for_timeout(800)
        g2 = open_as(ada_s); tab(g2, "Me"); ok(btn(g2, "Community", exact=False).count() == 0, "the switch takes it away")
        a.get_by_role("button", name="Sign out").click(); a.wait_for_timeout(900); ok(sqlite3.connect(DB).execute("SELECT token_version FROM staff").fetchone()[0] == 1, "signing out ends the staff session on the server")
        ok(not blocked, "nothing blocked by the content policy " + str(blocked[:2])); ok(not errs, "no page errors " + str(errs[:3])); print(n, "checks", bad, "failed")
finally:
    start.stop()
