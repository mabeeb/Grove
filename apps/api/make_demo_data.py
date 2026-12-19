"""Makes a separate practice database full of made-up people, to see the staff dashboards and the
leaderboard with numbers in them. Your real database is never opened.

    .venv314/bin/python -m apps.api.make_demo_data
    WORKOUT_APP_DB_PATH="$PWD/apps/api/data/demo.sqlite3" ./start-workout-app.sh

Stop the app and start it as usual to go back to your real data.
"""

from contextlib import closing
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import random
import secrets

DEMO_DB = Path(__file__).resolve().parent / "data" / "demo.sqlite3"
PEOPLE = 400
DAYS = {2: ("Tue", "Fri"), 3: ("Mon", "Wed", "Fri"), 4: ("Mon", "Tue", "Thu", "Sat"), 5: ("Mon", "Tue", "Wed", "Thu", "Sat")}
NAMES = ("Ada", "Tunde", "Chi", "Bisi", "Kemi", "Ife", "Dayo", "Funmi", "Kofi", "Ama", "Seyi", "Ngozi", "Emeka", "Zainab", "Musa", "Wanjiru")
EXTRAS = ("runs", "fit", "moves", "steady", "daily", "strong", "walks", "lifts")


def build(path: Path = DEMO_DB, people: int = PEOPLE) -> Path:
    from apps.api import accounts, community, content_store, leaderboard, profiles, safety

    for old in (path, Path(f"{path}-wal"), Path(f"{path}-shm"), Path(f"{path}-journal")):
        old.unlink(missing_ok=True)
    path.parent.mkdir(parents=True, exist_ok=True)
    accounts.init_db(path)
    content_store.ensure_seeded(path)
    rng = random.Random(7)
    now = datetime.now(timezone.utc)
    lessons = []
    with closing(accounts.connect(path)) as conn:
        lessons = [r["id"] for r in conn.execute("SELECT id FROM content_lessons ORDER BY id")]
    made = []
    with closing(accounts.connect(path)) as conn, conn:
        for n in range(people):
            uid = secrets.token_hex(16)
            joined = now - timedelta(days=90 * rng.random() ** 1.4, minutes=1)
            age = rng.choices([rng.randint(13, 17), rng.randint(18, 34), rng.randint(35, 64), rng.randint(65, 80)], [12, 52, 28, 8])[0]
            born = (now - timedelta(days=int(age * 365.25 + rng.randint(20, 340)))).date().isoformat()
            sync = age >= 18 or rng.random() < 0.6
            conn.execute(
                """INSERT INTO users (id, email, password_hash, nickname, date_of_birth, verified, sync_allowed, created_at)
                   VALUES (?, ?, '!google', ?, ?, 1, ?, ?)""",
                (uid, f"demo{n}@example.com", f"{rng.choice(NAMES)} {n}", born, int(sync), int(joined.timestamp())),
            )
            made.append((uid, joined, age, sync))
    for n, (uid, joined, age, sync) in enumerate(made):
        if not sync or rng.random() < 0.18:
            continue  # nothing synced, or stopped before finishing the questions
        days = rng.choices([2, 3, 4, 5], [18, 46, 24, 12])[0]
        held = rng.random() < 0.06
        keeps_going = rng.random()  # how likely this person is to do a planned session
        quits = joined + timedelta(days=rng.choice([4, 10, 400, 400, 400]))
        done, protected, ledger, week_seen = [], [], [], set()
        with closing(accounts.connect(path)) as conn, conn:
            day = joined
            while day < now and not held:
                iso = day.date().isoformat()
                at = min(day.replace(hour=rng.randint(6, 18), minute=rng.randint(0, 59)), now - timedelta(minutes=2))
                if day < quits and leaderboard._WEEKDAYS[day.weekday()] in DAYS[days]:
                    if rng.random() < 0.04:
                        protected.append(iso)
                    elif rng.random() < 0.45 + 0.5 * keeps_going:
                        done.append(iso)
                        ms, checked = int(at.timestamp() * 1000), rng.random() < 0.65
                        rows = [("workout_done", {"plan_id": "demo"})]
                        if checked:
                            rows.append(("checkin", {"checkin": {"go_lighter_selected": rng.random() < 0.09}}))
                            ledger.append({"id": f"checkin:{iso}", "at": ms})
                        for kind, payload in rows:
                            conn.execute(
                                "INSERT INTO events (id, user_id, kind, local_date, occurred_at, payload, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                                (f"demo_{secrets.token_hex(8)}", uid, kind, iso, int(at.timestamp()), json.dumps(payload), int(at.timestamp())),
                            )
                        ledger.append({"id": f"session:{iso}", "at": ms, "days": days, "open": 1200, "planned": 1200})
                        if rng.random() < 0.2:
                            ledger.append({"id": f"{rng.choice(['lesson', 'quiz'])}:{rng.choice(lessons)}", "at": ms})
                        monday = (day - timedelta(days=day.weekday())).date().isoformat()
                        if monday not in week_seen and rng.random() < 0.5:
                            week_seen.add(monday)
                            rating = rng.choices(leaderboard.RATINGS, [17, 74, 9])[0]
                            moved = {"too_easy": "up", "just_right": rng.choice(["up", "none"]), "too_hard": "down"}[rating]
                            ledger.append({"id": f"review:{monday}", "at": ms, "rating": rating, "change": moved})
                day += timedelta(days=1)
        accounts.put_user_state(uid, {
            leaderboard.PLAN_KEY: {"status": "see_doctor" if held else "plan", "level": rng.choices("gmc", [58, 33, 9])[0],
                                   "schedule": [] if held else [{"weekday": d} for d in DAYS[days]]},
            leaderboard.ACTIVITY_KEY: {"start": joined.date().isoformat(), "done": done, "protected": protected},
            leaderboard.POINTS_KEY: {"events": ledger, "carried": 0},
        }, path)
        # Points only count for two weeks back, so older weeks are added as they would have been then.
        weeks_ago = 12
        while weeks_ago >= 0:
            leaderboard.count_ledger(uid, {"events": ledger}, path, now - timedelta(weeks=weeks_ago))
            weeks_ago -= 2
        if age >= 18 and done and rng.random() < 0.7:
            country = rng.choices(["NG", "GH", "GB", "US", "KE", None], [62, 12, 8, 4, 2, 12])[0]
            leaderboard.join(uid, f"{rng.choice(NAMES)}_{rng.choice(EXTRAS)}{n % 90}", country, path)
    with closing(accounts.connect(path)) as conn:
        members = [r["user_id"] for r in conn.execute("SELECT user_id FROM leaderboard_members LIMIT 3")]
    rows = leaderboard.board(members[0], "everyone", "month", path)["rows"]
    for row in [r for r in rows if not r["you"]][:2]:
        leaderboard.report(members[0], row["id"], db_path=path)
    # A bio someone reported.
    with closing(accounts.connect(path)) as conn:
        target = next(r for r in rows if not r["you"])
        uid = conn.execute("SELECT user_id FROM leaderboard_members WHERE member_id = ?", (target["id"],)).fetchone()[0]
    profiles.save(uid, "Demo", bio="I sell cheap slimming tea, ask me", shown=True, db_path=path)
    leaderboard.report(members[0], target["id"], "bio", db_path=path)
    # An exercise that hurt more people than usual, and three messages.
    for n in range(11):
        at = now - timedelta(hours=5 + 11 * n)
        safety.report_hurt(f"demo{n}", "push-up", "wrists" if n % 4 else "shoulders", n == 3, int(at.timestamp()), "demo", path, now)
    for n in range(4):
        safety.report_hurt(f"demo{n}", "push-up", "wrists", False, int((now - timedelta(days=10 + n)).timestamp()), "demo", path, now)
    for n, (kind, rating, text, reply) in enumerate((("feedback", 5, "The rest timer is perfect", True), ("bug", None, "The video stops after two seconds", False), ("idea", None, "Please add Yoruba", False))):
        safety.send_feedback(members[n], kind, rating, text, reply, "1.0.0", "ios", path, now - timedelta(hours=n))
    # The community: some posts, one that three people reported, and one rude comment.
    with closing(accounts.connect(path)) as conn:
        crowd = [(r["user_id"], r["nickname"]) for r in conn.execute("SELECT user_id, nickname FROM leaderboard_members ORDER BY joined_at LIMIT 12")]
    for uid, nickname in crowd:
        community.join(uid, nickname, community.RULES_VERSION, path, now - timedelta(days=3))
    ids = [community.post(uid, {}, text, db_path=path, now=now - timedelta(hours=hours)) for (uid, _n), hours, text in zip(crowd, (1, 2, 4, 9, 14, 26), (
        "Did it in my small room with just a chair. My neighbours didn't hear a thing.", "Third week in a row! Mornings before work are working for me.",
        "Any tips for keeping going when it's very hot in the evenings?", "Week 1 done. Slow and steady!", "Buy my slimming tea and drop 5 kg in a week. Ask me how!",
        "My first full workout. I didn't think I could do it."))]
    for n, post_id in enumerate(ids[:4]):
        for uid, _n in crowd[6: 6 + 2 + n]:
            community.react(uid, post_id, community.REACTIONS[n % 3], path, now)
    community.comment(crowd[7][0], ids[0], "Well done! Mornings work for me too.", path, now)
    rude = community.comment(crowd[8][0], ids[3], "You're too slow. Just quit.", path, now - timedelta(hours=5))
    community.report(crowd[9][0], "comment", rude, "rude", db_path=path, now=now - timedelta(hours=4))
    for uid, _n in crowd[9:12]:
        community.report(uid, "post", ids[4], "spam", db_path=path, now=now - timedelta(hours=10))
    # Two people who lost their email: one old enough to approve, one still in the 24-hour wait.
    with closing(accounts.connect(path)) as conn:
        asked = conn.execute("SELECT email, nickname FROM users WHERE email NOT LIKE 'demo0@%' ORDER BY created_at LIMIT 2").fetchall()
    for row, hours in zip(asked, (30, 3)):
        accounts.create_recovery_request(
            row["email"], f"new-{row['email']}", row["nickname"], "I joined about three months ago. I lost my old phone.", path, now - timedelta(hours=hours)
        )
    with closing(accounts.connect(path)) as conn, conn:  # as if the first owner was told and hasn't used the app since
        conn.execute("UPDATE recovery_requests SET owner_told = 1 WHERE old_email = ?", (asked[0]["email"],))
        conn.execute("UPDATE user_state SET updated_at = ? WHERE user_id = (SELECT id FROM users WHERE email = ?)", (int((now - timedelta(days=4)).timestamp()), asked[0]["email"]))
    return path


if __name__ == "__main__":
    print(f"Made {PEOPLE} practice people in {build()}")
