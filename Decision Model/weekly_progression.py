"""Deterministic weekly progression state machine for Workout App 1.0.

This is a software reference implementation of the written rules, not a clinical
prescription. Exercise dose modifiers still require professional review.
"""
import re
from copy import deepcopy

LEVELS = ("g", "m", "c")
LEVEL_NAMES = {"g": "Gentle", "m": "Moderate", "c": "Challenging"}
RATINGS = {"too_easy", "just_right", "too_hard"}
COUNT_KEYS = ("too_easy", "just_right", "too_hard")


def initial_state(level="g", step=1):
    """Create a new progression record after onboarding or an approved reset.

    Since 21 Nov 2026 (owner decision) the record also holds the target sets for the main
    exercises ("sets") and the number of "harder" steps taken when sets can't grow any more.
    An older record without them gets sets = the level's minimum + (step - 1), harder = 0.
    """
    if level not in LEVELS or type(step) is not int or step < 1:
        raise ValueError("level must be g/m/c and step a whole number from 1")
    return {
        "level": level,
        "step": step,
        "sets": LEVEL_SETS[level][0] + step - 1,
        "harder": 0,
        "weeks_on_step": 0,
        "counts": {key: 0 for key in COUNT_KEYS},
    }


def _normalise(state):
    """Fill in sets and harder for records saved before 21 Nov 2026."""
    s = deepcopy(state)
    if isinstance(s, dict) and s.get("level") in LEVELS and type(s.get("step")) is int:
        s.setdefault("sets", LEVEL_SETS[s["level"]][0] + s["step"] - 1)
        s.setdefault("harder", 0)
    return s


def _validate_state(state):
    if not isinstance(state, dict):
        raise ValueError("state must be an object")
    if state.get("level") not in LEVELS:
        raise ValueError("state.level must be g, m, or c")
    if type(state.get("step")) is not int or state["step"] < 1:
        raise ValueError("state.step must be a whole number from 1")
    lo, hi = LEVEL_SETS[state["level"]]
    if type(state.get("sets")) is not int or state["sets"] < lo or (hi is not None and state["sets"] > hi):
        raise ValueError("state.sets must be within the level's sets")
    if type(state.get("harder")) is not int or state["harder"] < 0:
        raise ValueError("state.harder must be a non-negative integer")
    if type(state.get("weeks_on_step")) is not int or state["weeks_on_step"] < 0:
        raise ValueError("state.weeks_on_step must be a non-negative integer")
    counts = state.get("counts")
    if not isinstance(counts, dict) or any(type(counts.get(k)) is not int or counts[k] < 0 for k in COUNT_KEYS):
        raise ValueError("state.counts must contain non-negative integer counters")
    moves = state.get("moves", {})
    if not isinstance(moves, dict):
        raise ValueError("state.moves must be an object")
    for move_id, adj in moves.items():
        if (not isinstance(move_id, str) or not isinstance(adj, dict) or set(adj) - {"sets", "effort"}
                or type(adj.get("sets", 0)) is not int or type(adj.get("effort", 0)) is not int
                or not MOVE_SETS_RANGE[0] <= adj.get("sets", 0) <= MOVE_SETS_RANGE[1]
                or not MOVE_EFFORT_RANGE[0] <= adj.get("effort", 0) <= MOVE_EFFORT_RANGE[1]):
            raise ValueError("state.moves must map exercise ids to {sets, effort} adjustments in range")
    regions = state.get("regions", {})
    if (not isinstance(regions, dict) or set(regions) - set(REGIONS)
            or any(type(v) is not int or not -10 <= v <= REGION_OFFSET_MAX for v in regions.values())):
        raise ValueError("state.regions must map upper, lower or core to a whole-number offset of at most 1")


def dose_policy(level, step, easier_week=False, sets=None, harder=0):
    """Return the written dose rule for a week; app code applies it to approved content.

    Since 21 Nov 2026: main exercises use at least `sets` sets (the target, +1 per step-up),
    within the level's sets; each harder step adds 2 reps or 10 seconds per set (and, in the plan,
    harder versions of moves). An easier week is one set fewer, never below the level's minimum.
    """
    if level not in LEVELS or type(step) is not int or step < 1:
        raise ValueError("invalid progression level or step")
    lo, hi = LEVEL_SETS[level]
    sets = lo + step - 1 if sets is None else sets
    if harder:
        policy = "harder_moves_more_reps_or_seconds"
    elif sets > lo:
        policy = "more_sets_on_main_exercises"
    else:
        policy = "template_dose"
    out = {"step_policy": policy, "sets_target": sets, "harder_steps": harder,
           "sets_per_exercise": {"minimum": lo, "maximum": hi}}
    out["week_policy"] = "one_set_fewer_per_exercise_never_below_level_minimum" if easier_week else "regular"
    return out


# Gentle guardrails (11 Nov 2026), trainer review reported complete 21 Nov 2026:
GENTLE_CAPS = {"sets": 3, "reps": 12, "seconds": 30}

# Sets per exercise, by level (owner decision, 21 Nov 2026; trainer review reported complete). Same rule
# as template_tools.LEVEL_SETS: Gentle 1 to 3, Moderate 2 to 6, Challenging at least 3 (no maximum yet).
# Every step and every easier week keeps the level's minimum and maximum.
LEVEL_SETS = {"g": (1, 3), "m": (2, 6), "c": (3, None)}
EASIER_WEEK_MIN_REPS, EASIER_WEEK_MIN_SECONDS = 6, 15
# A "harder" step (when sets can't grow any more) adds 2 reps or 10 seconds per set, up to these
# limits (trainer and doctor review reported complete, 21 Nov 2026); after that a harder step means a harder version
# of the move, which the plan engine chooses (plan_picker._use_harder_versions).
HARDER_MAX_REPS, HARDER_MAX_SECONDS = 20, 60
_REPS = re.compile(r"^(\d+)x(\d+|AMRAP)$")
_SECONDS = re.compile(r"^(\d+)x(\d+)s$")
_MINUTES = re.compile(r"^(\d+)min$")


def progressed_dose(dose, level, step, kind="strength", easier_week=False, cap=None, sets=None, harder=0):
    """Apply this week's progression to one exercise's dose, such as "2x10", "2x20s" or "5min".

    Since 21 Nov 2026 (owner decision; trainer review reported complete):
    - Main (strength) exercises use at least `sets` sets: the person's target, which grows by 1
      at every step-up (sets=None means the level's minimum + (step - 1), for older callers).
    - Every exercise keeps the level's sets (LEVEL_SETS): Gentle 1 to 3, Moderate 2 to 6,
      Challenging 3 or more.
    - Each "harder" step adds 2 reps or 10 seconds per set to main exercises.
    - An easier week takes one set off, never below the level's minimum; at the minimum it takes
      2 reps or 10 seconds off instead (Gentle keeps its rule: a 1-set move stays as it is).
    - Balance holds and cardio minutes get no increase; no escalation rule is implemented for them.
    At Gentle no exercise goes over 3 sets, 12 reps or 30 seconds, or a lower trainer cap
    (cap = {"sets": .., "reps": .., "seconds": ..}); Gentle never uses "max" (AMRAP).
    """
    if level not in LEVELS or type(step) is not int or step < 1:
        raise ValueError("invalid progression level or step")
    if type(harder) is not int or harder < 0:
        raise ValueError("harder must be a non-negative integer")
    if _MINUTES.match(dose):
        return dose
    timed = False
    m = _REPS.match(dose)
    if not m:
        m, timed = _SECONDS.match(dose), True
    if not m:
        raise ValueError(f"unrecognised dose: {dose!r}")
    n_sets, amount = int(m[1]), m[2]
    if amount == "AMRAP":
        if level == "g":
            raise ValueError("Gentle doses are never 'max' (AMRAP)")
        amount = None
    else:
        amount = int(amount)
    lo, hi = LEVEL_SETS[level]
    target = lo + step - 1 if sets is None else sets
    n_sets = max(n_sets, lo)
    if kind == "strength":
        n_sets = max(n_sets, target)
        if harder and amount is not None:
            limit = HARDER_MAX_SECONDS if timed else HARDER_MAX_REPS
            amount = max(amount, min(amount + harder * (10 if timed else 2), limit))
    if hi is not None:
        n_sets = min(n_sets, hi)
    if easier_week:
        if n_sets - 1 >= lo:
            n_sets -= 1
        elif amount is not None and level != "g":
            amount = max(EASIER_WEEK_MIN_SECONDS if timed else EASIER_WEEK_MIN_REPS, amount - (10 if timed else 2))
    if level == "g":
        caps = dict(GENTLE_CAPS)
        for key, value in (cap or {}).items():
            caps[key] = min(caps[key], value)
        n_sets = min(n_sets, caps["sets"])
        if kind == "strength":  # balance holds and cardio keep their own doses
            amount = min(amount, caps["seconds" if timed else "reps"])
    return f"{n_sets}x{'AMRAP' if amount is None else amount}{'s' if timed else ''}"


def _down_one(state):
    """Undo the last change: a harder step first, then a set, then down a level (to its Step 1,
    product-owner decision 2026-11-08)."""
    level, step, sets, harder = state["level"], state["step"], state["sets"], state["harder"]
    if harder > 0:
        return level, max(1, step - 1), sets, harder - 1
    if sets > LEVEL_SETS[level][0]:
        return level, max(1, step - 1), sets - 1, 0
    index = LEVELS.index(level)
    if index > 0:
        lower = LEVELS[index - 1]
        return lower, 1, LEVEL_SETS[lower][0], 0
    return level, step, sets, harder


def _up_one(state, max_sets=None, next_level_max_sets=None, max_level="c"):
    """The next step up (owner decisions, 21 Nov 2026):
    1. +1 set to the main exercises, while the level's maximum and the person's minutes allow
       (max_sets: the most sets per exercise that fit their session length, from the plan engine);
    2. otherwise, at Gentle or Moderate, the next level, carrying the sets on (Moderate's 6 ->
       Challenging's 7) as far as the minutes allow, if its minimum fits their minutes and their
       safety limits allow it (max_level, e.g. "m" for 65+);
    3. otherwise a harder step: harder versions and 2 more reps or 10 more seconds per set.
    Returns (level, step, sets, harder, kind)."""
    level, step, sets, harder = state["level"], state["step"], state["sets"], state["harder"]
    hi = LEVEL_SETS[level][1]
    caps = [c for c in (hi, max_sets) if c is not None]
    if not caps or sets + 1 <= min(caps):
        return level, step + 1, sets + 1, harder, "more_sets"
    index = LEVELS.index(level)
    if index < len(LEVELS) - 1 and index < LEVELS.index(max_level):
        nxt = LEVELS[index + 1]
        lo_n, hi_n = LEVEL_SETS[nxt]
        if next_level_max_sets is None or next_level_max_sets >= lo_n:
            new_sets = max(lo_n, sets + 1)
            for c in (hi_n, next_level_max_sets):
                if c is not None:
                    new_sets = min(new_sets, c)
            return nxt, 1, max(lo_n, new_sets), 0, "next_level"
    return level, step + 1, sets, harder + 1, "harder"


def close_week(state, rating=None, max_sets=None, next_level_max_sets=None, max_level="c"):
    """Close one completed week and return an updated, serializable state.

    rating is one explicit weekly-review answer, or None when no review was
    completed. Daily "go lighter" selections must never be passed as ratings.
    A Too-hard threshold downshifts at the next completed review, even during
    the three-week hold. Upshifts are not eligible until the end of week 4,
    so the next step can start no earlier than week 5.

    max_sets / next_level_max_sets: the most sets per main exercise that fit the person's
    session length at this level and the next one (plan_picker.max_sets_that_fit); None = no
    time limit known. max_level: the highest level their safety limits allow ("m" for 65+).
    """
    try:
        state = _normalise(state)
        _validate_state(state)
        if rating is not None and (not isinstance(rating, str) or rating not in RATINGS):
            raise ValueError("rating must be too_easy, just_right, too_hard, or None")
        if max_level not in LEVELS:
            raise ValueError("max_level must be g, m, or c")
        for name, value in (("max_sets", max_sets), ("next_level_max_sets", next_level_max_sets)):
            if value is not None and (type(value) is not int or value < 0):
                raise ValueError(f"{name} must be a non-negative integer or None")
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
    kind = None
    new = (working["level"], working["step"], working["sets"], working["harder"])

    # A change requires an explicit weekly review. Too-hard always takes priority.
    if rating is not None and working["counts"]["too_hard"] >= 2:
        down = _down_one(working)
        if down != new:
            new, change, reason = down, "down", "two_too_hard_reviews"
        else:
            reason = "minimum_reached"
            # Do not let an old pair of Too-hard reviews block every future
            # review. The person remains at Gentle with its minimum sets, but the
            # threshold must be earned again before another downshift is considered.
            working["counts"] = {key: 0 for key in COUNT_KEYS}
    elif rating is not None and completed_week >= 4:
        up_qualified = (working["counts"]["too_easy"] >= 2
                        or working["counts"]["just_right"] >= 3)
        if up_qualified:
            *up, kind = _up_one(working, max_sets, next_level_max_sets, max_level)
            new, change = tuple(up), "up"
            reason = ("two_too_easy_reviews" if working["counts"]["too_easy"] >= 2
                      else "three_just_right_reviews")
        else:
            reason = "upshift_not_qualified"
    elif rating is not None:
        reason = "upshift_waits_until_after_week_4"

    updated = working
    if change != "none":
        level, step, sets, harder = new
        updated = {
            "level": level,
            "step": step,
            "sets": sets,
            "harder": harder,
            "weeks_on_step": 0,
            "counts": {key: 0 for key in COUNT_KEYS},
        }
        _carry_adjustments(working, updated)

    next_week_easier = (updated["weeks_on_step"] + 1) % 4 == 0
    return {
        "status": "ok",
        "state": updated,
        "review_recorded": rating is not None,
        "rating": rating,
        "completed_week": completed_week,
        "completed_week_type": "easier" if easier_week else "regular",
        "completed_week_policy": dose_policy(old["level"], old["step"], easier_week, old["sets"], old["harder"]),
        "change": change,
        "change_kind": kind,  # "more_sets", "next_level" or "harder" when change is "up"
        "change_reason": reason,
        "effective_next_week": change != "none",
        "next_week_type": "easier" if next_week_easier else "regular",
        "next_week_policy": dose_policy(updated["level"], updated["step"], next_week_easier,
                                        updated["sets"], updated["harder"]),
    }


# ---------------------------------------------------------------- flexibility (owner decisions, 21 Nov 2026)
# Pending the trainer's review. A person can rate single moves and body regions, not just the week,
# and coming back after a break steps them back a little.

REGIONS = ("upper", "lower", "core")
MOVE_SETS_RANGE = (-5, 2)       # one move: at most 2 sets above the week's target, any number below
MOVE_EFFORT_RANGE = (-2, 3)     # effort steps: 2 reps or 10 seconds per set each
REGION_OFFSET_MAX = 1           # a region: at most 1 set above the week's target


def _carry_adjustments(old, new):
    """Per-move and per-region adjustments carry on to the next step at the same level. A new level
    starts fresh: its sets and moves are different."""
    if old["level"] == new["level"]:
        for key in ("moves", "regions"):
            if old.get(key):
                new[key] = deepcopy(old[key])


def _parse_dose(dose):
    m = _REPS.match(dose)
    if m:
        return int(m[1]), (None if m[2] == "AMRAP" else int(m[2])), False
    m = _SECONDS.match(dose)
    if m:
        return int(m[1]), int(m[2]), True
    raise ValueError(f"unrecognised dose: {dose!r}")


def adjusted_dose(dose, level, sets_delta=0, effort_delta=0):
    """A dose with a person's own adjustment for one move or one body region: sets_delta more or
    fewer sets, always within the level's sets; effort_delta steps of 2 reps or 10 seconds per set
    (up to 20 reps or 60 seconds; down to 6 reps or 15 seconds). Gentle keeps its caps. Cardio
    minutes and "max" sets keep their reps."""
    if level not in LEVELS:
        raise ValueError("level must be g, m or c")
    if type(sets_delta) is not int or type(effort_delta) is not int:
        raise ValueError("adjustments must be whole numbers")
    if _MINUTES.match(dose):
        return dose
    n_sets, amount, timed = _parse_dose(dose)
    lo, hi = LEVEL_SETS[level]
    n_sets = max(lo, n_sets + sets_delta)
    if hi is not None:
        n_sets = min(n_sets, hi)
    if amount is not None and effort_delta:
        step = 10 if timed else 2
        if effort_delta > 0:
            limit = HARDER_MAX_SECONDS if timed else HARDER_MAX_REPS
            if level == "g":
                limit = min(limit, GENTLE_CAPS["seconds" if timed else "reps"])
            amount = max(amount, min(amount + effort_delta * step, limit))
        else:
            floor = EASIER_WEEK_MIN_SECONDS if timed else EASIER_WEEK_MIN_REPS
            amount = min(amount, max(amount + effort_delta * step, floor))
    return f"{n_sets}x{'AMRAP' if amount is None else amount}{'s' if timed else ''}"


def move_feedback(state, exercise_id, rating, current_dose):
    """One move rated after a workout ("too_easy", "just_right" or "too_hard"), so that move alone
    changes from next time; the rest of the plan follows the weekly progression as before.
    Too easy: one more set (within the level and at most 2 above the week's target), otherwise 2 more
    reps or 10 more seconds. Too hard: one set fewer (never below the level's minimum), otherwise 2
    fewer reps or 10 fewer seconds; at the very least, the answer suggests swapping the move.
    current_dose: the move's dose in this week's plan, such as "3x10"."""
    try:
        state = _normalise(state)
        _validate_state(dict(state, weeks_on_step=state.get("weeks_on_step", 0),
                             counts=state.get("counts") or {k: 0 for k in COUNT_KEYS}))
        if not isinstance(exercise_id, str) or not exercise_id:
            raise ValueError("exercise_id must be a non-empty string")
        if rating not in RATINGS:
            raise ValueError("rating must be too_easy, just_right or too_hard")
        if not isinstance(current_dose, str):
            raise ValueError("current_dose must be a dose such as 3x10")
        if _MINUTES.match(current_dose):
            return {"status": "ok", "state": state, "change": "none", "reason": "cardio_minutes_follow_the_plan"}
        n_sets, amount, _ = _parse_dose(current_dose)
    except ValueError as exc:
        return {"status": "invalid_input", "error": str(exc), "state": deepcopy(state)}
    lo, hi = LEVEL_SETS[state["level"]]
    moves = state.setdefault("moves", {})
    adj = {"sets": 0, "effort": 0, **moves.get(exercise_id, {})}
    change, reason = "none", "just_right"
    if rating == "too_easy":
        if (hi is None or n_sets < hi) and adj["sets"] < MOVE_SETS_RANGE[1]:
            adj["sets"] += 1
            change, reason = "one_more_set", "too_easy"
        elif amount is not None and adj["effort"] < MOVE_EFFORT_RANGE[1]:
            adj["effort"] += 1
            change, reason = "more_reps_or_seconds", "too_easy"
        else:
            reason = "most_this_move_can_grow_for_now"
    elif rating == "too_hard":
        if n_sets > lo and adj["sets"] > MOVE_SETS_RANGE[0]:
            adj["sets"] -= 1
            change, reason = "one_set_fewer", "too_hard"
        elif amount is not None and adj["effort"] > MOVE_EFFORT_RANGE[0]:
            adj["effort"] -= 1
            change, reason = "fewer_reps_or_seconds", "too_hard"
        else:
            reason = "try_swapping_this_move"
    if adj["sets"] or adj["effort"]:
        moves[exercise_id] = adj
    else:
        moves.pop(exercise_id, None)
    if not moves:
        state.pop("moves", None)
    return {"status": "ok", "state": state, "change": change, "reason": reason}


def region_feedback(state, region, rating):
    """The upper body, lower body or core rated on its own at the end of a week, so one region can go
    a set lighter (or one set further) than the week's target while the others carry on. The
    offset stays within the level's sets and at most 1 set above the target."""
    try:
        state = _normalise(state)
        _validate_state(dict(state, weeks_on_step=state.get("weeks_on_step", 0),
                             counts=state.get("counts") or {k: 0 for k in COUNT_KEYS}))
        if region not in REGIONS:
            raise ValueError("region must be upper, lower or core")
        if rating not in RATINGS:
            raise ValueError("rating must be too_easy, just_right or too_hard")
    except ValueError as exc:
        return {"status": "invalid_input", "error": str(exc), "state": deepcopy(state)}
    lo, hi = LEVEL_SETS[state["level"]]
    regions = state.setdefault("regions", {})
    offset = regions.get(region, 0)
    change = "none"
    if rating == "too_easy" and offset < REGION_OFFSET_MAX and (hi is None or state["sets"] + offset + 1 <= hi):
        offset, change = offset + 1, "one_more_set"
    elif rating == "too_hard" and state["sets"] + offset - 1 >= lo:
        offset, change = offset - 1, "one_set_fewer"
    if offset:
        regions[region] = offset
    else:
        regions.pop(region, None)
    if not regions:
        state.pop("regions", None)
    return {"status": "ok", "state": state, "change": change,
            "reason": rating if change != "none" else ("level_limit" if rating != "just_right" else "just_right")}


def after_break(state, weeks_off):
    """Coming back after a break: under 2 weeks, no change; 2 to 3 weeks, one step back; 4 to 7
    weeks, two steps back (a step back takes off a harder step, else a set, never below the level's
    minimum); 8 weeks or more, the start of the level below (Gentle: its start). The weekly reviews
    start again. Pending the trainer's review."""
    try:
        state = _normalise(state)
        _validate_state(state)
        if type(weeks_off) is not int or weeks_off < 0:
            raise ValueError("weeks_off must be a whole number of weeks, 0 or more")
    except ValueError as exc:
        return {"status": "invalid_input", "error": str(exc), "state": deepcopy(state)}
    old = deepcopy(state)
    if weeks_off < 2:
        return {"status": "ok", "state": old, "change": "none", "weeks_off": weeks_off, "steps_back": 0}
    if weeks_off >= 8:
        index = LEVELS.index(old["level"])
        new = initial_state(LEVELS[max(0, index - 1)])
        _carry_adjustments(old, new)
        return {"status": "ok", "state": new, "change": "down", "weeks_off": weeks_off,
                "steps_back": None, "level_changed": new["level"] != old["level"]}
    steps_back = 1 if weeks_off < 4 else 2
    s = deepcopy(old)
    lo = LEVEL_SETS[s["level"]][0]
    for _ in range(steps_back):
        if s["harder"] > 0:
            s["harder"] -= 1
        elif s["sets"] > lo:
            s["sets"] -= 1
        else:
            break
        s["step"] = max(1, s["step"] - 1)
    s["weeks_on_step"], s["counts"] = 0, {key: 0 for key in COUNT_KEYS}
    changed = (s["sets"], s["harder"]) != (old["sets"], old["harder"])
    return {"status": "ok", "state": s, "change": "down" if changed else "none", "weeks_off": weeks_off,
            "steps_back": steps_back, "level_changed": False}
