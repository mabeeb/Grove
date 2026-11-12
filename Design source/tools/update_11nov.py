"""11 Nov 2026: bring the screens in line with the 11 Nov decisions
(`Decisions and pre-build (11 Nov 2026)/Product decisions and open flows.md`).

- Equipment: no bottles, dumbbells or bands; wall and doorway become choices; "Your equipment" screens removed.
- Teens: a parent or guardian consent checkbox (not an email); no leaderboard for under-18s.
- Leaderboard: global plus an optional country board; state boards dropped.
- "Make it harder": a pending request that starts at the next allowed step-up.
- Change my plan: "less time" changes today only.

Usage: python update_11nov.py <screens folder> <backup folder> [--write]
Every text edit must match the expected number of times, or nothing is written.
"""
import json, os, re, shutil, sys
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *   # noqa: F401,F403
import theme

SCREENS, BACKUP = sys.argv[1], sys.argv[2]
WRITE = "--write" in sys.argv
DARK = {f"{n}.dc.html": f"{n}Dark.dc.html" for n in [
    "AboutYou", "AdminOverview", "CheckIn", "Exercise", "HealthCheck", "LaptopPlan", "LaptopProfile", "LaptopRest", "LaptopToday",
    "LaptopWorkout", "Leaderboard", "LessonsList", "Library", "Main", "MyPlan", "Profile", "Rest", "SessionDone", "Today", "Workout", "YourPlan"]}
REMOVE = ["EquipmentDetails.dc.html", "LaptopEquipmentDetails.dc.html"]

def CHIPS(legend, items, name, sel=(0,)):
    pills = ""
    for i, t in enumerate(items):
        st = "border: 2px solid #1F1F1F; background: #F2F2F0" if i in sel else "border: 1px solid #C9C9C5"
        pills += (f'<label style="display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; {st}; border-radius: 22px; font-size: 14px">'
                  f'<input type="radio" name="{name}"{" " + DC if i in sel else ""}> {t}</label>')
    return (f'<fieldset style="border: 0; margin: 0; padding: 0"><legend style="font-size: 15px; font-weight: 500; line-height: 1.4; padding: 0; margin-bottom: 10px">{legend}</legend>'
            f'<div style="display: flex; flex-wrap: wrap; gap: 8px">{pills}</div></fieldset>')

# ---------------------------------------------------------------- rebuilt screens
PENDING = CARD(ONLYIF("Pending legal review"), P("A lawyer must confirm this checkbox is enough under Nigeria's data law before launch.", 14), dashed=True, gap=8, pad=14)
TICK_TEXT = "My parent or guardian knows what the app stores, and agrees to me using it and saving my account."
phone("ParentConsent", "A parent or guardian's OK", "Saving your plan: parent or guardian OK (ages 13 to 17)",
      H1("A parent or guardian's OK")
      + P("Because you're under 18, a parent or guardian needs to agree before anything is saved to your account online. Until then, your plan works on this phone only.")
      + TICK(TICK_TEXT, checked=False, size=15)
      + NOTE("We save this answer with the date and time. Your parent or guardian can ask us to delete your account at any time.")
      + PENDING,
      top=top_icon("back", "VerifyEmail.dc.html"),
      foot=A("Continue", "Today.dc.html") + A("Keep using it on this phone only", "Today.dc.html", "secondary"))
lap_center("LaptopParentConsent", "Parent or guardian OK on a laptop", "Saving your plan: parent or guardian OK (ages 13 to 17)",
           H1("A parent or guardian's OK", 28)
           + P("Because you're under 18, a parent or guardian needs to agree before anything is saved to your account online. Until then, your plan works on this device only.", 16)
           + TICK(TICK_TEXT, checked=False, size=15)
           + NOTE("We save this answer with the date and time. Your parent or guardian can ask us to delete your account at any time.", 14)
           + PENDING
           + ROW(A("Continue", "LaptopToday.dc.html", extra="; flex-grow: 1"), A("Keep using it on this device only", "LaptopToday.dc.html", "secondary"), gap=12),
           maxw=620)

PACK = ["Start with 2 or 3 books, or a small bag of rice, packed tight so nothing shifts.",
        "Wear both straps for squats; hold it by the top handle or straps for rows.",
        "Add one book at a time, only when the app suggests it."]
SAFE = ["Check the straps and zip before every session.", "Keep it close to your body; never swing it.",
        "Put it down if a strap slips or your grip goes."]
phone("EquipmentPage", "Backpack", "Library: equipment guide (backpack)",
      MEDIA("Illustration: a school backpack packed with books, worn with both straps", 170) + H1("Backpack")
      + P("A normal school or work backpack. In version 1 it's the only added weight the app uses.")
      + COL(H2("How to load it", 16), BULLETS(PACK, 14), gap=8)
      + COL(H2("How heavy", 16), P("Light enough to do every rep with good form and a few to spare. The first workout checks it with you.", 14), gap=8)
      + COL(H2("Stay safe", 16), BULLETS(SAFE, 14), gap=8)
      + LABEL("Used in: backpack row, backpack overhead press, backpack curl, loaded squats"),
      top=top_icon("back", "Library.dc.html", label="Library"), gap=16)
lap_nav("LaptopEquipmentPage", "Backpack on a laptop", "Library: equipment guide (backpack)", "library",
        A("Back to the library", "LaptopLibrary.dc.html", "text", extra="; justify-content: flex-start; align-self: flex-start")
        + TWO(MEDIA("Illustration: a school backpack packed with books, worn with both straps", 300)
              + COL(H2("How heavy", 18), P("Light enough to do every rep with good form and a few to spare. The first workout checks it with you."), gap=8),
              COL(H1("Backpack", 32), P("A normal school or work backpack. In version 1 it's the only added weight the app uses.", 16), gap=8)
              + COL(H2("How to load it", 18), BULLETS(PACK), gap=8)
              + COL(H2("Stay safe", 18), BULLETS(SAFE), gap=8)
              + LABEL("Used in: backpack row, backpack overhead press, backpack curl, loaded squats")))

FEEL_TIP = "Too light: add a book next time. Too heavy: take one out. Never lift until you can't do another rep."
phone("WeightCheck", "Find your load", "A training day: find your load (first session with a loaded backpack)",
      MEDIA("Animation: backpack row", 190) + H1("Find your load", 24) + P("Backpack row · 2 sets of 10")
      + CARD(P("Do one set with 2 or 3 books in your backpack. Stop when you could still do about 4 more good reps.", 14), fill=True, pad=14)
      + CHIPS("How did that feel?", ["Too light", "About right", "Too heavy"], "wfeel", sel=(1,)) + NOTE(FEEL_TIP),
      top=top_icon("close", "Workout.dc.html", label="Exercise 3 of 6"), foot=A("Next set", "Workout.dc.html"), gap=14)
lap_focus("LaptopWeightCheck", "Find your load on a laptop", "A training day: find your load (first session with a loaded backpack)",
          lap_top("LaptopWorkout.dc.html"),
          TWO(MEDIA("Animation: backpack row", 380),
              COL(H1("Find your load", 32), P("Backpack row · 2 sets of 10", 16),
                  CARD(P("Do one set with 2 or 3 books in your backpack. Stop when you could still do about 4 more good reps.", 15), fill=True),
                  CHIPS("How did that feel?", ["Too light", "About right", "Too heavy"], "lwfeel", sel=(1,)), NOTE(FEEL_TIP, 14), gap=16)),
          foot=A("Next set", "LaptopWorkout.dc.html", extra="; padding: 0 40px"), right=LABEL("Exercise 3 of 6"))
REBUILT = {fn: theme.colorize(html) for fn, (html, _) in PAGES.items()}
TITLES = {fn: board for fn, (_, board) in PAGES.items()}

# ---------------------------------------------------------------- text edits on coloured screens
E = []
def ed(fn, old, new, n=1):
    E.append(("s", fn + ".dc.html", old, new, n))
def rx(fn, pat, new, n=1):
    E.append(("r", fn + ".dc.html", pat, new, n))

CHIP = '<label style="display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: 22px; font-size: 14px"><input type="checkbox"> {}</label>'
BOX = '<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 12px; font-size: 15px"><input type="checkbox"> {}</label>'
for f in ("WhereWhen", "LaptopWhereWhen"):
    ed(f, "\n".join(CHIP.format(x) for x in ("Water bottles", "Dumbbells", "Resistance bands", "None of these")), CHIP.format("None of these"))
    ed(f, CHIP.format("Table or counter"), "\n".join(CHIP.format(x) for x in ("Wall", "Table or counter", "Doorway")))
    ed(f, "“None of these” clears the others. A wall and a doorway are assumed.", "“None of these” clears the others.")
ed("WhereWhen", 'href="EquipmentDetails.dc.html"', 'href="Habits.dc.html"')
ed("LaptopWhereWhen", 'href="LaptopEquipmentDetails.dc.html"', 'href="LaptopHabits.dc.html"')
ed("LaptopProfileEdit", "\n".join(BOX.format(x) for x in ("Water bottles", "Dumbbells", "Resistance bands")), BOX.format("Wall"))
ed("LaptopProfileEdit", BOX.format("Table or counter"), BOX.format("Table or counter") + "\n" + BOX.format("Doorway"))
for f in ("Library", "LaptopLibrary"):
    ed(f, "Equipment guides: what each item looks like, and how to make your own", "Equipment guides: what each item looks like, and how to use it safely")

for f in ("MakeHarder", "LaptopMakeHarder"):
    ed(f, "Pick the exercises you'd like a harder version of. Sets and minutes stay the same.",
       "Pick the exercises you'd like a harder version of. Nothing changes today: your choice starts at your next step-up, when your weekly reviews allow it.")
    ed(f, "A “Too hard” weekly review puts these back. Step-ups still follow your weekly reviews.",
       "Your choice is the step-up, never extra on top of one. Two “Too hard” reviews still move you down first.")
    ed(f, ">Use harder versions<", ">Save my choice<")
for f in ("ChangePlan", "LaptopChangePlan"):
    ed(f, "Pick new minutes, and we trim the plan", "Today's workout is shortened; your plan stays the same")

for f in ("SavePlan", "LaptopSavePlan"):
    ed(f, "A parent or guardian confirms by email before anything is saved to your account.",
       "You'll tick a box to confirm a parent or guardian agrees before anything is saved to your account.")
for f in ("Consent", "LaptopConsent"):
    ed(f, "A parent or guardian confirms by email later, when you save your plan.",
       "When you save your plan, you'll confirm that a parent or guardian agrees.")

for f in ("Leaderboard", "LaptopLeaderboard", "LeaderboardState", "LaptopLeaderboardState"):
    ed(f, ">Lagos<", ">Nigeria<")
for f in ("Leaderboard", "LaptopLeaderboard"):
    ed(f, "At most 117 points a week. Teens are ranked only with teens.", "At most 117 points a week. For ages 18 and over for now.")
for f in ("LeaderboardState", "LaptopLeaderboardState"):
    ed(f, "Your rank in Lagos", "Your rank in Nigeria")
    ed(f, "212th of 1,840 · 37 points", "212th of 3,320 · 37 points")
    ed(f, "Top 50 shown. Everyone works the same way, across all states and countries. Ages 13 to 17 see a teens-only board.",
       "Top 50 shown. Everyone works the same way, in every country. For ages 18 and over for now.")
for f in ("JoinLeaderboard", "LaptopJoinLeaderboard"):
    ed(f, "Compete in a small weekly group, in your state, and with everyone. Every week is a fresh start.",
       "Compete with everyone, and in your country if you like. Every week is a fresh start.")
    ed(f, "Others see: your nickname, initials, state and points", "Others see: your nickname, initials and points")
    ed(f, "Never shown: your level, plan, health answers or photo", "Never shown: your age, gender, location, level, plan, health answers or photo")
    ed(f, "Ages 13 to 17 are only ranked with other teens", "For ages 18 and over for now")
    ed(f, "Used only for state rankings. Change or remove it any time in Privacy.", "Used only for the country board. Change or remove it any time in Privacy.")
    rx(f, r'<div style="display: flex; flex-direction: column; gap: 8px"><label for="l?js"[^>]*>Your state</label><select id="l?js".*?</select></div>', "")
for f in ("Privacy", "LaptopPrivacy"):
    ed(f, "Nickname, state and points only", "Nickname and points only")
    ed(f, "Lagos, Nigeria · only for state rankings", "Nigeria · only for the country board")

ed("AdminOverview", "23 teens waiting for a parent", "23 teens without a parent's OK yet")
ed("AdminOverview", "Lagos has the most members (1,840)", "Nigeria has the most members (3,320)")
ed("AdminPeople", ">Teens waiting for a parent<", ">Teens without a parent's OK yet<")
ed("AdminPeople", "who shared a state", "who shared a country")
ed("AdminPeople", "All 37 states and other countries", "All countries")
BAR = (r'<span>{}</span><span style="color: var\(--text3\)">{}</span></div>'
       r'(<div style="height: 8px; border-radius: 4px; background: var\(--line\)"><div style="width: )\d+%')
for old, oval, new, nval, w in (("Lagos", "1,840", "Nigeria", "3,320", 84), ("FCT \\(Abuja\\)", "612", "Ghana", "250", 6),
                                ("Rivers", "388", "United Kingdom", "140", 4), ("Oyo", "301", "United States", "100", 3), ("Kano", "244", "Kenya", "60", 2)):
    rx("AdminPeople", BAR.format(old, oval), f'<span>{new}</span><span style="color: var(--text3)">{nval}</span></div>\\g<1>{w}%')
ed("AdminLeaderboard", ">Shared a state<", ">Shared a country<")
ed("AdminLeaderboard", ">Leader of each state<", ">Leader of each country<")
ed("AdminLeaderboard", ">State</th>", ">Country</th>", 2)
ed("AdminLeaderboard", "All 36 states and the FCT. Sorted by members. Click a state to see its top 50.",
   "Every country with members. Sorted by members. Click a country to see its top 50.")
def row(fn, old, new):
    pat = "<tr>" + "".join(r"(<td[^>]*>)" + re.escape(c) + "</td>" for c in old) + "</tr>"
    E.append(("f", fn + ".dc.html", pat, lambda m, new=new: "<tr>" + "".join(m.group(i + 1) + c + "</td>" for i, c in enumerate(new)) + "</tr>", 1))
for old, new in ((("Lagos", "Tunde_runs", "110", "1,840"), ("Nigeria", "Tunde_runs", "110", "3,320")),
                 (("FCT (Abuja)", "Amaka_A", "110", "612"), ("Ghana", "Kofi", "110", "250")),
                 (("Rivers", "Ebi", "108", "388"), ("United Kingdom", "Jo_uk", "108", "140")),
                 (("Oyo", "Seyi.fit", "107", "301"), ("United States", "Sam_us", "107", "100")),
                 (("Kano", "Musa", "106", "244"), ("Kenya", "Wanjiru", "106", "60")),
                 (("Kaduna", "Hauwa", "105", "190"), ("South Africa", "Thandi", "105", "40")),
                 (("Enugu", "Obinna", "104", "176"), ("Canada", "Dayo_ca", "104", "25")),
                 (("Ogun", "Bisi", "104", "170"), ("Cameroon", "Ngozi", "104", "15")),
                 (("1", "Tunde_runs", "Lagos", "110"), ("1", "Tunde_runs", "Nigeria", "110")),
                 (("2", "Amaka_A", "FCT", "110"), ("2", "Amaka_A", "Nigeria", "110")),
                 (("3", "Kemi", "Lagos", "109"), ("3", "Kemi", "Nigeria", "109")),
                 (("4", "Ebi", "Rivers", "108"), ("4", "Ebi", "Nigeria", "108")),
                 (("5", "Seyi.fit", "Oyo", "107"), ("5", "Seyi.fit", "Nigeria", "107"))):
    row("AdminLeaderboard", old, new)

# ---------------------------------------------------------------- apply
def rd(fn):
    return open(os.path.join(SCREENS, fn), encoding="utf-8").read()
problems = []
for light, dark in DARK.items():
    if theme.make_dark(rd(light), DARK) != rd(dark):
        problems.append(f"{dark} is not a plain dark copy")
out = dict(REBUILT)
for kind, fn, old, new, n in E:
    t = out.get(fn) or rd(fn)
    found = t.count(old) if kind == "s" else len(re.findall(old, t, re.S))
    if found != n:
        problems.append(f"{fn}: expected {n}, found {found}: {old[:90]!r}")
        continue
    out[fn] = t.replace(old, new) if kind == "s" else re.sub(old, new, t, flags=re.S)
for fn in list(out):
    if fn in DARK:
        out[DARK[fn]] = theme.make_dark(out[fn], DARK)

canvas = json.load(open(os.path.join(SCREENS, "canvas.json"), encoding="utf-8"))
for fn in REMOVE:
    canvas["boards"].pop(fn, None)
canvas["order"] = [f for f in canvas["order"] if f not in REMOVE]
for fn, title in TITLES.items():
    canvas["boards"][fn]["title"] = title
rows = {}
for f, b in canvas["boards"].items():
    if b["y"] >= canvas["notes"]["p6"]["y"]:
        rows.setdefault(b["y"], []).append(f)
for y, fs in rows.items():                                   # close the gaps left by the removed boards
    step = 470 if canvas["boards"][fs[0]]["w"] == 390 else 1360
    for i, f in enumerate(sorted(fs, key=lambda f: canvas["boards"][f]["x"])):
        canvas["boards"][f]["x"] = i * step
canvas["notes"]["p6"]["text"] = "Phone: new for 9 Nov 2026, updated 11 Nov (harder versions, changing your plan, quick workouts, beginner course)"
canvas["notes"]["l8"]["text"] = "Laptop: new for 9 Nov 2026, updated 11 Nov"

names = (set(os.listdir(SCREENS)) | set(out)) - set(REMOVE)
for fn in names:
    if fn.endswith(".dc.html"):
        t = out.get(fn) or rd(fn)
        for h in set(re.findall(r'href="([^"#]+\.dc\.html)"', t)):
            if h not in names:
                problems.append(f"{fn}: link to {h}, which is missing or removed")
for fn, t in REBUILT.items():
    if re.search(r"#(1F1F1F|3A3A37|5C5C58|C9C9C5|D6D6D3|E4E4E1|F2F2F0|FFFFFF)", t.split("</helmet>")[1]):
        problems.append(f"{fn}: a grey wasn't coloured")
print(f"rebuilt {len(REBUILT)}, edited {len(out) - len(REBUILT)} (dark copies included), removing {len(REMOVE)} | problems: {problems or 'none'}")
if WRITE and not problems:
    os.makedirs(BACKUP, exist_ok=True)
    for fn in list(out) + REMOVE + ["canvas.json"]:
        if os.path.exists(os.path.join(SCREENS, fn)):
            shutil.copy2(os.path.join(SCREENS, fn), os.path.join(BACKUP, fn))
    for fn, t in out.items():
        with open(os.path.join(SCREENS, fn), "w", encoding="utf-8", newline="\n") as f:
            f.write(t)
    for fn in REMOVE:
        os.remove(os.path.join(SCREENS, fn))
    with open(os.path.join(SCREENS, "canvas.json"), "w", encoding="utf-8") as f:
        json.dump(canvas, f, indent=2, ensure_ascii=False)
    print("written:", ", ".join(sorted(f[:-8] for f in out)), "| removed:", ", ".join(REMOVE))
