# Library Check Report

Library version 0.2-approved · 74 exercises · made by `library_tools.py check`

## 1. Tag problems

None. Every exercise has valid tags.

## 2. Cross-check with free-exercise-db

All 17 linked ids exist in the dataset (11 same exercise, 6 similar). 57 exercises have no match there.

## 3. Coverage by user type

Strength exercises whose main area is each muscle group, after that user's filters. Under 3 is thin; 0 is a gap.

| Area | Adult | Shy | NoFloor | 65+ | Frail | Frail+knee | Preg | Shoulder | NoItems | 65+NoChair | NothingTicked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chest | 5 | 5 | 2 thin | 5 | 2 thin | 2 thin | 4 | **0 gap** | 3 | 3 | 2 thin |
| shoulders | 6 | 6 | 4 | 6 | 4 | 4 | 4 | **0 gap** | 3 | 3 | 2 thin |
| upper back | 6 | 6 | 5 | 5 | 5 | 5 | 5 | **0 gap** | 4 | 3 | 2 thin |
| lower back | 5 | 5 | 2 thin | 2 thin | 2 thin | 2 thin | 2 thin | 1 thin | 5 | 2 thin | 5 |
| arms and elbows | 6 | 6 | 5 | 6 | 5 | 5 | 6 | **0 gap** | 2 thin | 2 thin | 1 thin |
| core | 11 | 10 | 3 | 10 | 3 | 3 | 7 | 3 | 9 | 8 | 9 |
| glutes | 7 | 7 | 4 | 6 | 3 | 3 | 3 | 7 | 6 | 5 | 6 |
| thighs | 11 | 10 | 11 | 8 | 8 | 1 thin | 9 | 11 | 5 | 4 | 4 |
| calves and shins | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 3 | 3 |
| Warm-up options | 10 | 8 | 10 | 10 | 10 | 10 | 10 | 7 | 8 | 8 | 7 |
| Cardio options | 6 | 4 | 6 | 5 | 5 | 5 | 6 | 5 | 5 | 4 | 5 |
| Balance options | 4 | 2 thin | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| Cool-down options | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 | 3 | 3 | 1 thin |
| Sample plan kept (of 12) | 12 | 11 | 8 | 10 | 7 | 4 | 10 | 6 | 8 | 6 | 8 |
| Allowed only with support | 0 | 0 | 0 | 15 | 15 | 12 | 15 | 0 | 0 | 14 | 0 |
| Allowed in total (of 74) | 74 | 68 | 53 | 65 | 48 | 41 | 58 | 40 | 50 | 43 | 43 |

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
| upper back | Shoulder, NothingTicked |
| lower back | NoFloor, 65+, Frail, Frail+knee, Preg, Shoulder, 65+NoChair |
| arms and elbows | Shoulder, NoItems, 65+NoChair, NothingTicked |
| thighs | Frail+knee |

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
| Backpack curl | arms and elbows | standing | no | low | low | quiet | small | backpack |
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
| Backpack overhead press | shoulders | standing | no | low | low | quiet | small | backpack |
| Backpack side raise | shoulders | standing | no | low | low | quiet | small | backpack |
| Close-grip incline push-up | arms and elbows | inclined | no | low | low | quiet | small | table or counter |
| Overhead triceps extension | arms and elbows | standing | no | low | low | quiet | small | backpack |
| Bent-over reverse fly | upper back | standing | no | low | low | quiet | small | backpack |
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
| Decline push-up (feet on a chair) | chest | plank | yes | low | low | quiet | small | sturdy chair |
| Close-hands (diamond) push-up | arms and elbows | plank | yes | low | low | quiet | small | none |
| Pike push-up with feet on a chair | shoulders | plank | yes | low | low | quiet | small | sturdy chair |
| Doorway row (lean back) | upper back | standing | no | low | low | quiet | small | doorway |
| Swimmers (alternating superman) | lower back | face down | yes | low | low | quiet | small | none |
| Side lunge | thighs | standing | no | medium (low) | low | quiet | small | none |
| Rear-foot-raised split squat (Bulgarian) | thighs | standing | no | high (medium) | low | quiet | small | sturdy chair |
| Backpack squat (backpack held at the chest) | thighs | standing | no | low | low | quiet | small | backpack |
| Jump squat | thighs | standing | no | low | high | loud | small | none |
| Single-leg sit to stand (chair) | thighs | standing | no | high (medium) | low | quiet | small | sturdy chair |
| Single-leg hip hinge (single-leg deadlift) | glutes | standing | no | high (medium) | low | quiet | small | none |
| Hip thrust (shoulders on a chair) | glutes | on back | yes | low | low | quiet | small | sturdy chair |
| Side plank | core | side lying | yes | low | low | quiet | small | none |
| Hollow hold | core | on back | yes | low | low | quiet | small | none |
| Plank with shoulder taps | core | plank | yes | low | low | quiet | small | none |
| Mountain climbers (steady) | core | plank | yes | low | low | some | small | none |
