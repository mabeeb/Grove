# 1-day Plans (Proposal)

Workout App · 12 Nov 2026 · the saved 1-day weekly plan from your 11 Nov decisions · **draft for your trainer**

Your 11 Nov decisions include "a recurring 1–2 day/week plan… treated as planned workouts with normal tracking and review rules". The 2-day plans already exist. This file designs the **1-day** plans and lists the code changes they need.

The designs are in `1-day designs (proposal).json`, next to this file. They're **not yet in `templates.json`**: as the code stands, every check would flag a 1-day plan as "short" on every muscle group, because the checks expect 2 training days (see "Code changes" below).

## The rules

- **One full-body session a week:** a warm-up, about 7 main exercises covering all 9 muscle areas once, and a cool-down. The default day is Wednesday; the user can move it.
- **Coverage:** every muscle area in that one session. "2 or more days per group" becomes "**at least min(2, training days)**", which is 1 for a 1-day plan and 2 for everything else.
- **Same as other plans:**
  - the three levels;
  - fitting to the user's minutes, including a 10-minute circuit;
  - safety filters, swaps and weekly reviews;
  - progression steps and easier week 4;
  - "Go lighter" and the check-in.
- **Points:** 60 ÷ planned days, so the one session is worth 60, the same weekly total as any full plan.
- **Missed session:** moves to the next rest day that week, as now; no catch-up if the week runs out.
- **An honest note in the plan:** "One session a week is a good start. WHO advises muscle-strengthening work on 2 or more days a week (3 for teens). When you're ready, add a day in your profile; your level stays."
  - **Teens:** WHO asks for 3 days, so never present 1 day as meeting it (the same rule as the 2-day teen plan).
  - **65+:** the other days suggest 5 minutes of balance practice, because WHO asks older adults for balance work on 3 or more days.
- **Monthly check:** "Has anything changed?" also offers "Want to add a day?" to people on 1 day.

## The designs

**Standard, 1 day: "Full body"**

| Area | Gentle | Moderate | Challenging |
| --- | --- | --- | --- |
| Thighs and glutes | Sit to stand 2×10 | Squat 2×12 | Squat 3×15 |
| Chest and arms | Incline push-up 2×8 | Push-up 2×max | Push-up 3×max |
| Upper back | Wall angel 2×8 | Backpack row 2×10 | Backpack row 3×12 |
| Glutes and lower back | Glute bridge 2×10 | Glute bridge 2×12 | Single-leg glute bridge 2×10 each |
| Shoulders | Backpack overhead press 2×8 | Backpack overhead press 2×10 | Pike push-up 3×8 |
| Core | Dead bug 2×6 each | Bird dog 2×8 each | Plank 3×40 s |
| Calves | Calf raise 1×12 | Calf raise 1×20 | Calf raise 2×20 |
| Cardio | – | Walk-jog intervals 5 min | Walk-jog intervals 5 min |
| **Length as written** | 19.7 min (target 10–20) | 28.7 min (20–30) | 43 min (30–45) |

**65+, 1 day: "Full body and balance"**

| Area | Gentle | Moderate | Challenging |
| --- | --- | --- | --- |
| Thighs and glutes | Sit to stand 2×8 | Sit to stand 3×10 | Squat 3×12 |
| Chest and arms | Wall push-up 1×10 | Incline push-up 2×10 | Incline push-up 3×12 |
| Upper back | Reverse fly 1×10 | Backpack row 2×10 | Backpack row 3×12 |
| Lower back and glutes | Standing hip hinge 1×10 | Standing hip hinge 2×10 | Standing hip hinge 3×10 |
| Shoulders | Backpack overhead press 1×10 | Backpack overhead press 2×10 | Backpack overhead press 3×10 |
| Core | Standing bird dog 1×6 each | Standing bird dog 2×8 each | Incline plank 3×30 s |
| Calves | Seated heel raise 1×12 | Calf raise 2×12 | Calf raise 3×15 |
| Balance | Tandem stance 2×20 s each | Heel-to-toe walk 2×45 s | One-leg stand 2×20 s each |
| **Length as written** | 16.3 min | 28.3 min | 41.7 min |

**Gentle limits** (11 Nov): every Gentle dose is at most 2 sets and 12 reps, and the Seated heel raise is 1×12, as in the other 65+ plans since the 12 Nov dose check.

**Your trainer should check:** the exercise picks, the doses, and whether 1 day should be offered to teens, in pregnancy and after birth, or only to adults.

## Tried on a copy of the project (12 Nov 2026)

The two designs were added to a copy of `templates.json`, and the coverage target was relaxed as below. Then:
- **The template checker:** all 6 plans have 0 issues, cover all 9 areas, and fit their target lengths.
- **The v12 picker with 1 day per week:**

| Person | Plan | Length | Not allowed |
| --- | --- | --- | --- |
| Adult beginner, no items, 20 min | std-1-gentle | 18.9 of 20 min | none |
| Adult, moderate, 30 min | std-1-moderate | 28.7 of 30 min | none |
| Teen, 15, challenging, 45 min | std-1-challenging | 43.5 of 45 min | none |
| 67, knee problem, 20 min | older-1-gentle | 17.1 of 20 min | none |
| 82, frail, chair only | older-1-gentle | 18.4 of 20 min | none |
| Busy student, 10 min | std-1-gentle (circuit) | 9.5 of 10 min | none |

Swaps worked as usual. For example, with no table or backpack, the beginner got a wall push-up and a Y-T-W raise.

## Code changes (yours)

1. **`templates.json`:** add the two objects from `1-day designs (proposal).json` to `designs`. The plans become 30, not 24.
2. **`template_tools.py`:**
   - **The coverage target:** in `coverage_report`, `unresolved = {… n < 2 …}` becomes `n < min(2, len(days))`. In `repair_coverage`, `while coverage(days, lib)[area] < 2` uses the same `min(2, len(days))`.
   - **The checker's own counts:** apply the same rule to the "short" and "groups lost" columns in `Template check report.md`. Without it, 1-day plans show every group as short.
   - **Duplicate function:** `fill_thin_sessions` is defined twice (around lines 361 and 385). The second silently replaces the first; keep one.
3. **`plan_picker.py`:**
   - accept `days` = 1 (with a check that days is 1 to 5);
   - count `groups` with the same `min(2, days)` rule (today 1-day plans report 0/9);
   - add the honest note above for 1-day plans.
4. **Tests to add:**
   - a 1-day plan covers all 9 areas once;
   - it fits 10, 20, 30 and 45 minutes;
   - Gentle stays within 3 sets and 12 reps;
   - the 1-day plan has the note;
   - the points for one session are 60.

## Checked again after the fixes (12 Nov 2026, later): not implemented

These designs are still **not in `templates.json`**. They wait for your trainer's approval. The check below ran on a scratch copy only.

- **Through today's fixed picker:** 900 of 900 trial cases got a plan. That's 5 test users × 3 starting levels × 10, 20, 30 and 45 minutes × no injury or each of 14 injuries.
  - No move the person's answers rule out, warm-ups included.
  - No muscle group short without a stated reason.
  - No harder-than-beginner move at Gentle, and no dose over the Gentle caps at Steps 1, 2 or 3.
  - Every session fits its time, and every plan has the "2 or more days" note.
- **Correction to "cover all 9 areas" above:** that was measured after the picker's automatic repair. **As written, `std-1-gentle` and `std-1-challenging` don't train the lower back:** it only gets light or medium help, from Wall angel and Glute bridge, or from Squat, Backpack row and Plank. The picker then adds Superman hold on its own, so the person's session differs from the reviewed design. In the Gentle plan, that takes the session to about 21.6 minutes, against its 10 to 20 minute target.
  - **For your trainer:** add a lower-back move to those two designs (for example Superman hold, with a Gentle and a Challenging dose), or pick another.
- **The code changes listed above are confirmed.** Also needed:
  - the new answer check (`validate_answers`) must accept `days` = 1;
  - two tests change with it: `test_time_fit.py` counts 9 groups on 2 or more days, and `test_validate_answers.py` expects 1 day to be invalid;
  - the `limited` and `unresolved` checks in `coverage_report` use the same min(2, days) rule.

## Also updated (12 Nov)

- `Questionnaire.md` 5.3: days 1 to 5.
- `Plan engine.md` section 2.
- `Backend and database.md` section 8: 1 day = 60 points.
- **Screens:** the days question on Where and when (phone and laptop) and on laptop Profile edit now includes 1.
