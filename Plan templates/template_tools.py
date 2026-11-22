"""Plan template tools for Workout App 1.0.

Usage:
    python template_tools.py

Reads templates.json (this folder) and ../Exercise library/exercises.json, then writes:
    Templates.md               the plans, Gentle / Moderate / Challenging side by side, for review
    Template check report.md   coverage, session length, cardio minutes, 65+ balance, swap test
Rerun after any change to templates.json or exercises.json.
"""

import copy
import importlib.util
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIB_DIR = HERE.parent / "Exercise library"
_spec = importlib.util.spec_from_file_location("library_tools", LIB_DIR / "library_tools.py")
lt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(lt)

TEMPLATES = HERE / "templates.json"
GOAL_VARIANTS = HERE / "goal_variants.json"
PLANS_MD = HERE / "Templates.md"
REPORT_MD = HERE / "Template check report.md"
GOAL_VARIANTS_MD = HERE / "Goal variants.md"

LEVELS = [("g", "Gentle"), ("m", "Moderate"), ("c", "Challenging")]
THEME_GROUPS = {"push": {"push", "arms", "core"},
                "legs": {"squat", "lunge", "hinge", "calf", "hips", "core"},
                "pull_core": {"pull", "back", "arms", "core", "hinge"}}
REPS = re.compile(r"^(\d+)x(\d+|AMRAP)$")
TIMED = re.compile(r"^(\d+)x(\d+)s$")
MINS = re.compile(r"^(\d+)min$")
SECS = re.compile(r"^(\d+)s$")
WHO_AEROBIC = 150  # adult weekly target, lower end (WHO 2020)

FOCUS_TAG_MAP = {
    "arms": {"arms_elbows"},
    "chest": {"chest"},
    "core": {"core"},
    "glutes": {"glutes"},
    "legs": {"thighs", "hips", "glutes", "calves_shins"},
    "upper_body": {"chest", "shoulders", "upper_back", "arms_elbows"},
    "no_preference": set(),
}

GOAL_WEIGHTS = {
    1: (1.0,),
    2: (0.6, 0.4),
}

# "Focused": mostly the chosen area, with a very small whole-body base. Every other muscle group
# still gets at least this many days a week. Owner decision, 21 Nov 2026: 1 (it was 2, which left
# "Focused" no different from "Balanced"). Pending the trainer's review before launch.
# "Full body" and "Balanced" keep the normal rule: every group on 2 days a week.
FOCUSED_BASE_DAYS = 1

YOUR_PLAN = {
    "Push": [("push-up", "3xAMRAP"), ("incline-push-up", "3x8"), ("plank", "3x40s")],
    "Legs": [("squat", "3x15"), ("reverse-lunge", "3x10"), ("step-up", "3x10"), ("calf-raise", "2x20")],
    "Pull and core": [("backpack-row", "3x10"), ("superman-hold", "3x20s"), ("leg-raise", "3x10")],
    "Cardio and full body": [("walk-jog-intervals", "15min"), ("squat", "1x15"), ("push-up", "1xAMRAP")],
}

SWAP_PROFILES = {
    "standard": [
        ("Shy", "Shy user, small quiet room", {"quiet": True, "small_space": True}),
        ("NoFloor", "Can't get down to the floor", {"no_floor": True}),
        ("Preg", "Pregnant, after the first trimester", {"pregnant_after_t1": True}),
        ("Knee", "Knee injury (Part A)", {"avoid": {"knees": "pain"}}),
        ("Shoulder", "Shoulder injury (Part A)", {"avoid": {"shoulders": "pain"}}),
        ("NoItems", "No household items: ticks only Wall and Doorway", {"equipment": {"wall", "doorway"}}),
        ("Preg+Shy", "Pregnant, in a small quiet room", {"pregnant_after_t1": True, "quiet": True, "small_space": True}),
    ],
    "65+": [
        ("65+", "65+ default", {"age65": True}),
        ("Frail", "Frail: no floor, no one-leg stand", {"age65": True, "no_floor": True, "no_one_leg": True}),
        ("Frail+knee", "Frail, moderately sore knees", {"age65": True, "no_floor": True, "no_one_leg": True, "avoid": {"knees": "moderate"}}),
        ("Small", "65+ in a small room", {"age65": True, "small_space": True}),
        ("NoItems", "65+ with no chair or other items: ticks only Wall and Doorway", {"age65": True, "equipment": {"wall", "doorway"}}),
        ("ChairOnly", "65+ with only a sturdy chair (and Wall and Doorway)", {"age65": True, "equipment": {"sturdy_chair", "wall", "doorway"}}),
    ],
}


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def sessions_of(design, designs):
    base = sessions_of(designs[design["base"]], designs) if design.get("base") else []
    return base + design["sessions"]


DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


# ---------------------------------------------------------------- validation

def dose_problem(e, dose):
    if e["category"] == "cardio" or e["format"] == "intervals":
        return None if MINS.match(dose) else "cardio needs a dose like '15min'"
    if e["format"] in ("reps", "per_side_reps"):
        return None if REPS.match(dose) else "reps need a dose like '3x10' or '3xAMRAP'"
    return None if TIMED.match(dose) else "timed holds need a dose like '3x30s'"


def validate(data, lib):
    problems = []
    designs = {d["id"]: d for d in data["designs"]}
    for kind, role in (("warmups", "warmup"), ("cooldowns", "cooldown")):
        for name, items in data[kind].items():
            for eid, dose in items:
                if eid not in lib:
                    problems.append(f"{kind} '{name}': unknown exercise '{eid}'")
                elif role not in lib[eid]["roles"]:
                    problems.append(f"{kind} '{name}': {eid} doesn't have the '{role}' role")
                if not SECS.match(dose):
                    problems.append(f"{kind} '{name}': {eid} needs a dose like '60s'")
    for d in data["designs"]:
        if d.get("base") and d["base"] not in designs:
            problems.append(f"{d['id']}: base '{d['base']}' doesn't exist")
            continue
        sessions = sessions_of(d, designs)
        full = [s for s in sessions if not s.get("short")]
        if len(full) != d["days"] or len(d["schedule"]) != len(sessions):
            problems.append(f"{d['id']}: {d['days']} training days, but {len(full)} full sessions, "
                            f"{len(sessions)} sessions in all and {len(d['schedule'])} schedule days")
        for key, table in (("warmup", "warmups"), ("cooldown", "cooldowns")):
            for name in {d[key]} | {s[key] for s in sessions if key in s}:
                if name not in data[table]:
                    problems.append(f"{d['id']}: {key} '{name}' doesn't exist")
        for s in sessions:
            for n, slot in enumerate(s["slots"], 1):
                where = f"{d['id']} / {s['name']} / slot {n}"
                if not any(lv in slot for lv, _ in LEVELS):
                    problems.append(f"{where}: no exercise at any level")
                for lv, lv_name in LEVELS:
                    if lv not in slot:
                        continue
                    eid, dose = slot[lv][0], slot[lv][1]
                    if eid not in lib:
                        problems.append(f"{where} ({lv_name}): unknown exercise '{eid}'")
                        continue
                    e = lib[eid]
                    if "main" not in e["roles"]:
                        problems.append(f"{where} ({lv_name}): {eid} isn't a main-block exercise")
                    if (msg := dose_problem(e, dose)):
                        problems.append(f"{where} ({lv_name}): {eid} '{dose}': {msg}")
                    if len(slot[lv]) > 2:
                        opt = slot[lv][2]
                        if opt not in lib:
                            problems.append(f"{where} ({lv_name}): unknown option '{opt}'")
                        elif lib[opt]["format"] != e["format"]:
                            problems.append(f"{where} ({lv_name}): option {opt} has a different format")
                    allowed = THEME_GROUPS.get(s["theme"])
                    if allowed and e["group"] not in allowed:
                        problems.append(f"{where} ({lv_name}): {eid} ({e['group']}) doesn't fit a {s['theme']} day")
                    if d["family"] == "65+" and (e["floor_work"] or not lt.mode_for(e, {"age65": True})):
                        problems.append(f"{where} ({lv_name}): {eid} isn't allowed in the 65+ family")
    return problems


# ---------------------------------------------------------------- expand and measure

def expand(data):
    designs = {d["id"]: d for d in data["designs"]}
    plans = []
    for d in data["designs"]:
        for lv, lv_name in LEVELS:
            days = []
            for s in sessions_of(d, designs):
                items = [{"id": slot[lv][0], "dose": slot[lv][1],
                          "option": slot[lv][2] if len(slot[lv]) > 2 else None,
                          "note": slot.get("notes", {}).get(lv)}
                         for slot in s["slots"] if lv in slot]
                days.append({"name": s["name"], "theme": s["theme"], "items": items,
                             "warmup": s.get("warmup", d["warmup"]), "cooldown": s.get("cooldown", d["cooldown"]),
                             "short": s.get("short", False), "target": s.get("target_minutes")})
            blocks = {}
            for day in days:
                blocks[("warmup", day["warmup"])] = [list(x) for x in data["warmups"][day["warmup"]]]
                blocks[("cooldown", day["cooldown"])] = [list(x) for x in data["cooldowns"][day["cooldown"]]]
            plans.append({"id": f"{d['id']}-{lv_name.lower()}", "design": d, "level": lv,
                          "level_name": lv_name, "days": days, "blocks": blocks})
    return plans


def sets_and_work(e, dose, lv, t):
    """(sets, seconds of work per set) for one exercise."""
    per_side = 2 if e["format"].startswith("per_side") else 1
    if (m := MINS.match(dose)):
        return 1, int(m[1]) * 60
    if (m := REPS.match(dose)):
        reps = t["amrap_reps"][lv] if m[2] == "AMRAP" else int(m[2])
        return int(m[1]), reps * t["secs_per_rep"] * per_side
    m = TIMED.match(dose)
    return int(m[1]), int(m[2]) * per_side


def item_seconds(e, dose, lv, t):
    sets, work = sets_and_work(e, dose, lv, t)
    return sets * work + (sets - 1) * t["rest_between_sets"][lv] + t["change_over"]


def main_seconds(plan, day, lib, t):
    if day.get("circuit"):
        c = t["circuit"]
        total, rounds = 0, 1
        for i in day["items"]:
            sets, work = sets_and_work(lib[i["id"]], i["dose"], plan["level"], t)
            total += sets * (work + c["change_over"])
            rounds = max(rounds, sets)
        return total + (rounds - 1) * c["rest_between_rounds"]
    return sum(item_seconds(lib[i["id"]], i["dose"], plan["level"], t) for i in day["items"])


def block_seconds(items, lib, per_side_counts):
    total = 0
    for eid, dose in items:
        secs = int(SECS.match(dose)[1])
        if per_side_counts and lib[eid]["format"].startswith("per_side"):
            secs *= 2
        total += secs
    return total


def session_minutes(plan, day, lib, t):
    main = main_seconds(plan, day, lib, t)
    warm = block_seconds(plan["blocks"][("warmup", day["warmup"])], lib, per_side_counts=False)
    cool = block_seconds(plan["blocks"][("cooldown", day["cooldown"])], lib, per_side_counts=True)
    return round((warm + main + cool) / 60, 1)


def target_band(data, plan, day):
    return day["target"] or data["session_minutes"][plan["level"]]


def worked(e):
    """Areas a strength exercise trains: main areas plus heavy helpers."""
    if e["category"] != "strength":
        return set()
    return set(e["primary"]) | {a for a, w in e["secondary"].items() if w == "heavy"}


# ---------------------------------------------------------------- goal & focus helpers

def resolve_focus_tags(focus_areas):
    """Map UI focus_area list to library tags; no_preference yields an empty set."""
    if not focus_areas:
        return set()
    if isinstance(focus_areas, str):
        focus_areas = [focus_areas]
    if "no_preference" in focus_areas:
        return set()
    tags = set()
    for area in focus_areas:
        tags |= FOCUS_TAG_MAP.get(area, set())
    return tags


def is_focus_match(e, target_tags):
    """Approved focus-match rule: target tag in primary OR secondary with weight == 'heavy'."""
    if not target_tags:
        return False
    heavy_secondary = {a for a, w in e.get("secondary", {}).items() if w == "heavy"}
    return bool((set(e.get("primary", [])) | heavy_secondary) & target_tags)


def single_goal_score(e, goal, target_tags=None, focus_mode="general"):
    """Score an already-safe candidate exercise for a single goal."""
    cat = e.get("category", "")
    grp = e.get("group", "")
    fmt = e.get("format", "")
    roles = e.get("roles", [])
    n_worked = len(worked(e))
    focus_hit = is_focus_match(e, target_tags) if (target_tags and focus_mode != "general") else False

    if goal == "health":
        return 3.0 + (1.0 if cat == "strength" else 0.5) + 0.5 * min(n_worked, 2)
    if goal == "strength":
        if cat != "strength":
            return -2.5
        compound = 2.0 if grp in ("push", "pull", "squat", "hinge", "lunge") else 0.5
        return 5.0 + compound + 0.5 * n_worked
    if goal == "stamina":
        if cat == "cardio" or fmt == "intervals":
            return 8.0
        if grp in ("squat", "lunge", "hips"):
            return 2.5
        return 0.0
    if goal == "body_fat":
        if cat == "cardio" or fmt == "intervals":
            return 6.5
        if cat == "strength":
            return 3.5 + 2.0 * min(n_worked, 3)
        return 0.5
    if goal == "stiffness":
        is_mobility_friendly = (cat == "mobility" or "warmup" in roles or "cooldown" in roles)
        controlled = 3.0 if grp in ("hinge", "hips", "back") or fmt == "timed" else 0.0
        return (6.0 if is_mobility_friendly else 0.0) + controlled
    if goal == "shape_area":
        if focus_mode == "general" or not target_tags:
            return 2.0
        return 7.5 if focus_hit else -1.5
    return 0.0


def goal_candidate_score(e, goals=None, target_tags=None, focus_mode="general"):
    """Weighted score across 1 (100%) or 2 (60%/40%) ordered goals."""
    if not goals:
        return 0.0
    weights = GOAL_WEIGHTS.get(len(goals), (1.0,))
    total = 0.0
    for w, g in zip(weights, goals):
        total += w * single_goal_score(e, g, target_tags=target_tags, focus_mode=focus_mode)
    if focus_mode == "focused" and target_tags:
        total += 2.5 if is_focus_match(e, target_tags) else -1.0
    return total


def dose_compatible(cur_e, cur_dose, cand_e, level, t):
    """Check whether `cand_e` can occupy `cur_e`'s slot without adding sets or changing time class.

    Returns converted dose string if compatible, or None if incompatible.
    """
    if cur_e["category"] == "balance" or cand_e["category"] == "balance":
        if cur_e["category"] != cand_e["category"]:
            return None

    if MINS.match(cur_dose):
        if cand_e["category"] == "cardio" or cand_e["format"] == "intervals":
            return cur_dose
        return None

    if cand_e["category"] == "cardio" and cand_e["format"] not in ("reps", "per_side_reps", "timed"):
        return None

    sets = dose_sets(cur_dose)
    if sets is None:
        return None

    if level == "g" and sets > 3:
        sets = 3

    if cand_e["format"] in ("reps", "per_side_reps"):
        if m := REPS.match(cur_dose):
            reps = m[2]
            if level == "g" and reps == "AMRAP":
                reps = "8"
            elif level == "g" and reps.isdigit() and int(reps) > 12:
                reps = "12"
            return f"{sets}x{reps}"
        default_reps = {"g": "8", "m": "10", "c": "12"}[level]
        return f"{sets}x{default_reps}"

    if cand_e["format"] == "timed":
        if m := TIMED.match(cur_dose):
            secs = int(m[2])
            if level == "g" and secs > 30:
                secs = 30
            return f"{sets}x{secs}s"
        default_secs = {"g": "20s", "m": "30s", "c": "30s"}[level]
        return f"{sets}x{default_secs}"

    return None


def coverage(days, lib):
    counts = {a: 0 for a in lt.COVERAGE_AREAS}
    for day in days:
        areas = set()
        for i in day["items"]:
            areas |= worked(lib[i["id"]])
        for a in counts:
            counts[a] += a in areas
    return counts


def aerobic_minutes(plan, days, lib):
    mins = sum(int(MINS.match(i["dose"])[1]) for d in days for i in d["items"] if MINS.match(i["dose"]))
    warm = sum(int(SECS.match(dose)[1]) for d in days for eid, dose in plan["blocks"][("warmup", d["warmup"])]
               if lib[eid]["category"] == "cardio")
    return mins + round(warm / 60)


def balance_days(days, lib):
    with_balance = sum(any(lib[i["id"]]["category"] == "balance" for i in d["items"]) for d in days)
    both = sum(any(lib[i["id"]]["category"] == "balance" for i in d["items"]) and
               any(lib[i["id"]]["category"] == "strength" for i in d["items"]) for d in days)
    return with_balance, both


# ---------------------------------------------------------------- swaps

DIFFICULTY = {"beginner": 0, "intermediate": 1, "advanced": 2}


def too_hard(c, e, level):
    """A swap is never harder than what it replaces, and Gentle plans only get beginner moves."""
    if DIFFICULTY[c["difficulty"]] > DIFFICULTY[e["difficulty"]]:
        return True
    if level == "g" and c["difficulty"] != "beginner":
        return True
    return bool(c["family"]) and c["family"] == e["family"] and c["rank"] > e["rank"]


def find_swap(e, p, used, lib, role="main", level=None, goals=None, target_tags=None, focus_mode="general"):
    """Closest allowed exercise: same main area or movement group first, then anything that
    trains one of the same areas (main area or heavy helper)."""
    best = None
    for c in lib.values():
        if c["id"] == e["id"] or c["id"] in used or role not in c["roles"] or not lt.mode_for(c, p):
            continue
        if level and too_hard(c, e, level):
            continue
        if role == "main" and c["category"] != e["category"]:
            continue
        shared = len(set(c["primary"]) & set(e["primary"]))
        same_group = c["group"] == e["group"]
        overlap = len(worked(c) & worked(e))
        if role == "main" and not shared and not same_group and not overlap:
            continue
        same_family = bool(c["family"]) and c["family"] == e["family"]
        g_bonus = 0.4 * goal_candidate_score(c, goals=goals, target_tags=target_tags, focus_mode=focus_mode) if role == "main" else 0.0
        score = (4 * shared + 3 * same_group + 2 * overlap + 2 * same_family
                 + (c["difficulty"] == e["difficulty"]) + g_bonus
                 - (0.5 * abs(c["rank"] - e["rank"]) if same_family else 0))
        if best is None or score > best[0]:
            best = (score, c)
    return best[1] if best else None


REPAIR_DOSE = {"reps": {"g": "2x8", "m": "2x10", "c": "3x10"},
               "timed": {"g": "2x20s", "m": "2x30s", "c": "3x30s"}}


def suits_level(e, level):
    """Gentle plans only get beginner moves (the agreed rule); other levels may use any difficulty."""
    return level != "g" or e["difficulty"] == "beginner"


def library_gaps(p, lib):
    """Muscle groups with no allowed strength exercise at all for this profile."""
    return {a for a in lt.COVERAGE_AREAS
            if not any(a in worked(e) and lt.mode_for(e, p) for e in lib.values())}


def coverage_report(days, p, lib, level=None):
    """Classify post-filter coverage without silently accepting an unsafe gap."""
    cov = coverage(days, lib)
    gaps = library_gaps(p, lib)
    avoid = set(p.get("avoid", {}))
    paused = gaps & avoid
    limited = {}
    if level is not None:
        for a, n in cov.items():
            if n >= 2 or a in avoid:
                continue
            for_level = [e for e in lib.values() if a in worked(e) and suits_level(e, level)]
            if any(lt.mode_for(e, p) for e in for_level):
                continue
            without_injury = {k: v for k, v in p.items() if k != "avoid"}
            without_items = {k: v for k, v in p.items() if k != "equipment"}
            if avoid and any(lt.mode_for(e, without_injury) for e in for_level):
                blame = [h for h in sorted(avoid)
                         if any(lt.mode_for(e, dict(p, avoid={k: v for k, v in p["avoid"].items() if k != h}))
                                for e in for_level)]
                limited[a] = {"cause": "injury", "injuries": blame or sorted(avoid)}
            elif p.get("equipment") is not None and any(lt.mode_for(e, without_items) for e in for_level):
                have = set(p["equipment"])
                needs = sorted({tuple(sorted({"backpack" if i == "backpack_or_bottles" else i
                                              for i in e["equipment"]} - have))
                                for e in for_level if lt.mode_for(e, without_items)}, key=lambda s: (len(s), s))
                limited[a] = {"cause": "equipment", "injuries": [], "needs": [list(s) for s in needs[:3]]}
            elif a not in gaps:
                limited[a] = {"cause": "level", "injuries": []}
    library_only = gaps - paused - set(limited)
    unresolved = {a for a, n in cov.items() if n < 2 and a not in gaps and a not in limited}
    return {
        "coverage": cov,
        "gaps": gaps,
        "paused": paused,
        "library_gaps": library_only,
        "limited": limited,
        "unresolved": unresolved,
    }


def repair_coverage(days, level, p, lib, goals=None, target_tags=None, focus_mode="general"):
    """Coverage check: keeps every uninjured/available muscle group at >= 2 days/week (including focused mode)."""
    added = []
    gaps = library_gaps(p, lib) | set(p.get("avoid", {}))
    for area in lt.COVERAGE_AREAS:
        if area in gaps:
            continue
        while coverage(days, lib)[area] < 2:
            options = []
            for day in days:
                if day.get("short") or any(area in worked(lib[i["id"]]) for i in day["items"]):
                    continue
                present = {i["id"] for i in day["items"]}
                allowed_groups = THEME_GROUPS.get(day["theme"])
                for c in lib.values():
                    if (c["category"] != "strength" or c["id"] in present or area not in worked(c)
                            or not lt.mode_for(c, p) or (allowed_groups and c["group"] not in allowed_groups)
                            or not suits_level(c, level)):
                        continue
                    want = "beginner" if level == "g" else None
                    main_area = area in c["primary"]
                    g_bonus = 0.5 * goal_candidate_score(c, goals=goals, target_tags=target_tags, focus_mode=focus_mode)
                    score = (10 * main_area + 2 * (c["difficulty"] == want) + g_bonus
                             - len(c["primary"]) - len(day["items"]) / 10)
                    options.append((score, day, c))
            if not options:
                break
            _, day, c = max(options, key=lambda x: x[0])
            kind = "reps" if c["format"] in ("reps", "per_side_reps") else "timed"
            day["items"].append({"id": c["id"], "dose": REPAIR_DOSE[kind][level], "option": None, "note": None})
            added.append((day["name"], c["name"]))
    return added


MIN_STRENGTH_PER_SESSION = 3


def fill_thin_sessions(days, level, p, lib, goals=None, target_tags=None, focus_mode="general"):
    """Fallback: top up thin sessions using safe exercises, preferring goal/focus matches."""
    filled = []
    for day in days:
        while sum(lib[i["id"]]["category"] == "strength" for i in day["items"]) < MIN_STRENGTH_PER_SESSION:
            week = coverage(days, lib)
            present = {i["id"] for i in day["items"]}
            options = [c for c in lib.values() if c["category"] == "strength" and c["id"] not in present
                       and lt.mode_for(c, p) and suits_level(c, level)]
            if not options:
                break
            c = min(options, key=lambda c: (
                -goal_candidate_score(c, goals=goals, target_tags=target_tags, focus_mode=focus_mode),
                min(week[a] for a in c["primary"] if a in week) if any(a in week for a in c["primary"]) else 9,
                c["difficulty"] != ("beginner" if level == "g" else c["difficulty"]),
            ))
            kind = "reps" if c["format"] in ("reps", "per_side_reps") else "timed"
            day["items"].append({"id": c["id"], "dose": REPAIR_DOSE[kind][level], "option": None, "note": None})
            filled.append((day["name"], c["name"]))
    return filled


def convert_dose(dose, new):
    if new["category"] == "cardio" or new["format"] == "intervals":
        return dose if MINS.match(dose) else "5min"
    sets = dose.split("x")[0] if "x" in dose else "2"
    if new["format"] in ("reps", "per_side_reps"):
        return dose if REPS.match(dose) else f"{sets}x10"
    return dose if TIMED.match(dose) else f"{sets}x30s"


def effective_profile(plan, p):
    if plan["design"]["family"] == "65+":
        return dict(p, age65=True, no_floor=True)
    return p


def filter_block(role, block, p, lib):
    """Keep the warm-up or cool-down moves allowed for profile p; swap or drop the rest."""
    used = {eid for eid, _ in block}
    out, swaps, dropped = [], [], []
    label = "Warm-up" if role == "warmup" else "Cool-down"
    for eid, dose in block:
        if lt.mode_for(lib[eid], p):
            out.append([eid, dose])
            continue
        c = find_swap(lib[eid], p, used, lib, role=role)
        if c:
            used.add(c["id"])
            out.append([c["id"], dose])
            swaps.append((label, lib[eid]["name"], c["name"]))
        else:
            dropped.append((label, lib[eid]["name"]))
    return out, swaps, dropped


def apply_profile(plan, p, lib, goals=None, target_tags=None, focus_mode="general"):
    plan = copy.deepcopy(plan)
    p = effective_profile(plan, p)
    swaps, dropped = [], []
    days = []
    for day in plan["days"]:
        used = {i["id"] for i in day["items"]}
        items = []
        for it in day["items"]:
            e = lib[it["id"]]
            if lt.mode_for(e, p):
                items.append(it)
                continue
            c = find_swap(e, p, used, lib, level=plan["level"],
                          goals=goals, target_tags=target_tags, focus_mode=focus_mode)
            if c:
                used.add(c["id"])
                items.append({"id": c["id"], "dose": convert_dose(it["dose"], c), "option": None, "note": None})
                swaps.append((day["name"], e["name"], c["name"]))
            else:
                dropped.append((day["name"], e["name"]))
        days.append(dict(day, items=items))
    blocks = {}
    for (role, name), block in plan["blocks"].items():
        blocks[(role, name)], block_swaps, block_dropped = filter_block(role, block, p, lib)
        swaps += block_swaps
        dropped += block_dropped
    added = repair_coverage(days, plan["level"], p, lib,
                            goals=goals, target_tags=target_tags, focus_mode=focus_mode)
    added += [(d, f"{n} (fallback)") for d, n in fill_thin_sessions(
        days, plan["level"], p, lib, goals=goals, target_tags=target_tags, focus_mode=focus_mode)]
    return dict(plan, days=days, blocks=blocks), swaps, dropped, added


# ---------------------------------------------------------------- trimming to the user's minutes

MINUTE_CHOICES = [10, 20, 30, 45]
CIRCUIT_AT_OR_BELOW = 10


def dose_sets(dose):
    return None if MINS.match(dose) else int(dose.split("x")[0])


def with_sets(dose, sets):
    return f"{sets}x{dose.split('x', 1)[1]}"


def dose_mins(dose):
    m = MINS.match(dose)
    return int(m[1]) if m else None


# Sets per exercise, by level (owner decision, 21 Nov 2026; trainer review reported complete):
# Gentle 1 to 3 (3 is the trainer-approved Gentle cap), Moderate 2 to 6, Challenging at least 3 with
# no maximum yet (None). Applies to strength and balance moves, not to cardio minutes.
LEVEL_SETS = {"g": (1, 3), "m": (2, 6), "c": (3, None)}

# Up to this many minutes over the person's chosen session length are allowed, so a session keeps all
# its exercises instead of dropping some to fit (owner decision, 21 Nov 2026). The plan says when a
# session runs longer than chosen.
EXTRA_MINUTES = 5


def apply_level_sets(q, lib):
    """Raise any move below its level's minimum sets, and lower any above the maximum."""
    lo, hi = LEVEL_SETS[q["level"]]
    changed = []
    for d in q["days"]:
        for i in d["items"]:
            if lib[i["id"]]["category"] not in ("strength", "balance"):
                continue
            sets = dose_sets(i["dose"])
            if sets is None:
                continue
            new = max(sets, lo) if hi is None else min(max(sets, lo), hi)
            if new != sets:
                i["dose"] = with_sets(i["dose"], new)
                changed.append((d["name"], lib[i["id"]]["name"], sets, new))
    return changed


def trim_step(q, day, lib, base_cov, log, target_tags=None, focus_mode="general", min_sets=1):
    """One cut, in the agreed order. Returns False when nothing more can be cut.
    Order per Plan engine.md section 6:
      1. Sets above 2, down to 2
      2. Cardio, down to half (at least 5 min)
      3. Sets, down to 1
      4. An exercise the coverage check doesn't need (cut from END of session first)
      5. Cardio, down to 3 min
      6. Shorter sets (2 fewer reps or 5s off hold, never below 6 reps / 15s)
    Balance exercises are never dropped (only reduced in step 6).
    """
    items = day["items"]
    held = [i for i in items if lib[i["id"]]["category"] in ("strength", "balance")]
    cardio = [i for i in items if dose_mins(i["dose"]) is not None]

    # 1. Sets above 2, down to 2
    big = [i for i in held if dose_sets(i["dose"]) > max(2, min_sets)]
    if big:
        i = max(big, key=lambda x: dose_sets(x["dose"]))
        i["dose"] = with_sets(i["dose"], dose_sets(i["dose"]) - 1)
        log["sets"] += 1
        return True

    # 2. Cardio, down to half (at least 5 min)
    for i in cardio:
        if dose_mins(i["dose"]) > max(5, i["orig_min"] // 2):
            i["dose"] = f"{dose_mins(i['dose']) - 1}min"
            log["cardio"] += 1
            return True

    # 3. Sets, down to 1
    two = [i for i in held if dose_sets(i["dose"]) == 2 and min_sets < 2]  # never below the level minimum
    if two:
        two[0]["dose"] = with_sets(two[0]["dose"], 1)
        log["sets"] += 1
        return True

    # 4. An exercise the coverage check doesn't need (cut from END of session first)
    strength = [i for i in items if lib[i["id"]]["category"] == "strength"]
    if len(strength) > 2:
        min_days = FOCUSED_BASE_DAYS if focus_mode == "focused" else 2
        # Iterate from END of session backwards. In a focused plan, moves for other areas go first,
        # so trimming for time never takes out focus moves while other moves are left.
        order = list(range(len(items) - 1, -1, -1))
        if focus_mode == "focused" and target_tags:
            order.sort(key=lambda k: is_focus_match(lib[items[k]["id"]], target_tags))
        for idx in order:
            i = items[idx]
            if lib[i["id"]]["category"] != "strength":
                continue
            # Check if dropping this exercise preserves coverage
            items.pop(idx)
            cov = coverage(q["days"], lib)
            items.insert(idx, i)
            if all(cov[a] >= min(min_days, base_cov[a]) for a in cov):
                items.pop(idx)
                log["dropped"].append(f"{lib[i['id']]['name']} ({day['name']})")
                return True

    # 5. Cardio, down to 3 min
    for i in cardio:
        if dose_mins(i["dose"]) > 3:
            i["dose"] = f"{dose_mins(i['dose']) - 1}min"
            log["cardio"] += 1
            return True

    # 6. Shorter sets (2 fewer reps or 5s off hold, never below 6 reps / 15s)
    for i in items:
        reps = REPS.match(i["dose"])
        if reps and reps[2] != "AMRAP" and int(reps[2]) > 6:
            sets = int(reps[1])
            i["dose"] = f"{sets}x{max(6, int(reps[2]) - 2)}"
            log["shorter"] += sets
            return True
        timed = TIMED.match(i["dose"])
        if timed and int(timed[2]) > 15:
            sets = int(timed[1])
            i["dose"] = f"{sets}x{max(15, int(timed[2]) - 5)}s"
            log["shorter"] += sets
            return True

    return False


def trim_plan(plan, minutes, data, lib, t, profile=None, target_tags=None, focus_mode="general", min_sets=1,
              extra=0, day_minutes=None, circuit_style=False):
    """Fit every session into the user's minutes. Balance work is never dropped (only reduced).
    day_minutes: one session length per day (in q["days"] order) when the person chose different
    lengths for different days. circuit_style: every session runs as a circuit, keeping its usual
    warm-up and cool-down unless it's a short session (both owner decisions, 21 Nov 2026)."""
    q = copy.deepcopy(plan)
    limits = list(day_minutes) if day_minutes else [minutes] * len(q["days"])
    short = [m <= CIRCUIT_AT_OR_BELOW for m in limits]
    log = {"sets": 0, "cardio": 0, "dropped": [], "shorter": 0,
           "circuit": any(short) or circuit_style, "block_swaps": [], "block_dropped": []}
    for d, is_short in zip(q["days"], short):
        for i in d["items"]:
            i["orig_min"] = dose_mins(i["dose"]) or 0
        if is_short:
            d["warmup"], d["cooldown"], d["circuit"] = "short", "short", True
        elif circuit_style:
            d["circuit"] = True
    if any(short):
        for role, table in (("warmup", "warmups"), ("cooldown", "cooldowns")):
            block = [list(x) for x in data[table]["short"]]
            if profile is not None:
                block, block_swaps, block_dropped = filter_block(role, block, profile, lib)
                log["block_swaps"] += block_swaps
                log["block_dropped"] += block_dropped
            q["blocks"][(role, "short")] = block
    base_cov = coverage(q["days"], lib)
    for d, limit in zip(q["days"], limits):
        while session_minutes(q, d, lib, t) > limit + extra:
            if not trim_step(q, d, lib, base_cov, log, target_tags=target_tags, focus_mode=focus_mode,
                             min_sets=min_sets):
                break
    took = [session_minutes(q, d, lib, t) for d in q["days"]]
    return q, log, all(x <= limit + extra for x, limit in zip(took, limits)), max(took)


# ---------------------------------------------------------------- text helpers

def dose_text(e, dose, lv=None):
    side = " each side" if e["format"].startswith("per_side") else ""
    if (m := MINS.match(dose)):
        return f"{m[1]} min"
    if (m := REPS.match(dose)):
        return f"{m[1]} × {'max' if m[2] == 'AMRAP' else m[2]}{side}"
    m = TIMED.match(dose)
    return f"{m[1]} × {m[2]} s{side}"


def cell(lib, pick, note, family):
    if not pick:
        return "–"
    e = lib[pick[0]]
    text = f"{e['name']} {dose_text(e, pick[1])}"
    if len(pick) > 2:
        text += f" (or {lib[pick[2]]['name']})"
    if note:
        text += f" ({note})"
    if family == "65+" and e["balance"] == "medium":
        text += ", with support"
    return text


def write(path, lines):
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- outputs

def write_plans(data, plans, lib):
    t = data["timing"]
    designs = {d["id"]: d for d in data["designs"]}
    lines = ["# Workout Templates", "",
             f"Version {data['version']} · {len(plans)} plans from {len(data['designs'])} designs · "
             "made by `template_tools.py` from `templates.json` · reviewer status recorded in `templates.json`", "",
             "Each table shows one session at all three levels. \"max\" means as many as you can, stopping 2 reps "
             "short. Checks are in `Template check report.md`.", ""]
    for d in data["designs"]:
        fam = "Standard" if d["family"] == "standard" else "65+"
        n_short = sum(1 for s in sessions_of(d, designs) if s.get("short"))
        plus = f" plus {n_short} short routine" if n_short else ""
        lines += [f"## {fam}, {d['days']} days a week{plus} (`{d['id']}`)", "",
                  f"**Days:** {', '.join(d['schedule'])} · **Other days:** {d['other_days']}", ""]
        warm = ", ".join(f"{lib[e]['name']} {SECS.match(s)[1]} s" for e, s in data["warmups"][d["warmup"]])
        lines += [f"**Warm-up:** {warm}", ""]
        ordered = sorted(zip(sessions_of(d, designs), d["schedule"]), key=lambda x: DAY_ORDER.index(x[1]))
        for s, day in ordered:
            lines += [f"### {day}: {s['name']}", "", "| # | Gentle | Moderate | Challenging |", "| --- | --- | --- | --- |"]
            for n, slot in enumerate(s["slots"], 1):
                cells = [cell(lib, slot.get(lv), slot.get("notes", {}).get(lv), d["family"]) for lv, _ in LEVELS]
                lines.append(f"| {n} | " + " | ".join(cells) + " |")
            mins = []
            for lv, lv_name in LEVELS:
                plan = next(p for p in plans if p["id"] == f"{d['id']}-{lv_name.lower()}")
                pday = next(x for x in plan["days"] if x["name"] == s["name"])
                mins.append(f"{session_minutes(plan, pday, lib, t):g}")
            lines += [f"| Minutes (with warm-up and cool-down) | " + " | ".join(mins) + " |", ""]
            if s.get("short"):
                def names(items, per_side):
                    return ", ".join(f"{lib[e]['name']} {SECS.match(x)[1]} s"
                                     + (" each side" if per_side and lib[e]["format"].startswith("per_side") else "")
                                     for e, x in items) or "none"
                w = names(data["warmups"][s.get("warmup", d["warmup"])], False)
                c = names(data["cooldowns"][s.get("cooldown", d["cooldown"])], True)
                lo, hi = s["target_minutes"]
                lines += [f"A short routine, not a full training day: {lo} to {hi} minutes. "
                          f"Warm-up: {w}. Cool-down: {c}. {s.get('why', '')}".rstrip(), ""]
        cool = ", ".join(f"{lib[e]['name']} {SECS.match(s)[1]} s" + (" each side" if lib[e]["format"].startswith("per_side") else "")
                         for e, s in data["cooldowns"][d["cooldown"]])
        lines += [f"**Cool-down:** {cool}", ""]
    write(PLANS_MD, lines)


def write_report(data, plans, lib, problems):
    t = data["timing"]
    lines = ["# Template Check Report", "",
             f"Version {data['version']} · {len(plans)} plans · made by `template_tools.py`", "",
             "## 1. Template problems", ""]
    if problems:
        lines += [f"- {p}" for p in problems] + ["", "Fix these and rerun before reading the rest."]
        write(REPORT_MD, lines)
        return
    lines += ["None. Every exercise exists, has the right role and dose, and fits its day.", ""]

    lines += ["## 2. Each plan at a glance", "",
              "**Muscle groups** counts the groups trained on 2 or more days (a group counts on a day when an exercise "
              "uses it as a main area or a heavy helper). WHO asks for all major muscle groups on 2 or more days. "
              "**Minutes** is the range across the plan's sessions, against the level's target. **Cardio** is planned "
              "minutes per week, against WHO's 150 for adults.", "",
              "| Plan | Muscle groups (of 9) | Short groups | Minutes | Target | Cardio min/week | Balance days |",
              "| --- | --- | --- | --- | --- | --- | --- |"]
    issues = []
    for p in plans:
        cov = coverage(p["days"], lib)
        short = [lt.label(a) for a, n in cov.items() if n < 2]
        mins = [session_minutes(p, d, lib, t) for d in p["days"]]
        lo, hi = data["session_minutes"][p["level"]]
        out_of_band = [f"{d['name']} {m:g}" for d, m in zip(p["days"], mins)
                       if not target_band(data, p, d)[0] <= m <= target_band(data, p, d)[1]]
        full = [m for d, m in zip(p["days"], mins) if not d["short"]]
        extra = "".join(f" (+ {d['name'].lower()} {m:g})" for d, m in zip(p["days"], mins) if d["short"])
        aero = aerobic_minutes(p, p["days"], lib)
        bal, both = balance_days(p["days"], lib)
        lines.append(f"| {p['id']} | {9 - len(short)} | {', '.join(short) or 'none'} | {min(full):g}–{max(full):g}{extra} | "
                     f"{lo}–{hi} | {aero} | {bal} |")
        if short:
            issues.append(f"{p['id']}: muscle groups on fewer than 2 days: {', '.join(short)}")
        if out_of_band:
            issues.append(f"{p['id']}: sessions outside their time target: {', '.join(out_of_band)}")
        if p["design"]["family"] == "65+":
            if bal < len(p["days"]):
                issues.append(f"{p['id']}: {len(p['days']) - bal} session(s) without a balance exercise")
            if both < 3:
                issues.append(f"{p['id']}: balance and strength on {both} days; WHO asks older adults for 3 or more")
    lines += ["", "### Issues found", ""] + ([f"- {i}" for i in issues] if issues else ["None."]) + [""]
    lines += ["Cardio below 150 minutes is expected at the start: WHO advises starting small and building up. "
              "Casual walks on other days and the aerobic ramp in the Plan engine rules close the gap over time.", ""]

    lines += ["## 3. Swap test", "",
              "Each plan run through the safety filters for common user types, the way the plan engine would. "
              "Exercises a user can't do are swapped for the closest allowed one. Then the coverage check adds an "
              "exercise, on a day that fits, for any muscle group left on fewer than 2 days.", "",
              "Each cell: swaps · added by the coverage check · minutes of the longest session. **Short** = a group "
              "still on fewer than 2 days that the library could cover (a real gap). **No exercise** = nothing in "
              "the library is allowed for that group and user, so the library needs new entries. **Paused by the "
              "injury** = every exercise for that group loads the injured area; expected, and the app should say "
              "so (\"upper-body work is paused while your shoulder recovers\").", ""]
    swap_issues = []
    for fam, profiles in SWAP_PROFILES.items():
        fam_plans = [p for p in plans if p["design"]["family"] == fam]
        lines += [f"### {'Standard' if fam == 'standard' else '65+'} family", "",
                  "| Plan | " + " | ".join(s for s, _, _ in profiles) + " |",
                  "| --- |" + " --- |" * len(profiles)]
        for p in fam_plans:
            cells = []
            for short_name, _, prof in profiles:
                q, swaps, dropped, added = apply_profile(p, prof, lib)
                cov = coverage(q["days"], lib)
                impossible = library_gaps(effective_profile(p, prof), lib)
                skip = impossible | set(prof.get("avoid", {}))
                short = [lt.label(a) for a, n in cov.items() if n < 2 and a not in skip]
                longest = max(session_minutes(q, d, lib, t) for d in q["days"])
                text = f"{len(swaps)} · +{len(added)} · {longest:g} min"
                if dropped:
                    text += f" · {len(dropped)} dropped"
                if short:
                    text += f" · **short: {', '.join(short)}**"
                    swap_issues.append(f"{p['id']} / {short_name}: short on {', '.join(short)}")
                if impossible and prof.get("avoid"):
                    text += f" · paused by the injury: {', '.join(lt.label(a) for a in sorted(impossible))}"
                elif impossible:
                    text += f" · **no exercise: {', '.join(lt.label(a) for a in sorted(impossible))}**"
                    swap_issues.append(f"{p['id']} / {short_name}: library has nothing allowed for "
                                       f"{', '.join(lt.label(a) for a in sorted(impossible))}")
                cells.append(text)
            lines.append(f"| {p['id']} | " + " | ".join(cells) + " |")
        lines += ["", "Key: " + "; ".join(f"**{s}** = {l}" for s, l, _ in profiles) + ".", ""]

    example = next(p for p in plans if p["id"] == "std-4-moderate")
    lines += ["### Example: what changes in the 4-day Moderate plan", ""]
    for short_name, long_name, prof in SWAP_PROFILES["standard"]:
        _, swaps, dropped, added = apply_profile(example, prof, lib)
        parts = ["; ".join(f"{a} → {b} ({d})" for d, a, b in swaps) or "no swaps"]
        if added:
            parts.append("coverage check adds " + "; ".join(f"{b} ({a})" for a, b in added))
        if dropped:
            parts.append("dropped: " + ", ".join(f"{b} ({a})" for a, b in dropped))
        lines += [f"**{long_name}:** " + ". ".join(parts) + ".", ""]

    lines += ["## 4. Trimming to the minutes the user picks", "",
              "Each plan cut down to each answer to \"How long per session?\". Cuts happen in this order, rechecking "
              "after each one: extra sets above 2; cardio down to half (at least 5 min); sets down to 1; an exercise "
              "the weekly muscle-group check doesn't need; cardio down to 3 min; shorter sets (2 fewer reps or 5 s "
              "off a hold, never below 6 reps or 15 s). Balance exercises are never dropped. "
              f"At {CIRCUIT_AT_OR_BELOW} minutes the session runs as a circuit with a 1-minute warm-up and cool-down.", "",
              "Each cell: whether every session now fits · what was cut · muscle groups still on 2+ days. "
              "\"–\" = the plan already fits.", "",
              "| Plan | " + " | ".join(f"{m} min" for m in MINUTE_CHOICES) + " |",
              "| --- |" + " --- |" * len(MINUTE_CHOICES)]
    trim_issues = []
    for p in plans:
        longest = max(session_minutes(p, d, lib, t) for d in p["days"])
        cells = []
        for m in MINUTE_CHOICES:
            if longest <= m:
                cells.append("–")
                continue
            q, log, fits, new_longest = trim_plan(p, m, data, lib, t)
            groups = sum(1 for n in coverage(q["days"], lib).values() if n >= 2)
            cuts = []
            if log["circuit"]:
                cuts.append("circuit")
            if log["sets"]:
                cuts.append(f"−{log['sets']} sets")
            if log["cardio"]:
                cuts.append(f"−{log['cardio']} min cardio")
            if log["dropped"]:
                cuts.append(f"−{len(log['dropped'])} exercises")
            if log["shorter"]:
                cuts.append(f"{log['shorter']} shorter sets")
            status = "fits" if fits else f"**doesn't fit ({new_longest:g} min)**"
            text = f"{status} · {', '.join(cuts) or 'no cuts'} · {groups}/9"
            if groups < 9:
                text += " **groups lost**"
            if not fits or groups < 9:
                trim_issues.append(f"{p['id']} at {m} min: {'longest ' + format(new_longest, 'g') + ' min' if not fits else 'fits'}"
                                   f", {groups}/9 groups")
            cells.append(text)
        lines.append(f"| {p['id']} | " + " | ".join(cells) + " |")
    lines += ["", "### Example: the 4-day Moderate plan cut to 20 and 10 minutes", ""]
    for m in (20, 10):
        q, log, fits, new_longest = trim_plan(example, m, data, lib, t)
        lines.append(f"**{m} minutes:** longest session {new_longest:g} min. Dropped: "
                     f"{'; '.join(log['dropped']) or 'nothing'}. Sets cut: {log['sets']}. Cardio cut: {log['cardio']} min.")
        for d in q["days"]:
            lines.append(f"- {d['name']}: " + "; ".join(f"{lib[i['id']]['name']} {dose_text(lib[i['id']], i['dose'])}"
                                                      for i in d["items"]))
        lines.append("")

    # 5. Your plan
    lines += ["## 5. Your plan compared with the 4-day Moderate template", ""]
    yours_days = [{"name": k, "items": [{"id": i, "dose": d} for i, d in v]} for k, v in YOUR_PLAN.items()]
    your_cov = coverage(yours_days, lib)
    gaps = {a for a, n in your_cov.items() if n < 2}
    lines += [f"Your plan trains {9 - len(gaps)} of 9 muscle groups on 2 or more days. Short: "
              f"{', '.join(lt.label(a) for a in sorted(gaps)) or 'none'}.", "",
              "| Day | Kept from your plan | Added | Why it was added |", "| --- | --- | --- | --- |"]
    for day in example["days"]:
        yours = YOUR_PLAN.get(day["name"], [])
        your_ids = {i for i, _ in yours}
        kept = [f"{lib[i['id']]['name']} {dose_text(lib[i['id']], i['dose'])}" for i in day["items"] if i["id"] in your_ids]
        added = [i for i in day["items"] if i["id"] not in your_ids]
        whys = []
        for i in added:
            fills = sorted(worked(lib[i["id"]]) & gaps)
            whys.append(f"{lib[i['id']]['name']}: " + (f"fills {', '.join(lt.label(a) for a in fills)}" if fills
                                                       else "shoulders as a main mover (agreed fix)" if "shoulders" in lib[i["id"]]["primary"]
                                                       else "not needed for coverage"))
        lines.append(f"| {day['name']} | {'; '.join(kept) or '–'} | "
                     f"{'; '.join(lib[i['id']]['name'] + ' ' + dose_text(lib[i['id']], i['dose']) for i in added) or '–'} | "
                     f"{'; '.join(whys) or '–'} |")
    lines.append("")
    write(REPORT_MD, lines)
    return issues, swap_issues, trim_issues




# ---------------------------------------------------------------- goal variants

GOAL_VARIANT_REVIEWS = {"draft", "pending_trainer_review", "reviewed", "approved"}


def load_goal_variants(path=GOAL_VARIANTS):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def allowed_template_doses(data):
    """Map (exercise_id, level) -> set of valid doses from templates.json plus REPAIR_DOSE."""
    allowed = {}
    designs = {d["id"]: d for d in data["designs"]}
    for d in data["designs"]:
        for s in sessions_of(d, designs):
            for slot in s["slots"]:
                for lv, _ in LEVELS:
                    if lv in slot:
                        eid, dose = slot[lv][0], slot[lv][1]
                        allowed.setdefault((eid, lv), set()).add(dose)
    return allowed


def _is_repair_dose(e, dose, lv):
    if e["format"] in ("reps", "per_side_reps"):
        return dose == REPAIR_DOSE["reps"][lv]
    if e["format"] == "timed":
        return dose == REPAIR_DOSE["timed"][lv]
    return False


def apply_goal_variant(plan, records, data=None):
    """Return a deep copy of `plan` with matching variant slot replacements/additions applied."""
    plan = copy.deepcopy(plan)
    if not records:
        return plan
    if data is None:
        data = load(TEMPLATES)
    designs = {d["id"]: d for d in data["designs"]}
    design_id = plan["design"]["id"]
    design_obj = designs.get(design_id)
    if not design_obj:
        raise ValueError(f"Unknown design '{design_id}'")

    lv = plan["level"]
    session_slots_meta = {s["name"]: s["slots"] for s in sessions_of(design_obj, designs)}
    matching = [r for r in records if r.get("design") == design_id]
    by_session = {}
    for r in sorted(matching, key=lambda item: (item["session"], item["slot"])):
        by_session.setdefault(r["session"], []).append(r)

    for day in plan["days"]:
        recs = by_session.get(day["name"])
        if not recs:
            continue
        raw_slots = session_slots_meta.get(day["name"], [])
        slot_map = {}
        item_iter = iter(day["items"])
        for slot_num, slot_def in enumerate(raw_slots, 1):
            if lv in slot_def:
                slot_map[slot_num] = next(item_iter)
        for r in recs:
            slot_num = r["slot"]
            pick_tuple = r.get(lv)
            if not pick_tuple:
                continue
            slot_map[slot_num] = {
                "id": pick_tuple[0],
                "dose": pick_tuple[1],
                "option": pick_tuple[2] if len(pick_tuple) > 2 else None,
                "note": None,
            }
        day["items"] = [slot_map[k] for k in sorted(slot_map)]
    return plan


def check_goal_variant(variant_data, data, lib, timing=None, require_approved=True):
    """Validate goal_variants.json (or a single variant record / list of records).

    Reports explicit error strings rather than silently skipping bad data.
    """
    problems = []
    if timing is None:
        timing = data.get("timing", {})

    if isinstance(variant_data, dict) and "variants" in variant_data:
        if not isinstance(variant_data.get("version"), str) or not variant_data["version"].strip():
            problems.append("goal_variants: missing or invalid 'version'")
        review_status = variant_data.get("review")
        if review_status not in GOAL_VARIANT_REVIEWS:
            problems.append(f"goal_variants: invalid 'review' status {review_status!r}")
        records = variant_data.get("variants")
        if not isinstance(records, list):
            problems.append("goal_variants: 'variants' must be a list")
            return problems
        if not records:
            problems.append("goal_variants: 'variants' list is empty")
            return problems
    elif isinstance(variant_data, dict):
        records = [variant_data]
    elif isinstance(variant_data, list):
        records = list(variant_data)
        if not records:
            problems.append("goal_variants: variant list is empty")
            return problems
    else:
        return ["goal_variants: expected a variant document dict, record dict, or list"]

    designs = {d["id"]: d for d in data["designs"]}
    session_index = {}
    for d in data["designs"]:
        session_index[d["id"]] = {s["name"]: s for s in sessions_of(d, designs)}

    valid_doses = allowed_template_doses(data)
    seen_slots = set()
    valid_records = []

    for idx, rec in enumerate(records, 1):
        if not isinstance(rec, dict):
            problems.append(f"record {idx}: must be an object")
            continue
        missing_keys = [k for k in ("design", "variant", "session", "slot", "g", "m", "c") if k not in rec]
        if missing_keys:
            problems.append(f"record {idx}: missing keys {missing_keys}")
            continue

        design_id = rec["design"]
        variant_name = rec["variant"]
        session_name = rec["session"]
        slot_num = rec["slot"]
        where = f"{design_id}/{variant_name}/{session_name}/slot {slot_num}"

        if not isinstance(variant_name, str) or not variant_name.strip():
            problems.append(f"{where}: invalid variant name")
        if design_id not in designs:
            problems.append(f"{where}: unknown design '{design_id}'")
            continue
        if session_name not in session_index[design_id]:
            problems.append(f"{where}: unknown session '{session_name}' for design '{design_id}'")
            continue
        session_obj = session_index[design_id][session_name]
        max_slot = len(session_obj["slots"]) + 1
        if type(slot_num) is not int or slot_num < 1 or slot_num > max_slot:
            problems.append(f"{where}: slot must be an integer between 1 and {max_slot}")
            continue

        slot_key = (design_id, variant_name, session_name, slot_num)
        if slot_key in seen_slots:
            problems.append(f"{where}: duplicate variant entry for same design/variant/session/slot")
            continue
        seen_slots.add(slot_key)

        record_ok = True
        for lv, lv_name in LEVELS:
            entry = rec[lv]
            if not isinstance(entry, (list, tuple)) or len(entry) < 2 or not all(isinstance(x, str) for x in entry):
                problems.append(f"{where} ({lv_name}): level entry must be [exercise_id, dose]")
                record_ok = False
                continue
            eid, dose = entry[0], entry[1]
            if eid not in lib:
                problems.append(f"{where} ({lv_name}): unknown exercise '{eid}'")
                record_ok = False
                continue
            e = lib[eid]
            if "main" not in e["roles"]:
                problems.append(f"{where} ({lv_name}): '{eid}' does not have the 'main' role")
                record_ok = False
            if require_approved and e.get("review") != "approved":
                problems.append(f"{where} ({lv_name}): '{eid}' is not approved (review={e.get('review')!r})")
                record_ok = False
            if (msg := dose_problem(e, dose)):
                problems.append(f"{where} ({lv_name}): '{eid}' dose '{dose}': {msg}")
                record_ok = False
            elif dose not in valid_doses.get((eid, lv), set()) and not _is_repair_dose(e, dose, lv):
                problems.append(
                    f"{where} ({lv_name}): dose '{dose}' for '{eid}' does not appear in templates.json "
                    f"for level '{lv}' and is not REPAIR_DOSE"
                )
                record_ok = False

            allowed_groups = THEME_GROUPS.get(session_obj["theme"])
            if allowed_groups and e["group"] not in allowed_groups:
                problems.append(f"{where} ({lv_name}): '{eid}' ({e['group']}) does not fit theme '{session_obj['theme']}'")
                record_ok = False

            # Gentle safety & volume caps
            if lv == "g":
                if not suits_level(e, "g"):
                    problems.append(f"{where} (Gentle): '{eid}' has difficulty '{e['difficulty']}', must be 'beginner'")
                    record_ok = False
                if lt.mode_for(e, {}) is None:
                    problems.append(f"{where} (Gentle): '{eid}' is not allowed for default Gentle profile")
                    record_ok = False
                if (m_rep := REPS.match(dose)):
                    if m_rep[2] == "AMRAP":
                        problems.append(f"{where} (Gentle): AMRAP is not allowed at Gentle")
                        record_ok = False
                    sets_n = int(m_rep[1])
                    if sets_n > LEVEL_SETS["g"][1]:
                        problems.append(f"{where} (Gentle): {sets_n} sets exceeds Gentle cap ({LEVEL_SETS['g'][1]})")
                        record_ok = False
                elif (m_tim := TIMED.match(dose)):
                    sets_n, hold_s = int(m_tim[1]), int(m_tim[2])
                    if sets_n > LEVEL_SETS["g"][1]:
                        problems.append(f"{where} (Gentle): {sets_n} sets exceeds Gentle cap ({LEVEL_SETS['g'][1]})")
                        record_ok = False
                    if hold_s > 45:
                        problems.append(f"{where} (Gentle): {hold_s}s hold exceeds Gentle cap (45s)")
                        record_ok = False

            # 65+ allowlist check
            design_obj = designs[design_id]
            if design_obj["family"] == "65+":
                if e["floor_work"] or not lt.mode_for(e, {"age65": True}):
                    problems.append(f"{where} ({lv_name}): '{eid}' is not allowed in the 65+ family")
                    record_ok = False
            else:
                if not lt.mode_for(e, {"age65": True}):
                    swap_65 = find_swap(e, {"age65": True, "no_floor": True}, set(), lib, level=lv)
                    if swap_65 is None:
                        problems.append(f"{where} ({lv_name}): '{eid}' has no 65+ safe equivalent")
                        record_ok = False

        if record_ok:
            valid_records.append(rec)

    if problems or not valid_records:
        return problems

    # Group by (design, variant) and verify coverage & time constraints across levels and profile filters
    base_plans = {p["id"]: p for p in expand(data)}
    grouped = {}
    for rec in valid_records:
        grouped.setdefault((rec["design"], rec["variant"]), []).append(rec)

    for (design_id, variant_name), recs in grouped.items():
        design_obj = designs[design_id]
        fam_key = "65+" if design_obj["family"] == "65+" else "standard"
        for lv, lv_name in LEVELS:
            plan_id = f"{design_id}-{lv_name.lower()}"
            base_plan = base_plans[plan_id]
            vplan = apply_goal_variant(base_plan, recs, data=data)

            for day in vplan["days"]:
                seen_ids = set()
                for item in day["items"]:
                    if item["id"] in seen_ids:
                        problems.append(
                            f"{design_id}/{variant_name} ({lv_name}, {day['name']}): duplicate exercise '{item['id']}'"
                        )
                    seen_ids.add(item["id"])

            cov = coverage(vplan["days"], lib)
            short_base = [lt.label(a) for a, n in cov.items() if n < 2]
            if short_base:
                problems.append(
                    f"{design_id}/{variant_name} ({lv_name}): coverage fell below 2 days/week for {', '.join(short_base)}"
                )

            q_time = copy.deepcopy(vplan)
            apply_level_sets(q_time, lib)
            _, hi_mins = data["session_minutes"][lv]
            q_trimmed, _, fits, longest = trim_plan(
                q_time, hi_mins, data, lib, timing,
                min_sets=LEVEL_SETS[lv][0], extra=EXTRA_MINUTES,
            )
            if not fits:
                problems.append(
                    f"{design_id}/{variant_name} ({lv_name}): longest session {longest:g} min exceeds "
                    f"{hi_mins}+{EXTRA_MINUTES} min"
                )
            trimmed_cov = coverage(q_trimmed["days"], lib)
            short_trimmed = [lt.label(a) for a, n in trimmed_cov.items() if n < 2]
            if short_trimmed:
                problems.append(
                    f"{design_id}/{variant_name} ({lv_name}): post-trim coverage fell below 2 days/week for "
                    f"{', '.join(short_trimmed)}"
                )

            for short_name, _, prof in SWAP_PROFILES[fam_key]:
                q_prof, _, _, _ = apply_profile(vplan, prof, lib)
                eff = effective_profile(vplan, prof)
                disallowed = [
                    lib[i["id"]]["name"] for d in q_prof["days"] for i in d["items"]
                    if not lt.mode_for(lib[i["id"]], eff)
                ]
                if disallowed:
                    problems.append(
                        f"{design_id}/{variant_name} ({lv_name}, {short_name}): disallowed moves left: "
                        f"{', '.join(sorted(set(disallowed)))}"
                    )
                rep = coverage_report(q_prof["days"], eff, lib, level=lv)
                if rep["unresolved"]:
                    problems.append(
                        f"{design_id}/{variant_name} ({lv_name}, {short_name}): unresolved coverage gap for "
                        f"{', '.join(lt.label(a) for a in sorted(rep['unresolved']))}"
                    )
                apply_level_sets(q_prof, lib)
                _, _, prof_fits, prof_longest = trim_plan(
                    q_prof, hi_mins, data, lib, timing, profile=eff,
                    min_sets=LEVEL_SETS[lv][0], extra=EXTRA_MINUTES,
                )
                if not prof_fits:
                    problems.append(
                        f"{design_id}/{variant_name} ({lv_name}, {short_name}): longest session {prof_longest:g} min "
                        f"exceeds {hi_mins}+{EXTRA_MINUTES} min"
                    )

    return problems


def write_goal_variants_md(variant_data, data, plans, lib, path=GOAL_VARIANTS_MD):
    """Write Plan templates/Goal variants.md review sheet for trainer sign-off."""
    t = data["timing"]
    records = variant_data.get("variants", [])
    review_status = variant_data.get("review", "pending_trainer_review")

    lines = [
        "# Goal-Shaped Plan Variants (Trainer Review Sheet)",
        "",
        f"Version {variant_data.get('version', '1.0')} ? Review status: `{review_status}` ? "
        "made by `template_tools.py` from `goal_variants.json`",
        "",
        "In release mode (`release_mode=True`), pending variants are not used and the picker falls back "
        "to the normal balanced plan. Enable draft mode (`WORKOUT_APP_DRAFTS=1` or `release_mode=False`) "
        "to preview goal-shaped variants.",
        "",
        "## 1. Variant Slots (`glutes_legs` for `std-3`)",
        "",
        "| Template/design | Session | Slot | Level | Exercise | Dose | Focus area | Review status |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]

    for rec in records:
        design_id = rec["design"]
        session_name = rec["session"]
        slot_num = rec["slot"]
        for lv, lv_name in LEVELS:
            eid, dose = rec[lv][0], rec[lv][1]
            e = lib[eid]
            areas = []
            if is_focus_match(e, FOCUS_TAG_MAP["glutes"]):
                areas.append("glutes")
            if is_focus_match(e, FOCUS_TAG_MAP["legs"]):
                areas.append("legs")
            focus_str = ", ".join(areas) or ", ".join(e.get("primary", []))
            status_str = f"`{review_status}` (exercise: `{e.get('review')}`)"
            lines.append(
                f"| `{design_id}` (`{design_id}-{lv_name.lower()}`) | {session_name} | {slot_num} | "
                f"{lv_name} | {e['name']} (`{eid}`) | {dose_text(e, dose)} (`{dose}`) | "
                f"{focus_str} | {status_str} |"
            )

    lines += [
        "",
        "## 2. Standard `std-3` Comparison (Before vs With `glutes_legs` Variant)",
        "",
        "| Plan | Variant | Glutes moves/wk | Legs moves/wk | Muscle groups (of 9) | Session minutes (Mon / Wed / Fri) |",
        "| --- | --- | --- | --- | --- | --- |",
    ]

    std3_recs = [r for r in records if r["design"] == "std-3" and r["variant"] == "glutes_legs"]
    for lv, lv_name in LEVELS:
        pid = f"std-3-{lv_name.lower()}"
        base_p = next(p for p in plans if p["id"] == pid)
        var_p = apply_goal_variant(base_p, std3_recs, data=data)
        for label, p_obj in [("Standard `std-3`", base_p), ("`glutes_legs` draft", var_p)]:
            g_cnt = sum(1 for d in p_obj["days"] for i in d["items"]
                        if lib[i["id"]]["category"] == "strength" and is_focus_match(lib[i["id"]], FOCUS_TAG_MAP["glutes"]))
            l_cnt = sum(1 for d in p_obj["days"] for i in d["items"]
                        if lib[i["id"]]["category"] == "strength" and is_focus_match(lib[i["id"]], FOCUS_TAG_MAP["legs"]))
            cov_n = sum(1 for n in coverage(p_obj["days"], lib).values() if n >= 2)
            mins = " / ".join(f"{session_minutes(p_obj, d, lib, t):g}" for d in p_obj["days"])
            lines.append(f"| `{pid}` | {label} | {g_cnt} | {l_cnt} | {cov_n}/9 | {mins} min |")

    lines += [
        "",
        "## 3. 65+ Equivalents (`older-3` and 65+ Safety Filtering)",
        "",
        "- **Template design:** `glutes_legs` is currently defined only for `std-3` (`Standard, 3 days a week`). "
        "No `older-3` variant records exist yet in `goal_variants.json`.",
        "- **65+ safety behavior if applied:**",
        "  - `Glute bridge` / `Single-leg glute bridge` (`Full body A`, slot 4) are floor exercises (`floor_work: true`). "
        "When 65+ / no-floor safety rules run (`apply_profile`), they automatically swap to **Standing hip extension** "
        "(`standing-hip-extension`, standing, supported balance, `glutes` primary).",
        "  - `Standing side leg raise` (`Cardio and full body`, slot 7) is already standing (`floor_work: false`), "
        "beginner, low-impact, quiet, no-equipment, and allowed for 65+ with chair/wall support (`balance_supported: low`).",
        "",
    ]

    write(path, lines)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    lib_data = lt.load(lt.LIBRARY)
    lib_problems = lt.validate(lib_data["exercises"])
    if lib_problems:
        print("The exercise library has tag problems. Run library_tools.py check first.")
        sys.exit(1)
    lib = {e["id"]: e for e in lib_data["exercises"]}
    data = load(TEMPLATES)
    problems = validate(data, lib)
    plans = expand(data) if not problems else []
    if problems:
        write_report(data, plans, lib, problems)
        print(f"{len(problems)} template problems. See {REPORT_MD.name}")
        for p in problems:
            print(" -", p)
        sys.exit(1)
    write_plans(data, plans, lib)
    if GOAL_VARIANTS.exists():
        gv_data = load_goal_variants(GOAL_VARIANTS)
        gv_problems = check_goal_variant(gv_data, data, lib, timing=data["timing"])
        if gv_problems:
            print(f"{len(gv_problems)} goal variant problems in {GOAL_VARIANTS.name}:")
            for gp in gv_problems:
                print(" -", gp)
            sys.exit(1)
        write_goal_variants_md(gv_data, data, plans, lib)
    # Match release behavior: unapproved moves cannot hide a gap or fill one in this report.
    approved = {k: e for k, e in lib.items() if e.get("review") == "approved"}
    issues, swap_issues, trim_issues = write_report(data, plans, approved, problems)
    print(f"{len(plans)} plans. {len(issues)} plan issues, {len(swap_issues)} swap-test gaps, "
          f"{len(trim_issues)} trimming problems.")
    for i in issues + swap_issues + trim_issues:
        print(" -", i)


if __name__ == "__main__":
    main()