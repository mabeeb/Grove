"""Community (build queue item 8): adults share workouts and cheer each other on.
Plan: `Community (12 Nov 2026).md`.

Every call starts at `_enter`, which checks the switch, the age, the membership and the rules on the
server, whatever the app shows. Other people's phones get a nickname and a member_id, never a user id,
age, place, level, points or health answer. Nothing here earns points.
"""

from collections import Counter
from contextlib import closing
from datetime import datetime, timedelta
import json
from pathlib import Path
import re
import secrets
import sqlite3
import time
from typing import Any, Dict, List, Optional
import unicodedata

from apps.api import accounts, app_settings, leaderboard, mailer

# DRAFT wording (19 Dec 2026), waiting for the owner's OK and a legal review. Changing a rule means a new
# version, and everyone is asked to agree again.
RULES_VERSION = "2026-12-19-draft"
RULES = [
    "Be kind. Cheer effort, and never comment on anyone's body or looks.",
    "Say what worked for you. For pain, illness, medicine or pregnancy, tell people to see a doctor.",
    "No crash diets, starving or hurting yourself.",
    "Keep private things private. No phone numbers, addresses or stories about other people.",
    "No selling, adverts or links.",
    "Nothing hateful, sexual or threatening.",
]
REASONS = {
    "rude": "Rude or bullying", "hate": "Hate or harassment", "unsafe": "Unsafe exercise or health advice", "spam": "Selling or spam",
    "private": "Someone's private details", "sexual": "Sexual content", "other": "Something else",
}
REACTIONS = ("well_done", "strong", "keep_going")
TEXT_MAX, NOTE_MAX = 280, 200
DAY = 86400
POSTS_A_DAY, COMMENTS_A_DAY, REPORTS_A_DAY = 3, 30, 20
HIDE_AT = 3  # different people whose reports hide something until a moderator looks
WRONG_REPORTS = 5  # reports dismissed in 30 days before someone's reports stop hiding things
SHOWN_DAYS, KEPT_DAYS = 30, 90
PAGE = 20
MUTE_DAYS = 7


class CommunityError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


GONE = ("not_found", "That isn't here any more.", 404)


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


def _id(kind: str) -> str:
    return f"{kind}_{secrets.token_hex(10)}"


# The nickname is the leaderboard's while the person is on it, so the two are always the same one.
_NAME = "COALESCE((SELECT l.nickname FROM leaderboard_members l WHERE l.user_id = m.user_id AND l.left_at IS NULL), m.nickname)"
_IN = ("m.left_at IS NULL AND m.status = 'active' "
       "AND " + leaderboard._STAYING)


# ------------------------------------------------------------------ who may come in

def _person(conn: sqlite3.Connection, user_id: str, now: Optional[datetime]) -> sqlite3.Row:
    if not app_settings._read(conn)["community"]:
        raise CommunityError("community_off", "The community is closed for now.", 403)
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user or not leaderboard.is_adult(user["date_of_birth"], now):
        raise CommunityError("adults_only", "The community is for ages 18 and over.", 403)
    return user


def _enter(conn: sqlite3.Connection, user_id: str, now: Optional[datetime], write: bool = False) -> sqlite3.Row:
    _person(conn, user_id, now)
    me = conn.execute("SELECT * FROM community_members WHERE user_id = ?", (user_id,)).fetchone()
    if me and me["status"] == "removed":
        raise CommunityError("removed", "You can't use the community any more.", 403)
    if not me or me["left_at"] is not None:
        raise CommunityError("not_a_member", "Join the community first.", 403)
    if me["rules_version"] != RULES_VERSION:
        raise CommunityError("new_rules", "The rules have changed. Please read them again.", 403)
    if write and (me["muted_until"] or 0) > _now(now):
        raise CommunityError("muted", "You can read, but not post, comment or react for now.", 403)
    return me


def membership(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        user = _person(conn, user_id, now)
        me = conn.execute(f"SELECT m.*, {_NAME} AS name FROM community_members m WHERE m.user_id = ?", (user_id,)).fetchone()
        board = conn.execute("SELECT nickname FROM leaderboard_members WHERE user_id = ? AND left_at IS NULL", (user_id,)).fetchone()
        inside = bool(me) and me["left_at"] is None and me["status"] == "active"
        new_comments = conn.execute(
            """SELECT COUNT(*) FROM community_comments c JOIN community_posts p ON p.id = c.post_id
               WHERE p.author_id = ? AND p.status = 'visible' AND c.author_id != ? AND c.status = 'visible' AND c.created_at > ?""",
            (user_id, user_id, me["seen_at"]),
        ).fetchone()[0] if inside and me["dot_on"] else 0
        waiting = len(_notices(conn, user_id)) if me else 0
    return {
        "member": {
            "nickname": me["name"], "dot_on": bool(me["dot_on"]),
            "muted_until": me["muted_until"] if (me["muted_until"] or 0) > _now(now) else None,
            "new_rules": me["rules_version"] != RULES_VERSION,
        } if inside else None,
        "removed": bool(me) and me["status"] == "removed",
        "suggested_nickname": board["nickname"] if board else user["nickname"],
        "on_leaderboard": bool(board),
        "new_comments": new_comments,
        "notices": waiting,
        "rules": RULES,
        "rules_version": RULES_VERSION,
    }


def _set_nickname(user_id: str, raw: str, me: Optional[sqlite3.Row], db_path: Optional[Path], now: Optional[datetime]) -> str:
    """Checked like on the leaderboard, and changed there too."""
    try:
        name = leaderboard.clean_nickname(raw)
        if me and (me["refused_nickname"] or "").casefold() == name.casefold():
            raise leaderboard.LeaderboardError("nickname_not_allowed")
        on_board = leaderboard.membership(user_id, db_path, now)["member"]
        if on_board and on_board["nickname"] != name:
            leaderboard.join(user_id, name, on_board["country"], db_path, now)
    except leaderboard.LeaderboardError as err:
        messages = {"invalid_nickname": "Use 2 to 20 letters or numbers for your nickname.", "nickname_not_allowed": "Please choose a different nickname."}
        raise CommunityError(err.code, messages.get(err.code, "Please choose a different nickname."))
    return name


def join(user_id: str, nickname: str, rules_version: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Join, come back, or agree to new rules."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn:
        _person(conn, user_id, now)
        me = conn.execute("SELECT * FROM community_members WHERE user_id = ?", (user_id,)).fetchone()
    if me and me["status"] == "removed":
        raise CommunityError("removed", "You can't use the community any more.", 403)
    if rules_version != RULES_VERSION:
        raise CommunityError("new_rules", "The rules have changed. Please read them again.", 409)
    name = _set_nickname(user_id, nickname, me, db_path, now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """INSERT INTO community_members (user_id, member_id, nickname, rules_version, agreed_at, joined_at, seen_at) VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET nickname = excluded.nickname, rules_version = excluded.rules_version, agreed_at = excluded.agreed_at,
               joined_at = CASE WHEN left_at IS NULL THEN joined_at ELSE excluded.joined_at END, left_at = NULL""",
            (user_id, _id("c"), name, RULES_VERSION, now_s, now_s, now_s),
        )
    return membership(user_id, db_path, now)


def change(user_id: str, nickname: Optional[str] = None, dot_on: Optional[bool] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        me = _enter(conn, user_id, now)
    name = _set_nickname(user_id, nickname, me, db_path, now) if nickname is not None else me["nickname"]
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("UPDATE community_members SET nickname = ?, dot_on = ? WHERE user_id = ?",
                     (name, int(me["dot_on"] if dot_on is None else dot_on), user_id))
    return membership(user_id, db_path, now)


def leave(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """Hidden at once, and deleted within 30 days (`tidy`). Works even when the community is closed."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("UPDATE community_members SET left_at = ? WHERE user_id = ? AND left_at IS NULL", (now_s, user_id))
        for table in ("community_posts", "community_comments"):
            conn.execute(f"UPDATE {table} SET status = 'deleted', changed_at = ? WHERE author_id = ? AND status IN ('visible', 'auto_hidden')", (now_s, user_id))
        conn.execute("DELETE FROM community_reactions WHERE user_id = ?", (user_id,))


def seen(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("UPDATE community_members SET seen_at = ? WHERE user_id = ?", (_now(now), user_id))


# ------------------------------------------------------------------ what may be written

# Starts like a phone number (0803..., +234..., 234...) and goes on for 9 more digits, whatever is between
# them; or any 9 digits in a row. "3 sets of 12" and "10 20 30 40 50" are fine.
_PHONE = re.compile(r"(?<!\d)(?:\+\s?\d|0|234)(?:[\s().\-_]{0,3}\d){9,}|\d{9,}")
_LINK = re.compile(
    r"https?:|www\.|\S+@\S+|\S+\s?\(at\)\s?\S+|\b[\w-]+\s?\.\s?(?:com|ng|net|org|io|co|me|app|link|ly|africa|info|shop|store|online|site|xyz|biz|tv|gg)\b", re.IGNORECASE
)


_DANGER = re.compile(r"\bsuicid|\b(?:kill(?:ing)?|hurt(?:ing)?|cut(?:ting)?|harm(?:ing)?) my\s?self\b|\bend(?:ing)? my life\b|\bwant to die\b", re.IGNORECASE)


def _clean_text(raw: str, extra_words: str, most: int = TEXT_MAX) -> str:
    text = unicodedata.normalize("NFKC", raw or "")
    # Invisible characters could hide a word or a number from the checks, or turn the text around.
    text = "".join(c for c in text if c == "\n" or unicodedata.category(c)[0] != "C")
    text = re.sub(r"\n{3,}", "\n\n", re.sub(r"[^\S\n]+", " ", text)).strip()
    if len(text) > most:
        raise CommunityError("too_long", f"Keep it to {most} characters.")
    digits = "".join(str(unicodedata.digit(c)) if c.isdigit() else c for c in text)
    if _PHONE.search(re.sub(r"(?<=\d)[oO]|[oO](?=\d)", "0", digits)):
        raise CommunityError("has_phone", "Please take out the phone number. It isn't safe to share it here.")
    if _LINK.search(text):
        raise CommunityError("has_link", "Please take out the link or email address.")
    if _DANGER.search(text):
        # Not "choose different words": whoever wrote this may need help now. DRAFT, waiting for the owner's OK.
        raise CommunityError("worried", "You matter to us. If you're thinking about hurting yourself, please call emergency services now "
                             "(112 in Nigeria), or go to someone you trust. A post here can't get you help fast enough.")
    blocked = {w.casefold() for w in re.split(r"[\s,]+", extra_words) if w}
    # "f u c k": single letters in a row are read as one word.
    words = re.sub(r"\b(?:\w[\s.*_-]+){2,}\w\b", lambda m: m.group() + " " + re.sub(r"[\W_]", "", m.group()), text).split()
    if any(leaderboard.is_rude(w, in_text=True) or w.strip(".,!?;:'\"()").casefold() in blocked for w in words):
        raise CommunityError("rude", "Please choose different words.")
    return text


def _cards(conn: sqlite3.Connection, user_id: str, plans: Dict[str, Any], now: Optional[datetime]) -> Dict[str, Dict[str, Any]]:
    """What this person can share, made here from what their account has. Never level, weights, pain or
    check-in answers. The session's name comes from the plan itself: the phone's words never go on a card."""
    here = datetime.fromtimestamp(_now(now), leaderboard.points.WAT).date()
    out: Dict[str, Dict[str, Any]] = {}
    last = conn.execute(
        "SELECT payload, occurred_at FROM events WHERE user_id = ? AND kind = 'workout_done' AND occurred_at > ? ORDER BY occurred_at DESC LIMIT 1",
        (user_id, _now(now) - 7 * DAY),
    ).fetchone()
    if last:
        done = json.loads(last["payload"])
        plan = plans.get(done.get("plan_id"))
        names = {d["name"] for d in plan["days"]} if plan else set()
        minutes, items = done.get("minutes"), done.get("completed_items")
        out["workout"] = {
            "kind": "workout",
            "name": done.get("day_name") if done.get("day_name") in names else None,
            "minutes": minutes if isinstance(minutes, int) and 1 <= minutes <= 180 else None,
            "moves": min(len(items), 30) if isinstance(items, list) else 0,
        }
    saved = {r["key"]: json.loads(r["value"]) for r in conn.execute(
        "SELECT key, value FROM user_state WHERE user_id = ? AND key IN (?, ?)", (user_id, leaderboard.ACTIVITY_KEY, leaderboard.PLAN_KEY))}
    activity, plan = saved.get(leaderboard.ACTIVITY_KEY), saved.get(leaderboard.PLAN_KEY)
    if isinstance(activity, dict) and isinstance(plan, dict):
        planned = len({d.get("weekday") for d in plan.get("schedule") or [] if isinstance(d, dict)} & set(leaderboard._WEEKDAYS))
        monday = here - timedelta(days=here.weekday())
        week = {(monday + timedelta(days=n)).isoformat() for n in range(7)}
        done_days = len(week & {d for d in activity.get("done") or [] if isinstance(d, str)})
        if planned and done_days:
            out["week"] = {"kind": "week", "done": min(done_days, planned), "planned": planned}
    return out


def cards(user_id: str, plans: Dict[str, Any], db_path: Optional[Path] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        _enter(conn, user_id, now)
        return list(_cards(conn, user_id, plans, now).values())


def _not_too_many(conn: sqlite3.Connection, table: str, column: str, user_id: str, now_s: int, most: int, what: str) -> None:
    count = conn.execute(f"SELECT COUNT(*) FROM {table} WHERE {column} = ? AND created_at > ?", (user_id, now_s - DAY)).fetchone()[0]
    if count >= most:
        raise CommunityError("too_many", f"That's {most} {what} today. You can write again tomorrow.", 429)


def post(
    user_id: str, plans: Dict[str, Any], text: str = "", card: Optional[str] = None, comments_on: bool = True,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> str:
    accounts.init_db(db_path)
    now_s = _now(now)
    clean = _clean_text(text, app_settings.read(db_path)["blocked_words"])
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        _enter(conn, user_id, now, write=True)
        made = _cards(conn, user_id, plans, now).get(card) if card else None
        if card and not made:
            raise CommunityError("no_card", "There's nothing to share on that card yet.")
        if not clean and not made:
            raise CommunityError("empty", "Write something, or pick a card.")
        _not_too_many(conn, "community_posts", "author_id", user_id, now_s, POSTS_A_DAY, "posts")
        post_id = _id("p")
        conn.execute(
            "INSERT INTO community_posts (id, author_id, card, text, comments_on, created_at, changed_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (post_id, user_id, json.dumps(made) if made else None, clean, int(comments_on), now_s, now_s),
        )
    return post_id


# ------------------------------------------------------------------ reading

def _hidden_from(me: str, kind: str, alias: str) -> tuple[str, List[str]]:
    """Not by someone this person blocked, and not something they reported."""
    return (
        f"""NOT EXISTS (SELECT 1 FROM community_blocks b WHERE b.blocker_id = ? AND b.blocked_id = {alias}.author_id)
            AND NOT EXISTS (SELECT 1 FROM community_reports r WHERE r.reporter_id = ? AND r.target_type = '{kind}' AND r.target_id = {alias}.id)""",
        [me, me],
    )


def _show(conn: sqlite3.Connection, me: sqlite3.Row, rows: List[sqlite3.Row]) -> List[Dict[str, Any]]:
    uid = me["user_id"]
    hidden, args = _hidden_from(uid, "comment", "c")
    out = []
    for row in rows:
        reactions = Counter(r["kind"] for r in conn.execute(
            f"SELECT x.kind FROM community_reactions x JOIN community_members m ON m.user_id = x.user_id WHERE x.post_id = ? AND {_IN}", (row["id"],)))
        mine = conn.execute("SELECT kind FROM community_reactions WHERE post_id = ? AND user_id = ?", (row["id"], uid)).fetchone()
        comments = conn.execute(
            f"""SELECT COUNT(*) AS n, MAX(c.created_at) AS last_at FROM community_comments c JOIN community_members m ON m.user_id = c.author_id
                WHERE c.post_id = ? AND c.status = 'visible' AND {_IN} AND {hidden}""", (row["id"], *args)).fetchone()
        you = row["author_id"] == uid
        out.append({
            "id": row["id"], "author": {"id": row["member_id"], "nickname": row["name"], "you": you}, "at": row["created_at"],
            "card": json.loads(row["card"]) if row["card"] else None, "text": row["text"], "comments_on": bool(row["comments_on"]),
            "reactions": {k: reactions.get(k, 0) for k in REACTIONS}, "mine": mine["kind"] if mine else None,
            "comments": comments["n"], "checking": row["status"] == "auto_hidden",
            "new_comments": you and bool(me["dot_on"]) and (comments["last_at"] or 0) > me["seen_at"],
        })
    return out


def _posts(conn: sqlite3.Connection, me: sqlite3.Row, where: str, args: List[Any], limit: int, now_s: int) -> List[sqlite3.Row]:
    uid = me["user_id"]
    hidden, hidden_args = _hidden_from(uid, "post", "p")
    return conn.execute(
        f"""SELECT p.*, m.member_id, {_NAME} AS name FROM community_posts p JOIN community_members m ON m.user_id = p.author_id
            WHERE (p.status = 'visible' OR (p.status = 'auto_hidden' AND p.author_id = ?)) AND p.created_at > ? AND {_IN} AND {hidden} AND {where}
            ORDER BY p.created_at DESC, p.id DESC LIMIT ?""",
        (uid, now_s - SHOWN_DAYS * DAY, *hidden_args, *args, limit),
    ).fetchall()


def feed(user_id: str, tab: str = "everyone", cursor: str = "", db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    if tab not in ("everyone", "group"):
        raise CommunityError(*GONE)
    accounts.init_db(db_path)
    now_s = _now(now)
    where, args = "1 = 1", []
    with closing(accounts.connect(db_path)) as conn:
        me = _enter(conn, user_id, now)
        people = None
        if tab == "group":
            mine = leaderboard._member(conn, user_id)
            if not mine:
                return {"posts": [], "next": None, "group": None}
            people = conn.execute("SELECT COUNT(*) FROM leaderboard_members WHERE group_id = ? AND left_at IS NULL", (mine["group_id"],)).fetchone()[0]
            where, args = "EXISTS (SELECT 1 FROM leaderboard_members g WHERE g.user_id = p.author_id AND g.group_id = ? AND g.left_at IS NULL)", [mine["group_id"]]
        found = re.fullmatch(r"(\d{1,12})\.(p_[0-9a-f]{20})", cursor)
        if found:
            where += " AND (p.created_at, p.id) < (?, ?)"
            args += [int(found[1]), found[2]]
        rows = _posts(conn, me, where, args, PAGE + 1, now_s)
        shown = _show(conn, me, rows[:PAGE])
    last = rows[PAGE - 1] if len(rows) > PAGE else None
    return {"posts": shown, "next": f"{last['created_at']}.{last['id']}" if last else None, "group": people}


def read(user_id: str, post_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        me = _enter(conn, user_id, now)
        rows = _posts(conn, me, "p.id = ?", [post_id], 1, _now(now))
        if not rows:
            raise CommunityError(*GONE)
        hidden, args = _hidden_from(user_id, "comment", "c")
        comments = conn.execute(
            f"""SELECT c.*, m.member_id, {_NAME} AS name FROM community_comments c JOIN community_members m ON m.user_id = c.author_id
                WHERE c.post_id = ? AND {_IN} AND (c.status = 'visible' OR (c.status = 'auto_hidden' AND c.author_id = ?)) AND {hidden}
                ORDER BY c.created_at, c.id LIMIT 500""",
            (post_id, user_id, *args),
        ).fetchall()
        shown = _show(conn, me, rows)[0]
    return {**shown, "thread": [
        {"id": c["id"], "author": {"id": c["member_id"], "nickname": c["name"], "you": c["author_id"] == user_id}, "at": c["created_at"],
         "text": c["text"], "checking": c["status"] == "auto_hidden"} for c in comments
    ]}


# ------------------------------------------------------------------ taking part

def _open_post(conn: sqlite3.Connection, me: sqlite3.Row, post_id: str, now_s: int) -> sqlite3.Row:
    """A post this person can see and may answer: its author hasn't blocked them."""
    rows = _posts(conn, me, "p.id = ?", [post_id], 1, now_s)
    if not rows:
        raise CommunityError(*GONE)
    if conn.execute("SELECT 1 FROM community_blocks WHERE blocker_id = ? AND blocked_id = ?", (rows[0]["author_id"], me["user_id"])).fetchone():
        raise CommunityError("not_allowed", "You can't answer this post.", 403)
    return rows[0]


def comment(user_id: str, post_id: str, text: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> str:
    accounts.init_db(db_path)
    now_s = _now(now)
    clean = _clean_text(text, app_settings.read(db_path)["blocked_words"])
    if not clean:
        raise CommunityError("empty", "Write something first.")
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        me = _enter(conn, user_id, now, write=True)
        if not _open_post(conn, me, post_id, now_s)["comments_on"]:
            raise CommunityError("comments_off", "Comments are off for this post.", 403)
        _not_too_many(conn, "community_comments", "author_id", user_id, now_s, COMMENTS_A_DAY, "comments")
        comment_id = _id("k")
        conn.execute("INSERT INTO community_comments (id, post_id, author_id, text, created_at, changed_at) VALUES (?, ?, ?, ?, ?, ?)",
                     (comment_id, post_id, user_id, clean, now_s, now_s))
    return comment_id


def react(user_id: str, post_id: str, kind: Optional[str], db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """One each for a post. None takes it back."""
    if kind is not None and kind not in REACTIONS:
        raise CommunityError("unknown_reaction", "Choose one of the three reactions.")
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        me = _enter(conn, user_id, now, write=True)
        if kind is None:
            conn.execute("DELETE FROM community_reactions WHERE post_id = ? AND user_id = ?", (post_id, user_id))
            return
        _open_post(conn, me, post_id, now_s)
        conn.execute(
            """INSERT INTO community_reactions (post_id, user_id, kind, created_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(post_id, user_id) DO UPDATE SET kind = excluded.kind""", (post_id, user_id, kind, now_s))


_TABLE = {"post": "community_posts", "comment": "community_comments"}


def delete(user_id: str, kind: str, target_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """Your own, any time, even while muted. A moderator can still see it until it's gone for good."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        _person(conn, user_id, now)
        gone = conn.execute(
            f"UPDATE {_TABLE[kind]} SET status = 'deleted', changed_at = ? WHERE id = ? AND author_id = ? AND status IN ('visible', 'auto_hidden')",
            (_now(now), target_id, user_id),
        ).rowcount
    if not gone:
        raise CommunityError(*GONE)


def _block(conn: sqlite3.Connection, user_id: str, blocked: str, now_s: int) -> None:
    conn.execute("INSERT OR IGNORE INTO community_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)", (user_id, blocked, now_s))
    conn.execute(
        "DELETE FROM community_reactions WHERE user_id = ? AND post_id IN (SELECT id FROM community_posts WHERE author_id = ?)", (blocked, user_id))


def block(user_id: str, member_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        _enter(conn, user_id, now)
        other = conn.execute("SELECT user_id FROM community_members WHERE member_id = ?", (member_id,)).fetchone()
        if not other or other["user_id"] == user_id:
            raise CommunityError(*GONE)
        _block(conn, user_id, other["user_id"], _now(now))


def unblock(user_id: str, member_id: str, db_path: Optional[Path] = None) -> None:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM community_blocks WHERE blocker_id = ? AND blocked_id = (SELECT user_id FROM community_members WHERE member_id = ?)",
                     (user_id, member_id))


def blocked(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        _enter(conn, user_id, now)
        return [dict(r) for r in conn.execute(
            f"""SELECT m.member_id AS id, {_NAME} AS nickname FROM community_blocks b JOIN community_members m ON m.user_id = b.blocked_id
                WHERE b.blocker_id = ? ORDER BY b.created_at DESC""", (user_id,))]


def report(
    user_id: str, kind: str, target_id: str, reason: str, note: str = "", also_block: bool = False,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """Hidden for this person at once, and for everyone once 3 different people reported it."""
    if kind not in _TABLE or reason not in REASONS:
        raise CommunityError("unknown_reason", "Choose why you're reporting it.")
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        _enter(conn, user_id, now)
        target = conn.execute(f"SELECT * FROM {_TABLE[kind]} WHERE id = ? AND status IN ('visible', 'auto_hidden')", (target_id,)).fetchone()
        if not target or target["author_id"] == user_id:
            raise CommunityError(*GONE)
        _not_too_many(conn, "community_reports", "reporter_id", user_id, now_s, REPORTS_A_DAY, "reports")
        wrong = conn.execute("SELECT COUNT(*) FROM community_reports WHERE reporter_id = ? AND status = 'kept' AND handled_at > ?",
                             (user_id, now_s - 30 * DAY)).fetchone()[0]
        conn.execute(
            "INSERT OR IGNORE INTO community_reports (id, reporter_id, target_type, target_id, reason, note, counts, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (_id("r"), user_id, kind, target_id, reason, " ".join((note or "").split())[:NOTE_MAX], int(wrong < WRONG_REPORTS), now_s),
        )
        people = conn.execute("SELECT COUNT(*) FROM community_reports WHERE target_type = ? AND target_id = ? AND status = 'open' AND counts = 1",
                              (kind, target_id)).fetchone()[0]
        if people >= HIDE_AT:
            conn.execute(f"UPDATE {_TABLE[kind]} SET status = 'auto_hidden', changed_at = ? WHERE id = ? AND status = 'visible'", (now_s, target_id))
        if also_block:
            _block(conn, user_id, target["author_id"], now_s)


# ------------------------------------------------------------------ notices and second looks

_TOLD = ("remove", "mute", "remove_member", "danger", "nickname", "let_back", "restored", "kept_removed")


def _target(conn: sqlite3.Connection, kind: str, target_id: str) -> Optional[sqlite3.Row]:
    return conn.execute(f"SELECT * FROM {_TABLE[kind]} WHERE id = ?", (target_id,)).fetchone() if kind in _TABLE else None


def _notices(conn: sqlite3.Connection, user_id: str) -> List[sqlite3.Row]:
    marks = ", ".join("?" for _ in _TOLD)
    return conn.execute(
        f"SELECT * FROM community_actions WHERE user_id = ? AND seen_at IS NULL AND action IN ({marks}) ORDER BY created_at LIMIT 20", (user_id, *_TOLD)
    ).fetchall()


def notices(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> List[Dict[str, Any]]:
    """What a moderator did. Never who reported it, or which moderator."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        _person(conn, user_id, now)
        out = []
        for row in _notices(conn, user_id):
            target = _target(conn, row["target_type"], row["target_id"])
            out.append({
                "id": row["id"], "action": row["action"], "kind": row["target_type"], "at": row["created_at"],
                "rule": row["rule"], "rule_text": RULES[row["rule"] - 1] if row["rule"] and row["rule"] <= len(RULES) else None,
                "text": target["text"] if target else "", "posted_at": target["created_at"] if target else None,
                "can_appeal": row["action"] in ("remove", "remove_member"),
            })
    return out


def close_notice(user_id: str, action_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("UPDATE community_actions SET seen_at = ? WHERE id = ? AND user_id = ? AND seen_at IS NULL", (_now(now), action_id, user_id))


def appeal(user_id: str, action_id: str, note: str = "", db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """Once for each removal. Someone removed from the community can ask too."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        _person(conn, user_id, now)
        row = conn.execute("SELECT * FROM community_actions WHERE id = ? AND user_id = ? AND action IN ('remove', 'remove_member') AND created_at > ?",
                           (action_id, user_id, now_s - KEPT_DAYS * DAY)).fetchone()
        if not row:
            raise CommunityError(*GONE)
        conn.execute("INSERT OR IGNORE INTO community_appeals (id, action_id, user_id, note, created_at) VALUES (?, ?, ?, ?, ?)",
                     (_id("a"), action_id, user_id, " ".join((note or "").split())[:NOTE_MAX], now_s))
        conn.execute("UPDATE community_actions SET seen_at = ? WHERE id = ?", (now_s, action_id))


# ------------------------------------------------------------------ moderators (permission community.moderate)

def _history(conn: sqlite3.Connection, user_id: str, now_s: int) -> Dict[str, Any]:
    done = Counter(r["action"] for r in conn.execute(
        "SELECT action FROM community_actions WHERE user_id = ? AND created_at > ?", (user_id, now_s - KEPT_DAYS * DAY)))
    member = conn.execute("SELECT joined_at FROM community_members WHERE user_id = ?", (user_id,)).fetchone()
    return {"joined": member["joined_at"], "removals": done["remove"] + done["danger"] + done["remove_member"] - done["restored"], "mutes": done["mute"]}


def queue(staff: Dict[str, Any], db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """What needs a person. The nickname, the words and the history in the community, and nothing else:
    never an age, place, email or health answer."""
    accounts.init_db(db_path)
    now_s = _now(now)
    name = lambda conn, uid: conn.execute(f"SELECT {_NAME} FROM community_members m WHERE m.user_id = ?", (uid,)).fetchone()[0]
    with closing(accounts.connect(db_path)) as conn:
        items = []
        for group in conn.execute(
            "SELECT target_type, target_id, COUNT(*) AS reports, MIN(created_at) AS first_at FROM community_reports WHERE status = 'open' GROUP BY target_type, target_id"
        ).fetchall():
            target = _target(conn, group["target_type"], group["target_id"])
            if not target:
                continue
            reports = conn.execute("SELECT reason, note FROM community_reports WHERE target_type = ? AND target_id = ? AND status = 'open'",
                                   (group["target_type"], group["target_id"])).fetchall()
            on = _target(conn, "post", target["post_id"]) if group["target_type"] == "comment" else None
            card = json.loads(target["card"]) if group["target_type"] == "post" and target["card"] else None
            items.append({
                "kind": group["target_type"], "id": group["target_id"], "nickname": name(conn, target["author_id"]), "text": target["text"], "card": card,
                "posted_at": target["created_at"], "on_post_by": name(conn, on["author_id"]) if on else None,
                "state": target["status"], "reports": group["reports"], "first_at": group["first_at"],
                "reasons": [{"reason": REASONS[k], "count": n} for k, n in Counter(r["reason"] for r in reports).most_common()],
                "notes": [r["note"] for r in reports if r["note"]], "history": _history(conn, target["author_id"], now_s),
            })
        items.sort(key=lambda i: (i["state"] != "auto_hidden", i["first_at"]))
        alone = _only_moderator(conn, staff["id"])
        appeals = []
        for row in conn.execute(
            """SELECT a.*, x.target_type, x.target_id, x.action, x.rule, x.moderator_id, x.created_at AS removed_at FROM community_appeals a
               JOIN community_actions x ON x.id = a.action_id WHERE a.status = 'open' ORDER BY a.created_at LIMIT 100"""
        ).fetchall():
            target = _target(conn, row["target_type"], row["target_id"])
            appeals.append({
                "id": row["id"], "nickname": name(conn, row["user_id"]), "action": row["action"], "kind": row["target_type"], "rule": row["rule"],
                "removed_at": row["removed_at"], "text": target["text"] if target else "", "note": row["note"], "asked_at": row["created_at"],
                "yours": row["moderator_id"] == staff["id"], "you_can_decide": row["moderator_id"] != staff["id"] or alone,
                "history": _history(conn, row["user_id"], now_s),
            })
        people = [
            {"id": r["member_id"], "nickname": r["name"], "state": "removed" if r["status"] == "removed" else "muted", "until": r["muted_until"]}
            for r in conn.execute(
                f"SELECT m.*, {_NAME} AS name FROM community_members m WHERE m.status = 'removed' OR m.muted_until > ? ORDER BY m.muted_until DESC LIMIT 200", (now_s,))
        ]
        waits = sorted(r["w"] for r in conn.execute(
            "SELECT MIN(handled_at) - MIN(created_at) AS w FROM community_reports WHERE handled_at > ? GROUP BY target_type, target_id", (now_s - 30 * DAY,)))
        count = lambda sql, *args: conn.execute(sql, args).fetchone()[0]
        stats = {
            "members": count("SELECT COUNT(*) FROM community_members WHERE left_at IS NULL AND status = 'active'"),
            "posts_week": count("SELECT COUNT(*) FROM community_posts WHERE created_at > ?", now_s - 7 * DAY),
            "reports_week": count("SELECT COUNT(*) FROM community_reports WHERE created_at > ?", now_s - 7 * DAY),
            "hours_to_check": round(waits[len(waits) // 2] / 3600, 1) if waits else None,
        }
    return {"items": items, "appeals": appeals, "people": people, "stats": stats, "rules": RULES, "open": app_settings.read(db_path)["community"]}


def _record(conn: sqlite3.Connection, staff: Dict[str, Any], user_id: str, kind: str, target_id: str, action: str, rule: Optional[int], now_s: int) -> None:
    conn.execute(
        "INSERT INTO community_actions (id, moderator_id, user_id, target_type, target_id, action, rule, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (_id("x"), staff["id"], user_id, kind, target_id, action, rule, now_s),
    )


def _close_reports(conn: sqlite3.Connection, staff: Dict[str, Any], kind: str, target_id: str, status: str, now_s: int) -> None:
    conn.execute("UPDATE community_reports SET status = ?, handled_by = ?, handled_at = ? WHERE target_type = ? AND target_id = ? AND status = 'open'",
                 (status, staff["id"], now_s, kind, target_id))


def act(
    kind: str, target_id: str, action: str, rule: Optional[int], staff: Dict[str, Any], ip: Optional[str] = None,
    db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """keep, remove, mute, remove_member, danger (hide it: someone may need help) or nickname (a neutral one)."""
    from apps.api import admin

    if kind not in _TABLE or action not in ("keep", "remove", "mute", "remove_member", "danger", "nickname"):
        raise CommunityError("unknown_decision", "Choose what to do.")
    needs_rule = action in ("remove", "mute", "remove_member")
    if needs_rule and (not isinstance(rule, int) or not 1 <= rule <= len(RULES)):
        raise CommunityError("no_rule", "Pick the rule it broke. The person sees it.")
    rule = rule if needs_rule else None
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")  # two moderators can't both decide
        target = _target(conn, kind, target_id)
        if not target or not conn.execute(
            "SELECT 1 FROM community_reports WHERE target_type = ? AND target_id = ? AND status = 'open'", (kind, target_id)).fetchone():
            raise CommunityError("not_found", "Someone has already answered that report, or it's gone.", 404)
        author = target["author_id"]
        if action == "keep":
            conn.execute(f"UPDATE {_TABLE[kind]} SET status = 'visible', changed_at = ? WHERE id = ? AND status = 'auto_hidden'", (now_s, target_id))
            _close_reports(conn, staff, kind, target_id, "kept", now_s)
        elif action in ("remove", "danger", "remove_member"):
            conn.execute(f"UPDATE {_TABLE[kind]} SET status = 'removed', changed_at = ? WHERE id = ?", (now_s, target_id))
            _close_reports(conn, staff, kind, target_id, "removed", now_s)
        if action == "mute":
            conn.execute("UPDATE community_members SET muted_until = ? WHERE user_id = ?", (now_s + MUTE_DAYS * DAY, author))
        elif action == "remove_member":
            conn.execute("UPDATE community_members SET status = 'removed' WHERE user_id = ?", (author,))
        elif action == "nickname":
            new = f"Member {1000 + secrets.randbelow(9000)}"
            old = conn.execute(f"SELECT {_NAME} FROM community_members m WHERE m.user_id = ?", (author,)).fetchone()[0]
            conn.execute("UPDATE community_members SET nickname = ?, refused_nickname = ? WHERE user_id = ?", (new, old, author))
            conn.execute("UPDATE leaderboard_members SET nickname = ?, refused_nickname = ?, nickname_reset_at = ? WHERE user_id = ? AND left_at IS NULL",
                         (new, old, now_s, author))
        member_id = conn.execute("SELECT member_id FROM community_members WHERE user_id = ?", (author,)).fetchone()[0]
        if action == "remove_member":
            _record(conn, staff, author, "member", member_id, action, rule, now_s)
        else:
            _record(conn, staff, author, kind, target_id, action, rule, now_s)
    admin.log_audit(f"community_{action}", actor_id=staff["id"], actor_email=staff["email"], target_type=f"community_{kind}", target_id=target_id,
                    details={"member": member_id, **({"rule": rule} if rule else {})}, ip=ip, db_path=db_path)
    told = {"remove": "community_remove", "mute": "community_mute", "remove_member": "community_remove_member", "nickname": "nickname_reset"}.get(action)
    if told:  # not for "danger": a person looks into that one
        mailer.tell_person(told, author, db_path)


def let_back(member_id: str, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """Ends a pause, or lets a removed person in again."""
    from apps.api import admin

    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        row = conn.execute("SELECT user_id FROM community_members WHERE member_id = ? AND (status = 'removed' OR muted_until > ?)", (member_id, now_s)).fetchone()
        if not row:
            raise CommunityError("not_found", "That person isn't paused or removed any more.", 404)
        conn.execute("UPDATE community_members SET status = 'active', muted_until = NULL WHERE member_id = ?", (member_id,))
        _record(conn, staff, row["user_id"], "member", member_id, "let_back", None, now_s)
    admin.log_audit("community_let_back", actor_id=staff["id"], actor_email=staff["email"], target_type="community_member", target_id=member_id, ip=ip, db_path=db_path)
    mailer.tell_person("community_let_back", row["user_id"], db_path)


def _only_moderator(conn: sqlite3.Connection, staff_id: str) -> bool:
    return not conn.execute(
        """SELECT 1 FROM staff s JOIN staff_roles r ON r.staff_id = s.id JOIN role_permissions p ON p.role_id = r.role_id
           WHERE s.status = 'active' AND s.id != ? AND p.permission_key = 'community.moderate'""", (staff_id,)).fetchone()


def decide_appeal(
    appeal_id: str, restore: bool, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> None:
    """Final. Not by the moderator who removed it, unless nobody else on the team can."""
    from apps.api import admin

    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            """SELECT a.user_id, x.moderator_id, x.target_type, x.target_id FROM community_appeals a JOIN community_actions x ON x.id = a.action_id
               WHERE a.id = ? AND a.status = 'open'""", (appeal_id,)).fetchone()
        if not row:
            raise CommunityError("not_found", "Someone has already decided that.", 404)
        if row["moderator_id"] == staff["id"] and not _only_moderator(conn, staff["id"]):
            raise CommunityError("not_yours", "You removed it, so someone else decides.", 403)
        conn.execute("UPDATE community_appeals SET status = ?, decided_by = ?, decided_at = ? WHERE id = ?",
                     ("restored" if restore else "kept", staff["id"], now_s, appeal_id))
        if restore and row["target_type"] == "member":
            conn.execute("UPDATE community_members SET status = 'active' WHERE user_id = ?", (row["user_id"],))
        elif restore:
            conn.execute(f"UPDATE {_TABLE[row['target_type']]} SET status = 'visible', changed_at = ? WHERE id = ? AND status = 'removed'", (now_s, row["target_id"]))
        _record(conn, staff, row["user_id"], row["target_type"], row["target_id"], "restored" if restore else "kept_removed", None, now_s)
    admin.log_audit("community_appeal_" + ("restored" if restore else "kept"), actor_id=staff["id"], actor_email=staff["email"],
                    target_type="community_appeal", target_id=appeal_id, ip=ip, db_path=db_path)
    mailer.tell_person("community_restored" if restore else "community_kept", row["user_id"], db_path)


# ------------------------------------------------------------------ how long things are kept

def tidy(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """Deletes for good: everything after 90 days, what people deleted or left behind after 30, and the
    record of reports and decisions after a year. Run by the server every hour (system_health.py)."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn, conn:
        for table in ("community_comments", "community_posts"):
            conn.execute(f"DELETE FROM {table} WHERE created_at < ? OR (status = 'deleted' AND changed_at < ?)",
                         (now_s - KEPT_DAYS * DAY, now_s - SHOWN_DAYS * DAY))
        for table in ("community_reports", "community_actions"):
            conn.execute(f"DELETE FROM {table} WHERE created_at < ?", (now_s - 365 * DAY,))
        conn.execute("UPDATE community_reports SET note = '' WHERE created_at < ?", (now_s - KEPT_DAYS * DAY,))
