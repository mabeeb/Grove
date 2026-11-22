"""Today's session, changed for today only (owner decisions, 21 Nov 2026; trainer review reported complete).

The weekly plan, the level and the progression never change here: these are one-day choices.
- minutes: short on time today. The session is cut to fit (sets first, then moves at the end of the
  session; balance work stays), never below the level's minimum sets.
- conditions: today's equipment, quiet or space differ from the usual answers (for example away
  from home). Today's session is rebuilt with every safety rule for those conditions.
- swaps: swap a move for a safe alternative that trains the same muscles at the same difficulty
  (swap_options lists them).
- feeling_strong: one more set on the main moves, within the level's sets, when today's check-in
  is good. Not in an easier week, and not with pregnancy, after birth, a red flag, an ongoing
  condition, feeling sick or the stairs check.
- split: two shorter parts for the same day, each with its own warm-up and cool-down.

Every function takes the same answers and progression as plan_picker.pick().
"""

import copy
import importlib.util
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("plan_picker", HERE / "plan_picker.py")
pp = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pp)
tt, lt, wp = pp.tt, pp.lt, pp.wp

CONDITION_KEYS = {"equipment", "quiet", "where"}
FEELING_STRONG_MIN_ENERGY = 4


def _result(status, message, **extra):
    return dict(status=status, message=message, **extra)


def _week(u, data, plans, lib, t, *, today, release_mode, progression, easier_week, moved_sessions, conditions):
    """This week's plan for these answers, with today's conditions and this week's moved sessions."""
    if conditions is not None:
        if not isinstance(conditions, dict) or set(conditions) - CONDITION_KEYS:
            return _result("invalid_input", "conditions may only change equipment, quiet and where, for today.")
        u = dict(u, **conditions)
    r = pp.pick(u, data, plans, lib, t, release_mode=release_mode, today=today, progression=progression,
                easier_week=easier_week)
    if r.get("status") == "plan" and moved_sessions:
        r = pp.move_sessions(r, moved_sessions, lib, today=today)
    return r


def _find_day(r, weekday):
    if weekday not in tt.DAY_ORDER:
        return None, _result("invalid_input", "weekday must be Mon to Sun.")
    if weekday not in r["schedule"]:
        upcoming = sorted(r["schedule"], key=lambda d: (tt.DAY_ORDER.index(d) - tt.DAY_ORDER.index(weekday)) % 7)
        return None, _result("rest_day", f"{weekday} is a rest day in your plan. Your next session is on {upcoming[0]}.",
                             weekday=weekday, next_session=upcoming[0])
    return r["schedule"].index(weekday), None


def _visible(lib, release_mode):
    return {k: e for k, e in lib.items() if e.get("review") == "approved"} if release_mode else lib


def _alternatives(day, item, lib, eff, level, t):
    """Safe moves for this slot: same kind of exercise, at least one of the same main muscles, allowed
    by the person's answers and level, not already in today's session. Same difficulty first; when
    there is none, the closest difficulty (marked)."""
    cur = lib[item["id"]]
    used = {i["id"] for i in day["items"]}
    found = []
    for c in lib.values():
        if (c["id"] in used or "main" not in c["roles"] or c["category"] != cur["category"]
                or not lt.mode_for(c, eff) or not tt.suits_level(c, level)):
            continue
        shared = set(c["primary"]) & set(cur["primary"])
        if not shared:
            continue
        dose = tt.dose_compatible(cur, item["dose"], c, level, t)
        if dose is None:
            continue
        gap = pp.DIFFICULTY_RANK.get(c["difficulty"], 0) - pp.DIFFICULTY_RANK.get(cur["difficulty"], 0)
        found.append((abs(gap), -len(shared), c["name"], c, dose, gap))
    found.sort(key=lambda x: x[:3])
    if found and found[0][0] == 0:
        found = [f for f in found if f[0] == 0]
    elif found:
        found = [f for f in found if f[0] == found[0][0]]
    return [dict(id=c["id"], name=c["name"], dose=dose, dose_text=tt.dose_text(c, dose), difficulty=c["difficulty"],
                 compared=("same difficulty" if gap == 0 else "easier" if gap < 0 else "harder"))
            for _, _, _, c, dose, gap in found]


def _items(day, lib):
    return [dict(id=i["id"], name=lib[i["id"]]["name"], dose=i["dose"], dose_text=tt.dose_text(lib[i["id"]], i["dose"]),
                 cautions=lib[i["id"]].get("cautions", []), region=pp.region_of(lib[i["id"]]))
            for i in day["items"]]


def _feeling_strong_blocked(u, easier_week, checkin, shorter=False):
    if shorter:
        return "today's session is shorter than planned"
    if easier_week:
        return "this is an easier week, which is part of your plan: one more set waits until next week"
    if u.get("pregnancy") or u.get("after_birth") or u.get("red_flags") or u.get("other_condition") \
            or u.get("sick_today") or not u.get("stairs_ok", True):
        return "your health answers keep today's session as planned"
    if not isinstance(checkin, dict):
        return "do today's check-in first"
    if checkin.get("body") != "fine" or type(checkin.get("energy")) is not int \
            or checkin["energy"] < FEELING_STRONG_MIN_ENERGY:
        return "today's check-in doesn't say you feel fine with good energy"
    return None


def swap_options(u, data, plans, lib, t, *, today, exercise_id, weekday=None, release_mode=True, progression=None,
                 easier_week=False, moved_sessions=None, conditions=None):
    """The safe alternatives for one move in today's session."""
    r = _week(u, data, plans, lib, t, today=today, release_mode=release_mode, progression=progression,
              easier_week=easier_week, moved_sessions=moved_sessions, conditions=conditions)
    if r.get("status") != "plan":
        return r
    weekday = weekday or tt.DAY_ORDER[today.weekday()]
    k, problem = _find_day(r, weekday)
    if problem:
        return problem
    day = r["q"]["days"][k]
    item = next((i for i in day["items"] if i["id"] == exercise_id), None)
    if item is None:
        return _result("invalid_input", f"{exercise_id} isn't in your {weekday} session.")
    eff = tt.effective_profile(plans[r["plan_id"]], r["profile"])
    options = _alternatives(day, item, _visible(lib, release_mode), eff, r["level"], t)
    return dict(status="ok", weekday=weekday, exercise_id=exercise_id, current=_items({"items": [item]}, lib)[0],
                options=options,
                message=None if options else "No other safe move trains the same muscles at your level yet.")


def build(u, data, plans, lib, t, *, today, weekday=None, release_mode=True, progression=None, easier_week=False,
          moved_sessions=None, minutes=None, conditions=None, swaps=None, feeling_strong=False, checkin=None,
          split=False):
    """Today's session with today's changes. Returns status "plan" with the session (and its two
    parts when split), "rest_day", or the week plan's own status when no plan could be made."""
    if minutes is not None and (type(minutes) is not int or not 5 <= minutes <= 90):
        return _result("invalid_input", "minutes must be a whole number from 5 to 90.")
    if type(feeling_strong) is not bool or type(split) is not bool:
        return _result("invalid_input", "feeling_strong and split must be true or false.")
    if swaps is not None and (not isinstance(swaps, list) or not all(
            isinstance(s, dict) and isinstance(s.get("from"), str) and isinstance(s.get("to"), str) for s in swaps)):
        return _result("invalid_input", "swaps must be a list of {from, to} exercise ids.")
    r = _week(u, data, plans, lib, t, today=today, release_mode=release_mode, progression=progression,
              easier_week=easier_week, moved_sessions=moved_sessions, conditions=conditions)
    if r.get("status") != "plan":
        return r
    weekday = weekday or tt.DAY_ORDER[today.weekday()]
    k, problem = _find_day(r, weekday)
    if problem:
        return problem

    q = copy.deepcopy(r["q"])
    day = q["days"][k]
    level = r["level"]
    lo, hi = tt.LEVEL_SETS[level]
    chosen = r["day_minutes"][weekday]
    eff = tt.effective_profile(plans[r["plan_id"]], r["profile"])
    view = _visible(lib, release_mode)
    notes, changes = [], []
    if conditions:
        changes.append("conditions")
        notes.append("Today's session suits today's conditions (" + ", ".join(sorted(conditions)) + "). "
                     "Your usual answers stay as they are.")

    # 1. Swaps the person picked from swap_options.
    for s in swaps or []:
        item = next((i for i in day["items"] if i["id"] == s["from"]), None)
        if item is None:
            return _result("invalid_input", f"{s['from']} isn't in your {weekday} session.")
        option = next((o for o in _alternatives(day, item, view, eff, level, t) if o["id"] == s["to"]), None)
        if option is None:
            return _result("invalid_input", f"{s['to']} isn't a safe swap for {lib[s['from']]['name']} today.")
        item.update(id=option["id"], dose=option["dose"], option=None)
        changes.append("swap")
        notes.append(f"Swapped today: {option['name']} instead of {lib[s['from']]['name']}.")

    # 2. Feeling strong: one more set on the main moves, within the level and the day's minutes.
    strong_applied = False
    if feeling_strong:
        shorter = minutes is not None and minutes < tt.session_minutes(q, day, lib, t)
        blocked = _feeling_strong_blocked(u, easier_week, checkin, shorter)
        if blocked:
            notes.append(f"Feeling strong: not today, because {blocked}.")
        else:
            limit = max(minutes or 0, chosen) + tt.EXTRA_MINUTES
            added = 0
            for i in day["items"]:
                e = lib[i["id"]]
                if e["category"] != "strength" or tt.MINS.match(i["dose"]):
                    continue
                sets = tt.dose_sets(i["dose"])
                if hi is not None and sets >= hi:
                    continue
                old = i["dose"]
                i["dose"] = tt.with_sets(old, sets + 1)
                if tt.session_minutes(q, day, lib, t) > limit:
                    i["dose"] = old
                    break
                added += 1
            strong_applied = added > 0
            if added:
                changes.append("feeling_strong")
                notes.append(f"Feeling strong: one more set on {added} {'move' if added == 1 else 'moves'} today. "
                             "It doesn't change your level or your plan.")
            else:
                notes.append("Feeling strong: your moves are already at your level's most sets, or there's no time "
                             "for more today.")

    # 3. Short on time today.
    if minutes is not None and minutes < tt.session_minutes(q, day, lib, t):
        changes.append("shorter")
        if minutes <= tt.CIRCUIT_AT_OR_BELOW and not day.get("circuit"):
            day["warmup"], day["cooldown"], day["circuit"] = "short", "short", True
            for role, table in (("warmup", "warmups"), ("cooldown", "cooldowns")):
                if (role, "short") not in q["blocks"]:
                    block, _, _ = tt.filter_block(role, [list(x) for x in data[table]["short"]], eff, lib)
                    q["blocks"][(role, "short")] = block
        for i in day["items"]:
            i.setdefault("orig_min", tt.dose_mins(i["dose"]) or 0)
        log = {"sets": 0, "cardio": 0, "dropped": [], "shorter": 0, "circuit": True, "block_swaps": [],
               "block_dropped": []}
        no_coverage = {a: 0 for a in tt.coverage(q["days"], lib)}  # today only: moves may be left out
        target_tags = tt.resolve_focus_tags(r.get("focus_area")) if r.get("focus_mode") else set()
        while tt.session_minutes(q, day, lib, t) > minutes:
            if not tt.trim_step(q, day, lib, no_coverage, log, target_tags=target_tags,
                                focus_mode=r.get("focus_mode") or "general", min_sets=lo):
                break
        took = tt.session_minutes(q, day, lib, t)
        text = f"Short on time: today's session is about {round(took)} minutes"
        if took > minutes:
            text += f", the shortest it can be at {pp.LEVEL_NAME[level]}"
        if log["dropped"]:
            text += ". Left out today: " + ", ".join(x.split(" (")[0] for x in log["dropped"])
        notes.append(text + ". Your weekly plan doesn't change.")

    took = tt.session_minutes(q, day, lib, t)
    if minutes is None and took > chosen:
        notes.append(f"Today's workout may take about {round(took - chosen)} extra minutes than the {chosen} minutes "
                     "you chose, because of the exercises, sets and rests in it.")

    # 4. Split into two parts, by time, each with the day's warm-up and cool-down.
    parts = None
    if split:
        if len(day["items"]) < 2:
            notes.append("This session is too short to split.")
        else:
            secs = [tt.item_seconds(lib[i["id"]], i["dose"], level, t) for i in day["items"]]
            half, run, cut = sum(secs) / 2, 0, 1
            for n, s in enumerate(secs[:-1], start=1):
                run += s
                cut = n
                if run >= half:
                    break
            parts = []
            for name, items in (("Part 1", day["items"][:cut]), ("Part 2", day["items"][cut:])):
                part = dict(day, items=items)
                parts.append(dict(name=name, minutes=tt.session_minutes(q, part, lib, t), items=_items(part, lib)))
            changes.append("split")
            notes.append("Split in two: do part 2 later today. Each part has its own warm-up and cool-down.")

    return dict(status="plan", weekday=weekday, level=level, plan_id=r["plan_id"], day_name=day["name"],
                circuit=bool(day.get("circuit")), chosen_minutes=chosen, minutes=round(took, 1),
                items=_items(day, lib), parts=parts, changes=changes, feeling_strong_applied=strong_applied,
                today_only=True, development_only=r.get("development_only", False), notes=notes)
