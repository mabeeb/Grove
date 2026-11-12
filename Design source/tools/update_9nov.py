"""9 Nov 2026: bring the screens in line with the 8 Nov spec clarifications.
Skips anything waiting on an open question (parent consent, "Make it harder").
Every edit must match the expected number of times, or nothing is written."""
import os, re, shutil, sys
sys.stdout.reconfigure(encoding="utf-8")
SCREENS, TOOLS, BACKUP = sys.argv[1], sys.argv[2], sys.argv[3]
WRITE = "--write" in sys.argv
sys.path.insert(0, TOOLS)
import theme  # make_dark

DARK = {f"{n}.dc.html": f"{n}Dark.dc.html" for n in [
    "AboutYou", "AdminOverview", "CheckIn", "Exercise", "HealthCheck", "LaptopPlan", "LaptopProfile", "LaptopRest", "LaptopToday",
    "LaptopWorkout", "Leaderboard", "LessonsList", "Library", "Main", "MyPlan", "Profile", "Rest", "SessionDone", "Today", "Workout", "YourPlan"]}

E = {}
def ed(fn, old, new, n=1):
    E.setdefault(fn + ".dc.html", []).append(("s", old, new, n))
def rx(fn, pat, new, n=1):
    E.setdefault(fn + ".dc.html", []).append(("r", pat, new, n))
def row(fn, old_cells, new_cells, n=1):
    pat = "<tr>" + "".join(r"(<td[^>]*>)" + re.escape(c) + "</td>" for c in old_cells) + "</tr>"
    rep = lambda m: "<tr>" + "".join(m.group(i + 1) + c + "</td>" for i, c in enumerate(new_cells)) + "</tr>"
    E.setdefault(fn + ".dc.html", []).append(("f", pat, rep, n))

HINT = '<span style="font-weight: 400; color: var(--text3)">(for your history only)</span>'

# ---------- 1. Date of birth instead of birth year ----------
def dob(uid):
    inp = ('style="height: 52px; width: 100%; min-width: 0; box-sizing: border-box; border: 1px solid var(--line-strong); '
           'border-radius: 12px; padding: 0 14px; font-size: 16px; font-family: inherit"')
    lab = lambda t, ph: (f'<label style="display: flex; flex-direction: column; gap: 4px; min-width: 0; font-size: 13px; color: var(--text3)">{t}'
                         f'<input type="text" inputmode="numeric" placeholder="{ph}" {inp}></label>')
    return (f'<span id="{uid}" style="font-size: 15px; font-weight: 500">What\'s your date of birth?</span>'
            f'<div role="group" aria-labelledby="{uid}" style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr); gap: 10px">'
            + lab("Day", "DD") + lab("Month", "MM") + lab("Year", "YYYY") + '</div>'
            '<p style="margin: 0; font-size: 13px; line-height: 1.45; color: var(--text3)">Private: never shown to staff or on the leaderboard. We use it only to work out your age.</p>')
rx("AboutYou", r'<label for="year"[^>]*>What year were you born\?</label>\s*<input id="year"[^>]*>', dob("dobl"))
rx("LaptopOnboarding", r'<label for="ly"[^>]*>What year were you born\?</label>\s*<input id="ly"[^>]*>', dob("ldobl"))
for f in ("AboutYou", "LaptopOnboarding"):
    ed(f, "Under 13? Please use the app with a parent or guardian.", "Under 13? The app can't make an account or a plan for you yet.")
for f in ("Under13", "LaptopUnder13"):
    ed(f, ">Please use the app with a parent or guardian<", ">This app is for ages 13 and over<")
    ed(f, "This app is made for people aged 13 and over. If you're younger, ask a parent, guardian or teacher about safe ways to stay active.",
       "We can't make an account or a personal plan for anyone under 13. A parent, guardian or teacher can help you find safe ways to stay active.")
    ed(f, "Entered the wrong year? Go back and change it.", "Entered the wrong date? Go back and change it.")
    ed(f, ">Change my birth year<", ">Change my date of birth<")
ed("Profile", "Name, photo, birth year, gender", "Name, photo, date of birth, gender")
ed("LaptopProfile", ">Birth year, gender<", ">Date of birth, gender<")

# ---------- 2. Consent: health answers are needed for a plan, used on the device, synced only by choice ----------
for f, dev in (("Consent", "phone"), ("LaptopConsent", "device")):
    ed(f, "The next questions are about your health, so we can keep your plan safe.",
       "These questions keep your plan safe. Answer them all to get a personal plan. If you'd rather not, the library and lessons stay open.")
    ed(f, f"Kept on this {dev}. If you make an account later, we ask before saving them to it.",
       f"Used on this {dev} to choose safe exercises. Saved to your account only if you choose that when you make one.")
    ed(f, "I agree to answer health questions so the app can make my plan safe for me.",
       f"I agree to the app using my health answers on this {dev} to keep my plan safe.")

# ---------- 3. Equipment: dumbbells and resistance bands; "None of these" stands alone ----------
CHIP = '<label style="display: flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: 22px; font-size: 14px"><input type="checkbox"> {}</label>'
NOTE = '<p style="margin: 8px 0 0; font-size: 13px; line-height: 1.45; color: var(--text3)">“None of these” clears the others. A wall and a doorway are assumed.</p>'
for f in ("WhereWhen", "LaptopWhereWhen"):
    ed(f, CHIP.format("Water bottles") + "\n" + CHIP.format("None of these"),
       "\n".join(CHIP.format(x) for x in ("Water bottles", "Dumbbells", "Resistance bands", "None of these")))
    ed(f, "None of these</label>\n</div>\n</fieldset>", "None of these</label>\n</div>\n" + NOTE + "\n</fieldset>")
ed("WhereWhen", 'gap: 20px; padding: 12px 24px; overflow: hidden"', 'gap: 20px; padding: 12px 24px; overflow-y: auto; min-height: 0"')
BOX = '<label style="display: flex; align-items: center; gap: 8px; min-height: 48px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: 12px; font-size: 15px"><input type="checkbox"> {}</label>'
ed("LaptopProfileEdit", BOX.format("Water bottles"), "\n".join(BOX.format(x) for x in ("Water bottles", "Dumbbells", "Resistance bands")))
ed("LaptopProfileEdit", BOX.format("A step or stairs"), "\n".join(BOX.format(x) for x in ("A step or stairs", "Table or counter", "None of these")))

# ---------- 4. Sleep is personal history only ----------
ed("Habits", "How many hours do you usually sleep?", "How many hours do you usually sleep? " + HINT)
ed("LaptopHabits", "Sitting most of the day adds short movement breaks, even on rest days. Sleep shapes your recovery tips.",
   "Sitting most of the day adds short movement breaks, even on rest days.")
ed("LaptopHabits", "One bad night never changes your level. Only a pattern over a week does.",
   "Sleep is saved for your own history. It never changes your workouts or your level.")
ed("LaptopHabits", ">Hours of sleep<", ">Hours of sleep " + HINT + "<")
for f in ("CheckIn", "LaptopCheckIn"):
    ed(f, "How did you sleep?", "How did you sleep? " + HINT)
STEP_RULE = ("Each step lasts 3 weeks, then week 4 is easier. From week 5, 2 “Too easy” or 3 “Just right” answers move you up. "
             "2 “Too hard” answers move you down at any time.")
for f in ("WeeklyReview", "LaptopWeeklyReview"):
    ed(f, "How many hours did you usually sleep?", "How many hours did you usually sleep? " + HINT)
    ed(f, "Your plan changes at most once a week. Next week stays the same, and steps up the week after.", STEP_RULE)
ed("AdminTraining", "Level changes this week: 412 up, 96 down, 130 held for poor sleep.",
   "Step changes this week: 412 up, 96 down. Sleep is never used to change a plan.")

# ---------- 5. Week result: the 3-week hold, easier week 4, and the answer counts ----------
def counts(pad, big, txt):
    cell = lambda k, v: (f'<div style="display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 12px; background: var(--surface)">'
                         f'<span style="font-size: 13px; color: var(--text3)">{k}</span><span style="font-size: {big}px; font-weight: 600">{v}</span></div>')
    return (f'<div style="display: flex; flex-direction: column; gap: 10px; padding: {pad}px; border-radius: 16px; background: var(--fill)">'
            '<div style="font-size: 12px; font-weight: 500; color: var(--text3); text-transform: uppercase; letter-spacing: 0.04em">Your answers on this step</div>'
            '<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px">'
            + cell("Too easy", "0 of 2") + cell("Just right", "1 of 3") + cell("Too hard", "0 of 2") + '</div>'
            f'<p style="margin: 0; font-size: {txt}px; line-height: 1.5; color: var(--text2)">From week 5, 2 “Too easy” or 3 “Just right” move you up a step. '
            '2 “Too hard” move you down a step at any time. Sleep never changes your plan.</p></div>')
for f, pad, big, txt in (("WeekResult", 14, 17, 14), ("LaptopWeekResult", 18, 19, 15)):
    ed(f, ">Gentle, the same as this week<", ">Gentle, step 1: the same as this week<")
    ed(f, "Next week stays the same. The week after: 2 more reps or 10 more seconds on each set.",
       "Next week is week 2 of 3 on this step. Week 4 is easier, with one set fewer. From week 5, if your answers say it's time, "
       "step 2 adds 2 reps or 10 seconds to each set.")
    rx(f, r'<div style="display: flex; flex-direction: column; gap: (?:8|10)px; padding: (?:14|18)px; border-radius: 16px; background: var\(--fill\)">'
          r'<div [^>]*>When sleep was poor on 4 of the last 7 check-ins</div>.*?Keep my plan</button></div></div>', counts(pad, big, txt))
    ed(f, ">Sleep and recovery tips<", ">How your plan steps up<")
    ed(f, ">Lesson: Recovery<", ">Lesson: How your level changes<")
ed("MyPlan", "next step in 2 weeks", "earliest step-up: week 5")
ed("LaptopPlan", "next step up in 2 weeks · easier week every 4th week", "earliest step-up: week 5 · week 4 is an easier week")

# ---------- 6. Check-in wording ----------
for f in ("CheckInResult", "LaptopCheckInResult"):
    ed(f, "It still counts fully.", "It still counts fully and doesn't change your level.")
    ed(f, "We'll keep that area out of your workouts.", "We'll keep working around that area while you report it.")
for f in ("NoWorkoutToday", "LaptopNoWorkoutToday"):
    ed(f, "This won't count against you. Your streak is frozen, not broken.", "This won't count against you, and your plan stays as it is.")
for f in ("Unwell", "LaptopUnwell"):
    ed(f, "Today counts as a rest day, and your streak is frozen, not broken.", "Today counts as a rest day, not a missed workout.")

# ---------- 7. Points: agreed rules, no bonus, at most 110 a week ----------
for f in ("Leaderboard", "LaptopLeaderboard"):
    ed(f, "[Draft: to agree at our points talk]", "At most 110 points a week. Teens are ranked only with teens.")
for f in ("LeaderboardState", "LaptopLeaderboardState"):
    ed(f, 'Tunde_runs</span><span style="font-size: 15px; font-weight: 600">114</span>', 'Tunde_runs</span><span style="font-size: 15px; font-weight: 600">110</span>')
    ed(f, 'Kemi</span><span style="font-size: 15px; font-weight: 600">110</span>', 'Kemi</span><span style="font-size: 15px; font-weight: 600">109</span>')
A = "AdminLeaderboard"
row(A, ["Lagos", "Tunde_runs", "114", "1,840"], ["Lagos", "Tunde_runs", "110", "1,840"])
row(A, ["FCT (Abuja)", "Amaka_A", "114", "612"], ["FCT (Abuja)", "Amaka_A", "110", "612"])
row(A, ["Rivers", "Ebi", "112", "388"], ["Rivers", "Ebi", "108", "388"])
row(A, ["Oyo", "Seyi.fit", "110", "301"], ["Oyo", "Seyi.fit", "107", "301"])
row(A, ["Kano", "Musa", "108", "244"], ["Kano", "Musa", "106", "244"])
row(A, ["Kaduna", "Hauwa", "106", "190"], ["Kaduna", "Hauwa", "105", "190"])
row(A, ["1", "Tunde_runs", "Lagos", "114"], ["1", "Tunde_runs", "Lagos", "110"])
row(A, ["2", "Amaka_A", "FCT", "114"], ["2", "Amaka_A", "FCT", "110"])
row(A, ["3", "Ebi", "Rivers", "112"], ["3", "Kemi", "Lagos", "109"])
row(A, ["4", "Seyi.fit", "Oyo", "110"], ["4", "Ebi", "Rivers", "108"])
row(A, ["5", "Kemi", "Lagos", "110"], ["5", "Seyi.fit", "Oyo", "107"])
row(A, ["1", "Tunde_runs", "Nigeria", "114"], ["1", "Tunde_runs", "Nigeria", "110"])
row(A, ["2", "Amaka_A", "Nigeria", "114"], ["2", "Amaka_A", "Nigeria", "110"])
row(A, ["3", "Kofi", "Ghana", "112"], ["3", "Kofi", "Ghana", "110"])
row(A, ["4", "Ebi", "Nigeria", "112"], ["4", "Kemi", "Nigeria", "109"])
row(A, ["5", "Jo_uk", "United Kingdom", "110"], ["5", "Ebi", "Nigeria", "108"])
E.setdefault("AdminSettings.dc.html", []).append(("r", r"<tr>(?:<td[^>]*>[^<]*</td>)*?<td[^>]*>Every planned session done</td>(?:<td[^>]*>[^<]*</td>)*?</tr>", "", 1))
row("AdminSettings", ["Pass a quiz", "5", "first time"], ["Pass a quiz", "5", "first pass of each quiz, 3 a week"])
ed("AdminSettings", "Draft until our points talk · version 1 · changes start next Monday",
   "Agreed 8 Nov 2026 · version 1 · at most 110 a week · changes start next Monday")

# ---------- apply ----------
def rd(fn):
    return open(os.path.join(SCREENS, fn), encoding="utf-8").read()

problems = []
for light, dark in DARK.items():          # dark copies must still be exact theme copies before we regenerate them
    if theme.make_dark(rd(light), DARK) != rd(dark):
        problems.append(f"{dark} is not a plain dark copy of {light}")
out = {}
for fn, edits in E.items():
    t = rd(fn)
    for kind, old, new, n in edits:
        found = t.count(old) if kind == "s" else len(re.findall(old, t))
        if found != n:
            problems.append(f"{fn}: expected {n}, found {found}: {(old if kind == 's' else 'regex ' + old)[:90]!r}")
            continue
        t = t.replace(old, new) if kind == "s" else re.sub(old, new, t)
    out[fn] = t
for fn in list(out):
    if fn in DARK:
        out[DARK[fn]] = theme.make_dark(out[fn], DARK)
for fn, t in out.items():                  # every link still goes somewhere
    for h in set(re.findall(r'href="([^"#]+\.dc\.html)"', t)):
        if not os.path.exists(os.path.join(SCREENS, h)):
            problems.append(f"{fn}: broken link {h}")
print("edits:", sum(len(v) for v in E.values()), "in", len(E), "light screens;", len(out) - len(E), "dark copies rebuilt")
print("problems:", problems or "none")
if WRITE and not problems:
    os.makedirs(BACKUP, exist_ok=True)
    for fn, t in out.items():
        shutil.copy2(os.path.join(SCREENS, fn), os.path.join(BACKUP, fn))
        with open(os.path.join(SCREENS, fn), "w", encoding="utf-8", newline="\n") as f:
            f.write(t)
    print("written:", ", ".join(sorted(f[:-8] for f in out)))
