import json, sys, zipfile, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/tmp/e2e")
import start
n = 0; bad = 0
def ok(c, m):
    global n, bad
    n += 1; bad += not c
    print(("PASS " if c else "FAIL ") + m)
exec(open("/tmp/e2e/run.py").read().split("n=0")[0])
start.start()
PW = None
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-proxy-server"])
        errs = []
        ans = json.loads(open("/tmp/e2e/answers.json").read())
        s = mk("kemi@example.com")
        g = b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True).new_page()
        g.on("pageerror", lambda e: errs.append(str(e)))
        g.goto("http://localhost:8081")
        auth = {"userId": s["user"]["id"], "accessToken": s["access_token"], "refreshToken": s["refresh_token"], "syncAllowed": True, "user": s["user"]}
        g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a);localStorage.setItem('@workout_app_last_checkin','{\"body\":\"pain\"}')}", ["@workout_app_auth", json.dumps(auth), json.dumps(ans)])
        g.reload(); g.wait_for_timeout(3500)
        vis = lambda t, **k: g.get_by_text(t, **k).locator("visible=true")
        btn = lambda t, e=True: g.get_by_role("button", name=t, exact=e).locator("visible=true")
        fld = lambda t: g.get_by_label(t, exact=True).locator("visible=true").first
        shot = lambda name, full=False: g.screenshot(path=f"/tmp/e2e/{name}.png", full_page=full)
        if btn("Later").count(): btn("Later").first.click()
        g.wait_for_timeout(800)
        def me():
            g.get_by_role("tab", name="Me").locator("visible=true").last.click(); g.wait_for_timeout(900)
        def back():
            btn("Back").first.click(); g.wait_for_timeout(700)
        me(); shot("v0")
        # ---- settings
        btn("Settings", False).first.click(); g.wait_for_timeout(900); shot("v1")
        ok(btn("Rest 30 seconds").count() == 1, "settings open with rest 30")
        btn("Rest 60 seconds").first.click()
        g.get_by_role("switch", name="Say it when a timer ends").click()
        btn("6:00 am").first.click(); g.wait_for_timeout(1500)
        saved = g.evaluate("()=>[localStorage.getItem('@workout_app_settings'),localStorage.getItem('@workout_app_reminders')]")
        ok('"rest":60' in saved[0] and '"speak":true' in saved[0] and '"hour":6' in saved[1], "choices are saved")
        ok(not vis("Shake when a timer ends").count(), "no shake switch in a browser, where it can't work")
        back()
        # ---- help
        btn("Help", False).first.click(); g.wait_for_timeout(900); shot("v2")
        btn("How does my streak work?").first.click(); g.wait_for_timeout(300)
        ok(vis("Rest days never break it", exact=False).count() == 1, "an answer opens")
        fld("Find an answer").fill("password"); g.wait_for_timeout(400); shot("v3")
        ok(btn("I forgot my password").count() == 1 and not btn("How does my streak work?").count(), "search finds only what fits")
        btn("I forgot my password").first.click(); btn("Change password").first.click(); g.wait_for_timeout(800)
        # ---- change password
        fld("New password").fill("Brand-new.9"); fld("Your password now").fill("wrong"); shot("v4")
        btn("Change password").last.click(); g.wait_for_timeout(1500)
        ok(vis("That password is incorrect.").count() == 1, "a wrong password is refused, and the person stays signed in")
        pw = "StrongPass!1"
        fld("Your password now").fill(pw); btn("Change password").last.click(); g.wait_for_timeout(1800); shot("v5")
        ok(vis("Your new password is saved", exact=False).count() == 1, "password changed")
        btn("Done").first.click(); g.wait_for_timeout(600); back(); me()
        # ---- account
        btn("kemi@example.com", False).first.click(); g.wait_for_timeout(1300); shot("v6", True)
        ok(vis("You are signed in here only.").count() == 1, "the other sign-ins have ended")
        btn("What we keep", False).first.click(); g.wait_for_timeout(700); shot("v7"); back()
        btn("Download my data", False).first.click(); g.wait_for_timeout(700)
        fld("Your password").fill("Brand-new.9"); shot("v8")
        with g.expect_download(timeout=15000) as dl:
            btn("Download").first.click()
        f = dl.value; f.save_as("/tmp/e2e/mydata.zip")
        z = zipfile.ZipFile("/tmp/e2e/mydata.zip")
        data = json.loads(z.read("data.json"))
        ok(f.suggested_filename.startswith("Grove data ") and data["saved_by_the_app"].get("settings", {}).get("rest") == 60, "the file arrives and has the settings in it")
        g.wait_for_timeout(800); shot("v9"); back()
        # ---- delete
        btn("Delete my account", False).first.click(); g.wait_for_timeout(700); shot("v10", True)
        fld("Your password").fill("Brand-new.9"); btn("Delete my account").last.click(); g.wait_for_timeout(700)
        ok(vis("Type DELETE in the box above to confirm.").count() == 1, "it needs the word DELETE")
        fld("Type DELETE to confirm").fill("delete"); fld("Your password").fill("Brand-new.9"); btn("Delete my account").last.click(); g.wait_for_timeout(3500); shot("v11")
        ok(vis("Your account will be deleted on", exact=False).count() == 1, "signed out, with the day it happens")
        left = g.evaluate("()=>Object.keys(localStorage).filter(k=>k.startsWith('@workout_app'))")
        print(left)
        ok(not [k for k in left if any(w in k for w in ("answers", "last_checkin", "settings", "points", "auth"))], "nothing personal stays in this browser")
        code, back_in = api("/v1/auth/login", {"email": "kemi@example.com", "password": "Brand-new.9"})
        ok(code == 200 and back_in.get("deletion_cancelled") is True, "signing in again stops it")
        # ---- at once, through the app
        btn("Close").first.click()
        auth.update(accessToken=back_in["access_token"], refreshToken=back_in["refresh_token"], user=back_in["user"])
        g.evaluate("([k,v,a])=>{localStorage.setItem(k,v);localStorage.setItem('@workout_app_answers',a)}", ["@workout_app_auth", json.dumps(auth), json.dumps(ans)])
        g.reload(); g.wait_for_timeout(3500)
        if btn("Later").count(): btn("Later").first.click(); g.wait_for_timeout(700)
        # ---- a workout with the chosen rest
        g.evaluate("()=>localStorage.setItem('@workout_app_settings',JSON.stringify({rest:15,speak:true,awake:true,shake:true}))")
        g.evaluate("()=>{window.said=[];const s=window.speechSynthesis;s.speak=(u)=>window.said.push(u.text)}")
        go = g.get_by_role("button", name="Start", exact=False).locator("visible=true")
        print([go.nth(i).inner_text() for i in range(go.count())])
        if go.count():
            go.first.click(); g.wait_for_timeout(1500)
            for t in ("Good", "Fine", "I feel fine", "4", "Okay"):
                x = btn(t)
                if x.count(): x.first.click(); g.wait_for_timeout(250)
            shot("v12b", True)
            print([btn("", False).nth(i).get_attribute("aria-label") or btn("", False).nth(i).inner_text() for i in range(btn("", False).count())])
            if btn("Start today's workout").count(): btn("Start today's workout").first.click(); g.wait_for_timeout(2500)
            shot("v12c")
            if btn("Next: Move 1").count():
                btn("Next: Move 1").first.click(); g.wait_for_timeout(700)
                d = g.get_by_role("button", name="one", exact=False).locator("visible=true")
                for i in range(d.count()):
                    if "done" in d.nth(i).inner_text().lower(): d.nth(i).click(); break
                g.wait_for_timeout(700); shot("v13")
                ok(vis("Rest · 15 seconds").count() == 1, "the rest is as long as they chose")
                g.wait_for_timeout(16500)
                ok(g.evaluate("()=>window.said").count("Rest is over.") == 1, f"it says so once when the rest ends {g.evaluate('()=>window.said')}")
                ok(btn("Start next set").count() == 1, "and waits for them")
            g.goto("http://localhost:8081"); g.wait_for_timeout(3000)
            if btn("Later").count(): btn("Later").first.click(); g.wait_for_timeout(700)
        # ---- the rest timer uses the new length? (checked by text on the rest page in unit: label comes from settings)
        me(); btn("kemi@example.com", False).first.click(); g.wait_for_timeout(900)
        btn("Delete my account", False).first.click(); g.wait_for_timeout(700)
        g.get_by_label("Delete now", exact=False).locator("visible=true").first.click(); fld("Type DELETE to confirm").fill("DELETE"); fld("Your password").fill("Brand-new.9")
        btn("Delete my account now").last.click(); g.wait_for_timeout(3500); shot("v12")
        ok(vis("Your account and everything in it is deleted.", exact=False).count() == 1, "deleted at once")
        ok(api("/v1/auth/login", {"email": "kemi@example.com", "password": "Brand-new.9"})[0] == 401, "and there is nothing left to sign in to")
        ok(errs == [], f"no errors on the page {errs[:2]}")
finally:
    start.stop()
print(n, "checks,", bad, "failed")
