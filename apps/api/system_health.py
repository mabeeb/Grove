"""Admin > System health (build queue item 8), and the nightly backup of the database.

The server counts requests, errors, emails and phone alerts in memory and writes the totals down once a
minute. Only counts are kept: never a person, an address or anything from a request.

Backups: once a day at 02:00 Nigeria time, or as soon as the server runs again after that. Each copy is
opened and checked, and the last 14 are kept. They are copies of the database only, not of pictures.
GROVE_BACKUP_DIR puts them somewhere else, which a hosted server needs: a copy on the same disk doesn't
help when the disk is lost.
"""

from collections import defaultdict
from contextlib import closing
from datetime import datetime, timedelta, timezone
import logging
import os
from pathlib import Path
import re
import shutil
import sqlite3
import threading
import time
from typing import Any, Dict, List, Optional

from apps.api import accounts, community, leaderboard, privacy

logger = logging.getLogger(__name__)

HOUR, DAY = 3600, 86400
KEEP_BACKUPS = 14
BACKUP_HOUR = 2  # Nigeria time
SPARE = 200 * 1024 * 1024  # free space a backup must leave for the app itself
KEEP_STATS_DAYS = 30
_SYNC = (  # what phones save to their account
    "/v1/user/state", "/v1/workouts", "/v1/checkin", "/v1/progression",
)

_lock = threading.Lock()
_stats: Dict[tuple, List[int]] = defaultdict(lambda: [0, 0, 0])  # (hour, area) -> total, failed, ms
_errors: Dict[tuple, List[int]] = defaultdict(lambda: [0, 0])  # (hour, area, what) -> times, last_at
_opens: Dict[tuple, int] = defaultdict(int)  # (day, version) -> times
_backup_lock = threading.Lock()
STARTED = int(time.time())


# ------------------------------------------------------------------ counting

def area_of(path: str) -> str:
    if path.startswith("/v1/admin"):
        return "admin"
    return "sync" if path.startswith(_SYNC) else "app"


class BackupError(Exception):
    pass


def count(area: str, ok: bool = True, ms: int = 0, what: Optional[str] = None, now: Optional[float] = None, again: bool = False) -> None:
    """One thing happened. `what` names an error in general words: a route and a kind, never a person.
    `again`: the thing was counted before as fine, and only now turned out to have failed."""
    now_s = int(now if now is not None else time.time())
    hour = now_s - now_s % HOUR
    with _lock:
        row = _stats[(hour, area)]
        row[0] += not again
        row[1] += not ok
        row[2] += ms
        if not ok:
            error = _errors[(hour, area, (what or "Unknown error")[:120])]
            error[0] += 1
            error[1] = max(error[1], now_s)


def count_open(version: str) -> None:
    """An app asked for its settings. Only a real version number is kept."""
    if re.fullmatch(r"\d{1,3}\.\d{1,3}\.\d{1,3}", version or ""):
        with _lock:
            _opens[(datetime.now(timezone.utc).date().isoformat(), version)] += 1


class CountRequests:
    """Wraps the whole server: how many requests, how long they took, and which ones broke."""

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http" or scope["method"] == "OPTIONS" or scope["path"] == "/health":
            return await self.app(scope, receive, send)
        began = time.perf_counter()
        status = 500

        async def watch(message) -> None:
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        kind = ""
        try:
            await self.app(scope, receive, watch)
        except Exception as err:
            status, kind = 500, f" ({type(err).__name__})"
            raise
        finally:
            area = area_of(scope["path"])
            # A phone whose save is refused loses nothing at once, but it never reaches the account.
            failed = status >= 500 or (area == "sync" and status in (400, 413, 422))
            # The route's own pattern, so an id in the address is never written down.
            route = getattr(scope.get("route"), "path", "an unknown address")
            count(area, not failed, round((time.perf_counter() - began) * 1000), f"{scope['method']} {route}: {'refused' if status < 500 else 'error'} {status}{kind}")


def write_down(db_path: Optional[Path] = None) -> None:
    accounts.init_db(db_path)
    with _lock:
        stats, errors, opens = dict(_stats), dict(_errors), dict(_opens)
        for counts in (_stats, _errors, _opens):
            counts.clear()
    old = int(time.time()) - KEEP_STATS_DAYS * DAY
    with closing(accounts.connect(db_path)) as conn, conn:
        conn.executemany(
            """INSERT INTO health_stats (hour, area, total, failed, ms) VALUES (?, ?, ?, ?, ?) ON CONFLICT(hour, area) DO UPDATE SET
               total = total + excluded.total, failed = failed + excluded.failed, ms = ms + excluded.ms""",
            [(*key, *row) for key, row in stats.items()],
        )
        conn.executemany(
            """INSERT INTO health_errors (hour, area, what, times, last_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(hour, area, what) DO UPDATE SET
               times = times + excluded.times, last_at = MAX(last_at, excluded.last_at)""",
            [(*key, *row) for key, row in errors.items()],
        )
        conn.executemany(
            "INSERT INTO app_opens (day, version, times) VALUES (?, ?, ?) ON CONFLICT(day, version) DO UPDATE SET times = times + excluded.times",
            [(*key, times) for key, times in opens.items()],
        )
        conn.execute("DELETE FROM health_stats WHERE hour < ?", (old,))
        conn.execute("DELETE FROM health_errors WHERE hour < ?", (old,))
        conn.execute("DELETE FROM app_opens WHERE day < ?", (datetime.fromtimestamp(old, timezone.utc).date().isoformat(),))


# ------------------------------------------------------------------ backups

def _database(db_path: Optional[Path]) -> Path:
    with closing(accounts.connect(db_path)) as conn:
        return Path(conn.execute("PRAGMA database_list").fetchone()["file"])


def _folder(database: Path) -> Path:
    return Path(os.environ["GROVE_BACKUP_DIR"]) if os.environ.get("GROVE_BACKUP_DIR") else database.parent / "backups"


def _backups(database: Path) -> List[Path]:
    """This database's own copies, newest first. Any other file in the folder is left alone."""
    name = re.compile(re.escape(database.stem) + r"-\d{8}-\d{6}\.sqlite3")
    folder = _folder(database)
    return sorted((f for f in folder.iterdir() if name.fullmatch(f.name)), reverse=True) if folder.is_dir() else []


def _made_at(backup: Path) -> int:
    return int(datetime.strptime(backup.stem[-15:], "%Y%m%d-%H%M%S").replace(tzinfo=timezone.utc).timestamp())


def back_up(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Path:
    """A full copy made while the app keeps running, then opened and checked like a real restore."""
    accounts.init_db(db_path)
    database = _database(db_path)
    folder = _folder(database)
    with _backup_lock:
        folder.mkdir(parents=True, exist_ok=True)
        folder.chmod(0o700)
        if shutil.disk_usage(folder).free < 2 * database.stat().st_size + SPARE:
            raise BackupError("not enough free space")
        target = folder / f"{database.stem}-{(now or datetime.now(timezone.utc)).strftime('%Y%m%d-%H%M%S')}.sqlite3"
        part = target.with_suffix(".part")
        part.unlink(missing_ok=True)
        try:
            with closing(sqlite3.connect(database)) as source, closing(sqlite3.connect(part)) as copy:
                part.chmod(0o600)
                source.backup(copy, pages=500, sleep=0.01)
                copy.execute("PRAGMA journal_mode = DELETE")
                if copy.execute("PRAGMA quick_check").fetchone()[0] != "ok":
                    raise BackupError("the copy is damaged")
                copy.execute("SELECT COUNT(*) FROM users").fetchone()
            part.replace(target)
        except Exception:
            part.unlink(missing_ok=True)
            raise
        for old in _backups(database)[KEEP_BACKUPS:]:
            old.unlink(missing_ok=True)
    return target


def backup_problem(err: Exception) -> str:
    return f"Backup failed: {err if isinstance(err, BackupError) else type(err).__name__}"


def backup_is_due(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> bool:
    here = (now or datetime.now(timezone.utc)).astimezone(leaderboard.points.WAT)
    last_turn = here.replace(hour=BACKUP_HOUR, minute=0, second=0, microsecond=0)
    if here < last_turn:
        last_turn -= timedelta(days=1)
    made = _backups(_database(db_path))
    return not made or _made_at(made[0]) < last_turn.timestamp()


# ------------------------------------------------------------------ the page

def _size(folder: Path) -> int:
    return sum(f.stat().st_size for f in folder.rglob("*") if f.is_file()) if folder.is_dir() else 0


def overview(db_path: Optional[Path] = None, now: Optional[datetime] = None) -> Dict[str, Any]:
    """Numbers for the page. `ok` is False when someone should look, None when there's nothing to say yet."""
    from apps.api import mailer, photos_store, profiles

    write_down(db_path)
    now_s = int((now or datetime.now(timezone.utc)).timestamp())
    database = _database(db_path)
    with closing(accounts.connect(db_path)) as conn:
        day = {r["area"]: r for r in conn.execute(
            "SELECT area, SUM(total) AS total, SUM(failed) AS failed, SUM(ms) AS ms FROM health_stats WHERE hour > ? GROUP BY area", (now_s - DAY,))}
        errors = [dict(r) for r in conn.execute(
            """SELECT area, what, SUM(times) AS times, MAX(last_at) AS last_at FROM health_errors WHERE hour > ?
               GROUP BY area, what, date(hour, 'unixepoch') ORDER BY last_at DESC LIMIT 30""", (now_s - 7 * DAY,))]
        # A save the server refused is the phone's problem: it counts under Sync, not as a server error.
        broke = conn.execute("SELECT COALESCE(SUM(times), 0) FROM health_errors WHERE hour > ? AND area IN ('app', 'sync', 'admin') AND what NOT LIKE '%: refused %'", (now_s - DAY,)).fetchone()[0]
        last_email = conn.execute("SELECT MAX(last_at) FROM health_errors WHERE area = 'email'").fetchone()[0]
        versions = [dict(r) for r in conn.execute(
            "SELECT version, SUM(times) AS times FROM app_opens WHERE day >= ? GROUP BY version ORDER BY times DESC LIMIT 5",
            (datetime.fromtimestamp(now_s - 7 * DAY, timezone.utc).date().isoformat(),))]
        phones = conn.execute("SELECT COUNT(*) FROM push_tokens").fetchone()[0]
    number = lambda area: {"total": day[area]["total"], "failed": day[area]["failed"]} if area in day else {"total": 0, "failed": 0}
    fine = lambda n: None if not n["total"] else not (n["failed"] >= 5 and n["failed"] / n["total"] > 0.02)

    web = [day[a] for a in ("app", "sync", "admin") if a in day]
    requests = {"total": sum(r["total"] for r in web), "failed": broke}
    disk = shutil.disk_usage(database.parent)
    backups = _backups(database)
    made = _made_at(backups[0]) if backups else None
    sync, email, alerts = number("sync"), number("email"), number("alerts")
    email_on = mailer.can_send_email()
    total_opens = sum(v["times"] for v in versions)
    pictures = _size(photos_store.default_photos_dir()) + _size(profiles._folder())
    return {
        "server": {**requests, "ms": round(sum(r["ms"] for r in web) / requests["total"]) if requests["total"] else None, "since": STARTED, "ok": fine(requests) is not False},
        "database": {"bytes": sum(f.stat().st_size for f in (database, database.with_name(database.name + "-wal")) if f.exists()),
                     "disk_free": disk.free, "disk_total": disk.total, "ok": disk.free > 0.1 * disk.total},
        "sync": {**sync, "ok": fine(sync)},
        "email": {**email, "on": email_on, "last_failed": last_email, "ok": email_on and not email["failed"]},
        "alerts": {**alerts, "phones": phones, "ok": fine(alerts)},
        "pictures": {"bytes": pictures},
        "backups": {"last": made, "kept": len(backups), "bytes": sum(b.stat().st_size for b in backups),
                    "ok": made is not None and now_s - made < 26 * HOUR},
        "versions": [{"version": v["version"], "percent": round(100 * v["times"] / total_opens)} for v in versions],
        "errors": errors,
    }


def run_forever(stop: threading.Event, every: int = 60) -> None:
    """Writes the counts down and makes the nightly backup, for as long as the server runs."""
    failed_at = tidied_at = None
    wait = min(every, 10)  # soon after a start, in case the server was off at 02:00
    while not stop.wait(wait):
        wait = every
        try:
            write_down()
            if tidied_at is None or time.monotonic() - tidied_at > HOUR:
                tidied_at = time.monotonic()
                community.tidy()
                privacy.finish()
            if (failed_at is None or time.monotonic() - failed_at > HOUR) and backup_is_due():
                try:
                    logger.info("Backup made: %s", back_up().name)
                except Exception as err:  # noqa: BLE001 - tried again in an hour, and shown on the page
                    failed_at = time.monotonic()
                    count("backup", False, what=backup_problem(err))
                    logger.exception("The backup failed")
        except Exception:  # noqa: BLE001 - one bad round must not stop the next
            logger.exception("System health: this round failed")
