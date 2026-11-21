# Goal Effect Report (Baseline Before Goal-Shaped Plans)

Workout App 1.0 · run on 2026-11-17 · made by `Decision Model/goal_effect_report.py` · 400 made-up people (seed 2026, `as_of=2026-11-09`)

Read-only baseline measurement before Task 4 (goal-shaped weekly plans). No engine files or templates were modified.

## 1. Variety across 400 made-up people

Uses the exact same 400 synthetic people as `model_test_report.py` (`make_person`, seed 2026).

| Metric | Value |
| --- | --- |
| Made-up people tested | 400 |
| Plans generated | 380 |
| Blocked by safety gates | 20 |
| Different plans (comparing each day's exercise IDs and doses) | 360 |
| Different weeks (also including circuit flag) | 361 |
| Unique plans (held by 1 person only) | 344 |
| People sharing a plan with at least 1 other person | 36 |
| Most people sharing one identical plan | 4 |
| Templates used (of 24) | 20 of 24 |

### Largest groups sharing an identical plan

| People | Template | Goals among those people |
| --- | --- | --- |
| 4 | std-4-gentle | health, health+body_fat, health+strength |
| 3 | std-2-gentle | body_fat, health, strength+shape_area |
| 3 | std-3-gentle | body_fat |
| 2 | std-2-gentle | health, health+shape_area |
| 2 | older-2-gentle | body_fat, body_fat+strength |
| 2 | std-4-gentle | stiffness, stiffness+stamina |

### Template usage across the 380 plans

| Template | People |
| --- | --- |
| older-2-challenging | 0 |
| older-2-gentle | 11 |
| older-2-moderate | 2 |
| older-3-challenging | 0 |
| older-3-gentle | 18 |
| older-3-moderate | 1 |
| older-4-challenging | 0 |
| older-4-gentle | 12 |
| older-4-moderate | 3 |
| older-5-challenging | 0 |
| older-5-gentle | 12 |
| older-5-moderate | 4 |
| std-2-challenging | 2 |
| std-2-gentle | 52 |
| std-2-moderate | 14 |
| std-3-challenging | 7 |
| std-3-gentle | 58 |
| std-3-moderate | 14 |
| std-4-challenging | 1 |
| std-4-gentle | 71 |
| std-4-moderate | 15 |
| std-5-challenging | 2 |
| std-5-gentle | 66 |
| std-5-moderate | 15 |

## 2. Goal effect on 5 fixed example people

Each person is run through all 5 single goals (`health`, `strength`, `stamina`, `body_fat`, `stiffness`) plus `shape_area` in `balanced` mode for each of the 6 focus areas (`arms`, `chest`, `core`, `glutes`, `legs`, `upper_body`). Focus-area columns count weekly main-session moves where `tt.is_focus_match` is true.

### 1. Gentle · 3 days · with items

*28-year-old man, lightly active, never trained, 3 days × 30 min, chair & backpack*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 4 | 4 | 7 | 6 | – (distinct) |
| strength | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 7 | 10 | 5 | – (distinct) |
| stamina | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 2 | 9 | 5 | – (distinct) |
| body_fat | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 7 | 10 | 5 | **identical to `strength`** |
| stiffness | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 2 | 9 | 5 | – (distinct) |
| shape_area: arms (balanced) | std-3-gentle | 17 | 27 | 11 | 7 | 2 | 2 | 2 | 5 | 9 | – (distinct) |
| shape_area: chest (balanced) | std-3-gentle | 17 | 27 | 11 | 3 | 6 | 2 | 2 | 5 | 9 | – (distinct) |
| shape_area: core (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 7 | 2 | 5 | 5 | – (distinct) |
| shape_area: glutes (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 7 | 10 | 5 | – (distinct) |
| shape_area: legs (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 5 | 10 | 5 | – (distinct) |
| shape_area: upper_body (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 3 | 2 | 2 | 4 | 10 | – (distinct) |

Distinct plans for this person: **10 of 11** (0 other goal runs produced a plan identical to `health`).

### 2. Gentle · 5 days · no items

*34-year-old woman, barely active, never trained, 5 days × 30 min, no equipment*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 6 | 3 | 7 | 7 | – (distinct) |
| strength | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 8 | 12 | 6 | – (distinct) |
| stamina | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 2 | 13 | 5 | – (distinct) |
| body_fat | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 5 | 7 | 11 | 4 | – (distinct) |
| stiffness | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 2 | 13 | 5 | – (distinct) |
| shape_area: arms (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 5 | 3 | 7 | 7 | – (distinct) |
| shape_area: chest (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 3 | 4 | 4 | 8 | 7 | – (distinct) |
| shape_area: core (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 10 | 2 | 6 | 4 | – (distinct) |
| shape_area: glutes (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 10 | 14 | 4 | – (distinct) |
| shape_area: legs (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 4 | 14 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 3 | 3 | 2 | 4 | 13 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### 3. Moderate · 3 days · with items

*30-year-old man, moderately active, trained on and off, 3 days × 30 min, full home items*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-3-moderate | 16 | 34 | 18 | 3 | 2 | 4 | 4 | 9 | 5 | – (distinct) |
| strength | std-3-moderate | 16 | 34 | 18 | 5 | 3 | 2 | 4 | 7 | 7 | – (distinct) |
| stamina | std-3-moderate | 16 | 34 | 18 | 2 | 2 | 2 | 2 | 9 | 4 | – (distinct) |
| body_fat | std-3-moderate | 16 | 34 | 18 | 5 | 3 | 2 | 4 | 7 | 7 | – (distinct) |
| stiffness | std-3-moderate | 16 | 34 | 18 | 2 | 2 | 2 | 2 | 9 | 4 | – (distinct) |
| shape_area: arms (balanced) | std-3-moderate | 16 | 34 | 18 | 6 | 3 | 2 | 2 | 5 | 8 | – (distinct) |
| shape_area: chest (balanced) | std-3-moderate | 16 | 34 | 18 | 2 | 6 | 2 | 2 | 5 | 8 | – (distinct) |
| shape_area: core (balanced) | std-3-moderate | 16 | 34 | 18 | 2 | 2 | 7 | 2 | 5 | 4 | – (distinct) |
| shape_area: glutes (balanced) | std-3-moderate | 16 | 34 | 18 | 2 | 2 | 2 | 7 | 10 | 4 | – (distinct) |
| shape_area: legs (balanced) | std-3-moderate | 16 | 34 | 18 | 2 | 2 | 2 | 5 | 11 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-3-moderate | 16 | 34 | 18 | 3 | 3 | 2 | 2 | 4 | 9 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### 4. Moderate · 5 days · no items

*27-year-old woman, moderately active, consistent, 5 days × 30 min, no equipment*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-5-moderate | 21 | 42 | 35 | 2 | 2 | 6 | 4 | 11 | 7 | – (distinct) |
| strength | std-5-moderate | 21 | 42 | 35 | 5 | 4 | 2 | 6 | 10 | 9 | – (distinct) |
| stamina | std-5-moderate | 21 | 42 | 35 | 2 | 2 | 2 | 2 | 14 | 5 | – (distinct) |
| body_fat | std-5-moderate | 21 | 42 | 35 | 5 | 4 | 3 | 6 | 11 | 8 | – (distinct) |
| stiffness | std-5-moderate | 21 | 42 | 35 | 2 | 2 | 2 | 2 | 14 | 5 | – (distinct) |
| shape_area: arms (balanced) | std-5-moderate | 21 | 42 | 35 | 6 | 3 | 3 | 4 | 9 | 9 | – (distinct) |
| shape_area: chest (balanced) | std-5-moderate | 21 | 42 | 35 | 3 | 6 | 3 | 4 | 9 | 9 | – (distinct) |
| shape_area: core (balanced) | std-5-moderate | 21 | 42 | 35 | 2 | 2 | 11 | 2 | 7 | 4 | – (distinct) |
| shape_area: glutes (balanced) | std-5-moderate | 21 | 42 | 35 | 2 | 2 | 2 | 11 | 15 | 4 | – (distinct) |
| shape_area: legs (balanced) | std-5-moderate | 21 | 42 | 35 | 2 | 2 | 2 | 6 | 16 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-5-moderate | 21 | 42 | 35 | 2 | 3 | 3 | 3 | 6 | 13 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### 5. Challenging · 5 days · with items

*25-year-old man, regularly active, consistent, 5 days × 45 min, full home items*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-5-challenging | 24 | 67 | 50 | 5 | 4 | 6 | 5 | 12 | 9 | – (distinct) |
| strength | std-5-challenging | 24 | 67 | 50 | 6 | 4 | 2 | 6 | 10 | 12 | – (distinct) |
| stamina | std-5-challenging | 24 | 67 | 50 | 2 | 2 | 2 | 2 | 17 | 5 | – (distinct) |
| body_fat | std-5-challenging | 24 | 67 | 50 | 7 | 6 | 3 | 7 | 12 | 10 | – (distinct) |
| stiffness | std-5-challenging | 24 | 67 | 50 | 2 | 2 | 2 | 2 | 18 | 4 | – (distinct) |
| shape_area: arms (balanced) | std-5-challenging | 24 | 67 | 50 | 11 | 6 | 2 | 5 | 9 | 13 | – (distinct) |
| shape_area: chest (balanced) | std-5-challenging | 24 | 67 | 50 | 6 | 9 | 3 | 5 | 10 | 12 | – (distinct) |
| shape_area: core (balanced) | std-5-challenging | 24 | 67 | 50 | 2 | 2 | 14 | 2 | 7 | 4 | – (distinct) |
| shape_area: glutes (balanced) | std-5-challenging | 24 | 67 | 50 | 5 | 3 | 2 | 11 | 15 | 7 | – (distinct) |
| shape_area: legs (balanced) | std-5-challenging | 24 | 67 | 50 | 2 | 2 | 2 | 6 | 19 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-5-challenging | 24 | 67 | 50 | 5 | 4 | 2 | 4 | 6 | 16 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### Summary across the 5 example people

| Example person | Template (every goal) | Distinct plans (of 11) | Identical to `health` (of 10) |
| --- | --- | --- | --- |
| 1. Gentle · 3 days · with items | std-3-gentle | 10 of 11 | 0 of 10 |
| 2. Gentle · 5 days · no items | std-5-gentle | 11 of 11 | 0 of 10 |
| 3. Moderate · 3 days · with items | std-3-moderate | 11 of 11 | 0 of 10 |
| 4. Moderate · 5 days · no items | std-5-moderate | 11 of 11 | 0 of 10 |
| 5. Challenging · 5 days · with items | std-5-challenging | 11 of 11 | 0 of 10 |

