"""Exercise library tools for Workout App 1.0.

Usage:
    python library_tools.py check     validate the tags and run the coverage test
    python library_tools.py outline   write the topic/subtopic outline for the write-ups

Both read exercises.json next to this script and write a Markdown file next to it.
Rerun "check" after every change to exercises.json.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIBRARY = HERE / "exercises.json"
DATASET = HERE.parent / "Sources" / "free-exercise-db exercises.json"
REPORT = HERE / "Library check report.md"
OUTLINE = HERE / "Library content outline.md"

AREAS = ["neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows", "wrists",
         "core", "hips", "glutes", "thighs", "knees", "calves_shins", "ankles_feet"]
COVERAGE_AREAS = ["chest", "shoulders", "upper_back", "lower_back", "arms_elbows",
                  "core", "glutes", "thighs", "calves_shins"]
LABEL = {"upper_back": "upper back", "lower_back": "lower back", "arms_elbows": "arms and elbows",
         "calves_shins": "calves and shins", "ankles_feet": "ankles and feet"}
THIN = 3  # fewer strength exercises than this for an area = thin

ENUMS = {
    "category": {"strength", "cardio", "balance", "mobility"},
    "group": {"warmup", "cardio", "push", "pull", "arms", "back", "squat", "lunge", "hinge",
              "calf", "core", "balance", "mobility", "hips"},
    "difficulty": {"beginner", "intermediate", "advanced"},
    "position": {"standing", "seated", "inclined", "plank", "kneeling", "all_fours",
                 "face_down", "on_back", "side_lying"},
    "balance": {"low", "medium", "high"},
    "impact": {"low", "high"},
    "noise": {"quiet", "some", "loud"},
    "space": {"small", "room", "outdoor"},
    "format": {"reps", "per_side_reps", "timed", "per_side_timed", "intervals"},
    "review": {"draft", "reviewed", "approved"},
}
ROLES = {"warmup", "main", "cooldown"}
WEIGHTS = {"light", "medium", "heavy"}
EQUIPMENT = {"wall", "table_or_counter", "sturdy_chair", "stable_step", "backpack",
             "backpack_or_bottles", "doorway"}
FLOOR_POSITIONS = {"plank", "kneeling", "all_fours", "face_down", "on_back", "side_lying"}
# 11 Nov 2026: wall and doorway are choices on the equipment question, so like every other
# item they are used only when the person ticks them. Nothing is assumed any more.
ALWAYS_AVAILABLE = set()
BALANCE_ORDER = {"low": 0, "medium": 1, "high": 2}
REQUIRED = ["id", "name", "category", "roles", "group", "family", "rank", "difficulty",
            "primary", "secondary", "position", "floor_work", "balance", "balance_supported",
            "impact", "noise", "space", "equipment", "format", "seated_ok", "seated_version",
            "cautions", "free_exercise_db", "review"]

STRENGTH_CUE = {
    "reps": "Stop 2 reps before you couldn't do another one.",
    "per_side_reps": "Stop 2 reps before you couldn't do another one.",
    "timed": "Stop when your form starts to slip, even before the time is up.",
    "per_side_timed": "Stop when your form starts to slip, even before the time is up.",
    "intervals": "Stop when your form starts to slip.",
}
CATEGORY_CUE = {
    "mobility": "Easy and controlled, in a range that feels comfortable.",
    "balance": "Touch your support as soon as you wobble.",
    "cardio": "You should be able to talk in short sentences.",
}


def effort_cue(e):
    return CATEGORY_CUE.get(e["category"]) or STRENGTH_CUE[e["format"]]

# Main-block exercises of the sample Moderate plan (the plan that worked for you).
SAMPLE_PLAN = ["push-up", "incline-push-up", "chair-dip", "plank", "squat", "reverse-lunge",
               "step-up", "calf-raise", "backpack-row", "superman-hold", "leg-raise",
               "walk-jog-intervals"]

PROFILES = [
    ("Adult", "Healthy adult, no limits", {}),
    ("Shy", "Shy user in a small, quiet room", {"quiet": True, "small_space": True}),
    ("NoFloor", "Can't get down to the floor (any age)", {"no_floor": True}),
    ("65+", "65+ default", {"age65": True}),
    ("Frail", "Frail 82-year-old: no floor, no one-leg stand", {"age65": True, "no_floor": True, "no_one_leg": True}),
    ("Frail+knee", "Frail 82-year-old with moderately sore knees", {"age65": True, "no_floor": True, "no_one_leg": True, "avoid": {"knees": "moderate"}}),
    ("Preg", "Pregnant, second trimester", {"pregnant_after_t1": True}),
    ("Shoulder", "Adult with shoulder pain", {"avoid": {"shoulders": "pain"}}),
    ("NoItems", "No household items: ticks only Wall and Doorway", {"equipment": {"wall", "doorway"}}),
    ("65+NoChair", "65+ with no sturdy chair or other items: ticks only Wall and Doorway", {"age65": True, "equipment": {"wall", "doorway"}}),
    ("NothingTicked", "Ticked nothing at all, not even a wall or doorway", {"equipment": set()}),
]
# Check-in levels: mild = main movers only; moderate = plus heavy helpers; pain (or strong) = every helper.


def label(area):
    return LABEL.get(area, area)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------- validation

def validate(exercises):
    problems = []
    ids = [e.get("id") for e in exercises]
    by_id = {e.get("id"): e for e in exercises}
    seen = set()
    for i in ids:
        if i in seen:
            problems.append(f"Duplicate id: {i}")
        seen.add(i)

    families = {}
    for e in exercises:
        eid = e.get("id", "?")
        missing = [k for k in REQUIRED if k not in e]
        if missing:
            problems.append(f"{eid}: missing fields {missing}")
            continue
        for field, allowed in ENUMS.items():
            if e[field] not in allowed:
                problems.append(f"{eid}: {field} '{e[field]}' is not one of {sorted(allowed)}")
        if not e["roles"] or not set(e["roles"]) <= ROLES:
            problems.append(f"{eid}: roles {e['roles']} must be from {sorted(ROLES)}")
        if not e["primary"]:
            problems.append(f"{eid}: needs at least one primary area")
        for a in e["primary"] + list(e["secondary"]):
            if a not in AREAS:
                problems.append(f"{eid}: unknown body area '{a}'")
        for a, w in e["secondary"].items():
            if w not in WEIGHTS:
                problems.append(f"{eid}: helper weight '{w}' for {a} must be light, medium or heavy")
            if a in e["primary"]:
                problems.append(f"{eid}: {a} is both primary and secondary")
        for item in e["equipment"]:
            if item not in EQUIPMENT:
                problems.append(f"{eid}: unknown equipment '{item}'")
        if e["floor_work"] != (e["position"] in FLOOR_POSITIONS):
            problems.append(f"{eid}: floor_work {e['floor_work']} doesn't match position '{e['position']}'")
        bs = e["balance_supported"]
        if bs is not None:
            if e["balance"] == "low":
                problems.append(f"{eid}: balance_supported is set but balance is already low")
            elif bs not in BALANCE_ORDER or BALANCE_ORDER[bs] >= BALANCE_ORDER[e["balance"]]:
                problems.append(f"{eid}: balance_supported '{bs}' must be lower than balance '{e['balance']}'")
        sv = e["seated_version"]
        if sv is not None:
            if sv not in by_id:
                problems.append(f"{eid}: seated_version '{sv}' doesn't exist")
            elif by_id[sv]["position"] != "seated":
                problems.append(f"{eid}: seated_version '{sv}' isn't a seated exercise")
        if e["family"] is None:
            if e["rank"] is not None:
                problems.append(f"{eid}: rank set without a family")
        else:
            if not isinstance(e["rank"], int) or e["rank"] < 1:
                problems.append(f"{eid}: family '{e['family']}' needs a rank of 1 or more")
            families.setdefault(e["family"], []).append((e["rank"], eid))
        if e["category"] == "strength" and "main" not in e["roles"]:
            problems.append(f"{eid}: strength exercises need the 'main' role")
        if not e["cautions"]:
            problems.append(f"{eid}: add at least one caution for the write-up")

    for fam, members in families.items():
        ranks = [r for r, _ in members]
        if len(ranks) != len(set(ranks)):
            problems.append(f"Family '{fam}' has repeated ranks: {sorted(members)}")
    for area in COVERAGE_AREAS:
        if not any(area in e["primary"] and e["category"] == "strength" for e in exercises if "primary" in e):
            problems.append(f"No strength exercise has {label(area)} as its main area")
    return problems


def cross_check_dataset(exercises):
    refs = [(e["id"], e["free_exercise_db"]) for e in exercises if e.get("free_exercise_db")]
    if not DATASET.exists():
        return None, refs
    dataset_ids = {d["id"] for d in load(DATASET)}
    missing = [(eid, r["id"]) for eid, r in refs if r["id"] not in dataset_ids]
    return missing, refs


# ---------------------------------------------------------------- filters

def mode_for(e, p):
    """Return 'as written', 'supported', or None (not allowed) for profile p."""
    if p.get("no_floor") and e["floor_work"]:
        return None
    if p.get("age65") and e["position"] == "face_down":
        return None
    if (p.get("age65") or p.get("quiet")) and e["impact"] == "high":
        return None
    if p.get("quiet") and e["noise"] != "quiet":
        return None
    if p.get("small_space") and e["space"] != "small":
        return None
    if p.get("no_outdoor") and e["space"] == "outdoor":
        return None
    if p.get("no_outdoor") and e["space"] == "outdoor":
        return None
    if p.get("pregnant_after_t1") and e["position"] in ("on_back", "face_down"):
        return None  # no lying on the back (WHO) or on the belly as the bump grows
    if (p.get("pregnant") or p.get("pregnant_after_t1")) and e.get("head_below_hips"):
        return None  # any trimester, until the reviewer approves it
    if (p.get("pregnant") or p.get("pregnant_after_t1")) and e.get("head_below_hips"):
        return None  # any trimester, until the reviewer approves it
    have = p.get("equipment")  # None = not filtered; otherwise the items the user has
    if have is not None:
        for item in set(e["equipment"]) - ALWAYS_AVAILABLE:
            if item == "backpack_or_bottles":
                if not ({"backpack", "bottles"} & have):
                    return None
            elif item not in have:
                return None
    have = p.get("equipment")  # None = not filtered; otherwise the items the user has
    if have is not None:
        for item in set(e["equipment"]) - ALWAYS_AVAILABLE:
            if item == "backpack_or_bottles":
                if not ({"backpack", "bottles"} & have):
                    return None
            elif item not in have:
                return None
    for area, level in p.get("avoid", {}).items():
        if area in e["primary"]:
            return None
        weight = e["secondary"].get(area)
        if weight and (level == "pain" or (level == "moderate" and weight == "heavy")):
            return None
    needs_support = p.get("no_one_leg") or p.get("age65") or p.get("pregnant_after_t1")
    if needs_support and e["balance"] == "high":
        return None
    if needs_support and e["balance"] == "medium":
        return "supported" if e["balance_supported"] else None
    return "as written"


def coverage(exercises, p):
    allowed = {e["id"]: m for e in exercises if (m := mode_for(e, p))}
    strength = [e for e in exercises if e["id"] in allowed and e["category"] == "strength"]
    per_area = {a: [e["id"] for e in strength if a in e["primary"]] for a in COVERAGE_AREAS}
    roles = {
        "Warm-up options": sum(1 for e in exercises if e["id"] in allowed and "warmup" in e["roles"]),
        "Cardio options": sum(1 for e in exercises if e["id"] in allowed and e["category"] == "cardio" and "main" in e["roles"]),
        "Balance options": sum(1 for e in exercises if e["id"] in allowed and e["category"] == "balance"),
        "Cool-down options": sum(1 for e in exercises if e["id"] in allowed and "cooldown" in e["roles"]),
    }
    sample_kept = sum(1 for i in SAMPLE_PLAN if i in allowed)
    supported = sum(1 for m in allowed.values() if m == "supported")
    return allowed, per_area, roles, sample_kept, supported


# ---------------------------------------------------------------- check report

def cell(n):
    if n == 0:
        return "**0 gap**"
    if n < THIN:
        return f"{n} thin"
    return str(n)


def run_check(data):
    ex = data["exercises"]
    problems = validate(ex)
    missing, refs = cross_check_dataset(ex) if not problems else (None, [])
    lines = ["# Library Check Report", "",
             f"Library version {data.get('version')} · {len(ex)} exercises · made by `library_tools.py check`", ""]

    lines += ["## 1. Tag problems", ""]
    if problems:
        lines += [f"- {p}" for p in problems] + ["", "Fix these and rerun before reading the rest."]
        write(REPORT, lines)
        return problems
    lines += ["None. Every exercise has valid tags.", ""]

    lines += ["## 2. Cross-check with free-exercise-db", ""]
    if missing is None:
        lines += ["The dataset file wasn't found in `Sources/`, so this check was skipped.", ""]
    elif missing:
        lines += [f"- {eid}: dataset id `{rid}` not found" for eid, rid in missing] + [""]
    else:
        same = sum(1 for _, r in refs if r["match"] == "same")
        lines += [f"All {len(refs)} linked ids exist in the dataset ({same} same exercise, "
                  f"{len(refs) - same} similar). {len(ex) - len(refs)} exercises have no match there.", ""]

    results = [(short, long, coverage(ex, p)) for short, long, p in PROFILES]
    lines += ["## 3. Coverage by user type", "",
              f"Strength exercises whose main area is each muscle group, after that user's filters. "
              f"Under {THIN} is thin; 0 is a gap.", ""]
    lines += ["| Area | " + " | ".join(s for s, _, _ in results) + " |",
              "| --- |" + " --- |" * len(results)]
    for a in COVERAGE_AREAS:
        lines.append(f"| {label(a)} | " + " | ".join(cell(len(r[1][a])) for _, _, r in results) + " |")
    for key in ["Warm-up options", "Cardio options", "Balance options", "Cool-down options"]:
        lines.append(f"| {key} | " + " | ".join(cell(r[2][key]) if key != "Warm-up options" else str(r[2][key])
                                               for _, _, r in results) + " |")
    lines.append(f"| Sample plan kept (of {len(SAMPLE_PLAN)}) | " + " | ".join(str(r[3]) for _, _, r in results) + " |")
    lines.append("| Allowed only with support | " + " | ".join(str(r[4]) for _, _, r in results) + " |")
    lines.append(f"| Allowed in total (of {len(ex)}) | " + " | ".join(str(len(r[0])) for _, _, r in results) + " |")
    lines += ["", "Column key: " + "; ".join(f"**{s}** = {l}" for s, l, _ in results) + ".", "",
              "How to read it:", "",
              "- These counts are what the safety filters allow. The user's level then picks the easier or harder "
              "version in each family, so a frail user gets the rank-1 versions, not chair dips.",
              "- A gap under pain is expected. Every exercise that uses that area is removed, and the check-in's "
              "fallback rule fills the session from other areas.", ""]

    lines += ["## 4. What to add next", "",
              "Areas that are thin or empty, and for whom. New exercises here fix the most users at once.", "",
              "| Area | Thin or empty for |", "| --- | --- |"]
    for a in COVERAGE_AREAS:
        who = [s for s, _, r in results if len(r[1][a]) < THIN]
        if who:
            lines.append(f"| {label(a)} | {', '.join(who)} |")
    lines.append("")

    lines += ["## 5. All exercises and their tags", "",
              "| Exercise | Main areas | Position | Floor | Balance (supported) | Impact | Noise | Space | Equipment |",
              "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"]
    for e in ex:
        bal = e["balance"] + (f" ({e['balance_supported']})" if e["balance_supported"] else "")
        lines.append(f"| {e['name']} | {', '.join(label(a) for a in e['primary'])} | {e['position'].replace('_', ' ')} | "
                     f"{'yes' if e['floor_work'] else 'no'} | {bal} | {e['impact']} | {e['noise']} | {e['space']} | "
                     f"{', '.join(x.replace('_', ' ') for x in e['equipment']) or 'none'} |")
    write(REPORT, lines)
    return problems


# ---------------------------------------------------------------- content outline

SECTIONS = [
    ("Warm-up", lambda e: e["group"] == "warmup"),
    ("Cardio", lambda e: e["group"] == "cardio"),
    ("Push: chest, shoulders, triceps", lambda e: e["group"] == "push"),
    ("Pull and upper back", lambda e: e["group"] == "pull"),
    ("Arms", lambda e: e["group"] == "arms"),
    ("Lower back", lambda e: e["group"] == "back"),
    ("Legs and glutes", lambda e: e["group"] in {"squat", "lunge", "hinge", "hips", "calf"}),
    ("Core", lambda e: e["group"] == "core"),
    ("Balance", lambda e: e["group"] == "balance"),
    ("Mobility and cool-down", lambda e: e["group"] == "mobility"),
]

SUBTOPICS = [
    ("About", "2 to 3 sentences: what it is and what it does for you."),
    ("Muscles worked", "Plain words: the main muscles, then the helpers."),
    ("How to do it", "4 to 6 numbered steps, starting with the starting position."),
    ("Breathing", "One line."),
    ("Common mistakes", "3 to 4 mistakes, each with its fix."),
    ("Make it easier / Make it harder", "One line each, using the versions named below."),
    ("With support or seated", "Only where the details list a supported or seated version."),
    ("Safety notes", "Cover every point under 'Safety notes must cover', in plain words."),
    ("For beginners", "1 to 2 tips."),
    ("For advanced users", "1 to 2 tips."),
]


def family_neighbours(e, by_family):
    if not e["family"]:
        return None, None
    members = sorted(by_family[e["family"]], key=lambda x: x["rank"])
    idx = [m["id"] for m in members].index(e["id"])
    easier = members[idx - 1]["name"] if idx > 0 else None
    harder = members[idx + 1]["name"] if idx + 1 < len(members) else None
    return easier, harder


def safety_points(e):
    pts = list(e["cautions"])
    if e["floor_work"]:
        pts.append("Needs getting down to the floor and back up (not offered to users who can't)")
    if e["position"] == "on_back":
        pts.append("Lying on the back: not offered after the first trimester of pregnancy")
    if e["position"] == "face_down":
        pts.append("Face down on the floor: not offered from age 65 by default, or after the first trimester of pregnancy")
    if e["impact"] == "high":
        pts.append("High impact: left out of quiet plans and, by default, from age 65")
    if e["balance"] == "medium" and e["balance_supported"]:
        pts.append("Balance: hold a chair or wall if unsteady; support is required from 65, in pregnancy, "
                   "and for anyone who can't stand on one leg for 10 seconds")
    elif e["balance"] == "medium":
        pts.append("Needs steady balance and can't be supported: not offered to users who fail the one-leg check")
    elif e["balance"] == "high":
        pts.append("High balance demand: not offered from 65, in pregnancy, or to users who fail the one-leg check")
    pts.append("Stop if anything turns into sharp pain")
    return pts


def run_outline(data):
    ex = data["exercises"]
    by_id = {e["id"]: e for e in ex}
    by_family = {}
    for e in ex:
        if e["family"]:
            by_family.setdefault(e["family"], []).append(e)

    lines = ["# Library Content Outline", "",
             f"{len(ex)} exercises · made by `library_tools.py outline` from `exercises.json` · "
             "rerun it after changing the tags", "",
             "Each exercise below is one topic. Write the same 10 subtopics for each, using the details listed "
             "under it. The writing rules and the return format are in `Writing brief.md`.", "",
             "## The 10 subtopics (every exercise)", ""]
    for n, (title, rule) in enumerate(SUBTOPICS, 1):
        lines.append(f"{n}. **{title}**: {rule}")
    lines += ["", "The effort cue and the general stop rule are fixed text; the app adds them, so don't write them.", ""]

    done = set()
    for section, test in SECTIONS:
        members = [e for e in ex if test(e) and e["id"] not in done]
        if not members:
            continue
        lines += [f"## {section}", ""]
        for e in members:
            done.add(e["id"])
            easier, harder = family_neighbours(e, by_family)
            helpers = ", ".join(f"{label(a)} ({w})" for a, w in e["secondary"].items()) or "none"
            setup = [e["position"].replace("_", " ") + (", on the floor" if e["floor_work"] else ""),
                     ", ".join(x.replace("_", " ") for x in e["equipment"]) or "no equipment",
                     f"{e['space']} space", e["noise"], f"{e['impact']} impact"]
            lines += [f"### {e['name']} (`{e['id']}`)", "",
                      f"- **Works:** {', '.join(label(a) for a in e['primary'])} · helpers: {helpers}",
                      f"- **Set-up:** {' · '.join(setup)}",
                      f"- **Format:** {e['format'].replace('_', ' ')} · effort cue (fixed): \"{effort_cue(e)}\"",
                      f"- **Make it easier:** {easier or 'none in the library yet'} · "
                      f"**Make it harder:** {harder or 'none in the library yet'}"]
            support = []
            if e["balance_supported"]:
                support.append("holding a chair or wall")
            if e["seated_ok"]:
                support.append("the same move, seated")
            if e["seated_version"]:
                support.append(f"seated version: {by_id[e['seated_version']]['name']}")
            if support:
                lines.append(f"- **With support or seated:** {'; '.join(support)}")
            lines.append("- **Safety notes must cover:**")
            lines += [f"    - {p}" for p in safety_points(e)]
            if e["free_exercise_db"]:
                r = e["free_exercise_db"]
                lines.append(f"- **Compare with:** free-exercise-db `{r['id']}` ({r['match']} exercise)")
            lines.append("")
    write(OUTLINE, lines)


def write(path, lines):
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    data = load(LIBRARY)
    if cmd == "check":
        problems = run_check(data)
        print(f"{len(data['exercises'])} exercises, {len(problems)} tag problems. Report: {REPORT.name}")
        for p in problems:
            print(" -", p)
        sys.exit(1 if problems else 0)
    elif cmd == "outline":
        problems = validate(data["exercises"])
        if problems:
            print("Fix the tag problems first (run: python library_tools.py check)")
            sys.exit(1)
        run_outline(data)
        print(f"Outline written: {OUTLINE.name}")
    else:
        print(__doc__)
        sys.exit(2)


if __name__ == "__main__":
    main()
