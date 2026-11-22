# Exercise Library Fields

Workout App 1.0 · Draft for trainer and physiotherapist review · 7 Nov 2026, updated 9 Nov 2026 (home equipment and new write-up fields)

Each exercise in `exercises.json` carries two kinds of information:

- **Tags** (this file): the data the plan engine, check-in rules, and age, ability, and pregnancy filters run on. They're set here.
- **Write-ups:** the text people read (steps, mistakes, tips). These are written separately from `Library content outline.md`.

## Tags

| Field | Values | Used by |
| --- | --- | --- |
| `id` | short name, e.g. `push-up` | Everything; write-ups are matched back by id |
| `name` | display name | Library screen |
| `category` | strength, cardio, balance, mobility | Coverage check counts strength only |
| `roles` | warmup, main, cooldown (one or more) | Which part of a session it can fill |
| `group` | warmup, cardio, push, pull, arms, back, squat, lunge, hinge, calf, core, balance, mobility, hips | Replacements and day themes (push day, legs day, and so on) |
| `family`, `rank` | a ladder name and its step (1 = easiest) | Easier and harder versions, level changes |
| `difficulty` | beginner, intermediate, advanced | Template building |
| `primary` | body areas doing most of the work | Check-in rules, coverage check, injury removal |
| `secondary` | body areas that help, each light, medium, or heavy | Check-in rules (mild soreness: primary only; moderate: plus heavy helpers; pain or strong: all) |
| `position` | standing, seated, inclined, plank, kneeling, all_fours, face_down, on_back, side_lying | Pregnancy (no `on_back` after the first trimester), 65+ (no `face_down`) |
| `floor_work` | true or false | Floor ability check |
| `balance` | low, medium, high (done without support) | One-leg check, 65+, pregnancy fall risk |
| `balance_supported` | low or medium when holding a chair or wall; empty if it can't be supported | Lets medium-balance moves stay, done with support |
| `impact` | low or high (jogging, jumping) | 65+, quiet plans |
| `noise` | quiet, some, loud | Quiet plans |
| `space` | small (room to lie down, about 2 × 1 m), room (a few steps each way), outdoor (walking or jogging space) | "Where can you train?" |
| `equipment` | wall, table_or_counter, sturdy_chair, stable_step, backpack, backpack_or_bottles, doorway (empty = nothing) | "What do you have?" |
| `format` | reps, per_side_reps, timed, per_side_timed, intervals | How sets are shown and logged |
| `seated_ok` | true or false | The same move can be done sitting |
| `seated_version` | id of a seated exercise, or empty | 65+ and no-balance swaps |
| `head_below_hips` | true, only on exercises where the head goes below the hips (optional field) | Left out of pregnancy plans in every trimester until the reviewer approves |
| `cautions` | short points the write-up must cover | Safety notes, and the reviewer's checklist |
| `free_exercise_db` | matching id in the downloaded dataset, marked same or similar | Cross-check against an outside source |
| `review` | draft, reviewed | Nothing ships until reviewed |

## Body areas

The same 14 areas as the check-in body picker: neck, shoulders, upper_back, lower_back, chest, arms_elbows, wrists, core, hips, glutes, thighs, knees, calves_shins, ankles_feet.

The **coverage check** uses the 9 muscle areas: chest, shoulders, upper_back, lower_back, arms_elbows, core, glutes, thighs, calves_shins. Joints (neck, wrists, knees, ankles_feet) and hips are tagged so the check-in and injury rules can avoid loading them, but they aren't coverage targets.

## Effort cues (fixed, not written per exercise)

| Exercise type | Cue |
| --- | --- |
| Strength, reps | Stop 2 reps before you couldn't do another one. |
| Strength, timed holds | Stop when your form starts to slip, even before the time is up. |
| Cardio | You should be able to talk in short sentences. |
| Balance | Touch your support as soon as you wobble. |
| Mobility (warm-up, cool-down) | Easy and controlled, in a range that feels comfortable. |

Every exercise also shows: "Stop if anything turns into sharp pain."

The cardio cue (the "talk test") is a common rule of thumb for moderate effort, so the reviewer should confirm it.

## How the filters read the tags

| Profile | Removed | Allowed only with support |
| --- | --- | --- |
| Floor check is No | `floor_work: true` | n/a |
| One-leg check is No | `balance: high` | `balance: medium`, if `balance_supported` is set |
| 65+ default | `face_down`, `impact: high`, `balance: high` | `balance: medium`, if `balance_supported` is set |
| Pregnant, any trimester | `head_below_hips` | n/a |
| Pregnant, after the first trimester | `on_back`, `face_down`, `balance: high` | `balance: medium`, if `balance_supported` is set |
| Quiet plan | `impact: high`, noise other than quiet | n/a |
| Small space | `space` room or outdoor | n/a |
| Injury or pain in an area | any exercise loading that area | n/a |
| Equipment answer | exercises needing an item the user doesn't have | n/a |

Equipment: every item, including a wall and a doorway, must be ticked by the person (since 12 Nov 2026; until then a wall and a doorway were assumed). `backpack_or_bottles` is met by a backpack in V1.

## Added 9 Nov 2026: home equipment

These follow `Home equipment and new features (9 Nov 2026).md`. The original 58 exercises keep their tags; the 16 added on 21 Nov 2026 have the newer fields populated.

**11 Nov 2026:** version 1 has no bottles, dumbbells or resistance bands. So:
- `bottles`, `dumbbells` and `resistance_bands` aren't used yet.
- `backpack_or_bottles` needs the backpack.
- `makeshift` stays empty.
- `load` is `none` or `light_kit` (the backpack).

In the equipment filters below, "weights" means the backpack until home kit returns. Also since 11 Nov:
- all 74 exercises are `approved`, based on the project owner's report of trainer review; the 16 harder records were reportedly reviewed on 21 Nov 2026;
- `wall` and `doorway` are offered as choices, and since 12 Nov the code uses them only when ticked.

### New tags

| Field | Values | Used by |
| --- | --- | --- |
| `equipment` (new values) | `bottles`, `dumbbells`, `resistance_bands` join the list. Gym values (`barbell`, `bench`, `cable`, `machine`, `kettlebell`) wait for 1.1 | "What do you have?" and the follow-ups (bottle size, heaviest dumbbells, band strengths) |
| `load` | `none` (bodyweight only), `light_kit` (bottles, backpack, bands), `weights` (dumbbells) | Load rules by age and pregnancy (spec section 4), the starting-weight check |
| `makeshift` | item ids that can stand in for the listed equipment, for example `dumbbells` → `["bottles", "backpack"]`; empty if no homemade version is safe | "I can make my own weights": the exercise is allowed if the user has the item or said yes to a listed stand-in |
| `load_position` | `standing`, `seated`, `lying`, `overhead`, `none` | 65+: no `lying` with free weights, overhead only with light kit; 75+ or after a fall: `seated` or held support only; pregnancy: no `lying` after the first trimester |
| `variants` | ids of side versions at about the same difficulty (for example wide and close-grip push-ups) | The library's Variations list and the boredom rotation; `family` and `rank` still give the easier-to-harder ladder |
| `release` | `1.0` or `1.1` | Gym exercises stay hidden until 1.1 |
| `animation` | the animation file name, once it exists | Exercise page and workout screen |

### Filters added for equipment

| Profile | Removed | Load cap |
| --- | --- | --- |
| 13 to 17 | `release: 1.1` gym moves without a coach; any max-effort or failure sets | Gentle loads for the first 4 weeks; never fewer than 8 reps a set |
| 65 to 74 | `load: weights` with `load_position: lying`; heavy `overhead` | Dumbbells up to 5 kg until a trainer clears more; 12+ reps |
| 75+, or 65+ after a fall or a failed balance check | `load: weights` unless `load_position: seated`; any loaded `lying` or `overhead` move | Bottles or light bands; 12 to 15 reps |
| Pregnant, level P1 (inactive before, or third trimester) | `load: weights` | Bands and bottles; 12 to 15 reps with 4+ left |
| Pregnant, level P2 (strength-trained before, first or second trimester) | weighted moves the user hasn't done before | Light dumbbells; 10 to 15 reps with 3+ left |
| Item not ticked, no stand-in accepted | exercises needing it | – |

Unknown or skipped answers block the riskier option; they never count as "No".

### Write-up fields

The text people read. `Writing brief.md` says how to write each one; the order there is the order on the exercise page.

| Field | What it holds | Who gets it |
| --- | --- | --- |
| `about` | What it is, in 1 to 2 sentences | every exercise |
| `benefits` | What it does for you: 2 to 3 short points | every exercise |
| `muscles_worked_text` | Main muscles, then helpers, in plain words, using the 14 body areas | every exercise |
| `how_to` | The form steps, numbered | every exercise |
| `breathing` | One line | every exercise |
| `do` | 3 short form cues: what good form looks like | every exercise |
| `common_mistakes` | The don'ts: 3 to 4 mistakes, each with its fix | every exercise |
| `variations` | Every named version in its family and `variants`, easiest first, one line each | every exercise with a family or variants |
| `make_it_easier`, `make_it_harder` | One line each | every exercise |
| `with_support_or_seated` | The supported or seated version | where the tags list one |
| `how_heavy` | Starting weight for this exercise, and how to tell it's too heavy | `load` is `light_kit` or `weights` |
| `make_your_own` | The homemade version, step by step, if `makeshift` lists one | `makeshift` not empty |
| `safety_notes` | Every point in `cautions`, plus the load caps that apply to it | every exercise |
| `if_you_overdo_it` | What overdoing it feels like, and what to do | every exercise |
| `for_beginners`, `for_advanced_users` | 1 to 2 tips each | every exercise |
| `animation_notes` | For the animator, not shown to users: start position, the movement, end position, camera angle, and what must look right | every exercise |

**Equipment pages** are a separate kind of write-up, one per item. In version 1 that's sturdy chair, wall, table or counter, doorway, step or stairs, and backpack; dumbbells, bands and bottles come later. Each page has: `what_it_looks_like`, `sizes`, `how_to_choose`, `make_your_own`, `stay_safe`, and `used_in` (exercise ids).
