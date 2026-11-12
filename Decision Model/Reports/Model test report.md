# Model test report

Workout App 1.0 · run on 2026-11-12 · made by `Decision Model/model_test_report.py` · 400 made-up people, random seed 2026

This report runs the decision model the way the app will: questionnaire answers in, a week's plan out; then the weekly review and the daily check-in. Everything here is synthetic. It shows the software follows the written rules. It is **not** clinical validation: a trainer or physiotherapist still has to approve the doses, thresholds and population allowlists. Since 11 Nov all 58 exercises are marked `approved` (your trainer's review, as you reported it), so plans are built with the release gate on, as the app will. This run uses the v12 picker and the V1 equipment list (no bottles, dumbbells or bands).

## 1. Unit tests

| Suite | Tests | Result |
| --- | --- | --- |
| Plan picker (ages, pregnancy, injuries, template isolation, time fit, warm-ups) | 35 | pass |
| Daily check-in and weekly progression | 38 | pass |

## 2. 400 made-up people through the plan picker

Each person gets random but valid answers: age 13 to 88, gender, pregnancy or after-birth details, red flags, injuries, floor and balance checks, activity, experience, quit reasons, goals, space, equipment, quiet, days, minutes and habits.

| Outcome | People |
| --- | --- |
| plan | 367 |
| see doctor | 18 |
| coverage review required | 13 |
| wait clearance | 2 |

| Check on every plan | Result |
| --- | --- |
| Plans built | 367 |
| Ages among plans | 13–17: 60, 18–64: 245, 65+: 62 |
| Crashes | 0 |
| Exercise not allowed for that person (age, ability, pregnancy, injury, space, noise, equipment) | 16 |
| Session longer than the person's minutes | 0 |
| Muscle group on fewer than 2 days (not explained by an injury) | 0 |
| Same answers give the same plan when run again | 367 of 367 |
| Templates changed by building other people's plans (should be 0) | 0 of 24 |

### Problems found

Every failing plan, with the person's injuries. These are real findings for the code, not test noise.

| Person | Age | Template | Injured areas | What failed |
| --- | --- | --- | --- | --- |
| p007 | 30 | std-3-moderate | knees, upper back | not allowed: March in place (warm-up/cool-down) |
| p090 | 15 | std-4-gentle | wrists, hips | not allowed: March in place (warm-up/cool-down) |
| p094 | 41 | std-5-moderate | arms and elbows, hips | not allowed: March in place (warm-up/cool-down) |
| p099 | 52 | std-5-gentle | thighs | not allowed: March in place (warm-up/cool-down) |
| p131 | 29 | std-3-gentle | calves and shins, thighs | not allowed: March in place (warm-up/cool-down), Wall calf stretch (warm-up/cool-down) |
| p191 | 46 | std-2-moderate | hips | not allowed: March in place (warm-up/cool-down) |
| p201 | 55 | std-5-gentle | hips | not allowed: March in place (warm-up/cool-down) |
| p203 | 45 | std-2-gentle | thighs, shoulders | not allowed: March in place (warm-up/cool-down) |
| p210 | 80 | older-3-gentle | thighs, neck | not allowed: March in place (warm-up/cool-down) |
| p226 | 60 | std-5-gentle | hips, glutes | not allowed: March in place (warm-up/cool-down) |
| p279 | 14 | std-3-moderate | knees, lower back | not allowed: March in place (warm-up/cool-down) |
| p286 | 24 | std-2-gentle | knees | not allowed: March in place (warm-up/cool-down) |
| p300 | 83 | older-3-gentle | ankles and feet, arms and elbows | not allowed: March in place (warm-up/cool-down), Wall calf stretch (warm-up/cool-down) |
| p342 | 72 | older-3-gentle | knees, core | not allowed: March in place (warm-up/cool-down) |
| p348 | 85 | older-3-gentle | thighs | not allowed: March in place (warm-up/cool-down) |
| p364 | 14 | std-5-moderate | glutes, ankles and feet | not allowed: March in place (warm-up/cool-down), Wall calf stretch (warm-up/cool-down) |

- **Warm-up and cool-down moves aren't swapped for an injury.** The main exercises are, but a move like March in place (hips, with light knee and ankle work) stays in the warm-up. Every failing plan is a 10-minute session: when a session becomes a short circuit, its 1-minute warm-up and cool-down are rebuilt without the injury filter. Fix in `template_tools.py`: run the same injury filter on every warm-up and cool-down the plan uses, including the circuit ones, and refuse the plan if anything not allowed is left.
- **A muscle group can fall below 2 days after an injury removes many exercises.** If a safe exercise for that group exists, the coverage check should add it; if none exists, the plan should say the group is paused and why. Fix in the coverage step of `template_tools.py`.

People without a plan are mostly the safety gates working: red flags without clearance, pregnancy complications, after-birth without clearance. They still get the library and lessons. **13 people get no plan because of `coverage_review_required`:** after an injury, a muscle group fell below 2 days, and the v12 picker refuses the whole plan instead of adding a safe exercise or pausing that group. Their injured areas are in `results.csv`.

## 3. Is every plan personal, or copy and paste?

367 plans came out as **273 different weeks**. A week counts as different if any exercise, dose, day or circuit differs. 220 people have a week nobody else got; 147 share a week with at least one other person.

Sharing a week is expected when two people's answers lead to the same template and no filter changes it (for example two healthy adults who both picked Gentle, 3 days, 20 minutes and have the same items). The largest shared groups:

| People | Template | Minutes | Why they match |
| --- | --- | --- | --- |
| 7 | std-4-gentle | 20, 30, 45 min | same swaps |
| 6 | std-3-gentle | 20, 30, 45 min | same swaps |
| 6 | std-2-gentle | 20, 30, 45 min | same swaps |
| 6 | std-5-gentle | 30, 45 min | same swaps |
| 5 | std-4-gentle | 20, 30 min | same swaps |

### Change one answer, see what happens

One base person (28-year-old man, lightly active, never trained, 3 days × 30 minutes, chair and backpack: template `std-3-gentle`). Each row changes one answer and rebuilds the plan.

| Changed answer | Plan changed? | What changed |
| --- | --- | --- |
| 3 days → 5 days | yes | template std-3-gentle → std-5-gentle; 1 exercises in, 1 out; longest session 19.8 → 20.4 min |
| 30 minutes → 10 minutes | yes | longest session 19.8 → 9.7 min |
| Activity light → regular, experience consistent, wants challenging | yes | template std-3-gentle → std-3-challenging; 7 exercises in, 8 out; longest session 19.8 → 28.8 min |
| Chair and backpack → no items | yes | 2 exercises in, 3 out; longest session 19.8 → 21.9 min |
| Needs quiet workouts | no | expected: this Gentle plan has no noisy or jumping moves to remove |
| Small indoor space | yes | 1 exercises in, 1 out |
| Knee injury | yes | 3 exercises in, 4 out |
| Can't get down to the floor | yes | 3 exercises in, 4 out |
| Age 28 → 70 | yes | template std-3-gentle → older-3-gentle; 10 exercises in, 7 out; longest session 19.8 → 19.4 min |
| Age 28 → 15 | no | expected: the teen rule only changes 'max' sets, and Gentle has none |
| Woman, 20 weeks pregnant | yes | 4 exercises in, 4 out |
| Quit before: no time | yes | longest session 19.8 → 9.7 min |
| Sleep poor and under 6 hours | no | expected: sleep never changes the plan |

Every "no" is expected. Sleep is meant to change nothing: since 8 Nov it's kept for the person's own history only.

## 4. Is easy really easy?

Numbers for the 24 templates as written, then for the 400 people's finished weeks (after filters and trimming to their minutes). Each level should be clearly harder than the one before.

**Templates as written**

| Level | Weeks | Sets per session | Exercises per session | 'Max' sets | Most sets on one exercise | Longest timed set (s) | Beginner exercises % | Minutes per session |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gentle | 8 | 8.5 | 5.6 | 0 | 2 | 45 | 100.0 | 16.9 |
| Moderate | 8 | 11.4 | 6.0 | 7 | 3 | 60 | 92.5 | 25.6 |
| Challenging | 8 | 16.0 | 6.1 | 8 | 4 | 60 | 86.4 | 38.4 |

**Finished weeks for the made-up people**

| Level | Weeks | Sets per session | Exercises per session | 'Max' sets | Most sets on one exercise | Longest timed set (s) | Beginner exercises % | Minutes per session |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gentle | 288 | 7.5 | 4.9 | 0 | 2 | 45 | 99.9 | 14.1 |
| Moderate | 67 | 8.6 | 5.1 | 72 | 3 | 60 | 90.3 | 17.8 |
| Challenging | 12 | 10.4 | 4.9 | 14 | 4 | 60 | 70.5 | 23.9 |

| Gentle check | Result |
| --- | --- |
| 'Max' (as many as you can) sets in any Gentle week | 0 |
| Most sets on any one exercise in a Gentle week | 2 |
| Longest timed set in any Gentle week | 45 s (Sideways walk) |

For comparison, the 'full body' example you were worried about (2 sets of max push-ups, 5 × 12 sit-ups, 4 sets of plank, 3 × 2-minute Superman holds) would fail all three Gentle checks. Teens never get 'max' sets: they become fixed reps.

## 5. Twelve weeks of weekly reviews

Rules: hold each step for 3 regular weeks; week 4 is easier; a step-up starts in week 5 at the earliest and needs 2 "Too easy" or 3 "Just right"; 2 "Too hard" move down a step at any time; no answer counts nothing.

**A. Always "Just right", from Gentle step 1**

| Week | On | Week type | Answer | Change | Reason | Next week |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Gentle 1 | regular | just_right | none | upshift waits until after week 4 | Gentle 1 |
| 2 | Gentle 1 | regular | just_right | none | upshift waits until after week 4 | Gentle 1 |
| 3 | Gentle 1 | regular | just_right | none | upshift waits until after week 4 | Gentle 1 |
| 4 | Gentle 1 | easier | just_right | up | three just right reviews | Gentle 2 |
| 5 | Gentle 2 | regular | just_right | none | upshift waits until after week 4 | Gentle 2 |
| 6 | Gentle 2 | regular | just_right | none | upshift waits until after week 4 | Gentle 2 |
| 7 | Gentle 2 | regular | just_right | none | upshift waits until after week 4 | Gentle 2 |
| 8 | Gentle 2 | easier | just_right | up | three just right reviews | Gentle 3 |
| 9 | Gentle 3 | regular | just_right | none | upshift waits until after week 4 | Gentle 3 |
| 10 | Gentle 3 | regular | just_right | none | upshift waits until after week 4 | Gentle 3 |
| 11 | Gentle 3 | regular | just_right | none | upshift waits until after week 4 | Gentle 3 |
| 12 | Gentle 3 | easier | just_right | up | three just right reviews | Moderate 1 |

**B. "Too easy" from the first week**

| Week | On | Week type | Answer | Change | Reason | Next week |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Gentle 1 | regular | too_easy | none | upshift waits until after week 4 | Gentle 1 |
| 2 | Gentle 1 | regular | too_easy | none | upshift waits until after week 4 | Gentle 1 |
| 3 | Gentle 1 | regular | too_easy | none | upshift waits until after week 4 | Gentle 1 |
| 4 | Gentle 1 | easier | too_easy | up | two too easy reviews | Gentle 2 |
| 5 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 6 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 7 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 8 | Gentle 2 | easier | too_easy | up | two too easy reviews | Gentle 3 |
| 9 | Gentle 3 | regular | too_easy | none | upshift waits until after week 4 | Gentle 3 |
| 10 | Gentle 3 | regular | too_easy | none | upshift waits until after week 4 | Gentle 3 |

**C. Two "Too hard" during the hold, Moderate step 2**

| Week | On | Week type | Answer | Change | Reason | Next week |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Moderate 2 | regular | just_right | none | upshift waits until after week 4 | Moderate 2 |
| 2 | Moderate 2 | regular | too_hard | none | upshift waits until after week 4 | Moderate 2 |
| 3 | Moderate 2 | regular | too_hard | down | two too hard reviews | Moderate 1 |
| 4 | Moderate 1 | regular | just_right | none | upshift waits until after week 4 | Moderate 1 |

**D. Gentle step 1, two "Too hard", then it gets easy**

| Week | On | Week type | Answer | Change | Reason | Next week |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Gentle 1 | regular | too_hard | none | upshift waits until after week 4 | Gentle 1 |
| 2 | Gentle 1 | regular | too_hard | none | minimum reached | Gentle 1 |
| 3 | Gentle 1 | regular | too_easy | none | upshift waits until after week 4 | Gentle 1 |
| 4 | Gentle 1 | easier | too_easy | up | two too easy reviews | Gentle 2 |
| 5 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 6 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 7 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 8 | Gentle 2 | easier | too_easy | up | two too easy reviews | Gentle 3 |
| 9 | Gentle 3 | regular | too_easy | none | upshift waits until after week 4 | Gentle 3 |
| 10 | Gentle 3 | regular | too_easy | none | upshift waits until after week 4 | Gentle 3 |

**E. No answers some weeks**

| Week | On | Week type | Answer | Change | Reason | Next week |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Gentle 2 | regular | no answer | none | no qualifying review | Gentle 2 |
| 2 | Gentle 2 | regular | too_easy | none | upshift waits until after week 4 | Gentle 2 |
| 3 | Gentle 2 | regular | no answer | none | no qualifying review | Gentle 2 |
| 4 | Gentle 2 | easier | too_easy | up | two too easy reviews | Gentle 3 |
| 5 | Gentle 3 | regular | no answer | none | no qualifying review | Gentle 3 |
| 6 | Gentle 3 | regular | too_easy | none | upshift waits until after week 4 | Gentle 3 |

Story D checks the 9 Nov bug: after two "Too hard" answers at Gentle step 1, later "Too easy" answers can move the person up again. **Fixed** (v12 clears the counts at the minimum).

## 6. Daily check-in on a real plan

Full body A from `std-3-gentle`: Sit to stand (chair squat) 2x10; Wall push-up 2x8; Backpack row 2x10; Wall angel 2x8; Dead bug 2x10; Calf raise 2x12.

| Check-in | Result | What changes today | Extra |
| --- | --- | --- | --- |
| Fine, energy 4 | unchanged | nothing changes | – |
| Energy 1 | unchanged | nothing changes | offers "Go lighter today" |
| Mild soreness: arms and elbows | unchanged | nothing changes | – |
| Strong soreness: arms and elbows | adjustment required | Wall push-up: replace or drop; Backpack row: replace or drop | – |
| Knee pain for 8 days | adjustment required | Sit to stand (chair squat): replace or drop | see a doctor or physiotherapist |
| Unwell | rest recommended | nothing changes | – |
| Something else feels wrong | safety stop | nothing changes | – |

Mild soreness changes nothing here because mild soreness only swaps exercises where that area is the main mover, and none of these work the arms as the main mover. Swapped exercises are marked "replace or drop": the app then picks a reviewed, safe alternative, or shortens the session.

## What this shows, and what it doesn't

- **Shows:** no crashes on 400 varied people; time limits always respected; the same answers give the same plan; different answers give different plans; Gentle has no 'max' sets and each level is clearly harder than the one before; the weekly and daily rules behave as written. It also found the bugs listed above, which the 9 hand-made test users never hit.
- **Doesn't show:** that the exercises, doses and thresholds are right for real bodies. That needs the trainer or physiotherapist review, then a small real-user pilot.

