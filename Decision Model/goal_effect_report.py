"""Goal effect report for Workout App 1.0 (Task 2 baseline before Task 4).

Read-only measurement script. Runs the current plan picker on:
  1. The 400 made-up people from model_test_report.make_person (seed 2026) to measure
     plan variety, shared weeks, and template usage;
  2. Five fixed example people across every goal (`health`, `strength`, `stamina`,
     `body_fat`, `stiffness`) and `shape_area` focus area (`arms`, `chest`, `core`,
     `glutes`, `legs`, `upper_body`) in `balanced` mode, counting moves per week and
     focus-area matches and marking identical plans.

Usage (from Decision Model folder):
    ../.venv314/bin/python goal_effect_report.py   (on Windows: the same with ..\\.venv314\\Scripts\\python.exe)

Writes: Decision Model/Reports/Goal effect report.md
Does not modify any engine file or template data.
"""
import random
import sys
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "Reports" / "Goal effect report.md"

sys.path.insert(0, str(HERE))
import model_test_report as mtr  # noqa: E402

pp = mtr.pp
tt = mtr.tt
lt = mtr.lt
LIB = mtr.LIB
PLANS = mtr.PLANS
AS_OF = mtr.AS_OF
N_PEOPLE = mtr.N_PEOPLE
SEED = mtr.SEED

BASE_GOALS = ["health", "strength", "stamina", "body_fat", "stiffness"]
SHAPE_AREAS = ["arms", "chest", "core", "glutes", "legs", "upper_body"]
FOCUS_TAGS = {area: tt.resolve_focus_tags([area]) for area in SHAPE_AREAS}


def day_items_signature(r):
    """Compare each day's exercise ids and doses."""
    return tuple(
        (d["name"], tuple((i["id"], i["dose"]) for i in d["items"]))
        for d in r["q"]["days"]
    )


def count_focus_moves(q, area):
    """Count weekly main-session moves matching `area` via tt.is_focus_match."""
    tags = FOCUS_TAGS[area]
    return sum(
        1
        for d in q["days"]
        for i in d["items"]
        if tt.is_focus_match(LIB[i["id"]], tags)
    )


def table(head, rows):
    out = [
        "| " + " | ".join(head) + " |",
        "| " + " | ".join("---" for _ in head) + " |",
    ]
    for row in rows:
        out.append("| " + " | ".join(str(x) for x in row) + " |")
    return out


def fixed_example_people():
    """Five fixed personas spanning Gentle/Moderate/Challenging, 3/5 days, and with/without items."""
    common = dict(
        pregnancy=None,
        pregnancy_status="no",
        after_birth=None,
        red_flags=[],
        cleared_by_doctor=False,
        other_condition=False,
        injury_areas=[],
        sick_today=False,
        stairs_ok=True,
        floor_ok=True,
        one_leg_ok=True,
        fall_last_year=False,
        quit_reasons=[],
        quiet=False,
        preferred_time="morning",
        mostly_sitting=False,
        sleep_hours="6-8",
        sleep_quality="good",
        goals=["health"],
        focus_area=None,
    )
    items_full = ["sturdy_chair", "table_or_counter", "stable_step", "backpack", "wall", "doorway"]
    items_basic = ["sturdy_chair", "backpack", "wall", "doorway"]

    return [
        (
            "1. Gentle · 3 days · with items",
            "28-year-old man, lightly active, never trained, 3 days × 30 min, chair & backpack",
            dict(
                common,
                id="ex-gentle-3d-items",
                name="Example 1 (Gentle, 3d, items)",
                date_of_birth="1998-05-10",
                gender="male",
                activity="light",
                tried_before="never",
                start_intensity="very_gentle",
                where="anywhere",
                equipment=items_basic,
                days=3,
                minutes=30,
            ),
        ),
        (
            "2. Gentle · 5 days · no items",
            "34-year-old woman, barely active, never trained, 5 days × 30 min, no equipment",
            dict(
                common,
                id="ex-gentle-5d-no-items",
                name="Example 2 (Gentle, 5d, no items)",
                date_of_birth="1992-08-20",
                gender="female",
                activity="barely",
                tried_before="never",
                start_intensity="very_gentle",
                where="indoor_room",
                equipment=["none"],
                days=5,
                minutes=30,
            ),
        ),
        (
            "3. Moderate · 3 days · with items",
            "30-year-old man, moderately active, trained on and off, 3 days × 30 min, full home items",
            dict(
                common,
                id="ex-moderate-3d-items",
                name="Example 3 (Moderate, 3d, items)",
                date_of_birth="1996-04-15",
                gender="male",
                activity="moderate",
                tried_before="on_and_off",
                start_intensity="moderate",
                where="anywhere",
                equipment=items_full,
                days=3,
                minutes=30,
            ),
        ),
        (
            "4. Moderate · 5 days · no items",
            "27-year-old woman, moderately active, consistent, 5 days × 30 min, no equipment",
            dict(
                common,
                id="ex-moderate-5d-no-items",
                name="Example 4 (Moderate, 5d, no items)",
                date_of_birth="1999-09-12",
                gender="female",
                activity="moderate",
                tried_before="consistent",
                start_intensity="moderate",
                where="indoor_room",
                equipment=["none"],
                days=5,
                minutes=30,
            ),
        ),
        (
            "5. Challenging · 5 days · with items",
            "25-year-old man, regularly active, consistent, 5 days × 45 min, full home items",
            dict(
                common,
                id="ex-challenging-5d-items",
                name="Example 5 (Challenging, 5d, items)",
                date_of_birth="2001-03-22",
                gender="male",
                activity="regular",
                tried_before="consistent",
                start_intensity="challenging",
                where="anywhere",
                equipment=items_full,
                days=5,
                minutes=45,
            ),
        ),
    ]


def goal_variants():
    """Return ordered (label, overrides) pairs for all 5 goals plus 6 shape_area focus areas."""
    variants = [(g, {"goals": [g], "focus_area": None}) for g in BASE_GOALS]
    for area in SHAPE_AREAS:
        variants.append(
            (
                f"shape_area: {area} (balanced)",
                {"goals": ["shape_area"], "focus_area": [area], "focus_mode": "balanced"},
            )
        )
    return variants


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    # 1. Variety across 400 made-up people (same generator and seed as model_test_report.py)
    rng = random.Random(SEED)
    people = [mtr.make_person(rng, i) for i in range(1, N_PEOPLE + 1)]
    results = [mtr.pick(u) for u in people]
    plans = [(u, r) for u, r in zip(people, results) if r.get("status") == "plan"]

    item_sigs = Counter(day_items_signature(r) for _, r in plans)
    week_sigs = Counter(mtr.week_signature(r) for _, r in plans)
    templates_used = Counter(r["plan_id"] for _, r in plans)
    max_shared_items = max(item_sigs.values()) if item_sigs else 0

    sig_groups = defaultdict(list)
    for u, r in plans:
        sig_groups[day_items_signature(r)].append((u, r))

    L = [
        "# Goal Effect Report (Baseline Before Goal-Shaped Plans)",
        "",
        f"Workout App 1.0 · run on {date.today().isoformat()} · made by `Decision Model/goal_effect_report.py` · "
        f"{N_PEOPLE} made-up people (seed {SEED}, `as_of={AS_OF.isoformat()}`)",
        "",
        "Read-only baseline measurement before Task 4 (goal-shaped weekly plans). No engine files or templates were modified.",
        "",
        "## 1. Variety across 400 made-up people",
        "",
        "Uses the exact same 400 synthetic people as `model_test_report.py` (`make_person`, seed 2026).",
        "",
    ]

    L += table(
        ["Metric", "Value"],
        [
            ("Made-up people tested", N_PEOPLE),
            ("Plans generated", len(plans)),
            ("Blocked by safety gates", N_PEOPLE - len(plans)),
            ("Different plans (comparing each day's exercise IDs and doses)", len(item_sigs)),
            ("Different weeks (also including circuit flag)", len(week_sigs)),
            ("Unique plans (held by 1 person only)", sum(1 for n in item_sigs.values() if n == 1)),
            ("People sharing a plan with at least 1 other person", sum(n for n in item_sigs.values() if n > 1)),
            ("Most people sharing one identical plan", max_shared_items),
            ("Templates used (of 24)", f"{len(templates_used)} of {len(PLANS)}"),
        ],
    ) + [""]

    L += ["### Largest groups sharing an identical plan", ""]
    shared_rows = []
    for sig, members in sorted(sig_groups.items(), key=lambda kv: -len(kv[1]))[:6]:
        if len(members) < 2:
            break
        r0 = members[0][1]
        goals_seen = sorted({"+".join(u["goals"]) for u, _ in members})
        shared_rows.append(
            (
                len(members),
                r0["plan_id"],
                ", ".join(goals_seen),
            )
        )
    L += table(["People", "Template", "Goals among those people"], shared_rows) + [""]

    L += ["### Template usage across the 380 plans", ""]
    tpl_rows = [
        (pid, templates_used.get(pid, 0))
        for pid in sorted(PLANS.keys())
    ]
    L += table(["Template", "People"], tpl_rows) + [""]

    # 2. Goal effect on 5 fixed example people
    L += [
        "## 2. Goal effect on 5 fixed example people",
        "",
        "Each person is run through all 5 single goals (`health`, `strength`, `stamina`, `body_fat`, `stiffness`) "
        "plus `shape_area` in `balanced` mode for each of the 6 focus areas (`arms`, `chest`, `core`, `glutes`, "
        "`legs`, `upper_body`). Focus-area columns count weekly main-session moves where `tt.is_focus_match` is true.",
        "",
    ]

    variants = goal_variants()
    summary_rows = []

    for title, desc, base_u in fixed_example_people():
        L += [f"### {title}", "", f"*{desc}*", ""]
        runs = []
        sig_to_first_label = {}
        for label, overrides in variants:
            u = dict(base_u)
            u.pop("focus_mode", None)
            u.update(overrides)
            r = mtr.pick(u)
            assert r["status"] == "plan", f"Unexpected status {r['status']} for {u['id']} ({label})"
            sig = day_items_signature(r)
            if sig not in sig_to_first_label:
                sig_to_first_label[sig] = label
                same_note = "– (distinct)"
            else:
                same_note = f"**identical to `{sig_to_first_label[sig]}`**"
            runs.append((label, r, sig, same_note))

        distinct_count = len(sig_to_first_label)
        identical_to_health = sum(
            1 for label, _, sig, _ in runs if label != "health" and sig == runs[0][2]
        )
        summary_rows.append(
            (
                title,
                runs[0][1]["plan_id"],
                f"{distinct_count} of {len(variants)}",
                f"{identical_to_health} of {len(variants) - 1}",
            )
        )

        head = [
            "Goal / focus",
            "Template",
            "Moves/wk",
            "Sets/wk",
            "Cardio min",
            "Arms",
            "Chest",
            "Core",
            "Glutes",
            "Legs",
            "Upper",
            "Plan comparison",
        ]
        rows = []
        for label, r, _, same_note in runs:
            q = r["q"]
            moves_wk = sum(len(d["items"]) for d in q["days"])
            sets_wk = pp.total_sets(q)
            cardio_min = tt.aerobic_minutes(q, q["days"], LIB)
            counts = [count_focus_moves(q, area) for area in SHAPE_AREAS]
            rows.append(
                [label, r["plan_id"], moves_wk, sets_wk, cardio_min, *counts, same_note]
            )
        L += table(head, rows) + [
            "",
            f"Distinct plans for this person: **{distinct_count} of {len(variants)}** "
            f"({identical_to_health} other goal runs produced a plan identical to `health`).",
            "",
        ]

    L += ["### Summary across the 5 example people", ""]
    L += table(
        ["Example person", "Template (every goal)", "Distinct plans (of 11)", "Identical to `health` (of 10)"],
        summary_rows,
    ) + [""]

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("\n".join(L) + "\n", encoding="utf-8")
    print(
        f"400 people -> {len(plans)} plans, {len(item_sigs)} different plans "
        f"(weeks: {len(week_sigs)}), max shared {max_shared_items}, "
        f"templates used {len(templates_used)}/{len(PLANS)}. Report: {OUT}"
    )


if __name__ == "__main__":
    main()