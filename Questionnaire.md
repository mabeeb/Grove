# Onboarding Questionnaire

Workout App 1.0 · reviewed status reported by the project owner on 21 Nov 2026 · legal review still required before launch

6 short screens with a progress bar. Most people see about 25 questions, roughly 3 to 4 minutes, because branching hides what doesn't apply. Safety answers are required for a personalized plan. Sleep answers are for the user's personal history only. Other answers change the plan, safety eligibility, or daily activity advice. The **Saved as** keys are exactly what `Plan templates/plan_picker.py` reads, and `test_users.json` shows complete examples.

All wording is our own. It covers the same safety areas as standard screening forms, but it isn't the PAR-Q+ and doesn't use that name.

## Flow

1. **About you** (screen 1). Under 13 stops here. Ages 13 to 17 then see the parent or guardian consent screen (1.1).
2. **Health check** (screen 2). Required safety answers are used on the device to filter the plan. If the user does not answer them, no personalized plan is offered; the Library and Lessons remain available. A separate, optional choice controls whether health answers may sync to the server. Declining health sync does not block non-health account sync. A red flag ends plan generation with "See a doctor first".
3. **Your starting point** (screen 3)
4. **Your goal** (screen 4)
5. **Where and when** (screen 5)
6. **Daily habits** (screen 6)
7. **Medical disclaimer**, shown once, then the plan with its "Why this plan" screen
8. **Reminders:** a "Turn on reminders" button, then the home-screen install steps and the notification permission, plus an "Add to calendar" option

### The flow in the app (checked 23 Nov 2026)

The app (`apps/web`) asks the questions in this order, one screen each:

| Step | Screen in the app | Questions |
| --- | --- | --- |
| 1 | About you (`OnboardingScreen`) | 1.0 to 1.2 |
| 2 | Parent or guardian consent (`TeenConsentScreen`) | ages 13 to 17 only |
| 3 | Health check (`HealthCheckScreen`) | 2.1 to 2.11 |
| 4 | Your starting point (`StartingPointScreen`) | 3.1 to 3.7 |
| 5 | Your goal (`YourGoalScreen`) | 4.1 to 4.3 |
| 6 | Where and when (`WhereAndWhenScreen`) | 5.1 to 5.6 |
| 7 | Daily habits (`DailyHabitsScreen`) | 6.1 to 6.3; then the plan is made and Home opens |

**Not in the app yet:** the medical disclaimer (flow step 7) and the reminders step (flow step 8). The flow step numbers here are the numbered list above.

**With the decided and proposed additions** (owner decisions for 4.4 and the guide character on 23 Nov 2026; P1 to P12 are the proposals below):

1. About you
2. Parent or guardian consent (13 to 17)
3. Health check, with the body picture for 2.6a (P5) and a line after it (P2)
4. Your starting point, with the strength check (3.8 and 3.9, P3) and the suggested level shown at 3.7
5. Your goal: 4.1 to 4.3, then **4.4 workout style** (decided, not built), then the like-or-skip cards (P4)

Every screen is presented by the guide character, and the person's avatar appears from step 1 (decided 23 Nov 2026; see `Upgrades from Simple and Liftoff (23 Nov 2026).md`, section 2).

**29 Nov 2026, owner decision (to shorten sign-up):** removed the avatar step (everyone starts with the default avatar and changes it in Me › Change my avatar), 3.1 "how active are you", 5.6 "when do you prefer to train" and 6.1 "mostly sitting". Workout style (4.4) stays: the styles are planned. The rest of the redesign is a draft: `Sign-up redesign (29 Nov 2026).md`.
6. Where and when, with answer labels (P7), equipment shown as pictures (P8), and "I'm not sure" for minutes (P6)
7. Daily habits
8. Medical disclaimer
9. Reminders, with a workout preview at the chosen time (P10), and the commitment step (P9)
10. The plan with "Why this plan", and a first badge for finishing (P11)

## Screen 1: About you

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 1.0 | What should we call you? (optional) | a name or nickname | always | `nickname` | The greeting and the profile; nothing else |
| 1.1 | What's your date of birth? | Full date (day, month, year) | always | `date_of_birth` (**decided 12 Nov 2026:** this one name, a full ISO date `YYYY-MM-DD`, for the app, the picker and the backend; the picker's old `birth_date` name and `birth_year` fallback are gone) | Calculates exact age bands and transition dates. Under 13 cannot create an account or get a personalized plan. Ages 13–17 can create accounts and use teen rules; **since 11 Nov a parent or guardian consent checkbox is required before account data syncs** (legal review pending). Age 65+ uses the 65+ plans. Date of birth is private and is not shown to staff or on the leaderboard. Legal review is required before launch. |
| 1.2 | What's your gender? | Male · Female · Prefer not to say (`male`, `female`, `prefer_not`) | always | `gender` | Pregnancy and after-birth questions are currently shown only for Female or Prefer not to say. **[REVIEW REQUIRED]** Confirm this routing cannot miss someone who may be pregnant; do not treat a declined or unanswered pregnancy question as a confirmed No. |

## Screen 2: Health check

The safety questions are required for a personalized workout plan. Answers are processed on the device to apply safety filters whether or not the user chooses server sync. A separate, optional consent controls syncing health answers to the server. If declined, health answers stay on the device; non-health account data can still sync. Store health answers as choices/flags only, never free-text descriptions. Users can view their own health history; staff see aggregates only.

**29 Nov 2026, owner decision:** 2.1 to 2.4 are asked on one screen, "Do any of these apply to you? Tick all that apply.", with the four lines below and a separate **None of these** button. Nothing starts ticked; Next stays off until something is ticked, so every person gives an answer. It saves the same `red_flags` list. **Approved by the doctor on 29 Nov 2026** (the owner filled in the doctor's review in the review doc). (`Sign-up redesign (29 Nov 2026).md`, section 3)

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 2.1 | Do you ever feel chest pain, at rest or when you're active? | Yes · No | always | `red_flags` gets `chest_pain` | **Red flag** |
| 2.2 | In the last year, have you fainted, or felt dizzy enough to lose your balance? | Yes · No | always | `red_flags` gets `dizziness` | **Red flag** |
| 2.3 | Has a doctor ever told you that you have a heart problem or high blood pressure? | Yes · No | always | `red_flags` gets `heart_or_bp` | **Red flag** |
| 2.4 | Has a doctor ever told you to limit exercise, or to exercise only with supervision? | Yes · No | always | `red_flags` gets `doctor_limits` | **Red flag** |
| 2.5 | ~~Do you have another ongoing health condition, or take regular medication for one?~~ **Since 29 Nov 2026:** Do you have a long-term health condition, or take medicine for one every day? *(For example diabetes, asthma, sickle cell disease or epilepsy.)* **Approved by the doctor on 29 Nov 2026** (the owner filled in the doctor's review in the review doc). | Yes · No | always | `other_condition` | One level gentler, a caution note, and advice to mention the plan to a doctor |
| 2.6 | Do you have a joint, bone, or muscle problem, or an injury in the last 3 months, that exercise could make worse? | Yes · No | always | (leads to 2.6a) | |
| 2.6a | Where? | the 14-area body picker, several allowed (`neck`, `shoulders`, `upper_back`, `lower_back`, `chest`, `arms_elbows`, `wrists`, `core`, `hips`, `glutes`, `thighs`, `knees`, `calves_shins`, `ankles_feet`) | 2.6 is Yes | `injury_areas` | Removes every exercise that loads those areas; shows "Work for the … is paused to protect your …" (rule 11) |
| ~~2.7~~ | ~~Are you unwell right now, for example with a fever?~~ | — | **not asked at sign-up since 29 Nov 2026** (owner decision): the answer was saved and never cleared, so a Yes kept blocking the check-in. The daily check-in asks it fresh before every planned workout ("Fever or feeling ill · rest today", approved by the doctor on 29 Nov 2026 with "malaria" taken out: having malaria doesn't by itself mean rest) | `sick_today` (optional; an old saved value is removed when the app loads) | Nothing at sign-up now |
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
| ~~3.1~~ | ~~In a normal week, how active are you?~~ | — | **not asked since 29 Nov 2026** (owner decision) | `activity` (optional: an older saved value is still checked, but not used) | Nothing. It stopped setting the level on 21 Nov 2026: 3.7 does |
| 3.2 | Can you climb two flights of stairs without stopping to rest? | Yes · No | always | `stairs_ok` | No: starts Gentle |
| 3.3 | Can you get down to the floor and back up without help? | Yes · No | always | `floor_ok` | No: removes floor exercises at any age |
| 3.4 | Can you stand on one leg for about 10 seconds? | Yes · No | always | `one_leg_ok` | No: removes high-balance moves; medium-balance moves only with support |
| 3.5 | Have you tried working out before? | Never · Tried and stopped · On and off · Consistent (`never`, `tried_and_stopped`, `on_and_off`, `consistent`) | always | `tried_before` | Saved as context, and decides whether 3.6 is shown. Since 21 Nov 2026 it no longer sets the level: 3.7 does |
| 3.6 | What made you stop? (pick any) | Too hard or tiring · Sore or hurt · Boring · No time · No equipment · Felt embarrassed · Lost motivation · Too easy | 3.5 is Tried and stopped or On and off | `quit_reasons` (`too_hard`, `sore_or_hurt`, `boring`, `no_time`, `no_equipment`, `embarrassed`, `lost_motivation`, `too_easy`) | Too hard / Too easy: saved as history; since 21 Nov 2026 they no longer change the level (the chosen level is the level) · No time: 10-minute sessions · Embarrassed: indoor and quiet only · Sore or hurt: saved as historical context only; no automatic level, progression, or stretching change. Current issues are handled by the required health questions and daily check-in · Boring: rotate between equivalent, reviewed exercises while keeping coverage, time, equipment, and level unchanged · No equipment: show that the plan uses bodyweight and only checked equipment; no purchase needed and no level change · Lost motivation: show “Why this plan” first and offer reminders; never enable reminders unless the user grants permission |
| 3.7 | How hard do you want to start? | Very gentle · Moderate · Challenging (`very_gentle`, `moderate`, `challenging`) | always | `start_intensity` | **Sets the starting level** (owner decision, 21 Nov 2026). Only the safety limits in `Plan engine.md` section 3 can lower it; activity, experience and quit reasons no longer change it. |

**How the starting level is set** (owner decision, 21 Nov 2026; replaces "the lowest of 3.1, 3.2, 3.5 and 3.7 wins"): the level chosen in 3.7. Only these safety limits can lower it: No to the stairs check (3.2) or pregnancy or after birth with little exercise before (2.9b, 2.10d) starts Gentle; a red flag cleared by a doctor starts Gentle; an ongoing condition or medication (2.5) is one level gentler; 65+ starts no higher than Moderate. Details are in `Plan engine.md`, section 3.

## Screen 4: Your goal

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 4.1 | What do you want most? (pick up to 2) | Feel healthier overall · Build strength · Shape a specific area · Improve stamina · Lose body fat · Loosen up stiffness (`health`, `strength`, `shape_area`, `stamina`, `body_fat`, `stiffness`) | always | `goals` | Uses the goal-focus rules in `Plan engine.md`, section 6. Goals only guide selection among already-safe exercises; they do not add days or exceed the time limit. The stamina ramp is provisional and needs professional review. |
| 4.2 | Which area? | Arms · Chest · Core · Glutes · Legs · Upper body · No preference (`arms`, `chest`, `core`, `glutes`, `legs`, `upper_body`, `no_preference`) | 4.1 includes Shape a specific area | `focus_area` | Moves for the area are chosen as 4.3 says, within the plan's days, sets and minutes. Keep whole-body coverage; do not promise spot reduction. |
| 4.3 | How much focus on that area? | Full body · Balanced · Focused (`general`, `balanced`, `focused`) | 4.1 includes Shape a specific area | `focus_mode` (no answer means `balanced`; the old `focused_only` is read as `focused`) | Full body: the template as designed. Balanced: stays fully balanced, and a focus move only replaces a move that trains the same muscles. Focused: mostly the chosen area, and every other muscle group at least 1 day a week. Owner decision, 21 Nov 2026; see `Plan engine.md`, section 6 |
| 4.4 | What kind of workouts do you want? | Normal workout · Calisthenics · Yoga-style stretch · Pilates · Ballet-inspired (barre) · Walking workouts · Dance cardio (`general`, `calisthenics`, `yoga`, `pilates`, `barre`, `walking`, `dance`) | always | `workout_style` (no answer means `general`) | **Decided 23 Nov 2026 (owner); not built yet.** The whole plan is built in this one style, shaped by every other answer; the safety rules are the same in every style. An injury keeps the style, with lighter work for that area until the recovery check is approved. Walking and dance add a short strength part twice a week. See `Workout styles (23 Nov 2026).md` |

## Screen 5: Where and when

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| 5.1 | Where can you train? | Indoors in a small space · Indoors with room · Backyard or outside · Anywhere (`small_indoor`, `indoor_room`, `outside`, `anywhere`) | always | `where` | Small space: only exercises that fit about 2 × 1 m. Either indoor answer: outdoor walks and jogs are swapped for indoor cardio |
| 5.2 | Which of these do you have? (check all that apply) | **V1 (11 Nov 2026):** Sturdy chair without wheels · Wall · Table or kitchen counter · Doorway · A step or stairs · Backpack · None of these | always | `equipment` (array: `sturdy_chair`, `wall`, `table_or_counter`, `doorway`, `stable_step`, `backpack`, `none`). | Use only checked equipment. Dumbbells and resistance bands are separate options, not interchangeable. “None of these” is exclusive and clears the other checks. Wall and doorway are choices like the rest (12 Nov 2026: the code no longer assumes them), so someone who doesn't tick them gets no wall or doorway moves; if a muscle group is short for that reason, the plan names the items that would help. **Decided 12 Nov 2026:** Wall and Doorway start ticked, with the hint "Wall and Doorway are ticked for you: untick them if you don't have one"; "None of these" clears every tick, Wall and Doorway included. The “No equipment” quit reason shows reassurance, but this checkbox list determines the plan. **11 Nov 2026:** no bottles, dumbbells or resistance bands in V1, and none of the 9 Nov follow-up questions (bottle size, dumbbells, bands, homemade weights). Exercises tagged `backpack_or_bottles` need the backpack. See `Home equipment and new features (9 Nov 2026).md`, section 2. |
| 5.3 | Do you need quiet, low-impact workouts (neighbours, family sleeping, sore joints)? | Yes · No | always | `quiet` | No jumping, jogging, or noisy moves |
| 5.4 | How many days a week can you train? | 1 · 2 · 3 · 4 · 5 (1 added 12 Nov 2026) | always | `days` | Number of training days, at every level (decision 12). 1 day gets one full-body session and an honest note that 2 or more days do more; see `Plan templates/1-day plans (proposal, 12 Nov 2026).md` |
| 5.5 | How long per session? | 10 · 20 · 30 · 45 minutes | always | `minutes` | A session may run up to 5 minutes over, and the plan says so, instead of losing exercises (owner decision, 21 Nov 2026). 10 minutes runs as a circuit (decision 12) |
| ~~5.6~~ | ~~When do you prefer to train?~~ | — | **not asked since 29 Nov 2026** (owner decision) | `preferred_time` (optional; no longer saved) | Nothing now: reminders are fixed at 8:00 (28 Nov 2026). Not the session length: that's 5.5 |

**Optional, later in the profile** (owner decisions, 21 Nov 2026): the person's own training days (`training_days`), a different length on some days (`minutes_by_day`), and circuit style (`session_style`). They aren't onboarding questions. See `Plan engine.md`, section 9, "Flexible options".

## Screen 6: Daily habits

| # | Question | Answers | Shown when | Saved as | What it changes |
| --- | --- | --- | --- | --- | --- |
| ~~6.1~~ | ~~Is your day mostly sitting, or mostly on your feet?~~ | — | **not asked since 29 Nov 2026** (owner decision) | `mostly_sitting` (no longer saved) | Nothing now. It used to add a movement-breaks note to the plan and one line in the workout screen |
| 6.2 | How many hours do you usually sleep? | Under 6 · 6 to 8 · Over 8 (`<6`, `6-8`, `>8`) | always | `sleep_hours` | Saved for the user's personal history and aggregate reporting only. It does not change the plan, today's workout, or progression. |
| 6.3 | How well do you usually sleep? | Poor · OK · Good (`poor`, `ok`, `good`) | always | `sleep_quality` | Saved for the user's personal history and aggregate reporting only. It does not change the plan, today's workout, or progression. |

## After onboarding

- **Profile** (Me tab): answers can be viewed and changed. Full date of birth remains private; sleep is personal history only. Goals, place, time, and plan-changing habits can rebuild the plan while keeping level and progression; health/safety answers re-run the safety check locally. "Start my plan over" rebuilds everything.
- **Monthly "Has anything changed?":** sleep, work pattern, schedule, new injuries, and health changes. A health change re-runs screen 2 (rule 12).
- **Daily check-in and weekly review:** separate, in the updated check-in spec and `Plan engine.md`. Sleep is recorded for personal history only and does not affect the routine or progression.

## Proposals from a competitor review (23 Nov 2026)

**Status: proposals only, for the owner to decide. Nothing here is built.** P1 to P6 come from going through a competitor's calisthenics sign-up quiz (Simple, "Military Calisthenics", 23 Nov 2026); P7 to P12 from a second app's sign-up and home screens (Liftoff, screenshots of 17 Nov 2026). Every idea keeps our rules: the health check comes first, the flow stays at about 25 questions and 3 to 4 minutes, and a question that doesn't change the plan is left out. Items marked **[TRAINER REVIEW]** need the trainer before launch.

### P1. One tap, then straight on

A question with one answer moves on as soon as it's tapped; a question with several answers keeps its Continue button. The progress bar names the 6 screens (About you, Health check, Your starting point, Your goal, Where and when, Daily habits), so people can see how far they are. Screens only; no engine change.

### P2. A short line that answers back

After a few answers, one line says what the answer will do, so the questions feel worth answering. At most 4 in the whole flow. Each line must be true and match a rule the engine really applies: no promises of results, and no claims without a reviewed source. Drafts:

| After | Line |
| --- | --- |
| 2.6a (an injury area) | "Got it. We'll leave out moves that load your knees. Everything else keeps going." |
| 3.5 Tried and stopped, or On and off | "Starting again is normal. Your plan starts at the level you choose, and only gets harder when your weekly reviews say it's going well." |
| 5.3 Yes | "No jumping or noisy moves in your plan." |
| 5.5 10 minutes | "10 minutes counts. Your sessions run as a short circuit." |

Needs: a wording check, and the legal review for any line that sounds like a claim.

### P3. A quick strength check [TRAINER REVIEW]

Two optional questions on screen 3, answered from what the person already knows (not a test done there and then):

| # | Question | Answers | Shown when | Saved as |
| --- | --- | --- | --- | --- |
| 3.8 | How many push-ups can you do in a row? | None · 1 to 5 · 6 to 15 · 16 or more (`none`, `1_5`, `6_15`, `16_plus`) | 3.3 is Yes | `pushups_in_a_row` |
| 3.9 | How many squats can you do in a row? | None · 1 to 10 · 11 to 25 · 26 or more (`none`, `1_10`, `11_25`, `26_plus`) | always | `squats_in_a_row` |

- **Use:** 3.7 shows a suggested level next to the choices ("Your answers suggest Moderate"). The person's choice still sets the level (owner decision, 21 Nov 2026). Later, the answers could pick the first push-up and squat versions (for example wall, incline, knee or full push-ups).
- **For the trainer:** the thresholds, and whether knee push-ups count.
- **Rule:** the ranges cover every number with no gaps (the competitor's squat answers skipped some). If neither use is adopted, leave the questions out.

### P4. Like or skip: exercise cards

An optional step after screen 4, and anytime from the Library: 6 to 8 cards, each showing a move already allowed by this person's answers, with Like · Neutral · Dislike. Saved as `move_likes` (`{exercise id: "like" or "dislike"}`).

- **Use:** when two moves fit the same slot equally well (same muscles, difficulty, time and equipment), the plan picks the liked one and avoids disliked ones. The same preference guides "Swap a move" (`Plan engine.md`, section 9) and the rotation for the "Boring" quit reason (3.6), which isn't built yet.
- **Limits:** it never changes safety, coverage, sets or minutes, and at Moderate and Challenging it never makes the plan easier.
- **Needs:** a small engine change (a tie-breaker in the swap and rotation steps) and tests.

### P5. A body picture for areas

The area pickers (2.6a injuries and 4.2 focus area) show a simple body figure that lights up each chosen area. Use plain figures, men and women, not muscle-model photos. Screens only.

### P6. "I'm not sure" for session length

5.5 gets a fifth answer, "I'm not sure". It gives 20-minute sessions and says "You can change this anytime in your profile." It's saved as `minutes` = 20, so nothing else changes. The owner confirms the default.

### P7. Labels that encourage

Each answer to 5.4 and 5.5 gets a short, kind label, the way Liftoff does ("1 day: It's a start" … "Every day: Unstoppable"). Drafts:
- **5.4 days:** 2 Solid start · 3 Good · 4 Great · 5 Excellent.
- **5.5 minutes:** 10 Short and sharp · 20 Steady · 30 Solid · 45 Full session.

Screens only.

### P8. Equipment as pictures

Each 5.2 item gets a small picture, as in Liftoff's equipment list, so people can see what counts: a sturdy chair without wheels next to a crossed-out office chair, a step at the bottom of the stairs, a backpack with books in it.
- **No more pre-ticks:** only Wall and Doorway stay ticked, as decided on 12 Nov 2026. A wrong tick on the chair could mean exercising on one with wheels.
- **Screens only.** The pictures need the trainer's check.

### P9. A commitment step

After the plan is shown, a short, optional step. The person picks a goal for how many weeks in a row to complete (2, 4 or 8 weeks of planned sessions), then taps and holds a button to commit.
- **Streak rules:** rest days and check-in rest days never break it, and missing a week never removes points.
- **Saved as:** `streak_goal_weeks`.
- **Needs:** an owner decision on how it fits the points rules; points themselves stay as they are.

### P10. A workout preview at the time they choose

The reminder step (flow step 8) shows an example: "Today: legs and core, 20 minutes", with a time picker that starts from 5.6. It's sent only when the person grants notification permission, and "Maybe later" is always there.

### P11. A first badge for finishing set-up

A badge (not points) when the person finishes onboarding, and another after their first workout. Points rules don't change.

### P12. A recovery body picture on Home

This isn't a question, but it was the most useful home-screen idea. A body figure shows which muscle groups were trained in the last 2 days and which are ready, from completed sessions and the check-in's sore areas. Wording like "Your legs had a rest day: ready to train". It uses the same muscle groups as the coverage check, and it never pushes an extra workout.

### What we don't copy

- From Liftoff:
  - ranking someone against strangers on day one ("Top 99.07%");
  - predictions "based on 110,000+ lifters";
  - progress bars that pretend to calculate;
  - body photos in a public feed;
  - a paid regional leaderboard;
  - selling a trial before the first workout;
  - asking "How did you hear of us?" in the middle of onboarding (ask later, in the profile, if at all).
- Promises of results by a date ("visible changes in one week"), "You're eligible!" screens that everyone passes, and charts that are only illustrations.
- Health claims with loose sources, such as hormone changes or "sleep burns 55% more fat".
- Body-type and "dream body" photos: the app is for all ages and genders, teens included.
- Diet, supplement and "fat burner" questions: outside the app's scope.
- A cookie banner with only "OK": people must be able to say no.
- A long flow: theirs has about 40 screens before it asks for an email.

## Open items

2. **C-section-specific guidance:** the same clearance gate applies to all post-birth users. Any additional C-section-specific exercise guidance must be defined by a qualified reviewer before launch; no extra automatic restrictions are applied in the meantime.
3. **Legal review:** confirm the rules for accounts, full date of birth, health-data processing/consent, and users aged 13–17 in every launch jurisdiction. The product flow currently allows 13–17-year-olds to create accounts without a parent-consent gate; this is not a legal-compliance determination.
4. **Trainer/physiotherapist review:** confirm pregnancy/after-birth rules, safety thresholds, body-area list, and provisional exercise doses before launch.
