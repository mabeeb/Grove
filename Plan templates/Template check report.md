# Template Check Report

Version 0.2-draft · 24 plans · made by `template_tools.py`

## 1. Template problems

None. Every exercise exists, has the right role and dose, and fits its day.

## 2. Each plan at a glance

**Muscle groups** counts the groups trained on 2 or more days (a group counts on a day when an exercise uses it as a main area or a heavy helper). WHO asks for all major muscle groups on 2 or more days. **Minutes** is the range across the plan's sessions, against the level's target. **Cardio** is planned minutes per week, against WHO's 150 for adults.

| Plan | Muscle groups (of 9) | Short groups | Minutes | Target | Cardio min/week | Balance days |
| --- | --- | --- | --- | --- | --- | --- |
| std-4-gentle | 9 | none | 11.5–19.1 | 10–20 | 12 | 0 |
| std-4-moderate | 9 | none | 22–27.2 | 20–30 | 19 | 0 |
| std-4-challenging | 9 | none | 31.6–43.5 | 30–45 | 24 | 0 |
| std-5-gentle | 9 | none | 11.5–19.1 | 10–20 | 21 | 0 |
| std-5-moderate | 9 | none | 22–29.1 | 20–30 | 35 | 0 |
| std-5-challenging | 9 | none | 31.6–44.5 | 30–45 | 50 | 0 |
| std-3-gentle | 9 | none | 16.4–19.1 | 10–20 | 11 | 0 |
| std-3-moderate | 9 | none | 25.1–27.1 | 20–30 | 18 | 0 |
| std-3-challenging | 9 | none | 33.2–42 | 30–45 | 23 | 0 |
| std-2-gentle | 9 | none | 16.8–19.2 | 10–20 | 2 | 0 |
| std-2-moderate | 9 | none | 24–29.7 | 20–30 | 7 | 0 |
| std-2-challenging | 9 | none | 43.3–44.1 | 30–45 | 7 | 0 |
| older-3-gentle | 9 | none | 18.6–19.4 | 10–20 | 8 | 3 |
| older-3-moderate | 9 | none | 25–28.9 | 20–30 | 15 | 3 |
| older-3-challenging | 9 | none | 38.6–42.1 | 30–45 | 18 | 3 |
| older-2-gentle | 9 | none | 15.3–15.7 (+ short balance routine 7.9) | 10–20 | 3 | 3 |
| older-2-moderate | 9 | none | 25.8–26.7 (+ short balance routine 10.6) | 20–30 | 3 | 3 |
| older-2-challenging | 9 | none | 38.1–43 (+ short balance routine 10.6) | 30–45 | 3 | 3 |
| older-4-gentle | 9 | none | 18.6–19.4 | 10–20 | 9 | 4 |
| older-4-moderate | 9 | none | 25–29 | 20–30 | 21 | 4 |
| older-4-challenging | 9 | none | 38.6–43.8 | 30–45 | 24 | 4 |
| older-5-gentle | 9 | none | 18.5–19.4 | 10–20 | 18 | 5 |
| older-5-moderate | 9 | none | 25–29 | 20–30 | 34 | 5 |
| older-5-challenging | 9 | none | 30.4–43.8 | 30–45 | 40 | 5 |

### Issues found

None.

Cardio below 150 minutes is expected at the start: WHO advises starting small and building up. Casual walks on other days and the aerobic ramp in the Plan engine rules close the gap over time.

## 3. Swap test

Each plan run through the safety filters for common user types, the way the plan engine would. Exercises a user can't do are swapped for the closest allowed one. Then the coverage check adds an exercise, on a day that fits, for any muscle group left on fewer than 2 days.

Each cell: swaps · added by the coverage check · minutes of the longest session. **Short** = a group still on fewer than 2 days that the library could cover (a real gap). **No exercise** = nothing in the library is allowed for that group and user, so the library needs new entries. **Paused by the injury** = every exercise for that group loads the injured area; expected, and the app should say so ("upper-body work is paused while your shoulder recovers").

### Standard family

| Plan | Shy | NoFloor | Preg | Knee | Shoulder | NoItems | Preg+Shy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| std-4-gentle | 2 · +0 · 19.1 min | 3 · +0 · 19.1 min | 3 · +0 · 19.1 min | 7 · +0 · 19.1 min · paused by the injury: thighs | 6 · +4 · 19.8 min · 6 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 8 · +2 · 19.1 min | 5 · +0 · 19.1 min |
| std-4-moderate | 2 · +0 · 27.2 min | 6 · +0 · 27.2 min | 3 · +0 · 27.2 min | 8 · +0 · 27.2 min · paused by the injury: thighs | 5 · +4 · 28.1 min · 8 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 6 · +0 · 27.2 min | 5 · +0 · 27.2 min |
| std-4-challenging | 2 · +0 · 43.5 min | 9 · +0 · 43.5 min | 6 · +0 · 43.5 min | 8 · +0 · 43.5 min · paused by the injury: thighs | 5 · +4 · 42.8 min · 8 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 5 · +0 · 43.5 min | 8 · +0 · 43.5 min |
| std-5-gentle | 3 · +0 · 19.1 min | 4 · +0 · 19.1 min | 4 · +0 · 19.1 min | 9 · +0 · 19.1 min · paused by the injury: thighs | 8 · +4 · 20.6 min · 7 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 9 · +2 · 20.4 min | 7 · +0 · 19.1 min |
| std-5-moderate | 3 · +0 · 29.1 min | 8 · +0 · 29.1 min | 4 · +0 · 29.1 min | 10 · +0 · 29.1 min · paused by the injury: thighs | 7 · +4 · 29.8 min · 9 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 6 · +0 · 29.1 min | 7 · +0 · 29.1 min |
| std-5-challenging | 3 · +0 · 44.5 min | 11 · +0 · 44.5 min | 7 · +0 · 44.5 min | 10 · +0 · 44.5 min · paused by the injury: thighs | 7 · +4 · 44.8 min · 9 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 5 · +0 · 44.5 min | 10 · +0 · 44.5 min |
| std-3-gentle | 2 · +0 · 19.1 min | 4 · +0 · 19.1 min | 4 · +0 · 19.1 min | 7 · +0 · 19.1 min · paused by the injury: thighs | 6 · +1 · 17.7 min · 6 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 8 · +2 · 21.9 min | 6 · +0 · 19.1 min |
| std-3-moderate | 2 · +0 · 27.1 min | 7 · +1 · 28.5 min | 4 · +0 · 28.5 min | 7 · +0 · 27.1 min · paused by the injury: thighs | 6 · +1 · 25.3 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 3 · +0 · 27.1 min | 6 · +0 · 28.5 min |
| std-3-challenging | 2 · +0 · 42 min | 8 · +1 · 42.4 min | 5 · +0 · 42 min | 7 · +0 · 42 min · paused by the injury: thighs | 5 · +1 · 36.4 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 2 · +0 · 42 min | 7 · +0 · 42 min |
| std-2-gentle | 1 · +0 · 19.2 min | 2 · +0 · 19.2 min | 2 · +0 · 19.2 min | 6 · +0 · 18.6 min · paused by the injury: thighs | 4 · +2 · 15.4 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 5 · +2 · 21.2 min | 3 · +0 · 19.2 min |
| std-2-moderate | 2 · +0 · 29.7 min | 3 · +1 · 32.2 min | 2 · +0 · 29.7 min | 7 · +0 · 29.7 min · paused by the injury: thighs | 4 · +2 · 24.4 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 4 · +1 · 29.7 min | 4 · +0 · 29.7 min |
| std-2-challenging | 2 · +0 · 44.1 min | 6 · +1 · 48.6 min | 4 · +0 · 44.1 min | 6 · +0 · 44.1 min · paused by the injury: thighs | 4 · +1 · 35.2 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 2 · +0 · 44.1 min | 6 · +0 · 44.1 min |

Key: **Shy** = Shy user, small quiet room; **NoFloor** = Can't get down to the floor; **Preg** = Pregnant, after the first trimester; **Knee** = Knee injury (Part A); **Shoulder** = Shoulder injury (Part A); **NoItems** = No household items: ticks only Wall and Doorway; **Preg+Shy** = Pregnant, in a small quiet room.

### 65+ family

| Plan | 65+ | Frail | Frail+knee | Small | NoItems | ChairOnly |
| --- | --- | --- | --- | --- | --- | --- |
| older-3-gentle | 0 · +0 · 19.4 min | 0 · +0 · 19.4 min | 2 · +0 · 19.8 min | 1 · +0 · 19.4 min | 12 · +1 · 19.9 min | 5 · +1 · 20.7 min |
| older-3-moderate | 0 · +0 · 28.9 min | 0 · +0 · 28.9 min | 2 · +0 · 29.9 min | 3 · +0 · 30.4 min | 13 · +1 · 28.9 min | 8 · +1 · 28.9 min |
| older-3-challenging | 0 · +0 · 42.1 min | 0 · +0 · 42.1 min | 3 · +0 · 43.3 min | 2 · +0 · 42.1 min | 12 · +1 · 44.6 min | 10 · +1 · 44.6 min |
| older-2-gentle | 0 · +1 · 15.7 min | 0 · +1 · 15.7 min | 2 · +2 · 19 min | 0 · +1 · 15.7 min | 12 · +3 · 20.4 min | 3 · +2 · 17.4 min |
| older-2-moderate | 0 · +1 · 26.7 min | 0 · +1 · 26.7 min | 2 · +2 · 30.8 min | 2 · +1 · 27.3 min | 11 · +3 · 31.8 min | 6 · +2 · 28.3 min |
| older-2-challenging | 0 · +1 · 43 min | 0 · +1 · 43 min | 3 · +2 · 45.9 min | 2 · +1 · 45 min | 10 · +2 · 44.5 min | 7 · +2 · 44.5 min |
| older-4-gentle | 0 · +0 · 19.4 min | 0 · +0 · 19.4 min | 2 · +0 · 19.8 min | 1 · +0 · 19.4 min · 1 dropped | 14 · +1 · 19.9 min | 6 · +1 · 20.7 min |
| older-4-moderate | 0 · +0 · 29 min | 0 · +0 · 29 min | 2 · +0 · 29.9 min | 4 · +0 · 30.4 min · 1 dropped | 15 · +1 · 29 min | 9 · +1 · 29 min |
| older-4-challenging | 0 · +0 · 43.8 min | 0 · +0 · 43.8 min | 3 · +0 · 43.8 min | 3 · +0 · 42.1 min · 1 dropped | 14 · +1 · 44.6 min | 11 · +1 · 44.6 min |
| older-5-gentle | 0 · +1 · 20.5 min | 0 · +1 · 20.5 min | 2 · +1 · 20.5 min | 2 · +1 · 20.5 min · 1 dropped | 14 · +1 · 20.5 min | 6 · +1 · 20.5 min |
| older-5-moderate | 0 · +1 · 29 min | 0 · +1 · 29 min | 2 · +1 · 29.9 min | 6 · +1 · 30.4 min · 1 dropped | 15 · +1 · 29 min | 9 · +1 · 29 min |
| older-5-challenging | 0 · +1 · 43.8 min | 0 · +1 · 43.8 min | 3 · +1 · 43.8 min | 5 · +1 · 42.1 min · 1 dropped | 14 · +1 · 43.8 min | 11 · +1 · 43.8 min |

Key: **65+** = 65+ default; **Frail** = Frail: no floor, no one-leg stand; **Frail+knee** = Frail, moderately sore knees; **Small** = 65+ in a small room; **NoItems** = 65+ with no chair or other items: ticks only Wall and Doorway; **ChairOnly** = 65+ with only a sturdy chair (and Wall and Doorway).

### Example: what changes in the 4-day Moderate plan

**Shy user, small quiet room:** Walk-jog intervals → Step touch (Cardio and full body); Brisk walk → Step touch (Warm-up).

**Can't get down to the floor:** Push-up → Wall push-up (Push); Plank → Incline plank (Push); Superman hold → Standing hip hinge (good morning) (Pull and core); Lying leg raise → Incline plank (Pull and core); Push-up → Incline push-up (Cardio and full body); Bird dog → Standing bird dog (Cardio and full body).

**Pregnant, after the first trimester:** Superman hold → Standing hip hinge (good morning) (Pull and core); Lying leg raise → Incline plank (Pull and core); Bird dog → Standing bird dog (Cardio and full body).

**Knee injury (Part A):** Bodyweight squat → Glute bridge (Legs); Reverse lunge → Standing hip extension (Legs); Step-up → Standing hip hinge (good morning) (Legs); Walk-jog intervals → Seated march (Cardio and full body); Bodyweight squat → Glute bridge (Cardio and full body); Bird dog → Standing bird dog (Cardio and full body); Brisk walk → Seated march (Warm-up); Standing quad stretch → Seated hamstring stretch (Cool-down).

**Shoulder injury (Part A):** Plank → Seated knee lift (Push); Superman hold → Standing hip hinge (good morning) (Pull and core); Bird dog → Seated knee lift (Cardio and full body); Arm swings → March in place (Warm-up); Doorway chest stretch → Seated torso twist (Cool-down). coverage check adds Standing hip hinge (good morning) (Cardio and full body); Sit to stand (chair squat) (fallback) (Push); Seated heel raise (fallback) (Push); Sit to stand (chair squat) (fallback) (Pull and core). dropped: Push-up (Push), Incline push-up (Push), Backpack overhead press (Push), Backpack row (Pull and core), Wall angel (Pull and core), Backpack curl (Pull and core), Push-up (Cardio and full body), Backpack row (Cardio and full body).

**No household items: ticks only Wall and Doorway:** Incline push-up → Wall push-up (Push); Backpack overhead press → Wall angel (Push); Step-up → Wall sit (Legs); Backpack row → Reverse snow angel (Pull and core); Backpack curl → Close-grip wall push-up (Pull and core); Backpack row → Wall angel (Cardio and full body).

**Pregnant, in a small quiet room:** Superman hold → Standing hip hinge (good morning) (Pull and core); Lying leg raise → Incline plank (Pull and core); Walk-jog intervals → Step touch (Cardio and full body); Bird dog → Standing bird dog (Cardio and full body); Brisk walk → Step touch (Warm-up).

## 4. Trimming to the minutes the user picks

Each plan cut down to each answer to "How long per session?". Cuts happen in this order, rechecking after each one: extra sets above 2; cardio down to half (at least 5 min); sets down to 1; an exercise the weekly muscle-group check doesn't need; cardio down to 3 min; shorter sets (2 fewer reps or 5 s off a hold, never below 6 reps or 15 s). Balance exercises are never dropped. At 10 minutes the session runs as a circuit with a 1-minute warm-up and cool-down.

Each cell: whether every session now fits · what was cut · muscle groups still on 2+ days. "–" = the plan already fits.

| Plan | 10 min | 20 min | 30 min | 45 min |
| --- | --- | --- | --- | --- |
| std-4-gentle | fits · circuit, −5 min cardio · 9/9 | – | – | – |
| std-4-moderate | fits · circuit, −12 sets, −12 min cardio, 3 shorter sets · 9/9 | fits · −7 sets, −8 min cardio · 9/9 | – | – |
| std-4-challenging | fits · circuit, −32 sets, −17 min cardio, 9 shorter sets · 9/9 | fits · −29 sets, −13 min cardio · 9/9 | fits · −11 sets, −10 min cardio · 9/9 | – |
| std-5-gentle | fits · circuit, −2 sets, −6 min cardio, −2 exercises · 9/9 | – | – | – |
| std-5-moderate | fits · circuit, −15 sets, −21 min cardio, −3 exercises · 9/9 | fits · −8 sets, −16 min cardio · 9/9 | – | – |
| std-5-challenging | fits · circuit, −37 sets, −36 min cardio, −3 exercises · 9/9 | fits · −34 sets, −25 min cardio, −3 exercises · 9/9 | fits · −13 sets, −21 min cardio · 9/9 | – |
| std-3-gentle | fits · circuit, −2 sets, −4 min cardio, −1 exercises · 9/9 | – | – | – |
| std-3-moderate | fits · circuit, −12 sets, −11 min cardio, −1 exercises · 9/9 | fits · −9 sets, −7 min cardio · 9/9 | – | – |
| std-3-challenging | fits · circuit, −25 sets, −17 min cardio, −1 exercises · 9/9 | fits · −21 sets, −11 min cardio, −1 exercises · 9/9 | fits · −9 sets, −10 min cardio · 9/9 | – |
| std-2-gentle | fits · circuit, −3 sets · 9/9 | – | – | – |
| std-2-moderate | fits · circuit, −13 sets, −2 min cardio · 9/9 | fits · −10 sets · 9/9 | – | – |
| std-2-challenging | fits · circuit, −28 sets, −2 min cardio, 7 shorter sets · 9/9 | fits · −24 sets · 9/9 | fits · −15 sets · 9/9 | – |
| older-3-gentle | fits · circuit, −6 sets, −2 min cardio, −2 exercises · 9/9 | – | – | – |
| older-3-moderate | fits · circuit, −15 sets, −9 min cardio, −2 exercises · 9/9 | fits · −10 sets, −6 min cardio · 9/9 | – | – |
| older-3-challenging | fits · circuit, −32 sets, −12 min cardio, −2 exercises · 9/9 | fits · −28 sets, −8 min cardio, −1 exercises · 9/9 | fits · −13 sets, −8 min cardio · 9/9 | – |
| older-2-gentle | fits · circuit, −1 sets · 9/9 | – | – | – |
| older-2-moderate | fits · circuit, −14 sets · 9/9 | fits · −9 sets · 9/9 | – | – |
| older-2-challenging | fits · circuit, −27 sets · 9/9 | fits · −23 sets · 9/9 | fits · −12 sets · 9/9 | – |
| older-4-gentle | fits · circuit, −8 sets, −4 exercises · 9/9 | – | – | – |
| older-4-moderate | fits · circuit, −21 sets, −10 min cardio, −5 exercises · 9/9 | fits · −16 sets, −6 min cardio · 9/9 | – | – |
| older-4-challenging | fits · circuit, −44 sets, −13 min cardio, −5 exercises, 5 shorter sets · 9/9 | fits · −40 sets, −8 min cardio, −1 exercises · 9/9 | fits · −20 sets, −8 min cardio · 9/9 | – |
| older-5-gentle | fits · circuit, −9 sets, −3 min cardio, −4 exercises · 9/9 | – | – | – |
| older-5-moderate | fits · circuit, −24 sets, −17 min cardio, −5 exercises, 5 shorter sets · 9/9 | fits · −16 sets, −12 min cardio · 9/9 | – | – |
| older-5-challenging | fits · circuit, −47 sets, −24 min cardio, −5 exercises, 8 shorter sets · 9/9 | fits · −42 sets, −16 min cardio, −1 exercises · 9/9 | fits · −20 sets, −9 min cardio · 9/9 | – |

### Example: the 4-day Moderate plan cut to 20 and 10 minutes

**20 minutes:** longest session 19.2 min. Dropped: nothing. Sets cut: 7. Cardio cut: 8 min.
- Push: Push-up 2 × max; Incline push-up 2 × 8; Backpack overhead press 3 × 10; Plank 3 × 40 s
- Legs: Bodyweight squat 2 × 15; Reverse lunge 2 × 10 each side; Step-up 2 × 10 each side; Calf raise 2 × 20
- Pull and core: Backpack row 2 × 10; Superman hold 2 × 20 s; Lying leg raise 3 × 10; Wall angel 2 × 10; Backpack curl 2 × 10
- Cardio and full body: Walk-jog intervals 7 min; Bodyweight squat 1 × 15; Push-up 1 × max; Backpack row 1 × 12; Bird dog 1 × 8 each side; Calf raise 1 × 20

**10 minutes:** longest session 9.9 min. Dropped: nothing. Sets cut: 12. Cardio cut: 12 min.
- Push: Push-up 2 × max; Incline push-up 2 × 8; Backpack overhead press 2 × 10; Plank 2 × 40 s
- Legs: Bodyweight squat 1 × 15; Reverse lunge 1 × 10 each side; Step-up 2 × 10 each side; Calf raise 2 × 20
- Pull and core: Backpack row 2 × 10; Superman hold 2 × 20 s; Lying leg raise 2 × 10; Wall angel 2 × 10; Backpack curl 2 × 10
- Cardio and full body: Walk-jog intervals 3 min; Bodyweight squat 1 × 9; Push-up 1 × max; Backpack row 1 × 12; Bird dog 1 × 8 each side; Calf raise 1 × 20

## 5. Your plan compared with the 4-day Moderate template

Your plan trains 6 of 9 muscle groups on 2 or more days. Short: calves and shins, lower back, upper back.

| Day | Kept from your plan | Added | Why it was added |
| --- | --- | --- | --- |
| Push | Push-up 3 × max; Incline push-up 3 × 8; Plank 3 × 40 s | Backpack overhead press 3 × 10 | Backpack overhead press: shoulders as a main mover (agreed fix) |
| Legs | Bodyweight squat 3 × 15; Reverse lunge 3 × 10 each side; Step-up 3 × 10 each side; Calf raise 2 × 20 | – | – |
| Pull and core | Backpack row 3 × 10; Superman hold 3 × 20 s; Lying leg raise 3 × 10 | Wall angel 2 × 10; Backpack curl 2 × 10 | Wall angel: fills upper back; Backpack curl: not needed for coverage |
| Cardio and full body | Walk-jog intervals 15 min; Bodyweight squat 1 × 15; Push-up 1 × max | Backpack row 1 × 12; Bird dog 1 × 8 each side; Calf raise 1 × 20 | Backpack row: fills upper back; Bird dog: fills lower back; Calf raise: fills calves and shins |

