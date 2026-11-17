"""Plan picker for Workout App 1.0: questionnaire answers in, a finished week out.

Usage:
    python plan_picker.py

Reads test_users.json, picks a plan for each user, checks it, and writes "Plan picker test.md".
"""

import importlib.util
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
FIXTURE_TODAY = date(2026, 11, 7)
ORDER = ["g", "m", "c"]
LEVEL_NAME = {"g": "Gentle", "m": "Moderate", "c": "Challenging"}
HEAVY_TRIM = 0.30
ACTIVITY = {"barely": "g", "light": "g", "moderate": "m", "regular": "c"}
EXPERIENCE = {"never": "g", "tried_and_stopped": "m", "on_and_off": "m", "consistent": "c"}
INTENSITY = {"very_gentle": "g", "moderate": "m", "challenging": "c"}
ACTIVE_BEFORE_PREGNANCY = {"regular_cardio", "regular_strength", "both"}
ISO_CALENDAR_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ITEM_NAMES = {"wall": "a wall", "doorway": "a doorway", "table_or_counter": "a table or counter",
              "sturdy_chair": "a sturdy chair", "stable_step": "a step", "backpack": "a backpack"}
VALID_FOCUS_AREAS = {"arms", "chest", "core", "glutes", "legs", "upper_body", "no_preference"}
VALID_FOCUS_MODES = {"general", "balanced", "focused_only"}


def age_on(u, today):
    if type(today) is not date:
        raise ValueError("today must be supplied as the user's current local date")
    raw = u.get("date_of_birth")
    if not raw:
        raise ValueError("date_of_birth is required for personalized plan generation")
    birth = parse_iso_calendar_date(raw, "date_of_birth")
    if birth > today:
        raise ValueError("date_of_birth cannot be in the future")
    return today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))


def step(level, by):
    return ORDER[max(0, min(2, ORDER.index(level) + by))]


def result(status, message, **extra):
    return dict(status=status, message=message, **extra)


def parse_iso_calendar_date(value, field_name):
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
        return result("no_account", "This app is for ages 13 and over. We can't make an account or a personal plan "
                      "for anyone under 13. Entered the wrong date? Go back and change it.")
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
    ids = {item["id"] for day in plan["days"] for item in day["items"]}
    ids.update(exercise_id for block in plan["blocks"].values() for exercise_id, _ in block)
    return sorted(exercise_id for exercise_id in ids if lib[exercise_id].get("review") != "approved")


def normalize_focus_areas(raw):
    if raw is None:
        return None
    if isinstance(raw, str):
        return [raw] if raw.strip() else []
    if isinstance(raw, list):
        return list(raw)
    return None


def validate_answers(u, age):
    """Return (missing, invalid): two sorted lists of answer names with problems."""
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

    required("gender", lambda v: is_word(v, {"male", "female", "prefer_not"}))
    required("red_flags", lambda v: is_list_of(v, red_flags))
    for name in ("cleared_by_doctor", "other_condition", "sick_today", "floor_ok",
                 "one_leg_ok", "stairs_ok", "quiet"):
        required(name, is_bool)
    required("injury_areas", lambda v: is_list_of(v, body_areas))
    required("activity", lambda v: is_word(v, ACTIVITY))
    required("tried_before", lambda v: is_word(v, EXPERIENCE))
    required("start_intensity", lambda v: is_word(v, INTENSITY))
    required("goals", lambda v: is_list_of(v, goals) and 1 <= len(v) <= 2 and len(set(v)) == len(v))
    required("where", lambda v: is_word(v, places))
    required("equipment", lambda v: is_list_of(v, equipment) and not ("none" in v and len(v) > 1))
    required("days", is_count({2, 3, 4, 5}))
    required("minutes", is_count({10, 20, 30, 45}))

    if age >= 65:
        required("fall_last_year", is_bool)
    if u.get("tried_before") in ("tried_and_stopped", "on_and_off"):
        required("quit_reasons", lambda v: is_list_of(v, quit_reasons))
    else:
        if_present("quit_reasons", lambda v: is_list_of(v, quit_reasons))

    chosen_goals = u.get("goals")
    if isinstance(chosen_goals, list) and "shape_area" in chosen_goals:
        raw_fa = u.get("focus_area")
        fa_list = normalize_focus_areas(raw_fa)
        if raw_fa is None:
            missing.append("focus_area")
        elif (not is_list_of(fa_list, VALID_FOCUS_AREAS) or len(fa_list) == 0
              or ("no_preference" in fa_list and len(fa_list) > 1)):
            invalid.append("focus_area")

        fm = u.get("focus_mode", "balanced")
        if fm is not None and not is_word(fm, VALID_FOCUS_MODES):
            invalid.append("focus_mode")

    if_present("sleep_hours", lambda v: is_word(v, {"<6", "6-8", ">8"}))
    if_present("sleep_quality", lambda v: is_word(v, {"poor", "ok", "good"}))
    if_present("preferred_time", lambda v: is_word(v, {"morning", "afternoon", "evening"}))
    if_present("mostly_sitting", is_bool)

    return sorted(missing), sorted(invalid)


# ---------------------------------------------------------------- goal & focus selection helpers

def _refine_slots_for_goals(q, eff, level, lib, t, goals, target_tags, focus_mode):
    """Refine existing main slots using already-safe exercises without losing 2-day muscle coverage."""
    if not goals:
        return
    base_cov = tt.coverage(q["days"], lib)
    for day in q["days"]:
        used = {i["id"] for i in day["items"]}
        allowed_groups = tt.THEME_GROUPS.get(day["theme"])
        for idx, it in enumerate(day["items"]):
            cur = lib[it["id"]]
            if cur["category"] == "balance":
                continue
            cur_score = tt.goal_candidate_score(cur, goals=goals, target_tags=target_tags, focus_mode=focus_mode)
            best_c = None
            best_dose = None
            best_score = cur_score
            for c in lib.values():
                if (c["id"] == cur["id"] or c["id"] in used or "main" not in c["roles"]
                        or not lt.mode_for(c, eff) or not tt.suits_level(c, level)):
                    continue
                if c["category"] == "balance":
                    continue
                conv_dose = tt.dose_compatible(cur, it["dose"], c, level, t)
                if conv_dose is None:
                    continue
                if c["category"] == "strength" and allowed_groups and c["group"] not in allowed_groups:
                    continue
                if cur["category"] == "strength" and c["category"] == "strength":
                    shared = bool(tt.worked(c) & tt.worked(cur)) or (c["group"] == cur["group"])
                    if focus_mode == "balanced" and target_tags and tt.is_focus_match(c, target_tags):
                        shared = True
                    if goals[0] in ("stiffness", "body_fat", "strength"):
                        shared = True
                    if not shared:
                        continue
                sc = tt.goal_candidate_score(c, goals=goals, target_tags=target_tags, focus_mode=focus_mode)
                if sc > best_score + 0.05:
                    # Verify this replacement does not drop any muscle group below its baseline 2-day coverage
                    old_item = day["items"][idx]
                    day["items"][idx] = {"id": c["id"], "dose": conv_dose, "option": None, "note": it.get("note")}
                    new_cov = tt.coverage(q["days"], lib)
                    day["items"][idx] = old_item
                    if not all(new_cov[a] >= min(2, base_cov[a]) for a in base_cov):
                        continue
                    best_score = sc
                    best_c = c
                    best_dose = conv_dose
            if best_c is not None and best_dose is not None:
                used.discard(cur["id"])
                used.add(best_c["id"])
                day["items"][idx] = {
                    "id": best_c["id"],
                    "dose": best_dose,
                    "option": None,
                    "note": it.get("note"),
                }


def _count_focus_main(days, lib, target_tags):
    if not target_tags:
        return 0
    return sum(
        1
        for d in days
        for i in d["items"]
        if lib[i["id"]]["category"] == "strength" and tt.is_focus_match(lib[i["id"]], target_tags)
    )


def _enforce_balanced_increase(q, eff, level, lib, t, goals, target_tags, general_focus_count):
    """Ensure post-trim balanced mode increases focus-matching main moves by >= +1 vs general when safe slots allow."""
    if not target_tags:
        return True
    if _count_focus_main(q["days"], lib, target_tags) > general_focus_count:
        return True

    base_cov = tt.coverage(q["days"], lib)
    for day in q["days"]:
        used = {i["id"] for i in day["items"]}
        allowed_groups = tt.THEME_GROUPS.get(day["theme"])
        for idx, it in enumerate(day["items"]):
            cur = lib[it["id"]]
            if cur["category"] != "strength" or tt.is_focus_match(cur, target_tags):
                continue
            candidates = []
            for c in lib.values():
                if (c["id"] in used or c["category"] != "strength" or "main" not in c["roles"]
                        or not lt.mode_for(c, eff) or not tt.suits_level(c, level)
                        or not tt.is_focus_match(c, target_tags)):
                    continue
                if allowed_groups and c["group"] not in allowed_groups:
                    continue
                conv_dose = tt.dose_compatible(cur, it["dose"], c, level, t)
                if conv_dose is None:
                    continue
                old_item = day["items"][idx]
                day["items"][idx] = {"id": c["id"], "dose": conv_dose, "option": None, "note": None}
                new_cov = tt.coverage(q["days"], lib)
                day["items"][idx] = old_item
                if all(new_cov[a] >= min(2, base_cov[a]) for a in base_cov):
                    sc = tt.goal_candidate_score(c, goals=goals, target_tags=target_tags, focus_mode="balanced")
                    candidates.append((sc, c, conv_dose))
            if candidates:
                _, best_c, best_dose = max(candidates, key=lambda x: x[0])
                day["items"][idx] = {
                    "id": best_c["id"],
                    "dose": best_dose,
                    "option": None,
                    "note": it.get("note"),
                }
                return True
    return _count_focus_main(q["days"], lib, target_tags) > general_focus_count


def _build_focused_only_alternatives(focus_areas):
    alternatives = [
        {"label": "Switch to Balanced full-body with focus priority", "focus_mode": "balanced"},
        {"label": "Switch to General full-body plan", "focus_mode": "general"},
    ]
    if any(a in ("arms", "chest") for a in focus_areas) and "upper_body" not in focus_areas:
        alternatives.append({"label": "Expand focus area to Upper body", "focus_mode": "focused_only", "focus_area": ["upper_body"]})
    if any(a in ("glutes",) for a in focus_areas) and "legs" not in focus_areas:
        alternatives.append({"label": "Expand focus area to Legs", "focus_mode": "focused_only", "focus_area": ["legs"]})
    return alternatives


def _adapt_existing_slots_for_focused_only(q, eff, level, lib, t, goals, target_tags, focus_areas):
    """Preserve existing session structure, non-strength main items, slot count, and approved doses.

    Replaces only eligible existing main strength slots with dose-compatible safe focus-matching exercises.
    Never adds sets, days, minutes, or duplicate IDs within a session.
    """
    area_labels = ", ".join(a.replace("_", " ") for a in focus_areas)
    alternatives = _build_focused_only_alternatives(focus_areas)

    if not target_tags:
        return False, [
            "Focused-only mode requires at least one specific target body area (No preference has no focus tags)."
        ], [
            {"label": "Switch to General full-body mode", "focus_mode": "general"},
            {"label": "Switch to Balanced full-body with focus priority", "focus_mode": "balanced"},
        ]

    safe_focus_pool = [
        c for c in lib.values()
        if c["category"] == "strength"
        and "main" in c["roles"]
        and lt.mode_for(c, eff)
        and tt.suits_level(c, level)
        and tt.is_focus_match(c, target_tags)
    ]
    safe_focus_pool.sort(
        key=lambda c: (-tt.goal_candidate_score(c, goals=goals, target_tags=target_tags, focus_mode="focused_only"), c["id"])
    )

    if len(safe_focus_pool) < tt.MIN_FOCUSED_MAIN_PER_SESSION:
        reasons = [
            f"Only {len(safe_focus_pool)} safe main exercise(s) for {area_labels} are available after applying your "
            f"safety, equipment, and {LEVEL_NAME[level]} level filters (minimum {tt.MIN_FOCUSED_MAIN_PER_SESSION} required per session)."
        ]
        if eff.get("avoid"):
            reasons.append("Active injury/pain filters restrict exercises loading: " + ", ".join(lt.label(a) for a in sorted(eff["avoid"])) + ".")
        if eff.get("no_floor"):
            reasons.append("No-floor / 65+ safety settings exclude floor-based movements.")
        if eff.get("pregnant_after_t1"):
            reasons.append("Second/third-trimester pregnancy safety rules exclude supine/prone exercises.")
        return False, reasons, alternatives

    for day in q["days"]:
        used = {i["id"] for i in day["items"]}
        for idx, it in enumerate(day["items"]):
            cur = lib[it["id"]]
            if cur["category"] != "strength":
                continue
            if tt.is_focus_match(cur, target_tags):
                continue

            replacement = None
            rep_dose = None
            for cand in safe_focus_pool:
                if cand["id"] in used:
                    continue
                conv = tt.dose_compatible(cur, it["dose"], cand, level, t)
                if conv is not None:
                    replacement = cand
                    rep_dose = conv
                    break

            if replacement is not None and rep_dose is not None:
                used.discard(cur["id"])
                used.add(replacement["id"])
                day["items"][idx] = {
                    "id": replacement["id"],
                    "dose": rep_dose,
                    "option": None,
                    "note": it.get("note"),
                }

    return True, [], alternatives


def _verify_focused_only_post_trim(q, lib, target_tags, focus_areas, level, eff):
    """Recheck >= 3 unique safe main exercises and >= 80% focus-matching main strength moves AFTER time trimming."""
    area_labels = ", ".join(a.replace("_", " ") for a in focus_areas)
    alternatives = _build_focused_only_alternatives(focus_areas)

    for day in q["days"]:
        main_items = [i for i in day["items"] if "main" in lib[i["id"]]["roles"]]
        unique_main_ids = {i["id"] for i in main_items}
        if len(unique_main_ids) < tt.MIN_FOCUSED_MAIN_PER_SESSION:
            reasons = [
                f"Session '{day['name']}' has only {len(unique_main_ids)} unique safe main exercise(s) for {area_labels} "
                f"within your session time and {LEVEL_NAME[level]} safety limits (minimum {tt.MIN_FOCUSED_MAIN_PER_SESSION} required)."
            ]
            if eff.get("avoid"):
                reasons.append("Active injury/pain filters restrict exercises loading: " + ", ".join(lt.label(a) for a in sorted(eff["avoid"])) + ".")
            return False, reasons, alternatives

        strength_items = [i for i in day["items"] if lib[i["id"]]["category"] == "strength"]
        if not strength_items:
            return False, [
                f"Session '{day['name']}' has no eligible strength exercises for {area_labels} after safety and time checks."
            ], alternatives

        matches = sum(1 for i in strength_items if tt.is_focus_match(lib[i["id"]], target_tags))
        ratio = matches / len(strength_items)
        if ratio < tt.MIN_FOCUSED_MATCH_RATIO:
            reasons = [
                f"Session '{day['name']}' achieved {matches}/{len(strength_items)} ({ratio:.0%}) focus-matching strength moves "
                f"for {area_labels}, below the required 80% threshold without adding duplicates or off-focus fillers."
            ]
            if eff.get("avoid"):
                reasons.append("Active injury/pain filters restrict exercises loading: " + ", ".join(lt.label(a) for a in sorted(eff["avoid"])) + ".")
            return False, reasons, alternatives

    return True, [], []


# ---------------------------------------------------------------- main picker

def pick(u, data, plans, lib, t, *, release_mode=True, today=None, _skip_balanced_compare=False):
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

    goals = list(u.get("goals") or [])
    has_shape = "shape_area" in goals
    focus_areas = normalize_focus_areas(u.get("focus_area")) or [] if has_shape else []
    focus_mode = (u.get("focus_mode") or "balanced") if has_shape else "general"
    target_tags = tt.resolve_focus_tags(focus_areas) if has_shape else set()

    family = "older" if age >= 65 else "std"
    design = f"{family}-{u['days']}"
    level, why = starting_level(u, age)
    plan = plans[f"{design}-{LEVEL_NAME[level].lower()}"]
    prof = build_profile(u, age, today)
    eff = tt.effective_profile(plan, prof)

    # 1. Apply all existing safety filters & swaps first
    q, swaps, dropped, added = tt.apply_profile(
        plan, prof, lib, goals=goals, target_tags=target_tags, focus_mode=focus_mode
    )

    notes = []
    # 2. Apply goal / focus adaptation ONLY among exercises passing lt.mode_for(e, eff) and suits_level(e, level)
    if focus_mode == "focused_only":
        ok, reasons, alternatives = _adapt_existing_slots_for_focused_only(
            q, eff, level, lib, t, goals, target_tags, focus_areas
        )
        if not ok:
            return dict(
                status="focus_unavailable",
                age=age,
                plan_id=plan["id"],
                level=level,
                profile=prof,
                focus_area=focus_areas,
                focus_mode=focus_mode,
                reasons=reasons,
                alternatives=alternatives,
                message=reasons[0],
            )
    else:
        _refine_slots_for_goals(q, eff, level, lib, t, goals, target_tags, focus_mode)

    blocked = unapproved_ids(q, lib)
    if release_mode and blocked:
        return dict(status="content_not_approved", age=age, plan_id=plan["id"], level=level,
                    profile=prof, blocked_exercise_ids=blocked,
                    message="Personalized workout content is unavailable until every exercise is professionally reviewed and approved.")
    development_only = bool(blocked)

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
    q, log, fits, longest = tt.trim_plan(
        q, minutes, data, lib, t, profile=eff, target_tags=target_tags, focus_mode=focus_mode
    )
    swaps += log.get("block_swaps", [])
    dropped += log.get("block_dropped", [])
    if not fits:
        return dict(status="time_fit_review_required", age=age, plan_id=plan["id"], level=level,
                    minutes=minutes, longest=longest, trim=log,
                    message="No workout was released because the requested session length could not be met.")

    # 3. Post-trim verification for focused_only and post-trim comparison for balanced mode
    if focus_mode == "focused_only":
        ok_post, reasons_post, alternatives_post = _verify_focused_only_post_trim(
            q, lib, target_tags, focus_areas, level, eff
        )
        if not ok_post:
            return dict(
                status="focus_unavailable",
                age=age,
                plan_id=plan["id"],
                level=level,
                profile=prof,
                focus_area=focus_areas,
                focus_mode=focus_mode,
                reasons=reasons_post,
                alternatives=alternatives_post,
                message=reasons_post[0],
            )
    elif focus_mode == "balanced" and target_tags and not _skip_balanced_compare:
        u_gen = dict(u, focus_mode="general")
        gen_res = pick(u_gen, data, plans, lib, t, release_mode=release_mode, today=today, _skip_balanced_compare=True)
        gen_count = _count_focus_main(gen_res["q"]["days"], lib, target_tags) if gen_res.get("status") == "plan" else 0
        increased = _enforce_balanced_increase(q, eff, level, lib, t, goals, target_tags, gen_count)
        if not increased:
            notes.append("Balanced focus priority: safety, equipment, or existing slot limits prevented adding extra "
                         "focus-area exercises beyond your general full-body plan.")

    cut = 1 - total_sets(q) / before_sets if before_sets else 0
    if cut > HEAVY_TRIM and level != "g":
        notes.append(f"Fitting {minutes}-minute sessions removed {cut:.0%} of the week's sets. Suggest "
                     f"{LEVEL_NAME[step(level, -1)]} level or more days for a fuller plan.")

    # Final safety backstop: never hand back a plan with a move these answers rule out.
    disallowed = [lib[i["id"]]["name"] for d in q["days"] for i in d["items"] if not lt.mode_for(lib[i["id"]], eff)]
    disallowed += [lib[e]["name"] for blk in q["blocks"].values() for e, _ in blk if not lt.mode_for(lib[e], eff)]
    if disallowed:
        return result("safety_review_required",
                      "No workout was released: a move that isn't safe for these answers was still in the plan.",
                      age=age, plan_id=plan["id"], level=level, disallowed=sorted(set(disallowed)))

    coverage = tt.coverage_report(q["days"], eff, lib, level=level)
    paused = sorted(coverage["paused"])
    limited = coverage["limited"]
    cov = coverage["coverage"]
    short = [] if focus_mode == "focused_only" else sorted(coverage["unresolved"])
    if short:
        labels = ", ".join(lt.label(a) for a in short)
        return dict(status="coverage_review_required", age=age, plan_id=plan["id"], level=level,
                    profile=prof, coverage=coverage,
                    message=f"The {labels} fell below 2 days a week although a safe exercise exists. "
                            "No plan was released until this is reviewed.")

    days_list = ", ".join(d for d in plan["design"]["schedule"])
    when = f"{u['preferred_time']} " if u.get("preferred_time") else ""
    notes.append(f"Reminders: {when}on {days_list}.")
    hurt = " and ".join(lt.label(a) for a in u["injury_areas"])
    if focus_mode != "focused_only":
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
                why_lim = f"at your level, every other exercise for it also loads your {because}"
            elif info["cause"] == "equipment":
                options = ", or ".join(" and ".join(ITEM_NAMES.get(i, i) for i in s) for s in info["needs"])
                why_lim = (f"the exercises for it at your level need {options}. If you have one, tick it in "
                           "Where and when")
            else:
                why_lim = "the other exercises for it are above Gentle; they're added when you move up a level"
            notes.append(f"Work for the {lt.label(area)} {how}: {why_lim}.")
    if prof.get("quiet") or prof.get("no_outdoor"):
        where = "indoors and quiet" if prof.get("quiet") else "indoors"
        notes.append(f"Your plan stays {where}: no jumping, and cardio you can do in your room.")
    if u.get("mostly_sitting"):
        notes.append("Mostly sitting: short movement breaks every day, rest days included.")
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
    if "boring" in (u.get("quit_reasons") or []):
        notes.append("Quit before because it was boring: exercise rotation (not built yet).")

    return dict(status="plan", age=age, plan_id=plan["id"], level=level, why=why, profile=prof, q=q,
                goals=goals, focus_area=focus_areas, focus_mode=focus_mode if has_shape else None,
                swaps=swaps, dropped=dropped, added=added, trim=log, minutes=minutes, fits=fits, longest=longest,
                disallowed=disallowed, short=short, paused=paused, limited=limited, development_only=development_only,
                groups=sum(1 for n in cov.values() if n >= 2),
                notes=notes)