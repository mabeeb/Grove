"""Focus workouts for Workout App 1.0: one short session for one body area.

These are the Quick workout of 'Home equipment and new features (9 Nov 2026).md', section 5.3:
a one-off session that never changes the weekly plan, the level or the progression, and earns
no points. They use the same safety gates and filters as the weekly plan (plan_picker.py).

How a workout is built (no new exercises, no new numbers):
1. The same gates as the weekly plan: age, red flags, pregnancy, after birth, missing answers.
2. The rest-day rule (section 5.4): no strength work on a rest day at Gentle or Moderate.
3. Candidates: approved strength moves that train the area (main area, or a heavy helper),
   pass lt.mode_for for this person's answers (and today's sore areas), and suit their level.
4. Order: moves whose main area is the focus first; then by difficulty for the level (Gentle:
   beginner only; Moderate: intermediate, then beginner; Challenging: the hardest first), then the
   library's rank; one move per movement family before any repeats. A fixed order, so the same
   answers always give the same workout.
5. Dose: the dose the approved templates give that move at that level (most common; on a tie
   the smaller one), or the engine's standard added-move dose (template_tools.REPAIR_DOSE).
6. Moves are added while the session still fits the minutes; then trim_plan fits it exactly
   (a circuit with a short warm-up and cool-down at 10 minutes).

Usage:
    python focus_workouts.py     writes "Focus workouts.md", the reviewed workout reference
"""

import copy
import importlib.util
import json
from collections import Counter
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt, lt = pp.tt, pp.lt

FOCUS_FILE = HERE / "focus_workouts.json"
REVIEW_MD = HERE / "Focus workouts.md"
# Which difficulty comes first at each level (Gentle only ever gets beginner moves: tt.suits_level).
# Challenging starts with the harder moves, so its workout isn't the same easy list with more sets.
DIFFICULTY_FIRST = {"g": {"beginner": 0},
                    "m": {"intermediate": 0, "beginner": 1, "advanced": 2},
                    "c": {"advanced": 0, "intermediate": 0, "beginner": 1}}


def load_focus(path=FOCUS_FILE):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def template_doses(data):
    """{(exercise id, level): dose} from the approved templates: the most common dose, smaller on a tie."""
    seen = Counter()
    for design in data["designs"]:
        for session in design["sessions"]:
            for slot in session["slots"]:
                for lv in ("g", "m", "c"):
                    if lv not in slot:
                        continue
                    pick = slot[lv]
                    seen[(pick[0], lv, pick[1])] += 1
                    if len(pick) > 2 and pick[2]:  # the slot's optional alternative uses the same dose
                        seen[(pick[2], lv, pick[1])] += 1
    best = {}
    for (eid, lv, dose), n in seen.items():
        key = (eid, lv)
        if key not in best or (n, -_volume(dose)) > (best[key][1], -_volume(best[key][0])):
            best[key] = (dose, n)
    return {k: v[0] for k, v in best.items()}


def _volume(dose):
    """Rough size of a dose, only used to prefer the smaller one on a tie."""
    if (m := tt.REPS.match(dose)):
        return int(m[1]) * (15 if m[2] == "AMRAP" else int(m[2]))
    if (m := tt.TIMED.match(dose)):
        return int(m[1]) * int(m[2]) / 3
    if (m := tt.MINS.match(dose)):
        return int(m[1]) * 20
    return 0


def dose_for(e, level, doses):
    if (e["id"], level) in doses:
        return doses[(e["id"], level)]
    kind = "reps" if e["format"] in ("reps", "per_side_reps") else "timed"
    return tt.REPAIR_DOSE[kind][level]


def candidates(target_tags, eff, level, lib, allow_drafts=False):
    """Approved strength moves for the area that this person may do at this level, in the fixed order.
    Unapproved moves only when allow_drafts is set (release_mode off)."""
    out = [e for e in lib.values()
           if e["category"] == "strength" and (e.get("review") == "approved" or allow_drafts)
           and tt.is_focus_match(e, target_tags) and lt.mode_for(e, eff) and tt.suits_level(e, level)]
    out.sort(key=lambda e: (not (set(e["primary"]) & target_tags),
                            DIFFICULTY_FIRST[level].get(e["difficulty"], 9),
                            e["rank"] if isinstance(e.get("rank"), int) else 9, e["id"]))
    # One move per movement family first, then the rest (so a short workout isn't two bridges).
    first, later, families = [], [], set()
    for e in out:
        fam = e.get("family") or e["id"]
        (later if fam in families else first).append(e)
        families.add(fam)
    return first + later


def build(u, workout_id, minutes, data, plans, lib, t, focus=None, *, today=None, release_mode=True,
          rest_day=False, pain_areas=None, level=None):
    """One focus workout for answers u. Returns a dict with a status, like plan_picker.pick."""
    focus = focus or load_focus()
    if type(release_mode) is not bool:
        return pp.result("invalid_input", "release_mode must be a boolean")
    if type(today) is not date:
        return pp.result("invalid_input", "today must be the user's current local calendar date")
    workouts = {w["id"]: w for w in focus["workouts"]}
    if workout_id not in workouts:
        return pp.result("invalid_input", f"Unknown focus workout: {workout_id}")
    if minutes not in focus["minutes"]:
        return pp.result("invalid_input", f"minutes must be one of {focus['minutes']}")
    if release_mode and focus.get("review") != "approved":
        return pp.result("content_not_approved", "Focus workouts are unavailable until they are approved.")
    w = workouts[workout_id]

    # 1. The same gates as the weekly plan.
    try:
        age = pp.age_on(u, today)
    except ValueError as exc:
        return pp.result("safety_answers_required", str(exc))
    gate = pp.safety_gate(u, age, today)
    if gate:
        return dict(gate, age=age)
    missing, invalid = pp.validate_answers(u, age)
    if missing or invalid:
        status = "incomplete_answers" if missing else "invalid_answers"
        parts = ([f"Missing answers: {', '.join(missing)}."] if missing else []) + \
                ([f"Invalid answers: {', '.join(invalid)}."] if invalid else [])
        return pp.result(status, " ".join(parts), missing=missing, invalid=invalid)

    own_level, _ = pp.starting_level(u, age)
    if level is None:
        level = own_level
    elif level not in pp.ORDER or pp.ORDER.index(level) > pp.ORDER.index(own_level):
        return pp.result("invalid_input", f"A focus workout can't be harder than your own level "
                                          f"({pp.LEVEL_NAME[own_level]}).")

    # 2. Rest days are for recovery (section 5.4).
    if rest_day and level in ("g", "m"):
        return pp.result("rest_day", "Today is a rest day in your plan. At your level, rest days are for "
                         "recovery: an easy 10 to 20 minute walk, or 5 to 10 minutes of gentle mobility. "
                         "Try this workout on one of your training days.", level=level)

    # 3. Safety profile: the weekly plan's, plus areas that are sore today.
    prof = pp.build_profile(u, age, today)
    sore = [a for a in (pain_areas or []) if a]
    if sore:
        prof["avoid"] = dict(prof.get("avoid", {}), **{a: "pain" for a in sore})
    family = "65+" if age >= 65 else "standard"
    eff = tt.effective_profile({"design": {"family": family}}, prof)

    target_tags = tt.resolve_focus_tags([w["focus_area"]])
    pool = candidates(target_tags, eff, level, lib, allow_drafts=not release_mode)
    if len(pool) < focus["min_moves"]:
        return dict(status="focus_unavailable", workout_id=workout_id, level=level,
                    message=_unavailable_reason(w, pool, target_tags, eff, prof, level, lib),
                    moves_available=[e["name"] for e in pool])

    doses = template_doses(data)
    blocks_name = "older" if family == "65+" else "standard"
    session = {"name": f"{w['name']} focus", "theme": "focus", "items": [], "warmup": blocks_name,
               "cooldown": blocks_name, "short": False, "target": None}
    q = {"id": f"focus-{workout_id}-{pp.LEVEL_NAME[level].lower()}",
         "design": {"id": f"focus-{workout_id}", "family": family, "days": 1, "schedule": ["Today"]},
         "level": level, "level_name": pp.LEVEL_NAME[level], "days": [session],
         "blocks": {("warmup", blocks_name): [list(x) for x in data["warmups"][blocks_name]],
                    ("cooldown", blocks_name): [list(x) for x in data["cooldowns"][blocks_name]]}}
    for role, name in list(q["blocks"]):
        q["blocks"][(role, name)], _, _ = tt.filter_block(role, q["blocks"][(role, name)], eff, lib)

    circuit = minutes <= tt.CIRCUIT_AT_OR_BELOW
    for e in pool[:focus["max_moves"]]:
        session["items"].append({"id": e["id"], "dose": _teen_dose(dose_for(e, level, doses), age, level, t),
                                 "option": None, "note": None})
        probe = copy.deepcopy(q)
        if circuit:
            probe["days"][0].update(circuit=True, warmup="short", cooldown="short")
            for role, table in (("warmup", "warmups"), ("cooldown", "cooldowns")):
                probe["blocks"][(role, "short")] = [list(x) for x in data[table]["short"]]
        if len(session["items"]) > focus["min_moves"] and tt.session_minutes(probe, probe["days"][0], lib, t) > minutes:
            session["items"].pop()
            break

    tt.apply_level_sets(q, lib)  # same sets-per-level rule as the weekly plan (21 Nov 2026)
    q, log, fits, longest = tt.trim_plan(q, minutes, data, lib, t, profile=eff, min_sets=tt.LEVEL_SETS[level][0],
                                         extra=tt.EXTRA_MINUTES)
    if not fits:
        return pp.result("time_fit_review_required", f"This workout couldn't be fitted into {minutes} minutes.",
                         workout_id=workout_id, level=level, longest=longest)

    # Final backstop, as in the weekly plan: never hand back a move these answers rule out.
    day = q["days"][0]
    disallowed = [lib[i["id"]]["name"] for i in day["items"] if not lt.mode_for(lib[i["id"]], eff)]
    disallowed += [lib[x]["name"] for blk in q["blocks"].values() for x, _ in blk if not lt.mode_for(lib[x], eff)]
    if disallowed:
        return pp.result("safety_review_required", "No workout was released: a move that isn't safe for these "
                         "answers was still in it.", disallowed=sorted(set(disallowed)))

    notes = ["A one-off workout: it doesn't change your weekly plan or your level, and it doesn't earn points."]
    took = tt.session_minutes(q, day, lib, t)
    if took > minutes:
        notes.append(f"This workout may take about {round(took - minutes)} extra minutes than the {minutes} minutes "
                     "you chose, because of the exercises and sets in it.")
    if len(day["items"]) < 3 or tt.session_minutes(q, day, lib, t) < minutes - 5:
        notes.append(f"It's shorter than {minutes} minutes because only {len(day['items'])} moves for this area "
                     f"are safe for your answers at your level.")
    if sore:
        notes.append(f"Moves that load your {' and '.join(lt.label(a) for a in sore)} are left out today.")
    if age < 18:
        notes.append('Under 18: "max" sets are fixed reps, and every set stops 2 reps short.')

    def block(role):
        # Warm-up and cool-down doses are plain seconds ("60s"), which dose_text doesn't read.
        name = day[role]
        out = []
        for x, dose in q["blocks"][(role, name)]:
            secs = tt.SECS.match(dose)
            side = " each side" if secs and role == "cooldown" and lib[x]["format"].startswith("per_side") else ""
            out.append({"id": x, "name": lib[x]["name"],
                        "dose_text": f"{secs[1]} s{side}" if secs else tt.dose_text(lib[x], dose)})
        return out

    return dict(
        status="focus_workout", workout_id=workout_id, name=w["name"], blurb=w["blurb"],
        level=level, level_name=pp.LEVEL_NAME[level], requested_minutes=minutes,
        minutes=tt.session_minutes(q, day, lib, t), circuit=bool(day.get("circuit")),
        warmup=block("warmup"), cooldown=block("cooldown"),
        items=[{"id": i["id"], "name": lib[i["id"]]["name"], "dose": i["dose"],
                "dose_text": tt.dose_text(lib[i["id"]], i["dose"]), "cautions": lib[i["id"]].get("cautions", [])}
               for i in day["items"]],
        notes=notes, review_status=focus.get("review"), draft=focus.get("review") != "approved",
        age=age,
    )


def _teen_dose(dose, age, level, t):
    """Under 18, 'as many as you can' becomes fixed reps, as in the weekly plan."""
    m = tt.REPS.match(dose)
    if age < 18 and m and m[2] == "AMRAP":
        return f"{m[1]}x{t['amrap_reps'][level]}"
    return dose


def _unavailable_reason(w, pool, target_tags, eff, prof, level, lib):
    """Say why there aren't enough safe moves: injury, items, level or space, never just 'unavailable'."""
    area = [e for e in lib.values() if e["category"] == "strength" and e.get("review") == "approved"
            and tt.is_focus_match(e, target_tags)]
    at_level = [e for e in area if tt.suits_level(e, level)]
    without_injury = {k: v for k, v in eff.items() if k != "avoid"}
    without_items = {k: v for k, v in eff.items() if k != "equipment"}
    base = f"There aren't enough safe {w['name'].lower()} moves for your answers right now"
    if prof.get("avoid") and sum(1 for e in at_level if lt.mode_for(e, without_injury)) >= 2:
        hurt = " and ".join(lt.label(a) for a in prof["avoid"])
        return f"{base}: the others load your {hurt}. Try another area while it recovers."
    if sum(1 for e in at_level if lt.mode_for(e, without_items)) >= 2:
        have = set(eff.get("equipment") or [])
        needs = sorted({tuple(sorted({"backpack" if i == "backpack_or_bottles" else i for i in e["equipment"]}
                                     - have - lt.ALWAYS_AVAILABLE))
                        for e in at_level if lt.mode_for(e, without_items) and not lt.mode_for(e, eff)},
                       key=lambda s: (len(s), s))
        options = ", or ".join(" and ".join(pp.ITEM_NAMES.get(i, i) for i in s) for s in needs[:3] if s)
        return (f"{base}: the others need {options or 'items you have not ticked'}. If you have one, tick it "
                f"in Where and when.")
    if sum(1 for e in area if lt.mode_for(e, eff)) >= 2:
        return f"{base}: the others are above your level. More are added as you move up."
    return f"{base}. Try another area."


# ---------------------------------------------------------------- reviewed workout reference

REVIEW_PEOPLE = [
    ("Adult, no items ticked except Wall and Doorway", {}),
    ("Adult with a chair, a step and a backpack", {"equipment": ["wall", "doorway", "sturdy_chair", "stable_step", "backpack"]}),
    ("Can't get down to the floor", {"floor_ok": False}),
    ("Pregnant, after the first trimester", {"gender": "female", "pregnancy_status": "yes",
                                             "pregnancy": {"due_date": "2027-03-01", "complication": False, "before": "regular_strength"}}),
    ("Age 65+", {"date_of_birth": "1955-05-05", "fall_last_year": False}),
]
REVIEW_BASE = dict(nickname="Review", date_of_birth="1995-06-15", gender="male", red_flags=[], cleared_by_doctor=False,
                   other_condition=False, injury_areas=[], sick_today=False, pregnancy_status="no", pregnancy=None,
                   after_birth=None, stairs_ok=True, floor_ok=True, one_leg_ok=True, quit_reasons=[],
                   goals=["health"], where="indoor_room", equipment=["wall", "doorway"], quiet=False, days=3,
                   minutes=20, mostly_sitting=False)
LEVEL_ANSWERS = {"g": dict(activity="light", tried_before="never", start_intensity="very_gentle"),
                 "m": dict(activity="moderate", tried_before="on_and_off", start_intensity="moderate"),
                 "c": dict(activity="regular", tried_before="consistent", start_intensity="challenging")}


def write_review(today=date(2026, 11, 21)):
    data = tt.load(tt.TEMPLATES)
    plans = {p["id"]: p for p in tt.expand(data)}
    lib = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
    focus = load_focus()
    lines = ["# Focus workouts (review status: approved)", "",
             f"Made by `focus_workouts.py` from `focus_workouts.json` ({focus['version']}, {focus['updated']}). "
             "The project owner reports that trainer and doctor review was completed on the dates in "
             "`focus_workouts.json`. Nothing here is a new exercise or a new dose: moves come "
             "from the approved library, and doses from the approved templates (or the engine's standard dose for "
             "an added move). How the moves are chosen is at the top of `focus_workouts.py`.", "",
             "This records content review only; it is not legal review, production readiness, or evidence of "
             "real-world safety or effectiveness.", ""]
    for w in focus["workouts"]:
        lines += [f"## {w['name']}", "", w["blurb"], ""]
        for who, change in REVIEW_PEOPLE:
            lines += [f"**{who}**", ""]
            for lv in ("g", "m", "c"):
                u = dict(REVIEW_BASE, **LEVEL_ANSWERS[lv], **change)
                for minutes in (10, 30):
                    r = build(u, w["id"], minutes, data, plans, lib, data["timing"], focus,
                              today=today, release_mode=True)
                    label = f"{pp.LEVEL_NAME[lv]}, {minutes} min"
                    if r["status"] != "focus_workout":
                        lines.append(f"- {label}: *{r['status']}*: {r['message']}")
                        continue
                    if r["level"] != lv:
                        label += f" (capped at {r['level_name']})"
                    moves = "; ".join(f"{i['name']} {i['dose_text']}" for i in r["items"])
                    lines.append(f"- {label} ({r['minutes']} min{', circuit' if r['circuit'] else ''}): {moves}")
            lines.append("")
    REVIEW_MD.write_text("\n".join(lines), encoding="utf-8")
    return REVIEW_MD


if __name__ == "__main__":
    print(f"Wrote {write_review()}")
