# Gentle Dose Check

Workout App · 12 Nov 2026 · every Gentle strength dose in the plan templates (and the proposed 1-day plans) against the Gentle limits you accepted on 11 Nov · **for your trainer to confirm** (`Decisions and pre-build (11 Nov 2026)/Gentle dose rules (trainer review).md`)

## The limits being checked

| Rule | Reps | Holds |
| --- | --- | --- |
| Starting range | 6 to 10 reps | 10 to 20 seconds |
| Cap, at every step | 12 reps | 30 seconds |
| Sets | at most 3 | at most 3 |
| Step 2 | +2 reps, up to the cap | +10 seconds, up to the cap |
| Step 3 | +1 set on the main exercises, up to 3 sets | the same |

Never "max" (as many as you can) or to failure at Gentle. Balance and cardio moves (heel-to-toe walk, march in place, walk-jog) have their own doses and aren't counted here.

## What changed on 12 Nov 2026

- **Seated heel raise 1×15 → 1×12** in the 65+ Gentle plans: the 2-day plan (sessions A and B, and the short balance routine) and the 3-, 4- and 5-day plans. It was the only Gentle dose over the cap. Changed in `Plan templates/templates.json`; `Templates.md` and the check report were rebuilt.

## Already at the cap

These start at 12 reps, above the 6-to-10 starting range, so Step 2 can't add reps: they hold, and only Step 3's extra set applies. Your trainer can lower the start to 10 so Step 2 adds 2 reps, or keep them as they are.

| Exercise | Gentle dose | Plans |
| --- | --- | --- |
| Calf raise | 1×12 | std-1, std-3, std-4, std-5 |
| Calf raise | 2×12 | std-2, std-3, std-4, std-5 |
| Seated heel raise | 1×12 | older-1, older-2, older-3, older-4, older-5 |

## Still to settle

- **Bottle side raise** is in the 65+ Gentle plans (3, 4 and 5 days), but V1 has no bottles (11 Nov). It's tagged `backpack_or_bottles`, so in V1 it needs a backpack. Ask your trainer to rename it ("Backpack side raise") or swap it for another shoulder move.
- **Doses the picker makes:** swaps, coverage top-ups and the teen "max"-to-reps rule also set doses. For example, at Gentle a sit to stand swapped for a wall sit becomes 30 seconds, which is at the cap, so its Step 2 must hold. The caps have to apply to every dose the code produces, not only to the templates.
- **Your trainer's own caps:** the rule says to use the lower of the product cap and the trainer's cap for each exercise. Add a per-exercise cap to `exercises.json` once your trainer gives them.

## Code changes (yours)

1. `weekly_progression.dose_policy` (or wherever the app applies a step) clamps Gentle doses: reps at most 12, holds at most 30 seconds, sets at most 3, and the lower of these and any per-exercise trainer cap.
2. At the cap, the dose holds; it never wraps around or jumps to a Moderate exercise without a reviewed Moderate version.
3. A step-up never raises both the movement (a "Make it harder" version) and the dose at once.
4. Tests: no Gentle dose over 3 sets, 12 reps or 30 seconds at Step 1, 2 or 3; no "max" at Gentle; swaps and top-ups follow the same caps.

## Every Gentle strength dose

| Exercise | Step 1 | Start | Step 2 | Step 3 | Plans |
| --- | --- | --- | --- | --- | --- |
| Backpack curl | 1×10 | in range | 1×12 | 2×12 | older-2 |
| Backpack curl | 2×8 | in range | 2×10 | 3×10 | older-3, older-4, older-5 |
| Backpack overhead press | 1×10 | in range | 1×12 | 2×12 | older-1, older-2 |
| Backpack overhead press | 2×8 | in range | 2×10 | 3×10 | older-3, older-4, older-5, std-1, std-2, std-3, std-4, std-5 |
| Backpack row | 1×10 | in range | 1×12 | 2×12 | std-3, std-4, std-5 |
| Backpack row | 1×8 | in range | 1×10 | 2×10 | older-3, older-4, older-5 |
| Backpack row | 2×10 | in range | 2×12 | 3×12 | std-3, std-4, std-5 |
| Bent-over reverse fly | 1×10 | in range | 1×12 | 2×12 | older-1, older-2 |
| Bent-over reverse fly | 2×10 | in range | 2×12 | 3×12 | std-2 |
| Bent-over reverse fly | 2×8 | in range | 2×10 | 3×10 | older-3, older-4, older-5 |
| Bird dog | 1×6 | in range | 1×8 | 2×8 | std-3, std-4, std-5 |
| Bird dog | 2×6 | in range | 2×8 | 3×8 | std-2 |
| Bottle side raise | 1×8 | in range | 1×10 | 2×10 | older-3, older-4, older-5 |
| Bottle side raise | 2×8 | in range | 2×10 | 3×10 | older-4, older-5 |
| Calf raise | 1×12 | above the starting range | **1×12** (capped: +0 only) | 2×12 | std-1, std-3, std-4, std-5 |
| Calf raise | 2×12 | above the starting range | **2×12** (capped: +0 only) | 3×12 | std-2, std-3, std-4, std-5 |
| Close-grip incline push-up | 1×8 | in range | 1×10 | 2×10 | std-3, std-4, std-5 |
| Close-grip incline push-up | 2×8 | in range | 2×10 | 3×10 | std-2 |
| Dead bug | 2×6 | in range | 2×8 | 3×8 | std-1, std-3, std-4, std-5 |
| Glute bridge | 2×10 | in range | 2×12 | 3×12 | std-1, std-3 |
| Incline plank | 2×20 s | in range | 2×30 s | 3×30 s | std-3, std-4, std-5 |
| Incline push-up | 2×8 | in range | 2×10 | 3×10 | std-1, std-2, std-3, std-4, std-5 |
| Reverse lunge | 2×6 | in range | 2×8 | 3×8 | std-2, std-3, std-4, std-5 |
| Seated heel raise | 1×12 | above the starting range | **1×12** (capped: +0 only) | 2×12 | older-1, older-2, older-3, older-4, older-5 |
| Seated knee extension | 1×10 | in range | 1×12 | 2×12 | older-2 |
| Seated knee extension | 2×8 | in range | 2×10 | 3×10 | older-3, older-4, older-5 |
| Seated knee lift | 1×8 | in range | 1×10 | 2×10 | older-2, older-4, older-5 |
| Sit to stand (chair squat) | 1×10 | in range | 1×12 | 2×12 | older-2, std-3, std-4, std-5 |
| Sit to stand (chair squat) | 1×8 | in range | 1×10 | 2×10 | older-3, older-4, older-5 |
| Sit to stand (chair squat) | 2×10 | in range | 2×12 | 3×12 | std-1, std-2, std-3, std-4, std-5 |
| Sit to stand (chair squat) | 2×8 | in range | 2×10 | 3×10 | older-1, older-2, older-3, older-4, older-5 |
| Standing Y-T-W raise | 1×8 | in range | 1×10 | 2×10 | older-5 |
| Standing Y-T-W raise | 2×8 | in range | 2×10 | 3×10 | std-5 |
| Standing bird dog | 1×6 | in range | 1×8 | 2×8 | older-1, older-2, older-3, older-4, older-5 |
| Standing bird dog | 2×6 | in range | 2×8 | 3×8 | older-3, older-4, older-5 |
| Standing hip extension | 1×10 | in range | 1×12 | 2×12 | older-3, older-4, older-5 |
| Standing hip hinge (good morning) | 1×10 | in range | 1×12 | 2×12 | older-1, older-2 |
| Standing side leg raise | 1×10 | in range | 1×12 | 2×12 | older-3, older-4, older-5 |
| Superman hold | 2×15 s | in range | 2×25 s | 3×25 s | std-3, std-4, std-5 |
| Toe raise | 1×10 | in range | 1×12 | 2×12 | older-5 |
| Toe raise | 2×10 | in range | 2×12 | 3×12 | older-4, older-5 |
| Wall angel | 1×10 | in range | 1×12 | 2×12 | older-2 |
| Wall angel | 2×8 | in range | 2×10 | 3×10 | older-3, older-4, older-5, std-1, std-2, std-3, std-4, std-5 |
| Wall push-up | 1×10 | in range | 1×12 | 2×12 | older-1, older-2 |
| Wall push-up | 1×8 | in range | 1×10 | 2×10 | older-3, older-4, older-5 |
| Wall push-up | 2×8 | in range | 2×10 | 3×10 | older-3, older-4, older-5 |

46 different exercise-and-dose pairs; none over the cap after the 12 Nov change. `std-1` and `older-1` are the proposed 1-day plans.
