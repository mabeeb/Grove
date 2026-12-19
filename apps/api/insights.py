"""The staff dashboards (build queue item 7; `Backend and database.md` section 11): totals only.

Nothing here returns a person's health answers, and no number about fewer than 10 people leaves the
server (owner, 18 Dec 2026: "yes"). Such a number is None, and the page says "Fewer than 10 people".
The one exception is how many accounts there are, which says nothing about anyone.

"Active" means the person did a check-in, finished a workout or earned a point.
"""

from contextlib import closing
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path
import sqlite3
import time
from typing import Any, Callable, Dict, List, Optional, Tuple

from apps.api import accounts, content_store, leaderboard

SMALLEST_GROUP = 10
CHART_DAYS = 30
LATE_DAYS = 15  # a phone that was offline can still send what it did up to two weeks ago
CACHE_SECONDS = 5 * 60
DAY = 24 * 3600
WAT = leaderboard.points.WAT
PERIODS = ("week", "month", "all")
LEVELS = (("g", "Gentle"), ("m", "Moderate"), ("c", "Challenging"))
AGES = (("13 to 17", 13, 17), ("18 to 34", 18, 34), ("35 to 64", 35, 64), ("65 and over", 65, 200))
REVIEWS = (("too_hard", "Too hard"), ("just_right", "Just right"), ("too_easy", "Too easy"))

_cache: Dict[Tuple[str, ...], Tuple[float, Any]] = {}


def cached(key: Tuple[str, ...], work: Callable[[], Any]) -> Any:
    """Keeps an answer for 5 minutes, so a dashboard left open never slows the app down."""
    key = (str(accounts.default_db_path()), *key)
    kept = _cache.get(key)
    if kept and time.time() - kept[0] < CACHE_SECONDS:
        return kept[1]
    answer = work()
    _cache[key] = (time.time(), answer)
    return answer


# ------------------------------------------------------------------ never about fewer than 10 people

def enough(number: int, people: Optional[int] = None) -> Optional[int]:
    """The number, or None when fewer than 10 people are behind it (they are the number itself, unless
    `people` says how many)."""
    return number if (number if people is None else people) >= SMALLEST_GROUP else None


def percent(part: int, whole: int, people: int) -> Optional[int]:
    return round(100 * part / whole) if whole and people >= SMALLEST_GROUP else None


def shares(groups: List[Tuple[str, int]]) -> Dict[str, Any]:
    """Groups as shares of 100. Small groups are left out of the sum too: otherwise what's missing from
    100% would give them away."""
    shown = [(label, n) for label, n in groups if n >= SMALLEST_GROUP]
    total = sum(n for _, n in shown)
    return {
        "rows": [{"label": label, "percent": round(100 * n / total)} for label, n in shown],
        "some_hidden": any(0 < n < SMALLEST_GROUP for _, n in groups),
    }


def change(now_value: Optional[int], before: Optional[int]) -> Optional[int]:
    return round(100 * (now_value - before) / before) if now_value is not None and before else None


# ------------------------------------------------------------------ periods (Nigeria time, like the boards)

def period_start(period: str, now: datetime) -> int:
    now_ms = int(now.timestamp() * 1000)
    if period == "week":
        return int(leaderboard.points.week_start(now_ms).timestamp())
    if period == "month":
        return int(leaderboard.points.month_start(now_ms).timestamp())
    return 0


def _before(period: str, now: datetime) -> Optional[Tuple[int, int]]:
    """The same stretch of the week or month before, so Tuesday is compared with Tuesday."""
    start, end = period_start(period, now), int(now.timestamp())
    if period == "week":
        return start - 7 * DAY, end - 7 * DAY
    if period == "month":
        earlier = int(leaderboard.points.month_start((start - DAY) * 1000).timestamp())
        return earlier, min(earlier + end - start, start)
    return None


def _day(seconds: float) -> date:
    return datetime.fromtimestamp(seconds, WAT).date()


def _day_start(day: date) -> int:
    return int(datetime(day.year, day.month, day.day, tzinfo=WAT).timestamp())


# ------------------------------------------------------------------ daily_stats

_DAY_OF = "date({column} + 3600, 'unixepoch')"  # Nigeria is UTC+1 all year


def build_daily_stats(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> int:
    """Fills in the days that ended since the last time, and works out the last two weeks again for phones
    that were offline. It runs when a dashboard opens, at most once a day, so no nightly job can fail
    unseen. Returns how many days it wrote."""
    now = now or datetime.now(timezone.utc)
    now_s = int(now.timestamp())
    today = _day(now_s)
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        last = conn.execute("SELECT MAX(built_at) AS at, MAX(date) AS day FROM daily_stats").fetchone()
        if last["at"] is not None and last["at"] >= _day_start(today):
            return 0
        first = conn.execute("SELECT MIN(created_at) FROM users").fetchone()[0]
        if first is None:
            return 0
        begin = _day(first)
        if last["day"]:
            begin = max(begin, date.fromisoformat(last["day"]) - timedelta(days=LATE_DAYS))
        span = (_day_start(begin), _day_start(today))
        found: Dict[Tuple[str, str], Tuple[int, int]] = {}
        for row in conn.execute(
            f"SELECT {_DAY_OF.format(column='created_at')} AS day, COUNT(*) AS n FROM users WHERE created_at >= ? AND created_at < ? GROUP BY day", span
        ):
            found[(row["day"], "signups")] = (row["n"], row["n"])
        for row in conn.execute(
            f"""SELECT {_DAY_OF.format(column='occurred_at')} AS day, COUNT(DISTINCT user_id) AS people
                FROM events WHERE occurred_at >= ? AND occurred_at < ? GROUP BY day""", span
        ):
            found[(row["day"], "active")] = (row["people"], row["people"])
        for row in conn.execute(
            f"""SELECT {_DAY_OF.format(column='occurred_at')} AS day, kind, COUNT(*) AS n, COUNT(DISTINCT user_id) AS people
                FROM events WHERE kind IN ('workout_done', 'checkin') AND occurred_at >= ? AND occurred_at < ?
                GROUP BY day, kind""", span
        ):
            found[(row["day"], "workouts" if row["kind"] == "workout_done" else "checkins")] = (row["n"], row["people"])
        days = (today - begin).days
        for offset in range(days):
            day = (begin + timedelta(days=offset)).isoformat()
            for metric in ("signups", "active", "workouts", "checkins"):
                value, people = found.get((day, metric), (0, 0))
                conn.execute(
                    "INSERT OR REPLACE INTO daily_stats (date, metric, value, people, built_at) VALUES (?, ?, ?, ?, ?)",
                    (day, metric, value, people, now_s),
                )
    return days


def daily(metric: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """The last 30 finished days of one measure, for a line chart."""
    today = _day((now or datetime.now(timezone.utc)).timestamp())
    with closing(accounts.connect(db_path)) as conn:
        rows = {
            r["date"]: enough(r["value"], r["people"])
            for r in conn.execute(
                "SELECT date, value, people FROM daily_stats WHERE metric = ? AND date >= ?",
                (metric, (today - timedelta(days=CHART_DAYS)).isoformat()),
            )
        }
    days = [(today - timedelta(days=n)).isoformat() for n in range(CHART_DAYS, 0, -1)]
    return [{"date": day, "value": rows.get(day)} for day in days]


# ------------------------------------------------------------------ the pages

def _count(conn: sqlite3.Connection, sql: str, *args: Any) -> int:
    return int(conn.execute(sql, args).fetchone()[0] or 0)


def _active(conn: sqlite3.Connection, start: int, end: int) -> int:
    return _count(conn, "SELECT COUNT(DISTINCT user_id) FROM events WHERE occurred_at >= ? AND occurred_at <= ?", start, end)


def _signups(conn: sqlite3.Connection, start: int, end: int) -> int:
    return _count(conn, "SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at <= ?", start, end)


def _workouts(conn: sqlite3.Connection, start: int, end: int) -> Tuple[int, int]:
    row = conn.execute(
        "SELECT COUNT(*) AS n, COUNT(DISTINCT user_id) AS people FROM events WHERE kind = 'workout_done' AND occurred_at >= ? AND occurred_at <= ?",
        (start, end),
    ).fetchone()
    return row["n"], row["people"]


def _read(value: Optional[str]) -> Dict[str, Any]:
    try:
        parsed = json.loads(value) if value else {}
    except ValueError:
        return {}
    return parsed if isinstance(parsed, dict) else {}


def _sessions_kept(conn: sqlite3.Connection, start: date, today: date) -> Dict[str, int]:
    """Planned sessions and how many were done, for everyone whose plan is on the server: the same days
    the phone counts (utils/streaks.ts). A rest day for health isn't a missed session, and today's
    session counts only once it's done."""
    out = {"planned": 0, "done": 0, "people": 0, "rest_days": 0, "rest_people": 0}
    weekdays = leaderboard._WEEKDAYS
    for row in conn.execute(
        """SELECT a.value AS activity, json_extract(p.value, '$.schedule') AS schedule
           FROM user_state a JOIN user_state p ON p.user_id = a.user_id AND p.key = ?
           WHERE a.key = ? AND json_extract(p.value, '$.status') = 'plan'""",
        (leaderboard.PLAN_KEY, leaderboard.ACTIVITY_KEY),
    ):
        activity = _read(row["activity"])
        try:
            first = max(start, date.fromisoformat(activity.get("start")))
            plan_days = {d.get("weekday") for d in json.loads(row["schedule"] or "[]") if isinstance(d, dict)}
        except (TypeError, ValueError):
            continue
        done = {d for d in activity.get("done") or [] if isinstance(d, str)}
        protected = {d for d in activity.get("protected") or [] if isinstance(d, str)}
        first = max(first, today - timedelta(days=364))
        planned = kept = rest = 0
        for offset in range((today - first).days + 1):
            day = first + timedelta(days=offset)
            iso = day.isoformat()
            if iso in protected and iso not in done:
                rest += 1
            elif weekdays[day.weekday()] in plan_days and (iso in done or day < today):
                planned += 1
                kept += iso in done
        out["planned"] += planned
        out["done"] += kept
        out["people"] += planned > 0
        out["rest_days"] += rest
        out["rest_people"] += rest > 0
    return out


def _members(conn: sqlite3.Connection) -> List[sqlite3.Row]:
    return conn.execute(
        "SELECT country, COUNT(*) AS n FROM leaderboard_members WHERE left_at IS NULL GROUP BY country ORDER BY n DESC, country"
    ).fetchall()


def overview(period: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    now = now or datetime.now(timezone.utc)
    build_daily_stats(db_path, now)
    content_store.ensure_seeded(db_path)
    start, end = period_start(period, now), int(now.timestamp())
    with closing(accounts.connect(db_path)) as conn:
        active, signups = _active(conn, start, end), _signups(conn, start, end)
        workouts, workout_people = _workouts(conn, start, end)
        active_change = signups_change = workouts_change = None
        before = _before(period, now)
        if before:
            active_change = change(enough(active), enough(_active(conn, *before)))
            signups_change = change(enough(signups), enough(_signups(conn, *before)))
            old, old_people = _workouts(conn, *before)
            workouts_change = change(enough(workouts, workout_people), enough(old, old_people))
        finished = _count(
            conn,
            """SELECT COUNT(*) FROM users u WHERE u.created_at >= ? AND u.created_at <= ?
               AND EXISTS (SELECT 1 FROM user_state s WHERE s.user_id = u.id AND s.key = ?)""",
            start, end, leaderboard.PLAN_KEY,
        )
        # People whose second week (days 8 to 14) is over, so everyone had the same chance to come back.
        cohort = (max(0, start - 14 * DAY), end - 14 * DAY)
        joined = _signups(conn, *cohort)
        returned = _count(
            conn,
            """SELECT COUNT(*) FROM users u WHERE u.created_at >= ? AND u.created_at <= ? AND EXISTS (
                 SELECT 1 FROM events e WHERE e.user_id = u.id
                 AND e.occurred_at >= u.created_at + ? AND e.occurred_at < u.created_at + ?)""",
            *cohort, 7 * DAY, 14 * DAY,
        )
        kept = _sessions_kept(conn, _day(start), _day(end))
        members = _members(conn)
        library = {r["status"]: r["n"] for r in conn.execute("SELECT status, COUNT(*) AS n FROM content_exercises GROUP BY status")}
        lessons = {r["status"]: r["n"] for r in conn.execute("SELECT status, COUNT(*) AS n FROM content_lessons GROUP BY status")}
        reading = conn.execute(
            """SELECT json_extract(payload, '$.kind') AS what, COUNT(DISTINCT user_id) AS people FROM events
               WHERE kind = 'points' AND occurred_at >= ? AND occurred_at <= ? GROUP BY what""",
            (start, end),
        ).fetchall()
        people_reading = {r["what"]: r["people"] for r in reading}
        total = _count(conn, "SELECT COUNT(*) FROM users")
    top_country = next((r for r in members if r["country"]), None)
    return {
        "period": period,
        "tiles": {
            "active": {"value": enough(active), "change": active_change},
            "signups": {"value": enough(signups), "change": signups_change},
            "workouts": {"value": enough(workouts, workout_people), "change": workouts_change},
            "finished_questions": {"value": percent(finished, signups, signups)},
            "back_in_week_2": {"value": percent(returned, joined, joined)},
        },
        "charts": {"signups": daily("signups", db_path, now), "active": daily("active", db_path, now)},
        "people": {"accounts": total},
        "training": {"sessions_kept": percent(kept["done"], kept["planned"], kept["people"])},
        "leaderboard": {
            "members": enough(sum(r["n"] for r in members)),
            "top_country": top_country["country"] if top_country and enough(top_country["n"]) else None,
            "top_country_members": enough(top_country["n"]) if top_country else None,
        },
        "library": {"published": library.get("published", 0), "drafts": library.get("draft", 0), "in_review": library.get("in_review", 0), "paused": library.get("paused", 0)},
        "lessons": {
            "published": lessons.get("published", 0),
            "drafts": lessons.get("draft", 0),
            "in_review": lessons.get("in_review", 0),
            "readers": enough(people_reading.get("lesson", 0)),
            "quiz_passers": enough(people_reading.get("quiz", 0)),
        },
        "updated_at": end,
    }


def people(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    now = now or datetime.now(timezone.utc)
    build_daily_stats(db_path, now)
    start, end, today = period_start("week", now), int(now.timestamp()), _day(now.timestamp())
    ages: Dict[str, int] = {label: 0 for label, _, _ in AGES}
    waiting = 0
    with closing(accounts.connect(db_path)) as conn:
        for row in conn.execute("SELECT date_of_birth, sync_allowed, COUNT(*) AS n FROM users GROUP BY date_of_birth, sync_allowed"):
            try:
                age = accounts.age_on_date_of_birth(row["date_of_birth"], today)
            except accounts.AccountError:
                continue
            for label, low, high in AGES:
                if low <= age <= high:
                    ages[label] += row["n"]
            if 13 <= age <= 17 and not row["sync_allowed"]:
                waiting += row["n"]
        total = _count(conn, "SELECT COUNT(*) FROM users")
        new, active = _signups(conn, start, end), _active(conn, start, end)
        members = _members(conn)
    countries = [r for r in members if r["country"]]
    everyone = sum(r["n"] for r in members)
    sharing = sum(r["n"] for r in countries)
    return {
        "accounts": total,
        "new": enough(new),
        "active": enough(active),
        "teens_waiting": enough(waiting),
        "signups": daily("signups", db_path, now),
        "ages": shares([(label, ages[label]) for label, _, _ in AGES]),
        "countries": {
            "shared_percent": percent(sharing, everyone, everyone),
            "rows": [{"country": r["country"], "members": r["n"]} for r in countries if enough(r["n"])][:20],
            "some_hidden": any(not enough(r["n"]) for r in countries),
        },
        "updated_at": end,
    }


def training(period: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    now = now or datetime.now(timezone.utc)
    build_daily_stats(db_path, now)
    start, end = period_start(period, now), int(now.timestamp())
    with closing(accounts.connect(db_path)) as conn:
        workouts, workout_people = _workouts(conn, start, end)
        with_checkin = _count(
            conn,
            """SELECT COUNT(*) FROM events w WHERE w.kind = 'workout_done' AND w.occurred_at >= ? AND w.occurred_at <= ?
               AND EXISTS (SELECT 1 FROM events c WHERE c.user_id = w.user_id AND c.kind = 'checkin'
                           AND COALESCE(c.local_date, date(c.occurred_at, 'unixepoch')) = w.local_date)""",
            start, end,
        )
        checkins = conn.execute(
            """SELECT COUNT(*) AS n, COUNT(DISTINCT user_id) AS people,
                      SUM(COALESCE(json_extract(payload, '$.checkin.go_lighter_selected'), 0)) AS lighter
               FROM events WHERE kind = 'checkin' AND occurred_at >= ? AND occurred_at <= ?""",
            (start, end),
        ).fetchone()
        kept = _sessions_kept(conn, _day(start), _day(end))
        plans = conn.execute(
            """SELECT json_extract(value, '$.status') AS status, json_extract(value, '$.level') AS level,
                      json_array_length(value, '$.schedule') AS days, COUNT(*) AS n
               FROM user_state WHERE key = ? GROUP BY status, level, days""",
            (leaderboard.PLAN_KEY,),
        ).fetchall()
        reviews = conn.execute(
            """SELECT json_extract(payload, '$.rating') AS rating, json_extract(payload, '$.change') AS change,
                      COUNT(*) AS n, COUNT(DISTINCT user_id) AS people
               FROM events WHERE kind = 'points' AND json_extract(payload, '$.kind') = 'review'
               AND occurred_at >= ? AND occurred_at <= ? GROUP BY rating, change""",
            (start, end),
        ).fetchall()
        review_people = _count(
            conn,
            """SELECT COUNT(DISTINCT user_id) FROM events WHERE kind = 'points' AND json_extract(payload, '$.kind') = 'review'
               AND occurred_at >= ? AND occurred_at <= ?""",
            start, end,
        )
    live = [r for r in plans if r["status"] == "plan"]
    on_hold = sum(r["n"] for r in plans if r["status"] not in ("plan", "incomplete_answers", None))
    add = lambda rows, key, value, column="n": sum(r[column] for r in rows if r[key] == value)
    return {
        "period": period,
        "sessions": enough(workouts, workout_people),
        "sessions_kept": percent(kept["done"], kept["planned"], kept["people"]),
        "with_checkin": percent(with_checkin, workouts, workout_people),
        "went_lighter": percent(checkins["lighter"] or 0, checkins["n"], checkins["people"]),
        "plans_on_hold": enough(on_hold),
        "rest_days": enough(kept["rest_days"], kept["rest_people"]),
        "levels": shares([(label, add(live, "level", code)) for code, label in LEVELS]),
        "days": shares([(f"{n} day{'' if n == 1 else 's'}", add(live, "days", n)) for n in range(1, 8) if add(live, "days", n)]),
        "reviews": {
            "count": enough(sum(r["n"] for r in reviews), review_people),
            "ratings": shares([(label, add(reviews, "rating", code, "people")) for code, label in REVIEWS]),
            "up": enough(add(reviews, "change", "up"), add(reviews, "change", "up", "people")),
            "down": enough(add(reviews, "change", "down"), add(reviews, "change", "down", "people")),
        },
        "updated_at": end,
    }


def leaderboard_page(
    period: str, country: Optional[str] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> Dict[str, Any]:
    """What the boards show, in one place. The nicknames here are the ones members chose to show
    everyone; how many members a small country has is still hidden."""
    now = now or datetime.now(timezone.utc)
    accounts.init_db(db_path)
    start, end = period_start(period, now), int(now.timestamp())
    with closing(accounts.connect(db_path)) as conn:
        members = _members(conn)
        active_members = _count(
            conn,
            """SELECT COUNT(DISTINCT e.user_id) FROM events e JOIN leaderboard_members m ON m.user_id = e.user_id AND m.left_at IS NULL
               WHERE e.occurred_at >= ? AND e.occurred_at <= ?""", start, end,
        )
        active = _active(conn, start, end)
    countries = [r for r in members if r["country"]]
    top = lambda code, limit: leaderboard.staff_top(start, code, limit, db_path, now)
    return {
        "period": period,
        "members": enough(sum(r["n"] for r in members)),
        "share_of_active": percent(active_members, active, active),
        "shared_country": enough(sum(r["n"] for r in countries)),
        "countries": len(countries),
        "leaders": [
            {"country": r["country"], "members": enough(r["n"]), "leader": next(iter(top(r["country"], 1)), None)}
            for r in countries
        ],
        "nigeria": top("NG", 10),
        "world": top(None, 10),
        "country": {"code": country, "rows": top(country, 50)} if country else None,
        "reports": leaderboard.open_reports(db_path),
        "updated_at": end,
    }


# ------------------------------------------------------------------ find a person (users.view)

def _mask(email: str) -> str:
    name, _, domain = email.partition("@")
    return f"{name[:1]}***@{domain}"


def find_people(text: str, db_path: Optional[Path] = None, with_id: bool = False) -> List[Dict[str, Any]]:
    """Account details only: a nickname (any part) or a whole email address. The email stays masked, and
    there's nothing here about health, plans or progress. `with_id` is for staff who may delete an account."""
    wanted = (text or "").strip().lower()
    if len(wanted) < 2:
        return []
    accounts.init_db(db_path)
    by_email = "@" in wanted
    like = "%" + wanted.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            f"""SELECT u.id, u.nickname, u.email, u.verified, u.created_at, u.delete_at,
                       (SELECT GROUP_CONCAT(r.name, ', ') FROM staff s JOIN staff_roles sr ON sr.staff_id = s.id
                        JOIN roles r ON r.id = sr.role_id WHERE s.email = u.email AND s.status = 'active') AS staff
                FROM users u WHERE {"u.email = ?" if by_email else "LOWER(u.nickname) LIKE ? ESCAPE '\\'"}
                ORDER BY u.created_at DESC LIMIT 20""",
            (wanted if by_email else like,),
        ).fetchall()
    return [
        {"nickname": r["nickname"], "email": _mask(r["email"]), "status": "Being deleted" if r["delete_at"] is not None else "Active" if r["verified"] else "Email not verified",
         "joined": r["created_at"], "staff": r["staff"], **({"id": r["id"]} if with_id else {})}
        for r in rows
    ]
