# Plan Picker Test

10 test users · made by `plan_picker.py` from `test_users.json` · date used: 2026-11-07

Each test user's questionnaire answers go through the picker. The checks confirm every exercise is allowed for that person, all 9 muscle groups get 2+ days (apart from an injured area), and no session runs over their minutes.

| User | Result | Plan | Longest session | Groups | Checks |
| --- | --- | --- | --- | --- | --- |
| Baseline adult | plan | std-4-moderate | 14.5 of 10 min | 9/9 | ✓ |
| Synthetic adult reference case | plan | std-4-moderate | 35 of 30 min | 9/9 | ✓ |
| Shy 19-year-old, no equipment, wants bigger arms | plan | std-3-moderate | 23.8 of 20 min | 9/9 | ✓ |
| 67-year-old woman, knee problem, fell last year, regular medication | plan | older-3-gentle | 19.4 of 20 min | 8/9 | ✓ |
| 15-year-old who plays sport and wants a challenge | plan | std-4-challenging | 50 of 45 min | 9/9 | ✓ |
| Pregnant 28-year-old, about 24 weeks, ran regularly before pregnancy | plan | std-3-moderate | 34.5 of 30 min | 9/9 | ✓ |
| 35-year-old who sometimes feels chest pain | see doctor | – | – | – | ✓ |
| The same 35-year-old after a doctor cleared him | plan | std-3-gentle | 19.8 of 30 min | 9/9 | ✓ |
| Frail 82-year-old: can't get down to the floor or stand on one leg, has only a chair | plan | older-2-gentle | 17.4 of 20 min | 9/9 | ✓ |
| Busy, shy student: no time, no items, tiny room, embarrassed to train outside | plan | std-3-moderate | 14.7 of 10 min | 9/9 | ✓ |

## Baseline adult (`baseline-adult-10m`)

**Plan:** `std-4-moderate` · 4 days · up to 10 minutes · age 36

**Why this level:** starts at Moderate: the level you chose.

**Goals and focus:** goals: health.

**Filters:** items: backpack, doorway, sturdy chair, wall.

**Changes from the template:** swaps: Incline push-up → Wall push-up; Step-up → Sit to stand (chair squat). trimmed to fit: circuit, 12 min cardio, 1 exercises.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Push (circuit) | Push-up 3 × max; Knee push-up 3 × 8; Backpack overhead press 3 × 10; Lying leg raise 3 × 10 | 12 |
| Tue | Legs (circuit) | Bodyweight squat 3 × 15; Reverse lunge 3 × 10 each side; Sit to stand (chair squat) 3 × 10; Calf raise 2 × 20 | 14.5 |
| Thu | Pull and core (circuit) | Standing Y-T-W raise 3 × 10; Superman hold 3 × 20 s; Lying leg raise 3 × 10; Wall angel 2 × 10; Close-grip wall push-up 2 × 10 | 12.2 |
| Sat | Cardio and full body (circuit) | Walk-jog intervals 3 min; Bodyweight squat 2 × 15; Wall angel 2 × 12; Bird dog 2 × 8 each side; Calf raise 2 × 20 | 14.1 |

**Notes the app shows:**

- Some sessions may take a few minutes longer than the 10 minutes you chose, because of the exercises, sets and rests in them, so you can do every exercise in your plan: Mon about 12 min, Tue about 14 min, Thu about 12 min, Sat about 14 min (never more than 5 extra minutes).
- Reminders: morning on Mon, Tue, Thu, Sat.

## Synthetic adult reference case (`adult-reference`)

**Plan:** `std-4-moderate` · 4 days · up to 30 minutes · age 22

**Why this level:** starts at Moderate: the level you chose.

**Goals and focus:** goals: health.

**Filters:** items: backpack, doorway, stable step, sturdy chair, table or counter, wall.

**Changes from the template:** trimmed to fit: 1 min cardio.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Push | Push-up 3 × max; Knee push-up 3 × 8; Backpack overhead press 3 × 10; Lying leg raise 3 × 10 | 21.5 |
| Tue | Legs | Bodyweight squat 3 × 15; Reverse lunge 3 × 10 each side; Step-up 3 × 10 each side; Calf raise 2 × 20 | 24.8 |
| Thu | Pull and core | Standing Y-T-W raise 3 × 10; Superman hold 3 × 20 s; Lying leg raise 3 × 10; Wall angel 2 × 10; Close-grip incline push-up 2 × 10 | 22 |
| Sat | Cardio and full body | Walk-jog intervals 14 min; Bodyweight squat 2 × 15; Push-up 2 × max; Wall angel 2 × 12; Bird dog 2 × 8 each side; Calf raise 2 × 20 | 35 |

**Notes the app shows:**

- Some sessions may take a few minutes longer than the 30 minutes you chose, because of the exercises, sets and rests in them, so you can do every exercise in your plan: Sat about 35 min (never more than 5 extra minutes).
- Reminders: morning on Mon, Tue, Thu, Sat.
- Mostly sitting: short movement breaks every day, rest days included.

## Shy 19-year-old, no equipment, wants bigger arms (`shy-19`)

**Plan:** `std-3-moderate` · 3 days · up to 20 minutes · age 19

**Why this level:** starts at Moderate: the level you chose.

**Goals and focus:** goals: shape area; focus area: arms; focus mode: balanced; focus share: 14%.

**Filters:** small space; indoors only; quiet; items: none.

**Changes from the template:** swaps: Backpack row → Reverse snow angel; Backpack overhead press → Standing Y-T-W raise; Walk-jog intervals → Step touch; Backpack row → Reverse snow angel; Brisk walk → Step touch. dropped: Wall calf stretch (Cool-down); Doorway chest stretch (Cool-down). trimmed to fit: 1 sets, 8 min cardio, 1 exercises.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A | Bodyweight squat 3 × 12; Push-up 3 × max; Reverse snow angel 3 × 10; Plank 3 × 30 s; Calf raise 2 × 15 | 23.6 |
| Wed | Full body B | Reverse lunge 2 × 8 each side; Push-up 3 × 10; Superman hold 3 × 20 s; Glute bridge 3 × 12; Dead bug 3 × 8 each side | 23.8 |
| Fri | Cardio and full body | Step touch 7 min; Bodyweight squat 2 × 15; Reverse snow angel 2 × 12; Bird dog 2 × 8 each side; Calf raise 2 × 15 | 23.3 |

**Notes the app shows:**

- Some sessions may take a few minutes longer than the 20 minutes you chose, because of the exercises, sets and rests in them, so you can do every exercise in your plan: Mon about 24 min, Wed about 24 min, Fri about 23 min (never more than 5 extra minutes).
- Balanced plan with a arms preference: your whole body is trained evenly, every muscle group at least 2 days a week, and arms moves are picked wherever two moves train the same muscles (14% of your strength exercises).
- Reminders: evening on Mon, Wed, Fri.
- Your plan stays indoors and quiet: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.

## 67-year-old woman, knee problem, fell last year, regular medication (`older-67`)

**Plan:** `older-3-gentle` · 3 days · up to 20 minutes · age 67

**Why this level:** starts at Gentle: the level you chose.

**Goals and focus:** goals: health.

**Filters:** 65+; no floor work; supported balance; indoors only; items: doorway, sturdy chair, table or counter, wall; injury: knees.

**Changes from the template:** swaps: Sit to stand (chair squat) → Standing hip hinge (good morning); Bent-over reverse fly → Wall angel; Backpack curl → Close-grip incline push-up; Backpack overhead press → Standing Y-T-W raise; Brisk walk → Seated march; Sit to stand (chair squat) → Standing hip hinge (good morning); Backpack row → Wall angel; Backpack side raise → Standing Y-T-W raise; March in place → Seated march. added: Close-grip incline push-up (Full body and balance B). dropped: Seated knee extension (Full body and balance B).

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body and balance A | Standing hip hinge (good morning) 2 × 8; Close-grip wall push-up 2 × 8; Wall angel 2 × 8; Close-grip incline push-up 2 × 8; Standing side leg raise 1 × 10 each side; Seated heel raise 1 × 12; Heel-to-toe stance 2 × 20 s each side | 18.9 |
| Wed | Full body and balance B | Standing Y-T-W raise 2 × 8; Wall angel 2 × 8; Standing bird dog 2 × 6 each side; Standing hip hinge (good morning) 1 × 10; One-leg stand 2 × 15 s each side; Close-grip incline push-up 2 × 8 | 17.4 |
| Fri | Walk, strength and balance | Seated march 5 min; Standing hip hinge (good morning) 1 × 8; Close-grip incline push-up 1 × 8; Wall angel 1 × 8; Standing Y-T-W raise 1 × 8; Standing bird dog 1 × 6 each side; Seated heel raise 1 × 12; Heel-to-toe stance 2 × 20 s each side | 19.4 |

**Notes the app shows:**

- Reminders: morning on Mon, Wed, Fri.
- Work for the thighs is paused: at your level, every other exercise for it also loads your knees.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.
- 65+: seated and supported versions, balance work every session, and extra caution after a fall.
- Ongoing condition or medication: a caution note, and advice to mention the plan to a doctor.

## 15-year-old who plays sport and wants a challenge (`teen-15`)

**Plan:** `std-4-challenging` · 4 days · up to 45 minutes · age 15

**Why this level:** starts at Challenging: the level you chose.

**Goals and focus:** goals: strength, stamina.

**Filters:** items: backpack, doorway, stable step, sturdy chair, table or counter, wall.

**Changes from the template:** swaps: Push-up → Decline push-up (feet on a chair); Pike push-up → Pike push-up with feet on a chair; Plank → Plank with shoulder taps; Bodyweight squat → Jump squat; Reverse lunge → Rear-foot-raised split squat (Bulgarian); Calf raise → Single-leg calf raise; Single-leg glute bridge → Hip thrust (shoulders on a chair); Backpack row → Doorway row (lean back); Bodyweight squat → Jump squat; Push-up → Decline push-up (feet on a chair); Backpack row → Doorway row (lean back); Calf raise → Single-leg calf raise. trimmed to fit: 7 min cardio.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Push | Decline push-up (feet on a chair) 4 × 15; Push-up 3 × 12; Pike push-up with feet on a chair 4 × 8; Pike push-up 4 × 12 | 30.1 |
| Tue | Legs | Jump squat 4 × 20; Rear-foot-raised split squat (Bulgarian) 4 × 12 each side; Step-up 3 × 15 each side; Single-leg calf raise 3 × 20 each side; Backpack squat (backpack held at the chest) 3 × 10 | 43.8 |
| Thu | Pull and core | Doorway row (lean back) 4 × 12; Superman hold 3 × 30 s; Mountain climbers (steady) 4 × 30 s; Wall angel 3 × 10; Standing Y-T-W raise 3 × 12 | 32.2 |
| Sat | Cardio and full body | Walk-jog intervals 13 min; Jump squat 3 × 20; Decline push-up (feet on a chair) 3 × 15; Doorway row (lean back) 3 × 12; Bird dog 3 × 10 each side; Single-leg calf raise 3 × 20 each side | 50 |

**Notes the app shows:**

- Some sessions may take a few minutes longer than the 45 minutes you chose, because of the exercises, sets and rests in them, so you can do every exercise in your plan: Sat about 50 min (never more than 5 extra minutes).
- Challenging: 12 moves use a harder version where your answers allow it (Decline push-up (feet on a chair) instead of Push-up; Pike push-up with feet on a chair instead of Pike push-up; Plank with shoulder taps instead of Plank).
- Under 18: "max" sets are fixed reps, every set stops 2 reps short, and a parent or guardian should know about the plan.
- Reminders: afternoon on Mon, Tue, Thu, Sat.

## Pregnant 28-year-old, about 24 weeks, ran regularly before pregnancy (`pregnant-28`)

**Plan:** `std-3-moderate` · 3 days · up to 30 minutes · age 28

**Why this level:** starts at Moderate: the level you chose.

**Goals and focus:** goals: health.

**Filters:** pregnancy after the first trimester; indoors only; items: backpack, doorway, sturdy chair, table or counter, wall.

**Changes from the template:** swaps: Superman hold → Standing hip hinge (good morning); Glute bridge → Standing hip extension; Dead bug → Standing bird dog; Walk-jog intervals → Step touch; Bird dog → Standing bird dog; Brisk walk → Step touch. trimmed to fit: 1 min cardio.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A | Bodyweight squat 3 × 12; Push-up 3 × max; Wall angel 3 × 10; Mountain climbers (steady) 3 × 30 s; Calf raise 2 × 15 | 25.1 |
| Wed | Full body B | Reverse lunge 3 × 8 each side; Backpack overhead press 3 × 10; Standing hip hinge (good morning) 3 × 10; Sit to stand (chair squat) 3 × 12; Standing bird dog 3 × 8 each side | 27.6 |
| Fri | Cardio and full body | Step touch 14 min; Bodyweight squat 2 × 15; Push-up 2 × max; Wall angel 2 × 12; Standing bird dog 2 × 8 each side; Calf raise 2 × 15 | 34.5 |

**Notes the app shows:**

- Some sessions may take a few minutes longer than the 30 minutes you chose, because of the exercises, sets and rests in them, so you can do every exercise in your plan: Fri about 34 min (never more than 5 extra minutes).
- Reminders: morning on Mon, Wed, Fri.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Pregnant, about 24 weeks: no exercises lying on the back or the belly, no fall-risk or head-down moves, a heat and water cue every session, pregnancy warning signs in the check-in, and a suggestion to check the plan with a doctor or midwife.

## 35-year-old who sometimes feels chest pain (`chest-pain-35`)

**No plan yet (see doctor).** Please see a doctor before starting. The library and lessons stay open, and the plan unlocks when you tap "My doctor has cleared me".

## The same 35-year-old after a doctor cleared him (`chest-pain-35-cleared`)

**Plan:** `std-3-gentle` · 3 days · up to 30 minutes · age 35

**Why this level:** starts at Moderate: the level you chose; cleared by a doctor after a red flag, so Gentle.

**Goals and focus:** goals: health.

**Filters:** items: backpack, doorway, sturdy chair, wall.

**Changes from the template:** swaps: Incline push-up → Wall push-up; Incline plank → Bird dog; Close-grip incline push-up → Close-grip wall push-up.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A | Sit to stand (chair squat) 2 × 10; Knee push-up 2 × 8; Standing Y-T-W raise 2 × 10; Wall angel 2 × 8; Bird dog 2 × 10 each side; Calf raise 2 × 12 | 19.8 |
| Wed | Full body B | Reverse lunge 2 × 6 each side; Backpack overhead press 2 × 8; Superman hold 2 × 15 s; Sit to stand (chair squat) 2 × 10; Bird dog 2 × 6 each side | 16.4 |
| Fri | Cardio and full body | Brisk walk 8 min; Sit to stand (chair squat) 1 × 10; Close-grip wall push-up 1 × 8; Wall angel 1 × 10; Bird dog 1 × 6 each side; Calf raise 1 × 12 | 19.1 |

**Notes the app shows:**

- Reminders: evening on Mon, Wed, Fri.
- Mostly sitting: short movement breaks every day, rest days included.

## Frail 82-year-old: can't get down to the floor or stand on one leg, has only a chair (`frail-82`)

**Plan:** `older-2-gentle` · 2 days · up to 20 minutes · age 82

**Why this level:** starts at Gentle: the level you chose.

**Goals and focus:** goals: health.

**Filters:** 65+; no floor work; supported balance; small space; indoors only; items: doorway, sturdy chair, wall.

**Changes from the template:** swaps: Bent-over reverse fly → Wall angel; Backpack overhead press → Standing Y-T-W raise; Backpack curl → Close-grip wall push-up. added: Close-grip wall push-up (Full body and balance A); Wall angel (fallback) (Short balance routine).

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body and balance A | Sit to stand (chair squat) 2 × 8; Wall push-up 1 × 10; Wall angel 1 × 10; Standing Y-T-W raise 1 × 10; Standing bird dog 1 × 6 each side; Seated heel raise 1 × 12; Heel-to-toe stance 2 × 20 s each side; Close-grip wall push-up 2 × 8 | 17.4 |
| Thu | Full body and balance B | Sit to stand (chair squat) 1 × 10; Standing hip hinge (good morning) 1 × 10; Wall push-up 1 × 10; Wall angel 1 × 10; Close-grip wall push-up 1 × 10; Standing bird dog 1 × 8 each side; Seated heel raise 1 × 12; One-leg stand 2 × 15 s each side | 15.2 |
| Sat | Short balance routine | Heel-to-toe stance 2 × 20 s each side; One-leg stand 2 × 15 s each side; Sit to stand (chair squat) 1 × 10; Seated heel raise 1 × 12; Wall angel 2 × 8 | 10 |

**Notes the app shows:**

- Reminders: morning on Mon, Thu, Sat.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.
- 65+: seated and supported versions, and balance work every session.

## Busy, shy student: no time, no items, tiny room, embarrassed to train outside (`busy-student`)

**Plan:** `std-3-moderate` · 3 days · up to 10 minutes · age 21

**Why this level:** starts at Moderate: the level you chose; quit before for lack of time: 10-minute sessions.

**Goals and focus:** goals: health.

**Filters:** small space; indoors only; quiet; items: none.

**Changes from the template:** swaps: Backpack row → Standing Y-T-W raise; Backpack overhead press → Standing Y-T-W raise; Walk-jog intervals → Step touch; Backpack row → Standing Y-T-W raise; Brisk walk → Step touch; Wall calf stretch → Standing quad stretch. dropped: Wall calf stretch (Cool-down); Doorway chest stretch (Cool-down). trimmed to fit: circuit, 9 min cardio, 2 exercises.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A (circuit) | Bodyweight squat 3 × 12; Push-up 3 × max; Standing Y-T-W raise 3 × 10; Lying leg raise 3 × 10; Calf raise 2 × 15 | 14.6 |
| Wed | Full body B (circuit) | Reverse lunge 3 × 8 each side; Standing Y-T-W raise 3 × 10; Superman hold 3 × 20 s; Bodyweight squat 3 × 12; Lying leg raise 3 × 8 | 14.7 |
| Fri | Cardio and full body (circuit) | Step touch 6 min; Push-up 2 × max; Bird dog 2 × 8 each side; Calf raise 2 × 15 | 14.6 |

**Notes the app shows:**

- Some sessions may take a few minutes longer than the 10 minutes you chose, because of the exercises, sets and rests in them, so you can do every exercise in your plan: Mon about 15 min, Wed about 15 min, Fri about 15 min (never more than 5 extra minutes).
- Reminders: evening on Mon, Wed, Fri.
- Your plan stays indoors and quiet: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.

