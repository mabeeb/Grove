# Onboarding Questionnaire

Workout App 1.0 · 7 Nov 2026 · the single source for every onboarding question · draft for trainer and physiotherapist review

6 short screens with a progress bar. Most people see about 25 questions, roughly 3 to 4 minutes, because branching hides what doesn't apply. Safety answers are required for a personalized plan. Sleep answers are for the user's personal history only. Other answers change the plan, safety eligibility, or daily activity advice. The **Saved as** keys are exactly what `Plan templates/plan_picker.py` reads, and `test_users.json` shows complete examples.

All wording is our own. It covers the same safety areas as standard screening forms, but it isn't the PAR-Q+ and doesn't use that name.

## Flow

1. **About you** (screen 1). Under 13 stops here.
2. **Health check** (screen 2). Required safety answers are used on the device to filter the plan. If the user does not answer them, no personalized plan is offered; the Library and Lessons remain available. A separate, optional choice controls whether health answers may sync to the server. Declining health sync does not block non-health account sync. A red flag ends plan generation with "See a doctor first".
3. **Your starting point** (screen 3)
4. **Your goal** (screen 4)
5. **Where and when** (screen 5)
6. **Daily habits** (screen 6)
7. **Medical disclaimer**, shown once, then the plan with its "Why this plan" screen
8. **Reminders:** a "Turn on reminders" button, then the home-screen install steps and the notification permission, plus an "Add to calendar" option

## Screen 1: About you

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 1.0 | What should we call you? (optional) | a name or nickname | always | `nickname` | The greeting and the profile; nothing else |
| 1.1 | What's your date of birth? | Full date (day, month, year) | always | `date_of_birth` (**decided 12 Nov 2026:** this one name, a full ISO date `YYYY-MM-DD`, for the app, the picker and the backend; the picker's old `birth_date` name and `birth_year` fallback are gone) | Calculates exact age bands and transition dates. Under 13 cannot create an account or get a personalized plan. Ages 13–17 can create accounts and use teen rules; **since 11 Nov a parent or guardian consent checkbox is required before account data syncs** (legal review pending). Age 65+ uses the 65+ plans. Date of birth is private and is not shown to staff or on the leaderboard. Legal review is required before launch. |
| 1.2 | What's your gender? | Male · Female · Prefer not to say (`male`, `female`, `prefer_not`) | always | `gender` | Pregnancy and after-birth questions are currently shown only for Female or Prefer not to say. **[REVIEW REQUIRED]** Confirm this routing cannot miss someone who may be pregnant; do not treat a declined or unanswered pregnancy question as a confirmed No. |

## Screen 2: Health check

The safety questions are required for a personalized workout plan. Answers are processed on the device to apply safety filters whether or not the user chooses server sync. A separate, optional consent controls syncing health answers to the server. If declined, health answers stay on the device; non-health account data can still sync. Store health answers as choices/flags only, never free-text descriptions. Users can view their own health history; staff see aggregates only.

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 2.1 | Do you ever feel chest pain, at rest or when you're active? | Yes · No | always | `red_flags` gets `chest_pain` | **Red flag** |
| 2.2 | In the last year, have you fainted, or felt dizzy enough to lose your balance? | Yes · No | always | `red_flags` gets `dizziness` | **Red flag** |
| 2.3 | Has a doctor ever told you that you have a heart problem or high blood pressure? | Yes · No | always | `red_flags` gets `heart_or_bp` | **Red flag** |
| 2.4 | Has a doctor ever told you to limit exercise, or to exercise only with supervision? | Yes · No | always | `red_flags` gets `doctor_limits` | **Red flag** |
| 2.5 | Do you have another ongoing health condition, or take regular medication for one? | Yes · No | always | `other_condition` | One level gentler, a caution note, and advice to mention the plan to a doctor |
| 2.6 | Do you have a joint, bone, or muscle problem, or an injury in the last 3 months, that exercise could make worse? | Yes · No | always | (leads to 2.6a) | |
| 2.6a | Where? | the 14-area body picker, several allowed (`neck`, `shoulders`, `upper_back`, `lower_back`, `chest`, `arms_elbows`, `wrists`, `core`, `hips`, `glutes`, `thighs`, `knees`, `calves_shins`, `ankles_feet`) | 2.6 is Yes | `injury_areas` | Removes every exercise that loads those areas; shows "Work for the … is paused to protect your …" (rule 11) |
| 2.7 | Are you unwell right now, for example with a fever? | Yes · No | always | `sick_today` | The plan is ready but starts when they feel better |
| 2.8 | Are you pregnant, or have you given birth in the last 12 months? | Pregnant · Gave birth in the last 12 months · No · Prefer not to say | gender Female or Prefer not to say, and age 13+ | leads to 2.9 or 2.10; saved as `pregnancy_status` (`yes`, `no`) | **Decided 11 Nov:** "Prefer not to say", or no answer, means the plan stays locked, and the library and lessons stay open. The screen says so next to the answer. This matches 1.2 ("a declined answer is not a confirmed No"). The picker needs `pregnancy_status` for everyone, so the app sends `no` for users who aren't asked (Male). Male users are not asked this question. |
| 2.9a | What's your due date? (Or: how many weeks pregnant are you?) | a date, or a number of weeks | 2.8 is Pregnant | `pregnancy.due_date` | Works out the trimester and keeps it current; after the first trimester, no exercises lying on the back or belly; from the due date, asks "Has your baby arrived?" (rule 6) |
| 2.9b | Before pregnancy, how did you exercise? | None · Light or now and then · Regular cardio · Regular strength training · Both (`none`, `light`, `regular_cardio`, `regular_strength`, `both`) | 2.8 is Pregnant | `pregnancy.before` | Regular exercise: keeps her usual level. None or light: starts Gentle and builds up |
| 2.9c | Has a doctor or midwife told you to limit exercise, or do you have a pregnancy complication? | Yes · No | 2.8 is Pregnant | `pregnancy.complication` | Yes: no plan until she confirms they've cleared her; the library and lessons stay open |
| 2.10a | How many weeks ago did you give birth? | a number | 2.8 is Gave birth | `after_birth.weeks_since` | Postpartum-specific exercise filters end at 12 months. If clearance has not been reported, the personalized-plan gate remains until clearance is explicitly confirmed; it does not auto-unlock at 12 months. |
| 2.10b | Was it a C-section? | Yes · No | 2.8 is Gave birth | `after_birth.c_section` | Saved as context. The same doctor/midwife clearance gate applies to every post-birth user; no extra C-section-specific exercise restrictions until a qualified reviewer defines them |
| 2.10c | Has a doctor or midwife cleared you to exercise? | Yes · Not yet | 2.8 is Gave birth | `after_birth.cleared` | Not yet: the plan waits; the library and lessons stay open |
| 2.10d | Before pregnancy, how did you exercise? | as 2.9b | 2.8 is Gave birth | `after_birth.before` | As 2.9b |
| 2.11 | Have you had a fall in the last year? | Yes · No | age 65+ | `fall_last_year` | Supported versions always, balance work every session, extra caution |

**Saving the pregnancy answers:** 2.9a to 2.9c are saved together as `pregnancy`, and 2.10a to 2.10d as `after_birth`. Each is empty (`null`) when it doesn't apply.

**Any red flag (2.1 to 2.4):** no plan. The screen says to see a doctor first and keeps the library and lessons open. A **"My doctor has cleared me"** button (`cleared_by_doctor`) unlocks the plan, starting at Gentle (rule 5).

## Screen 3: Your starting point

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 3.1 | In a normal week, how active are you? | Barely · Light (some walking) · Moderate (1 to 2 workouts) · Regular (3 or more) (`barely`, `light`, `moderate`, `regular`) | always | `activity` | Starting level: barely or light = Gentle, moderate = Moderate, regular = Challenging |
| 3.2 | Can you climb two flights of stairs without stopping to rest? | Yes · No | always | `stairs_ok` | No: starts Gentle |
| 3.3 | Can you get down to the floor and back up without help? | Yes · No | always | `floor_ok` | No: removes floor exercises at any age |
| 3.4 | Can you stand on one leg for about 10 seconds? | Yes · No | always | `one_leg_ok` | No: removes high-balance moves; medium-balance moves only with support |
| 3.5 | Have you tried working out before? | Never · Tried and stopped · On and off · Consistent (`never`, `tried_and_stopped`, `on_and_off`, `consistent`) | always | `tried_before` | Starting level: never = Gentle, tried and stopped or on and off = Moderate, consistent = Challenging |
| 3.6 | What made you stop? (pick any) | Too hard or tiring · Sore or hurt · Boring · No time · No equipment · Felt embarrassed · Lost motivation · Too easy | 3.5 is Tried and stopped or On and off | `quit_reasons` (`too_hard`, `sore_or_hurt`, `boring`, `no_time`, `no_equipment`, `embarrassed`, `lost_motivation`, `too_easy`) | Too hard / Too easy: saved as history; since 21 Nov 2026 they no longer change the level (the chosen level is the level) · No time: 10-minute sessions · Embarrassed: indoor and quiet only · Sore or hurt: saved as historical context only; no automatic level, progression, or stretching change. Current issues are handled by the required health questions and daily check-in · Boring: rotate between equivalent, reviewed exercises while keeping coverage, time, equipment, and level unchanged · No equipment: show that the plan uses bodyweight and only checked equipment; no purchase needed and no level change · Lost motivation: show “Why this plan” first and offer reminders; never enable reminders unless the user grants permission |
| 3.7 | How hard do you want to start? | Very gentle · Moderate · Challenging (`very_gentle`, `moderate`, `challenging`) | always | `start_intensity` | **Sets the starting level** (owner decision, 21 Nov 2026). Only the safety limits in `Plan engine.md` section 3 can lower it; activity, experience and quit reasons no longer change it. |

**How the starting level is set:** the lowest of 3.1, 3.2, 3.5, and 3.7 wins, and 65+ starts no higher than Moderate. Then the pregnancy answers, doctor clearance, 3.6 (too hard, too easy), and 2.5 adjust it, in that order. Details are in `Plan engine.md`, section 3.

## Screen 4: Your goal

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 4.1 | What do you want most? (pick up to 2) | Feel healthier overall · Build strength · Shape a specific area · Improve stamina · Lose body fat · Loosen up stiffness (`health`, `strength`, `shape_area`, `stamina`, `body_fat`, `stiffness`) | always | `goals` | Uses the goal-focus rules in `Plan engine.md`, section 6. Goals only guide selection among already-safe exercises; they do not add days or exceed the time limit. The stamina ramp is provisional and needs professional review. |
| 4.2 | Which area? | Arms · Chest · Core · Glutes · Legs (`arms`, `chest`, `core`, `glutes`, `legs`) | 4.1 includes Shape a specific area | `focus_area` | Prefer eligible focus-area exercises within an existing accessory slot; do not add volume or extend the session. Keep whole-body coverage; do not promise spot reduction. |

## Screen 5: Where and when

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 5.1 | Where can you train? | Indoors in a small space · Indoors with room · Backyard or outside · Anywhere (`small_indoor`, `indoor_room`, `outside`, `anywhere`) | always | `where` | Small space: only exercises that fit about 2 × 1 m. Either indoor answer: outdoor walks and jogs are swapped for indoor cardio |
| 5.2 | Which of these do you have? (check all that apply) | **V1 (11 Nov 2026):** Sturdy chair without wheels · Wall · Table or kitchen counter · Doorway · A step or stairs · Backpack · None of these | always | `equipment` (array: `sturdy_chair`, `wall`, `table_or_counter`, `doorway`, `stable_step`, `backpack`, `none`). | Use only checked equipment. Dumbbells and resistance bands are separate options, not interchangeable. “None of these” is exclusive and clears the other checks. Wall and doorway are choices like the rest (12 Nov 2026: the code no longer assumes them), so someone who doesn't tick them gets no wall or doorway moves; if a muscle group is short for that reason, the plan names the items that would help. **Decided 12 Nov 2026:** Wall and Doorway start ticked, with the hint "Wall and Doorway are ticked for you: untick them if you don't have one"; "None of these" clears every tick, Wall and Doorway included. The “No equipment” quit reason shows reassurance, but this checkbox list determines the plan. **11 Nov 2026:** no bottles, dumbbells or resistance bands in V1, and none of the 9 Nov follow-up questions (bottle size, dumbbells, bands, homemade weights). Exercises tagged `backpack_or_bottles` need the backpack. See `Home equipment and new features (9 Nov 2026).md`, section 2. |
| 5.3 | Do you need quiet, low-impact workouts (neighbours, family sleeping, sore joints)? | Yes · No | always | `quiet` | No jumping, jogging, or noisy moves |
| 5.4 | How many days a week can you train? | 1 · 2 · 3 · 4 · 5 (1 added 12 Nov 2026) | always | `days` | Number of training days, at every level (decision 12). 1 day gets one full-body session and an honest note that 2 or more days do more; see `Plan templates/1-day plans (proposal, 12 Nov 2026).md` |
| 5.5 | How long per session? | 10 · 20 · 30 · 45 minutes | always | `minutes` | No session runs longer; 10 minutes runs as a circuit (decision 12) |
| 5.6 | When do you prefer to train? | Morning · Afternoon · Evening (`morning`, `afternoon`, `evening`) | always | `preferred_time` | Reminder times |

## Screen 6: Daily habits

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 6.1 | Is your day mostly sitting, or mostly on your feet? | Mostly sitting · Mostly on my feet | always | `mostly_sitting` | Mostly sitting: short movement breaks and mobility every day, rest days included |
| 6.2 | How many hours do you usually sleep? | Under 6 · 6 to 8 · Over 8 (`<6`, `6-8`, `>8`) | always | `sleep_hours` | Saved for the user's personal history and aggregate reporting only. It does not change the plan, today's workout, or progression. |
| 6.3 | How well do you usually sleep? | Poor · OK · Good (`poor`, `ok`, `good`) | always | `sleep_quality` | Saved for the user's personal history and aggregate reporting only. It does not change the plan, today's workout, or progression. |

## After onboarding

- **Profile** (Me tab): answers can be viewed and changed. Full date of birth remains private; sleep is personal history only. Goals, place, time, and plan-changing habits can rebuild the plan while keeping level and progression; health/safety answers re-run the safety check locally. "Start my plan over" rebuilds everything.
- **Monthly "Has anything changed?":** sleep, work pattern, schedule, new injuries, and health changes. A health change re-runs screen 2 (rule 12).
- **Daily check-in and weekly review:** separate, in the updated check-in spec and `Plan engine.md`. Sleep is recorded for personal history only and does not affect the routine or progression.

## Open items

2. **C-section-specific guidance:** the same clearance gate applies to all post-birth users. Any additional C-section-specific exercise guidance must be defined by a qualified reviewer before launch; no extra automatic restrictions are applied in the meantime.
3. **Legal review:** confirm the rules for accounts, full date of birth, health-data processing/consent, and users aged 13–17 in every launch jurisdiction. The product flow currently allows 13–17-year-olds to create accounts without a parent-consent gate; this is not a legal-compliance determination.
4. **Trainer/physiotherapist review:** confirm pregnancy/after-birth rules, safety thresholds, body-area list, and provisional exercise doses before launch.
