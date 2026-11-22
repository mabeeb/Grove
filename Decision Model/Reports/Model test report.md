# Model test report

Workout App 1.0 · run on 2026-11-21 · made by `Decision Model/model_test_report.py` · 400 made-up people, random seed 2026

This report runs the decision model the way the app will: questionnaire answers in, a week's plan out; then the weekly review and the daily check-in. Everything here is synthetic. It shows the software follows the written rules. It is **not** clinical validation or independent verification of professional review. The project owner reports trainer review of the exercise and training content on 21 Nov 2026 and doctor review of specified clinical rules on 17 Nov 2026. All 74 exercises are marked `approved` based on those owner-reported reviews, so plans are built with the release gate on, as the app will. This run uses the v12 picker and the V1 equipment list (no bottles, dumbbells or bands).

## 1. Unit tests

| Suite | Tests | Result |
| --- | --- | --- |
| Plan picker (ages, pregnancy, injuries, template isolation, time fit, warm-ups) | 164 | pass |
| Daily check-in and weekly progression | 74 | pass |

## 2. 400 made-up people through the plan picker

Each person gets random but valid answers: age 13 to 88, gender, pregnancy or after-birth details, red flags, injuries, floor and balance checks, activity, experience, quit reasons, goals, space, equipment, quiet, days, minutes and habits.

| Outcome | People |
| --- | --- |
| plan | 360 |
| time fit review required | 20 |
| see doctor | 18 |
| wait clearance | 2 |

| Check on every plan | Result |
| --- | --- |
| Plans built | 360 |
| Ages among plans | 13–17: 54, 18–64: 243, 65+: 63 |
| Crashes | 0 |
| Exercise not allowed for that person (age, ability, pregnancy, injury, space, noise, equipment) | 0 |
| Session longer than the person's minutes | 0 |
| Muscle group on fewer than 2 days (not explained by an injury) | 0 |
| Same answers give the same plan when run again | 360 of 360 |
| Templates changed by building other people's plans (should be 0) | 0 of 24 |

People without a plan are mostly the safety gates working: red flags without clearance, pregnancy complications, after-birth without clearance. They still get the library and lessons.

## 3. Is every plan personal, or copy and paste?

360 plans came out as **353 different weeks**. A week counts as different if any exercise, dose, day or circuit differs. 348 people have a week nobody else got; 12 share a week with at least one other person.

Sharing a week is expected when two people's answers lead to the same template and no filter changes it (for example two healthy adults who both picked Gentle, 3 days, 20 minutes and have the same items). The largest shared groups:

| People | Template | Minutes | Why they match |
| --- | --- | --- | --- |
| 3 | std-4-gentle | 20, 30 min | same swaps |
| 3 | std-2-gentle | 10 min | same swaps |
| 2 | older-2-gentle | 30 min | same swaps |
| 2 | std-4-gentle | 10 min | same swaps |
| 2 | std-3-gentle | 10 min | same swaps |

### Change one answer, see what happens

One base person (28-year-old man, lightly active, never trained, 3 days × 30 minutes, chair and backpack: template `std-3-moderate`). Each row changes one answer and rebuilds the plan.

| Changed answer | Plan changed? | What changed |
| --- | --- | --- |
| 3 days → 5 days | yes | template std-3-moderate → std-5-moderate; 4 exercises in, 0 out; longest session 35 → 34.5 min |
| 30 minutes → 10 minutes | yes | longest session 35 → 14.7 min |
| Activity light → regular, experience consistent, wants challenging | yes | template std-3-moderate → std-3-challenging; 6 exercises in, 6 out; longest session 35 → 34.5 min |
| Chair and backpack → no items | yes | 0 exercises in, 2 out; longest session 35 → 34 min |
| Needs quiet workouts | yes | 1 exercises in, 1 out |
| Small indoor space | yes | 1 exercises in, 1 out |
| Knee injury | yes | 5 exercises in, 5 out |
| Can't get down to the floor | yes | 3 exercises in, 4 out |
| Age 28 → 70 | yes | template std-3-moderate → older-3-moderate; 7 exercises in, 6 out; longest session 35 → 34.3 min |
| Age 28 → 15 | yes | doses only |
| Woman, 20 weeks pregnant | yes | template std-3-moderate → std-3-gentle; 5 exercises in, 6 out; longest session 35 → 22.4 min |
| Quit before: no time | yes | longest session 35 → 14.7 min |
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
| Gentle | 191 | 7.4 | 4.7 | 0 | 2 | 45 | 100.0 | 13.9 |
| Moderate | 108 | 11.2 | 5.2 | 96 | 3 | 60 | 80.3 | 20.5 |
| Challenging | 61 | 13.3 | 4.5 | 69 | 4 | 60 | 41.8 | 28.9 |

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

Full body A from `std-3-moderate`: Bodyweight squat 3x12; Push-up 3xAMRAP; Standing Y-T-W raise 3x10; Lying leg raise 3x10; Calf raise 2x15.

| Check-in | Result | What changes today | Extra |
| --- | --- | --- | --- |
| Fine, energy 4 | unchanged | nothing changes | – |
| Energy 1 | unchanged | nothing changes | offers "Go lighter today" |
| Mild soreness: arms and elbows | unchanged | nothing changes | – |
| Strong soreness: arms and elbows | adjustment required | Push-up: replace or drop | – |
| Knee pain for 8 days | adjustment required | Bodyweight squat: replace or drop | see a doctor or physiotherapist |
| Unwell | rest recommended | nothing changes | – |
| Something else feels wrong | safety stop | nothing changes | – |

Mild soreness changes nothing here because mild soreness only swaps exercises where that area is the main mover, and none of these work the arms as the main mover. Swapped exercises are marked "replace or drop": the app then picks a reviewed, safe alternative, or shortens the session.

## What this shows, and what it doesn't

- **Shows:** no crashes on 400 varied people; time limits always respected; the same answers give the same plan; different answers give different plans; Gentle has no 'max' sets and each level is clearly harder than the one before; the weekly and daily rules behave as written. It also found the bugs listed above, which the 9 hand-made test users never hit.
- **Doesn't show:** that the exercises, doses and thresholds are right for real bodies. Owner-reported professional content review is not clinical validation; a properly governed real-user pilot is still needed.

