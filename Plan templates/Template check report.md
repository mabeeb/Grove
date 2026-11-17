# Template Check Report

Version 0.2-draft · 24 plans · made by `template_tools.py`

## 1. Template problems

None. Every exercise exists, has the right role and dose, and fits its day.

## 2. Each plan at a glance

**Muscle groups** counts the groups trained on 2 or more days (a group counts on a day when an exercise uses it as a main area or a heavy helper). WHO asks for all major muscle groups on 2 or more days. **Minutes** is the range across the plan's sessions, against the level's target. **Cardio** is planned minutes per week, against WHO's 150 for adults.

| Plan | Muscle groups (of 9) | Short groups | Minutes | Target | Cardio min/week | Balance days |
| --- | --- | --- | --- | --- | --- | --- |
| std-4-gentle | 5 | shoulders, lower back, arms and elbows, calves and shins | 11.5–14.8 | 10–20 | 10 | 0 |
| std-4-moderate | 9 | none | 22–27.2 | 20–30 | 19 | 0 |
| std-4-challenging | 9 | none | 31.6–43.5 | 30–45 | 24 | 0 |
| std-5-gentle | 6 | lower back, arms and elbows, calves and shins | 11.5–16 | 10–20 | 17 | 0 |
| std-5-moderate | 9 | none | 22–29.1 | 20–30 | 35 | 0 |
| std-5-challenging | 9 | none | 31.6–44.5 | 30–45 | 50 | 0 |
| std-3-gentle | 5 | shoulders, lower back, arms and elbows, calves and shins | 13.6–14.8 | 10–20 | 9 | 0 |
| std-3-moderate | 9 | none | 27–27.6 | 20–30 | 18 | 0 |
| std-3-challenging | 9 | none | 33.2–42 | 30–45 | 23 | 0 |
| std-2-gentle | 4 | shoulders, lower back, arms and elbows, core, calves and shins | 14.1–14.1 | 10–20 | 2 | 0 |
| std-2-moderate | 9 | none | 25.5–29.7 | 20–30 | 7 | 0 |
| std-2-challenging | 9 | none | 43.3–44.1 | 30–45 | 7 | 0 |
| older-3-gentle | 4 | shoulders, lower back, arms and elbows, core, calves and shins | 15.3–16.6 | 10–20 | 8 | 3 |
| older-3-moderate | 9 | none | 25–28.9 | 20–30 | 15 | 3 |
| older-3-challenging | 9 | none | 38.6–42.1 | 30–45 | 18 | 3 |
| older-2-gentle | 5 | shoulders, upper back, arms and elbows, calves and shins | 12.6–13.2 (+ short balance routine 7.9) | 10–20 | 3 | 3 |
| older-2-moderate | 9 | none | 25.8–26.7 (+ short balance routine 10.6) | 20–30 | 3 | 3 |
| older-2-challenging | 9 | none | 38.1–43 (+ short balance routine 10.6) | 30–45 | 3 | 3 |
| older-4-gentle | 6 | shoulders, lower back, arms and elbows | 15.3–16.6 | 10–20 | 9 | 4 |
| older-4-moderate | 9 | none | 25–29 | 20–30 | 21 | 4 |
| older-4-challenging | 9 | none | 38.6–43.8 | 30–45 | 24 | 4 |
| older-5-gentle | 7 | lower back, arms and elbows | 15.3–16.6 | 10–20 | 16 | 5 |
| older-5-moderate | 9 | none | 25–29 | 20–30 | 34 | 5 |
| older-5-challenging | 9 | none | 32.7–43.8 | 30–45 | 40 | 5 |

### Issues found

- std-4-gentle: muscle groups on fewer than 2 days: shoulders, lower back, arms and elbows, calves and shins
- std-5-gentle: muscle groups on fewer than 2 days: lower back, arms and elbows, calves and shins
- std-3-gentle: muscle groups on fewer than 2 days: shoulders, lower back, arms and elbows, calves and shins
- std-2-gentle: muscle groups on fewer than 2 days: shoulders, lower back, arms and elbows, core, calves and shins
- older-3-gentle: muscle groups on fewer than 2 days: shoulders, lower back, arms and elbows, core, calves and shins
- older-2-gentle: muscle groups on fewer than 2 days: shoulders, upper back, arms and elbows, calves and shins
- older-4-gentle: muscle groups on fewer than 2 days: shoulders, lower back, arms and elbows
- older-5-gentle: muscle groups on fewer than 2 days: lower back, arms and elbows

Cardio below 150 minutes is expected at the start: WHO advises starting small and building up. Casual walks on other days and the aerobic ramp in the Plan engine rules close the gap over time.

## 3. Swap test

Each plan run through the safety filters for common user types, the way the plan engine would. 

### Standard family

| Plan | Shy | NoFloor | Preg | Knee | Shoulder | NoItems | Preg+Shy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| std-4-gentle | 2 · +3 · 20.8 min | 2 · +3 · 18.9 min | 2 · +3 · 18.9 min | 6 · +3 · 20.8 min · paused by the injury: thighs | 5 · +5 · 17.6 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 6 · +5 · 18.8 min | 4 · +3 · 18.9 min |
| std-4-moderate | 2 · +0 · 27.2 min | 6 · +0 · 27.2 min | 3 · +0 · 27.2 min | 8 · +0 · 27.2 min · paused by the injury: thighs | 5 · +4 · 28.1 min · 8 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 6 · +0 · 27.2 min | 5 · +0 · 27.2 min |
| std-4-challenging | 2 · +0 · 43.5 min | 9 · +0 · 43.5 min | 6 · +0 · 43.5 min | 8 · +0 · 43.5 min · paused by the injury: thighs | 5 · +4 · 42.8 min · 8 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 5 · +0 · 43.5 min | 8 · +0 · 43.5 min |
| std-5-gentle | 3 · +3 · 17.9 min | 2 · +3 · 18 min | 2 · +3 · 18 min | 7 · +3 · 17.9 min · paused by the injury: thighs | 6 · +7 · 19.9 min · 6 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 7 · +5 · 19.2 min | 5 · +3 · 18 min |
| std-5-moderate | 3 · +0 · 29.1 min | 8 · +0 · 29.1 min | 4 · +0 · 29.1 min | 10 · +0 · 29.1 min · paused by the injury: thighs | 7 · +4 · 29.8 min · 9 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 6 · +0 · 29.1 min | 7 · +0 · 29.1 min |
| std-5-challenging | 3 · +0 · 44.5 min | 11 · +0 · 44.5 min | 7 · +0 · 44.5 min | 10 · +0 · 44.5 min · paused by the injury: thighs | 7 · +4 · 44.8 min · 9 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 5 · +0 · 44.5 min | 10 · +0 · 44.5 min |
| std-3-gentle | 2 · +5 · 18.5 min | 2 · +5 · 19.2 min | 2 · +5 · 19.2 min | 6 · +5 · 18.5 min · paused by the injury: thighs | 4 · +5 · 17.6 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 7 · +7 · 21.1 min | 4 · +5 · 19.2 min |
| std-3-moderate | 2 · +0 · 27.6 min | 7 · +1 · 30.1 min | 4 · +0 · 28.5 min | 7 · +0 · 27.6 min · paused by the injury: thighs | 6 · +1 · 25.3 min · 6 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 3 · +0 · 27.6 min | 6 · +0 · 28.5 min |
| std-3-challenging | 2 · +0 · 42 min | 8 · +1 · 42.4 min | 5 · +0 · 42 min | 7 · +0 · 42 min · paused by the injury: thighs | 5 · +1 · 36.4 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 2 · +0 · 42 min | 7 · +0 · 42 min |
| std-2-gentle | 1 · +6 · 22 min | 2 · +6 · 23 min | 2 · +6 · 23 min | 5 · +6 · 22 min · paused by the injury: thighs | 3 · +5 · 17.4 min · 4 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 3 · +7 · 22 min | 3 · +6 · 23 min |
| std-2-moderate | 2 · +0 · 29.7 min | 3 · +1 · 32.2 min | 2 · +0 · 29.7 min | 7 · +0 · 29.7 min · paused by the injury: thighs | 4 · +2 · 24.4 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 4 · +1 · 29.7 min | 4 · +0 · 29.7 min |
| std-2-challenging | 2 · +0 · 44.1 min | 6 · +1 · 48.6 min | 4 · +0 · 44.1 min | 6 · +0 · 44.1 min · paused by the injury: thighs | 4 · +1 · 35.2 min · 5 dropped · paused by the injury: arms and elbows, chest, shoulders, upper back | 2 · +0 · 44.1 min | 6 · +0 · 44.1 min |

Key: **Shy** = Shy user, small quiet room; **NoFloor** = Can't get down to the floor; **Preg** = Pregnant, after the first trimester; **Knee** = Knee injury (Part A); **Shoulder** = Shoulder injury (Part A); **NoItems** = No household items: ticks only Wall and Doorway; **Preg+Shy** = Pregnant, in a small quiet room.

### 65+ family

| Plan | 65+ | Frail | Frail+knee | Small | NoItems | ChairOnly |
| --- | --- | --- | --- | --- | --- | --- |
| older-3-gentle | 0 · +5 · 20.7 min | 0 · +5 · 20.7 min | 2 · +5 · 20.7 min | 1 · +5 · 20.7 min | 8 · +5 · 20.4 min | 2 · +5 · 20.7 min |
| older-3-moderate | 0 · +0 · 28.9 min | 0 · +0 · 28.9 min | 2 · +0 · 29.9 min | 3 · +0 · 30.4 min | 13 · +1 · 28.9 min | 8 · +1 · 28.9 min |
| older-3-challenging | 0 · +0 · 42.1 min | 0 · +0 · 42.1 min | 3 · +0 · 43.3 min | 2 · +0 · 42.1 min | 12 · +1 · 44.6 min | 10 · +1 · 44.6 min |
| older-2-gentle | 0 · +5 · 17.3 min | 0 · +5 · 17.3 min | 2 · +6 · 21 min | 0 · +5 · 17.3 min | 8 · +6 · 20.4 min | 1 · +5 · 17.3 min |
| older-2-moderate | 0 · +1 · 26.7 min | 0 · +1 · 26.7 min | 2 · +2 · 30.8 min | 2 · +1 · 27.3 min | 11 · +3 · 31.8 min | 6 · +2 · 28.3 min |
| older-2-challenging | 0 · +1 · 43 min | 0 · +1 · 43 min | 3 · +2 · 45.9 min | 2 · +1 · 45 min | 10 · +2 · 44.5 min | 7 · +2 · 44.5 min |
| older-4-gentle | 0 · +4 · 18.7 min | 0 · +4 · 18.7 min | 2 · +4 · 18.7 min | 1 · +3 · 18.6 min · 1 dropped | 9 · +4 · 19.5 min | 2 · +4 · 18.7 min |
| older-4-moderate | 0 · +0 · 29 min | 0 · +0 · 29 min | 2 · +0 · 29.9 min | 4 · +0 · 30.4 min · 1 dropped | 15 · +1 · 29 min | 9 · +1 · 29 min |
| older-4-challenging | 0 · +0 · 43.8 min | 0 · +0 · 43.8 min | 3 · +0 · 43.8 min | 3 · +0 · 42.1 min · 1 dropped | 14 · +1 · 44.6 min | 11 · +1 · 44.6 min |
| older-5-gentle | 0 · +4 · 18.7 min | 0 · +4 · 18.7 min | 2 · +4 · 18.7 min | 2 · +3 · 18.5 min · 1 dropped | 9 · +4 · 19.5 min | 2 · +4 · 18.7 min |
| older-5-moderate | 0 · +1 · 29 min | 0 · +1 · 29 min | 2 · +1 · 29.9 min | 6 · +1 · 30.4 min · 1 dropped | 15 · +1 · 29 min | 9 · +1 · 29 min |
| older-5-challenging | 0 · +1 · 43.8 min | 0 · +1 · 43.8 min | 3 · +1 · 43.8 min | 5 · +1 · 42.1 min · 1 dropped | 14 · +1 · 43.8 min | 11 · +1 · 43.8 min |

Key: **65+** = 65+ default; **Frail** = Frail: no floor, no one-leg stand; **Frail+knee** = Frail, moderately sore knees; **Small** = 65+ in a small room; **NoItems** = 65+ with no chair or other items: ticks only Wall and Doorway; **ChairOnly** = 65+ with only a sturdy chair (and Wall and Doorway).

## 4. Trimming to the minutes the user picks

| Plan | 10 min | 20 min | 30 min | 45 min |
| --- | --- | --- | --- | --- |
| std-4-gentle | fits · circuit, −1 min cardio · 5/9 **groups lost** | – | – | – |
| std-4-moderate | fits · circuit, −12 sets, −12 min cardio, 3 shorter sets · 9/9 | fits · −7 sets, −8 min cardio · 9/9 | – | – |
| std-4-challenging | fits · circuit, −32 sets, −17 min cardio, 9 shorter sets · 9/9 | fits · −29 sets, −13 min cardio · 9/9 | fits · −11 sets, −10 min cardio · 9/9 | – |
| std-5-gentle | fits · circuit, −1 sets, −2 min cardio · 6/9 **groups lost** | – | – | – |
| std-5-moderate | fits · circuit, −15 sets, −21 min cardio, −3 exercises · 9/9 | fits · −8 sets, −16 min cardio · 9/9 | – | – |
| std-5-challenging | fits · circuit, −37 sets, −36 min cardio, −3 exercises · 9/9 | fits · −34 sets, −25 min cardio, −3 exercises · 9/9 | fits · −13 sets, −21 min cardio · 9/9 | – |
| std-3-gentle | fits · circuit, −1 min cardio · 5/9 **groups lost** | – | – | – |
| std-3-moderate | fits · circuit, −13 sets, −11 min cardio, −1 exercises · 9/9 | fits · −10 sets, −7 min cardio · 9/9 | – | – |
| std-3-challenging | fits · circuit, −25 sets, −17 min cardio, −1 exercises · 9/9 | fits · −21 sets, −11 min cardio, −1 exercises · 9/9 | fits · −9 sets, −10 min cardio · 9/9 | – |
| std-2-gentle | fits · circuit · 4/9 **groups lost** | – | – | – |
| std-2-moderate | fits · circuit, −14 sets, −2 min cardio · 9/9 | fits · −11 sets · 9/9 | – | – |
| std-2-challenging | fits · circuit, −28 sets, −2 min cardio, 7 shorter sets · 9/9 | fits · −24 sets · 9/9 | fits · −15 sets · 9/9 | – |
| older-3-gentle | fits · circuit, −2 sets, −1 exercises · 4/9 **groups lost** | – | – | – |
| older-3-moderate | fits · circuit, −15 sets, −9 min cardio, −2 exercises · 9/9 | fits · −10 sets, −6 min cardio · 9/9 | – | – |
| older-3-challenging | fits · circuit, −32 sets, −12 min cardio, −2 exercises · 9/9 | fits · −28 sets, −8 min cardio, −1 exercises · 9/9 | fits · −13 sets, −8 min cardio · 9/9 | – |
| older-2-gentle | fits · circuit · 5/9 **groups lost** | – | – | – |
| older-2-moderate | fits · circuit, −14 sets · 9/9 | fits · −9 sets · 9/9 | – | – |
| older-2-challenging | fits · circuit, −27 sets · 9/9 | fits · −23 sets · 9/9 | fits · −12 sets · 9/9 | – |
| older-4-gentle | fits · circuit, −3 sets, −1 exercises · 6/9 **groups lost** | – | – | – |
| older-4-moderate | fits · circuit, −21 sets, −10 min cardio, −5 exercises · 9/9 | fits · −16 sets, −6 min cardio · 9/9 | – | – |
| older-4-challenging | fits · circuit, −44 sets, −13 min cardio, −5 exercises, 5 shorter sets · 9/9 | fits · −40 sets, −8 min cardio, −1 exercises · 9/9 | fits · −20 sets, −8 min cardio · 9/9 | – |
| older-5-gentle | fits · circuit, −4 sets, −1 min cardio, −1 exercises · 7/9 **groups lost** | – | – | – |
| older-5-moderate | fits · circuit, −24 sets, −17 min cardio, −5 exercises, 5 shorter sets · 9/9 | fits · −16 sets, −12 min cardio · 9/9 | – | – |
| older-5-challenging | fits · circuit, −48 sets, −24 min cardio, −5 exercises, 8 shorter sets · 9/9 | fits · −43 sets, −16 min cardio, −1 exercises · 9/9 | fits · −21 sets, −9 min cardio · 9/9 | – |
