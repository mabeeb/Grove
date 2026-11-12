# Age and Ability Rules

Workout App 1.0 · Addition to the Daily Check-in & Adjustment Spec and the Plan engine rules · Draft for trainer and physiotherapist review · 7 Nov 2026

Age and ability decide **which exercises** a person is offered, not only how hard the plan is. Full date of birth is used privately for exact age bands. Under 13 cannot create an account or receive a personalized plan. Ages 13–17 can create accounts without a parent-consent gate in the product flow and use teen exercise rules (legal review is still required). Two short ability checks apply at any age. From 65, the plan uses its own seated and supported templates.

## 1. Where each part goes

| Part of this file | Where it goes |
| --- | --- |
| 2. Exercise tags | Spec section 3, "Data each exercise needs" |
| 3. Ability questions | Questionnaire Part B, "Starting level" |
| 4. Filter rules | Plan engine rules (exercise selection), and every check-in swap |
| 5. 65+ templates | Plan engine rules (templates) |
| 6. Library requirements | Exercise library brief |
| 7. Test | Spec section 8, "Test cases before launch" |

## 2. New tags on every exercise

- **position:** standing, seated, face down, or on the back
- **floor_work:** yes if the person has to get down to the floor and back up
- **balance:** low, medium, or high
- **impact:** low or high (already in the spec)
- **support:** can it be done holding a chair or a wall? yes or no
- **supported_version** and **seated_version:** the easier forms, if they exist

Example entry:

- name: Calf raise
- primary_areas: calves
- position: standing · floor_work: no
- balance: medium unsupported, low holding a chair
- impact: low
- supported_version: holding a chair back or a wall
- seated_version: seated heel raises

The "on the back" position also serves the pregnancy rule from the five-user test (WHO advises avoiding lying on the back after the first trimester).

## 3. Two ability questions (everyone, any age)

1. Can you get down to the floor and back up without help? Yes / No
2. Can you stand on one leg for about 10 seconds? Yes / No

These sit beside the fall question already in Part A for 65+: "Have you had a fall in the last year?"

Age alone is a crude filter. A fit 80-year-old exists, and so does a frail 50-year-old, so the ability checks apply to everyone.

## 4. Filter rules (after the safety gate, in this order)

| # | Condition | What the app does |
| --- | --- | --- |
| 1 | Floor check is No (any age) | Remove exercises with floor_work. Use standing or seated versions. |
| 2 | One-leg check is No (any age) | Remove high-balance exercises. Medium-balance ones appear only in their supported version. |
| 3 | Fall in the last year (65+) | Supported versions always. A balance exercise in every session, with a caution note. |
| 4 | Age 65+ (default) | Use the 65+ template family. No face-down floor exercises, no high-balance moves, no jogging or jumping. Supported or seated versions instead. |
| 5 | Age 65+ and explicitly requests standard/harder exercise options | Allow the opt-in only if both ability checks are Yes and the user reports no fall in the last year. Any No or missing answer blocks it. All other safety filters and the 65+ balance requirement remain. This opt-in changes exercise eligibility only, not level or progression. |
| 6 | Any swap (check-in, coverage check, fallback) | Replacements come only from exercises this person is allowed. |

**Prefer a version over removal.** Unsupported calf raises are a balance risk, but holding a chair they're a common older-adult exercise. Remove an exercise only when no supported or seated version exists.

**65+ opt-in is not yet executable.** The eligibility checks are recorded, but the specification does not name which exercise tags the opt-in may change. Until a qualified reviewer approves that exact allowlist and retained restrictions, the picker must keep the 65+ family and must not silently broaden exercise eligibility.

**Why rule 4 is needed.** In the test, the ability checks alone gave a fit 70-year-old the exact same plan as the 30-year-old, Superman holds and unsupported calf raises included.

**Why rule 6 is needed.** The spec's worked example swaps the plank for reverse snow angels when the core is sore. That exercise is face down on the floor, so without this rule a check-in swap could hand it to someone the filters ruled it out for.

## 5. The 65+ template family

- **Separate templates**, built from seated and supported exercises, not a trimmed copy of the standard ones. In the test, only 1 of the 11 exercises in the sample Moderate plan stayed for a frail 82-year-old.
- **Same grid as the standard templates:** 2, 3, 4, or 5 days, each at Gentle, Moderate, and Challenging.
- **A balance exercise in every session.**
- **Weekly target:** balance and strength work on 3 or more days a week, as WHO 2020 recommends for older adults.
- **Aerobic work:** brisk walking or seated marching instead of jog intervals. The stamina aerobic ramp in `Plan engine.md` is provisional and requires trainer/physiotherapist review before use.
- **Starting exercises:** chair squats (sit to stand), wall push-ups, supported calf raises, seated marching, seated torso twists, and gentle standing balance work.

**Decided 7 Nov 2026:** 2-day plans for 65+ add a short balance routine (5 to 12 minutes) on a third day, so balance and strength work happens on 3 days, as WHO asks. It has two balance exercises, a sit-to-stand, and a calf raise. It isn't counted as a training day. See `Plan templates/Templates.md`, design `older-2`.

## 6. Library requirements

The test used a 34-exercise library. These are the gaps it found, with candidate exercises to write and have a physiotherapist check.

| Area | What the test found | Candidates to add |
| --- | --- | --- |
| Calves | Only 1 exercise for the frail user, so calves couldn't reach 2 days a week | Seated heel raises, seated toe raises, supported calf-raise variations |
| Chest, shoulders, arms | Fewer than 3 each for the frail user | Wall and counter push-up variations, wall angels, seated arm raises and curls with water bottles (V1 has no bottles since 11 Nov: a light backpack instead, if your trainer approves it) |
| Lower back | Fewer than 3 for the frail user, and only 2 main movers even for the 30-year-old | Supported hip hinge holding a chair, standing back extension, supported standing hip extension |
| Core | Fewer than 3 for the frail user | Seated knee lifts, seated torso twists, standing side bends |
| Thighs and calves with sore knees | No way to train them 2 days a week (only 14 exercises allowed) | Seated knee extensions, standing hip moves holding a chair |
| Balance | Only 2 options for the frail user and 1 for the knee case, so sessions repeat | Supported heel-to-toe stance, heel-to-toe walk along a counter, sideways walking, one-leg stand holding a chair |

**Target:** at least 3 exercises per major area for the most limited profile (no floor work, no one-leg stand). That way swaps and the coverage check always have something to pick.

The Otago Exercise Programme, an established fall-prevention programme, is a good starting reference for older-adult strength and balance exercises.

## 7. Rerun the test

Use the same four test users: a healthy 30-year-old, a fit 70-year-old, a frail 82-year-old (no floor work, no one-leg stand), and an 82-year-old with sore knees.

It passes when:

- every user gets every major muscle group on 2 or more days a week;
- every 65+ session has a balance exercise, and 65+ users get balance and strength work on 3 or more days;
- no floor, face-down, or high-balance exercise reaches a user the filters exclude, including through check-in swaps;
- the fit 70-year-old gets the 65+ default unless they opt in.

## 8. For the trainer and physiotherapist review

- The balance and floor_work values on every exercise.
- The exercise variants and doses offered after the strict 65+ opt-in.
- Whether 65 is the right age for the default.
- The candidate exercises in section 6.

## Sources

- WHO 2020 guidelines on physical activity and sedentary behaviour: `Sources/WHO 2020 physical activity guidelines (full).pdf`
- Bull et al., 2020, summary of the WHO guidelines (BJSM): `Sources/WHO 2020 guidelines summary paper (BJSM).pdf`. The older-adult target (balance and strength training on 3 or more days a week, to prevent falls) is in Table 4, page 1456.
- Otago Exercise Programme: not downloaded yet
