"""Deterministic weekly progression state machine for Workout App 1.0.

This is a software reference implementation of the written rules, not a clinical
prescription. Exercise dose modifiers still require professional review.
"""
from copy import deepcopy

LEVELS = ("g", "m", "c")
LEVEL_NAMES = {"g": "Gentle", "m": "Moderate", "c": "Challenging"}
RATINGS = {"too_easy", "just_right", "too_hard"}
COUNT_KEYS = ("too_easy", "just_right", "too_hard")


def initial_state(level="g", step=1):
    """Create a new progression record after onboarding or an approved reset."""
    if level not in LEVELS or type(step) is not int or step not in (1, 2, 3):
        raise ValueError("level must be g/m/c and step must be 1, 2, or 3")
    return {
        "level": level,
        "step": step,
        "weeks_on_step": 0,
        "counts": {key: 0 for key in COUNT_KEYS},
    }


def _validate_state(state):
    if not isinstance(state, dict):
        raise ValueError("state must be an object")
    if state.get("level") not in LEVELS:
        raise ValueError("state.level must be g, m, or c")
    if type(state.get("step")) is not int or state["step"] not in (1, 2, 3):
        raise ValueError("state.step must be 1, 2, or 3")
    if type(state.get("weeks_on_step")) is not int or state["weeks_on_step"] < 0:
        raise ValueError("state.weeks_on_step must be a non-negative integer")
    counts = state.get("counts")
    if not isinstance(counts, dict) or any(type(counts.get(k)) is not int or counts[k] < 0 for k in COUNT_KEYS):
        raise ValueError("state.counts must contain non-negative integer counters")


def dose_policy(level, step, easier_week=False):
    """Return the written dose rule; app code applies it to approved content."""
    if level not in LEVELS or type(step) is not int or step not in (1, 2, 3):
        raise ValueError("invalid progression level or step")
    if step == 1:
        policy = "template_dose"
    elif step == 2:
        policy = "add_2_reps_or_10_seconds_per_set"
    else:
        policy = "add_1_set_to_main_exercises"
    if easier_week:
        return {"step_policy": policy, "week_policy": "one_set_fewer_per_exercise_minimum_1"}
    return {"step_policy": policy, "week_policy": "regular"}


def _down_one(state):
    level, step = state["level"], state["step"]
    if step > 1:
        return level, step - 1
    index = LEVELS.index(level)
    if index > 0:
        # Product-owner decision (2026-11-08): reset to Step 1 of the lower level.
        return LEVELS[index - 1], 1
    return level, step


def _up_one(state):
    level, step = state["level"], state["step"]
    if step < 3:
        return level, step + 1
    index = LEVELS.index(level)
    if index < len(LEVELS) - 1:
        # The written rule says Step 3 is followed by a level move; start at Step 1.
        return LEVELS[index + 1], 1
    return level, step


def close_week(state, rating=None):
    """Close one completed week and return an updated, serializable state.

    rating is one explicit weekly-review answer, or None when no review was
    completed. Daily "go lighter" selections must never be passed as ratings.
    A Too-hard threshold downshifts at the next completed review, even during
    the three-week hold. Upshifts are not eligible until the end of week 4,
    so the next step can start no earlier than week 5.
    """
    try:
        _validate_state(state)
        if rating is not None and (not isinstance(rating, str) or rating not in RATINGS):
            raise ValueError("rating must be too_easy, just_right, too_hard, or None")
    except ValueError as exc:
        return {"status": "invalid_input", "error": str(exc), "state": deepcopy(state)}

    old = deepcopy(state)
    completed_week = old["weeks_on_step"] + 1
    # The deload/recovery week repeats after each block of three regular weeks.
    easier_week = completed_week % 4 == 0
    working = deepcopy(old)
    working["weeks_on_step"] = completed_week
    if rating is not None:
        working["counts"][rating] += 1

    change = "none"
    reason = "no_qualifying_review"
    level, step = working["level"], working["step"]

    # A change requires an explicit weekly review. Too-hard always takes priority.
    if rating is not None and working["counts"]["too_hard"] >= 2:
        new_level, new_step = _down_one(working)
        if (new_level, new_step) != (level, step):
            level, step, change, reason = new_level, new_step, "down", "two_too_hard_reviews"
        else:
            reason = "minimum_reached"
            # Do not let an old pair of Too-hard reviews block every future
            # review. The person remains at Gentle Step 1, but the threshold
            # must be earned again before another downshift is considered.
            working["counts"] = {key: 0 for key in COUNT_KEYS}
    elif rating is not None and completed_week >= 4:
        up_qualified = (working["counts"]["too_easy"] >= 2
                        or working["counts"]["just_right"] >= 3)
        if up_qualified:
            new_level, new_step = _up_one(working)
            if (new_level, new_step) != (level, step):
                level, step, change = new_level, new_step, "up"
                reason = ("two_too_easy_reviews" if working["counts"]["too_easy"] >= 2
                          else "three_just_right_reviews")
            else:
                reason = "maximum_reached"
        else:
            reason = "upshift_not_qualified"
    elif rating is not None:
        reason = "upshift_waits_until_after_week_4"

    updated = working
    if change != "none":
        updated = {
            "level": level,
            "step": step,
            "weeks_on_step": 0,
            "counts": {key: 0 for key in COUNT_KEYS},
        }

    next_week_easier = (updated["weeks_on_step"] + 1) % 4 == 0
    return {
        "status": "ok",
        "state": updated,
        "review_recorded": rating is not None,
        "rating": rating,
        "completed_week": completed_week,
        "completed_week_type": "easier" if easier_week else "regular",
        "completed_week_policy": dose_policy(old["level"], old["step"], easier_week),
        "change": change,
        "change_reason": reason,
        "effective_next_week": change != "none",
        "next_week_type": "easier" if next_week_easier else "regular",
        "next_week_policy": dose_policy(updated["level"], updated["step"], next_week_easier),
    }
