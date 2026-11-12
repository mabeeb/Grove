"""9 Nov 2026, second pass: daily sign-in points (weekly maximum 110 -> 117)."""
import os, re, sys
sys.stdout.reconfigure(encoding="utf-8")
SCREENS, TOOLS = sys.argv[1], sys.argv[2]
sys.path.insert(0, TOOLS)
import theme
DARK = {f"{n}.dc.html": f"{n}Dark.dc.html" for n in [
    "AboutYou", "AdminOverview", "CheckIn", "Exercise", "HealthCheck", "LaptopPlan", "LaptopProfile", "LaptopRest", "LaptopToday",
    "LaptopWorkout", "Leaderboard", "LessonsList", "Library", "Main", "MyPlan", "Profile", "Rest", "SessionDone", "Today", "Workout", "YourPlan"]}

def rd(fn):
    return open(os.path.join(SCREENS, fn), encoding="utf-8").read()

out, problems = {}, []
for fn in ("Leaderboard.dc.html", "LaptopLeaderboard.dc.html"):
    t = rd(fn)
    old = "At most 110 points a week. Teens are ranked only with teens."
    if t.count(old) != 1:
        problems.append(f"{fn}: {t.count(old)} matches")
    out[fn] = t.replace(old, "At most 117 points a week. Teens are ranked only with teens.")
t = rd("AdminSettings.dc.html")
old = "Agreed 8 Nov 2026 · version 1 · at most 110 a week · changes start next Monday"
if t.count(old) != 1:
    problems.append(f"AdminSettings: {t.count(old)} matches for the footer")
t = t.replace(old, "Agreed 8 Nov 2026, sign-in added 9 Nov · version 1 · at most 117 a week · changes start next Monday")
m = re.search(r"<tr>(<td[^>]*>)Pass a quiz</td>(<td[^>]*>)5</td>(<td[^>]*>)first pass of each quiz, 3 a week</td></tr>", t)
if not m:
    problems.append("AdminSettings: quiz row not found")
else:
    row = f"<tr>{m.group(1)}Daily sign-in</td>{m.group(2)}1</td>{m.group(3)}7 a week</td></tr>"
    t = t[:m.end()] + row + t[m.end():]
out["AdminSettings.dc.html"] = t
out["LeaderboardDark.dc.html"] = theme.make_dark(out["Leaderboard.dc.html"], DARK)
if theme.make_dark(rd("Leaderboard.dc.html"), DARK) != rd("LeaderboardDark.dc.html"):
    problems.append("LeaderboardDark is not a plain dark copy")
print("problems:", problems or "none")
if not problems and "--write" in sys.argv:
    for fn, t in out.items():
        with open(os.path.join(SCREENS, fn), "w", encoding="utf-8", newline="\n") as f:
            f.write(t)
    print("written:", ", ".join(out))
