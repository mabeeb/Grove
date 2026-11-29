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
    5. Goal & focus     goal-based slot refinement and balanced/focused_only adaptation
    6. Teen rule        under 18, "max" sets become fixed reps
    7. Time             trimmed to the user's minutes (10 if "no time" was a quit reason)
"""

import copy
import importlib.util
import itertools
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("template_tools", HERE / "template_tools.py")
tt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tt)
lt = tt.lt
_wp_spec = importlib.util.spec_from_file_location("weekly_progression", HERE.parent / "Decision Model" / "weekly_progression.py")
wp = importlib.util.module_from_spec(_wp_spec)
_wp_spec.loader.exec_module(wp)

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
VALID_FOCUS_MODES = {"general", "balanced", "focused", "focused_only"}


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
    """The level the person chose ("How hard do you want to start?"), limited only by safety.

    Owner decision, 21 Nov 2026 (replaces "the lowest of activity, experience, intensity and the
    stairs check"): experienced people must get the level they pick, so activity level, experience
    and quit reasons no longer lower or raise it. These safety limits still apply, pending the
    trainer's review: the stairs check, pregnancy or after birth with little exercise before,
    a red flag cleared by a doctor, an ongoing condition or medication, and age 65+.
    (A "beginner guard" for inactive beginners choosing Challenging was removed the same day,
    owner decision.)
    """
    chosen = INTENSITY[u["start_intensity"]]
    level = chosen
    why = [f"starts at {LEVEL_NAME[level]}: the level you chose"]

    def lower_to(new_level, reason):
        nonlocal level
        if ORDER.index(new_level) < ORDER.index(level):
            level = new_level
            why.append(reason)

    if not u["stairs_ok"]:
        lower_to("g", "can't climb two flights of stairs without a rest yet: Gentle, to build up safely")
    preg = u.get("pregnancy") or u.get("after_birth")
    if preg and preg.get("before") not in ACTIVE_BEFORE_PREGNANCY:
        lower_to("g", "little exercise before pregnancy, so Gentle and build up")
    if u["red_flags"] and u["cleared_by_doctor"]:
        lower_to("g", "cleared by a doctor after a red flag, so Gentle")
    if u["other_condition"]:
        lower_to(step(level, -1), "ongoing condition or medication: one level gentler")
    if age >= 65:
        lower_to("m", "age 65+: Moderate at most")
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
    for name in ("cleared_by_doctor", "other_condition", "floor_ok",
                 "one_leg_ok", "stairs_ok", "quiet"):
        required(name, is_bool)
    # "Unwell right now" left sign-up on 29 Nov 2026 (owner decision): the saved answer was never
    # cleared, and the daily check-in asks it fresh. Older saved answers may still have it.
    if_present("sick_today", is_bool)
    required("injury_areas", lambda v: is_list_of(v, body_areas))
    # Not asked since 29 Nov 2026 (owner decision): since 21 Nov it no longer changes the level. Older
    # saved answers may still have it, so a value that is there must still be a valid one.
    if_present("activity", lambda v: is_word(v, ACTIVITY))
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

    # Flexibility answers (owner decisions, 21 Nov 2026), all optional.
    if_present("training_days", lambda v: isinstance(v, list) and len(v) == u.get("days")
               and all(isinstance(x, str) and x in tt.DAY_ORDER for x in v) and len(set(v)) == len(v))
    if_present("minutes_by_day", lambda v: isinstance(v, dict) and all(
        k in tt.DAY_ORDER and type(m) is int and m in tt.MINUTE_CHOICES for k, m in v.items())
        and (not isinstance(u.get("training_days"), list) or set(v) <= set(u["training_days"])))
    if_present("session_style", lambda v: is_word(v, {"standard", "circuit"}))

    if_present("sleep_hours", lambda v: is_word(v, {"<6", "6-8", ">8"}))
    if_present("sleep_quality", lambda v: is_word(v, {"poor", "ok", "good"}))
    if_present("preferred_time", lambda v: is_word(v, {"morning", "afternoon", "evening"}))
    if_present("mostly_sitting", is_bool)

    return sorted(missing), sorted(invalid)


# ---------------------------------------------------------------- goal & focus selection helpers

DIFFICULTY_RANK = {"beginner": 0, "intermediate": 1, "advanced": 2}


def _not_easier(cand, cur, level):
    """At Moderate and Challenging, a goal or focus swap must not make the plan easier: the new move
    is at least as hard as the one it replaces. (21 Nov 2026: Challenging plans were getting beginner
    moves through focus swaps.) Gentle keeps its own rule: beginner moves only (tt.suits_level)."""
    if level == "g":
        return True
    return DIFFICULTY_RANK.get(cand["difficulty"], 0) >= DIFFICULTY_RANK.get(cur["difficulty"], 0)


CHALLENGING_MAX_STEPS = 2  # how many family ranks harder than the template's pick, at most


def _use_harder_versions(q, eff, level, lib, t, extra_steps=0):
    """Challenging (owner decision, 21 Nov 2026): "the Challenging workouts are nothing challenging".
    Each strength move becomes the hardest version in its movement family (the library's `family`
    and `rank`, the same ladder "Make it harder" uses), at most CHALLENGING_MAX_STEPS ranks above the
    template's pick. Only versions these answers allow (lt.mode_for), only with a dose that converts
    without adding sets, and only if every muscle group keeps its 2 days. Pending the trainer's review."""
    if level == "c":
        max_steps = CHALLENGING_MAX_STEPS + extra_steps
    elif level == "m" and extra_steps:
        max_steps = extra_steps  # a Moderate person on "harder" steps (sets can't grow any more)
    else:
        return []
    families = {}
    for e in lib.values():
        if e["category"] == "strength" and e.get("family"):
            families.setdefault(e["family"], []).append(e)
    base_cov = tt.coverage(q["days"], lib)
    changes = []
    for day in q["days"]:
        used = {i["id"] for i in day["items"]}
        for idx, it in enumerate(day["items"]):
            cur = lib[it["id"]]
            if cur["category"] != "strength" or not cur.get("family"):
                continue
            options = sorted((c for c in families.get(cur["family"], [])
                              if cur["rank"] < c["rank"] <= cur["rank"] + max_steps
                              and c["id"] not in used and lt.mode_for(c, eff)),
                             key=lambda c: -c["rank"])
            for c in options:
                dose = tt.dose_compatible(cur, it["dose"], c, level, t)
                if dose is None:
                    continue
                old = day["items"][idx]
                day["items"][idx] = {"id": c["id"], "dose": dose, "option": None, "note": it.get("note")}
                new_cov = tt.coverage(q["days"], lib)
                if all(new_cov[a] >= min(2, base_cov[a]) for a in base_cov):
                    used.discard(cur["id"])
                    used.add(c["id"])
                    changes.append((day["name"], cur["name"], c["name"]))
                    break
                day["items"][idx] = old
    return changes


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
                if not _not_easier(c, cur, level):
                    continue  # a goal swap never makes a Moderate or Challenging plan easier
                conv_dose = tt.dose_compatible(cur, it["dose"], c, level, t)
                if conv_dose is None:
                    continue
                # A goal swap never makes the move take longer (one-side-at-a-time moves take twice as
                # long): with each level's minimum sets (21 Nov 2026), that extra time can stop the
                # week from fitting the person's minutes.
                if tt.item_seconds(c, conv_dose, level, t) > tt.item_seconds(cur, it["dose"], level, t):
                    continue
                if c["category"] == "strength" and allowed_groups and c["group"] not in allowed_groups:
                    continue
                if cur["category"] == "strength" and c["category"] == "strength":
                    shared = bool(tt.worked(c) & tt.worked(cur)) or (c["group"] == cur["group"])
                    # "Balanced" (owner decision, 21 Nov 2026): the plan stays fully balanced, so a
                    # focus move may only replace a move that trains the same muscles. (Before, a
                    # focus move could replace any move, which tilted "Balanced" to ~50% focus.)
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


def _compute_focus_share(days, lib, target_tags):
    """Return the weekly fraction (0.0 to 1.0) of main strength moves matching target_tags."""
    if not target_tags:
        return None
    strength_items = [i for d in days for i in d["items"] if lib[i["id"]]["category"] == "strength"]
    if not strength_items:
        return 0.0
    hits = sum(1 for i in strength_items if tt.is_focus_match(lib[i["id"]], target_tags))
    return round(hits / len(strength_items), 2)


_GOAL_VARIANTS_CACHE = {"path": None, "mtime_ns": None, "doc": None}


def _load_default_goal_variants():
    path = tt.GOAL_VARIANTS
    if not path.exists():
        return None
    mtime_ns = path.stat().st_mtime_ns
    if _GOAL_VARIANTS_CACHE["path"] == path and _GOAL_VARIANTS_CACHE["mtime_ns"] == mtime_ns:
        return _GOAL_VARIANTS_CACHE["doc"]
    doc = tt.load_goal_variants(path)
    _GOAL_VARIANTS_CACHE.update(path=path, mtime_ns=mtime_ns, doc=doc)
    return doc


def _select_goal_variant(design, goals, focus_areas, focus_mode, variant_doc, release_mode):
    """Return (variant_name, matching_records, review_status) when a goal-shaped template applies."""
    if not variant_doc:
        return None, [], None
    if "shape_area" not in goals or focus_mode not in ("balanced", "focused"):
        return None, [], None
    if "no_preference" in focus_areas or not any(a in ("glutes", "legs") for a in focus_areas):
        return None, [], None

    variant_name = "glutes_legs"
    if isinstance(variant_doc, dict) and "variants" in variant_doc:
        review_status = variant_doc.get("review")
        if release_mode and review_status != "approved":
            return None, [], review_status
        records = variant_doc.get("variants") or []
    elif isinstance(variant_doc, list):
        review_status = "approved"
        records = variant_doc
    else:
        return None, [], None

    matching = [
        r for r in records
        if isinstance(r, dict) and r.get("design") == design and r.get("variant") == variant_name
    ]
    if not matching:
        return None, [], review_status
    return variant_name, matching, review_status


def _build_focused_alternatives(focus_areas):
    alternatives = [
        {"label": "Switch to Balanced full-body with focus priority", "focus_mode": "balanced"},
        {"label": "Switch to General full-body plan", "focus_mode": "general"},
    ]
    if any(a in ("arms", "chest") for a in focus_areas) and "upper_body" not in focus_areas:
        alternatives.append({"label": "Expand focus area to Upper body", "focus_mode": "focused", "focus_area": ["upper_body"]})
    if any(a in ("glutes",) for a in focus_areas) and "legs" not in focus_areas:
        alternatives.append({"label": "Expand focus area to Legs", "focus_mode": "focused", "focus_area": ["legs"]})
    return alternatives


def _adapt_slots_for_focused(q, eff, level, lib, t, goals, target_tags, focus_areas):
    """Option A ("Focused" with a small whole-body base):

    Raises the share of safe, dose-compatible focus-matching strength moves while keeping every
    uninjured/available muscle group at or above `tt.FOCUSED_BASE_DAYS` (2 days/week).
    """
    area_labels = ", ".join(a.replace("_", " ") for a in focus_areas)
    alternatives = _build_focused_alternatives(focus_areas)

    if not target_tags:
        return False, [
            "Focused mode requires at least one specific target body area (No preference has no focus tags)."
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

    if not safe_focus_pool:
        reasons = [
            f"No safe main strength exercises for {area_labels} are available after applying your "
            f"safety, equipment, and {LEVEL_NAME[level]} level filters."
        ]
        if eff.get("avoid"):
            reasons.append("Active injury/pain filters restrict exercises loading: " + ", ".join(lt.label(a) for a in sorted(eff["avoid"])) + ".")
        if eff.get("no_floor"):
            reasons.append("No-floor / 65+ safety settings exclude floor-based movements.")
        if eff.get("pregnant_after_t1"):
            reasons.append("Second/third-trimester pregnancy safety rules exclude supine/prone exercises.")
        return False, reasons, alternatives

    base_cov = tt.coverage(q["days"], lib)
    for _pass in range(2):
        changed = False
        weekly_counts = Counter(i["id"] for d in q["days"] for i in d["items"])
        for day in q["days"]:
            used = {i["id"] for i in day["items"]}
            for idx, it in enumerate(day["items"]):
                cur = lib[it["id"]]
                if cur["category"] != "strength" or tt.is_focus_match(cur, target_tags):
                    continue

                cur_cov = tt.coverage(q["days"], lib)
                tight_areas = {a for a, n in cur_cov.items() if n <= tt.FOCUSED_BASE_DAYS}

                candidates = []
                for cand in safe_focus_pool:
                    if cand["id"] in used:
                        continue
                    conv = tt.dose_compatible(cur, it["dose"], cand, level, t)
                    if conv is None:
                        continue
                    old_item = day["items"][idx]
                    day["items"][idx] = {"id": cand["id"], "dose": conv, "option": None, "note": it.get("note")}
                    new_cov = tt.coverage(q["days"], lib)
                    day["items"][idx] = old_item
                    if not all(new_cov[a] >= min(tt.FOCUSED_BASE_DAYS, base_cov[a]) for a in base_cov):
                        continue
                    helps_tight = len(tt.worked(cand) & tight_areas)
                    sc = tt.goal_candidate_score(cand, goals=goals, target_tags=target_tags, focus_mode="focused")
                    # Prefer a focus move at least as hard as the one replaced, then the hardest one.
                    rank_key = (helps_tight, _not_easier(cand, cur, level),
                                DIFFICULTY_RANK.get(cand["difficulty"], 0) if level != "g" else 0,
                                -weekly_counts[cand["id"]], sc, cand["id"])
                    candidates.append((rank_key, cand, conv))

                if candidates:
                    _, best_c, best_dose = max(candidates, key=lambda x: x[0])
                    used.discard(cur["id"])
                    used.add(best_c["id"])
                    weekly_counts[cur["id"]] -= 1
                    weekly_counts[best_c["id"]] += 1
                    day["items"][idx] = {
                        "id": best_c["id"],
                        "dose": best_dose,
                        "option": None,
                        "note": it.get("note"),
                    }
                    changed = True
        if not changed:
            break

    return True, [], alternatives


def _refine_focused_post_trim(q, eff, level, lib, t, goals, target_tags, minutes):
    # minutes: one limit for every day, or a list with one limit per day (minutes_by_day).
    """Post-trim pass for focused mode: convert any remaining surplus non-focus strength slots
    without exceeding session minutes or dropping any muscle group below `tt.FOCUSED_BASE_DAYS`."""
    if not target_tags:
        return
    safe_focus_pool = [
        c for c in lib.values()
        if c["category"] == "strength"
        and "main" in c["roles"]
        and lt.mode_for(c, eff)
        and tt.suits_level(c, level)
        and tt.is_focus_match(c, target_tags)
    ]
    if not safe_focus_pool:
        return

    base_cov = tt.coverage(q["days"], lib)
    weekly_counts = Counter(i["id"] for d in q["days"] for i in d["items"])
    for k, day in enumerate(q["days"]):
        used = {i["id"] for i in day["items"]}
        limit = minutes[k] if isinstance(minutes, list) else minutes
        for idx, it in enumerate(day["items"]):
            cur = lib[it["id"]]
            if cur["category"] != "strength" or tt.is_focus_match(cur, target_tags):
                continue
            before = tt.session_minutes(q, day, lib, t)
            candidates = []
            for cand in safe_focus_pool:
                if cand["id"] in used:
                    continue
                conv = tt.dose_compatible(cur, it["dose"], cand, level, t)
                if conv is None:
                    continue
                old_item = day["items"][idx]
                day["items"][idx] = {"id": cand["id"], "dose": conv, "option": None, "note": it.get("note")}
                new_cov = tt.coverage(q["days"], lib)
                # Never past the day's limit; a session already in its extra minutes may not grow.
                fits_time = tt.session_minutes(q, day, lib, t) <= max(limit, before)
                day["items"][idx] = old_item
                if fits_time and all(new_cov[a] >= min(tt.FOCUSED_BASE_DAYS, base_cov[a]) for a in base_cov):
                    sc = tt.goal_candidate_score(cand, goals=goals, target_tags=target_tags, focus_mode="focused")
                    candidates.append(((_not_easier(cand, cur, level),
                                        DIFFICULTY_RANK.get(cand["difficulty"], 0) if level != "g" else 0,
                                        -weekly_counts[cand["id"]], sc, cand["id"]), cand, conv))
            if candidates:
                _, best_c, best_dose = max(candidates, key=lambda x: x[0])
                used.discard(cur["id"])
                used.add(best_c["id"])
                weekly_counts[cur["id"]] -= 1
                weekly_counts[best_c["id"]] += 1
                day["items"][idx] = {
                    "id": best_c["id"],
                    "dose": best_dose,
                    "option": None,
                    "note": it.get("note"),
                }


# ---------------------------------------------------------------- flexibility helpers (21 Nov 2026)

REGION_OF_AREA = {"neck": "upper", "shoulders": "upper", "upper_back": "upper", "chest": "upper",
                  "arms_elbows": "upper", "wrists": "upper", "core": "core", "lower_back": "core",
                  "hips": "lower", "glutes": "lower", "thighs": "lower", "knees": "lower",
                  "calves_shins": "lower", "ankles_feet": "lower"}
REGION_NAME = {"upper": "upper body", "lower": "lower body", "core": "core"}


def region_of(e):
    """upper, lower or core: the body region of a move's first main area."""
    return REGION_OF_AREA.get((e.get("primary") or [None])[0])


def _main_areas(day, lib):
    return {a for i in day["items"] if lib[i["id"]]["category"] == "strength" for a in lib[i["id"]]["primary"]}


def back_to_back(days, schedule, lib):
    """Sessions on consecutive days (Sunday to Monday counts too) and the muscle groups both work."""
    order = sorted(range(len(days)), key=lambda k: tt.DAY_ORDER.index(schedule[k]))
    pairs = []
    for a, b in zip(order, order[1:] + order[:1]):
        if a != b and (tt.DAY_ORDER.index(schedule[b]) - tt.DAY_ORDER.index(schedule[a])) % 7 == 1:
            shared = _main_areas(days[a], lib) & _main_areas(days[b], lib)
            if shared:
                pairs.append((schedule[a], schedule[b], sorted(shared)))
    return pairs


def back_to_back_note(pairs):
    if not pairs:
        return None
    parts = [f"{a} and {b} both work your {', '.join(lt.label(x) for x in shared)}" for a, b, shared in pairs]
    return ("Back-to-back days: " + "; ".join(parts) + ". Muscles recover better with a day between, so if "
            "they still feel sore, go lighter that day or move the session to a rest day.")


def assign_days(days, chosen, lib):
    """The weekday for each session when the person picks their own training days: the order with
    the fewest muscle groups worked on back-to-back days. Ties keep the template's session order."""
    chosen = sorted(chosen, key=tt.DAY_ORDER.index)
    best = None
    for perm in itertools.permutations(range(len(days))):
        schedule = [None] * len(days)
        for k, s in enumerate(perm):
            schedule[s] = chosen[k]
        cost = sum(len(shared) for _, _, shared in back_to_back(days, schedule, lib))
        if best is None or cost < best[0]:
            best = (cost, schedule)
    return best[1]


def move_sessions(r, moves, lib, today=None):
    """This week only: move sessions to rest days, e.g. [{"from": "Mon", "to": "Tue"}]. A session
    only goes to a rest day (never two sessions on one day), and not to a day of this week that has
    already passed (today is fine). Returns the plan with the new days, or an invalid_input result."""
    if r.get("status") != "plan" or not moves:
        return r
    if not isinstance(moves, list):
        return result("invalid_input", "moved_sessions must be a list of {from, to} days")
    r = copy.deepcopy(r)
    original = list(r["q"]["design"]["schedule"])
    schedule = list(original)
    first_day = today.weekday() if today else 0  # DAY_ORDER starts on Monday, like date.weekday()
    done = []
    for mv in moves:
        src, dst = (mv.get("from"), mv.get("to")) if isinstance(mv, dict) else (None, None)
        if src not in schedule:
            return result("invalid_input", f"There's no session on {src} to move.")
        if dst not in tt.DAY_ORDER:
            return result("invalid_input", "A session moves to a weekday: Mon to Sun.")
        if dst in schedule:
            return result("invalid_input", f"{dst} already has a session: a session moves to a rest day.")
        if tt.DAY_ORDER.index(dst) < first_day:
            return result("invalid_input", f"{dst} has already passed this week.")
        schedule[schedule.index(src)] = dst
        done.append(f"{src}'s session to {dst}")
    r["q"]["design"]["schedule"] = schedule
    r["schedule"] = schedule
    renamed = dict(zip(original, schedule))  # each session keeps its own minutes
    for key in ("day_minutes", "extra_minutes"):
        if isinstance(r.get(key), dict):
            r[key] = {renamed.get(wd, wd): m for wd, m in r[key].items()}
    r["moved_sessions"] = moves
    r["notes"].insert(0, "This week only: " + "; ".join(done) + ".")
    note = back_to_back_note(back_to_back(r["q"]["days"], schedule, lib))
    if note:
        r["notes"].insert(1, note)
    return r


def _own_adjustments_note(prog, q, lib):
    moves = {k for k in (prog.get("moves") or {}) if any(i["id"] == k for d in q["days"] for i in d["items"])}
    regions = prog.get("regions") or {}
    parts = []
    if moves:
        parts.append(f"{len(moves)} {'move' if len(moves) == 1 else 'moves'} you rated")
    for region, offset in regions.items():
        parts.append(f"your {REGION_NAME[region]} ({'one set more' if offset > 0 else str(-offset) + ' set' + ('s' if offset < -1 else '') + ' fewer'})")
    if parts:
        return "Your own ratings adjust " + " and ".join(parts) + ", on top of this week's progression."
    return None


def _set_floor(level, prog, easier_week, hold, relaxed):
    """The fewest sets trimming may leave on a move: the level's minimum, or this week's progression
    target (one fewer in an easier week) unless this is the relaxed last retry."""
    lo = tt.LEVEL_SETS[level][0]
    if not prog or relaxed:
        return lo
    target = prog["sets"] - (1 if easier_week else 0)
    return max(lo, target) if not hold else max(lo, prog["sets"])


def max_sets_that_fit(u, data, plans, lib, t, level, *, release_mode=True, today=None, limit=20):
    """The most sets per main exercise at this level that fit the person's session length (with the
    extra minutes) while every muscle group keeps its days; 0 if not even the level's minimum fits, or
    if their safety limits keep them below this level. Used by the weekly progression (21 Nov 2026)."""
    lo, hi = tt.LEVEL_SETS[level]
    best = 0
    for n in range(lo, (hi or limit) + 1):
        r = pick(u, data, plans, lib, t, release_mode=release_mode, today=today, _suggest_fixes=False,
                 progression={"level": level, "step": 1, "sets": n, "harder": 0}, _hold_sets=True)
        if r.get("status") != "plan" or r.get("level") != level:
            break
        best = n
    return best


# ---------------------------------------------------------------- main picker

def pick(u, data, plans, lib, t, *, release_mode=True, today=None, progression=None, easier_week=False,
         goal_variants=None, _skip_balanced_compare=False, _suggest_fixes=True, _extras=2,
         _ignore_no_time=False, _hold_sets=False, _relaxed=False):
    """progression: the person's weekly progression record (weekly_progression), so the plan is the
    plan for that week: its level, target sets and harder steps (21 Nov 2026). Without it, the plan is
    the starting plan. easier_week: this week is an easier (every 4th) week.

    _extras (internal): 2 = all personalisation; 1 = no goal or focus swaps; 0 = also no harder
    versions. When the personalised week doesn't fit the minutes, pick() retries with fewer extras
    before giving up (21 Nov 2026), and says what it left out. _hold_sets: trimming may not cut the
    progression's sets (used by max_sets_that_fit). _relaxed: a last retry that may cut them."""
    if type(release_mode) is not bool:
        return result("invalid_input", "release_mode must be a boolean")
    if type(today) is not date:
        return result("invalid_input", "today must be the user's current local calendar date")
    full_lib = lib
    if release_mode:
        # Draft moves (review "draft", added 21 Nov 2026) wait for the trainer: in release mode the
        # engine never even sees them, so no swap or focus step can pick one for a real user.
        lib = {k: e for k, e in lib.items() if e.get("review") == "approved"}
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
    raw_focus_mode = (u.get("focus_mode") or "balanced") if has_shape else "general"
    focus_mode = "focused" if raw_focus_mode == "focused_only" else raw_focus_mode
    target_tags = tt.resolve_focus_tags(focus_areas) if has_shape else set()

    family = "older" if age >= 65 else "std"
    design = f"{family}-{u['days']}"
    level, why = starting_level(u, age)
    prog = None
    if progression is not None or easier_week:
        try:
            prog = wp._normalise(progression if progression is not None else wp.initial_state(level))
            if not isinstance(prog, dict) or prog.get("level") not in wp.LEVELS:
                raise ValueError("progression.level must be g, m or c")
            wp._validate_state(dict(prog, weeks_on_step=prog.get("weeks_on_step", 0),
                                    counts=prog.get("counts") or {k: 0 for k in wp.COUNT_KEYS}))
        except ValueError as exc:
            return result("invalid_input", f"progression: {exc}")
        # The progression's level, but never above what these answers' safety limits allow.
        cap_level, cap_why = starting_level(dict(u, start_intensity="challenging"), age)
        level = prog["level"]
        why = [f"this week: {LEVEL_NAME[level]}, at least {prog['sets']} sets per main exercise"
               + (f", {prog['harder']} harder step{'s' if prog['harder'] > 1 else ''}" if prog["harder"] else "")
               + (" (an easier week)" if easier_week else "")]
        if ORDER.index(cap_level) < ORDER.index(level):
            level = cap_level
            lo, hi = tt.LEVEL_SETS[level]
            prog = dict(prog, level=level, sets=max(lo, prog["sets"] if hi is None else min(prog["sets"], hi)))
            why.append(f"your answers keep you at {LEVEL_NAME[level]} at most ("
                       + ("; ".join(cap_why[1:]) or "safety limits") + ")")
    base_plan = plans[f"{design}-{LEVEL_NAME[level].lower()}"]
    plan = base_plan
    gv_doc = None if goal_variants is False else (_load_default_goal_variants() if goal_variants is None else goal_variants)
    variant_name, variant_records, variant_review = (None, [], None)
    if _extras >= 2:
        variant_name, variant_records, variant_review = _select_goal_variant(
            design, goals, focus_areas, focus_mode, gv_doc, release_mode
        )
        if variant_name and variant_records:
            gv_problems = tt.check_goal_variant(
                variant_records, data, full_lib, timing=t, require_approved=release_mode
            )
            if gv_problems:
                return result("invalid_input", "goal_variants: " + "; ".join(gv_problems))
            plan = tt.apply_goal_variant(base_plan, variant_records, data=data)

    # The person's own training days (owner decision, 21 Nov 2026), else the template's.
    schedule = (assign_days(plan["days"], u["training_days"], lib) if u.get("training_days")
                else list(plan["design"]["schedule"]))
    minutes_by_day = u.get("minutes_by_day") or {}
    if set(minutes_by_day) - set(schedule):
        return result("invalid_answers", "Invalid answers: minutes_by_day (a day that isn't a training day).",
                      missing=[], invalid=["minutes_by_day"])
    prof = build_profile(u, age, today)
    eff = tt.effective_profile(plan, prof)

    # 1. Apply all existing safety filters & swaps first
    q, swaps, dropped, added = tt.apply_profile(
        plan, prof, lib, goals=goals, target_tags=target_tags, focus_mode=focus_mode
    )

    notes = []
    # 1b. Challenging uses the harder versions of moves (owner decision, 21 Nov 2026).
    harder = (_use_harder_versions(q, eff, level, lib, t, extra_steps=prog["harder"] if prog else 0)
              if _extras >= 1 else [])
    if harder:
        swaps += [(d, a, b) for d, a, b in harder]
        examples = "; ".join(f"{b} instead of {a}" for _, a, b in harder[:3])
        notes.append(f"{LEVEL_NAME[level]}: {len(harder)} moves use a harder version where your answers allow it ({examples}).")
    # 2. Apply goal / focus adaptation ONLY among exercises passing lt.mode_for(e, eff) and suits_level(e, level)
    if _extras < 2:
        pass  # a retry to fit the minutes: no goal or focus swaps
    elif focus_mode == "focused":
        ok, reasons, alternatives = _adapt_slots_for_focused(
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
    if development_only:
        notes.append("Local testing only: this plan includes moves still waiting for the trainer's review ("
                     + ", ".join(lib[b]["name"] for b in blocked) + ").")

    if age < 18:
        for d in q["days"]:
            for i in d["items"]:
                m = tt.REPS.match(i["dose"])
                if m and m[2] == "AMRAP":
                    i["dose"] = f"{m[1]}x{data['timing']['amrap_reps'][level]}"
        notes.append("Under 18: \"max\" sets are fixed reps, every set stops 2 reps short, and a parent or guardian "
                     "should know about the plan.")

    # Sets per exercise by level (owner decision, 21 Nov 2026): Moderate 2 to 6, Challenging 3 or more.
    tt.apply_level_sets(q, lib)
    if prog:
        for d in q["days"]:
            for i in d["items"]:
                cat = lib[i["id"]]["category"]
                if cat in ("strength", "balance") and not tt.MINS.match(i["dose"]):
                    i["dose"] = wp.progressed_dose(i["dose"], level, prog["step"], kind=cat, easier_week=easier_week,
                                                   sets=prog["sets"], harder=prog["harder"])
                    # The person's own ratings of single moves and body regions (21 Nov 2026).
                    adj = (prog.get("moves") or {}).get(i["id"], {})
                    more = adj.get("sets", 0) + ((prog.get("regions") or {}).get(region_of(lib[i["id"]]), 0)
                                                 if cat == "strength" else 0)
                    if more or adj.get("effort"):
                        i["dose"] = wp.adjusted_dose(i["dose"], level, more, adj.get("effort", 0))
        own = _own_adjustments_note(prog, q, lib)
        if own:
            notes.append(own)
    minutes = u["minutes"]
    if "no_time" in (u.get("quit_reasons") or []) and not _ignore_no_time:
        minutes = min(minutes, 10)
        why.append("quit before for lack of time: 10-minute sessions")
    day_minutes = [minutes_by_day.get(wd, minutes) for wd in schedule]
    style = u.get("session_style") or "standard"
    if style == "circuit" and level == "g":
        # Circuits (short rests) at Gentle stay for 10-minute sessions only, until the trainer decides.
        notes.append("Circuit style is used at Moderate and Challenging; Gentle sessions keep their usual rests "
                     "(10-minute sessions are always a circuit).")
    before_sets = total_sets(q)
    q, log, fits, longest = tt.trim_plan(
        q, minutes, data, lib, t, profile=eff, target_tags=target_tags, focus_mode=focus_mode,
        min_sets=_set_floor(level, prog, easier_week, _hold_sets, _relaxed), extra=tt.EXTRA_MINUTES,
        day_minutes=day_minutes if minutes_by_day else None, circuit_style=(style == "circuit" and level != "g"),
    )
    q["design"] = dict(q["design"], schedule=schedule)
    swaps += log.get("block_swaps", [])
    dropped += log.get("block_dropped", [])
    if not fits and minutes < u["minutes"] and _extras == 2:
        # "Quit before for lack of time" shortens sessions to 10 minutes, but the person chose longer ones:
        # if the level's sets don't fit 10 minutes, use the minutes they chose (21 Nov 2026).
        retry = pick(u, data, plans, full_lib, t, release_mode=release_mode, today=today, progression=progression, easier_week=easier_week, goal_variants=goal_variants, _hold_sets=_hold_sets, _relaxed=_relaxed, _suggest_fixes=_suggest_fixes, _ignore_no_time=True)
        if retry.get("status") == "plan":
            retry["notes"].insert(0, f"You stopped before for lack of time, but {LEVEL_NAME[level]}'s sets don't fit "
                                     f"10-minute sessions, so your plan uses the {u['minutes']} minutes you chose.")
        return retry
    if not fits and _extras > 0:
        # Retry with fewer optional extras before giving up, and say what was left out.
        retry = pick(u, data, plans, full_lib, t, release_mode=release_mode, today=today, progression=progression, easier_week=easier_week, goal_variants=goal_variants, _hold_sets=_hold_sets, _relaxed=_relaxed, _suggest_fixes=_suggest_fixes, _extras=_extras - 1, _ignore_no_time=_ignore_no_time)
        if retry.get("status") == "plan":
            used = retry.get("extras_used", 0)  # a later retry may have put the extras back
            if _extras == 2 and (has_shape or goals) and used < 2:
                retry["notes"].insert(0, f"To fit your {minutes}-minute sessions with {LEVEL_NAME[level]}'s sets, your "
                                         "goal and focus swaps were left out this time. More minutes or more days "
                                         "would let them back in.")
            elif _extras == 1 and level == "c" and used < 1:
                retry["notes"].insert(0, f"To fit your {minutes}-minute sessions with 3 or more sets per exercise, "
                                         "the harder versions were left out this time.")
            return retry
        return retry  # the retry already says what would work
    if not fits and prog and not _hold_sets and not _relaxed:
        # Last resort for a progression week: let trimming cut the progression's extra sets.
        retry = pick(u, data, plans, full_lib, t, release_mode=release_mode, today=today, progression=progression,
                     easier_week=easier_week, goal_variants=goal_variants, _suggest_fixes=_suggest_fixes,
                     _ignore_no_time=_ignore_no_time, _relaxed=True)
        if retry.get("status") == "plan":
            retry["notes"].insert(0, f"To fit your {minutes}-minute sessions this week, some of your progression's "
                                     "extra sets were cut. More minutes per session would keep them.")
        return retry
    if not fits:
        # Since 21 Nov 2026 each level keeps a minimum number of sets (tt.LEVEL_SETS), so a short session
        # may not hold the whole week. Say exactly what would work instead of a dead end.
        message = "No workout was released because the requested session length could not be met."
        fit_minutes, fit_days, fit_circuit = [], [], False
        if _suggest_fixes:
            def works(change):
                return pick(dict(u, **change), data, plans, full_lib, t, release_mode=release_mode, today=today,
                            progression=progression, easier_week=easier_week, goal_variants=goal_variants,
                            _suggest_fixes=False).get("status") == "plan"
            fit_minutes = [m for m in tt.MINUTE_CHOICES if m > u["minutes"] and works({"minutes": m})]
            fit_days = [d for d in (2, 3, 4, 5) if d != u["days"] and works({"days": d})]
            # Circuit style (shorter rests) at Moderate and Challenging, 21 Nov 2026.
            fit_circuit = (level != "g" and (u.get("session_style") or "standard") != "circuit"
                           and works({"session_style": "circuit"}))
            lo = tt.LEVEL_SETS[level][0]
            parts = [f"{LEVEL_NAME[level]} plans keep at least {lo} {'set' if lo == 1 else 'sets'} per exercise and "
                     f"train every muscle group twice a week, which doesn't fit {minutes}-minute sessions on "
                     f"{u['days']} days a week, even with up to {tt.EXTRA_MINUTES} extra minutes."]
            if fit_minutes:
                parts.append(f"The shortest session that works on {u['days']} days is {fit_minutes[0]} minutes.")
            if fit_days:
                parts.append(f"Or keep {minutes} minutes and train {' or '.join(str(d) for d in fit_days)} days a week.")
            if fit_circuit:
                parts.append(f"Or keep {minutes} minutes and {u['days']} days, and do each session as a circuit: "
                             "one set of each exercise in a row, with shorter rests.")
            if minutes_by_day:
                for d, wd, lim in zip(q["days"], schedule, day_minutes):
                    took = tt.session_minutes(q, d, lib, t)
                    if took > lim + tt.EXTRA_MINUTES:
                        need = next((m for m in tt.MINUTE_CHOICES if took <= m + tt.EXTRA_MINUTES), None)
                        parts.append(f"Your {wd} session needs at least {need} minutes." if need else
                                     f"Your {wd} session doesn't fit even 45 minutes.")
            message = " ".join(parts)
        return dict(status="time_fit_review_required", age=age, plan_id=plan["id"], level=level,
                    minutes=minutes, longest=longest, trim=log, fit_minutes=fit_minutes, fit_days=fit_days,
                    fit_circuit=fit_circuit,
                    message=message)

    # 3. Post-trim focus refinement. ("Balanced" no longer forces extra focus moves: owner decision,
    # 21 Nov 2026, "Balanced" stays fully balanced.)
    if focus_mode == "focused" and _extras >= 2:
        _refine_focused_post_trim(q, eff, level, lib, t, goals, target_tags, day_minutes)

    cut = 1 - total_sets(q) / before_sets if before_sets else 0
    if cut > HEAVY_TRIM and level != "g":
        # The level is the person's choice (21 Nov 2026), so never suggest a lower one: suggest time.
        lo, hi = data["session_minutes"][level]
        notes.append(f"Fitting {minutes}-minute sessions removed {cut:.0%} of the week's sets. {LEVEL_NAME[level]} "
                     f"plans are built for {lo} to {hi} minutes: choose more minutes per session, or more days, "
                     f"for the full {LEVEL_NAME[level]} workout.")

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
    short = sorted(coverage["unresolved"])
    if focus_mode == "focused":
        # A focused plan keeps a smaller base: other groups need tt.FOCUSED_BASE_DAYS, not 2.
        short = [a for a in short if cov[a] < tt.FOCUSED_BASE_DAYS]
    if short:
        labels = ", ".join(lt.label(a) for a in short)
        return dict(status="coverage_review_required", age=age, plan_id=plan["id"], level=level,
                    profile=prof, coverage=coverage,
                    message=f"The {labels} fell below 2 days a week although a safe exercise exists. "
                            "No plan was released until this is reviewed.")

    if variant_name == "glutes_legs":
        if variant_review == "approved":
            notes.append("Goal-shaped template (glutes & legs): adds targeted glutes and leg work while keeping whole-body balance.")
        else:
            notes.append("Draft goal-shaped template (glutes & legs): adds targeted glutes and leg work while keeping whole-body balance (waiting for trainer sign-off before release).")

    focus_share = _compute_focus_share(q["days"], lib, target_tags) if (has_shape and target_tags) else None
    if focus_mode == "focused" and focus_areas and focus_share is not None:
        area_names = ", ".join(a.replace("_", " ") for a in focus_areas)
        days_word = "day" if tt.FOCUSED_BASE_DAYS == 1 else "days"
        notes.append(
            f"Focused plan ({area_names}): {round(focus_share * 100)}% of your strength exercises target your {area_names}. "
            f"The rest of your body keeps a small base: each other muscle group at least {tt.FOCUSED_BASE_DAYS} "
            f"{days_word} a week."
        )
    elif focus_mode == "balanced" and focus_areas and focus_share is not None:
        area_names = ", ".join(a.replace("_", " ") for a in focus_areas)
        notes.append(
            f"Balanced plan with a {area_names} preference: your whole body is trained evenly, every muscle group "
            f"at least 2 days a week, and {area_names} moves are picked wherever two moves train the same muscles "
            f"({round(focus_share * 100)}% of your strength exercises)."
        )

    extra_minutes = {}
    chosen = dict(zip(schedule, day_minutes))
    for d, weekday in zip(q["days"], schedule):
        took = tt.session_minutes(q, d, lib, t)
        if took > chosen[weekday]:
            extra_minutes[weekday] = round(took - chosen[weekday], 1)
    if extra_minutes:
        if len(set(day_minutes)) == 1:
            told = f"the {minutes} minutes you chose"
            each = ", ".join(f"{wd} about {round(minutes + x)} min" for wd, x in extra_minutes.items())
        else:
            told = "the minutes you chose for them"
            each = ", ".join(f"{wd} about {round(chosen[wd] + x)} min ({chosen[wd]} chosen)"
                             for wd, x in extra_minutes.items())
        notes.insert(0, f"Some sessions may take a few minutes longer than {told}, because of the exercises, sets "
                        f"and rests in them, so you can do every exercise in your plan: {each} (never more than "
                        f"{tt.EXTRA_MINUTES} extra minutes).")
    if style == "circuit" and level != "g":
        notes.append("Circuit style: one set of each exercise in a row, then a 30-second rest between rounds.")
    if u.get("training_days"):
        note = back_to_back_note(back_to_back(q["days"], schedule, lib))
        if note:
            notes.append(note)

    days_list = ", ".join(sorted(schedule, key=tt.DAY_ORDER.index))
    when = f"{u['preferred_time']} " if u.get("preferred_time") else ""
    notes.append(f"Reminders: {when}on {days_list}.")
    hurt = " and ".join(lt.label(a) for a in u["injury_areas"])
    if True:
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
    if u.get("sick_today"):
        notes.append("Feeling sick today: the plan is ready, and starts once you feel better.")
    if "boring" in (u.get("quit_reasons") or []):
        notes.append("Quit before because it was boring: exercise rotation (not built yet).")

    return dict(status="plan", age=age, plan_id=plan["id"], level=level, why=why, profile=prof, q=q,
                goals=goals, focus_area=focus_areas, focus_mode=focus_mode if has_shape else None,
                focus_share=focus_share, goal_variant=variant_name,
                swaps=swaps, dropped=dropped, added=added, trim=log, minutes=minutes, fits=fits, longest=longest,
                disallowed=disallowed, short=short, paused=paused, limited=limited, development_only=development_only,
                groups=sum(1 for n in cov.values() if n >= 2),
                chosen_minutes=minutes, extra_minutes=extra_minutes, extras_used=_extras,
                schedule=schedule, day_minutes=chosen, session_style=style,
                progression=(dict(prog, easier_week=easier_week) if prog else None),
                # The weekly minimum each muscle group needs in this plan's focus mode, and how many
                # groups meet it (all 9 unless paused for an injury or limited by level or items).
                base_days=tt.FOCUSED_BASE_DAYS if focus_mode == "focused" else 2,
                groups_at_base=sum(1 for n in cov.values()
                                   if n >= (tt.FOCUSED_BASE_DAYS if focus_mode == "focused" else 2)),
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
            if r.get("reasons"):
                lines += ["**Reasons:**", ""] + [f"- {reason}" for reason in r["reasons"]] + [""]
            if r.get("alternatives"):
                alts = [a["label"] if isinstance(a, dict) and "label" in a else str(a) for a in r["alternatives"]]
                lines += ["**Alternatives:**", ""] + [f"- {alt}" for alt in alts] + [""]
            if r.get("blocked_exercise_ids"):
                lines += [f"**Blocked exercises:** {', '.join(r['blocked_exercise_ids'])}", ""]
            continue
        lines += [f"**Plan:** `{r['plan_id']}` · {u['days']} days · up to {r['minutes']} minutes · age {r['age']}", "",
                  "**Why this level:** " + "; ".join(r["why"]) + ".", ""]
        goal_parts = []
        if r.get("goals"):
            goal_parts.append("goals: " + ", ".join(g.replace("_", " ") for g in r["goals"]))
        if r.get("focus_area"):
            goal_parts.append("focus area: " + ", ".join(a.replace("_", " ") for a in r["focus_area"]))
        if r.get("focus_mode"):
            goal_parts.append("focus mode: " + r["focus_mode"].replace("_", " "))
        if r.get("goal_variant"):
            goal_parts.append(f"goal variant: {r['goal_variant']}")
        if r.get("focus_share") is not None:
            goal_parts.append(f"focus share: {round(r['focus_share'] * 100)}%")
        if goal_parts:
            lines += [f"**Goals and focus:** {'; '.join(goal_parts)}.", ""]
        lines += [f"**Filters:** {profile_text(r['profile'])}.", ""]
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