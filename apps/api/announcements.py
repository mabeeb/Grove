"""Announcements (build queue item 8): a card inside the app and, for people who turned on "News from
Grove", an alert outside it, like any other notification.

Alerts go through Expo's push service (https://docs.expo.dev/push-notifications/sending-notifications/)
to phones that run a real build of Grove. Expo Go can't receive those, so a phone without a push token
gets the announcements still to come and sets the alerts itself (utils/announcements.ts).

Who gets one is never decided by health answers: it's everyone, adults, one level, or one Nigerian state
(for people who put theirs in their profile). Teens whose guardian hasn't agreed to storing data
still see the cards, but nothing about them is kept here.
"""

from contextlib import closing
from datetime import datetime, timezone
import logging
import os
from pathlib import Path
import re
import secrets
import sqlite3
import threading
import time
from typing import Any, Dict, List, Optional

import requests

from apps.api import accounts, app_settings, insights, leaderboard, profiles, system_health

logger = logging.getLogger(__name__)

LEVELS = {"level:g": "g", "level:m": "m", "level:c": "c"}
STATES = {f"state:{name}": name for name in profiles.STATES}  # from Me > Your profile
AUDIENCES = ("everyone", "adults", *LEVELS, *STATES)
TITLE_MAX, BODY_MAX = 60, 240
CARD_DAYS = 14  # an announcement nobody closed leaves the app by itself
SOON_DAYS = 7  # how far ahead a phone without push sets its own alerts
MOST_AHEAD_DAYS = 60
ALERT_LATE = 6 * 3600  # an alert that couldn't go out for this long is dropped; the card stays
PHONES_EACH = 10
TOKEN = re.compile(r"Expo(nent)?PushToken\[[A-Za-z0-9_\-]{10,64}\]")
PUSH_URL = "https://exp.host/--/api/v2/push/"
DAY = 86400


class AnnouncementError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


def _is_adult(born: str, now_s: int) -> bool:
    return accounts.age_on_date_of_birth(born, datetime.fromtimestamp(now_s, timezone.utc).date()) >= 18


def _level(conn: sqlite3.Connection, user_id: str) -> Optional[str]:
    saved = conn.execute("SELECT value FROM user_state WHERE user_id = ? AND key = ?", (user_id, leaderboard.PLAN_KEY)).fetchone()
    plan = insights._read(saved["value"]) if saved else {}
    return plan.get("level") if plan.get("status") == "plan" else None


def _people(conn: sqlite3.Connection, audience: str, now_s: int) -> List[str]:
    """Everyone an announcement is for."""
    users = conn.execute("SELECT id, date_of_birth FROM users WHERE verified = 1").fetchall()
    if audience == "adults":
        return [u["id"] for u in users if _is_adult(u["date_of_birth"], now_s)]
    if audience in LEVELS:
        wanted = LEVELS[audience]
        has = set()
        for row in conn.execute("SELECT user_id, value FROM user_state WHERE key = ?", (leaderboard.PLAN_KEY,)):
            plan = insights._read(row["value"])
            if plan.get("status") == "plan" and plan.get("level") == wanted:
                has.add(row["user_id"])
        return [u["id"] for u in users if u["id"] in has]
    if audience in STATES:
        there = {r["user_id"] for r in conn.execute("SELECT user_id FROM profiles WHERE state = ?", (STATES[audience],))}
        return [u["id"] for u in users if u["id"] in there]
    return [u["id"] for u in users]


# ------------------------------------------------------------------ what a phone asks for

def for_person(user_id: str, db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """The cards this person hasn't closed, newest first, and the alerts still to come."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn:
        user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not user:
            return {"cards": [], "upcoming": []}
        mine = {"everyone"} | ({"adults"} if _is_adult(user["date_of_birth"], now_s) else set())
        level = _level(conn, user_id)
        if level:
            mine.add(f"level:{level}")
        place = conn.execute("SELECT state FROM profiles WHERE user_id = ?", (user_id,)).fetchone()
        if place and place["state"]:
            mine.add(f"state:{place['state']}")
        rows = conn.execute(
            """SELECT a.* FROM announcements a
               LEFT JOIN announcement_seen s ON s.announcement_id = a.id AND s.user_id = ?
               WHERE a.cancelled_at IS NULL AND s.closed_at IS NULL AND a.send_at > ? AND a.send_at <= ? AND a.send_at >= ?
               ORDER BY a.send_at DESC""",
            (user_id, now_s - CARD_DAYS * DAY, now_s + SOON_DAYS * DAY, user["created_at"]),
        ).fetchall()
    out: Dict[str, Any] = {"cards": [], "upcoming": []}
    alerts_on = app_settings.read(db_path)["alerts"]
    for row in rows:
        if row["audience"] not in mine:
            continue
        item = {"id": row["id"], "title": row["title"], "body": row["body"], "at": row["send_at"]}
        if row["send_at"] <= now_s:
            out["cards"].append(item)
        elif row["push"] and alerts_on:
            out["upcoming"].append(item)
    return out


def mark_seen(user_id: str, announcement_id: str, closed: bool, db_path: Optional[Path] = None) -> None:
    accounts.init_db(db_path)
    now_s = int(time.time())
    with closing(accounts.connect(db_path)) as conn, conn:
        user = conn.execute("SELECT sync_allowed FROM users WHERE id = ?", (user_id,)).fetchone()
        known = conn.execute("SELECT 1 FROM announcements WHERE id = ? AND send_at <= ?", (announcement_id, now_s)).fetchone()
        if not user or not user["sync_allowed"] or not known:
            return
        conn.execute(
            """INSERT INTO announcement_seen (announcement_id, user_id, seen_at, closed_at) VALUES (?, ?, ?, ?)
               ON CONFLICT(announcement_id, user_id) DO UPDATE SET closed_at = COALESCE(closed_at, excluded.closed_at)""",
            (announcement_id, user_id, now_s, now_s if closed else None),
        )


def save_phone(user_id: str, token: str, db_path: Optional[Path] = None) -> None:
    if not TOKEN.fullmatch(token):
        raise AnnouncementError("invalid_token", "That isn't a phone we can send to.")
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        user = conn.execute("SELECT sync_allowed FROM users WHERE id = ?", (user_id,)).fetchone()
        if not user or not user["sync_allowed"]:
            raise AnnouncementError("sync_not_allowed", "A guardian needs to agree first.", 403)
        conn.execute(
            """INSERT INTO push_tokens (token, user_id, created_at) VALUES (?, ?, ?)
               ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, created_at = excluded.created_at""",
            (token, user_id, int(time.time())),
        )
        conn.execute(
            """DELETE FROM push_tokens WHERE user_id = ? AND token NOT IN
               (SELECT token FROM push_tokens WHERE user_id = ? ORDER BY created_at DESC, token LIMIT ?)""",
            (user_id, user_id, PHONES_EACH),
        )


def forget_phone(token: str, db_path: Optional[Path] = None) -> None:
    """Signing out. Knowing the token is enough: only the phone itself has it."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM push_queue WHERE token = ?", (token,))
        conn.execute("DELETE FROM push_tokens WHERE token = ?", (token,))


def forget_person(user_id: str, db_path: Optional[Path] = None) -> None:
    """Signed out on all devices."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM push_queue WHERE token IN (SELECT token FROM push_tokens WHERE user_id = ?)", (user_id,))
        conn.execute("DELETE FROM push_tokens WHERE user_id = ?", (user_id,))


# ------------------------------------------------------------------ what staff do

def create(
    title: str, body: str, audience: str, push: bool, send_at: Optional[int], staff: Dict[str, Any],
    ip: Optional[str] = None, db_path: Optional[Path] = None, now: Optional[datetime] = None,
) -> str:
    from apps.api import admin

    title, body = " ".join(title.split()), body.strip()
    if not title or len(title) > TITLE_MAX:
        raise AnnouncementError("invalid_title", f"Write a title of up to {TITLE_MAX} characters.")
    if not body or len(body) > BODY_MAX:
        raise AnnouncementError("invalid_body", f"Write a message of up to {BODY_MAX} characters.")
    if audience not in AUDIENCES:
        raise AnnouncementError("invalid_audience", "Choose who gets it.")
    now_s = _now(now)
    if send_at is not None and not now_s < send_at <= now_s + MOST_AHEAD_DAYS * DAY:
        raise AnnouncementError("invalid_time", f"Choose a time in the next {MOST_AHEAD_DAYS} days.")
    if push and not app_settings.read(db_path)["alerts"]:
        raise AnnouncementError("alerts_off", "Phone alerts are switched off in Settings.")
    accounts.init_db(db_path)
    new_id = f"ann_{secrets.token_hex(8)}"
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            "INSERT INTO announcements (id, title, body, audience, push, send_at, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (new_id, title, body, audience, int(push), send_at or now_s, staff["id"], now_s),
        )
    admin.log_audit(
        "announcement_created", actor_id=staff["id"], actor_email=staff["email"], target_type="announcement", target_id=new_id,
        details={"title": title, "audience": audience, "alert": push, "send_at": send_at or now_s}, ip=ip, db_path=db_path,
    )
    return new_id


def take_down(announcement_id: str, staff: Dict[str, Any], ip: Optional[str] = None, db_path: Optional[Path] = None) -> None:
    """Cancels one that's waiting, or removes the card of one that's out. Alerts already sent stay on phones."""
    from apps.api import admin

    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        done = conn.execute(
            "UPDATE announcements SET cancelled_at = ? WHERE id = ? AND cancelled_at IS NULL", (int(time.time()), announcement_id)
        ).rowcount
        conn.execute("DELETE FROM push_queue WHERE announcement_id = ?", (announcement_id,))
    if not done:
        raise AnnouncementError("not_found", "That announcement is already gone.", 404)
    admin.log_audit(
        "announcement_taken_down", actor_id=staff["id"], actor_email=staff["email"], target_type="announcement",
        target_id=announcement_id, ip=ip, db_path=db_path,
    )


def for_staff(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """The last 50, how many people each is for and how many saw it. Small numbers are left out."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn:
        people = {a: set(_people(conn, a, now_s)) for a in AUDIENCES}
        with_phone = {r["user_id"] for r in conn.execute("SELECT DISTINCT user_id FROM push_tokens")}
        seen: Dict[str, int] = dict(conn.execute("SELECT announcement_id, COUNT(*) FROM announcement_seen GROUP BY announcement_id").fetchall())
        rows = conn.execute("SELECT * FROM announcements ORDER BY send_at DESC LIMIT 50").fetchall()
        waiting = {r[0] for r in conn.execute("SELECT DISTINCT announcement_id FROM push_queue")}
    small = insights.SMALLEST_GROUP
    items = []
    for row in rows:
        size = len(people[row["audience"]])
        state = "taken_down" if row["cancelled_at"] else "waiting" if row["send_at"] > now_s else "sending" if row["id"] in waiting else "sent"
        items.append({
            "id": row["id"], "title": row["title"], "body": row["body"], "audience": row["audience"], "alert": bool(row["push"]),
            "at": row["send_at"], "state": state,
            "seen_percent": min(100, round(100 * seen.get(row["id"], 0) / size)) if size >= small and state in ("sent", "sending") else None,
        })
    return {
        "items": items,
        "audiences": [
            {"key": a, "people": len(p) if len(p) >= small else None, "phones": len(p & with_phone) if len(p & with_phone) >= small else None}
            for a, p in people.items()
        ],
        "alerts_on": app_settings.read(db_path)["alerts"],
    }


# ------------------------------------------------------------------ sending the alerts

def _post(path: str, body: Any) -> Any:
    headers = {"Accept": "application/json", "Content-Type": "application/json"}
    if os.environ.get("EXPO_ACCESS_TOKEN"):
        headers["Authorization"] = f"Bearer {os.environ['EXPO_ACCESS_TOKEN']}"
    res = requests.post(PUSH_URL + path, json=body, headers=headers, timeout=15)
    res.raise_for_status()
    return res.json().get("data")


def _queue_due(conn: sqlite3.Connection, now_s: int, alerts_on: bool) -> None:
    due = conn.execute(
        "SELECT * FROM announcements WHERE push = 1 AND alerts_queued_at IS NULL AND cancelled_at IS NULL AND send_at <= ?", (now_s,)
    ).fetchall()
    for row in due:
        if alerts_on and row["send_at"] > now_s - ALERT_LATE:
            for user_id in _people(conn, row["audience"], now_s):
                conn.execute(
                    "INSERT OR IGNORE INTO push_queue (announcement_id, token) SELECT ?, token FROM push_tokens WHERE user_id = ?",
                    (row["id"], user_id),
                )
        conn.execute("UPDATE announcements SET alerts_queued_at = ? WHERE id = ?", (now_s, row["id"]))


def send_due(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> bool:
    """One round: queue what's due and send up to 100 alerts. True if there may be more to do now."""
    accounts.init_db(db_path)
    now_s = _now(now)
    alerts_on = app_settings.read(db_path)["alerts"]
    with closing(accounts.connect(db_path)) as conn:
        with conn:
            conn.execute("BEGIN IMMEDIATE")
            _queue_due(conn, now_s, alerts_on)
            if not alerts_on:
                conn.execute("DELETE FROM push_queue")
            conn.execute(
                "DELETE FROM push_queue WHERE announcement_id IN (SELECT id FROM announcements WHERE send_at <= ? OR cancelled_at IS NOT NULL)",
                (now_s - ALERT_LATE,),
            )
            batch = conn.execute(
                "SELECT q.announcement_id, q.token, a.title, a.body FROM push_queue q JOIN announcements a ON a.id = q.announcement_id LIMIT 100"
            ).fetchall()
            # Out of the queue before sending: after a crash an alert may be missed, but never comes twice.
            for row in batch:
                conn.execute("DELETE FROM push_queue WHERE announcement_id = ? AND token = ?", (row["announcement_id"], row["token"]))
        if not batch:
            return False
        try:
            tickets = _post("send", [
                {"to": r["token"], "title": r["title"], "body": r["body"], "channelId": "news", "data": {"announcement": r["announcement_id"]}}
                for r in batch
            ])
            if not isinstance(tickets, list) or len(tickets) != len(batch):
                raise ValueError("Expo's answer doesn't match what was sent")
        except requests.RequestException as err:
            busy = getattr(err.response, "status_code", 503) in (429, 500, 502, 503, 504)
            logger.warning("Phone alerts not sent (%s); %s", type(err).__name__, "trying again later" if busy else "dropped")
            system_health.count("alerts", False, what=f"Expo did not take a group of alerts ({type(err).__name__})")
            if busy and not isinstance(err, requests.ReadTimeout):  # after a read timeout they may have gone out
                with conn:
                    conn.executemany("INSERT OR IGNORE INTO push_queue (announcement_id, token) VALUES (?, ?)", [(r["announcement_id"], r["token"]) for r in batch])
            return False
        except ValueError:
            logger.exception("Phone alerts: unexpected answer")
            system_health.count("alerts", False, what="Unexpected answer from Expo")
            return False
        with conn:
            for row, ticket in zip(batch, tickets):
                if ticket.get("status") == "ok" and ticket.get("id"):
                    system_health.count("alerts")
                    conn.execute("INSERT OR IGNORE INTO push_tickets (id, token, created_at) VALUES (?, ?, ?)", (ticket["id"], row["token"], now_s))
                else:
                    _failed(conn, row["token"], ticket)
    return True


def _failed(conn: sqlite3.Connection, token: str, answer: Dict[str, Any], again: bool = False) -> None:
    reason = (answer.get("details") or {}).get("error") or "unknown"
    if reason == "DeviceNotRegistered":  # the app was removed, or alerts were turned off for it
        conn.execute("DELETE FROM push_tokens WHERE token = ?", (token,))
    else:
        logger.warning("A phone alert failed: %s", reason)
        system_health.count("alerts", False, what=f"A phone alert failed: {reason}", again=again)


def check_receipts(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> None:
    """15 minutes later, learn which phones are gone. Expo forgets receipts after a day."""
    accounts.init_db(db_path)
    now_s = _now(now)
    with closing(accounts.connect(db_path)) as conn:
        with conn:
            conn.execute("DELETE FROM push_tickets WHERE created_at < ?", (now_s - DAY,))
        tickets = {r["id"]: r["token"] for r in conn.execute("SELECT * FROM push_tickets WHERE created_at <= ? LIMIT 1000", (now_s - 900,))}
        if not tickets:
            return
        try:
            receipts = _post("getReceipts", {"ids": list(tickets)}) or {}
        except (requests.RequestException, ValueError):
            logger.warning("Could not read the phone alert receipts; trying again later")
            return
        with conn:
            for ticket_id, receipt in receipts.items():
                if ticket_id in tickets:
                    if receipt.get("status") != "ok":
                        _failed(conn, tickets[ticket_id], receipt, again=True)
                    conn.execute("DELETE FROM push_tickets WHERE id = ?", (ticket_id,))


def run_forever(stop: threading.Event, every: int = 20) -> None:
    """The server's own clock, started with it (main.py)."""
    last_receipts = 0.0
    while not stop.wait(every):
        try:
            while send_due() and not stop.is_set():
                pass
            if time.monotonic() - last_receipts > 300:
                last_receipts = time.monotonic()
                check_receipts()
        except Exception:  # noqa: BLE001 - one bad round must not stop the next
            logger.exception("Announcements: this round failed")
