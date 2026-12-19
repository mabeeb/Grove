"""Tells staff when someone asks for something, and keeps telling them until it is answered (owner, 19 Dec 2026).

Three ways at once: a notification on the computers where they turned it on (webpush.py), an alert on
their phone when they use Grove with the same email address, and an email. A person hears only about
requests their role may answer. The words say how many of which kind, never who asked or what they wrote,
because they show on a locked screen.
"""

from contextlib import closing
from datetime import datetime
import logging
from pathlib import Path
import secrets
import sqlite3
import threading
import time
from typing import Any, Dict, List, Optional, Set

import requests

from apps.api import accounts, admin, announcements, app_settings, community, desk, mailer, safety, system_health, webpush

logger = logging.getLogger(__name__)

# kind: who may answer it, what one and several are called, and the page that answers it
KINDS: Dict[str, Dict[str, Any]] = {
    "recovery": {"needs": {"users.recover"}, "one": "account recovery", "many": "account recoveries", "page": "/requests"},
    "names": {"needs": {"leaderboard.moderate"}, "one": "reported name", "many": "reported names", "page": "/requests"},
    "profiles": {"needs": {"leaderboard.moderate"}, "one": "reported profile", "many": "reported profiles", "page": "/requests"},
    "posts": {"needs": {"community.moderate"}, "one": "reported post", "many": "reported posts", "page": "/community"},
    "appeals": {"needs": {"community.moderate"}, "one": "appeal", "many": "appeals", "page": "/community"},
    "accounts": {"needs": {"users.delete"}, "one": "account appeal", "many": "account appeals", "page": "/accounts"},
    "safety": {"needs": {"feedback.handle", "content.pause"}, "one": "safety alert", "many": "safety alerts", "page": "/safety"},
    "feedback": {"needs": {"feedback.handle"}, "one": "message", "many": "messages", "page": "/safety"},
}
EMAIL_EVERY = 3 * 3600  # emails repeat at most this often, however often the other alerts do
APP_GAP, EMAIL_GAP = 60, 600  # several requests within this time come as one alert
DEVICES_EACH = 10
RETRY = 300


class StaffAlertError(Exception):
    def __init__(self, code: str, message: str, status: int = 400) -> None:
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


def _now(now: Optional[datetime]) -> int:
    return int(now.timestamp() if now else time.time())


def waiting(db_path: Optional[Path] = None) -> Dict[str, Set[str]]:
    """What nobody has answered yet: the ids, for each kind."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        ids = lambda sql: {str(r[0]) for r in conn.execute(sql)}
        out = {
            "recovery": ids("SELECT id FROM recovery_requests WHERE status = 'pending'"),
            "posts": {
                f"{r['target_type']}:{r['target_id']}"
                for r in conn.execute("SELECT DISTINCT target_type, target_id FROM community_reports WHERE status = 'open'").fetchall()
                if community._target(conn, r["target_type"], r["target_id"])
            },
            "appeals": ids("SELECT a.id FROM community_appeals a JOIN community_actions x ON x.id = a.action_id WHERE a.status = 'open'"),
            "accounts": ids("SELECT id FROM account_appeals WHERE status = 'open'"),
            "safety": ids("SELECT id FROM safety_alerts WHERE status = 'open'"),
            "feedback": ids("SELECT id FROM feedback WHERE status = 'open'"),
        }
    out["names"] = {r["member_id"] for r in desk.nickname_reports(db_path)}
    out["profiles"] = {f"{r['member_id']}:{r['kind']}" for r in desk.profile_reports(db_path)}
    return out


def _mine(permissions: List[str], waits: Dict[str, Set[str]]) -> Dict[str, int]:
    allowed = set(permissions)
    return {k: len(waits[k]) for k, info in KINDS.items() if waits.get(k) and info["needs"] & allowed}


def for_staff(permissions: List[str], db_path: Optional[Path] = None) -> Dict[str, Any]:
    counts = _mine(permissions, waiting(db_path))
    pages: Dict[str, int] = {}
    for kind, n in counts.items():
        pages[KINDS[kind]["page"]] = pages.get(KINDS[kind]["page"], 0) + n
    return {"kinds": counts, "pages": pages, "total": sum(counts.values())}


def words(counts: Dict[str, int], new: bool) -> Dict[str, str]:
    total = sum(counts.values())
    title = ("New request" if total == 1 else f"New request: {total} waiting") if new else ("1 request is still waiting" if total == 1 else f"{total} requests are still waiting")
    parts = [f"{n} {KINDS[k]['one'] if n == 1 else KINDS[k]['many']}" for k, n in counts.items()]
    return {"title": title, "body": ", ".join(parts) + ".", "page": KINDS[next(iter(counts))]["page"]}


# ------------------------------------------------------------------ a staff member's computers

def add_device(staff_id: str, endpoint: str, p256dh: str, auth: str, label: str, db_path: Optional[Path] = None) -> None:
    if not webpush.allowed(endpoint) or not webpush.valid(p256dh, auth):
        raise StaffAlertError("invalid_device", "This browser can't get alerts from Grove.")
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute(
            """INSERT INTO staff_devices (id, staff_id, endpoint, p256dh, auth, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(endpoint) DO UPDATE SET staff_id = excluded.staff_id, p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label, created_at = excluded.created_at""",
            (f"dev_{secrets.token_hex(8)}", staff_id, endpoint, p256dh, auth, " ".join(label.split())[:60], int(time.time())),
        )
        conn.execute("DELETE FROM staff_devices WHERE staff_id = ? AND id NOT IN (SELECT id FROM staff_devices WHERE staff_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?)", (staff_id, staff_id, DEVICES_EACH))


def remove_device(staff_id: str, device_id: str, db_path: Optional[Path] = None) -> None:
    """By its id, or by its own address."""
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.execute("DELETE FROM staff_devices WHERE staff_id = ? AND (id = ? OR endpoint = ?)", (staff_id, device_id, device_id))


def _phones(conn: sqlite3.Connection, email: str) -> List[str]:
    """Phones where this person uses Grove itself with the same, verified email address."""
    return [r[0] for r in conn.execute("SELECT p.token FROM push_tokens p JOIN users u ON u.id = p.user_id WHERE u.email = ? AND u.verified = 1", (email,))]


def status(staff: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    accounts.init_db(db_path)
    with closing(accounts.connect(db_path)) as conn:
        devices = [dict(r) for r in conn.execute("SELECT id, label, created_at FROM staff_devices WHERE staff_id = ? ORDER BY created_at DESC", (staff["id"],))]
        phones = len(_phones(conn, staff["email"]))
    return {"key": webpush.public_key(), "devices": devices, "phones": phones, "email": mailer.can_send_email(), "every_minutes": app_settings.read(db_path)["staff_reminder_minutes"]}


# ------------------------------------------------------------------ sending

def _tell_apps(staff: Dict[str, Any], message: Dict[str, str], db_path: Optional[Path]) -> tuple[int, int, bool]:
    """Computers reached, phones reached, and whether something failed that may work later."""
    with closing(accounts.connect(db_path)) as conn:
        devices = [dict(r) for r in conn.execute("SELECT * FROM staff_devices WHERE staff_id = ?", (staff["id"],))]
        phones = _phones(conn, staff["email"])
    web = rang = 0
    again = False
    for device in devices:
        try:
            webpush.send(device, message, mailer.SENDER_EMAIL)
            web += 1
            system_health.count("alerts")
        except webpush.PushError as err:
            if err.gone:
                with closing(accounts.connect(db_path)) as conn, conn:
                    conn.execute("DELETE FROM staff_devices WHERE id = ?", (device["id"],))
            else:
                again = True
                system_health.count("alerts", False, what=f"A staff alert didn't reach a computer ({err})")
        except Exception:  # noqa: BLE001 - one bad device must not stop the others
            logger.exception("Staff alert: a computer failed")
            system_health.count("alerts", False, what="A staff alert didn't reach a computer")
    if phones:
        try:
            announcements._post("send", [
                {"to": token, "title": message["title"], "body": message["body"], "sound": "default", "priority": "high", "channelId": "staff", "interruptionLevel": "time-sensitive"}
                for token in phones
            ])
            rang = len(phones)
            system_health.count("alerts")
        except (requests.RequestException, ValueError) as err:
            again = True
            system_health.count("alerts", False, what=f"A staff alert didn't reach a phone ({type(err).__name__})")
    return web, rang, again


def _tell_email(staff: Dict[str, Any], message: Dict[str, str]) -> bool:
    return mailer.send_staff_alert(staff["email"], message["title"], message["body"])


def _people(conn: sqlite3.Connection, db_path: Optional[Path]) -> List[Dict[str, Any]]:
    rows = conn.execute("SELECT id FROM staff WHERE status = 'active'").fetchall()
    return [p for p in (admin.get_staff_profile(r["id"], db_path) for r in rows) if p]


def one_round(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> int:
    """Looks for new requests and tells the people who may answer. Returns how many people were told."""
    accounts.init_db(db_path)
    now_s = _now(now)
    waits = waiting(db_path)
    every = app_settings.read(db_path)["staff_reminder_minutes"] * 60
    todo = []
    with closing(accounts.connect(db_path)) as conn:
        people = _people(conn, db_path)
        with conn:
            conn.execute("BEGIN IMMEDIATE")  # two servers never both send the same alert
            known = {(r["kind"], r["item"]) for r in conn.execute("SELECT kind, item FROM staff_alert_items")}
            here = {(k, i) for k, ids in waits.items() for i in ids}
            conn.executemany("DELETE FROM staff_alert_items WHERE kind = ? AND item = ?", list(known - here))
            conn.executemany("INSERT INTO staff_alert_items (kind, item, first_at) VALUES (?, ?, ?)", [(k, i, now_s) for k, i in here - known])
            fresh = {k for k, _ in here - known}
            for person in people:
                counts = _mine(person["permissions"], waits)
                if not counts:
                    conn.execute("DELETE FROM staff_told WHERE staff_id = ?", (person["id"],))
                    continue
                conn.execute("INSERT OR IGNORE INTO staff_told (staff_id) VALUES (?)", (person["id"],))
                if fresh & set(counts):
                    conn.execute("UPDATE staff_told SET owed_app = 1, owed_email = 1 WHERE staff_id = ?", (person["id"],))
                told = conn.execute("SELECT * FROM staff_told WHERE staff_id = ?", (person["id"],)).fetchone()
                app = now_s - told["app_at"] >= (APP_GAP if told["owed_app"] else every)
                email = now_s - told["email_at"] >= (EMAIL_GAP if told["owed_email"] else max(every, EMAIL_EVERY))
                if app:
                    conn.execute("UPDATE staff_told SET app_at = ?, owed_app = 0 WHERE staff_id = ?", (now_s, person["id"]))
                if email:
                    conn.execute("UPDATE staff_told SET email_at = ?, owed_email = 0 WHERE staff_id = ?", (now_s, person["id"]))
                if app or email:
                    todo.append((person, counts, app, email, bool(told["owed_app"]), bool(told["owed_email"])))
    for person, counts, app, email, new_app, new_email in todo:
        if app:
            web, phones, again = _tell_apps(person, words(counts, new_app), db_path)
            if again and not web and not phones:  # offline: soon again, not in an hour
                with closing(accounts.connect(db_path)) as conn, conn:
                    conn.execute("UPDATE staff_told SET app_at = ?, owed_app = ? WHERE staff_id = ?", (now_s - every + RETRY if not new_app else now_s - APP_GAP + RETRY, int(new_app), person["id"]))
        if email:
            _tell_email(person, words(counts, new_email))
    return len(todo)


def test(staff: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    """The button "Send a test alert"."""
    message = {"title": "This is a test", "body": "Alerts from Grove work here.", "page": "/profile"}
    web, phones, _ = _tell_apps(staff, message, db_path)
    return {"computers": web, "phones": phones, "email": _tell_email(staff, message)}


def run_forever(stop: threading.Event, every: int = 20) -> None:
    while not stop.wait(every):
        try:
            one_round()
        except Exception:  # noqa: BLE001 - one bad round must not stop the next
            logger.exception("Staff alerts: this round failed")
