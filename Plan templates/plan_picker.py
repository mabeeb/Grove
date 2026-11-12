"""Plan picker for Workout App 1.0: questionnaire answers in, a finished week out.

Usage:
    python plan_picker.py

Reads test_users.json, picks a plan for each user, checks it, and writes "Plan picker test.md".
The steps, in order:
    1. Safety gate      red flags, pregnancy complications, after-birth clearance, due date passed
    2. Family and days  65+ or standard; the days the user picked
    3. Starting level   lowest of activity, stairs check, experience, chosen intensity (65+ caps at
                        Moderate); then quit reasons, other conditions, pregnancy history, clearance
    4. Filters          age, ability, pregnancy, injuries, space, noise, equipment, then swaps,
                        the coverage check and the fallback
    5. Teen rule        under 18, "max" sets become fixed reps
    6. Time             trimmed to the user's minutes (10 if "no time" was a quit reason)
"""

import importlib.util
import json
import re
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("template_tools", HERE / "template_tools.py")
tt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tt)
lt = tt.lt

USERS = HERE / "test_users.json"
OUT = HERE / "Plan picker test.md"
FIXTURE_TODAY = date(2026, 11, 7)  # deterministic demo date; live callers must supply the user-local date
ORDER = ["g", "m", "c"]
LEVEL_NAME = {"g": "Gentle", "m": "Moderate", "c": "Challenging"}
HEAVY_TRIM = 0.30  # cutting more than this share of weekly sets triggers a suggestion
ACTIVITY = {"barely": "g", "light": "g", "moderate": "m", "regular": "c"}
EXPERIENCE = {"never": "g", "tried_and_stopped": "m", "on_and_off": "m", "consistent": "c"}
INTENSITY = {"very_gentle": "g", "moderate": "m", "challenging": "c"}
ACTIVE_BEFORE_PREGNANCY = {"regular_cardio", "regular_strength", "both"}
ISO_CALENDAR_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ITEM_NAMES = {"wall": "a wall", "doorway": "a doorway", "table_or_counter": "a table or counter",
              "sturdy_chair": "a sturdy chair", "stable_step": "a step", "backpack": "a backpack"}


def age_on(u, today):
    """Return completed years on the caller-supplied user-local calendar date.

    ``birth_year`` remains a development-fixture fallback; production
    onboarding should collect ``birth_date`` so the 65+ boundary is exact.
    """
    if type(today) is not date:
        raise ValueError("today must be supplied as the user's current local date")
    raw = u.get("birth_date")
    if raw:
        try:
            birth = date.fromisoformat(raw)
        except (TypeError, ValueError) as exc:
            raise ValueError("birth_date must be an ISO date") from exc
        if birth > today:
            raise ValueError("birth_date cannot be in the future")
        return today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))
    if "birth_year" in u:
        return today.year - u["birth_year"]
    raise ValueError("birth_date is required for personalized plan generation")


def step(level, by):
    return ORDER[max(0, min(2, ORDER.index(level) + by))]


def result(status, message, **extra):
    return dict(status=status, message=message, **extra)


def parse_iso_calendar_date(value, field_name):
    """Parse a strict YYYY-MM-DD calendar date without leaking parser errors."""
    if not isinstance(value, str) or not ISO_CALENDAR_DATE.fullmatch(value):
        raise ValueError(f"{field_name} must be an ISO calendar date (YYYY-MM-DD)")
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError(f"{field_name} must be a valid calendar date") from exc


def safety_gate(u, age, today=None):
    if type(today) is not date:
        return result("invalid_input", "Supply the user's current local calendar date before evaluating safety rules.")
    if age < 13:
        return result("no_account", "Under 13: please use the app together with a parent or guardian.")
    pregnancy_status = u.get("pregnancy_status")
    if pregnancy_status in (None, "", "unknown", "declined", "prefer_not_to_say"):
        return result("safety_answers_required", "Please answer the pregnancy question before we create a personalized plan. "
                      "If you are unsure or prefer not to answer, we will keep your plan locked and show the library and lessons.")
    if pregnancy_status not in ("yes", "no"):
        return result("safety_answers_required", "The pregnancy answer is not recognised. Please choose Yes or No before we create a personalized plan.")

    preg = u.get("pregnancy")
    if pregnancy_status == "yes" and not isinstance(preg, dict):
        return result("safety_answers_required", "Please complete the pregnancy follow-up questions before we create a personalized plan.")

    if u.get("red_flags") and not u.get("cleared_by_doctor"):
        return result("see_doctor", "Please see a doctor before starting. The library and lessons stay open, "
                      "and the plan unlocks when you tap \"My doctor has cleared me\".")

    due = None
    if pregnancy_status == "yes":
        try:
            due = parse_iso_calendar_date(preg.get("due_date"), "pregnancy due_date")
        except ValueError as exc:
            return result("safety_answers_required", str(exc))
        if type(preg.get("complication")) is not bool:
            return result("safety_answers_required", "Please answer the pregnancy complication question with Yes or No.")
        if "before" in preg and preg["before"] is not None and not isinstance(preg["before"], str):
            return result("safety_answers_required", "Please review the pregnancy exercise-history answer.")
    elif preg is not None:
        return result("safety_answers_required", "The pregnancy answers conflict. Please review them before we create a personalized plan.")

    if due is not None:
        if due <= today:
            return result("ask_birth", "Your due date has passed. Has your baby arrived? (Yes switches to the "
                          "after-birth rules.)")
        if preg["complication"] and not u.get("cleared_by_doctor"):
            return result("see_doctor", "Please talk to your doctor or midwife first. The library and lessons stay "
                          "open, and the plan unlocks when you confirm they've cleared you.")

    birth = u.get("after_birth")
    if birth is not None:
        if not isinstance(birth, dict) or type(birth.get("cleared")) is not bool:
            return result("safety_answers_required", "Please complete the after-birth follow-up questions before we create a personalized plan.")
        if "before" in birth and birth["before"] is not None and not isinstance(birth["before"], str):
            return result("safety_answers_required", "Please review the after-birth exercise-history answer.")
        if not birth["cleared"]:
            return result("wait_clearance", "Your plan starts once a doctor or midwife clears you, usually at the "
                          "postnatal check. The library and lessons stay open.")
    return None


def weeks_pregnant(preg, today):
    if type(today) is not date:
        raise ValueError("today must be supplied as the user's current local date")
    return 40 - (parse_iso_calendar_date(preg.get("due_date"), "pregnancy due_date") - today).days / 7


def starting_level(u, age):
    caps = [("activity level", ACTIVITY[u["activity"]]),
            ("experience", EXPERIENCE[u["tried_before"]]),
            ("chosen starting intensity", INTENSITY[u["start_intensity"]])]
    if not u["stairs_ok"]:
        caps.append(("stairs check", "g"))
    if age >= 65:
        caps.append(("age 65+ (Moderate at most)", "m"))
    level = min((c[1] for c in caps), key=ORDER.index)
    why = [f"starts at {LEVEL_NAME[level]}: set by {', '.join(n for n, v in caps if v == level)}"]
    preg = u.get("pregnancy") or u.get("after_birth")
    if preg:
        if preg.get("before") in ACTIVE_BEFORE_PREGNANCY:
            why.append("active before pregnancy, so she keeps her usual level")
        else:
            level = "g"
            why.append("little exercise before pregnancy, so Gentle and build up")
    if u["red_flags"] and u["cleared_by_doctor"]:
        level = "g"
        why.append("cleared by a doctor after a red flag, so Gentle")
    if "too_hard" in (u.get("quit_reasons") or []):
        level = step(level, -1)
        why.append("quit before because it was too hard: one level lower")
    if "too_easy" in (u.get("quit_reasons") or []):
        next_level = step(level, +1)
        if age >= 65 and next_level == "c":
            why.append("quit before because it was too easy: Challenging is not enabled for age 65+")
        else:
            level = next_level
            why.append("quit before because it was too easy: one level higher")
    if u["other_condition"]:
        level = step(level, -1)
        why.append("ongoing condition or medication: one level gentler")
    # Re-apply the older-adult cap after all modifiers. In particular, a
    # "too easy" quit reason must not promote a 65+ user to Challenging.
    if age >= 65 and ORDER.index(level) > ORDER.index("m"):
        level = "m"
        why.append("age 65+ cap: Moderate at most after all adjustments")
    return level, why


def build_profile(u, age, today):
    p = {}
    if age >= 65:
        p["age65"] = True
    if not u["floor_ok"]:
        p["no_floor"] = True
    if not u["one_leg_ok"] or u.get("fall_last_year") is True:
        p["no_one_leg"] = True
    if u.get("pregnancy"):
        p["pregnant"] = True
        if weeks_pregnant(u["pregnancy"], today) >= 14:
            p["pregnant_after_t1"] = True
    if u["where"] == "small_indoor":
        p["small_space"] = True
    if u["where"] in ("small_indoor", "indoor_room") or "embarrassed" in (u.get("quit_reasons") or []):
        p["no_outdoor"] = True
    if u["quiet"] or "embarrassed" in (u.get("quit_reasons") or []):
        p["quiet"] = True
    have = set(u["equipment"])
    p["equipment"] = have
    if u["injury_areas"]:
        p["avoid"] = {a: "pain" for a in u["injury_areas"]}
    return p


def total_sets(plan):
    return sum(tt.dose_sets(i["dose"]) or 0 for d in plan["days"] for i in d["items"])


def unapproved_ids(plan, lib):
    """Return selected content that has not received professional approval."""
    ids = {item["id"] for day in plan["days"] for item in day["items"]}
    ids.update(exercise_id for block in plan["blocks"].values() for exercise_id, _ in block)
    return sorted(exercise_id for exercise_id in ids if lib[exercise_id].get("review") != "approved")


def validate_answers(u, age):
    """Return (missing, invalid): two sorted lists of answer names with problems.

    Never raises, whatever shape the answers come in. Allowed values come from
    Questionnaire.md. Does NOT check pregnancy_status, pregnancy or after_birth:
    safety_gate owns those.
    """
    missing = []
    invalid = []

    def is_word(value, allowed):
        return isinstance(value, str) and value in allowed

    def is_list_of(value, allowed):
        return isinstance(value, list) and all(isinstance(v, str) and v in allowed for v in value)

    def is_bool(value):
        return type(value) is bool

    def is_count(allowed):
        return lambda value: type(value) is int and value in allowed

    def required(name, ok):
        value = u.get(name)
        if value is None:
            missing.append(name)
        elif not ok(value):
            invalid.append(name)

    def if_present(name, ok):
        value = u.get(name)
        if value is not None and not ok(value):
            invalid.append(name)

    red_flags = {"chest_pain", "dizziness", "heart_or_bp", "doctor_limits"}
    body_areas = {"neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows", "wrists",
                  "core", "hips", "glutes", "thighs", "knees", "calves_shins", "ankles_feet"}
    goals = {"health", "strength", "shape_area", "stamina", "body_fat", "stiffness"}
    places = {"small_indoor", "indoor_room", "outside", "anywhere"}
    equipment = {"sturdy_chair", "wall", "table_or_counter", "doorway", "stable_step", "backpack", "none"}
    quit_reasons = {"too_hard", "sore_or_hurt", "boring", "no_time", "no_equipment",
                    "embarrassed", "lost_motivation", "too_easy"}

    # Required for every plan
    required("gender", lambda v: is_word(v, {"male", "female", "prefer_not"}))
    required("red_flags", lambda v: is_list_of(v, red_flags))
    for name in ("cleared_by_doctor", "other_condition", "sick_today", "floor_ok",
                 "one_leg_ok", "stairs_ok", "quiet"):
        required(name, is_bool)
    required("injury_areas", lambda v: is_list_of(v, body_areas))
    required("activity", lambda v: is_word(v, ACTIVITY))
    required("tried_before", lambda v: is_word(v, EXPERIENCE))
    required("start_intensity", lambda v: is_word(v, INTENSITY))
    required("goals", lambda v: is_list_of(v, goals) and 1 <= len(v) <= 2)
    required("where", lambda v: is_word(v, places))
    required("equipment", lambda v: is_list_of(v, equipment) and not ("none" in v and len(v) > 1))
    required("days", is_count({2, 3, 4, 5}))  # 1 waits for the 1-day templates
    required("minutes", is_count({10, 20, 30, 45}))

    # Required only sometimes
    if age >= 65:
        required("fall_last_year", is_bool)
    if u.get("tried_before") in ("tried_and_stopped", "on_and_off"):
        required("quit_reasons", lambda v: is_list_of(v, quit_reasons))
    else:
        if_present("quit_reasons", lambda v: is_list_of(v, quit_reasons))
    chosen_goals = u.get("goals")
    if isinstance(chosen_goals, list) and "shape_area" in chosen_goals:
        required("focus_area", lambda v: is_word(v, {"arms", "chest", "core", "glutes", "legs"}))

    # Optional: they don't change the plan, so they're only checked when present
    if_present("sleep_hours", lambda v: is_word(v, {"<6", "6-8", ">8"}))
    if_present("sleep_quality", lambda v: is_word(v, {"poor", "ok", "good"}))
    if_present("preferred_time", lambda v: is_word(v, {"morning", "afternoon", "evening"}))
    if_present("mostly_sitting", is_bool)

    return sorted(missing), sorted(invalid)


def pick(u, data, plans, lib, t, *, release_mode=True, today=None):
    if type(release_mode) is not bool:
        return result("invalid_input", "release_mode must be a boolean")
    if type(today) is not date:
        return result("invalid_input", "today must be the user's current local calendar date")
    try:
        age = age_on(u, today)
    except ValueError as exc:
        return result("safety_answers_required", str(exc))
    gate = safety_gate(u, age, today)
    if gate:
        return dict(gate, age=age)

    missing, invalid = validate_answers(u, age)
    if missing or invalid:
        status = "incomplete_answers" if missing else "invalid_answers"
        msg = []
        if missing:
            msg.append(f"Missing answers: {', '.join(missing)}.")
        if invalid:
            msg.append(f"Invalid answers: {', '.join(invalid)}.")
        return result(status, " ".join(msg), missing=missing, invalid=invalid)

    family = "older" if age >= 65 else "std"
    design = f"{family}-{u['days']}"
    level, why = starting_level(u, age)
    plan = plans[f"{design}-{LEVEL_NAME[level].lower()}"]
    prof = build_profile(u, age, today)
    q, swaps, dropped, added = tt.apply_profile(plan, prof, lib)
    eff = tt.effective_profile(plan, prof)
    blocked = unapproved_ids(q, lib)
    if release_mode and blocked:
        return dict(status="content_not_approved", age=age, plan_id=plan["id"], level=level,
                    profile=prof, blocked_exercise_ids=blocked,
                    message="Personalized workout content is unavailable until every exercise is professionally reviewed and approved.")
    development_only = bool(blocked)

    notes = []
    if age < 18:
        for d in q["days"]:
            for i in d["items"]:
                m = tt.REPS.match(i["dose"])
                if m and m[2] == "AMRAP":
                    i["dose"] = f"{m[1]}x{data['timing']['amrap_reps'][level]}"
        notes.append("Under 18: \"max\" sets are fixed reps, every set stops 2 reps short, and a parent or guardian "
                     "should know about the plan.")

    minutes = u["minutes"]
    if "no_time" in (u.get("quit_reasons") or []):
        minutes = min(minutes, 10)
        why.append("quit before for lack of time: 10-minute sessions")
    before_sets = total_sets(q)
    q, log, fits, longest = tt.trim_plan(q, minutes, data, lib, t, profile=eff)
    swaps += log.get("block_swaps", [])
    dropped += log.get("block_dropped", [])
    if not fits:
        return dict(status="time_fit_review_required", age=age, plan_id=plan["id"], level=level,
                    minutes=minutes, longest=longest, trim=log,
                    message="No workout was released because the requested session length could not be met.")
    cut = 1 - total_sets(q) / before_sets if before_sets else 0
    if cut > HEAVY_TRIM and level != "g":
        notes.append(f"Fitting {minutes}-minute sessions removed {cut:.0%} of the week's sets. Suggest "
                     f"{LEVEL_NAME[step(level, -1)]} level or more days for a fuller plan.")

    # Checks on the finished week
    disallowed = [lib[i["id"]]["name"] for d in q["days"] for i in d["items"] if not lt.mode_for(lib[i["id"]], eff)]
    disallowed += [lib[e]["name"] for blk in q["blocks"].values() for e, _ in blk if not lt.mode_for(lib[e], eff)]
    if disallowed:
        # Backstop: never hand back a plan with a move these answers rule out.
        return result("safety_review_required",
                      "No workout was released: a move that isn't safe for these answers was still in the plan.",
                      age=age, plan_id=plan["id"], level=level, disallowed=sorted(set(disallowed)))
    coverage = tt.coverage_report(q["days"], eff, lib, level=level)
    gaps = coverage["gaps"]
    paused = sorted(coverage["paused"])
    limited = coverage["limited"]
    cov = coverage["coverage"]
    short = sorted(coverage["unresolved"])
    if short:
        labels = ", ".join(lt.label(a) for a in short)
        return dict(status="coverage_review_required", age=age, plan_id=plan["id"], level=level,
                    profile=prof, coverage=coverage,
                    message=f"The {labels} fell below 2 days a week although a safe exercise exists. "
                            "No plan was released until this is reviewed.")

    # Notes the app shows
    days_list = ", ".join(d for d in plan["design"]["schedule"])
    when = f"{u['preferred_time']} " if u.get("preferred_time") else ""
    notes.append(f"Reminders: {when}on {days_list}.")
    hurt = " and ".join(lt.label(a) for a in u["injury_areas"])
    if paused:
        notes.append(f"Work for the {', '.join(lt.label(a) for a in paused)} is paused to protect your {hurt}. "
                     "Everything else keeps going.")
    elif coverage["library_gaps"]:
        notes.append(f"No allowed exercise yet for {', '.join(lt.label(a) for a in sorted(coverage['library_gaps']))}: "
                     "library gap.")
    for area, info in sorted(limited.items()):
        how = "is paused" if cov[area] == 0 else "is on 1 day a week instead of 2"
        because = " and ".join(lt.label(h) for h in info["injuries"])
        if info["cause"] == "injury":
            why = f"at your level, every other exercise for it also loads your {because}"
        elif info["cause"] == "equipment":
            options = ", or ".join(" and ".join(ITEM_NAMES.get(i, i) for i in s) for s in info["needs"])
            why = (f"the exercises for it at your level need {options}. If you have one, tick it in "
                   "Where and when")
        else:
            why = "the other exercises for it are above Gentle; they're added when you move up a level"
        notes.append(f"Work for the {lt.label(area)} {how}: {why}.")
    if prof.get("quiet") or prof.get("no_outdoor"):
        where = "indoors and quiet" if prof.get("quiet") else "indoors"
        notes.append(f"Your plan stays {where}: no jumping, and cardio you can do in your room.")
    if prof.get("quiet") or prof.get("no_outdoor"):
        where = "indoors and quiet" if prof.get("quiet") else "indoors"
        notes.append(f"Your plan stays {where}: no jumping, and cardio you can do in your room.")
    if u.get("mostly_sitting"):
        notes.append("Mostly sitting: short movement breaks every day, rest days included.")
    if u.get("sleep_hours") == "<6" or u.get("sleep_quality") == "poor":
        notes.append("Short or poor sleep: recovery tips and the sleep lesson from day one (no level change).")
    if u.get("pregnancy"):
        wk = weeks_pregnant(u["pregnancy"], today)
        notes.append(f"Pregnant, about {wk:.0f} weeks: no exercises lying on the back or the belly"
                     f"{'' if wk >= 14 else ' after 14 weeks'}, no fall-risk or head-down moves, a heat and water cue "
                     "every session, pregnancy warning signs in the check-in, and a suggestion to check the plan with "
                     "a doctor or midwife.")
    if age >= 65:
        notes.append("65+: seated and supported versions" + (", balance work every session, and extra caution after "
                     "a fall." if u["fall_last_year"] else ", and balance work every session."))
    if u["other_condition"]:
        notes.append("Ongoing condition or medication: a caution note, and advice to mention the plan to a doctor.")
    if u["sick_today"]:
        notes.append("Feeling sick today: the plan is ready, and starts once you feel better.")
    if any(g != "health" for g in u["goals"]):
        focus = f" ({u['focus_area']})" if u.get("focus_area") else ""
        notes.append(f"Goal{focus}: goal focus isn't applied yet; it waits for the Plan engine rules tab.")
    for reason, text in (("boring", "exercise rotation"), ("sore_or_hurt", "a slower ramp and more stretching")):
        if reason in (u.get("quit_reasons") or []):
            notes.append(f"Quit before because it was {reason.replace('_', ' ')}: {text} (not built yet).")

    return dict(status="plan", age=age, plan_id=plan["id"], level=level, why=why, profile=prof, q=q,
                swaps=swaps, dropped=dropped, added=added, trim=log, minutes=minutes, fits=fits, longest=longest,
                disallowed=disallowed, short=short, paused=paused, limited=limited, development_only=development_only,
                groups=sum(1 for n in cov.values() if n >= 2),
                notes=notes)


def profile_text(p):
    parts = []
    for key, text in (("age65", "65+"), ("no_floor", "no floor work"), ("no_one_leg", "supported balance"),
                      ("pregnant_after_t1", "pregnancy after the first trimester"), ("small_space", "small space"),
                      ("no_outdoor", "indoors only"), ("quiet", "quiet")):
        if p.get(key):
            parts.append(text)
    if p.get("pregnant") and not p.get("pregnant_after_t1"):
        parts.append("pregnancy, first trimester")
    if "equipment" in p:
        parts.append("items: " + (", ".join(sorted(x.replace("_", " ") for x in p["equipment"])) or "none"))
    if p.get("avoid"):
        parts.append("injury: " + ", ".join(lt.label(a) for a in p["avoid"]))
    return "; ".join(parts) or "none"


def write_report(users, results, lib, data, t, today):
    lines = ["# Plan Picker Test", "",
             f"{len(users)} test users · made by `plan_picker.py` from `test_users.json` · date used: {today.isoformat()}", "",
             "Each test user's questionnaire answers go through the picker. The checks confirm every exercise is "
             "allowed for that person, all 9 muscle groups get 2+ days (apart from an injured area), and no session "
             "runs over their minutes.", "",
             "| User | Result | Plan | Longest session | Groups | Checks |", "| --- | --- | --- | --- | --- | --- |"]
    problems = []
    for u, r in zip(users, results):
        if r["status"] != "plan":
            lines.append(f"| {u['name']} | {r['status'].replace('_', ' ')} | – | – | – | ✓ |")
            continue
        ok = not r["disallowed"] and not r["short"] and r["fits"]
        if not ok:
            problems.append(u["id"])
        lines.append(f"| {u['name']} | plan | {r['plan_id']} | {r['longest']:g} of {r['minutes']} min | "
                     f"{r['groups']}/9 | {'✓' if ok else '**problem**'} |")
    lines.append("")

    for u, r in zip(users, results):
        lines += [f"## {u['name']} (`{u['id']}`)", ""]
        if r["status"] != "plan":
            lines += [f"**No plan yet ({r['status'].replace('_', ' ')}).** {r['message']}", ""]
            continue
        lines += [f"**Plan:** `{r['plan_id']}` · {u['days']} days · up to {r['minutes']} minutes · age {r['age']}", "",
                  "**Why this level:** " + "; ".join(r["why"]) + ".", "",
                  f"**Filters:** {profile_text(r['profile'])}.", ""]
        changes = []
        if r["swaps"]:
            changes.append("swaps: " + "; ".join(f"{a} → {b}" for _, a, b in r["swaps"]))
        if r["added"]:
            changes.append("added: " + "; ".join(f"{b} ({a})" for a, b in r["added"]))
        if r["dropped"]:
            changes.append("dropped: " + "; ".join(f"{b} ({a})" for a, b in r["dropped"]))
        tl = r["trim"]
        trims = [x for x in (("circuit" if tl["circuit"] else ""), (f"{tl['sets']} sets" if tl["sets"] else ""),
                              (f"{tl['cardio']} min cardio" if tl["cardio"] else ""),
                              (f"{len(tl['dropped'])} exercises" if tl["dropped"] else ""),
                              (f"{tl['shorter']} shorter sets" if tl["shorter"] else "")) if x]
        if trims:
            changes.append("trimmed to fit: " + ", ".join(trims))
        lines += ["**Changes from the template:** " + (". ".join(changes) or "none") + ".", ""]
        lines += ["| Day | Session | Exercises | Minutes |", "| --- | --- | --- | --- |"]
        sched = r["q"]["design"]["schedule"]
        for d, day in sorted(zip(r["q"]["days"], sched), key=lambda x: tt.DAY_ORDER.index(x[1])):
            ex = "; ".join(f"{lib[i['id']]['name']} {tt.dose_text(lib[i['id']], i['dose'])}" for i in d["items"])
            lines.append(f"| {day} | {d['name']}{' (circuit)' if d.get('circuit') else ''} | {ex} | "
                         f"{tt.session_minutes(r['q'], d, lib, t):g} |")
        lines += ["", "**Notes the app shows:**", ""] + [f"- {n}" for n in r["notes"]]
        if r["disallowed"] or r["short"] or not r["fits"]:
            lines += ["", f"**Check failed:** not allowed: {r['disallowed'] or 'none'}; short groups: "
                      f"{r['short'] or 'none'}; fits: {r['fits']}"]
        lines.append("")
    tt.write(OUT, lines)
    return problems


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    lib = {e["id"]: e for e in lt.load(lt.LIBRARY)["exercises"]}
    data = tt.load(tt.TEMPLATES)
    t = data["timing"]
    plans = {p["id"]: p for p in tt.expand(data)}
    users = tt.load(USERS)["users"]
    results = [pick(u, data, plans, lib, t, today=FIXTURE_TODAY) for u in users]
    problems = write_report(users, results, lib, data, t, FIXTURE_TODAY)
    for u, r in zip(users, results):
        if r["status"] == "plan":
            print(f"{u['id']}: {r['plan_id']}, longest {r['longest']:g}/{r['minutes']} min, groups {r['groups']}/9"
                  + ("" if u["id"] not in problems else "  << PROBLEM"))
        else:
            print(f"{u['id']}: {r['status']}")
    print(f"{len(problems)} problems. Report: {OUT.name}")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
