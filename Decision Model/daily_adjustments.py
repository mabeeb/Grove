"""Deterministic daily check-in evaluator for Workout App 1.0.

This module identifies which planned items need a reviewed replacement or
fallback. It never invents an exercise substitution or diagnosis. Production
calls fail closed unless every planned exercise is marked review='approved'.
"""
from copy import deepcopy

BODY_AREAS = {
    "neck", "shoulders", "upper_back", "lower_back", "chest", "arms_elbows",
    "wrists", "core", "hips", "glutes", "thighs", "knees", "calves_shins",
    "ankles_feet",
}
BODIES = {"fine", "sore_muscles", "pain", "unwell", "something_else_feels_wrong"}
SEVERITIES = {"mild", "moderate", "strong"}


def _loads(exercise):
    primary = exercise.get("primary", [])
    secondary = exercise.get("secondary", {})
    if not isinstance(primary, list) or not isinstance(secondary, dict):
        raise ValueError("exercise primary/secondary area tags have an invalid shape")
    if any(area not in BODY_AREAS for area in primary) or any(area not in BODY_AREAS for area in secondary):
        raise ValueError("exercise contains an unknown body-area tag")
    return set(primary), secondary


def _affected(primary, secondary, areas, body, severity):
    if body == "pain" or severity == "strong":
        return sorted(areas & (primary | set(secondary)))
    if severity == "mild":
        return sorted(areas & primary)
    # Moderate soreness affects primary movers and heavy helpers. Treat an
    # unknown helper weight as heavy rather than silently ignoring the load.
    heavy_helpers = {area for area in areas & set(secondary)
                     if secondary.get(area) not in ("light", "medium")}
    return sorted((areas & primary) | heavy_helpers)


def _validate_checkin(checkin):
    if not isinstance(checkin, dict):
        return "check-in must be an object"
    if type(checkin.get("skipped", False)) is not bool:
        return "skipped must be a boolean"
    if checkin.get("skipped"):
        return None
    body = checkin.get("body")
    if not isinstance(body, str) or body not in BODIES:
        return "body must be one of the supported check-in choices"
    energy = checkin.get("energy")
    is_stop_or_rest = body in {"something_else_feels_wrong", "unwell"}
    is_midworkout = checkin.get("during_workout", False) is True
    if energy is None and (is_stop_or_rest or is_midworkout):
        pass
    elif type(energy) is not int or energy not in (1, 2, 3, 4, 5):
        return "energy must be an integer from 1 to 5"
    if type(checkin.get("go_lighter_selected", False)) is not bool:
        return "go_lighter_selected must be a boolean"
    if (checkin.get("go_lighter_selected")
            and (type(energy) is not int or energy > 2)):
        return "go_lighter can only be selected when energy is 1 or 2"
    areas = checkin.get("areas", [])
    if (not isinstance(areas, list)
            or any(not isinstance(a, str) or a not in BODY_AREAS for a in areas)
            or len(set(areas)) != len(areas)):
        return "areas must be a unique list of supported body-area IDs"
    if body in {"pain", "sore_muscles"} and not areas:
        return "pain or soreness requires at least one body area"
    if body == "sore_muscles" and (
            not isinstance(checkin.get("severity"), str)
            or checkin.get("severity") not in SEVERITIES):
        return "sore muscles requires mild, moderate, or strong severity"
    if body != "sore_muscles" and checkin.get("severity") is not None:
        return "severity is only valid for sore muscles"
    if body == "pain":
        duration = checkin.get("pain_duration_days")
        worsening = checkin.get("pain_worsening")
        if duration is not None and (type(duration) not in (int, float) or duration < 0):
            return "pain_duration_days must be a non-negative number or null"
        if worsening is not None and type(worsening) is not bool:
            return "pain_worsening must be a boolean or null"
    if type(checkin.get("during_workout", False)) is not bool:
        return "during_workout must be a boolean"
    if checkin.get("during_workout", False) and body != "pain":
        return "during_workout events must be recorded as pain"
    return None


def _items_for_plan(plan_items, library):
    if not isinstance(plan_items, list):
        raise ValueError("plan_items must be a list")
    result = []
    for item in plan_items:
        if not isinstance(item, dict) or not isinstance(item.get("id"), str):
            raise ValueError("each plan item must contain an exercise id")
        if item["id"] not in library:
            raise ValueError(f"exercise id not found: {item['id']}")
        result.append((item, library[item["id"]]))
    return result


def evaluate(checkin, plan_items, library, *, returning_areas=None, goal_areas=None,
             require_approved=True):
    """Return per-item keep/replace/fallback directives; no exercise is invented.

    plan_items are today's remaining session items, each with an `id` and dose.
    For a mid-workout pain report, pass only the exercises not yet completed.
    Any replacement candidate must come from an approved substitution source and
    pass every current safety, age/ability, injury, pregnancy, environment, and
    equipment filter. This function does not loosen or bypass those filters.
    """
    if not isinstance(checkin, dict):
        return {"status": "invalid_input", "error": "check-in must be an object"}
    if type(require_approved) is not bool:
        return {"status": "invalid_input", "error": "require_approved must be a boolean"}
    # Surface the strongest response even if optional fields are absent or the
    # plan payload is malformed; these choices must never fall through to a workout.
    if checkin.get("body") == "something_else_feels_wrong":
        return {"status": "safety_stop", "plan_ready_for_display": False,
                "seek_medical_help": True, "actions": []}
    if checkin.get("body") == "unwell":
        return {"status": "rest_recommended", "plan_ready_for_display": False,
                "user_confirmation_required": True, "planned_workout_failed": False, "actions": []}

    err = _validate_checkin(checkin)
    if err:
        return {"status": "invalid_input", "error": err}
    try:
        resolved = _items_for_plan(plan_items, library)
    except ValueError as exc:
        return {"status": "invalid_plan", "error": str(exc)}

    blocked = sorted({exercise["id"] for _, exercise in resolved
                      if exercise.get("review") != "approved"})
    if checkin.get("skipped"):
        if require_approved and blocked:
            return {
                "status": "content_not_approved",
                "plan_ready_for_display": False,
                "blocked_exercise_ids": blocked,
                "message": "Personalized workout content is unavailable until every exercise is professionally reviewed and approved.",
            }
        return {"status": "unchanged", "plan_ready_for_display": True, "actions": [
            {"item_id": item["id"], "action": "keep_as_planned"} for item, _ in resolved
        ], "development_only": bool(blocked)}

    body = checkin["body"]

    if require_approved and blocked:
        return {
            "status": "content_not_approved",
            "plan_ready_for_display": False,
            "blocked_exercise_ids": blocked,
            "message": "Personalized workout content is unavailable until every exercise is professionally reviewed and approved.",
        }

    development_only = (not require_approved) or bool(blocked)

    active_areas = set(checkin.get("areas", [])) if body in {"pain", "sore_muscles"} else set()
    severity = checkin.get("severity") if body == "sore_muscles" else None
    if returning_areas is None:
        returning_areas = []
    if goal_areas is None:
        goal_areas = []
    if (not isinstance(returning_areas, (list, tuple, set))
            or not isinstance(goal_areas, (list, tuple, set))
            or any(not isinstance(a, str) or a not in BODY_AREAS for a in returning_areas)
            or any(not isinstance(a, str) or a not in BODY_AREAS for a in goal_areas)):
        return {"status": "invalid_input", "error": "returning_areas and goal_areas must use supported body-area IDs"}
    returning = set(returning_areas)
    goals = set(goal_areas)
    if not returning <= BODY_AREAS or not goals <= BODY_AREAS:
        return {"status": "invalid_input", "error": "returning_areas and goal_areas must use supported body-area IDs"}

    actions = []
    for item, exercise in resolved:
        try:
            primary, secondary = _loads(exercise)
        except ValueError as exc:
            return {"status": "invalid_exercise_tags", "exercise_id": exercise["id"], "error": str(exc)}
        affected = _affected(primary, secondary, active_areas, body, severity) if active_areas else []
        if affected:
            actions.append({
                "item_id": item["id"], "action": "replace_or_drop",
                "affected_areas": affected,
                "replacement_requirements": ["review=approved", "passes_all_safety_and_user_filters"],
                "if_no_safe_replacement": "shorten_session_or_recommend_rest",
            })
        else:
            returning_load = sorted(returning & (primary | set(secondary)))
            if returning_load:
                action = {"item_id": item["id"], "action": "half_sets_once",
                          "returning_areas": returning_load}
            else:
                action = {"item_id": item["id"], "action": "keep_as_planned"}
            if (checkin.get("energy") in (1, 2)
                    and checkin.get("go_lighter_selected", False)):
                action["additional_adjustment"] = "apply_configured_reviewed_go_lighter_rule"
            actions.append(action)

    advice = None
    follow_up = False
    if body == "pain":
        duration = checkin.get("pain_duration_days")
        worsening = checkin.get("pain_worsening")
        if worsening is True or (duration is not None and duration >= 7):
            advice = "Advise seeing a doctor or physiotherapist; this advice alone does not force rest or change future workouts."
        elif worsening is None or duration is None:
            follow_up = True

    note = None
    if body == "sore_muscles" and goals & active_areas:
        note = "Work for the sore goal area returns when soreness fades."

    return {
        "status": "adjustment_required" if any(a["action"] != "keep_as_planned" for a in actions) else "unchanged",
        "plan_ready_for_display": not any(
            a["action"] != "keep_as_planned" or a.get("additional_adjustment")
            for a in actions
        ),
        "actions": actions,
        "offer_go_lighter": checkin.get("energy") in (1, 2),
        "go_lighter_selected": bool(checkin.get("go_lighter_selected", False)),
        "pain_follow_up_needed": follow_up,
        "professional_advice": advice,
        "goal_area_note": note,
        "carry_forward_areas": sorted(active_areas) if checkin.get("during_workout") else [],
        "development_only": development_only,
        "limitations": ["No substitute is selected here; the host app must supply a reviewed, fully filtered option or shorten/rest."],
    }


def choose_safe_replacement(candidates, *, excluded_id=None):
    """Choose first caller-ordered candidate only when review and filters pass.

    Candidate records must include `id`, `review`, and `passes_all_filters`.
    The host app owns ordering and must evaluate the full person/session context.
    """
    if not isinstance(candidates, list):
        return {"status": "invalid_input", "error": "candidates must be a list"}
    for candidate in candidates:
        if not isinstance(candidate, dict):
            continue
        cid = candidate.get("id")
        if (isinstance(cid, str) and cid != excluded_id
                and candidate.get("review") == "approved" and not candidate.get("paused")
                and candidate.get("passes_all_filters") is True):
            return {"status": "replacement", "exercise_id": cid}
    return {"status": "no_safe_replacement", "fallback": "shorten_session_or_recommend_rest"}
