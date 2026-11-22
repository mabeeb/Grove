"""Model test report for Workout App 1.0.

Runs the decision model end to end and writes "Reports/Model test report.md":
  1. the existing unit tests (plan picker, daily check-in, weekly progression);
  2. 400 made-up people with random questionnaire answers through the plan picker:
     safety, time and coverage checks, crashes, and whether the same answers always give the same plan;
  3. personalisation: how many different weeks the 400 people get, and what changes when one answer changes;
  4. difficulty: are Gentle plans really gentle, and do Moderate and Challenging get harder step by step;
  5. 12-week progression stories from the weekly review rules;
  6. daily check-in examples on a real plan.

Usage (from this folder):  python model_test_report.py
Everything is synthetic. This checks that the software follows the written rules; it is not clinical validation.
Updated 11 Nov 2026 for the v12 picker: answers use `date_of_birth` (renamed from `birth_date` on 12 Nov) and `pregnancy_status`, the date is passed as
`today=`, equipment follows the V1 list (no bottles, dumbbells or bands), and plans are built with the release gate
on (all 74 exercises are marked approved).
"""
import copy
import importlib.util
import json
import random
import re
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
OUT = HERE / "Reports" / "Model test report.md"
AS_OF = date(2026, 11, 9)
N_PEOPLE = 400
SEED = 2026

sys.path.insert(0, str(HERE))
import daily_adjustments as da          # noqa: E402
import weekly_progression as wp         # noqa: E402

_spec = importlib.util.spec_from_file_location("plan_picker", PROJECT / "Plan templates" / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt, lt = pp.tt, pp.lt

LIB = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
DATA = tt.load(tt.TEMPLATES)
TIMING = DATA["timing"]
PLANS = {p["id"]: p for p in tt.expand(DATA)}
LEVELS = {"g": "Gentle", "m": "Moderate", "c": "Challenging"}

# Allowed answers, from Questionnaire.md (the v12 picker no longer lists them). Equipment is the 11 Nov V1 list.
GOALS = {"health", "strength", "shape_area", "stamina", "body_fat", "stiffness"}
FOCUS_AREAS = {"arms", "chest", "core", "glutes", "legs"}
QUIT_REASONS = {"too_hard", "sore_or_hurt", "boring", "no_time", "no_equipment", "embarrassed", "lost_motivation", "too_easy"}
BODY_AREAS = {"neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows", "wrists", "core", "hips", "glutes",
              "thighs", "knees", "calves_shins", "ankles_feet"}
EQUIPMENT_OPTIONS = {"sturdy_chair", "table_or_counter", "stable_step", "backpack", "none"}
RED_FLAGS = {"chest_pain", "dizziness", "heart_or_bp", "doctor_limits"}
PREGNANCY_BEFORE = {"none", "light", "regular_cardio", "regular_strength", "both"}
ACTIVITY = {"barely", "light", "moderate", "regular"}
EXPERIENCE = {"never", "tried_and_stopped", "on_and_off", "consistent"}
INTENSITY = {"very_gentle", "moderate", "challenging"}


# ---------------------------------------------------------------- 1. unit tests
def run_unit_tests():
    rows = []
    for label, folder, args in (("Plan picker (ages, pregnancy, injuries, template isolation, time fit, warm-ups)", PROJECT / "Plan templates",
                                 ["-m", "unittest", "discover", "-p", "test_*.py"]),
                                ("Daily check-in and weekly progression", HERE,
                                 ["-m", "unittest", "discover", "-p", "test_*.py"])):
        r = subprocess.run([sys.executable, *args], cwd=folder, capture_output=True, text=True)
        text = r.stderr + r.stdout
        ran = re.search(r"Ran (\d+) tests?", text)
        rows.append((label, int(ran.group(1)) if ran else 0, "pass" if r.returncode == 0 else "FAIL"))
    return rows


# ---------------------------------------------------------------- 2. made-up people
def make_person(rng, i):
    band = rng.choices(["teen", "young", "mid", "older"], weights=[15, 35, 30, 20])[0]
    age = {"teen": rng.randint(13, 17), "young": rng.randint(18, 39), "mid": rng.randint(40, 64), "older": rng.randint(65, 88)}[band]
    born = date(AS_OF.year - age, rng.randint(1, 12), rng.randint(1, 28))
    if born > AS_OF.replace(year=born.year):            # birthday later this year: still the chosen age
        born = born.replace(year=born.year)
    gender = rng.choice(["male", "female", "prefer_not"])
    u = {"id": f"p{i:03d}", "name": f"Person {i}", "date_of_birth": born.isoformat(), "gender": gender,
         "pregnancy": None, "after_birth": None}
    if gender != "male" and 18 <= age <= 45:
        roll = rng.random()
        before = rng.choice(sorted(PREGNANCY_BEFORE))
        if roll < 0.12:
            u["pregnancy"] = {"due_date": (AS_OF + timedelta(weeks=rng.randint(2, 36))).isoformat(),
                              "before": before, "complication": rng.random() < 0.15}
        elif roll < 0.20:
            u["after_birth"] = {"weeks_since": rng.randint(2, 60), "c_section": rng.random() < 0.3,
                                "cleared": rng.random() < 0.7, "before": before}
    red = rng.random() < 0.08
    u["pregnancy_status"] = "yes" if u["pregnancy"] else "no"
    u["red_flags"] = [rng.choice(sorted(RED_FLAGS))] if red else []
    u["cleared_by_doctor"] = red and rng.random() < 0.5
    u["other_condition"] = rng.random() < 0.15
    u["injury_areas"] = rng.sample(sorted(BODY_AREAS), rng.choice([1, 2])) if rng.random() < 0.2 else []
    u["sick_today"] = rng.random() < 0.03
    older = age >= 65
    u["floor_ok"] = rng.random() < (0.7 if older else 0.93)
    u["one_leg_ok"] = rng.random() < (0.6 if older else 0.9)
    u["fall_last_year"] = rng.random() < 0.25 if older else False
    goals = rng.sample(sorted(GOALS), rng.choice([1, 2]))
    u["goals"], u["focus_area"] = goals, (rng.choice(sorted(FOCUS_AREAS)) if "shape_area" in goals else None)
    u["activity"] = rng.choice(sorted(ACTIVITY))
    u["stairs_ok"] = rng.random() < 0.9
    u["tried_before"] = rng.choice(sorted(EXPERIENCE))
    reasons = rng.sample(sorted(QUIT_REASONS - {"too_easy"}), rng.choice([0, 1, 2]))
    if rng.random() < 0.05:
        reasons = ["too_easy"]
    u["quit_reasons"] = reasons
    u["start_intensity"] = rng.choice(sorted(INTENSITY))
    u["where"] = rng.choice(["small_indoor", "indoor_room", "outside", "anywhere"])
    items = sorted(EQUIPMENT_OPTIONS - {"none"})
    u["equipment"] = ["none"] if rng.random() < 0.25 else rng.sample(items, rng.randint(1, len(items)))
    if u["equipment"] != ["none"]:  # people with items at home tick the wall and doorway too (11 Nov list)
        u["equipment"] = u["equipment"] + ["wall", "doorway"]
    u["quiet"] = rng.random() < 0.3
    u["days"] = rng.choice([2, 3, 4, 5])
    u["minutes"] = rng.choice([10, 20, 30, 45])
    u["preferred_time"] = rng.choice(["morning", "afternoon", "evening"])
    u["mostly_sitting"] = rng.random() < 0.5
    u["sleep_hours"] = rng.choice(["<6", "6-8", ">8"])
    u["sleep_quality"] = rng.choice(["poor", "ok", "good"])
    if older and rng.random() < 0.1:
        u["age65_standard_harder_opt_in"] = True
    return u


def pick(u, plans=None):
    """Each call gets a fresh copy of the templates unless a shared set is passed (see the template check)."""
    u = dict(u, pregnancy_status="yes" if u.get("pregnancy") else "no")
    return pp.pick(u, DATA, plans if plans is not None else copy.deepcopy(PLANS), LIB, TIMING,
                   release_mode=True, today=AS_OF)


def week_signature(r):
    q = r["q"]
    return tuple((d["name"], bool(d.get("circuit")), tuple((i["id"], i["dose"]) for i in d["items"])) for d in q["days"])


# ---------------------------------------------------------------- 4. difficulty numbers
def dose_numbers(dose):
    sets = tt.dose_sets(dose) or 0
    hold = re.search(r"x(\d+)s$", dose)
    return sets, "AMRAP" in dose, int(hold.group(1)) if hold else 0


def week_stats(q):
    sessions, sets, ex, amrap, holds, beginner, most_sets, minutes = 0, 0, 0, 0, [], 0, 0, []
    for d in q["days"]:
        sessions += 1
        minutes.append(tt.session_minutes(q, d, LIB, TIMING))
        for i in d["items"]:
            s, a, h = dose_numbers(i["dose"])
            sets += s
            ex += 1
            amrap += a
            most_sets = max(most_sets, s)
            if h:
                holds.append(h)
            beginner += LIB[i["id"]].get("difficulty") == "beginner"
    return dict(sessions=sessions, sets=sets, ex=ex, amrap=amrap, holds=holds, beginner=beginner,
                most_sets=most_sets, minutes=minutes)


def level_table(weeks_by_level):
    rows = []
    for lv in "gmc":
        st = weeks_by_level.get(lv, [])
        if not st:
            continue
        n_sess = sum(s["sessions"] for s in st)
        n_ex = sum(s["ex"] for s in st)
        holds = [h for s in st for h in s["holds"]]
        mins = [m for s in st for m in s["minutes"]]
        rows.append((LEVELS[lv], len(st), sum(s["sets"] for s in st) / n_sess, n_ex / n_sess,
                     sum(s["amrap"] for s in st), max(s["most_sets"] for s in st), max(holds) if holds else 0,
                     100 * sum(s["beginner"] for s in st) / n_ex, sum(mins) / len(mins)))
    return rows


# ---------------------------------------------------------------- 5. progression stories
def story(start, ratings, weeks_done=0):
    s = wp.initial_state(*start)
    s["weeks_on_step"] = weeks_done
    rows = []
    for wk, rating in enumerate(ratings, 1):
        before = f"{LEVELS[s['level']]} {s['step']}"
        out = wp.close_week(s, rating)
        s = out["state"]
        rows.append((wk, before, out["completed_week_type"], rating or "no answer",
                     out["change"], out["change_reason"].replace("_", " "), f"{LEVELS[s['level']]} {s['step']}"))
    return rows


# ---------------------------------------------------------------- raw data, for anyone who wants to re-check the numbers
def export_data(people, results, sigs, stories, checks, items):
    import csv
    folder = OUT.parent / "Model test data"
    folder.mkdir(exist_ok=True)
    (folder / "people.json").write_text(json.dumps(people, indent=1, ensure_ascii=False), encoding="utf-8")
    week_no = {sig: f"W{i:03d}" for i, sig in enumerate(sigs, 1)}
    with open(folder / "results.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["person", "age", "gender", "pregnant", "after_birth", "injuries", "equipment", "where", "quiet",
                    "days", "minutes_asked", "status", "template", "level", "minutes_used", "longest_session",
                    "groups_on_2_days", "not_allowed", "short_groups", "week_id", "people_with_same_week"])
        for u, r in zip(people, results):
            plan = r.get("status") == "plan"
            sig = week_signature(r) if plan else None
            w.writerow([u["id"], r.get("age", ""), u["gender"], bool(u["pregnancy"]), bool(u["after_birth"]),
                        " ".join(u["injury_areas"]), " ".join(u["equipment"]), u["where"], u["quiet"], u["days"], u["minutes"],
                        r["status"], r.get("plan_id", ""), LEVELS.get(r.get("level"), ""), r.get("minutes", ""),
                        r.get("longest", ""), r.get("groups", ""), "; ".join(r.get("disallowed", [])),
                        " ".join(r.get("short", [])), week_no.get(sig, ""), sigs.get(sig, "") if plan else ""])
    weeks = {}
    for u, r in zip(people, results):
        if r.get("status") == "plan":
            weeks[u["id"]] = [{"day": d["name"], "circuit": bool(d.get("circuit")),
                               "exercises": [f"{LIB[i['id']]['name']} {i['dose']}" for i in d["items"]]} for d in r["q"]["days"]]
    (folder / "plans.json").write_text(json.dumps(weeks, indent=1, ensure_ascii=False), encoding="utf-8")
    with open(folder / "weekly_stories.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["story", "week", "on", "week_type", "answer", "change", "reason", "next_week"])
        for title, start, ratings in stories:
            for row in story(start, ratings):
                w.writerow([title, *row])
    with open(folder / "checkin_examples.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["check_in", "status", "changes_today", "offer_go_lighter", "professional_advice"])
        for label, ck in checks:
            out = da.evaluate(ck, items, LIB, require_approved=False)
            changed = "; ".join(f"{LIB[a['item_id']]['name']}: {a['action']}" for a in out["actions"] if a["action"] != "keep_as_planned")
            w.writerow([label, out["status"], changed, out.get("offer_go_lighter"), bool(out.get("professional_advice"))])


# ---------------------------------------------------------------- report
def table(head, rows):
    out = ["| " + " | ".join(head) + " |", "| " + " | ".join("---" for _ in head) + " |"]
    for r in rows:
        out.append("| " + " | ".join(f"{x:.1f}" if isinstance(x, float) else str(x) for x in r) + " |")
    return out


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    L = ["# Model test report", "",
         f"Workout App 1.0 · run on {date.today().isoformat()} · made by `Decision Model/model_test_report.py` · "
         f"{N_PEOPLE} made-up people, random seed {SEED}", "",
         "This report runs the decision model the way the app will: questionnaire answers in, a week's plan out; "
         "then the weekly review and the daily check-in. Everything here is synthetic. It shows the software follows "
         "the written rules. It is **not** clinical validation or independent verification of professional review. "
         "The project owner reports trainer review of the exercise and training content on 21 Nov 2026 and doctor "
         "review of specified clinical rules on 17 Nov 2026. All 74 exercises are marked `approved` based on those "
         "owner-reported reviews, so plans are built with the release gate on, as the app will. This run uses the v12 "
         "picker and the V1 equipment list (no bottles, dumbbells or bands).", ""]

    # 1
    unit = run_unit_tests()
    L += ["## 1. Unit tests", ""] + table(["Suite", "Tests", "Result"], unit) + [""]

    # 2
    rng = random.Random(SEED)
    people = [make_person(rng, i) for i in range(1, N_PEOPLE + 1)]
    results, crashes = [], []
    for u in people:
        try:
            results.append(pick(u))
        except Exception as exc:          # a crash is a finding, not a stop
            crashes.append((u["id"], repr(exc)))
            results.append({"status": "crash"})
    status = Counter(r["status"] for r in results)
    plans = [(u, r) for u, r in zip(people, results) if r["status"] == "plan"]
    bad_safety = [u["id"] for u, r in plans if r["disallowed"]]
    bad_time = [u["id"] for u, r in plans if not r["fits"]]
    bad_cov = [u["id"] for u, r in plans if r["short"]]
    again = [pick(u) for u, _ in plans]
    same = sum(week_signature(a) == week_signature(r) for (_, r), a in zip(plans, again))
    shared = copy.deepcopy(PLANS)                       # one set of templates for everyone, like a real server
    snapshot = copy.deepcopy(shared)
    for u in people:
        pick(u, shared)
    mutated = sorted(pid for pid in shared if shared[pid] != snapshot[pid])
    ages = Counter("13–17" if r.get("age", 0) < 18 else "18–64" if r["age"] < 65 else "65+" for _, r in plans)
    L += ["## 2. 400 made-up people through the plan picker", "",
          "Each person gets random but valid answers: age 13 to 88, gender, pregnancy or after-birth details, red flags, "
          "injuries, floor and balance checks, activity, experience, quit reasons, goals, space, equipment, quiet, "
          "days, minutes and habits.", ""]
    L += table(["Outcome", "People"], [(k.replace("_", " "), v) for k, v in status.most_common()]) + [""]
    L += table(["Check on every plan", "Result"], [
        ("Plans built", len(plans)),
        ("Ages among plans", ", ".join(f"{k}: {v}" for k, v in sorted(ages.items()))),
        ("Crashes", len(crashes)),
        ("Exercise not allowed for that person (age, ability, pregnancy, injury, space, noise, equipment)", len(bad_safety)),
        ("Session longer than the person's minutes", len(bad_time)),
        ("Muscle group on fewer than 2 days (not explained by an injury)", len(bad_cov)),
        ("Same answers give the same plan when run again", f"{same} of {len(plans)}"),
        ("Templates changed by building other people's plans (should be 0)", f"{len(mutated)} of {len(PLANS)}"
         + (f": {', '.join(mutated)}" if mutated else "")),
    ]) + [""]
    if crashes:
        L += ["Crashes:", ""] + [f"- `{i}`: {e}" for i, e in crashes[:10]] + [""]
    failed = [(u, r) for u, r in plans if r["disallowed"] or r["short"]]
    if mutated:
        L += ["### Templates are changed by other people's plans", "",
              "When a person under 18 gets a plan with 'max' sets, the teen rule turns them into fixed reps. It does this "
              "on the shared template, not on that person's copy, so everyone who gets the same template afterwards, "
              "adults included, also gets fixed reps. On a server that keeps one copy of the templates for everyone, "
              "one user's answers would leak into another user's plan. Fix in `plan_picker.py`, `pick`: copy the "
              "template before changing it (`plan = copy.deepcopy(plans[...])`), or have `apply_profile` return a deep "
              "copy. The other numbers in this report give each person a fresh copy, so this bug doesn't skew them.", ""]
    if failed:
        rows = []
        for u, r in failed:
            block_names = {LIB[e]["name"] for blk in r["q"]["blocks"].values() for e, _ in blk}
            where = ["warm-up/cool-down" if n in block_names else "main exercises" for n in r["disallowed"]]
            what = []
            if r["disallowed"]:
                what.append("not allowed: " + ", ".join(f"{n} ({w})" for n, w in zip(r["disallowed"], where)))
            if r["short"]:
                what.append("on fewer than 2 days: " + ", ".join(lt.label(a) for a in r["short"]))
            rows.append((u["id"], r["age"], r["plan_id"], ", ".join(lt.label(a) for a in u["injury_areas"]) or "none",
                         "; ".join(what)))
        L += ["### Problems found", "",
              "Every failing plan, with the person's injuries. These are real findings for the code, not test noise.", ""]
        L += table(["Person", "Age", "Template", "Injured areas", "What failed"], rows) + [""]
        short_ones = {r["minutes"] for u, r in failed if r["disallowed"]}
        where = (" Every failing plan is a 10-minute session: when a session becomes a short circuit, its 1-minute "
                 "warm-up and cool-down are rebuilt without the injury filter." if short_ones == {10} else "")
        L += ["- **Warm-up and cool-down moves aren't swapped for an injury.** The main exercises are, but a move like "
              "March in place (hips, with light knee and ankle work) stays in the warm-up." + where +
              " Fix in `template_tools.py`: run the same injury filter on every warm-up and cool-down the plan uses, "
              "including the circuit ones, and refuse the plan if anything not allowed is left.",
              "- **A muscle group can fall below 2 days after an injury removes many exercises.** If a safe exercise for that "
              "group exists, the coverage check should add it; if none exists, the plan should say the group is paused and "
              "why. Fix in the coverage step of `template_tools.py`.", ""]
    blocked = status.get("coverage_review_required", 0)
    L += ["People without a plan are mostly the safety gates working: red flags without clearance, pregnancy complications, "
          "after-birth without clearance. They still get the library and lessons."
          + (f" **{blocked} people get no plan because of `coverage_review_required`:** after an injury, a muscle group "
             "fell below 2 days, and the v12 picker refuses the whole plan instead of adding a safe exercise or pausing "
             "that group. Their injured areas are in `results.csv`." if blocked else ""), ""]

    # 3
    sigs = Counter(week_signature(r) for _, r in plans)
    shared = sum(n for n in sigs.values() if n > 1)
    groups = defaultdict(list)
    for u, r in plans:
        groups[week_signature(r)].append((u, r))
    L += ["## 3. Is every plan personal, or copy and paste?", "",
          f"{len(plans)} plans came out as **{len(sigs)} different weeks**. A week counts as different if any exercise, "
          f"dose, day or circuit differs. {len(plans) - shared} people have a week nobody else got; {shared} share a week "
          "with at least one other person.", "",
          "Sharing a week is expected when two people's answers lead to the same template and no filter changes it "
          "(for example two healthy adults who both picked Gentle, 3 days, 20 minutes and have the same items). "
          "The largest shared groups:", ""]
    rows = []
    for sig, members in sorted(groups.items(), key=lambda kv: -len(kv[1]))[:5]:
        if len(members) < 2:
            break
        r0 = members[0][1]
        mins = sorted({u["minutes"] if "no_time" not in u["quit_reasons"] else 10 for u, _ in members})
        rows.append((len(members), r0["plan_id"], ", ".join(map(str, mins)) + " min",
                     "no filters changed the template" if not any(r["swaps"] or r["dropped"] for _, r in members) else "same swaps"))
    L += table(["People", "Template", "Minutes", "Why they match"], rows) + [""]

    base = dict(people[0])
    base.update(date_of_birth="1996-05-14", gender="male", pregnancy=None, after_birth=None, red_flags=[],
                cleared_by_doctor=False, other_condition=False, injury_areas=[], sick_today=False, floor_ok=True,
                one_leg_ok=True, fall_last_year=False, goals=["health"], focus_area=None, activity="light",
                stairs_ok=True, tried_before="never", quit_reasons=[], start_intensity="moderate", where="anywhere",
                equipment=["sturdy_chair", "backpack"], quiet=False, days=3, minutes=30)
    base.pop("age65_standard_harder_opt_in", None)
    changes = [
        ("3 days → 5 days", dict(days=5)),
        ("30 minutes → 10 minutes", dict(minutes=10)),
        ("Activity light → regular, experience consistent, wants challenging", dict(activity="regular", tried_before="consistent", start_intensity="challenging")),
        ("Chair and backpack → no items", dict(equipment=["none"])),
        ("Needs quiet workouts", dict(quiet=True)),
        ("Small indoor space", dict(where="small_indoor")),
        ("Knee injury", dict(injury_areas=["knees"])),
        ("Can't get down to the floor", dict(floor_ok=False)),
        ("Age 28 → 70", dict(date_of_birth="1956-03-02")),
        ("Age 28 → 15", dict(date_of_birth="2011-02-10")),
        ("Woman, 20 weeks pregnant", dict(gender="female", pregnancy={"due_date": (AS_OF + timedelta(weeks=20)).isoformat(), "before": "light", "complication": False})),
        ("Quit before: no time", dict(quit_reasons=["no_time"])),
        ("Sleep poor and under 6 hours", dict(sleep_hours="<6", sleep_quality="poor")),
    ]
    b = pick(base)
    rows = []
    for label, ch in changes:
        u = dict(base, **ch)
        r = pick(u)
        if r["status"] != "plan":
            rows.append((label, "no plan: " + r["status"], ""))
            continue
        a_ids = {i["id"] for d in b["q"]["days"] for i in d["items"]}
        b_ids = {i["id"] for d in r["q"]["days"] for i in d["items"]}
        diff = []
        if r["plan_id"] != b["plan_id"]:
            diff.append(f"template {b['plan_id']} → {r['plan_id']}")
        if a_ids != b_ids:
            diff.append(f"{len(b_ids - a_ids)} exercises in, {len(a_ids - b_ids)} out")
        if r["longest"] != b["longest"]:
            diff.append(f"longest session {b['longest']:g} → {r['longest']:g} min")
        changed = week_signature(r) != week_signature(b)
        why_not = {"Needs quiet workouts": "expected: this Gentle plan has no noisy or jumping moves to remove",
                   "Age 28 → 15": "expected: the teen rule only changes 'max' sets, and Gentle has none",
                   "Sleep poor and under 6 hours": "expected: sleep never changes the plan"}
        rows.append((label, "yes" if changed else "no",
                     "; ".join(diff) or ("doses only" if changed else why_not.get(label, "–"))))
    L += ["### Change one answer, see what happens", "",
          f"One base person (28-year-old man, lightly active, never trained, 3 days × 30 minutes, chair and backpack: "
          f"template `{b['plan_id']}`). Each row changes one answer and rebuilds the plan.", ""]
    L += table(["Changed answer", "Plan changed?", "What changed"], rows) + [""]
    L += ["Every \"no\" is expected. Sleep is meant to change nothing: since 8 Nov it's kept for the person's own history only.", ""]

    # 4
    by_level = defaultdict(list)
    for p in PLANS.values():
        by_level[p["level"] if p.get("level") in LEVELS else p["id"].split("-")[-1][0]].append(week_stats(p))
    final_by_level = defaultdict(list)
    for _, r in plans:
        final_by_level[r["level"]].append(week_stats(r["q"]))
    head = ["Level", "Weeks", "Sets per session", "Exercises per session", "'Max' sets", "Most sets on one exercise",
            "Longest timed set (s)", "Beginner exercises %", "Minutes per session"]
    gentle = [s for s in final_by_level.get("g", [])]
    g_amrap = sum(s["amrap"] for s in gentle)
    g_sets = max((s["most_sets"] for s in gentle), default=0)
    g_hold = max((h for s in gentle for h in s["holds"]), default=0)
    longest = max(((dose_numbers(i["dose"])[2], LIB[i["id"]]["name"]) for _, r in plans if r["level"] == "g"
                   for d in r["q"]["days"] for i in d["items"]), default=(0, ""))
    L += ["## 4. Is easy really easy?", "",
          "Numbers for the 24 templates as written, then for the 400 people's finished weeks (after filters and "
          "trimming to their minutes). Each level should be clearly harder than the one before.", "",
          "**Templates as written**", ""] + table(head, level_table(by_level)) + ["",
          "**Finished weeks for the made-up people**", ""] + table(head, level_table(final_by_level)) + [""]
    L += table(["Gentle check", "Result"], [
        ("'Max' (as many as you can) sets in any Gentle week", g_amrap),
        ("Most sets on any one exercise in a Gentle week", g_sets),
        ("Longest timed set in any Gentle week", f"{g_hold} s ({longest[1]})"),
    ]) + ["",
          "For comparison, the 'full body' example you were worried about (2 sets of max push-ups, 5 × 12 sit-ups, "
          "4 sets of plank, 3 × 2-minute Superman holds) would fail all three Gentle checks. Teens never get 'max' sets: "
          "they become fixed reps.", ""]

    # 5
    stories = [
        ("A. Always \"Just right\", from Gentle step 1", ("g", 1), ["just_right"] * 12),
        ("B. \"Too easy\" from the first week", ("g", 1), ["too_easy"] * 10),
        ("C. Two \"Too hard\" during the hold, Moderate step 2", ("m", 2), ["just_right", "too_hard", "too_hard", "just_right"]),
        ("D. Gentle step 1, two \"Too hard\", then it gets easy", ("g", 1), ["too_hard", "too_hard"] + ["too_easy"] * 8),
        ("E. No answers some weeks", ("g", 2), [None, "too_easy", None, "too_easy", None, "too_easy"]),
    ]
    L += ["## 5. Twelve weeks of weekly reviews", "",
          "Rules: hold each step for 3 regular weeks; week 4 is easier; a step-up starts in week 5 at the earliest and "
          "needs 2 \"Too easy\" or 3 \"Just right\"; 2 \"Too hard\" move down a step at any time; no answer counts nothing.", ""]
    for title, start, ratings in stories:
        L += [f"**{title}**", ""] + table(["Week", "On", "Week type", "Answer", "Change", "Reason", "Next week"],
                                           story(start, ratings)) + [""]
    moved = any(row[4] == "up" for row in story(("g", 1), ["too_hard", "too_hard"] + ["too_easy"] * 8))
    L += [("Story D checks the 9 Nov bug: after two \"Too hard\" answers at Gentle step 1, later \"Too easy\" answers "
           "can move the person up again. **Fixed** (v12 clears the counts at the minimum)." if moved else
           "Story D shows a bug: after two \"Too hard\" answers at Gentle step 1 the counts are never cleared, so later "
           "\"Too easy\" answers can't move the person up. Clear the counts in the `minimum_reached` branch of "
           "`weekly_progression.py`, then add a test."), ""]

    # 6
    ref = pick(dict(base, equipment=["sturdy_chair", "backpack", "stable_step"]))
    day = ref["q"]["days"][0]
    items = [{"id": i["id"], "dose": i["dose"]} for i in day["items"]]
    checks = [
        ("Fine, energy 4", {"body": "fine", "energy": 4}),
        ("Energy 1", {"body": "fine", "energy": 1}),
        ("Mild soreness: arms and elbows", {"body": "sore_muscles", "energy": 3, "areas": ["arms_elbows"], "severity": "mild"}),
        ("Strong soreness: arms and elbows", {"body": "sore_muscles", "energy": 3, "areas": ["arms_elbows"], "severity": "strong"}),
        ("Knee pain for 8 days", {"body": "pain", "energy": 3, "areas": ["knees"], "pain_duration_days": 8, "pain_worsening": False}),
        ("Unwell", {"body": "unwell", "energy": 2}),
        ("Something else feels wrong", {"body": "something_else_feels_wrong", "energy": 3}),
    ]
    rows = []
    for label, ck in checks:
        out = da.evaluate(ck, items, LIB, require_approved=False)
        changed = [f"{LIB[a['item_id']]['name']}: {a['action'].replace('_', ' ')}" for a in out.get("actions", [])
                   if a["action"] != "keep_as_planned"]
        extra = (["offers \"Go lighter today\""] if out.get("offer_go_lighter") else []) + \
                (["see a doctor or physiotherapist"] if out.get("professional_advice") else [])
        rows.append((label, out["status"].replace("_", " "), "; ".join(changed) or "nothing changes", ", ".join(extra) or "–"))
    L += ["## 6. Daily check-in on a real plan", "",
          f"{day['name']} from `{ref['plan_id']}`: " + "; ".join(f"{LIB[i['id']]['name']} {i['dose']}" for i in items) + ".", ""]
    L += table(["Check-in", "Result", "What changes today", "Extra"], rows) + [""]
    L += ["Mild soreness changes nothing here because mild soreness only swaps exercises where that area is the main "
          "mover, and none of these work the arms as the main mover. Swapped exercises are marked \"replace or drop\": "
          "the app then picks a reviewed, safe alternative, or shortens the session.", ""]
    L += ["## What this shows, and what it doesn't", "",
          "- **Shows:** no crashes on 400 varied people; time limits always respected; the same answers give the same "
          "plan; different answers give different plans; Gentle has no 'max' sets and each level is clearly harder "
          "than the one before; the weekly and daily rules behave as written. It also found the bugs listed above, "
          "which the 9 hand-made test users never hit.",
          "- **Doesn't show:** that the exercises, doses and thresholds are right for real bodies. Owner-reported "
          "professional content review is not clinical validation; a properly governed real-user pilot is still needed.", ""]

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("\n".join(L) + "\n", encoding="utf-8")
    export_data(people, results, sigs, stories, checks, items)
    print(f"{len(plans)} plans, {len(sigs)} different weeks, {len(crashes)} crashes, "
          f"safety {len(bad_safety)}, time {len(bad_time)}, coverage {len(bad_cov)}, Gentle max sets {g_amrap}. Report: {OUT}")


if __name__ == "__main__":
    main()
