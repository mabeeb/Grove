# Goal-Shaped Plan Variants (Trainer Review Sheet)

Version 1.0 ? Review status: `pending_trainer_review` ? made by `template_tools.py` from `goal_variants.json`

In release mode (`release_mode=True`), pending variants are not used and the picker falls back to the normal balanced plan. Enable draft mode (`WORKOUT_APP_DRAFTS=1` or `release_mode=False`) to preview goal-shaped variants.

## 1. Variant Slots (`glutes_legs` for `std-3`)

| Template/design | Session | Slot | Level | Exercise | Dose | Focus area | Review status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `std-3` (`std-3-gentle`) | Full body A | 7 | Gentle | Glute bridge (`glute-bridge`) | 2 × 10 (`2x10`) | glutes, legs | `pending_trainer_review` (exercise: `approved`) |
| `std-3` (`std-3-moderate`) | Full body A | 7 | Moderate | Glute bridge (`glute-bridge`) | 3 × 12 (`3x12`) | glutes, legs | `pending_trainer_review` (exercise: `approved`) |
| `std-3` (`std-3-challenging`) | Full body A | 7 | Challenging | Single-leg glute bridge (`single-leg-glute-bridge`) | 3 × 10 each side (`3x10`) | glutes, legs | `pending_trainer_review` (exercise: `approved`) |
| `std-3` (`std-3-gentle`) | Cardio and full body | 7 | Gentle | Standing side leg raise (`standing-side-leg-raise`) | 1 × 10 each side (`1x10`) | glutes, legs | `pending_trainer_review` (exercise: `approved`) |
| `std-3` (`std-3-moderate`) | Cardio and full body | 7 | Moderate | Standing side leg raise (`standing-side-leg-raise`) | 2 × 10 each side (`2x10`) | glutes, legs | `pending_trainer_review` (exercise: `approved`) |
| `std-3` (`std-3-challenging`) | Cardio and full body | 7 | Challenging | Standing side leg raise (`standing-side-leg-raise`) | 3 × 10 each side (`3x10`) | glutes, legs | `pending_trainer_review` (exercise: `approved`) |

## 2. Standard `std-3` Comparison (Before vs With `glutes_legs` Variant)

| Plan | Variant | Glutes moves/wk | Legs moves/wk | Muscle groups (of 9) | Session minutes (Mon / Wed / Fri) |
| --- | --- | --- | --- | --- | --- |
| `std-3-gentle` | Standard `std-3` | 4 | 6 | 9/9 | 18.5 / 16.4 / 19.1 min |
| `std-3-gentle` | `glutes_legs` draft | 6 | 8 | 9/9 | 20.7 / 16.4 / 20.6 min |
| `std-3-moderate` | Standard `std-3` | 4 | 6 | 9/9 | 25.1 / 27.1 / 27 min |
| `std-3-moderate` | `glutes_legs` draft | 6 | 8 | 9/9 | 29.4 / 27.1 / 30.5 min |
| `std-3-challenging` | Standard `std-3` | 4 | 7 | 9/9 | 37.9 / 33.2 / 42 min |
| `std-3-challenging` | `glutes_legs` draft | 6 | 9 | 9/9 | 43.9 / 33.2 / 48 min |

## 3. 65+ Equivalents (`older-3` and 65+ Safety Filtering)

- **Template design:** `glutes_legs` is currently defined only for `std-3` (`Standard, 3 days a week`). No `older-3` variant records exist yet in `goal_variants.json`.
- **65+ safety behavior if applied:**
  - `Glute bridge` / `Single-leg glute bridge` (`Full body A`, slot 4) are floor exercises (`floor_work: true`). When 65+ / no-floor safety rules run (`apply_profile`), they automatically swap to **Standing hip extension** (`standing-hip-extension`, standing, supported balance, `glutes` primary).
  - `Standing side leg raise` (`Cardio and full body`, slot 7) is already standing (`floor_work: false`), beginner, low-impact, quiet, no-equipment, and allowed for 65+ with chair/wall support (`balance_supported: low`).

