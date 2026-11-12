import os, re, json, sys
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import pages_phone, pages_laptop, pages_admin, looks  # noqa: F401  (they fill PAGES)

DRY = "--dry" in sys.argv
CHANGED = set(PAGES)


def rd(fn):
    with open(os.path.join(D, fn), encoding="utf-8") as f:
        return f.read()


def wr(fn, t):
    with open(os.path.join(D, fn), "w", encoding="utf-8", newline="\n") as f:
        f.write(t)


# ---------- edits to existing pages ----------
EDITS = []          # (file, old, new)
LINE_EDITS = []     # (file, text on the line, old href, new href)
INSERT_BEFORE_FIELDSET = []  # (file, legend text, block)

def ed(fn, old, new):
    EDITS.append((fn + ".dc.html", old, new))

def relink(fn, text, old, new):
    LINE_EDITS.append((fn + ".dc.html", text, old, new))

SOMETHING_HURTS_BTN = '<button type="button" style="height: 48px; border: 1px solid #8A8A86; border-radius: 14px; background: #FFFFFF; color: #1F1F1F; font-size: 15px; font-weight: 500; font-family: inherit">Something hurts</button>'
def hurts_link(target):
    return f'<a href="{target}" style="display: flex; align-items: center; justify-content: center; height: 48px; border: 1px solid #8A8A86; border-radius: 14px; background: #FFFFFF; color: #1F1F1F; font-size: 15px; font-weight: 500; text-decoration: none">Something hurts</a>'

def fall_block(size=14):
    lab = lambda t: f'<label style="display: flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 10px; border: 1px solid #C9C9C5; border-radius: 10px; font-size: {size}px"><input type="radio" name="fall"> {t}</label>'
    return ('<div style="display: flex; flex-direction: column; gap: 4px; padding: 10px 14px; border: 1px dashed #C9C9C5; border-radius: 14px">'
            + ONLYIF("Only for ages 65 and over") +
            '<fieldset style="border: 0; margin: 0; padding: 0; display: flex; align-items: center; gap: 10px">'
            '<legend style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Have you had a fall in the last year?</legend>'
            f'<span aria-hidden="true" style="flex-grow: 1; font-size: {size}px; line-height: 1.4">Had a fall in the last year?</span>{lab("Yes")}{lab("No")}</fieldset></div>')

TEEN_NOTE = CARD(ONLYIF("Only for ages 13 to 17"),
                 P("You'll need a parent's or guardian's OK when you save your plan. Under 13? Please use the app with a parent or guardian.", 14),
                 fill=True, pad=14, gap=6)

def points_card(href, size=14, laptop=False):
    pad = "16px 18px" if laptop else "12px 14px"
    return (f'<a href="{href}" style="display: flex; align-items: center; gap: 10px; padding: {pad}; border: 1px solid #D6D6D3; border-radius: 16px; text-decoration: none">'
            f'<span style="flex-shrink: 0; display: flex">{svg("trophy", 22)}</span>'
            f'<span style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 12px; color: #5C5C58">This week</span>'
            f'<span style="font-size: {size}px; font-weight: 600">22 points · 4th</span></span>{svg("chev", 16, 2)}</a>')

SD_POINTS = lambda href, pad: (f'<a href="{href}" style="display: flex; align-items: center; gap: 12px; padding: {pad}; border-radius: 16px; background: #F2F2F0; text-decoration: none">'
                              f'<span style="flex-shrink: 0; display: flex">{svg("trophy", 24)}</span><span style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px">'
                              '<span style="font-size: 18px; font-weight: 600">+22 points</span><span style="font-size: 13px; color: #5C5C58">20 for the session, 2 for the check-in · 4th in your group</span></span>'
                              f'{svg("chev", 18, 2)}</a>')

# Phone
ed("Main", 'text-decoration: none">Get started</a>',
   'text-decoration: none">Get started</a>\n<a href="SignIn.dc.html" style="display: flex; align-items: center; justify-content: center; min-height: 44px; font-size: 15px; font-weight: 500">I already have an account</a>')
ed("AboutYou", 'href="HealthCheck.dc.html"', 'href="Consent.dc.html"')
ed("AboutYou", 'We use this only to show the questions that apply to you.</p>', 'We use this only to show the questions that apply to you.</p>\n' + TEEN_NOTE)
ed("HealthCheck", 'href="AboutYou.dc.html"', 'href="Consent.dc.html"')
ed("StartingPoint", '<div style="font-size: 14px; color: #5C5C58">Below: have you tried working out before',
   fall_block() + '\n<div style="font-size: 14px; color: #5C5C58">Below: have you tried working out before')
# 8 Nov: the added notes made these two screens taller than the phone; tighten and let them scroll
ed("AboutYou", 'flex-grow: 1; display: flex; flex-direction: column; gap: 28px; padding: 16px 24px"',
   'flex-grow: 1; min-height: 0; display: flex; flex-direction: column; gap: 16px; padding: 12px 24px; overflow-y: auto"')
ed("StartingPoint", 'gap: 20px; padding: 12px 24px; overflow: hidden"', 'gap: 14px; padding: 8px 24px; overflow-y: auto; min-height: 0"')
EDITS.append(("StartingPoint.dc.html", 'min-height: 48px; padding: 0 14px; border', 'min-height: 44px; padding: 0 14px; border', "all"))
ed("YourPlan", 'href="Today.dc.html"', 'href="SavePlan.dc.html"')
ed("Reminders", 'href="Today.dc.html"', 'href="SavePlan.dc.html"')
MOVE = ('<div style="display: flex; align-items: center; gap: 12px; padding: 14px 16px; border: 1px solid #D6D6D3; border-radius: 16px; font-size: 14px; line-height: 1.4; color: #3A3A37">\n'
        '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0"><circle cx="13" cy="4" r="2"></circle><path d="M8 21l3-6 3 3v3M11 15l1-5 4 3 3-1M12 10l-4 1-2 3"></path></svg>\n'
        '<span>Movement break: stand up and walk for 2 minutes after long sitting.</span>\n</div>')
MOVE_SMALL = ('<div style="display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1px solid #D6D6D3; border-radius: 16px; font-size: 13px; line-height: 1.35; color: #3A3A37">'
              f'<span style="flex-shrink: 0; display: flex">{svg("walk", 22)}</span><span>Movement break: walk 2 minutes after long sitting</span></div>')
ed("Today", MOVE, GRID(MOVE_SMALL, points_card("Leaderboard.dc.html"), cols=2, gap=10))
ed("CheckIn", 'href="Workout.dc.html"', 'href="CheckInResult.dc.html"')
ed("Workout", SOMETHING_HURTS_BTN, hurts_link("SomethingHurts.dc.html"))
ed("Rest", SOMETHING_HURTS_BTN, hurts_link("SomethingHurts.dc.html"))
ed("SessionDone", '<div style="padding: 14px; border: 2px dashed #C9C9C5; border-radius: 14px; font-size: 14px; color: #5C5C58; text-align: center">[Points earned: designed later, with the leaderboard]</div>',
   SD_POINTS("Leaderboard.dc.html", "14px 16px"))
relink("WeeklyReview", ">Save</a>", "Today.dc.html", "WeekResult.dc.html")
ed("LessonsList", '<a href="Quiz.dc.html"', '<a href="Lesson.dc.html"')
ed("Quiz", 'href="Quiz.dc.html"', 'href="QuizResult.dc.html"')
ed("Exercise", 'href="Quiz.dc.html"', 'href="Lesson.dc.html"')
relink("RestDay", "A 3-minute lesson for today", "LessonsList.dc.html", "Lesson.dc.html")
relink("ProfileEdit", "Save and see what changed", "Profile.dc.html", "WhatChanged.dc.html")
PBTN = '<button type="button" style="min-height: 48px; border: 1px solid #C9C9C5; border-radius: 12px; background: #FFFFFF; font-size: 14px; font-weight: 500; font-family: inherit; color: #1F1F1F">{}</button>'
PLINK = lambda t, h: f'<a href="{h}" style="display: flex; align-items: center; justify-content: center; min-height: 48px; box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 12px; background: #FFFFFF; font-size: 14px; font-weight: 500; color: #1F1F1F; text-decoration: none">{t}</a>'
ed("Profile", "\n".join(PBTN.format(t) for t in ["Reminders", "History", "Appearance: match phone", "Privacy"]),
   "\n".join([PLINK("Account", "Account.dc.html"), PLINK("Leaderboard", "Leaderboard.dc.html"), PLINK("Reminders", "RemindersSettings.dc.html"),
              PLINK("History", "History.dc.html"), PBTN.format("Appearance: match phone"), PLINK("Privacy", "Privacy.dc.html")]))

# Laptop
ed("LaptopOnboarding", 'href="LaptopHealthCheck.dc.html"', 'href="LaptopConsent.dc.html"')
ed("LaptopOnboarding", 'text-decoration: none">Next</a>',
   'text-decoration: none">Next</a>\n<a href="LaptopSignIn.dc.html" style="display: flex; align-items: center; justify-content: center; min-height: 52px; padding: 0 16px; font-size: 15px; font-weight: 500">I already have an account</a>')
ed("LaptopOnboarding", '</fieldset>\n<div style="display: flex; gap: 12px; flex-wrap: wrap">', '</fieldset>\n' + TEEN_NOTE + '\n<div style="display: flex; gap: 12px; flex-wrap: wrap">')
ed("LaptopHealthCheck", 'href="LaptopOnboarding.dc.html"', 'href="LaptopConsent.dc.html"')
ed("LaptopHealthCheck", 'Prototype only: the screen a risky "yes" leads to</a>',
   'Prototype only: the screen a risky "yes" leads to</a>\n' + PROTO("the pregnancy questions (after a \"yes\" to the last question)", "LaptopPregnancy.dc.html"))
INSERT_BEFORE_FIELDSET.append(("LaptopStartingPoint.dc.html", "Have you tried working out before?", fall_block(15)))
ed("LaptopYourPlan", 'href="LaptopToday.dc.html"', 'href="LaptopSavePlan.dc.html"')
ed("LaptopReminders", 'href="LaptopToday.dc.html"', 'href="LaptopSavePlan.dc.html"')
ed("LaptopCheckIn", 'href="LaptopWorkout.dc.html"', 'href="LaptopCheckInResult.dc.html"')
ed("LaptopWorkout", SOMETHING_HURTS_BTN, hurts_link("LaptopSomethingHurts.dc.html"))
ed("LaptopRest", SOMETHING_HURTS_BTN, hurts_link("LaptopSomethingHurts.dc.html"))
ed("LaptopSessionDone", '<div style="padding: 16px; border: 2px dashed #C9C9C5; border-radius: 16px; font-size: 14px; color: #5C5C58; text-align: center">[Points earned: designed later, with the leaderboard]</div>',
   SD_POINTS("LaptopLeaderboard.dc.html", "16px 18px"))
relink("LaptopWeeklyReview", ">Save</a>", "LaptopToday.dc.html", "LaptopWeekResult.dc.html")
ed("LaptopLessons", '<a href="LaptopQuiz.dc.html"', '<a href="LaptopLesson.dc.html"')
relink("LaptopQuiz", "Next question", "LaptopQuiz.dc.html", "LaptopQuizResult.dc.html")
relink("LaptopQuiz", "Read it again", "LaptopLessons.dc.html", "LaptopLesson.dc.html")
ed("LaptopExercise", 'href="LaptopQuiz.dc.html"', 'href="LaptopLesson.dc.html"')
relink("LaptopRestDay", "A 3-minute lesson for today", "LaptopLessons.dc.html", "LaptopLesson.dc.html")
ed("LaptopToday", 'href="LaptopQuiz.dc.html"', 'href="LaptopLesson.dc.html"')
ed("LaptopToday", 'Movement break: stand up and walk for 2 minutes after long sitting.</div>',
   'Movement break: stand up and walk for 2 minutes after long sitting.</div>\n' + points_card("LaptopLeaderboard.dc.html", 16, True))
ed("LaptopToday", ">Prototype only: Sunday's review</a>",
   ">Prototype only: Sunday's review</a>\n" + PROTO("everything else", "LaptopShortcuts.dc.html").replace('style="display: flex;', 'style="flex: 1 1 160px; display: flex;'))
relink("LaptopProfileEdit", "Save and see what changed", "LaptopProfile.dc.html", "LaptopWhatChanged.dc.html")
LBTN = '<button type="button" style="min-height: 44px; padding: 0 18px; border: 1px solid #C9C9C5; border-radius: 12px; background: #FFFFFF; font-size: 15px; font-weight: 500; font-family: inherit; color: #1F1F1F">{}</button>'
LLINK = lambda t, h: f'<a href="{h}" style="display: flex; align-items: center; min-height: 44px; padding: 0 18px; box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 12px; font-size: 15px; font-weight: 500; text-decoration: none">{t}</a>'
ed("LaptopProfile", "\n".join(LBTN.format(t) for t in ["Reminders", "History", "Privacy"]),
   "\n".join([LLINK("Account", "LaptopAccount.dc.html"), LLINK("Leaderboard", "LaptopLeaderboard.dc.html"), LLINK("Reminders", "LaptopRemindersSettings.dc.html"),
              LLINK("History", "LaptopHistory.dc.html"), LLINK("Privacy", "LaptopPrivacy.dc.html")]))

problems = []
texts = {}
def get(fn):
    if fn not in texts:
        texts[fn] = rd(fn)
    return texts[fn]

for e in EDITS:
    fn, old, new = e[:3]
    t = get(fn)
    if len(e) == 4:  # replace every match
        if old in t:
            texts[fn] = t.replace(old, new)
            CHANGED.add(fn)
        continue
    if new in t:
        continue  # already applied
    n = t.count(old)
    if n == 0 and 'class="t-light"' in t:
        continue  # applied before the page was coloured
    if n != 1:
        problems.append(f"{fn}: expected 1 match, found {n}: {old[:70]}")
        continue
    texts[fn] = t.replace(old, new)
    CHANGED.add(fn)

for fn, text, old, new in LINE_EDITS:
    lines = get(fn).split("\n")
    hits = [i for i, l in enumerate(lines) if text in l]
    if len(hits) != 1:
        problems.append(f"{fn}: line with '{text}' found {len(hits)} times"); continue
    l = lines[hits[0]]
    if f'href="{new}"' in l:
        continue
    if l.count(f'href="{old}"') != 1:
        problems.append(f"{fn}: '{text}' line lacks href {old}"); continue
    lines[hits[0]] = l.replace(f'href="{old}"', f'href="{new}"')
    texts[fn] = "\n".join(lines)
    CHANGED.add(fn)

for fn, legend, block in INSERT_BEFORE_FIELDSET:
    t = get(fn)
    if "Had a fall in the last year?" in t:
        continue
    lines = t.split("\n")
    i = next((k for k, l in enumerate(lines) if legend in l), None)
    j = next((k for k in range(i, -1, -1) if lines[k].lstrip().startswith("<fieldset")), None) if i is not None else None
    if j is None:
        problems.append(f"{fn}: no fieldset before '{legend}'"); continue
    lines.insert(j, block)
    texts[fn] = "\n".join(lines)
    CHANGED.add(fn)

if problems:
    print("EDIT PROBLEMS:\n  " + "\n  ".join(problems))
    sys.exit(1)

# ---------- canvas layout ----------
canvas = json.loads(rd("canvas.json"))
old_boards = canvas["boards"]
titles = {fn: b["title"] for fn, b in old_boards.items()}
for fn, (_, board) in PAGES.items():
    titles[fn] = board
titles["RedFlag.dc.html"] = "If a red flag: see a doctor first"

# ---------- colour (Direction A, Fresh green) and dark copies ----------
import theme
on_disk = {f for f in os.listdir(D) if f.endswith(".dc.html")} | set(PAGES)
DARK_BASES = ph_ = [x + ".dc.html" for x in "Main AboutYou HealthCheck YourPlan Today CheckIn Workout Rest SessionDone MyPlan Library Exercise LessonsList Profile Leaderboard".split()]
DARK_LAP = [x + ".dc.html" for x in "LaptopToday LaptopWorkout LaptopRest LaptopPlan LaptopProfile AdminOverview".split()]
dark_name = lambda f: f.replace(".dc.html", "Dark.dc.html")
names = {f: dark_name(f) for f in DARK_BASES + DARK_LAP}
FINAL = {}
for fn in on_disk:
    if fn.endswith("Dark.dc.html"):
        continue
    raw = PAGES[fn][0] if fn in PAGES else get(fn)
    FINAL[fn] = raw if fn.startswith("Look") else theme.colorize(raw)
for f, dn in names.items():
    FINAL[dn] = theme.make_dark(FINAL[f], names)
    titles[dn] = "Dark: " + titles[f]

ph = lambda s: [x + ".dc.html" for x in s.split()]
PHONE_ROWS = [
    ("Phone: onboarding", ph("Main AboutYou Under13 Consent HealthCheck Pregnancy AfterBirth WaitClearance RedFlag StartingPoint Goal WhereWhen Habits Building YourPlan Reminders")),
    ("Phone: saving your plan and signing in", ph("SavePlan CreateAccount VerifyEmail ParentConsent SignIn ForgotPassword ResetPassword RecoverAccount")),
    ("Phone: a training day", ph("Today TodayPrompt CheckIn CheckInResult NoWorkoutToday Unwell WarmUp Workout SomethingHurts Rest SessionDone WeeklyReview WeekResult RestDay")),
    ("Phone: the tabs", ph("MyPlan Library Exercise LessonsList Lesson Quiz QuizResult Profile ProfileEdit WhatChanged StartOver")),
    ("Phone: Me, leaderboard and privacy", ph("Leaderboard LeaderboardState JoinLeaderboard Account Privacy DeleteAccount RemindersSettings History Shortcuts")),
]
lp = lambda s: [("Laptop" + x if not x.startswith("Admin") else x) + ".dc.html" for x in s.split()]
LAP_SECTIONS = [
    ("Laptop: onboarding", lp("Onboarding Under13 Consent HealthCheck Pregnancy AfterBirth WaitClearance RedFlag StartingPoint Goal WhereWhen Habits Building YourPlan Reminders")),
    ("Laptop: saving your plan and signing in", lp("SavePlan CreateAccount VerifyEmail ParentConsent SignIn ForgotPassword ResetPassword RecoverAccount")),
    ("Laptop: a training day", lp("Today TodayPrompt CheckIn CheckInResult NoWorkoutToday Unwell WarmUp Workout SomethingHurts Rest SessionDone WeeklyReview WeekResult RestDay")),
    ("Laptop: the tabs", lp("Plan Library Exercise Lessons Lesson Quiz QuizResult Profile ProfileEdit WhatChanged StartOver")),
    ("Laptop: Me, leaderboard and privacy", lp("Leaderboard LeaderboardState JoinLeaderboard Account Privacy DeleteAccount RemindersSettings History Shortcuts")),
    ("Admin site: insights and content (laptop, staff only)", lp("AdminOverview AdminPeople AdminTraining AdminLeaderboard AdminExercises AdminExerciseEdit AdminMedia AdminLessons AdminLessonEdit")),
    ("Admin site: community, team, settings, and what each role sees", lp("AdminFeedback AdminAnnouncements AdminRequests AdminTeam AdminRoles AdminRoleEdit AdminSettings AdminSystem AdminAudit AdminProfile AdminEditorView AdminEditorProfile")),
]
boards, order, notes = {}, [], {}
LOOK_ROW = ["LookA.dc.html", "LookB.dc.html", "LookC.dc.html", "LookType.dc.html"]
x = 0
notes["look"] = {"x": 0, "y": -300, "text": "Look and feel: Direction A, Fresh green, chosen 8 Nov 2026 (B and C kept for reference)", "kind": "title1", "maxW": 8000}
for fn in LOOK_ROW:
    w, h = SIZES[fn]
    boards[fn] = {"x": x, "y": 0, "w": w, "h": h, "title": titles[fn], "is_interactive": False}
    order.append(fn)
    x += w + 160
y = max(SIZES[f][1] for f in LOOK_ROW) + 500
notes["dark"] = {"x": 0, "y": y - 300, "text": "Dark mode: the main screens (Me › Appearance › Dark, or Match my phone)", "kind": "title1", "maxW": 8000}
for k, f in enumerate(DARK_BASES):
    boards[names[f]] = {"x": k * 470, "y": y, "w": 390, "h": 844, "title": titles[names[f]], "is_interactive": True}
    order.append(names[f])
y += 1300
for k, f in enumerate(DARK_LAP):
    boards[names[f]] = {"x": k * 1360, "y": y, "w": 1280, "h": 860, "title": titles[names[f]], "expand": "fill", "is_interactive": True}
    order.append(names[f])
y += 860 + 640
for i, (title, row) in enumerate(PHONE_ROWS):
    notes[f"p{i + 1}"] = {"x": 0, "y": y - 300, "text": title, "kind": "title1", "maxW": len(row) * 470 - 80}
    for k, fn in enumerate(row):
        boards[fn] = {"x": k * 470, "y": y, "w": 390, "h": 844, "title": titles[fn], "is_interactive": True}
        order.append(fn)
    y += 1300
y += 200
for i, (title, items) in enumerate(LAP_SECTIONS):
    notes[f"l{i + 1}"] = {"x": 0, "y": y - 300, "text": title, "kind": "title1", "maxW": 6 * 1360 - 80}
    for k, fn in enumerate(items):
        r, c = divmod(k, 6)
        boards[fn] = {"x": c * 1360, "y": y + r * 980, "w": 1280, "h": 860, "title": titles[fn], "expand": "fill", "is_interactive": True}
        order.append(fn)
    y += ((len(items) - 1) // 6 + 1) * 980 + 300
# keep fields the canvas app adds itself (note widths and so on), so a rebuild doesn't fight it
old_notes = canvas.get("notes", {})
for k in notes:
    if k in old_notes:
        notes[k] = {**notes[k], **{kk: v for kk, v in old_notes[k].items() if kk not in ("x", "y", "text")}}
canvas["boards"], canvas["order"], canvas["notes"] = boards, order, notes
if "noteOrder" in canvas:
    canvas["noteOrder"] = [k for k in canvas["noteOrder"] if k in notes] + [k for k in notes if k not in canvas["noteOrder"]]
canvas["title"] = "Workout App Wireframes"

# ---------- checks ----------
allpages = FINAL
errs, inbound = [], {fn: 0 for fn in allpages}
for fn, t in allpages.items():
    lap = fn.startswith("Laptop") or fn.startswith("Admin")
    for h in re.findall(r'href="([^"]+\.dc\.html)"', t):
        if h not in allpages:
            errs.append(f"{fn} -> missing {h}")
            continue
        if h != fn:
            inbound[h] += 1
        tl = h.startswith("Laptop") or h.startswith("Admin")
        if lap != tl:
            errs.append(f"{fn} -> wrong platform {h}")
    for m in re.finditer(r'<(input|option|select|button|textarea)\b[^>]*\s(disabled|selected|checked|required|readonly)(?=[\s>])', t):
        errs.append(f"{fn}: bare attribute {m.group(2)}")
    if t.count("<x-dc>") != 1 or "data-dc-script" not in t:
        errs.append(f"{fn}: page skeleton broken")
    if not fn.startswith("Look"):
        left = sorted(set(re.findall(r"#(?:1F1F1F|3A3A37|5C5C58|8A8A86|8F8F8B|B9B9B5|C9C9C5|D6D6D3|E4E4E1|F2F2F0)\b", t)))
        if left:
            errs.append(f"{fn}: grey left after colouring {left}")
        if 'class="t-light"' not in t and 'class="t-dark"' not in t:
            errs.append(f"{fn}: no theme class")
missing_board = sorted(set(allpages) - set(boards))
extra_board = sorted(set(boards) - set(allpages))
entry = {"Main.dc.html", "LaptopOnboarding.dc.html", "Shortcuts.dc.html", "LaptopShortcuts.dc.html"} | set(LOOK_ROW) | set(names.values())
orphans = sorted(fn for fn, n in inbound.items() if n == 0 and fn not in entry)
print(f"pages: {len(allpages)} ({sum(1 for f in allpages if not f.startswith(('Laptop', 'Admin')))} phone, "
      f"{sum(1 for f in allpages if f.startswith('Laptop'))} laptop, {sum(1 for f in allpages if f.startswith('Admin'))} admin)")
print("new pages:", len(PAGES), "| edited existing:", len(CHANGED - set(PAGES)))
print("link errors:", errs or "none")
print("not on canvas:", missing_board or "none", "| on canvas but no file:", extra_board or "none")
print("no links in:", orphans or "none")
if errs or missing_board or extra_board:
    sys.exit(1)
def differs(fn, new):
    p = os.path.join(D, fn)
    return not os.path.exists(p) or rd(fn) != new

really = sorted(fn for fn, h in FINAL.items() if differs(fn, h))
canvas_text = json.dumps(canvas, indent=2, ensure_ascii=False)
if json.loads(rd("canvas.json")) != canvas:
    really.append("canvas.json")
print("files that really change:", len(really))
if not DRY:
    for fn in really:
        wr(fn, canvas_text if fn == "canvas.json" else FINAL[fn])
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "changed.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(really))
    print("written")
