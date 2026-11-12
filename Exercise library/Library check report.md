# Library Check Report

Library version 0.1-approved · 58 exercises · made by `library_tools.py check`

## 1. Tag problems

None. Every exercise has valid tags.

## 2. Cross-check with free-exercise-db

All 17 linked ids exist in the dataset (11 same exercise, 6 similar). 41 exercises have no match there.

## 3. Coverage by user type

Strength exercises whose main area is each muscle group, after that user's filters. Under 3 is thin; 0 is a gap.

| Area | Adult | Shy | NoFloor | 65+ | Frail | Frail+knee | Preg | Shoulder | NoItems | 65+NoChair | NothingTicked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chest | 4 | 4 | 2 thin | 4 | 2 thin | 2 thin | 4 | **0 gap** | 3 | 3 | 2 thin |
| shoulders | 5 | 5 | 4 | 5 | 4 | 4 | 4 | **0 gap** | 3 | 3 | 2 thin |
| upper back | 5 | 5 | 4 | 4 | 4 | 4 | 4 | **0 gap** | 3 | 2 thin | 2 thin |
| lower back | 4 | 4 | 2 thin | 2 thin | 2 thin | 2 thin | 2 thin | 1 thin | 4 | 2 thin | 4 |
| arms and elbows | 5 | 5 | 5 | 5 | 5 | 5 | 5 | **0 gap** | 1 thin | 1 thin | **0 gap** |
| core | 7 | 7 | 3 | 6 | 3 | 3 | 4 | 2 thin | 5 | 4 | 5 |
| glutes | 5 | 5 | 3 | 5 | 3 | 3 | 3 | 5 | 5 | 5 | 5 |
| thighs | 6 | 6 | 6 | 6 | 6 | 1 thin | 6 | 6 | 3 | 3 | 2 thin |
| calves and shins | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 |
| Warm-up options | 10 | 8 | 10 | 10 | 10 | 10 | 10 | 7 | 8 | 8 | 7 |
| Cardio options | 6 | 4 | 6 | 5 | 5 | 5 | 6 | 5 | 5 | 4 | 5 |
| Balance options | 4 | 2 thin | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| Cool-down options | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 | 3 | 3 | 1 thin |
| Sample plan kept (of 12) | 12 | 11 | 8 | 10 | 7 | 4 | 10 | 6 | 8 | 6 | 8 |
| Allowed only with support | 0 | 0 | 0 | 14 | 14 | 12 | 14 | 0 | 0 | 13 | 0 |
| Allowed in total (of 58) | 58 | 54 | 46 | 54 | 45 | 40 | 50 | 32 | 40 | 36 | 34 |

Column key: **Adult** = Healthy adult, no limits; **Shy** = Shy user in a small, quiet room; **NoFloor** = Can't get down to the floor (any age); **65+** = 65+ default; **Frail** = Frail 82-year-old: no floor, no one-leg stand; **Frail+knee** = Frail 82-year-old with moderately sore knees; **Preg** = Pregnant, second trimester; **Shoulder** = Adult with shoulder pain; **NoItems** = No household items: ticks only Wall and Doorway; **65+NoChair** = 65+ with no sturdy chair or other items: ticks only Wall and Doorway; **NothingTicked** = Ticked nothing at all, not even a wall or doorway.

How to read it:

- These counts are what the safety filters allow. The user's level then picks the easier or harder version in each family, so a frail user gets the rank-1 versions, not chair dips.
- A gap under pain is expected. Every exercise that uses that area is removed, and the check-in's fallback rule fills the session from other areas.

## 4. What to add next

Areas that are thin or empty, and for whom. New exercises here fix the most users at once.

| Area | Thin or empty for |
| --- | --- |
| chest | NoFloor, Frail, Frail+knee, Shoulder, NothingTicked |
| shoulders | Shoulder, NothingTicked |
| upper back | Shoulder, 65+NoChair, NothingTicked |
| lower back | NoFloor, 65+, Frail, Frail+knee, Preg, Shoulder, 65+NoChair |
| arms and elbows | Shoulder, NoItems, 65+NoChair, NothingTicked |
| core | Shoulder |
| thighs | Frail+knee, NothingTicked |

## 5. All exercises and their tags

| Exercise | Main areas | Position | Floor | Balance (supported) | Impact | Noise | Space | Equipment |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| March in place | hips | standing | no | low | low | quiet | small | none |
| Seated march | hips | seated | no | low | low | quiet | small | sturdy chair |
| Step touch | hips, thighs | standing | no | low | low | quiet | small | none |
| Shadow boxing | shoulders | standing | no | low | low | quiet | small | none |
| Brisk walk | thighs, calves and shins | standing | no | low | low | quiet | outdoor | none |
| Walk-jog intervals | thighs, calves and shins | standing | no | low | high | some | outdoor | none |
| Arm swings | shoulders | standing | no | low | low | quiet | small | none |
| Leg swings | hips | standing | no | medium (low) | low | quiet | small | none |
| Wall push-up | chest | standing | no | low | low | quiet | small | wall |
| Incline push-up | chest | inclined | no | low | low | quiet | small | table or counter |
| Knee push-up | chest | plank | yes | low | low | quiet | small | none |
| Push-up | chest | plank | yes | low | low | quiet | small | none |
| Pike push-up | shoulders | plank | yes | low | low | quiet | small | none |
| Chair dip | arms and elbows | seated | no | low | low | quiet | small | sturdy chair |
| Wall angel | upper back, shoulders | standing | no | low | low | quiet | small | wall |
| Backpack row | upper back | standing | no | low | low | quiet | small | backpack |
| Reverse snow angel | upper back | face down | yes | low | low | quiet | small | none |
| Backpack curl | arms and elbows | standing | no | low | low | quiet | small | backpack or bottles |
| Superman hold | lower back | face down | yes | low | low | quiet | small | none |
| Sit to stand (chair squat) | thighs | standing | no | low | low | quiet | small | sturdy chair |
| Bodyweight squat | thighs | standing | no | low | low | quiet | small | none |
| Reverse lunge | thighs | standing | no | medium (low) | low | quiet | small | none |
| Step-up | thighs | standing | no | medium (low) | low | quiet | small | stable step |
| Glute bridge | glutes | on back | yes | low | low | quiet | small | none |
| Standing hip extension | glutes | standing | no | medium (low) | low | quiet | small | none |
| Side-lying leg lift | hips | side lying | yes | low | low | quiet | small | none |
| Seated heel raise | calves and shins | seated | no | low | low | quiet | small | sturdy chair |
| Calf raise | calves and shins | standing | no | medium (low) | low | quiet | small | none |
| Incline plank | core | inclined | no | low | low | quiet | small | table or counter |
| Plank | core | plank | yes | low | low | quiet | small | none |
| Dead bug | core | on back | yes | low | low | quiet | small | none |
| Lying leg raise | core | on back | yes | low | low | quiet | small | none |
| Bird dog | core, lower back | all fours | yes | medium | low | quiet | small | none |
| Seated torso twist | core | seated | no | low | low | quiet | small | sturdy chair |
| Heel-to-toe stance | ankles and feet | standing | no | medium (low) | low | quiet | small | none |
| One-leg stand | ankles and feet | standing | no | medium (low) | low | quiet | small | none |
| Wall calf stretch | calves and shins | standing | no | low | low | quiet | small | wall |
| Seated hamstring stretch | thighs | seated | no | low | low | quiet | small | sturdy chair |
| Doorway chest stretch | chest | standing | no | low | low | quiet | small | doorway |
| Standing quad stretch | thighs | standing | no | medium (low) | low | quiet | small | none |
| Backpack overhead press | shoulders | standing | no | low | low | quiet | small | backpack or bottles |
| Bottle side raise | shoulders | standing | no | low | low | quiet | small | backpack or bottles |
| Close-grip incline push-up | arms and elbows | inclined | no | low | low | quiet | small | table or counter |
| Overhead triceps extension | arms and elbows | standing | no | low | low | quiet | small | backpack or bottles |
| Bent-over reverse fly | upper back | standing | no | low | low | quiet | small | backpack or bottles |
| Standing hip hinge (good morning) | lower back, glutes | standing | no | low | low | quiet | small | none |
| Standing bird dog | core, lower back | standing | no | medium (low) | low | quiet | small | none |
| Seated knee lift | core | seated | no | low | low | quiet | small | sturdy chair |
| Single-leg glute bridge | glutes | on back | yes | low | low | quiet | small | none |
| Standing side leg raise | glutes, hips | standing | no | medium (low) | low | quiet | small | none |
| Seated knee extension | thighs | seated | no | low | low | quiet | small | sturdy chair |
| Toe raise | calves and shins | standing | no | medium (low) | low | quiet | small | none |
| Heel-to-toe walk | ankles and feet | standing | no | medium (low) | low | quiet | room | none |
| Close-grip wall push-up | arms and elbows | standing | no | low | low | quiet | small | wall |
| Standing Y-T-W raise | shoulders, upper back | standing | no | low | low | quiet | small | none |
| Wall sit | thighs | standing | no | low | low | quiet | small | wall |
| Single-leg calf raise | calves and shins | standing | no | medium (low) | low | quiet | small | none |
| Sideways walk | hips | standing | no | medium (low) | low | quiet | room | none |
