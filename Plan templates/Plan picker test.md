# Plan Picker Test

10 test users · made by `plan_picker.py` from `test_users.json` · date used: 2026-11-07

Each test user's questionnaire answers go through the picker. The checks confirm every exercise is allowed for that person, all 9 muscle groups get 2+ days (apart from an injured area), and no session runs over their minutes.

| User | Result | Plan | Longest session | Groups | Checks |
| --- | --- | --- | --- | --- | --- |
| Baseline adult | plan | std-4-moderate | 10 of 10 min | 9/9 | ✓ |
| Synthetic adult reference case | plan | std-4-moderate | 27.2 of 30 min | 9/9 | ✓ |
| Shy 19-year-old, no equipment, wants bigger arms | plan | std-3-gentle | 19.3 of 20 min | 8/9 | ✓ |
| 67-year-old woman, knee problem, fell last year, regular medication | plan | older-3-gentle | 19.8 of 20 min | 8/9 | ✓ |
| 15-year-old who plays sport and wants a challenge | plan | std-4-challenging | 43.5 of 45 min | 9/9 | ✓ |
| Pregnant 28-year-old, about 24 weeks, ran regularly before pregnancy | plan | std-3-moderate | 28.5 of 30 min | 9/9 | ✓ |
| 35-year-old who sometimes feels chest pain | see doctor | – | – | – | ✓ |
| The same 35-year-old after a doctor cleared him | plan | std-3-gentle | 19.8 of 30 min | 9/9 | ✓ |
| Frail 82-year-old: can't get down to the floor or stand on one leg, has only a chair | plan | older-2-gentle | 17.4 of 20 min | 9/9 | ✓ |
| Busy, shy student: no time, no items, tiny room, embarrassed to train outside | plan | std-3-gentle | 9.7 of 10 min | 8/9 | ✓ |

## Baseline adult (`baseline-adult-10m`)

**Plan:** `std-4-moderate` · 4 days · up to 10 minutes · age 36

**Why this level:** starts at Moderate: set by activity level, experience, chosen starting intensity.

**Filters:** items: backpack, doorway, sturdy chair, wall.

**Changes from the template:** swaps: Incline push-up → Wall push-up; Step-up → Sit to stand (chair squat). trimmed to fit: circuit, 11 sets, 12 min cardio, 3 shorter sets.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Push (circuit) | Push-up 2 × max; Wall push-up 2 × 8; Backpack overhead press 2 × 10; Plank 2 × 40 s | 8.8 |
| Tue | Legs (circuit) | Bodyweight squat 1 × 15; Reverse lunge 2 × 10 each side; Sit to stand (chair squat) 2 × 10; Calf raise 2 × 20 | 10 |
| Thu | Pull and core (circuit) | Backpack row 2 × 10; Superman hold 2 × 20 s; Lying leg raise 2 × 10; Wall angel 2 × 10; Backpack curl 2 × 10 | 9.7 |
| Sat | Cardio and full body (circuit) | Walk-jog intervals 3 min; Bodyweight squat 1 × 9; Push-up 1 × max; Backpack row 1 × 12; Bird dog 1 × 8 each side; Calf raise 1 × 20 | 9.9 |

**Notes the app shows:**

- Reminders: morning on Mon, Tue, Thu, Sat.

## Synthetic adult reference case (`adult-reference`)

**Plan:** `std-4-moderate` · 4 days · up to 30 minutes · age 22

**Why this level:** starts at Moderate: set by activity level, experience, chosen starting intensity.

**Filters:** items: backpack, doorway, stable step, sturdy chair, table or counter, wall.

**Changes from the template:** none.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Push | Push-up 3 × max; Incline push-up 3 × 8; Backpack overhead press 3 × 10; Plank 3 × 40 s | 22 |
| Tue | Legs | Bodyweight squat 3 × 15; Reverse lunge 3 × 10 each side; Step-up 3 × 10 each side; Calf raise 2 × 20 | 24.8 |
| Thu | Pull and core | Backpack row 3 × 10; Superman hold 3 × 20 s; Lying leg raise 3 × 10; Wall angel 2 × 10; Backpack curl 2 × 10 | 22 |
| Sat | Cardio and full body | Walk-jog intervals 15 min; Bodyweight squat 1 × 15; Push-up 1 × max; Backpack row 1 × 12; Bird dog 1 × 8 each side; Calf raise 1 × 20 | 27.2 |

**Notes the app shows:**

- Reminders: morning on Mon, Tue, Thu, Sat.
- Mostly sitting: short movement breaks every day, rest days included.

## Shy 19-year-old, no equipment, wants bigger arms (`shy-19`)

**Plan:** `std-3-gentle` · 3 days · up to 20 minutes · age 19

**Why this level:** t; h; e;  ; e; x; e; r; c; i; s; e; s;  ; f; o; r;  ; i; t;  ; a; t;  ; y; o; u; r;  ; l; e; v; e; l;  ; n; e; e; d;  ; a;  ; b; a; c; k; p; a; c; k; ,;  ; o; r;  ; a;  ; t; a; b; l; e;  ; o; r;  ; c; o; u; n; t; e; r; ,;  ; o; r;  ; a;  ; w; a; l; l; .;  ; I; f;  ; y; o; u;  ; h; a; v; e;  ; o; n; e; ,;  ; t; i; c; k;  ; i; t;  ; i; n;  ; W; h; e; r; e;  ; a; n; d;  ; w; h; e; n.

**Filters:** small space; indoors only; quiet; items: none.

**Changes from the template:** swaps: Sit to stand (chair squat) → Reverse lunge; Backpack row → Reverse snow angel; Wall angel → Standing Y-T-W raise; Incline plank → Dead bug; Backpack overhead press → Standing Y-T-W raise; Brisk walk → Step touch; Sit to stand (chair squat) → Reverse lunge; Close-grip incline push-up → Knee push-up; Backpack row → Reverse snow angel; Brisk walk → Step touch. added: Knee push-up (Full body A). dropped: Incline push-up (Full body A); Wall calf stretch (Cool-down); Doorway chest stretch (Cool-down).

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A | Reverse lunge 2 × 10 each side; Reverse snow angel 2 × 10; Standing Y-T-W raise 2 × 8; Dead bug 2 × 10 each side; Calf raise 2 × 12; Knee push-up 2 × 8 | 19.3 |
| Wed | Full body B | Reverse lunge 2 × 6 each side; Standing Y-T-W raise 2 × 8; Superman hold 2 × 15 s; Glute bridge 2 × 10; Dead bug 2 × 6 each side | 14.9 |
| Fri | Cardio and full body | Step touch 8 min; Reverse lunge 1 × 10 each side; Knee push-up 1 × 8; Reverse snow angel 1 × 10; Bird dog 1 × 6 each side; Calf raise 1 × 12 | 18.1 |

**Notes the app shows:**

- Reminders: evening on Mon, Wed, Fri.
- Work for the arms and elbows is paused: the exercises for it at your level need a backpack, or a table or counter, or a wall. If you have one, tick it in Where and when.
- Your plan stays indoors and quiet: no jumping, and cardio you can do in your room.
- Your plan stays indoors and quiet: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.
- Goal (arms): goal focus isn't applied yet; it waits for the Plan engine rules tab.

## 67-year-old woman, knee problem, fell last year, regular medication (`older-67`)

**Plan:** `older-3-gentle` · 3 days · up to 20 minutes · age 67

**Why this level:** a; t;  ; y; o; u; r;  ; l; e; v; e; l; ,;  ; e; v; e; r; y;  ; o; t; h; e; r;  ; e; x; e; r; c; i; s; e;  ; f; o; r;  ; i; t;  ; a; l; s; o;  ; l; o; a; d; s;  ; y; o; u; r;  ; k; n; e; e; s.

**Filters:** 65+; no floor work; supported balance; indoors only; items: doorway, sturdy chair, table or counter, wall; injury: knees.

**Changes from the template:** swaps: Sit to stand (chair squat) → Standing hip extension; Bent-over reverse fly → Wall angel; Backpack curl → Close-grip incline push-up; Backpack overhead press → Standing Y-T-W raise; Brisk walk → Seated march; Sit to stand (chair squat) → Standing hip extension; Backpack row → Wall angel; Bottle side raise → Standing Y-T-W raise; March in place → Seated march. added: Close-grip incline push-up (Full body and balance B). dropped: Seated knee extension (Full body and balance B).

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body and balance A | Standing hip extension 2 × 8 each side; Wall push-up 2 × 8; Wall angel 2 × 8; Close-grip incline push-up 2 × 8; Standing side leg raise 1 × 10 each side; Seated heel raise 1 × 12; Heel-to-toe stance 2 × 20 s each side | 19.7 |
| Wed | Full body and balance B | Standing Y-T-W raise 2 × 8; Wall angel 2 × 8; Standing bird dog 2 × 6 each side; Standing hip extension 1 × 10 each side; One-leg stand 2 × 15 s each side; Close-grip incline push-up 2 × 8 | 17.9 |
| Fri | Walk, strength and balance | Seated march 5 min; Standing hip extension 1 × 8 each side; Wall push-up 1 × 8; Wall angel 1 × 8; Standing Y-T-W raise 1 × 8; Standing bird dog 1 × 6 each side; Seated heel raise 1 × 12; Heel-to-toe stance 2 × 20 s each side | 19.8 |

**Notes the app shows:**

- Reminders: morning on Mon, Wed, Fri.
- Work for the thighs is paused: at your level, every other exercise for it also loads your knees.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.
- Short or poor sleep: recovery tips and the sleep lesson from day one (no level change).
- 65+: seated and supported versions, balance work every session, and extra caution after a fall.
- Ongoing condition or medication: a caution note, and advice to mention the plan to a doctor.

## 15-year-old who plays sport and wants a challenge (`teen-15`)

**Plan:** `std-4-challenging` · 4 days · up to 45 minutes · age 15

**Why this level:** starts at Challenging: set by activity level, experience, chosen starting intensity.

**Filters:** items: backpack, doorway, stable step, sturdy chair, table or counter, wall.

**Changes from the template:** none.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Push | Push-up 4 × 15; Close-grip incline push-up 3 × 12; Pike push-up 4 × 8; Plank 4 × 60 s | 31.6 |
| Tue | Legs | Bodyweight squat 4 × 20; Reverse lunge 4 × 12 each side; Step-up 3 × 15 each side; Calf raise 3 × 20; Single-leg glute bridge 3 × 10 each side | 42.3 |
| Thu | Pull and core | Backpack row 4 × 12; Superman hold 3 × 30 s; Lying leg raise 4 × 12; Reverse snow angel 3 × 10; Backpack curl 3 × 12 | 32.6 |
| Sat | Cardio and full body | Walk-jog intervals 20 min; Bodyweight squat 2 × 20; Push-up 2 × 15; Backpack row 2 × 12; Bird dog 2 × 10 each side; Calf raise 2 × 20 | 43.5 |

**Notes the app shows:**

- Under 18: "max" sets are fixed reps, every set stops 2 reps short, and a parent or guardian should know about the plan.
- Reminders: afternoon on Mon, Tue, Thu, Sat.
- Goal: goal focus isn't applied yet; it waits for the Plan engine rules tab.

## Pregnant 28-year-old, about 24 weeks, ran regularly before pregnancy (`pregnant-28`)

**Plan:** `std-3-moderate` · 3 days · up to 30 minutes · age 28

**Why this level:** starts at Moderate: set by activity level, chosen starting intensity; active before pregnancy, so she keeps her usual level.

**Filters:** pregnancy after the first trimester; indoors only; items: backpack, doorway, sturdy chair, table or counter, wall.

**Changes from the template:** swaps: Superman hold → Standing hip hinge (good morning); Glute bridge → Standing hip extension; Dead bug → Incline plank; Walk-jog intervals → Step touch; Bird dog → Standing bird dog; Brisk walk → Step touch.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A | Bodyweight squat 3 × 12; Push-up 3 × max; Backpack row 3 × 10; Plank 3 × 30 s; Calf raise 2 × 15 | 25.1 |
| Wed | Full body B | Reverse lunge 3 × 8 each side; Backpack overhead press 3 × 10; Standing hip hinge (good morning) 3 × 10; Standing hip extension 3 × 12 each side; Incline plank 3 × 30 s | 28.5 |
| Fri | Cardio and full body | Step touch 15 min; Bodyweight squat 1 × 15; Push-up 1 × max; Backpack row 1 × 12; Standing bird dog 1 × 8 each side; Calf raise 1 × 15 | 27 |

**Notes the app shows:**

- Reminders: morning on Mon, Wed, Fri.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Pregnant, about 24 weeks: no exercises lying on the back or the belly, no fall-risk or head-down moves, a heat and water cue every session, pregnancy warning signs in the check-in, and a suggestion to check the plan with a doctor or midwife.

## 35-year-old who sometimes feels chest pain (`chest-pain-35`)

**No plan yet (see doctor).** Please see a doctor before starting. The library and lessons stay open, and the plan unlocks when you tap "My doctor has cleared me".

## The same 35-year-old after a doctor cleared him (`chest-pain-35-cleared`)

**Plan:** `std-3-gentle` · 3 days · up to 30 minutes · age 35

**Why this level:** starts at Gentle: set by activity level; cleared by a doctor after a red flag, so Gentle.

**Filters:** items: backpack, doorway, sturdy chair, wall.

**Changes from the template:** swaps: Incline push-up → Wall push-up; Incline plank → Dead bug; Close-grip incline push-up → Close-grip wall push-up.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A | Sit to stand (chair squat) 2 × 10; Wall push-up 2 × 8; Backpack row 2 × 10; Wall angel 2 × 8; Dead bug 2 × 10 each side; Calf raise 2 × 12 | 19.8 |
| Wed | Full body B | Reverse lunge 2 × 6 each side; Backpack overhead press 2 × 8; Superman hold 2 × 15 s; Glute bridge 2 × 10; Dead bug 2 × 6 each side | 16.4 |
| Fri | Cardio and full body | Brisk walk 8 min; Sit to stand (chair squat) 1 × 10; Close-grip wall push-up 1 × 8; Backpack row 1 × 10; Bird dog 1 × 6 each side; Calf raise 1 × 12 | 19.1 |

**Notes the app shows:**

- Reminders: evening on Mon, Wed, Fri.
- Mostly sitting: short movement breaks every day, rest days included.

## Frail 82-year-old: can't get down to the floor or stand on one leg, has only a chair (`frail-82`)

**Plan:** `older-2-gentle` · 2 days · up to 20 minutes · age 82

**Why this level:** starts at Gentle: set by activity level, experience, chosen starting intensity, stairs check.

**Filters:** 65+; no floor work; supported balance; small space; indoors only; items: doorway, sturdy chair, wall.

**Changes from the template:** swaps: Bent-over reverse fly → Wall angel; Backpack overhead press → Standing Y-T-W raise; Backpack curl → Close-grip wall push-up. added: Close-grip wall push-up (Full body and balance A); Wall push-up (fallback) (Short balance routine).

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body and balance A | Sit to stand (chair squat) 2 × 8; Wall push-up 1 × 10; Wall angel 1 × 10; Standing Y-T-W raise 1 × 10; Standing bird dog 1 × 6 each side; Seated heel raise 1 × 12; Heel-to-toe stance 2 × 20 s each side; Close-grip wall push-up 2 × 8 | 17.4 |
| Thu | Full body and balance B | Seated knee extension 1 × 10 each side; Standing hip hinge (good morning) 1 × 10; Wall push-up 1 × 10; Wall angel 1 × 10; Close-grip wall push-up 1 × 10; Seated knee lift 1 × 8 each side; Seated heel raise 1 × 12; One-leg stand 2 × 15 s each side | 15.7 |
| Sat | Short balance routine | Heel-to-toe stance 2 × 20 s each side; One-leg stand 2 × 15 s each side; Sit to stand (chair squat) 1 × 10; Seated heel raise 1 × 12; Wall push-up 2 × 8 | 10 |

**Notes the app shows:**

- Reminders: morning on Mon, Thu, Sat.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Your plan stays indoors: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.
- Short or poor sleep: recovery tips and the sleep lesson from day one (no level change).
- 65+: seated and supported versions, and balance work every session.

## Busy, shy student: no time, no items, tiny room, embarrassed to train outside (`busy-student`)

**Plan:** `std-3-gentle` · 3 days · up to 10 minutes · age 21

**Why this level:** t; h; e;  ; e; x; e; r; c; i; s; e; s;  ; f; o; r;  ; i; t;  ; a; t;  ; y; o; u; r;  ; l; e; v; e; l;  ; n; e; e; d;  ; a;  ; b; a; c; k; p; a; c; k; ,;  ; o; r;  ; a;  ; t; a; b; l; e;  ; o; r;  ; c; o; u; n; t; e; r; ,;  ; o; r;  ; a;  ; w; a; l; l; .;  ; I; f;  ; y; o; u;  ; h; a; v; e;  ; o; n; e; ,;  ; t; i; c; k;  ; i; t;  ; i; n;  ; W; h; e; r; e;  ; a; n; d;  ; w; h; e; n.

**Filters:** small space; indoors only; quiet; items: none.

**Changes from the template:** swaps: Sit to stand (chair squat) → Reverse lunge; Backpack row → Reverse snow angel; Wall angel → Standing Y-T-W raise; Incline plank → Dead bug; Backpack overhead press → Standing Y-T-W raise; Brisk walk → Step touch; Sit to stand (chair squat) → Reverse lunge; Close-grip incline push-up → Knee push-up; Backpack row → Reverse snow angel; Brisk walk → Step touch; Wall calf stretch → Standing quad stretch. added: Knee push-up (Full body A). dropped: Incline push-up (Full body A); Wall calf stretch (Cool-down); Doorway chest stretch (Cool-down). trimmed to fit: circuit, 4 sets, 3 min cardio, 2 exercises.

| Day | Session | Exercises | Minutes |
| --- | --- | --- | --- |
| Mon | Full body A (circuit) | Reverse lunge 1 × 10 each side; Reverse snow angel 1 × 10; Standing Y-T-W raise 1 × 8; Dead bug 1 × 10 each side; Calf raise 2 × 12; Knee push-up 2 × 8 | 9.4 |
| Wed | Full body B (circuit) | Reverse lunge 2 × 6 each side; Standing Y-T-W raise 2 × 8; Superman hold 2 × 15 s; Glute bridge 2 × 10; Dead bug 2 × 6 each side | 9.7 |
| Fri | Cardio and full body (circuit) | Step touch 5 min; Knee push-up 1 × 8; Bird dog 1 × 6 each side; Calf raise 1 × 12 | 9.6 |

**Notes the app shows:**

- Reminders: evening on Mon, Wed, Fri.
- Work for the arms and elbows is paused: the exercises for it at your level need a backpack, or a table or counter, or a wall. If you have one, tick it in Where and when.
- Your plan stays indoors and quiet: no jumping, and cardio you can do in your room.
- Your plan stays indoors and quiet: no jumping, and cardio you can do in your room.
- Mostly sitting: short movement breaks every day, rest days included.
- Short or poor sleep: recovery tips and the sleep lesson from day one (no level change).

