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
        b = p.chromium.launch(args=["--no-proxy-server","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        errs = []; asked = []; ans = open("/tmp/e2e/answers.json").read()
        mk("ava@example.com"); _, s = api("/v1/auth/login", {"email": "ava@example.com", "password": "StrongPass!1"})
        def person(w=390, h=844):
            g = b.new_context(viewport={"width": w, "height": h}).new_page(); g.on("pageerror", lambda e: errs.append(str(e))); g.on("request", lambda r: asked.append(r.url))
            g.add_locator_handler(g.get_by_role("button", name="Later", exact=True).locator("visible=true"), lambda l: l.first.click())
            g.goto("http://localhost:8081"); g.get_by_role("button", name="Sign in", exact=True).locator("visible=true").first.click()
            g.get_by_label("Email address", exact=True).locator("visible=true").first.fill("ava@example.com"); g.get_by_label("Password", exact=True).locator("visible=true").first.fill("StrongPass!1"); g.get_by_role("button", name="Sign in", exact=True).locator("visible=true").first.click()
            g.wait_for_function("localStorage.getItem('@workout_app_auth')"); g.wait_for_timeout(1500); return g
        g = person(); g.evaluate('(v)=>localStorage.setItem("@workout_app_answers",v)', ans); g.reload(); g.wait_for_timeout(2500)
        tap = lambda g, t, r="button": g.get_by_role(r, name=t, exact=True).locator("visible=true").first.click()
        saved = lambda g: json.loads(g.evaluate("localStorage.getItem('@workout_app_avatar')") or "null")
        g.get_by_role("tab", name="Me").locator("visible=true").last.click(); g.wait_for_timeout(800); g.screenshot(path="/tmp/e2e/ava0.png")
        big = [u for u in asked if "/page-" in u]; ok(not big, "the 3D page isn't downloaded until it is needed")
        g.get_by_text("Change my avatar").locator("visible=true").first.click(); g.wait_for_timeout(500)
        g.get_by_text("Getting your avatar ready").wait_for(state="detached", timeout=60000); g.wait_for_timeout(2500); g.screenshot(path="/tmp/e2e/ava1.png")
        ok(g.locator("iframe").get_attribute("sandbox") == "allow-scripts", "the figure runs in a closed page")
        tap(g, "Hair", "tab"); g.wait_for_timeout(300); ok(g.get_by_text("Pick a skin tone first").count() == 1, "hair asks for a skin tone first")
        tap(g, "Skin tone: Brown"); g.wait_for_timeout(1500); tap(g, "Hairstyle: Braids"); g.wait_for_timeout(2500); g.screenshot(path="/tmp/e2e/ava2.png")
        tap(g, "Body", "tab"); g.wait_for_timeout(300); ok(g.get_by_role("button", name="Body shape: Curvy", exact=True).count() == 1 and g.get_by_role("button", name="Chest: Full", exact=True).count() == 1, "an adult woman has the extra shapes"); tap(g, "Figure: Man"); g.wait_for_timeout(300); ok(g.get_by_role("button", name="Body shape: Curvy", exact=True).count() == 0 and g.get_by_text("Chest", exact=True).count() == 0, "a man's figure does not"); tap(g, "Figure: Woman"); tap(g, "Body shape: Curvy"); g.wait_for_timeout(2500); g.screenshot(path="/tmp/e2e/avb.png"); tap(g, "Clothes", "tab"); tap(g, "Outfit: Agbada"); tap(g, "Outfit colour: White"); g.wait_for_timeout(3500); g.screenshot(path="/tmp/e2e/ava8.png"); ok(g.get_by_text("Bottoms colour").count() == 0, "a whole outfit hides the top and bottoms"); tap(g, "Outfit: Top and bottoms"); tap(g, "Top: Ankara top"); tap(g, "Top colour: Blue"); tap(g, "Bottoms: Jeans"); tap(g, "Bottoms colour: Denim"); tap(g, "Shoe colour: Orange"); g.wait_for_timeout(2500); g.screenshot(path="/tmp/e2e/ava3.png")
        tap(g, "Extras", "tab"); tap(g, "Accessories: Glasses"); tap(g, "Accessories: Sunglasses"); tap(g, "Accessories: Necklace"); ok(g.get_by_role("button", name="Accessories: Glasses", exact=True).get_attribute("aria-pressed") == "false", "sunglasses replace glasses"); tap(g, "Accessories: Sunglasses")
        tap(g, "Face", "tab"); tap(g, "Face shape: Heart"); tap(g, "Nose: Broad"); tap(g, "Lips: Full"); g.wait_for_timeout(2500); g.screenshot(path="/tmp/e2e/ava4.png")
        # turn it by dragging
        box = g.locator("iframe").bounding_box(); x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2; a = g.locator("iframe").screenshot(); g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + 120, y, steps=6); g.mouse.up(); g.wait_for_timeout(1800); ok(g.locator("iframe").screenshot() != a, "dragging turns it"); g.screenshot(path="/tmp/e2e/ava5.png")
        tap(g, "Background", "tab"); tap(g, "Picture background: Sunset"); t = time.time(); tap(g, "Save"); g.get_by_text("Change my avatar").locator("visible=true").first.wait_for(timeout=30000); g.wait_for_timeout(1500); s = saved(g); print("save took", round(time.time() - t, 1))
        ok(s["tone"] == 3 and s["hair"] == "braids" and s["top"] == "print" and s["face"] == "heart" and s["extras"] == ["necklace"], "every choice is saved"); ok(s["pic"].startswith("data:image/jpeg;base64,") and len(s["pic"]) < 150000, f"with its picture ({len(s['pic'])//1000} KB)")
        g.screenshot(path="/tmp/e2e/ava6.png"); g.wait_for_timeout(2500)
        h = person(); h.wait_for_timeout(1500); ok((saved(h) or {}).get("pic") == s["pic"], "another phone gets the same avatar"); h.get_by_role("tab", name="Me").locator("visible=true").last.click(); h.wait_for_timeout(800)
        w = person(1280, 800); w.get_by_role("tab", name="Me").locator("visible=true").last.click(); w.wait_for_timeout(600); w.get_by_text("Change my avatar").locator("visible=true").first.click(); w.get_by_text("Getting your avatar ready").wait_for(state="detached", timeout=60000); w.wait_for_timeout(4000); w.screenshot(path="/tmp/e2e/ava7.png")
        w.goto("http://localhost:8081"); w.wait_for_timeout(2500); w.get_by_role("tab", name="Me").locator("visible=true").last.click(); w.wait_for_timeout(600); w.get_by_text("Progress photos").locator("visible=true").first.click(); w.wait_for_timeout(1200); w.screenshot(path="/tmp/e2e/ava9.png"); ok(w.get_by_text("Take three photos").locator("visible=true").count() > 0 and w.get_by_text("Turn on", exact=True).count() == 0, "Me opens progress photos, with no switch"); h.get_by_text("Progress photos").locator("visible=true").first.click(); h.wait_for_timeout(1500); h.screenshot(path="/tmp/e2e/ava9.png", full_page=False)
        _, r = api("/v1/auth/register", {"email": "teen@example.com", "password": "StrongPass!1", "nickname": "Ife", "date_of_birth": "2011-05-10"}); api("/v1/auth/verify-email", {"email": "teen@example.com", "code": r["dev_code"]}); _, tt = api("/v1/auth/login", {"email": "teen@example.com", "password": "StrongPass!1"})
        k = b.new_context(viewport={"width": 390, "height": 844}).new_page(); k.goto("http://localhost:8081"); k.evaluate("([a,q,l])=>{localStorage.setItem('@workout_app_auth',a);localStorage.setItem('@workout_app_answers',q);localStorage.setItem('@workout_app_avatar',l)}", [json.dumps({"userId": tt["user"]["id"], "accessToken": tt["access_token"], "refreshToken": tt["refresh_token"], "syncAllowed": False, "user": tt["user"]}), json.dumps({**json.loads(ans), "date_of_birth": "2011-05-10"}), json.dumps({"tone": 3, "body": "curvy", "chest": "fuller"})]); k.add_locator_handler(k.get_by_role("button", name="Later", exact=True).locator("visible=true"), lambda l: l.first.click()); k.reload(); k.wait_for_timeout(3000)
        k.get_by_role("tab", name="Me").locator("visible=true").last.click(); k.wait_for_timeout(600); k.get_by_text("Change my avatar").locator("visible=true").first.click(); k.wait_for_timeout(1500); tap(k, "Body", "tab"); k.wait_for_timeout(400)
        k.screenshot(path='/tmp/e2e/teen.png'); print([ (e.get_attribute('aria-label'),e.get_attribute('aria-selected')) for e in k.get_by_role('button').all() if 'shape' in (e.get_attribute('aria-label') or '') or 'Chest' in (e.get_attribute('aria-label') or '')])
        ok(k.get_by_role("button", name="Body shape: Average", exact=True).get_attribute("aria-pressed") == "true" and k.get_by_role("button", name="Body shape: Curvy", exact=True).count() == 0 and k.get_by_text("Chest", exact=True).count() == 0, "someone of 15 is not offered them, and a saved one is put back")
        out = [u for u in asked if not u.startswith(("http://localhost", "data:", "blob:", "about:", "https://fonts.", "http://127.0.0.1:8000"))]; ok(not out, f"nothing is sent or fetched from elsewhere {out[:2]}"); ok(not errs, f"no page errors {errs[:2]}")
finally:
    start.stop()
print(f"{n} checks, {bad} failed")
