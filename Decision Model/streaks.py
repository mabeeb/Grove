"""Streaks for Workout App 1.0 (owner decision, 23 Nov 2026).

Rules (see `Upgrades from Simple and Liftoff (23 Nov 2026).md`, section 4):
- The session streak counts planned sessions completed in a row. Rest days never break it.
- Health comes first: a planned day that the check-in turned into a rest day (unwell, something
  feels wrong, pain) is "protected". It never breaks the streak and never adds to it.
- A moved session counts on its new day: the app sends the planned days after any move.
- Extra workouts (anything not planned, such as focus workouts) neither add nor break.
- A planned session that wasn't done, wasn't protected and whose day is over ends the streak.
  Today's session can't end it before the day is over; until then the streak is "at risk".
- The week streak counts weeks (Monday to Sunday) in which every planned, unprotected session was
  done. A week with nothing planned neither adds nor breaks. Missing days in the history are
  treated as "nothing planned", so the app must send every planned day.

compute_streaks() is stateless: it works out everything from the history the app keeps.
"""

from datetime import date, timedelta

GOAL_WEEKS = (2, 4, 8)
MAX_HISTORY_DAYS = 800


def _invalid(message):
    return {"status": "invalid_input", "error": message}


def _parse(history, today):
    if type(today) is not date:
        raise ValueError("today must be the user's local calendar date")
    if not isinstance(history, list):
        raise ValueError("history must be a list of days")
    if len(history) > MAX_HISTORY_DAYS:
        raise ValueError(f"history may hold at most {MAX_HISTORY_DAYS} days")
    days = {}
    for item in history:
        if not isinstance(item, dict):
            raise ValueError("each history day must be an object")
        try:
            d = date.fromisoformat(item.get("date"))
        except (TypeError, ValueError):
            raise ValueError("each history day needs a date as YYYY-MM-DD")
        for key in ("planned", "done", "protected"):
            if key in item and type(item[key]) is not bool:
                raise ValueError(f"{key} must be true or false")
        if d in days:
            raise ValueError(f"{d.isoformat()} appears twice in the history")
        days[d] = {"planned": item.get("planned", False), "done": item.get("done", False),
                   "protected": item.get("protected", False)}
    return days


def _week_start(d):
    return d - timedelta(days=d.weekday())  # Monday


def compute_streaks(history, today, goal_weeks=None):
    """history: [{"date": "YYYY-MM-DD", "planned": bool, "done": bool, "protected": bool}, ...]
    for every planned day (and any day with a workout), in any order. today: the user's local date.
    goal_weeks: an optional streak goal of 2, 4 or 8 weeks."""
    try:
        days = _parse(history, today)
        if goal_weeks is not None and (type(goal_weeks) is not int or goal_weeks not in GOAL_WEEKS):
            raise ValueError("goal_weeks must be 2, 4 or 8")
    except ValueError as exc:
        return _invalid(str(exc))

    # Session streak
    current = best = 0
    last_event = None  # "done" or "missed"
    for d in sorted(k for k in days if k <= today):
        day = days[d]
        if not day["planned"]:
            continue  # rest days and extra workouts neither add nor break
        if day["done"]:
            current += 1
            best = max(best, current)
            last_event = "done"
        elif day["protected"]:
            continue
        elif d < today:
            current = 0
            last_event = "missed"
    today_day = days.get(today, {"planned": False, "done": False, "protected": False})
    at_risk = today_day["planned"] and not today_day["done"] and not today_day["protected"]

    # Week streak
    weeks = {}
    for d, day in days.items():
        if day["planned"] and not day["protected"]:
            weeks.setdefault(_week_start(d), []).append((d, day["done"]))
    this_week = _week_start(today)
    week_streak = best_week = 0
    for start in sorted(w for w in weeks if w <= this_week):
        sessions = weeks[start]
        complete = all(done for _, done in sessions)
        if start < this_week:
            week_streak = week_streak + 1 if complete else 0
        elif complete:
            week_streak += 1  # this week is already complete
        elif any(d < today and not done for d, done in sessions):
            week_streak = 0  # a session this week was missed: this week can't count
        best_week = max(best_week, week_streak)

    # This week, for the Home card
    week_days = [(d, days[d]) for d in days if _week_start(d) == this_week and days[d]["planned"]]
    needed = [(d, day) for d, day in week_days if not day["protected"]]
    summary = {
        "planned": len(needed),
        "done": sum(1 for _, day in needed if day["done"]),
        "protected": sum(1 for _, day in week_days if day["protected"] and not day["done"]),
        "left": sum(1 for d, day in needed if not day["done"] and d >= today),
    }

    goal = None
    if goal_weeks:
        goal = {"weeks": goal_weeks, "progress": min(week_streak, goal_weeks), "reached": week_streak >= goal_weeks}

    if today_day["planned"] and today_day["protected"] and not today_day["done"]:
        message = "Rest day for your health. Your streak is safe."
    elif at_risk and current:
        message = f"Today's session keeps your {current}-session streak going."
    elif current:
        message = f"{current} {'session' if current == 1 else 'sessions'} in a row."
    elif best and last_event == "missed":
        message = f"A new streak starts with your next session. Your best is {best} {'session' if best == 1 else 'sessions'}."
    else:
        message = "Your first session starts your streak."

    return {
        "status": "ok",
        "session_streak": current,
        "best_session_streak": best,
        "week_streak": week_streak,
        "best_week_streak": best_week,
        "at_risk": at_risk,
        "today": {"planned": today_day["planned"], "done": today_day["done"], "protected": today_day["protected"]},
        "this_week": summary,
        "goal": goal,
        "message": message,
    }
