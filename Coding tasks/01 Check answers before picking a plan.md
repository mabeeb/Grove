# Task 01: Check answers before picking a plan

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` (status) and `docs/USER_PROFILE.md`.
>
> **Historical (done 12 Nov 2026).** Kept as a record. The current status is in `docs/BUILD_STATE.md`.

Workout App · written 12 Nov 2026 by Claude, for the AI giving the code and for the review · status: **done (12 Nov 2026)**

## Result (12 Nov 2026)

- **Done:** `validate_answers` and its call in `pick()`, the quit-reasons and fall-last-year fixes, the test-user fixes, and `test_validate_answers.py`.
- **Tests:** 72 plan-template tests and 38 decision-model tests pass. `python plan_picker.py` gives 0 problems and the same plans as before, apart from `older-67`'s 4 expected swaps.
- **Extra, found in review:**
  - `validate_answers` no longer crashes when an answer has the wrong shape (a list where a word is expected); the new test is `TestWrongShapesDontCrash`;
  - wrong answers report `invalid_answers`, not `incomplete_answers`;
  - three more `u["quit_reasons"]` reads were made safe.
- **Later the same day:** `birth_date` was renamed to `date_of_birth` everywhere (decided by the owner), so the "don't rename" notes below are history.
- **Different from this brief, and kept:** the check runs **after** `safety_gate`, not before it. That's safe: the gate can only stop a plan, never make one, and every path to a plan passes the check. A garbled red-flags answer stops at `see_doctor`.

## The problem

`pick()` in `Plan templates/plan_picker.py` crashes when an answer is missing. The v4 checker (`validate_answers`) was lost in the v12 update. Measured on 12 Nov 2026:

| Answer removed | What happens now |
| --- | --- |
| `days` | `KeyError: 'days'` (plan_picker.py:234) |
| `minutes` | `KeyError: 'minutes'` (:257) |
| `quit_reasons` | `KeyError: 'quit_reasons'` (:163) |
| `equipment` | `KeyError: 'equipment'` (:202) |
| `days` = 7 | `KeyError: 'std-7-moderate'` |

Worse, some missing **safety** answers don't crash: they silently count as "No". For example, a missing `red_flags` is treated as "no red flags". Our rule is that **a skipped answer is never a No** (`Design decisions (7 Nov 2026).md`, 8 Nov clarifications).

## What done looks like

`pick()` never raises an exception because of the answers. Instead it returns, with the existing `result()` helper:
- `status="incomplete_answers"`, with `missing=[...]` (sorted answer names) and a plain message, when a required answer is absent or `None`;
- `status="invalid_answers"`, with `invalid=[...]` (sorted answer names) and a plain message, when an answer has the wrong type or a value that isn't allowed.

If both happen, return `incomplete_answers` and include both lists.

## Where the check goes

Add `validate_answers(u, age)` to `plan_picker.py`. It returns `(missing, invalid)`, two sorted lists. Call it in `pick()` in this order:
1. Work out the age (`age_on`, as now).
2. Under 13 → `no_account` as now. It must win even when other answers are missing.
3. **`validate_answers`**: stop here if anything is missing or invalid.
4. `safety_gate` and everything after it, unchanged.

**Leave to `safety_gate` (don't check them in `validate_answers`):** `pregnancy_status`, `pregnancy` and `after_birth`. It already handles them with their own messages.

## The rules

These use the names the code reads today. `Questionnaire.md` is the source for the allowed values. **Don't rename `birth_date`:** whether it should be `date_of_birth` is still an open decision.

**Required for every plan:**

| Answer | Allowed |
| --- | --- |
| `gender` | `male`, `female`, `prefer_not` |
| `red_flags` | a list, empty or containing any of `chest_pain`, `dizziness`, `heart_or_bp`, `doctor_limits` |
| `cleared_by_doctor`, `other_condition`, `sick_today`, `floor_ok`, `one_leg_ok`, `stairs_ok`, `quiet` | `true` or `false` (real booleans, not strings) |
| `injury_areas` | a list, empty or containing any of `neck`, `shoulders`, `upper_back`, `lower_back`, `chest`, `arms_elbows`, `wrists`, `core`, `hips`, `glutes`, `thighs`, `knees`, `calves_shins`, `ankles_feet` |
| `activity` | a key of `ACTIVITY` |
| `tried_before` | a key of `EXPERIENCE` |
| `start_intensity` | a key of `INTENSITY` |
| `goals` | a list of 1 or 2 of `health`, `strength`, `shape_area`, `stamina`, `body_fat`, `stiffness` |
| `where` | `small_indoor`, `indoor_room`, `outside`, `anywhere` |
| `equipment` | a list of any of `sturdy_chair`, `wall`, `table_or_counter`, `doorway`, `stable_step`, `backpack`, `none`; `none` only on its own |
| `days` | an integer (not `True`) in 2, 3, 4 or 5. 1 waits for the 1-day templates, so it's `invalid` for now |
| `minutes` | an integer (not `True`) in 10, 20, 30 or 45 |

**Required only sometimes:**

| Answer | When | Allowed |
| --- | --- | --- |
| `fall_last_year` | age 65 or over | `true` or `false` |
| `quit_reasons` | `tried_before` is `tried_and_stopped` or `on_and_off` (the only times it's asked). If it's present at other times, check its values but don't reject it for being there: `test_time_fit.py` sets it with `tried_before: "consistent"` | a list of any of `too_hard`, `sore_or_hurt`, `boring`, `no_time`, `no_equipment`, `embarrassed`, `lost_motivation`, `too_easy` |
| `focus_area` | `goals` includes `shape_area` | `arms`, `chest`, `core`, `glutes`, `legs` |

**Optional:** checked only when present. They don't change the plan.

| Answer | Allowed |
| --- | --- |
| `sleep_hours` | `<6`, `6-8`, `>8` |
| `sleep_quality` | `poor`, `ok`, `good` |
| `preferred_time` | `morning`, `afternoon`, `evening` |
| `mostly_sitting` | `true` or `false` |

## Two small fixes in the same file

1. **`build_profile` reads `u["fall_last_year"]` for everyone,** but the question is only asked at 65+. Use `u.get("fall_last_year") is True`, so a missing answer under 65 doesn't crash.
2. **`quit_reasons` when it wasn't asked:** wherever the code reads `u["quit_reasons"]`, use `u.get("quit_reasons") or []`, so people who were never asked are treated as having no quit reasons. That's correct, because the question wasn't skipped; it wasn't shown.

## The test users must follow the rules too

Some users in `Plan templates/test_users.json` don't follow these rules. Claude checked all 10 users against them on 12 Nov 2026; these are the only mismatches:

| User | Old value | New value | Why |
| --- | --- | --- | --- |
| `baseline-adult-10m` | `red_flags: false` | `[]` | A list of red flags; empty means none |
| `baseline-adult-10m` | `where: "home"` | `"anywhere"` | Today `home` behaves like `anywhere`, so the plan stays the same |
| `baseline-adult-10m` | `sleep_hours: "7-8"` | `"6-8"` | The allowed bands |
| `baseline-adult-10m` | no `gender` | `"gender": "male"` | Required. Male fits its `pregnancy_status: "no"` (the app sends `no` for men), and the picker doesn't use gender |
| `adult-reference`, `older-67`, `teen-15`, `pregnant-28` | `"bottles"` in `equipment` | remove `"bottles"` | V1 has no bottles (11 Nov 2026) |

**What these fixes change (measured by Claude):**
- Every user keeps the same `status` and `plan_id`.
- Only `older-67`'s exercises change. They have no backpack, so without bottles, 4 moves swap to no-equipment ones:
  - backpack curl and reverse fly → close-grip incline push-up and wall angel (session A);
  - backpack overhead press → Y-T-W raise and close-grip incline push-up (session B);
  - bottle side raise → Y-T-W raise (the walk day).

  That's the correct V1 result.
- Everyone else's exercises and doses are identical.

If you find any other mismatch, stop and ask the owner; don't guess.

## Tests to add

Add a new file, `Plan templates/test_validate_answers.py` (`unittest`, standard library only, like the other test files). Take a valid user from `test_users.json` and change one thing at a time:

1. Removing each required answer gives `incomplete_answers` with that name in `missing`, and no exception.
2. A missing `red_flags` never gives `status="plan"` (a skipped answer is not a No).
3. Wrong values give `invalid_answers` with the name in `invalid`, for at least: `days=7`, `days=True`, `days=1`, `minutes=15`, `where="home"`, `red_flags=False`, `equipment=["none", "backpack"]`, `goals` with 3 items, `goals="health"`, and `cleared_by_doctor="no"`.
4. `shape_area` without `focus_area` gives `incomplete_answers`.
5. Age 65+ without `fall_last_year` gives `incomplete_answers`. Under 65 without it still gets a plan.
6. `tried_before="never"` with no `quit_reasons` still gets a plan.
7. An under-13 user with missing answers still gets `no_account`.
8. **Nothing else changes:** every user in `test_users.json` gets the same `status` and `plan_id` as before this task. Record them before starting (step 1 below). The exercises are the same too, except `older-67`'s 4 swaps listed above.

## How to do it, one step at a time

Give the owner one step, wait for "done" and the result, then the next.

1. **Before anything:** run the tests, and run `python plan_picker.py` in `Plan templates`. Save its output: it's the "before" picture for test 8.
2. **The test users:** the `test_users.json` fixes.
3. **The checker:** `validate_answers` and the two small fixes in `plan_picker.py`. This file is over 400 lines, so don't send the whole file. Send each new or changed block, with the exact line it goes after or replaces, and a few unchanged lines around it so the owner can find the spot.
4. **The tests:** `test_validate_answers.py`, as a complete new file.
5. **Check everything:** all tests in `Plan templates` and `Decision Model` pass, and `python plan_picker.py` gives the same plans as in step 1 (with `older-67`'s 4 expected swaps).
6. **Save:** commit, with the message "Task 01: check answers before picking a plan", and push. Then the owner asks Claude to review.

## Don't

- Don't change how plans are chosen, the safety gate, the templates or the exercise library.
- Don't rename answers (`birth_date` stays).
- Don't touch files other than `plan_picker.py`, `test_users.json` and the new test file. When the task is done, also remove the first "BROKEN" line in `AI_HANDOFF.txt`, and mark this file **done**.
- Don't add libraries: standard library only.
