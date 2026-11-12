"""9 Nov 2026: screens for the new features in 'Home equipment and new features (9 Nov 2026).md'.

Builds 9 phone screens and 9 laptop pages with the same parts as the other screens (lib.py), colours them
(theme.py), links them in from the existing screens, rebuilds the dark copies of any edited screen, and adds
two new rows to canvas.json.

Usage: python pages_9nov.py <screens folder>        (dry run: checks only)
       python pages_9nov.py <screens folder> --write
"""
import json, os, re, sys
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *          # noqa: F401,F403  (grey parts; theme turns them green)
import theme

SCREENS = sys.argv[1]
WRITE = "--write" in sys.argv
DARK = {f"{n}.dc.html": f"{n}Dark.dc.html" for n in [
    "AboutYou", "AdminOverview", "CheckIn", "Exercise", "HealthCheck", "LaptopPlan", "LaptopProfile", "LaptopRest", "LaptopToday",
    "LaptopWorkout", "Leaderboard", "LessonsList", "Library", "Main", "MyPlan", "Profile", "Rest", "SessionDone", "Today", "Workout", "YourPlan"]}


def dashed(*inner):
    return CARD(*inner, dashed=True, gap=8, pad=14)


def opts(legend, items, name, kind="radio", sel=(0,), size=15, minh=52):
    """A fieldset of options, each with an optional second line: items are (text, sub)."""
    rows = "".join(OPT(t, name, i in sel, minh, size, False, kind, s) for i, (t, s) in enumerate(items))
    return (f'<fieldset style="border: 0; margin: 0; padding: 0"><legend style="font-size: 15px; font-weight: 500; line-height: 1.4; padding: 0; margin-bottom: 10px">{legend}</legend>'
            f'<div style="display: flex; flex-direction: column; gap: 10px">{rows}</div></fieldset>')


def CHIPS(legend, items, name, sel=(0,), kind="radio", size=14):
    """Pill-shaped choices that wrap, like the equipment list in Where and when."""
    pills = ""
    for i, t in enumerate(items):
        on = i in sel
        st = "border: 2px solid #1F1F1F; background: #F2F2F0" if on else "border: 1px solid #C9C9C5"
        pills += (f'<label style="display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; {st}; border-radius: 22px; font-size: {size}px">'
                  f'<input type="{kind}" name="{name}"{" " + DC if on else ""}> {t}</label>')
    return (f'<fieldset style="border: 0; margin: 0; padding: 0"><legend style="font-size: 15px; font-weight: 500; line-height: 1.4; padding: 0; margin-bottom: 10px">{legend}</legend>'
            f'<div style="display: flex; flex-wrap: wrap; gap: 8px">{pills}</div></fieldset>')


def progress(done, total, label):
    pct = round(100 * done / total)
    return (f'<div style="display: flex; flex-direction: column; gap: 6px"><div style="font-size: 13px; color: #5C5C58">{label}</div>'
            f'<div style="height: 8px; border-radius: 4px; background: #E4E4E1"><div style="width: {pct}%; height: 8px; border-radius: 4px; background: #1F1F1F"></div></div></div>')


# ---------------------------------------------------------------- shared content
EQUIP_WHY = "Your items decide which exercises and weights fit you. Only what you tick is used, and every exercise has a no-equipment version."
BOTTLES = lambda: CHIPS("Water bottles: what size?", ["0.5 litre", "1.5 litre"], "bottle", sel=(1,))
DUMBBELLS = lambda: CHIPS("Dumbbells: your heaviest pair?", ["Up to 5 kg", "6 to 12 kg", "Over 12 kg"], "dumb")
BANDS = lambda: CHIPS("Resistance bands: which strengths?", ["Light", "Medium", "Heavy"], "band", sel=(0, 1), kind="checkbox")
LENGTH = lambda n: CHIPS("How long?", ["10 min", "20 min", "30 min"], n)
PLACE = lambda n: CHIPS("Where?", ["Small space indoors", "Room to move", "Outside"], n)
FOCUS = lambda n: CHIPS("Focus (optional)", ["Full body", "Arms", "Core", "Legs", "Glutes"], n, kind="checkbox")
LEVEL = lambda n: CHIPS("Level", ["Gentle", "Moderate", "Challenging"], n)
FEEL = lambda n: CHIPS("How did that feel?", ["Too light", "About right", "Too heavy"], n, sel=(1,))
MAKESHIFT = lambda: RADIOS("Can you make your own weights?", ["Yes, show me how", "No, only what I have"], 0, "makeshift", cols=1, minh=48)
MAKESHIFT_NOTE = "For example water bottles filled with water or sand, or a backpack with books. The library shows how."

HARDER_ITEMS = [("Wall push-up", "→ Incline push-up, hands on a table"),
                ("Sit to stand", "→ Bodyweight squat, no chair"),
                ("Glute bridge", "→ Single-leg glute bridge"),
                ("Dead bug", "→ Dead bug with straight legs")]
HARDER_NOTE = "A “Too hard” weekly review puts these back. Step-ups still follow your weekly reviews."
BEFORE4 = "Harder versions open in week 4. Your body needs 3 weeks to get used to this step first."
FIRST = "First time? Read 2 short lessons: “Slow and steady wins” and “Form before more”."

CHANGE_ITEMS = [("I can't do an exercise", "We swap it for an easier version"),
                ("I don't have an item the plan uses", "Untick it, and we rebuild the plan"),
                ("I don't have enough time", "Pick new minutes, and we trim the plan"),
                ("It's too noisy, or there's no space", "Quiet or small-space plan"),
                ("The whole plan is too hard", "Go lighter this week; counts as a “Too hard” review"),
                ("Something hurts", "Opens the pain check-in")]
CHANGE_NOTE = "Your level and progress stay as they are. Telling us why in your own words, and an AI-made new plan, come in version 2.0."

COURSE = [("1. Slow and steady wins", "Why your plan waits 4 weeks before it gets harder", "Done"),
          ("2. Progress takes time", "What feels easier first, and why looks change slowly", "Done"),
          ("3. Form before more", "Why the harder version comes after good form", "3 min"),
          ("4. Sore or hurt?", "How to tell, and what the app does with each", "3 min"),
          ("5. Rest days are training too", "Why an easy walk beats a jog on a rest day", "3 min")]

SESSION = [("Warm-up", "March in place, arm circles", "1 min"), ("Sit to stand", "10 reps", ""), ("Wall push-up", "8 reps", ""),
           ("Glute bridge", "10 reps", ""), ("Dead bug", "6 each side", ""), ("Cool-down", "Easy stretches", "1 min")]
SESSION_NOTE = "Same safety rules as your plan. It doesn't change your plan or level, and extra sessions earn no points."

WEIGHT_TIP = ("Too light: next time fill the bottles with sand, or hold two together. Too heavy: use 0.5 litre bottles. "
              "Never lift until you can't do another rep.")
USE = ["Your age band, not your date of birth", "Your level, plan and the changes you made",
       "Sessions done, weekly answers and check-in choices"]
NEVER = ["Your name, email or photo", "Anything you typed about your health",
         "Your health answers, unless you also turned on health sync"]
IMPROVE_WHY = ("We'd like to learn from how people use their plans, so a future version can make better ones. "
               "It's optional, and off unless you say yes.")
IMPROVE_OFF = "You can turn this off any time in Me › Privacy. We then delete what we kept within 30 days."

# ---------------------------------------------------------------- phone screens
phone("EquipmentDetails", "Your equipment", "Where and when: your equipment (shown when you tick items)",
      H1("Your equipment") + P("A few details so we pick the right exercises and weights.")
      + dashed(ONLYIF("If you ticked water bottles"), BOTTLES())
      + dashed(ONLYIF("If you ticked dumbbells"), DUMBBELLS())
      + dashed(ONLYIF("If you ticked resistance bands"), BANDS())
      + dashed(ONLYIF("If you didn't tick dumbbells"), MAKESHIFT(), NOTE(MAKESHIFT_NOTE)),
      top=top_icon("back", "WhereWhen.dc.html", step=("Step 5 of 6", 83)), foot=A("Next", "Habits.dc.html"), gap=14)

phone("MakeHarder", "Make it harder", "My plan: make it harder (from week 4 on a step)",
      H1("Make it harder") + P("Week 4 on Gentle, step 1. Pick the exercises you'd like a harder version of. Sets and minutes stay the same.")
      + COL(*[OPT(t, "harder", i < 2, 56, 15, False, "checkbox", s) for i, (t, s) in enumerate(HARDER_ITEMS)], gap=10)
      + BANNER(HARDER_NOTE)
      + dashed(ONLYIF("Before week 4"), P(BEFORE4, 14))
      + dashed(ONLYIF("Before your first time"), P(FIRST, 14), A("Open the beginner course", "BeginnerCourse.dc.html", "secondary", 44)),
      top=top_icon("back", "MyPlan.dc.html", label="My plan"), foot=A("Use harder versions", "MyPlan.dc.html"), gap=14)

phone("ChangePlan", "Change my plan", "My plan: change my plan",
      H1("Change my plan") + opts("What's not working?", CHANGE_ITEMS, "why", minh=56)
      + CARD(ONLYIF("For “I can't do an exercise”"), SELECT("Which one?", "which", [("wpu", "Wall push-up"), ("sts", "Sit to stand"), ("gb", "Glute bridge")], "wpu"), fill=True, pad=14)
      + NOTE(CHANGE_NOTE) + A("Start my plan over instead", "StartOver.dc.html", "text"),
      top=top_icon("back", "MyPlan.dc.html", label="My plan"), foot=A("See what changes", "WhatChanged.dc.html"), gap=14)

phone("QuickWorkout", "Quick workout", "Today: quick workout (a short session outside your plan)",
      H1("Quick workout") + P("A short session for today. It doesn't change your plan or your progress.")
      + LENGTH("qmin") + PLACE("qwhere") + FOCUS("qfocus") + LEVEL("qlevel")
      + NOTE("Starts at your plan's level. Your items and health answers still apply."),
      top=top_icon("close", "Today.dc.html", label="Quick workout"), foot=A("Build my session", "QuickSession.dc.html"), gap=14)

phone("QuickSession", "Your quick session", "Today: your quick session",
      H1("10-minute full body") + NOTE("Gentle · small space · quiet · a circuit, 2 rounds", 14)
      + BOX(*[LROW(n, s, right=r or None, last=i == len(SESSION) - 1) for i, (n, s, r) in enumerate(SESSION)])
      + A("Make a different one", "QuickSession.dc.html", "secondary", 48) + NOTE(SESSION_NOTE),
      top=top_icon("back", "QuickWorkout.dc.html", label="Quick workout"), foot=A("Start", "WarmUp.dc.html"))

phone("BeginnerCourse", "Beginner course", "Lessons: beginner course (offered in week 1)",
      H1("Start here: the beginner course") + P("5 short lessons, about 3 minutes each. Best read in your first week.")
      + progress(2, 5, "2 of 5 done")
      + BOX(*[LROW(t, s, href="Lesson.dc.html", right=r, last=i == len(COURSE) - 1) for i, (t, s, r) in enumerate(COURSE)])
      + BANNER("Lessons 1 and 3 unlock “Make it harder” in week 4."),
      top=top_icon("back", "LessonsList.dc.html", label="Lessons"))

phone("WeightCheck", "Find your weight", "A training day: find your weight (first session with weights)",
      MEDIA("Animation: bottle shoulder press", 190) + H1("Find your weight", 24)
      + P("Bottle shoulder press · 2 sets of 12 to 15")
      + CARD(P("Do one set with your 1.5 litre bottles. Stop when you could still do about 4 more good reps.", 14), fill=True, pad=14)
      + FEEL("wfeel") + NOTE(WEIGHT_TIP),
      top=top_icon("close", "Workout.dc.html", label="Exercise 3 of 6"), foot=A("Next set", "Workout.dc.html"), gap=14)

phone("EquipmentPage", "Dumbbells", "Library: equipment guide (dumbbells and homemade weights)",
      MEDIA("Illustration: a pair of dumbbells next to two filled water bottles", 170) + H1("Dumbbells")
      + P("Short bars with a weight at each end, held one in each hand.")
      + COL(H2("Sizes", 16), BULLETS(["Light: 1 to 5 kg. Most people start here.", "Medium: 6 to 12 kg.", "Heavy: over 12 kg."], 14), gap=8)
      + COL(H2("How to choose", 16), P("A weight you can lift 12 to 15 times with good form, with a few reps to spare.", 14), gap=8)
      + CARD(H2("Make your own", 16), P("1.5 litre bottles: about 1.5 kg with water, 2.5 kg with sand. A backpack with books for rows and squats.", 14),
             A("How to make them", "Lesson.dc.html", "text", extra="; justify-content: flex-start"), fill=True, pad=14)
      + COL(H2("Stay safe", 16), BULLETS(["Lift with control; never swing.", "Homemade weights stay under 5 kg overhead: they shift.",
                                          "Put them down if your grip slips."], 14), gap=8)
      + LABEL("Used in: bottle shoulder press, backpack row, dumbbell curl"),
      top=top_icon("back", "Library.dc.html", label="Library"), gap=16)

phone("ImproveConsent", "Help improve the app", "After week 1: help improve the app (optional)",
      ICONDISC("heart", 64) + H1("Help improve the app?") + P(IMPROVE_WHY)
      + CARD(H2("What we'd use", 16), BULLETS(USE, 14, icon="check"), pad=14)
      + CARD(H2("Never", 16), BULLETS(NEVER, 14, icon="x"), pad=14) + NOTE(IMPROVE_OFF),
      top=top_icon("close", "Today.dc.html"),
      foot=A("Yes, help improve", "Today.dc.html") + A("No thanks", "Today.dc.html", "secondary"), gap=14)

# ---------------------------------------------------------------- laptop pages
BTN_ROW = lambda *a: ROW(*a, gap=12, extra="; flex-wrap: nowrap")
lap_onb("LaptopEquipmentDetails", "Your equipment on a laptop", "Where and when: your equipment (shown when you tick items)",
        EQUIP_WHY, "Not sure of a weight? Pick the closest; the first workout checks it with you.", "Step 5 of 6", 83,
        H1("Your equipment", 30) + P("A few details so we pick the right exercises and weights.", 16)
        + GRID(dashed(ONLYIF("If you ticked water bottles"), BOTTLES()), dashed(ONLYIF("If you ticked dumbbells"), DUMBBELLS()), cols=2, gap=14)
        + GRID(dashed(ONLYIF("If you ticked resistance bands"), BANDS()), dashed(ONLYIF("If you didn't tick dumbbells"), MAKESHIFT(), NOTE(MAKESHIFT_NOTE)), cols=2, gap=14)
        + BTN_ROW(A("Back", "LaptopWhereWhen.dc.html", "secondary", extra="; padding: 0 24px; font-size: 16px"),
                  A("Next", "LaptopHabits.dc.html", extra="; flex-grow: 1")))

lap_nav("LaptopMakeHarder", "Make it harder on a laptop", "My plan: make it harder (from week 4 on a step)", "plan",
        A("Back to my plan", "LaptopPlan.dc.html", "text", extra="; justify-content: flex-start; align-self: flex-start")
        + COL(H1("Make it harder", 30), P("Week 4 on Gentle, step 1. Pick the exercises you'd like a harder version of. Sets and minutes stay the same.", 16), gap=8)
        + TWO(COL(*[OPT(t, "harder", i < 2, 60, 15, False, "checkbox", s) for i, (t, s) in enumerate(HARDER_ITEMS)], gap=10) + BANNER(HARDER_NOTE),
              dashed(ONLYIF("Before week 4"), P(BEFORE4, 14))
              + dashed(ONLYIF("Before your first time"), P(FIRST, 14), A("Open the beginner course", "LaptopBeginnerCourse.dc.html", "secondary", 44)))
        + ROW(A("Use harder versions", "LaptopPlan.dc.html"), A("Cancel", "LaptopPlan.dc.html", "secondary"), gap=12))

lap_nav("LaptopChangePlan", "Change my plan on a laptop", "My plan: change my plan", "plan",
        A("Back to my plan", "LaptopPlan.dc.html", "text", extra="; justify-content: flex-start; align-self: flex-start")
        + H1("Change my plan", 30)
        + TWO(opts("What's not working?", CHANGE_ITEMS, "why", minh=56),
              CARD(ONLYIF("For “I can't do an exercise”"), SELECT("Which one?", "lwhich", [("wpu", "Wall push-up"), ("sts", "Sit to stand"), ("gb", "Glute bridge")], "wpu"),
                   NOTE("We swap it for the next easier version, or another reviewed move for the same muscles."), fill=True)
              + NOTE(CHANGE_NOTE, 14) + A("Start my plan over instead", "LaptopStartOver.dc.html", "text", extra="; justify-content: flex-start"))
        + ROW(A("See what changes", "LaptopWhatChanged.dc.html"), A("Cancel", "LaptopPlan.dc.html", "secondary"), gap=12))

lap_nav("LaptopQuickWorkout", "Quick workout on a laptop", "Today: quick workout (a short session outside your plan)", "today",
        A("Back to Today", "LaptopToday.dc.html", "text", extra="; justify-content: flex-start; align-self: flex-start")
        + COL(H1("Quick workout", 30), P("A short session for today. It doesn't change your plan or your progress.", 16), gap=8)
        + TWO(LENGTH("lqmin") + PLACE("lqwhere") + LEVEL("lqlevel"),
              FOCUS("lqfocus")
              + BANNER("Starts at your plan's level. Your items and health answers still apply, and extra sessions earn no points."))
        + ROW(A("Build my session", "LaptopQuickSession.dc.html"), gap=12))

lap_focus("LaptopQuickSession", "Your quick session on a laptop", "Today: your quick session",
          lap_top("LaptopQuickWorkout.dc.html", "Back", "back"),
          TWO(COL(H1("10-minute full body", 32), NOTE("Gentle · small space · quiet · a circuit, 2 rounds", 15),
                  BOX(*[LROW(n, s, right=r or None, last=i == len(SESSION) - 1) for i, (n, s, r) in enumerate(SESSION)]), gap=16),
              MEDIA("Animation preview: sit to stand", 260) + NOTE(SESSION_NOTE, 14)
              + A("Make a different one", "LaptopQuickSession.dc.html", "secondary", 48, extra="; align-self: flex-start")),
          foot=A("Start", "LaptopWarmUp.dc.html", extra="; padding: 0 40px"), right=LABEL("Quick workout"))

lap_nav("LaptopBeginnerCourse", "Beginner course on a laptop", "Lessons: beginner course (offered in week 1)", "lessons",
        A("Back to lessons", "LaptopLessons.dc.html", "text", extra="; justify-content: flex-start; align-self: flex-start")
        + TWO(COL(H1("Start here: the beginner course", 30), P("5 short lessons, about 3 minutes each. Best read in your first week.", 16),
                  progress(2, 5, "2 of 5 done"), BANNER("Lessons 1 and 3 unlock “Make it harder” in week 4."), gap=14),
              BOX(*[LROW(t, s, href="LaptopLesson.dc.html", right=r, last=i == len(COURSE) - 1) for i, (t, s, r) in enumerate(COURSE)]),
              lw="1 1 360px", rw="1 1 460px"))

lap_focus("LaptopWeightCheck", "Find your weight on a laptop", "A training day: find your weight (first session with weights)",
          lap_top("LaptopWorkout.dc.html"),
          TWO(MEDIA("Animation: bottle shoulder press", 380),
              COL(H1("Find your weight", 32), P("Bottle shoulder press · 2 sets of 12 to 15", 16),
                  CARD(P("Do one set with your 1.5 litre bottles. Stop when you could still do about 4 more good reps.", 15), fill=True),
                  FEEL("lwfeel"),
                  NOTE(WEIGHT_TIP, 14), gap=16)),
          foot=A("Next set", "LaptopWorkout.dc.html", extra="; padding: 0 40px"), right=LABEL("Exercise 3 of 6"))

lap_nav("LaptopEquipmentPage", "Dumbbells on a laptop", "Library: equipment guide (dumbbells and homemade weights)", "library",
        A("Back to the library", "LaptopLibrary.dc.html", "text", extra="; justify-content: flex-start; align-self: flex-start")
        + TWO(MEDIA("Illustration: a pair of dumbbells next to two filled water bottles", 300)
              + COL(H2("Sizes", 18), BULLETS(["Light: 1 to 5 kg. Most people start here.", "Medium: 6 to 12 kg.", "Heavy: over 12 kg."]), gap=8)
              + COL(H2("How to choose", 18), P("A weight you can lift 12 to 15 times with good form, with a few reps to spare."), gap=8),
              COL(H1("Dumbbells", 32), P("Short bars with a weight at each end, held one in each hand.", 16), gap=8)
              + CARD(H2("Make your own", 18), P("1.5 litre bottles: about 1.5 kg with water, 2.5 kg with sand. A backpack with books for rows and squats.", 15),
                     A("How to make them", "LaptopLesson.dc.html", "text", extra="; justify-content: flex-start"), fill=True)
              + COL(H2("Stay safe", 18), BULLETS(["Lift with control; never swing.", "Homemade weights stay under 5 kg overhead: they shift.",
                                                  "Put them down if your grip slips."]), gap=8)
              + LABEL("Used in: bottle shoulder press, backpack row, dumbbell curl")))

lap_center("LaptopImproveConsent", "Help improve the app on a laptop", "After week 1: help improve the app (optional)",
           ICONDISC("heart", 64) + H1("Help improve the app?", 28) + P(IMPROVE_WHY, 16)
           + GRID(CARD(H2("What we'd use", 16), BULLETS(USE, 14, icon="check"), pad=14),
                  CARD(H2("Never", 16), BULLETS(NEVER, 14, icon="x"), pad=14), cols=2, gap=12)
           + NOTE(IMPROVE_OFF, 14)
           + ROW(A("Yes, help improve", "LaptopToday.dc.html", extra="; flex-grow: 1"), A("No thanks", "LaptopToday.dc.html", "secondary"), gap=12),
           maxw=720)

NEW = dict(PAGES)   # file -> (html, board title)


# ---------------------------------------------------------------- colour a fragment the way theme.colorize does
def color_frag(t):
    t = t.replace('stroke="#1F1F1F"', 'stroke="currentColor"')
    t = re.sub(r"<a [^>]*>", theme._link, t)
    return re.sub(r'style="([^"]*)"', lambda m: f'style="{theme._style(m.group(1))}"', t)


def rd(fn):
    return open(os.path.join(SCREENS, fn), encoding="utf-8").read()


problems = []
out = {fn: theme.colorize(html) for fn, (html, _) in NEW.items()}

# ---------------------------------------------------------------- links into existing screens
E = []
def ed(fn, old, new, n=1):
    E.append((fn + ".dc.html", old, new, n))
def before(fn, anchor, frag, n=1):          # insert a fragment right before a unique anchor
    E.append((fn + ".dc.html", anchor, color_frag(frag) + anchor, n))
def after(fn, anchor, frag, n=1):
    E.append((fn + ".dc.html", anchor, anchor + color_frag(frag), n))

ed("WhereWhen", '<a href="Habits.dc.html" style="display: flex; align-items: center; justify-content: center; height: 52px',
   '<a href="EquipmentDetails.dc.html" style="display: flex; align-items: center; justify-content: center; height: 52px')
ed("LaptopWhereWhen", '<a href="LaptopHabits.dc.html" style="flex-grow: 1;', '<a href="LaptopEquipmentDetails.dc.html" style="flex-grow: 1;')

HARDER_BTN = ('<button type="button" style="min-height: 48px; {pad}border: 1px solid var(--line-strong); border-radius: 12px; background: var(--surface); '
              'font-size: 15px; font-weight: 500; font-family: inherit; color: var(--text)">Make it harder</button>')
HARDER_A = ('<a href="{href}" style="display: flex; align-items: center; justify-content: center; min-height: 48px; {pad}box-sizing: border-box; '
            'border: 1px solid var(--line-strong); border-radius: 12px; background: var(--surface); font-size: 15px; font-weight: 500; '
            'color: var(--text); text-decoration: none">Make it harder</a>')
CHANGE_A = ('<a href="{href}" style="display: flex; align-items: center; justify-content: center; min-height: 44px; font-size: 15px; '
            'font-weight: 500; color: var(--primary-text)">Change my plan</a>')
ed("MyPlan", HARDER_BTN.format(pad="") + "\n</div>",
   HARDER_A.format(href="MakeHarder.dc.html", pad="") + "\n</div>\n" + CHANGE_A.format(href="ChangePlan.dc.html"))
ed("LaptopPlan", HARDER_BTN.format(pad="padding: 0 18px; "),
   HARDER_A.format(href="LaptopMakeHarder.dc.html", pad="padding: 0 18px; ") + CHANGE_A.format(href="LaptopChangePlan.dc.html").replace("min-height: 44px", "min-height: 48px; padding: 0 8px"))

QUICK = lambda href, pad, size: (
    f'<a href="{href}" style="display: flex; align-items: center; gap: 12px; padding: {pad}; border: 1px solid #D6D6D3; border-radius: 16px; text-decoration: none">'
    f'<span style="flex-shrink: 0; display: flex">{svg("clock", 22)}</span><span style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px">'
    f'<span style="font-size: {size}px; font-weight: 600">Quick workout</span><span style="font-size: 13px; color: #5C5C58">A short session outside your plan</span></span>{svg("chev", 16, 2)}</a>')
today = rd("Today.dc.html")
i = today.find("Movement break: walk 2 minutes")
j = today.rfind('<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">', 0, i)
if j < 0:
    problems.append("Today: movement-break grid not found")
else:
    anchor = today[j:j + 120]
    before("Today", anchor, QUICK("QuickWorkout.dc.html", "12px 14px", 15))
before("LaptopToday", '<div style="display: flex; align-items: center; gap: 12px; padding: 16px 18px; border: 1px solid var(--line); border-radius: 16px; font-size: 15px; line-height: 1.45; color: var(--text2); background: var(--surface)">Movement break',
       QUICK("LaptopQuickWorkout.dc.html", "16px 18px", 16) + "\n")

COURSE_CARD = lambda href, pad, size: (
    f'<a href="{href}" style="display: flex; align-items: center; gap: 12px; padding: {pad}; border: 1px solid #D6D6D3; border-radius: 16px; text-decoration: none">'
    f'<span style="flex-grow: 1; display: flex; flex-direction: column; gap: 4px"><span style="font-size: 13px; color: #5C5C58">Start here · 2 of 5 done</span>'
    f'<span style="font-size: {size}px; font-weight: 600">Beginner course</span><span style="font-size: 14px; color: #3A3A37">Slow and steady, form first, and why rest days matter</span></span>'
    f'{svg("chev", 18, 2)}</a>\n')
before("LessonsList", '<a href="Lesson.dc.html" style="display: flex; flex-direction: column; gap: 8px; padding: 16px; border-radius: 16px; background: var(--fill); text-decoration: none">',
       COURSE_CARD("BeginnerCourse.dc.html", "14px 16px", 16))
before("LaptopLessons", '<a href="LaptopLesson.dc.html" style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 24px; border-radius: 18px; background: var(--fill); text-decoration: none">',
       COURSE_CARD("LaptopBeginnerCourse.dc.html", "20px 24px", 19))

ed("Today", "flex-grow: 1; display: flex; flex-direction: column; gap: 18px; padding: 28px 20px 16px; overflow: hidden\"",
   "flex-grow: 1; min-height: 0; display: flex; flex-direction: column; gap: 18px; padding: 28px 20px 16px; overflow-y: auto\"")
ed("Library", "flex-grow: 1; display: flex; flex-direction: column; gap: 14px; padding: 28px 20px 16px; overflow: hidden\"",
   "flex-grow: 1; min-height: 0; display: flex; flex-direction: column; gap: 14px; padding: 28px 20px 16px; overflow-y: auto\"")
GUIDE = lambda href: (f'<a href="{href}" style="display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; font-weight: 500">'
                      f'{svg("library", 18)}Equipment guides: what each item looks like, and how to make your own</a>')
after("Library", '<h1 style="margin: 0; font-size: 26px; font-weight: 600">Library</h1>\n', GUIDE("EquipmentPage.dc.html") + "\n")
E.append(("LaptopLibrary.dc.html", '<h1 style="margin: 0; font-size: 30px; font-weight: 600">Library</h1>\n',
          '<h1 style="margin: 0; font-size: 30px; font-weight: 600">Library</h1>\n' + color_frag(GUIDE("LaptopEquipmentPage.dc.html").replace("min-height: 44px", "min-height: 44px; order: 3; flex-basis: 100%")) + "\n", 1))

IMPROVE_SWITCH = SWITCH("Help improve the app", on=False, sub="Off: nothing is shared. See what's used")
for f in ("Privacy", "LaptopPrivacy"):
    t = rd(f + ".dc.html")
    k = t.find("Save health answers to my account")
    end = t.find("</label>", k) + len("</label>") if k >= 0 else -1
    if k < 0:
        problems.append(f"{f}: health switch not found")
    else:
        E.append((f + ".dc.html", t[k:end], t[k:end] + color_frag(IMPROVE_SWITCH), 1))

for f, first, rows in (
        ("Shortcuts", '<a href="Under13.dc.html"', [("WeightCheck.dc.html", "Find your weight", "First workout with weights"),
                                                     ("ImproveConsent.dc.html", "Help improve the app", "After the first week")]),
        ("LaptopShortcuts", '<a href="LaptopUnder13.dc.html"', [("LaptopWeightCheck.dc.html", "Find your weight", "First workout with weights"),
                                                                 ("LaptopImproveConsent.dc.html", "Help improve the app", "After the first week")])):
    t = rd(f + ".dc.html")
    k = t.find(first)
    tag = t[k:t.find(">", k) + 1]                      # copy the style of the first row
    for href, title, sub in rows:
        row = tag.replace(first.split('"')[1], href)
        inner = (f'<span style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 500">{title}</span>'
                 f'<span style="font-size: 13px; color: var(--text3)">{sub}</span></span>')
        E.append((f + ".dc.html", first, row + inner + "</a>" + first, 1))
        first = first  # rows are inserted in order before the original first row

for f in ("RestDay", "LaptopRestDay"):
    ed(f, "10 to 20 minutes at an easy pace. It counts toward your weekly cardio, and rest is fine too.",
       "10 to 20 minutes at an easy pace, where you can still talk in full sentences. No jogging or strength work today: "
       "rest days are for recovery. It counts toward your weekly cardio, and rest is fine too.")

# ---------------------------------------------------------------- apply edits, dark copies
for light, dark in DARK.items():
    if theme.make_dark(rd(light), DARK) != rd(dark):
        problems.append(f"{dark} is not a plain dark copy of {light}")
edited = {}
for fn, old, new, n in E:
    t = edited.get(fn) or rd(fn)
    if t.count(old) != n:
        problems.append(f"{fn}: expected {n}, found {t.count(old)}: {old[:80]!r}")
        continue
    edited[fn] = t.replace(old, new)
for fn in list(edited):
    if fn in DARK:
        edited[DARK[fn]] = theme.make_dark(edited[fn], DARK)
out.update(edited)

# ---------------------------------------------------------------- canvas rows
canvas = json.load(open(os.path.join(SCREENS, "canvas.json"), encoding="utf-8"))
phones = [f for f in NEW if not f.startswith("Laptop")]
laptops = [f for f in NEW if f.startswith("Laptop")]
bottom = max(b["y"] + b["h"] for b in canvas["boards"].values())
py = bottom + 740
canvas["notes"]["p6"] = dict(canvas["notes"]["p5"], y=py - 300,
                             text="Phone: new for 9 Nov 2026 (equipment, harder versions, changing your plan, quick workouts, beginner course)")
for i, f in enumerate(phones):
    canvas["boards"][f] = {"x": i * 470, "y": py, "w": 390, "h": 844, "title": NEW[f][1], "is_interactive": True}
ly = py + 844 + 600
canvas["notes"]["l8"] = dict(canvas["notes"]["l1"], y=ly - 300, text="Laptop: new for 9 Nov 2026")
for i, f in enumerate(laptops):
    canvas["boards"][f] = {"x": (i % 6) * 1360, "y": ly + (i // 6) * 980, "w": 1280, "h": 860, "title": NEW[f][1], "is_interactive": True}
canvas["order"] = [f for f in canvas["order"] if f not in NEW] + phones + laptops
canvas["noteOrder"] = [k for k in canvas["noteOrder"] if k not in ("p6", "l8")] + ["p6", "l8"]

# ---------------------------------------------------------------- checks
names = set(os.listdir(SCREENS)) | set(out)
inbound = {f: 0 for f in NEW}
for fn in names:
    if not fn.endswith(".dc.html"):
        continue
    t = out.get(fn) or rd(fn)
    for h in set(re.findall(r'href="([^"#]+\.dc\.html)"', t)):
        if h not in names:
            problems.append(f"{fn}: broken link {h}")
        if h in inbound and h != fn:
            inbound[h] += 1
problems += [f"{f}: nothing links to it" for f, n in inbound.items() if n == 0]
for fn, t in out.items():
    if fn in NEW and re.search(r"#(1F1F1F|3A3A37|5C5C58|C9C9C5|D6D6D3|E4E4E1|F2F2F0|FFFFFF)", t.split("</helmet>")[1]):
        problems.append(f"{fn}: a grey wasn't coloured")
print(f"new: {len(phones)} phone, {len(laptops)} laptop | edited: {len(edited)} (dark copies included) | problems: {problems or 'none'}")
if WRITE and not problems:
    for fn, t in out.items():
        with open(os.path.join(SCREENS, fn), "w", encoding="utf-8", newline="\n") as f:
            f.write(t)
    with open(os.path.join(SCREENS, "canvas.json"), "w", encoding="utf-8") as f:
        json.dump(canvas, f, indent=2, ensure_ascii=False)
    print("written:", ", ".join(sorted(f[:-8] for f in out)), "+ canvas.json")
