# Goal Effect Report (Baseline Before Goal-Shaped Plans)

Workout App 1.0 · run on 2026-11-21 · made by `Decision Model/goal_effect_report.py` · 400 made-up people (seed 2026, `as_of=2026-11-09`)

Read-only baseline measurement before Task 4 (goal-shaped weekly plans). No engine files or templates were modified.

## 1. Variety across 400 made-up people

Uses the exact same 400 synthetic people as `model_test_report.py` (`make_person`, seed 2026).

| Metric | Value |
| --- | --- |
| Made-up people tested | 400 |
| Plans generated | 360 |
| Blocked by safety gates | 40 |
| Different plans (comparing each day's exercise IDs and doses) | 351 |
| Different weeks (also including circuit flag) | 353 |
| Unique plans (held by 1 person only) | 346 |
| People sharing a plan with at least 1 other person | 14 |
| Most people sharing one identical plan | 5 |
| Templates used (of 24) | 20 of 24 |

### Largest groups sharing an identical plan

| People | Template | Goals among those people |
| --- | --- | --- |
| 5 | std-4-gentle | health, health+body_fat, health+strength |
| 3 | std-2-gentle | body_fat, health, strength+shape_area |
| 2 | older-2-gentle | body_fat, body_fat+strength |
| 2 | std-3-gentle | body_fat, strength+body_fat |
| 2 | older-2-gentle | stamina |

### Template usage across the 380 plans

| Template | People |
| --- | --- |
| older-2-challenging | 0 |
| older-2-gentle | 7 |
| older-2-moderate | 6 |
| older-3-challenging | 0 |
| older-3-gentle | 10 |
| older-3-moderate | 9 |
| older-4-challenging | 0 |
| older-4-gentle | 9 |
| older-4-moderate | 6 |
| older-5-challenging | 0 |
| older-5-gentle | 8 |
| older-5-moderate | 8 |
| std-2-challenging | 16 |
| std-2-gentle | 26 |
| std-2-moderate | 20 |
| std-3-challenging | 17 |
| std-3-gentle | 33 |
| std-3-moderate | 20 |
| std-4-challenging | 10 |
| std-4-gentle | 48 |
| std-4-moderate | 24 |
| std-5-challenging | 18 |
| std-5-gentle | 50 |
| std-5-moderate | 15 |

## 2. Goal effect on 5 fixed example people

Each person is run through all 5 single goals (`health`, `strength`, `stamina`, `body_fat`, `stiffness`) plus `shape_area` in `balanced` mode for each of the 6 focus areas (`arms`, `chest`, `core`, `glutes`, `legs`, `upper_body`). Focus-area columns count weekly main-session moves where `tt.is_focus_match` is true.

### 1. Gentle · 3 days · with items

*28-year-old man, lightly active, never trained, 3 days × 30 min, chair & backpack*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 3 | 4 | 7 | 6 | – (distinct) |
| strength | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 6 | 9 | 5 | – (distinct) |
| stamina | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 2 | 9 | 5 | – (distinct) |
| body_fat | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 6 | 9 | 5 | **identical to `strength`** |
| stiffness | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 2 | 9 | 5 | – (distinct) |
| shape_area: arms (balanced) | std-3-gentle | 17 | 27 | 11 | 4 | 2 | 3 | 4 | 7 | 6 | – (distinct) |
| shape_area: chest (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 3 | 4 | 7 | 6 | – (distinct) |
| shape_area: core (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 3 | 4 | 7 | 6 | **identical to `shape_area: chest (balanced)`** |
| shape_area: glutes (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 5 | 8 | 6 | – (distinct) |
| shape_area: legs (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 2 | 4 | 9 | 5 | – (distinct) |
| shape_area: upper_body (balanced) | std-3-gentle | 17 | 27 | 11 | 2 | 2 | 3 | 2 | 4 | 9 | – (distinct) |

Distinct plans for this person: **9 of 11** (0 other goal runs produced a plan identical to `health`).

### 2. Gentle · 5 days · no items

*34-year-old woman, barely active, never trained, 5 days × 30 min, no equipment*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 5 | 3 | 7 | 7 | – (distinct) |
| strength | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 6 | 10 | 7 | – (distinct) |
| stamina | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 2 | 13 | 5 | – (distinct) |
| body_fat | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 3 | 7 | 12 | 5 | – (distinct) |
| stiffness | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 2 | 13 | 5 | – (distinct) |
| shape_area: arms (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 5 | 3 | 7 | 7 | – (distinct) |
| shape_area: chest (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 5 | 4 | 8 | 6 | – (distinct) |
| shape_area: core (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 5 | 3 | 7 | 7 | **identical to `shape_area: arms (balanced)`** |
| shape_area: glutes (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 3 | 5 | 9 | 7 | – (distinct) |
| shape_area: legs (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 2 | 4 | 14 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-5-gentle | 20 | 30 | 21 | 0 | 2 | 4 | 2 | 4 | 12 | – (distinct) |

Distinct plans for this person: **10 of 11** (0 other goal runs produced a plan identical to `health`).

### 3. Moderate · 3 days · with items

*30-year-old man, moderately active, trained on and off, 3 days × 30 min, full home items*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-3-moderate | 16 | 39 | 17 | 3 | 2 | 3 | 4 | 9 | 5 | – (distinct) |
| strength | std-3-moderate | 16 | 39 | 17 | 6 | 6 | 2 | 2 | 5 | 9 | – (distinct) |
| stamina | std-3-moderate | 16 | 39 | 17 | 2 | 2 | 2 | 2 | 9 | 4 | – (distinct) |
| body_fat | std-3-moderate | 16 | 39 | 17 | 5 | 3 | 2 | 3 | 6 | 8 | – (distinct) |
| stiffness | std-3-moderate | 16 | 39 | 17 | 2 | 2 | 2 | 2 | 9 | 4 | – (distinct) |
| shape_area: arms (balanced) | std-3-moderate | 16 | 39 | 17 | 5 | 2 | 3 | 4 | 7 | 5 | – (distinct) |
| shape_area: chest (balanced) | std-3-moderate | 16 | 39 | 17 | 2 | 3 | 3 | 4 | 7 | 5 | – (distinct) |
| shape_area: core (balanced) | std-3-moderate | 16 | 39 | 17 | 2 | 2 | 4 | 4 | 7 | 5 | – (distinct) |
| shape_area: glutes (balanced) | std-3-moderate | 16 | 39 | 18 | 3 | 2 | 2 | 5 | 8 | 5 | – (distinct) |
| shape_area: legs (balanced) | std-3-moderate | 16 | 39 | 17 | 2 | 2 | 2 | 4 | 10 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-3-moderate | 16 | 39 | 17 | 3 | 2 | 3 | 2 | 5 | 9 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### 4. Moderate · 5 days · no items

*27-year-old woman, moderately active, consistent, 5 days × 30 min, no equipment*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-5-moderate | 21 | 47 | 35 | 2 | 2 | 5 | 4 | 11 | 7 | – (distinct) |
| strength | std-5-moderate | 21 | 47 | 35 | 6 | 5 | 3 | 4 | 8 | 11 | – (distinct) |
| stamina | std-5-moderate | 21 | 47 | 35 | 2 | 2 | 3 | 2 | 14 | 5 | – (distinct) |
| body_fat | std-5-moderate | 21 | 47 | 35 | 7 | 5 | 3 | 5 | 10 | 10 | – (distinct) |
| stiffness | std-5-moderate | 21 | 46 | 35 | 2 | 2 | 2 | 2 | 14 | 4 | – (distinct) |
| shape_area: arms (balanced) | std-5-moderate | 21 | 47 | 35 | 4 | 3 | 5 | 4 | 9 | 7 | – (distinct) |
| shape_area: chest (balanced) | std-5-moderate | 21 | 47 | 35 | 3 | 4 | 5 | 4 | 9 | 7 | – (distinct) |
| shape_area: core (balanced) | std-5-moderate | 21 | 47 | 35 | 2 | 2 | 8 | 4 | 9 | 7 | – (distinct) |
| shape_area: glutes (balanced) | std-5-moderate | 21 | 47 | 35 | 2 | 2 | 3 | 6 | 11 | 7 | – (distinct) |
| shape_area: legs (balanced) | std-5-moderate | 21 | 46 | 35 | 2 | 2 | 2 | 5 | 16 | 4 | – (distinct) |
| shape_area: upper_body (balanced) | std-5-moderate | 21 | 47 | 35 | 2 | 2 | 4 | 3 | 5 | 14 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### 5. Challenging · 5 days · with items

*25-year-old man, regularly active, consistent, 5 days × 45 min, full home items*

| Goal / focus | Template | Moves/wk | Sets/wk | Cardio min | Arms | Chest | Core | Glutes | Legs | Upper | Plan comparison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| health | std-5-challenging | 24 | 73 | 43 | 7 | 4 | 5 | 5 | 10 | 11 | – (distinct) |
| strength | std-5-challenging | 24 | 73 | 43 | 8 | 5 | 3 | 6 | 10 | 12 | – (distinct) |
| stamina | std-5-challenging | 24 | 73 | 43 | 5 | 2 | 5 | 4 | 15 | 7 | – (distinct) |
| body_fat | std-5-challenging | 24 | 73 | 43 | 7 | 6 | 6 | 5 | 10 | 12 | – (distinct) |
| stiffness | std-5-challenging | 24 | 72 | 46 | 4 | 2 | 2 | 6 | 16 | 5 | – (distinct) |
| shape_area: arms (balanced) | std-5-challenging | 24 | 73 | 43 | 10 | 5 | 3 | 5 | 10 | 11 | – (distinct) |
| shape_area: chest (balanced) | std-5-challenging | 24 | 73 | 43 | 9 | 9 | 3 | 5 | 10 | 11 | – (distinct) |
| shape_area: core (balanced) | std-5-challenging | 24 | 73 | 43 | 7 | 3 | 6 | 5 | 10 | 11 | – (distinct) |
| shape_area: glutes (balanced) | std-5-challenging | 24 | 73 | 44 | 7 | 3 | 3 | 7 | 12 | 11 | – (distinct) |
| shape_area: legs (balanced) | std-5-challenging | 24 | 73 | 44 | 5 | 2 | 3 | 7 | 19 | 5 | – (distinct) |
| shape_area: upper_body (balanced) | std-5-challenging | 24 | 73 | 43 | 7 | 3 | 5 | 4 | 8 | 14 | – (distinct) |

Distinct plans for this person: **11 of 11** (0 other goal runs produced a plan identical to `health`).

### Summary across the 5 example people

| Example person | Template (every goal) | Distinct plans (of 11) | Identical to `health` (of 10) |
| --- | --- | --- | --- |
| 1. Gentle · 3 days · with items | std-3-gentle | 9 of 11 | 0 of 10 |
| 2. Gentle · 5 days · no items | std-5-gentle | 10 of 11 | 0 of 10 |
| 3. Moderate · 3 days · with items | std-3-moderate | 11 of 11 | 0 of 10 |
| 4. Moderate · 5 days · no items | std-5-moderate | 11 of 11 | 0 of 10 |
| 5. Challenging · 5 days · with items | std-5-challenging | 11 of 11 | 0 of 10 |

