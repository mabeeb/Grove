"""Points on the server and the leaderboard (build queue item 6; `Backend and database.md` section 8).

Points: the phone's ledger already reaches the account with every other synced key. `count_ledger`
reads the awards in it, works every one out again with `Decision Model/points.py`, and keeps the ones
that pass as `events` rows of kind 'points'. The phone's own numbers are never used.

Boards: adults only, opt-in, one fresh start every Monday 00:00 Nigeria time. Other people see a
nickname, points, the streak and a country if one was picked, and nothing else.
"""

from contextlib import closing
from datetime import date, datetime, timedelta, timezone
import importlib.util
import json
import logging
from pathlib import Path
import re
import secrets
import sqlite3
import time
from typing import Any, Dict, List, Optional
import unicodedata

from apps.api import accounts

logger = logging.getLogger(__name__)

ROOT_DIR = Path(__file__).resolve().parents[2]
POINTS_KEY = "@workout_app_points"
ACTIVITY_KEY = "@workout_app_activity"
PLAN_KEY = "@workout_app_plan"
STREAK_KEYS = (ACTIVITY_KEY, PLAN_KEY)

RATINGS = ("too_easy", "just_right", "too_hard")
GROUP_SIZE = 30
# Someone who asked to delete their account disappears at once, not only after the 7 days.
_STAYING = "NOT EXISTS (SELECT 1 FROM users gone WHERE gone.id = m.user_id AND gone.delete_at IS NOT NULL)"
TOP = 50
CONSENT_VERSION = "2026-12-18-profiles-draft"  # says that members can open your profile
# A phone that was offline can still send what it earned up to two weeks ago.
LATE_MS = 14 * 24 * 3600 * 1000
EARLY_MS = 10 * 60 * 1000  # a phone clock a little ahead of the server's
MAX_REPORTS_PER_DAY = 20
DAY_MS = 24 * 3600 * 1000


def _load(name: str):
    spec = importlib.util.spec_from_file_location(name, ROOT_DIR / "Decision Model" / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


points = _load("points")
streaks = _load("streaks")


class LeaderboardError(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def _now_ms(now: Optional[datetime]) -> int:
    return int((now.timestamp() if now else time.time()) * 1000)


# ------------------------------------------------------------------ counting points

_REF = {
    "session": "day", "session_streak": "day", "checkin": "day",
    "review": "monday", "week_streak": "monday",
    "lesson": "lesson", "quiz": "lesson",
}


def _number(value: Any) -> Optional[float]:
    return value if isinstance(value, (int, float)) and not isinstance(value, bool) and value >= 0 else None


def _read_award(raw: Any) -> Optional[Dict[str, Any]]:
    """One ledger entry as an award, or None when it isn't a possible one."""
    if not isinstance(raw, dict) or not isinstance(raw.get("id"), str):
        return None
    kind, _, ref = raw["id"].partition(":")
    ref_type = _REF.get(kind)
    if not ref_type or not ref or len(ref) > 100:
        return None
    at = _number(raw.get("at"))
    if at is None:
        # Earned before 18 Dec 2026: the phone kept only the day, so it counts at midday.
        try:
            day = date.fromisoformat(str(raw.get("date")))
        except ValueError:
            return None
        at = datetime(day.year, day.month, day.day, 12, tzinfo=timezone.utc).timestamp() * 1000
    if ref_type != "lesson":
        try:
            ref_day = date.fromisoformat(ref)
            earned_on = datetime.fromtimestamp(at / 1000, timezone.utc).date()
        except (ValueError, OverflowError, OSError):
            return None
        away = (earned_on - ref_day).days
        # The person's own calendar day is never more than one away from the UTC day.
        if ref_type == "day" and abs(away) > 1:
            return None
        if ref_type == "monday" and (ref_day.weekday() != 0 or not -1 <= away <= 14):
            return None
    return {
        "id": raw["id"], "kind": kind, "ref": ref, "at": int(at),
        "days": raw.get("days"), "streak": _number(raw.get("streak")),
        "open": _number(raw.get("open")), "planned": _number(raw.get("planned")),
        "rating": raw.get("rating") if raw.get("rating") in RATINGS else None,
        "change": raw.get("change") if raw.get("change") in ("up", "down", "none") else None,
        # An old entry has no plan days; its own points say which split it was (30 = 2 days).
        "old_points": None if raw.get("at") is not None else _number(raw.get("points")),
    }


def points_versions(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    """The points values the Super admin has set, by the Monday each starts from (app_settings.py)."""
    return [{"from": r["week_start"], "rules": json.loads(r["rules"])}
            for r in conn.execute("SELECT week_start, rules FROM points_versions ORDER BY week_start")]


def count_ledger(
    user_id: str, ledger: Any, db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> int:
    """Count the awards in a phone's ledger that the server hasn't counted yet. Safe to repeat."""
    entries = ledger.get("events") if isinstance(ledger, dict) else None
    if not isinstance(entries, list):
        return 0
    now_ms = _now_ms(now)
    awards = [a for a in map(_read_award, entries) if a and now_ms - LATE_MS <= a["at"] <= now_ms + EARLY_MS]
    if not awards:
        return 0
    awards.sort(key=lambda a: (a["at"], points.KINDS.index(a["kind"])))
    accounts.init_db(db_path)
    added = 0
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")  # two saves at once must not both pass a weekly limit
        user = conn.execute("SELECT created_at FROM users WHERE id = ?", (user_id,)).fetchone()
        if not user:
            return 0
        counted = []
        for row in conn.execute(
            "SELECT id, occurred_at, payload FROM events WHERE user_id = ? AND kind = 'points'", (user_id,)
        ):
            payload = json.loads(row["payload"])
            counted.append({"id": row["id"].split("|", 1)[1], "kind": payload["kind"],
                            "points": payload["points"], "week": payload["week"]})
        seen = {c["id"] for c in counted}
        versions = points_versions(conn)
        lessons = {r["id"] for r in conn.execute("SELECT id FROM content_lessons")}
        for award in awards:
            if award["id"] in seen:
                continue
            if _REF[award["kind"]] == "lesson" and lessons and award["ref"] not in lessons:
                continue
            if award["kind"] == "session_streak" and f"session:{award['ref']}" not in seen:
                continue
            if award["kind"] == "session" and award["old_points"]:
                award["days"] = round(points.SESSION_WEEK / award["old_points"])
            if award["kind"] == "week_streak" and award["streak"] is not None:
                # Nobody's streak is longer than their account is old.
                weeks_here = (award["at"] - int(user["created_at"]) * 1000) // (7 * DAY_MS) + 2
                award["streak"] = min(award["streak"], max(1, weeks_here))
            week = points.week_key(award["at"])
            earned, _reason = points.decide(award, counted, points.rules_for(week, versions))
            if not earned:
                continue
            payload = {"kind": award["kind"], "points": earned, "week": week}
            if award["kind"] == "review":  # for the staff totals only (insights.py)
                payload.update({k: award[k] for k in ("rating", "change") if award[k]})
            conn.execute(
                """INSERT INTO events (id, user_id, kind, local_date, occurred_at, payload, created_at)
                   VALUES (?, ?, 'points', ?, ?, ?, ?)""",
                (f"{user_id}|{award['id']}", user_id,
                 award["ref"] if _REF[award["kind"]] == "day" else None, award["at"] // 1000,
                 json.dumps(payload, sort_keys=True), now_ms // 1000),
            )
            counted.append({"id": award["id"], "kind": award["kind"], "points": earned, "week": week})
            seen.add(award["id"])
            added += 1
    return added


# ------------------------------------------------------------------ streaks for the flame

_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]


def work_out_streak(activity: Any, plan: Any, today: date) -> tuple[int, Optional[str]]:
    """The session streak from the synced activity, and the last day it's alive without another
    session. The same history as the phone's buildHistory (utils/streaks.ts)."""
    if not isinstance(activity, dict) or not isinstance(plan, dict):
        return 0, None
    planned_days = {d.get("weekday") for d in plan.get("schedule") or [] if isinstance(d, dict)} & set(_WEEKDAYS)

    def days(key):
        out = set()
        for item in activity.get(key) or []:
            try:
                out.add(date.fromisoformat(item))
            except (TypeError, ValueError):
                continue
        return out

    done, protected = days("done"), days("protected")
    try:
        start = date.fromisoformat(activity.get("start"))
    except (TypeError, ValueError):
        return 0, None
    if not planned_days:
        return 0, None
    # The phone may already be on the next calendar day.
    today = max([today, *(d for d in done | protected if d <= today + timedelta(days=1))])
    history, day = [], max(start, today - timedelta(days=364))
    while day <= today:
        planned = _WEEKDAYS[day.weekday()] in planned_days
        if planned or day in done:
            history.append({"date": day.isoformat(), "planned": planned, "done": day in done,
                            "protected": day in protected and day not in done})
        day += timedelta(days=1)
    result = streaks.compute_streaks(history, today)
    if result.get("status") != "ok" or not result["session_streak"]:
        return 0, None
    until = today
    while not (_WEEKDAYS[until.weekday()] in planned_days and until not in done and until not in protected):
        until += timedelta(days=1)
    return result["session_streak"], until.isoformat()


def _refresh_streak(conn: sqlite3.Connection, user_id: str, now_ms: int) -> None:
    saved = {
        r["key"]: json.loads(r["value"])
        for r in conn.execute(
            "SELECT key, value FROM user_state WHERE user_id = ? AND key IN (?, ?)", (user_id, *STREAK_KEYS)
        )
    }
    today = _latest_day_still_today(now_ms)
    streak, until = work_out_streak(saved.get(ACTIVITY_KEY), saved.get(PLAN_KEY), today)
    conn.execute("UPDATE leaderboard_members SET streak = ?, streak_until = ? WHERE user_id = ?", (streak, until, user_id))


def _latest_day_still_today(now_ms: int) -> date:
    """The day it still is in the last time zone, so nobody loses a streak before their day is over."""
    return (datetime.fromtimestamp(now_ms / 1000, timezone.utc) - timedelta(hours=12)).date()


def state_saved(
    user_id: str, items: Dict[str, Any], db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> None:
    """After the phone saved to the account: count new points and refresh the flame. The save itself
    has already worked, so a problem here is logged and never reaches the person."""
    try:
        if POINTS_KEY in items:
            count_ledger(user_id, items[POINTS_KEY], db_path, now)
        if any(key in items for key in STREAK_KEYS):
            with closing(accounts.connect(db_path)) as conn, conn:
                if conn.execute("SELECT 1 FROM leaderboard_members WHERE user_id = ?", (user_id,)).fetchone():
                    _refresh_streak(conn, user_id, _now_ms(now))
    except Exception:  # noqa: BLE001
        logger.exception("Could not count points for the leaderboard")


# ------------------------------------------------------------------ nicknames and countries

# ISO 3166-1 codes; the names are in apps/web/data/countries.json (a test keeps the two the same).
COUNTRIES = frozenset(
    json.loads((Path(__file__).resolve().parent / "country_codes.json").read_text(encoding="utf-8"))
)

_LOOKALIKES = str.maketrans({"0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b",
                             "@": "a", "$": "s", "!": "i", "|": "i",
                             # Cyrillic and Greek letters that look like Latin ones
                             "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x", "і": "i",
                             "к": "k", "ѕ": "s", "α": "a", "ο": "o", "υ": "u", "ν": "v", "ρ": "p"})


# Refused in a name, but ordinary in a sentence: "you", "owner", "support", "shop".
_NAMES_ONLY = ("words that would look official", "adverts and contact details")


def _blocked_words(sentences: bool) -> tuple[List[str], List[str]]:
    words, skip = [], False
    for line in (Path(__file__).resolve().parent / "blocked_words.txt").read_text(encoding="utf-8").splitlines():
        if line.startswith("# ---"):
            skip = sentences and any(part in line for part in _NAMES_ONLY)
        elif line.strip() and not line.startswith("#") and not skip:
            words.append(line.strip().lower())
    return [w for w in words if not w.startswith("=")], [w[1:] for w in words if w.startswith("=")]


ANYWHERE, WHOLE_WORD = _blocked_words(False)
_IN_TEXT = _blocked_words(True)


def clean_nickname(raw: str) -> str:
    """The nickname as it will show, or a LeaderboardError when it can't be used."""
    name = re.sub(r"\s+", " ", unicodedata.normalize("NFKC", raw or "")).strip()
    # Letters of any language, with their marks (Yoruba tone and dot marks count as part of a letter).
    ok = all(c.isalnum() or c in " _-.'’" or unicodedata.category(c) in ("Mn", "Mc") for c in name)
    letters = [c for c in name if c.isalpha()]
    marks = sum(unicodedata.category(c) in ("Mn", "Mc") for c in name)
    if not ok or not letters or not name[0].isalnum() or not 2 <= len(name) - marks <= 20 or marks > 2 * len(letters):
        raise LeaderboardError("invalid_nickname")
    if sum(c.isdigit() for c in name) >= 7:  # a phone number
        raise LeaderboardError("invalid_nickname")
    if is_rude(name):
        raise LeaderboardError("nickname_not_allowed")
    return name


def is_rude(name: str, in_text: bool = False) -> bool:
    """Does a short name have a blocked word in it, spaced out, stretched or in look-alike letters?
    `in_text`: it's one word of a bio, a post or a comment, not a nickname."""
    anywhere, whole_word = _IN_TEXT if in_text else (ANYWHERE, WHOLE_WORD)
    plain = "".join(c for c in unicodedata.normalize("NFKD", name.lower()) if not unicodedata.combining(c))
    looks = plain.translate(_LOOKALIKES)
    # Stretched letters: "fuuuck" is checked with one u and with two.
    for text in {plain, looks, re.sub(r"(.)\1{2,}", r"\1", looks), re.sub(r"(.)\1{2,}", r"\1\1", looks)}:
        squeezed = re.sub(r"[\W_]+", "", text)
        parts = set(re.split(r"[\W_]+", text)) | {squeezed}
        if any(w in squeezed for w in anywhere) or any(w in parts for w in whole_word):
            return True
    return False


# ------------------------------------------------------------------ joining and leaving

def is_adult(date_of_birth: str, now: Optional[datetime] = None) -> bool:
    try:
        return accounts.age_on_date_of_birth(date_of_birth, now.date() if now else None) >= 18
    except accounts.AccountError:
        return False


def _adult(conn: sqlite3.Connection, user_id: str, now: Optional[datetime]) -> sqlite3.Row:
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user or not is_adult(user["date_of_birth"], now):
        raise LeaderboardError("adults_only")
    return user


def _member(conn: sqlite3.Connection, user_id: str) -> Optional[sqlite3.Row]:
    return conn.execute(
        "SELECT * FROM leaderboard_members WHERE user_id = ? AND left_at IS NULL", (user_id,)
    ).fetchone()


def _room_in_group(conn: sqlite3.Connection, group_id: int) -> bool:
    people = conn.execute(
        "SELECT COUNT(*) FROM leaderboard_members WHERE group_id = ? AND left_at IS NULL", (group_id,)
    ).fetchone()[0]
    return people < GROUP_SIZE


def _pick_group(conn: sqlite3.Connection, now_s: int) -> int:
    """The newest group while it has room, so a group is people who joined around the same time."""
    newest = conn.execute("SELECT MAX(id) FROM leaderboard_groups").fetchone()[0]
    if newest is not None and _room_in_group(conn, newest):
        return newest
    return conn.execute("INSERT INTO leaderboard_groups (created_at) VALUES (?)", (now_s,)).lastrowid


def membership(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        user = _adult(conn, user_id, now)
        row = _member(conn, user_id)
        profile = conn.execute("SELECT shown FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
    return {
        # Joined before members could open each other's profile: ask once, and show nothing until they say yes.
        "ask_to_show_profile": bool(row) and (profile is None or profile["shown"] is None),
        "member": {"nickname": row["nickname"], "country": row["country"]} if row else None,
        # What a moderator decided (admin, Requests). Never who reported it.
        "notice": None if not row else "hidden" if row["hidden_at"] else "nickname_reset" if row["nickname_reset_at"] else None,
        "suggested_nickname": user["nickname"],
    }


def join(
    user_id: str,
    nickname: str,
    country: Optional[str],
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """Join, or change the nickname or country of someone already in."""
    accounts.init_db(db_path)
    now_ms = _now_ms(now)
    now_s = now_ms // 1000
    if country is not None and country not in COUNTRIES:
        raise LeaderboardError("invalid_country")
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")  # two people at once must not both take the last place in a group
        _adult(conn, user_id, now)
        name = clean_nickname(nickname)
        before = conn.execute("SELECT * FROM leaderboard_members WHERE user_id = ?", (user_id,)).fetchone()
        if before and (before["refused_nickname"] or "").casefold() == name.casefold():
            raise LeaderboardError("nickname_not_allowed")
        if before and name != before["nickname"]:
            conn.execute("UPDATE leaderboard_members SET nickname_reset_at = NULL WHERE user_id = ?", (user_id,))
        if before and before["left_at"] is None:
            conn.execute(
                "UPDATE leaderboard_members SET nickname = ?, country = ? WHERE user_id = ?", (name, country, user_id)
            )
        elif before:
            group = before["group_id"] if _room_in_group(conn, before["group_id"]) else _pick_group(conn, now_s)
            conn.execute(
                """UPDATE leaderboard_members SET nickname = ?, country = ?, group_id = ?, joined_at = ?,
                   consent_version = ?, left_at = NULL WHERE user_id = ?""",
                (name, country, group, now_s, CONSENT_VERSION, user_id),
            )
        else:
            conn.execute(
                """INSERT INTO leaderboard_members
                   (user_id, member_id, nickname, country, group_id, joined_at, consent_version)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (user_id, f"m_{secrets.token_hex(8)}", name, country, _pick_group(conn, now_s), now_s, CONSENT_VERSION),
            )
        if not before or before["left_at"] is not None:  # the Join page says members can open your profile
            conn.execute(
                """INSERT INTO profiles (user_id, shown, updated_at) VALUES (?, 1, ?)
                   ON CONFLICT(user_id) DO UPDATE SET shown = COALESCE(shown, 1)""",
                (user_id, now_s),
            )
        _refresh_streak(conn, user_id, now_ms)
        saved = conn.execute(
            "SELECT value FROM user_state WHERE user_id = ? AND key = ?", (user_id, POINTS_KEY)
        ).fetchone()
    if saved:  # what was earned before the server counted points
        count_ledger(user_id, json.loads(saved["value"]), db_path, now)
    return membership(user_id, db_path, now)


def leave(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """Off every board at once. The nickname and country are erased; a moderator's "hidden" stays, so
    leaving and joining again doesn't undo it."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """UPDATE leaderboard_members SET left_at = ?, nickname = '', country = NULL, streak = 0,
               streak_until = NULL WHERE user_id = ? AND left_at IS NULL""",
            (_now_ms(now) // 1000, user_id),
        )


# ------------------------------------------------------------------ the boards

def board(
    user_id: str,
    which: str,
    period: str = "week",
    db_path: Optional[Path] = None,
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """One board as this member sees it: everyone in their group, or the top 50 and their own rank.
    Ties go to whoever got there first. People with no points yet have no rank."""
    if which not in ("group", "country", "everyone") or period not in ("week", "month"):
        raise LeaderboardError("unknown_board")
    if which == "group":
        period = "week"
    accounts.init_db(db_path)
    if which != "group":
        from apps.api import app_settings  # it imports this module

        if not app_settings.read(db_path)["rankings"]:
            raise LeaderboardError("rankings_off")
    now_ms = _now_ms(now)
    start = points.week_start(now_ms) if period == "week" else points.month_start(now_ms)
    adult_by = (now or datetime.now(timezone.utc)).date()
    try:
        adult_by = adult_by.replace(year=adult_by.year - 18)
    except ValueError:  # 29 February
        adult_by = adult_by.replace(year=adult_by.year - 18, day=28)
    with closing(accounts.connect(db_path)) as conn:
        _adult(conn, user_id, now)
        me = _member(conn, user_id)
        if not me:
            raise LeaderboardError("not_a_member")
        scope, args = "", []
        if which == "group":
            scope, args = "AND m.group_id = ?", [me["group_id"]]
        elif which == "country":
            if not me["country"]:
                raise LeaderboardError("no_country")
            scope, args = "AND m.country = ?", [me["country"]]
        rows = conn.execute(
            f"""SELECT m.user_id, m.member_id, m.nickname, m.country, m.streak, m.streak_until,
                       COALESCE(SUM(json_extract(e.payload, '$.points')), 0) AS points, MAX(e.occurred_at) AS last_at
                FROM leaderboard_members m
                JOIN users u ON u.id = m.user_id
                LEFT JOIN events e ON e.user_id = m.user_id AND e.kind = 'points'
                     AND e.occurred_at >= ? AND e.occurred_at <= ?
                WHERE m.left_at IS NULL AND {_STAYING} AND (m.hidden_at IS NULL OR m.user_id = ?)
                      AND u.date_of_birth <= ? {scope}
                GROUP BY m.user_id
                ORDER BY points DESC, last_at, m.joined_at, m.member_id""",
            (int(start.timestamp()), (now_ms + EARLY_MS) // 1000, user_id, adult_by.isoformat(), *args),
        ).fetchall()
        reported = {
            (r["target_user_id"], r["target_text"])
            for r in conn.execute(
                "SELECT target_user_id, target_text FROM reports WHERE reporter_id = ? AND target_type = 'nickname'",
                (user_id,),
            )
        }
    today = _latest_day_still_today(now_ms).isoformat()
    out, mine = [], {"rank": None, "points": 0}
    for index, row in enumerate(rows):
        you = row["user_id"] == user_id
        rank = index + 1 if row["points"] > 0 else None
        if you:
            mine = {"rank": rank, "points": row["points"]}
        if which != "group" and (rank is None or rank > TOP):
            continue
        out.append({
            "id": row["member_id"],
            "rank": rank,
            # Someone who reported a nickname doesn't see it again while staff check it.
            "nickname": None if (row["user_id"], row["nickname"]) in reported else row["nickname"],
            "country": row["country"],
            "points": row["points"],
            "streak": row["streak"] if row["streak_until"] and row["streak_until"] >= today else 0,
            "you": you,
        })
    return {
        "board": which,
        "period": period,
        "country": me["country"],
        "people": len(rows) if which == "group" else sum(1 for r in rows if r["points"] > 0),
        "you": mine,
        "rows": out,
    }


HIDE_AT = 3  # a picture or bio this many people reported is hidden for everyone until staff check it


def _other_member(conn: sqlite3.Connection, user_id: str, member_id: str, now: Optional[datetime]) -> sqlite3.Row:
    """Someone this person may look at: both are adults on the leaderboard, and staff haven't hidden them."""
    _adult(conn, user_id, now)
    if not _member(conn, user_id):
        raise LeaderboardError("not_a_member")
    row = conn.execute(
        f"""SELECT m.*, u.date_of_birth, p.bio, p.photo_version, p.shown FROM leaderboard_members m
           JOIN users u ON u.id = m.user_id LEFT JOIN profiles p ON p.user_id = m.user_id
           WHERE m.member_id = ? AND m.left_at IS NULL AND {_STAYING}""",
        (member_id,),
    ).fetchone()
    if not row or (row["hidden_at"] and row["user_id"] != user_id) or not is_adult(row["date_of_birth"], now):
        raise LeaderboardError("unknown_member")
    return row


def _what_shows(conn: sqlite3.Connection, viewer: str, row: sqlite3.Row) -> Dict[str, Optional[str]]:
    """The nickname, picture and bio as `viewer` sees them, after their own reports and everyone's."""
    out: Dict[str, Optional[str]] = {"nickname": row["nickname"], "picture": None, "bio": None}
    if row["shown"]:
        out.update(picture=str(row["photo_version"]) if row["photo_version"] else None, bio=row["bio"])
    for kind, text in list(out.items()):
        if text is None:
            continue
        seen = conn.execute(
            """SELECT SUM(reporter_id = ?) AS mine, SUM(status = 'open') AS open FROM reports
               WHERE target_type = ? AND target_user_id = ? AND target_text = ?""",
            (viewer, kind, row["user_id"], text),
        ).fetchone()
        if seen["mine"] or (kind != "nickname" and (seen["open"] or 0) >= HIDE_AT):
            out[kind] = None
    return out


def person(user_id: str, member_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Another member's profile: what they chose to show. Never age, gender, height, weight, state or email."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = _other_member(conn, user_id, member_id, now)
        shows = _what_shows(conn, user_id, row)
    today = _latest_day_still_today(_now_ms(now)).isoformat()
    return {
        "id": member_id, "nickname": shows["nickname"], "bio": shows["bio"], "photo": shows["picture"], "country": row["country"],
        "streak": row["streak"] if row["streak_until"] and row["streak_until"] >= today else 0,
        "joined": row["joined_at"], "you": row["user_id"] == user_id,
    }


def person_with_photo(user_id: str, member_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> str:
    """Whose picture to send, if this person may see it."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        row = _other_member(conn, user_id, member_id, now)
        if not _what_shows(conn, user_id, row)["picture"]:
            raise LeaderboardError("unknown_member")
        return row["user_id"]


def report(
    user_id: str, member_id: str, kind: str = "nickname", db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> None:
    """Report someone's nickname, picture or bio, as it is now."""
    accounts.init_db(db_path)
    if kind not in ("nickname", "picture", "bio"):
        raise LeaderboardError("unknown_member")
    now_s = _now_ms(now) // 1000
    with closing(accounts.connect(db_path)) as conn, conn:
        _adult(conn, user_id, now)
        if not _member(conn, user_id):
            raise LeaderboardError("not_a_member")
        target = _other_member(conn, user_id, member_id, now)
        text = _what_shows(conn, user_id, target)[kind]
        if target["user_id"] == user_id:
            raise LeaderboardError("unknown_member")
        if text is None:
            return  # already reported, or gone since
        today = conn.execute(
            "SELECT COUNT(*) FROM reports WHERE reporter_id = ? AND created_at > ?", (user_id, now_s - 24 * 3600)
        ).fetchone()[0]
        if today >= MAX_REPORTS_PER_DAY:
            raise LeaderboardError("too_many_reports")
        conn.execute(
            """INSERT OR IGNORE INTO reports (id, reporter_id, target_type, target_user_id, target_text, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (f"rep_{secrets.token_hex(8)}", user_id, kind, target["user_id"], text, now_s),
        )


# ------------------------------------------------------------------ for staff (item 7)

def staff_top(
    start_s: int, country: Optional[str], limit: int, db_path: Optional[Path] = None, now: Optional[datetime] = None
) -> List[Dict[str, Any]]:
    """The top of a board as everyone in the app sees it. Nicknames only, never who is behind one."""
    accounts.init_db(db_path)
    now_s = _now_ms(now) // 1000
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            f"""SELECT m.nickname, m.country, SUM(json_extract(e.payload, '$.points')) AS points, MAX(e.occurred_at) AS last_at
                FROM leaderboard_members m
                JOIN events e ON e.user_id = m.user_id AND e.kind = 'points' AND e.occurred_at BETWEEN ? AND ?
                WHERE m.left_at IS NULL AND {_STAYING} AND m.hidden_at IS NULL {"AND m.country = ?" if country else ""}
                GROUP BY m.user_id ORDER BY points DESC, last_at, m.joined_at, m.member_id LIMIT ?""",
            (start_s, now_s + EARLY_MS // 1000, *([country] if country else []), limit),
        ).fetchall()
    return [{"rank": i + 1, "nickname": r["nickname"], "country": r["country"], "points": r["points"]} for i, r in enumerate(rows)]


def open_reports(db_path: Optional[Path] = None) -> List[Dict[str, Any]]:
    """Reported nicknames staff haven't dealt with, newest first. Who reported them is never shown."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        rows = conn.execute(
            """SELECT r.target_text AS nickname, COUNT(*) AS reports, MAX(r.created_at) AS last_at,
                      MAX(m.nickname = r.target_text AND m.left_at IS NULL) AS still_used
               FROM reports r LEFT JOIN leaderboard_members m ON m.user_id = r.target_user_id
               WHERE r.status = 'open' AND r.target_type = 'nickname'
               GROUP BY r.target_user_id, r.target_text ORDER BY last_at DESC LIMIT 100"""
        ).fetchall()
    return [{"nickname": r["nickname"], "reports": r["reports"], "last_at": r["last_at"], "still_used": bool(r["still_used"])} for r in rows]
