"""Writes parity/points_cases.json: weeks of awards and the points each one earns. The phone
(`apps/web/utils/__tests__/pointsParity.test.ts`) and the server (`apps/api/test_leaderboard.py`)
must both give these answers. Run it again after changing `points.py`."""

import json
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

import points

OUT = Path(__file__).resolve().parent / "parity" / "points_cases.json"


def build():
    rng = random.Random(28112026)
    cases, rules = [], []
    for n in range(120):
        # Starts just before a Monday in Nigeria, so weeks turn inside the case.
        start = datetime(2026, 11, 29, 22, 0, tzinfo=timezone.utc) + timedelta(weeks=n % 6)
        at, counted, steps = start, [], []
        days = rng.randint(1, 5)
        # Every third case has other values, as if the Super admin had changed them.
        rules.append(None if n % 3 else {
            "session_week": rng.randint(10, 300), "checkin": rng.randint(1, 9), "checkin_limit": rng.randint(1, 7), "review": rng.randint(1, 9),
            "lesson": rng.randint(1, 9), "lesson_limit": rng.randint(1, 5), "quiz": rng.randint(1, 9), "quiz_limit": rng.randint(1, 5),
        })
        for _ in range(45):
            at += timedelta(hours=rng.choice([0, 1, 3, 7, 11]), minutes=rng.randint(0, 59))
            day = at.date().isoformat()
            kind = rng.choice(points.KINDS)
            if rng.random() < 0.05:
                days = rng.randint(1, 5)  # the plan changed
            ref = {
                "lesson": f"l{rng.randint(1, 9):02d}",
                "quiz": f"l{rng.randint(1, 9):02d}",
                "review": points.week_key(at.timestamp() * 1000),
                "week_streak": points.week_key(at.timestamp() * 1000),
            }.get(kind, day)
            award = {"id": f"{kind}:{ref}", "at": int(at.timestamp() * 1000)}
            if kind == "session":
                planned = rng.choice([10, 20, 30, 45]) * 60
                award.update(days=days, planned=planned, open=rng.choice([planned, planned // 2, planned // 2 - 1]))
            if kind == "week_streak":
                award["streak"] = rng.randint(0, 60)
            earned, _reason = points.decide(award, counted, rules[-1] or points.RULES)
            if earned:
                counted.append({"id": award["id"], "kind": kind, "points": earned, "week": points.week_key(award["at"])})
            steps.append({**award, "expected": earned})
        cases.append(steps)
    return {"cases": cases, "rules": rules}


if __name__ == "__main__":
    OUT.write_text(json.dumps(build(), separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{OUT.name}: {len(build()['cases'])} cases")
