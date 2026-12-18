"""Points for Workout App 1.0: the server's copy of the owner's approved table (28 Nov 2026,
`Backend and database.md` section 8). The phone has the same rules in `apps/web/utils/points.ts`;
`make_points_cases.py` writes shared cases that both sides must answer the same way.

An award is {"id": "<kind>:<what it's for>", "at": <ms since 1970>} plus, where it matters,
"days" (the plan's days a week), "streak" (the week streak), and "open" and "planned" (how long the
session was open and how long it was planned to take, in seconds). The points themselves are never
taken from the phone.

A rest-day walk (2 points, 3 a week) is in the approved table too, but the app can't log one yet,
so it's left out here and refused.
"""

from datetime import datetime, timedelta, timezone

SESSION_WEEK = 60  # shared by the planned sessions of a week, whatever the level
SESSION_STREAK_BONUS = 1
VALUES = {"checkin": 1, "review": 3, "lesson": 2, "quiz": 3}
WEEKLY_LIMITS = {"checkin": 6, "review": 1, "lesson": 3, "quiz": 3, "week_streak": 1}
KINDS = ("session", "session_streak", "week_streak", "checkin", "review", "lesson", "quiz")
WAT = timezone(timedelta(hours=1))  # Nigeria: UTC+1 all year


def week_start(at_ms):
    """The points week: 00:00 on Monday, Nigeria time."""
    day = datetime.fromtimestamp(at_ms / 1000, WAT).replace(hour=0, minute=0, second=0, microsecond=0)
    return day - timedelta(days=day.weekday())


def month_start(at_ms):
    return datetime.fromtimestamp(at_ms / 1000, WAT).replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def week_key(at_ms):
    return week_start(at_ms).date().isoformat()


def plan_days(value):
    try:
        return min(5, max(1, int(float(value) + 0.5)))
    except (TypeError, ValueError, OverflowError):
        return 1


def session_points(days):
    return SESSION_WEEK // plan_days(days)


def week_streak_bonus(weeks):
    return 5 + int(weeks) // 4 if isinstance(weeks, (int, float)) and weeks >= 1 else 0


def open_long_enough(open_seconds, planned_seconds):
    """A session counts only if it was open for at least half its planned time."""
    return open_seconds * 2 >= planned_seconds


def decide(award, counted):
    """The points an award earns, given the ones already counted ([{id, kind, points, week}]).
    Returns (points, reason): 0 points comes with "unknown", "already", "too_short" or "limit"."""
    kind = str(award.get("id", "")).partition(":")[0]
    if kind not in KINDS:
        return 0, "unknown"
    if any(c["id"] == award["id"] for c in counted):
        return 0, "already"
    week = week_key(award["at"])
    same = [c for c in counted if c["kind"] == kind and c["week"] == week]
    limit = WEEKLY_LIMITS.get(kind)
    points = VALUES.get(kind, 0)
    if kind == "session":
        open_for, planned = award.get("open"), award.get("planned")
        if open_for is not None and planned is not None and not open_long_enough(open_for, planned):
            return 0, "too_short"
        limit = plan_days(award.get("days"))
        # The week's sessions never earn more than 60 together, even if the plan's days change.
        points = min(session_points(award.get("days")), SESSION_WEEK - sum(c["points"] for c in same))
    elif kind == "session_streak":
        points = SESSION_STREAK_BONUS
    elif kind == "week_streak":
        points = week_streak_bonus(award.get("streak"))
    if points <= 0 or (limit is not None and len(same) >= limit):
        return 0, "limit"
    return points, "ok"
