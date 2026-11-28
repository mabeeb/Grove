# Plan Engine

Workout App 1.0 · updated 21 Nov 2026 · trainer and doctor reviews reported complete by the project owner; reviewer names were not supplied

The owner reports that the trainer approved the exercise and training rules on 21 Nov 2026, and a qualified doctor approved the clinical items on 17 Nov 2026. These approvals are recorded as owner-reported; they have not been independently verified. They do not establish legal review, production readiness, or real-world safety or effectiveness.

The engine turns questionnaire answers into a fixed weekly plan. The weekly review then changes the level, at most once a week. The daily check-in changes today only. Every rule here is either built and tested in the tools (section 11) or marked as not built yet (section 12). The decision numbers point to `Design decisions (7 Nov 2026).md`.

## 1. How a plan is built

`Plan templates/plan_picker.py` runs these steps in order.

1. **Safety gate.** Under 13: no account or personalized plan. Any red flag: no plan until "My doctor has cleared me". Pregnancy complication: no plan until cleared. After birth: no plan until a doctor or midwife clears her. Keep an uncleared after-birth gate until clearance is explicitly recorded, even after 12 months; 12 months ends postpartum-specific exercise filters, not the clearance gate. The owner reports that a qualified doctor reviewed the same gate after a C-section; this is a product rule, not an individual medical assessment. Due date passed: ask "Has your baby arrived?". The library and lessons stay open in every case.
2. **Family and days.** 65+ uses the 65+ family, and everyone else the standard family. The number of days is the user's answer, at every level (decision 12).
3. **Starting level** (section 3).
4. **Template:** family, days, and level pick one of 24 plans (section 2).
5. **Safety filters** (section 4), then **swaps**, the **coverage check**, and the **fallback** (section 5).
6. **Teen rule:** under 18, "max" sets become fixed reps: Gentle 8, Moderate 12, Challenging 15 (audit rule 8).
7. **Fit the user's minutes** (section 6). A "no time" quit reason means 10 minutes.
8. **Notes the app shows:** reminders, why the level, paused areas, indoor and quiet, movement breaks, sleep tips, pregnancy, 65+, condition, sick-today notes, equipment reassurance when relevant, and (if “Lost motivation” was selected) “Why this plan” first plus an offer to turn on reminders. Enable reminders only after explicit permission.

## 2. Templates

All templates are in `Plan templates/templates.json` and shown side by side in `Templates.md`.

| Family | Days | Sessions |
| --- | --- | --- |
| Standard | 1 (proposed 12 Nov 2026) | Full body: one session covering all 9 areas |
| Standard | 2 | Full body A, Full body B |
| Standard | 3 | Full body A, Full body B, Cardio and full body |
| Standard | 4 | Push, Legs, Pull and core, Cardio and full body (your plan is the Moderate one) |
| Standard | 5 | The 4-day plan plus a lighter Wednesday: walk and core |
| 65+ | 1 (proposed 12 Nov 2026) | Full body and balance: one session, with balance practice suggested on other days |
| 65+ | 2 | Two full body and balance sessions, plus a short balance routine on Saturday (5 to 12 minutes) |
| 65+ | 3 | Two full body and balance sessions, plus walk, strength and balance |
| 65+ | 4 | The 3-day plan plus a balance and light strength day |
| 65+ | 5 | The 4-day plan plus a lighter Wednesday: walk and balance |

Every family comes in **Gentle, Moderate, and Challenging**, making 24 plans (30 once the proposed 1-day plans are added: a 65+ "Full body and balance" session and the standard one above; see `Plan templates/1-day plans (proposal, 12 Nov 2026).md`. A 1-day plan needs each muscle area on at least min(2, training days) days, so once). Each session is a warm-up, a main block, and a cool-down. Session targets: Gentle 10 to 20 minutes, Moderate 20 to 30, Challenging 30 to 45.

The **65+ family** is seated and supported, with no floor work, and every session includes a balance exercise. Balance and strength work happens on 3 or more days, as WHO asks for older adults.

**Strict opt-in for standard/harder exercise options at 65+:** the default remains the 65+ family. A user may opt in only if they explicitly request it, answer Yes to both the floor-transfer and one-leg-stand checks, and answer No to having had a fall in the last year. Any No or missing answer blocks the opt-in. All health, injury, ability, pregnancy, space, noise, and equipment filters still apply; the 65+ balance requirement remains. This opt-in changes exercise eligibility only; it does not itself change the user’s level or progression.

**Day themes** keep exercises on the right day: a push day takes push, arms, and core moves; a legs day takes squat, lunge, hinge, calf, hips, and core moves; a pull and core day takes pull, back, arms, core, and hinge moves; full-body days take anything.

## 3. Starting level

**Owner decision, 21 Nov 2026: the level the person chooses (3.7, "How hard do you want to start?") is the level they get.** Experienced people must not be held to easy workouts. Activity (3.1), experience (3.5) and quit reasons (3.6) no longer lower or raise it. (Before, the lowest of activity, experience, the chosen intensity and the stairs check won, so most people got Gentle.)

Only these safety limits can lower the chosen level, and each one is explained in the plan's "why" lines. **Trainer and doctor review reported complete by the owner (21 Nov and 17 Nov 2026, respectively):**

1. **Stairs check (3.2) answered No:** Gentle.
2. **Pregnancy or after birth:** regular exercise before pregnancy keeps the chosen level; none or light starts Gentle (decision 2).
3. **Cleared after a red flag:** Gentle (audit rule 5).
4. **Ongoing condition or medication:** one level gentler.
5. **Age 65+:** Moderate at most.

(A "beginner guard", inactive beginners choosing Challenging start at Moderate, was added and then removed on 21 Nov 2026: owner decision.)

**Goal and focus swaps never make a plan easier:** at Moderate and Challenging, a move swapped in for a goal or focus is at least as hard as the one it replaces, when such a move is allowed (`plan_picker._not_easier`). Safety swaps (injury, equipment, space, noise) still pick the closest allowed move, which can be easier.

**Challenging uses harder versions** (owner decision and trainer review reported complete, 21 Nov 2026): each strength move becomes the hardest version in its library family (`family` and `rank`, the "Make it harder" ladder) that these answers allow, at most 2 ranks above the template's pick, while every muscle group keeps 2 days a week (`plan_picker._use_harder_versions`). The plan's notes list what changed.

**Sixteen harder moves** were added and marked approved after the trainer review reported by the owner on 21 Nov 2026. The owner also reports doctor review of the relevant pregnancy/postpartum and older-adult restrictions on 17 Nov 2026. The review record is in `Exercise library/exercises.json`; this does not approve the whole app or its implementation.

**When fitting the minutes cuts a lot** (more than 30% of the week's sets, above Gentle), the plan says which session length the level is built for (Gentle 10–20, Moderate 20–30, Challenging 30–45 minutes) and suggests more minutes or more days. It never suggests a lower level.

Code: `plan_picker.starting_level()`; tests: `test_age_routing.py`.

The historical `sore_or_hurt` quit reason is context only. It does not change the starting level or progression and does not automatically add stretching. Current health disclosures and the daily check-in determine applicable safety filters and adjustments.

Sleep never sets the level on its own (decision 5).

## 4. Safety filters

Each exercise's tags are in `Exercise library/exercises.json`, and the filters live in `library_tools.py` (`mode_for`).

| Who | Removed | Allowed only with support |
| --- | --- | --- |
| Can't get down to the floor | floor exercises | n/a |
| Can't stand on one leg, or fell in the last year | high-balance moves | medium-balance moves, holding a chair or wall |
| 65+ | face-down floor work, high impact, high balance | medium-balance moves |
| Pregnant, any trimester | head-below-hips moves (pike push-up) | n/a |
| Pregnant, after the first trimester | lying on the back or the belly, high balance | medium-balance moves |
| Small indoor space | anything needing more than about 2 × 1 m | n/a |
| Indoors only (either indoor answer, or "embarrassed") | outdoor walks and jogs | n/a |
| Quiet (or "embarrassed") | high impact and noisy moves | n/a |
| Equipment checklist | anything needing an item they don't have (since 12 Nov this includes a wall and a doorway) | n/a |
| Injury at sign-up, or pain in the check-in | every exercise loading that area, as main mover or helper | n/a |

**Equipment IDs (V1, decided 11 Nov 2026):** `sturdy_chair`, `wall`, `table_or_counter`, `doorway`, `stable_step` and `backpack`; no bottles, dumbbells or bands in V1, and `backpack_or_bottles` needs the backpack. The 9 Nov list (`bottles`, `dumbbells`, `resistance_bands`) is kept for a later version. **Before 11 Nov:** `sturdy_chair`, `table_or_counter`, `stable_step`, `backpack`, `bottles`, `dumbbells`, and `resistance_bands` are separate checklist choices. An exercise requiring an item is eligible only when that item is checked. `none` is exclusive and means no optional equipment. A wall and a doorway were assumed before 11 Nov; since then they're choices, used only when ticked (in the code since 12 Nov). Equipment availability never overrides another safety or age/ability filter.

## 5. Swaps, coverage check, and fallback

**Swaps.** A removed exercise is replaced by the closest allowed one:

- the same main area or movement group first, then anything that trains one of the same areas;
- never harder than the original; Gentle plans swap only to beginner moves; within a ladder, the nearest easier step;
- 65+ plans never swap to floor work;
- warm-up and cool-down moves swap within their own role.

**Boredom rotation.** If “Boring” was selected as a quit reason, rotate between equivalent, reviewed exercises in the same movement/replacement group across sessions. Every rotated exercise must pass the same safety, ability, injury, pregnancy, space, noise, and equipment filters. Preserve the planned muscle coverage, session time, equipment requirements, dose, and level; add no days, sets, or minutes. If there is no equivalent safe option, keep the current exercise rather than forcing a poor swap.

**Coverage check.** After swaps, the engine aims to train every muscle group on 2 or more days. A group counts on a day when an exercise uses it as a main area or a heavy helper. A short group gets an exercise added on a day whose theme fits it only when that exercise is reviewed and passes every applicable safety, injury, ability, pregnancy, space, noise, and equipment filter. If no eligible exercise is available, mark that group as paused and explain why; coverage never overrides a safety filter. Doses: Gentle 2 × 8, Moderate 2 × 10, Challenging 3 × 10 (holds 2 × 20 s, 2 × 30 s, 3 × 30 s). Injured areas are skipped.

**Fallback.** A session left with fewer than 3 strength exercises may be topped up only with a reviewed exercise from the week's least-trained eligible areas that passes every applicable filter. If no safe replacement or fallback is available, show a shortened session using only safe, available exercises. If there are not enough exercises for a suitable session, recommend rest or skipping today. Never add an unreviewed or disallowed filler exercise to meet an exercise count or coverage target. Apply the same rule to substitutions made during daily check-ins and workouts.

**Paused areas.** When every exercise for a group loads an injured area (for example all thigh work with a knee injury), that group is paused and the app says so: "Work for the thighs is paused to protect your knees. Everything else keeps going."

## 6. Goal focus, aerobic ramp, and fitting time

### Goal focus (trainer and doctor review reported complete)

Goals affect which already-eligible exercises are preferred; they never override safety, age/ability, injury, pregnancy, equipment, or time filters. A goal does not add training days or extend the user's chosen session length.

| Goal | Plan rule |
| --- | --- |
| Feel healthier overall | Keep the balanced template; no added volume. |
| Build strength | Prefer eligible resistance exercises when choosing among equivalent options; use the normal progression steps, not extra sets. |
| Shape a specific area | Prefer eligible exercises tagged for the chosen focus area within an existing accessory slot; retain whole-body coverage and do not promise spot reduction. |
| Improve stamina | Use the aerobic ramp below. |
| Lose body fat | Keep a balanced strength-and-cardio plan; do not add volume or promise a particular weight or body-fat result. |
| Loosen up stiffness | Include gentle, reviewed mobility moves in the warm-up or cool-down when time permits; never stretch into pain. Pain follows the safety rules. |

### Focus options for "Shape a specific area" (owner decision; trainer review reported complete, 21 Nov 2026)

| Option (`focus_mode`) | What the plan does | Measured (3 days, 30 min) |
| --- | --- | --- |
| Full body (`general`) | The template as designed, at the chosen level, for the whole body. | 12–27% of strength moves on the area |
| Balanced (`balanced`) | Stays fully balanced: every muscle group at least 2 days a week. A focus move only replaces a move that trains the same muscles. | 20–40% |
| Focused (`focused`; old `focused_only` is read as this) | Mostly the chosen area. Every other muscle group keeps a very small base: at least `FOCUSED_BASE_DAYS` = 1 day a week. When time is trimmed, other moves go first. | 62–73% |

Nothing adds exercises, sets or minutes: moves are swapped within the plan, using approved moves and doses. Code: `plan_picker.py` (`_refine_slots_for_goals`, `_adapt_slots_for_focused`), `template_tools.py` (`FOCUSED_BASE_DAYS`, `trim_step`); tests: `test_goal_focus.py`.

**Goal-shaped template variants (`Plan templates/goal_variants.json`, review sheet `Plan templates/Goal variants.md`):** optional slot additions for specific design/goal combinations before safety filters and swaps run (`template_tools.load_goal_variants`, `apply_goal_variant`, `check_goal_variant`, and `plan_picker._select_goal_variant`). The initial `glutes_legs` variant for `std-3` (slot 7 on `Full body A` and `Cardio and full body` across Gentle, Moderate, and Challenging) is currently marked `"review": "pending_trainer_review"`, so `release_mode=True` falls back cleanly to the standard balanced plan until trainer sign-off, while `release_mode=False` (or `WORKOUT_APP_DRAFTS=1`) activates it.

Users may choose up to two goals. Apply both only within the existing plan and time limit; do not stack extra volume. If the goals compete, preserve the balanced plan and explain the trade-off rather than silently extending the workout.

### Aerobic ramp (review reported complete; implementation remains open)

- The starting dose is the cardio already in the user's selected template. The stamina goal activates the ramp; other goals keep their template cardio unless the user chooses an optional walk or movement break.
- Track scheduled in-app aerobic minutes separately from activity the user reports doing outside the app. Do not imply the app plan alone meets a public-health target unless all relevant activity is actually measured.
- **Reviewed starting value:** add 5 minutes to the total weekly moderate-intensity cardio dose at one progression step—not 5 minutes to every session. This is a configurable app rule, not a universal medical prescription. The owner reports trainer and doctor review; the current app implementation and tests for this ramp remain incomplete.
- Use the same progression confirmation and timing in section 7: hold the dose for three regular weeks; week 4 is easier with no aerobic increase; the next dose can begin in week 5 when the progression criteria are met. A repeated “Too hard” response lowers one aerobic step under those same rules.
- Spread any increase across existing cardio sessions only when it fits. Never add a workout day, exceed the user's per-session time, or silently remove required strength or balance work. If there is no room, hold the dose and offer an optional, safe walk only if the user wants one.
- Use age- and condition-appropriate templates. Do not apply an adult target or the increment automatically to teens, pregnancy or after-birth plans, red-flag users, or users with exercise restrictions. Preserve the reviewed 65+ balance and support requirements.
- WHO guidance is for total activity, not just app workouts: ages 5–17 should average 60 minutes a day of moderate-to-vigorous activity and include muscle- and bone-strengthening activity at least 3 days a week. Adults 18–64 and adults 65+ should aim for 150–300 minutes of moderate activity or 75–150 minutes of vigorous activity weekly; older adults with poor mobility should also do balance-focused activity 3 or more days a week. Treat these as context for education, not as a claim that the app's scheduled cardio alone meets them. The 2-day teen plan remains available by user choice but should not be presented as meeting the 3-day strengthening guidance. [^https://www.who.int/initiatives/behealthy/physical-activity]

### Focus workouts (trainer and doctor review reported complete; 21 Nov 2026)

The goal barely changes the weekly plan today: one person with 13 different goal choices got the same 3-day plan every time, with only 2 glute moves a week for "shape my glutes". Focus workouts are the first answer for people who want to work one area. They're the Quick workout of `Home equipment and new features (9 Nov 2026).md`, section 5.3: a one-off session that never changes the plan, the level or the progression, and earns no points.

- **Areas:** Core, Glutes, Legs, Arms, Upper body (`Plan templates/focus_workouts.json`), for 10, 20 or 30 minutes. They're in the app's Library.
- **Same safety as the plan:** the same gates (age, red flags, pregnancy, after birth, missing answers), the same filters (floor, balance, pregnancy, injuries, space, noise, ticked items), plus today's sore areas from the check-in. Never above the person's own level; Gentle gets beginner moves only.
- **No new exercises or numbers:** moves come from the approved library (strength moves that train the area). Each dose is the dose the approved templates give that move at that level, or the engine's standard added-move dose. At 10 minutes the workout is a circuit.
- **Same answers, same workout:** the moves are picked in a fixed order, so the workout is explainable and testable.
- **Rest days:** at Gentle and Moderate, a rest day offers a walk or gentle mobility instead (section 5.4 of the 9 Nov file).
- **Review status:** `focus_workouts.json` records the approval reported by the owner. The API can serve them in release mode; this does not make the prototype production-ready.
- **Code and tests:** `focus_workouts.py`, `test_focus_workouts.py` (17 tests). `python focus_workouts.py` writes `Focus workouts.md`, the review sheet.
- **Content limitation:** several workouts are short or unavailable at Gentle, because the library has few beginner moves for some areas (Arms at Gentle with only Wall and Doorway: none). Review approval does not add the missing beginner exercises.
- **For the owner:** may someone do a focus workout on a training day as well as the planned session? It's allowed now; the rest-day rule is the only limit.

### Fitting the user's minutes

No session runs longer than the user's answer (decision 12). Cuts happen in this order, rechecking after each, starting from the end of the session:

1. Sets above 2, down to 2
2. Cardio, down to half its planned time (at least 5 minutes)
3. Sets, down to 1
4. An exercise the coverage check doesn't need
5. Cardio, down to 3 minutes
6. Shorter sets: 2 fewer reps or 5 seconds off a hold (never under 6 reps or 15 seconds)

Balance exercises are reduced but never dropped. **At 10 minutes** the session runs as a circuit: 15 seconds between exercises, 30 seconds between rounds, and a 1-minute warm-up and cool-down. If fitting removes more than 30% of the week's sets above Gentle, the app suggests more minutes or more days (never a lower level: the level is the person's choice).

**Up to 5 extra minutes** (owner decision, 21 Nov 2026; replaces "no session runs longer" above): when a session's exercises, sets and rests need more than the chosen minutes, the session may run up to 5 minutes over (`template_tools.EXTRA_MINUTES`) instead of losing exercises. Cutting starts only past that. The plan says so first, for example "Some sessions may take a few minutes longer than the 20 minutes you chose… Mon about 24 min (never more than 5 extra minutes)", and the result has `chosen_minutes` and `extra_minutes` per day. Session times are always worked out from the exercises, sets and rests (section 10). If even 5 extra minutes isn't enough, the plan isn't released and the message names the shortest session, or the number of days, that works.

**Minutes per day and circuit style** (owner decisions, 21 Nov 2026): see section 9, "Flexible options".

## 7. Week to week: progression

A **level** is Gentle, Moderate, or Challenging. A **step** is 1, 2, or 3 within a level. At most one progression change is applied at a weekly review.

Feedback counts accumulate separately within the current step; they do not have to be consecutive. “Just right” does not change the plan or erase the Too-easy/Too-hard counts.

- **Just right:** count toward 3. The third rating qualifies the user for the scheduled step-up, but does not cause an immediate change by itself.
- **Too easy:** count toward 2. The second rating qualifies one step-up at the next scheduled progression point; it does not shorten the three-week adaptation period.
- **Too hard:** count toward 2. The second rating lowers the plan by one step at the next review. If an up-step and down-step are both pending, the Too-hard reduction takes priority. Go-lighter selections are recorded separately and do not count as Too-hard ratings; only explicit weekly-review answers count.
- After any step change, reset all three counts. No review means no new feedback count.

**Schedule:** hold each step for 3 regular weeks. Week 4 is easier (one set fewer per exercise, never below 1) and has no increase. The next step starts in week 5 if the progression criteria are met. Step 1 is the template; Step 2 adds 2 reps or 10 seconds per set; Step 3 adds a set to the main exercises. “Make it harder” cannot bypass the review counts or schedule. **Decided 11 Nov 2026 (rule B, replacing 9 Nov):** from week 4 on a step, once beginner lessons 1 and 3 are read, the user can pick harder versions of chosen exercises. The choice is saved as a pending request and starts only when the weekly review allows a step-up. That step-up is the harder version, never stacked with another increase, and two “Too hard” ratings still come first (`Home equipment and new features (9 Nov 2026).md`, section 5.1). **Gentle caps (11 Nov, trainer review reported complete 21 Nov 2026):** at most 3 sets per exercise, fixed reps or seconds, never "max"; Step 2 and Step 3 increases are capped per exercise (`Decisions and pre-build (11 Nov 2026)/Gentle dose rules (trainer review).md`). Weighted exercises follow the same schedule, with load set by reps left in the tank (section 3 of that file).

**Boundaries:** at Challenging, Step 3, two Too-easy ratings show that the user is at the current maximum; do not add unreviewed difficulty, days, or time. At Gentle, Step 1, two Too-hard ratings keep the user at the minimum and offer a shorter/easier session. No progression above Challenging, Step 3 or below Gentle, Step 1 is built into version 1.

Sleep is recorded for the user's own history and may contribute to aggregate reporting only; it never changes today's workout, progression, or level. The daily check-in never changes the future plan.

### Sets, levels and harder steps (owner decisions; trainer and doctor review reported complete, 21 Nov 2026)

These replace "Step 2 adds 2 reps, Step 3 adds a set" and the "no progression above Challenging, Step 3" boundary above. The review counts, the 3-week hold and the easier 4th week are unchanged.

- **Sets per main exercise by level:** Gentle 1 to 3, Moderate 2 to 6, Challenging at least 3 with no maximum yet (`LEVEL_SETS`, the same in `template_tools.py` and `weekly_progression.py`). Every plan keeps them; trimming never cuts below the minimum.
- **Every step-up adds one set** to the main exercises (the record's `sets`).
- **At the level's maximum, or the most sets that fit the person's minutes, the person moves up a level** and carries the sets on: Moderate's 6 becomes Challenging's 7, if 7 fits their minutes. `plan_picker.max_sets_that_fit()` works out the most sets that fit at a level; the next level's minimum must fit too, and the person's safety limits must allow it (65+: Moderate at most).
- **When sets can't grow any more, the moves get harder:** a "harder" step uses harder versions of moves (one more rank on the "Make it harder" ladder per step) and adds 2 reps or 10 seconds per set, up to 20 reps or 60 seconds.
- **Too hard twice** undoes the last change: a harder step first, then a set, then down a level.
- **An easier week** takes one set off, never below the level's minimum; at the minimum it takes 2 reps or 10 seconds off instead (Gentle keeps its rule).
- **Plans built from the progression:** `pick(..., progression=state, easier_week=...)` makes the plan for that week: its level, at least its sets on every main move, its harder steps, and the person's own ratings (below). The progression's level is never above what the answers' safety limits allow. If the sets don't fit the minutes, goal swaps and harder versions are left out first, then extra sets are cut, and the plan says what was left out.
- The record: `{level, step, sets, harder, weeks_on_step, counts}`, plus optional `moves` and `regions` (below). Records saved before 21 Nov get `sets` and `harder` filled in.

## 8. Day to day: the check-in

The plan is fixed for the week; a check-in changes **today only** (spec Tab 1, decisions 4 and 7).

- **Energy 1 to 5:** 1 or 2 offers a "go lighter today" button (fewer sets, easier versions). The user decides. Choosing it affects today only; it is not a weekly "Too hard" rating and never counts toward progression.
- **Sleep:** Poor, OK, or Good, saved for the user’s personal history; it does not affect the plan or progression.
- **Body:** fine, sore muscles, pain, something else feels wrong, or unwell (audit rule 4). For sore muscles, ask mild, moderate, or strong; ask area for soreness or pain.
- **Only exercises that load the flagged area change.** Mild soreness replaces main movers; moderate soreness also replaces heavy helpers; strong soreness and pain replace every exercise that loads the area. Warm-up and cardio follow the same rule. Any replacement must pass all filters and be reviewed; otherwise shorten the session or recommend rest under section 5.
- **Something else feels wrong** (chest pain, dizziness, trouble breathing, feeling faint, swelling, and the pregnancy warning signs for pregnant users): stop, no workout, medical advice.
- **Unwell:** rest suggested; it counts as a check-in rest day.
- **Goal area is the sore one:** the same swaps, with a note that the work returns when the soreness fades.
- **Coming back:** when the area is mostly fine, its exercises return at about half the usual sets for the first session.
- **Pain for about a week, or getting worse:** advice to see a doctor or physiotherapist; it never forces rest days.
- **During a workout:** a "Something hurts" button asks where, skips today's remaining exercises for that area, and carries over to the next check-in (audit rule 3).

## 9. Life changes

| Event | What happens |
| --- | --- |
| A missed session | Moves to the next rest day; never two sessions in one day; no catch-up if the week runs out (audit rule 1). The person can also move a session themselves (section 9, "Flexible options") |
| Turning 18 | Teen limits lift on the exact 18th birthday, using the privately stored date of birth (audit rule 7) |
| Turning 65 | Ask "Switch to the 65+ plans or keep yours?" on the exact 65th birthday, using the privately stored date of birth (audit rule 7) |
| Due date reached | Ask "Has your baby arrived?"; yes switches to the after-birth rules (audit rule 6) |
| 12 months after birth | Postpartum-specific exercise filters end. An uncleared personalized-plan gate remains until clearance is explicitly recorded; do not auto-unlock at 12 months. |
| Cleared by a doctor | The plan unlocks at Gentle (audit rule 5) |
| Monthly "Has anything changed?" | Sleep, work pattern, schedule, new injuries, and health; a health change re-runs the health check (audit rule 12) |
| Answers edited in the profile | Goal, place, time, and habits: the plan rebuilds, keeping level and progress. Health: the safety check re-runs. Starting point: saved, level unchanged. "Start my plan over": a full rebuild, level included (`Flowcharts.md`, chart 8) |

### Flexible options (owner decisions; trainer review reported complete, 21 Nov 2026)

Twelve ways to make the plan fit the person's life. The engine and the API have them; the app screens come in a later pass.

| Option | What it does | Where |
| --- | --- | --- |
| Up to 5 extra minutes | A session may run up to 5 minutes over the chosen length instead of losing exercises; the plan says so | section 6; `pick()` |
| Training days | The person picks their days (`training_days`, as many as `days`). Sessions go on them in the order with the fewest muscle groups worked on back-to-back days; if two days in a row still share muscles, the plan says so | `pick()`, `assign_days()` |
| Minutes per day | A different length on some days (`minutes_by_day`, e.g. `{"Sat": 45}`; 10, 20, 30 or 45). A 10-minute day is a circuit; the others aren't | `pick()`, `trim_plan(day_minutes=)` |
| Circuit style | `session_style: "circuit"`: every session as a circuit (one set of each move in a row, 30 s between rounds) at any length, keeping its usual warm-up and cool-down. Moderate and Challenging only; Gentle keeps its rests | `pick()`, `trim_plan(circuit_style=)` |
| Move a session | This week only: a session moves to a rest day that hasn't passed, never onto a day that has a session | `move_sessions()`; `moved_sessions` in the API |
| Short on time today | Today's session cut to the minutes the person has: sets first, then moves from the end; balance work stays; never below the level's minimum sets. If it can't get that short, it says the shortest it can be | `today_session.build(minutes=)` |
| Today's conditions | Different equipment, quiet or space today (e.g. away from home): today's session is rebuilt with every safety rule for them | `today_session.build(conditions=)` |
| Swap a move | Safe alternatives for one move: same kind of exercise, at least one of the same main muscles, allowed by the answers and level, same difficulty (or the closest), approved moves only for real users; the dose is converted | `today_session.swap_options()`, `build(swaps=)` |
| Feeling strong | One more set on the main moves today, within the level's sets and the day's minutes plus 5. Only when today's check-in says "fine" with energy 4 or 5; not in an easier week; not with pregnancy, after birth, a red flag, an ongoing condition, feeling sick or the stairs check. Doesn't count toward progression | `today_session.build(feeling_strong=, checkin=)` |
| Split in two | Today's moves in two parts of about equal time, in order, each with the day's warm-up and cool-down | `today_session.build(split=)` |
| Rate a single move | Too easy: one more set (at most 2 above the week's target), then 2 more reps or 10 more seconds. Too hard: one set fewer (never below the level's minimum), then fewer reps or seconds, then a suggestion to swap it. Kept from week to week at the same level; a new level starts fresh | `weekly_progression.move_feedback()` |
| Upper body, lower body and core | Rated on their own at the end of a week: a region can go lighter (never below the level's minimum) or one set further than the week's target | `weekly_progression.region_feedback()` |
| Back after a break | Under 2 weeks off: no change. 2 to 3 weeks: one step back. 4 to 7 weeks: two steps back (a step back takes off a harder step, else a set, never below the level's minimum). 8 weeks or more: the start of the level below. The weekly reviews start again | `weekly_progression.after_break()` |

**API** (`apps/api/main.py`; sign-in optional like the other compute endpoints):

- `POST /v1/plan/pick`: now also takes `progression`, `easier_week` and `moved_sessions`; each day in `formatted_schedule` has `chosen_minutes` and `extra_minutes`.
- `POST /v1/progression/start` `{answers, local_date}`: the first progression record for the plan's level.
- `POST /v1/progression/close-week` `{answers, state, rating, region_ratings, local_date}`: works out the most sets that fit this level and the next, and the safety limit, then closes the week; returns the new record and `next_week` `{progression, easier_week}`.
- `POST /v1/progression/move-feedback` `{answers, state, exercise_id, rating, local_date}`.
- `POST /v1/progression/return` `{state, last_workout_date, local_date}`.
- `POST /v1/today` `{answers, local_date, weekday, progression, easier_week, moved_sessions, minutes, conditions, swaps, feeling_strong, checkin, split}`.
- `POST /v1/today/swap-options` `{answers, exercise_id, local_date, weekday, progression, easier_week, moved_sessions, conditions}`.

## 10. Timing model

These are the estimates used for session lengths, stored in `templates.json` (`timing`) for the reviewer to adjust:

| Setting | Value |
| --- | --- |
| Seconds per rep | 3 |
| Rest between sets | Gentle 45 s · Moderate 60 s · Challenging 75 s |
| Changeover between exercises | 30 s |
| Reps in a "max" set (for timing) | Gentle 8 · Moderate 12 · Challenging 15 |
| Circuit | 15 s between exercises · 30 s between rounds |
| Warm-up and cool-down | about 3 and 2.5 minutes; 1 minute each in a circuit |

## 11. Tests

Run all of these after any change. The first three each write a Markdown report next to them.

Since the 11 Nov merge, the picker, template tools, library tools and weekly progression are the v12 versions.

| Tool | What it checks | Result on 21 Nov 2026 |
| --- | --- | --- |
| `Exercise library/library_tools.py check` | Tags are valid, dataset links exist, and coverage for 10 user types | 74 exercises; 0 tag problems (21 Nov 2026) |
| `Plan templates/template_tools.py` | Every plan: muscle groups, minutes, cardio, 65+ balance, swaps for 13 user types, and trimming at 10/20/30/45 minutes | 24 plans, 0 template problems, 4 Gentle knee-injury swap-test gaps (thigh coverage) (21 Nov 2026) |
| `Plan templates/plan_picker.py` | 10 test users: every exercise allowed, coverage reported, and sessions within the chosen time plus the allowed 5-minute extra | see `Plan picker test.md`; report tools restored, no reported problems (21 Nov 2026) |
| `Plan templates/focus_workouts.py` | Single-area focus workouts across levels and profiles | writes `Focus workouts.md` (review record in `focus_workouts.json`) |
| `Plan templates/` tests (`../.venv314/bin/python -m unittest discover -p "test_*.py"`) | Age routing, injury coverage, pregnancy routing, template isolation, time fit, warm-up safety, goal focus, goal variants, focus workouts, sets per level, extra minutes, flexible options (`test_flexibility.py`), today's session (`test_today_session.py`) | 167 tests pass (re-run 27 Nov 2026) |
| `Decision Model/` tests (`../.venv314/bin/python -m unittest discover -p "test_*.py"`) | The daily check-in and weekly progression code, including sets, levels and harder steps, single-move and region ratings, and coming back after a break (`test_flexibility_progression.py`) | 88 tests pass (re-run 27 Nov 2026) |
| `Decision Model/model_test_report.py` | 400 made-up people through the whole model | 360 plans; 20 `time_fit_review_required`, 18 doctor gates and 2 clearance gates; 0 crashes, unsafe exercises, time overruns or unexplained coverage gaps; same answers gave the same plan for all 360 (21 Nov 2026) |

**Additional fallback test before launch:** combine injury, age/ability, pregnancy, space, noise, and equipment restrictions. Verify that swaps and fallbacks never reintroduce an excluded exercise; when no reviewed safe alternative exists, the session is shortened or rest is recommended, and the user's time limit is still respected.

**Additional goal/ramp tests before launch:** test every goal alone and in pairs against safety filters and session-time limits; verify that goals never add unplanned days or time, that aerobic increments follow the 3-week/Week-4 recovery schedule, and that the WHO reference is not presented as a claim that the app plan alone meets the total-activity target.

**Where to run them:** the project now lives in a normal folder (`Downloads\Workout App\Workout App Project`), so the commands run from there.

## 12. Not built yet, or still open

- **Reviews reported complete by the owner:** the trainer reviewed the exercise and training rules, including doses, focus workouts, substitutions and flexible options; a qualified doctor reviewed pregnancy/postpartum and older-adult restrictions, red-flag/check-in guidance, and progression/dose limits (17 and 21 Nov 2026). Reviewer names were not supplied.
- **The app screens** for the flexible options (section 9) aren't built yet: the engine and the API are ready.
- **Workout styles** (owner decision, 23 Nov 2026; design only, not built): one style per plan, chosen from Normal workout, Calisthenics, Yoga-style stretch, Pilates, Ballet-inspired (barre), Walking workouts and Dance cardio. See `Workout styles (23 Nov 2026).md` and `Questionnaire.md` 4.4. New moves need the trainer's review, and dance music needs the legal review.
- **Injury recovery check, streaks, guide character and avatar** (owner decisions, 23 Nov 2026): see `Upgrades from Simple and Liftoff (23 Nov 2026).md`. Streaks are built (`Decision Model/streaks.py`, `POST /v1/streaks`, and the Home streak card in the app), and so are the guided sign-up with Ayo, the avatar and the commit screen; the recovery check is design only.
- **The phone's own plan engine** (`apps/web/utils`, the TypeScript port) still has the rules from before 21 Nov; the app uses the API.
- **Offline check-in:** `apps/web/screens/CheckinScreen.tsx` currently calls its local check-in rules with an empty exercise library. Library-dependent offline substitutions are not ready.
- **Local API & LAN dev mode:** normal startup (`./start-workout-app.sh` on Linux, `Start-WorkoutApp.ps1` on Windows) is loopback-only (`127.0.0.1:8000`). `--lan` (Windows: `-Lan`) enables development-only local-Wi-Fi access (never exposed to the public internet) when phone and laptop share the same Wi-Fi, with an optional additive `LocalSubnet` Windows Firewall rule for TCP `8000`; offline cache behavior remains unchanged.
- **Before production:** set a real `WORKOUT_APP_SECRET_KEY` and upgrade the pinned `python-jose` 3.3.0 and `python-multipart` 0.0.6 dependencies after testing. Password sign-in is not implemented.

- **Goal focus and aerobic ramp implementation:** the review is reported complete, but the aerobic ramp is not fully implemented and tested in the app.
- **65+ opt-in:** the owner reports that older-adult restrictions and eligibility have been reviewed. The current picker still fails closed to the 65+ family; implementation and regression testing are needed before enabling an opt-in.
- **Pregnancy question routing:** the owner reports clinical review of pregnancy/postpartum rules. The current gender-based routing still needs product implementation and verification to ensure it does not miss someone who may be pregnant. **Decided 11 Nov:** "prefer not to say", or no answer, keeps the personal plan locked, with the library and lessons open; it's never a confirmed No. The v12 picker already does this (`safety_answers_required`).
- **Week-to-week and day-to-day behaviour** (sections 7 to 9): v4 now includes reference Python state/decision modules under `Decision Model/`, but they are not integrated into the picker or a mobile app. Daily substitute selection, exact dose transformations, state persistence, and end-to-end behavior remain application work.
- **Fixed in the v12 code (11 Nov 2026):**
  - The Gentle Step 1 counts now reset (`weekly_progression.py`, with a test).
  - Templates are copied before they're changed, so they no longer leak between users (`template_tools.py`, `apply_profile`, with a test).
  - Plans that can't fit the time aren't released (`time_fit_review_required`).
  - The 65+ "Moderate at most" cap applies after every adjustment.
  - The date comes from the app (`today=`).
- **[FIXED, 12 Nov] Unsafe warm-ups in 10-minute sessions:** a short circuit's 1-minute warm-up and cool-down used to be rebuilt without the person's filters (16 of 367 test plans: March in place, Wall calf stretch). Now `template_tools.filter_block` filters every warm-up and cool-down, including the short ones, and `pick()` returns `safety_review_required` instead of a plan if any move the person's answers rule out is still in it. Tests: `Plan templates/test_injury_blocks.py`. **For the trainer:** the replacements come from the approved library by the existing swap rules, for example Seated march for a knee injury, Arm swings for a hip, Sideways walk for a thigh, and Seated torso twist (cool-down) for a calf or ankle.
- **[FIXED, 12 Nov] People with no plan:** a muscle group left short by an injury used to block the whole plan (`coverage_review_required`, 13 of 400 people). Now:
  - `repair_coverage` also adds a move that works the group as a heavy helper when no main-area move fits, still within every filter, the day's theme and Gentle's beginner-only rule (for example Chair dip for shoulders at Moderate);
  - otherwise `coverage_report(..., level=)` marks the group `limited`, and the plan says why: "Work for the shoulders is paused: at your level, every other exercise for it also loads your upper back", or "...the other exercises for it are above Gentle";
  - `coverage_review_required` stays only for a shortfall with no known reason. Tests: `Plan templates/test_coverage_pauses.py`.
  - Pausing is the safe choice, not the ideal one. New beginner moves would remove most pauses: a shoulder move that doesn't load the upper back or neck, an arm move that doesn't load the chest, a core move that doesn't load the shoulders.
  - Also fixed: leaving out an optional answer (preferred time, mostly sitting, sleep) no longer crashes the picker.
- **[FIXED, 12 Nov] Required-answer checks:** `validate_answers` is back in `plan_picker.py` (Task 01, `Coding tasks/01 Check answers before picking a plan.md`). A missing answer gives `incomplete_answers`, and a wrong one gives `invalid_answers`, instead of an error or a silent No. Sleep and preferred time stay optional (decided 9 Nov). It runs after the safety gate, which can only stop a plan, never make one.
- **[FIXED, 12 Nov] Answer names:** the picker reads `date_of_birth` (day, month and year), the same name as `Questionnaire.md` and the backend; the v12 `birth_date` name and the `birth_year` fallback are gone, and a test checks the old name isn't read. `pregnancy_status` is asked of everyone it applies to, and the app sends `no` for men (`Questionnaire.md` 2.8).
- **[FIXED, 12 Nov] Old messages back in the v12 picker** (tests: `Plan templates/test_plan_messages.py`):
  - under 13 now uses the screen's wording: "This app is for ages 13 and over. We can't make an account or a personal plan for anyone under 13…" (no "use with a parent");
  - the sleep note is gone: sleep is personal history only, and a test checks poor sleep gives the same plan;
  - "sore or hurt: a slower ramp and more stretching" is gone: the quit reason is context only, and a test checks it gives the same plan;
  - the stale "goal focus isn't applied yet" note is gone from what people see;
  - the "plan stays indoors" note shows once.
- **Goal focus is implemented in the picker.** Some goal behaviors, including the aerobic ramp, still need implementation and tests.
- **Gentle limits (checked 12 Nov 2026):** see `Plan templates/Gentle dose check (12 Nov 2026).md`.
  - **Fixed:** Seated heel raise 1×15 → 1×12 in the 65+ Gentle plans. No template dose is over the caps now.
  - **[FIXED, 12 Nov] Progression caps:** `weekly_progression.progressed_dose(dose, level, step, kind, easier_week, cap)` turns Step 2 (+2 reps or +10 s), Step 3 (also +1 set on strength moves) and easier weeks (one set fewer) into real doses. At Gentle no exercise goes over 3 sets and no strength dose over 12 reps or 30 s, or a lower per-exercise `cap` from the trainer; at the cap the dose holds, and "max" is refused. The app must run every item through it, swaps and top-ups included. Balance holds and cardio get no step increase until the trainer sets their rules. Tests: `Decision Model/test_gentle_caps.py`, and `Plan templates/test_gentle_limits.py` (every Gentle plan the picker makes, Steps 1 to 3).
  - **[OPEN] Bottle side raise:** still in three 65+ Gentle plans, but V1 has no bottles. Replace or rename it before release; trainer review does not change the V1 equipment list.
  - **[FIXED, 12 Nov] Top-ups:** `fill_thin_sessions` gives Gentle plans beginner moves only; if none fits, the session stays shorter. (It had added Lying leg raise or Pike push-up to 8 Gentle plans.) Its duplicate copy is removed.
- **[OPEN, 11 Nov] Trimming order:** v12 removed "cut from the end of the session first", so main exercises may be cut first. Check that's intended.
- **Equipment code and text:**
  - **[FIXED, 12 Nov]** Wall and doorway are used only when ticked (`library_tools.ALWAYS_AVAILABLE` is empty). When a muscle group is short only because of missing items, the plan names the items that would help, e.g. "the exercises for it at your level need a backpack, or a table or counter, or a wall. If you have one, tick it in Where and when". The test users and the 400-person test tick wall and doorway for people who own items; the "no items" people tick nothing. The checkers' "NoItems" and "ChairOnly" profiles now tick wall and doorway, as their descriptions meant, and the library check has a new "NothingTicked" column: with nothing ticked there's no arm exercise at all, and chest, shoulders and thighs are thin. Tests: `Plan templates/test_wall_and_doorway.py`.
  - **Decided 12 Nov:** Wall and Doorway start ticked on Where and when (phone and laptop), with a hint to untick them, so nobody loses wall push-ups by forgetting to tick a wall.
  - Some approved exercise cautions in `exercises.json` still say "Load with books or water bottles". Update this wording to match the V1 backpack equipment list before release.
- **[OPEN, 9 Nov review] Easier-week cadence:** the code makes every 4th week on a step easier (weeks 4, 8, 12…) when a step is held longer. Confirm this is intended.
- **"Make it harder"** (rule B, 11 Nov 2026): a pending request that starts only at an allowed step-up; see section 7. Not built yet.
- **Specified, not built yet:**
  - "Change my plan", quick workouts and rest-day rules;
  - the beginner course and daily sign-in;
  - the saved 1- or 2-day plan;
  - community and trainer profiles.
  See `Home equipment and new features (9 Nov 2026).md` (updated 11 Nov) and `Decisions and pre-build (11 Nov 2026)/`.
- **Open decisions:** the open items in `Questionnaire.md`; legal review of teen account and health-data processing.
- **Reviewer scope:** the owner reports the listed trainer and doctor reviews complete; names and signed review artifacts were not supplied. This is not independent verification, legal approval, production readiness, or evidence of real-world safety/effectiveness.
- **For the build:** run the rules on the phone so check-ins work offline, and keep calendar events to "workout time" so they stay correct.
