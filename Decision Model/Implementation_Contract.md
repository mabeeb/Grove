# Decision-model implementation contract — v4 candidate

**Status:** deterministic engineering reference and test candidate only. The project owner reports trainer review on 2026-11-21 and qualified-doctor review on 2026-11-17 for the scoped exercise/training and clinical rules. Reviewer names and signed records were not supplied, so these reports are not independently verified. They do not prove safety/effectiveness or make the prototype ready for real-user recommendations.

## Scope

The model is deterministic rules, not AI. The existing initial-plan picker remains responsible for onboarding answers, plan-family selection, initial level, filters, swaps, coverage, and time fitting. New reference modules define daily check-in decisions and weekly progression state. The host app must still integrate these modules, apply every user filter, persist state correctly, and test on supported devices.

## Required execution order

1. If the user reports “Something else feels wrong,” stop today's workout and present the approved medical-help wording. This response takes priority over missing optional fields or malformed workout payloads.
2. If the user reports being unwell, recommend rest; do not mark the planned workout as failed. The app's final choice flow still needs product/professional review.
3. Require valid onboarding safety answers and current-local-date age calculation before personalized plan generation.
4. Apply age/ability, injury, pregnancy, location, noise, and equipment filters before preferences or easier options.
5. Never select an exercise unless it is reviewed, approved, and passes every current filter. If no safe reviewed substitute exists, shorten the session or recommend rest; never add filler.
6. Apply only today's check-in adjustments to today's remaining workout. Weekly review alone may change progression state.
7. Keep sleep out of today's plan and progression.

## Initial-plan release guard

`Plan templates/plan_picker.py` now defaults to `release_mode=True`. If any selected exercise is not marked `review="approved"`, it returns `content_not_approved` without returning the plan. `release_mode=False` is for synthetic tests/development previews only and marks output `development_only=true`.

All 58 exercise records are marked `approved` based on the project owner's report that Mr Laycon, a personal trainer, reviewed the exercise library on 2026-11-08 and approved it on 2026-11-10. This approval record is user-reported, not independently verified, and applies only to the exercise library. It does not approve the whole app, specialized pregnancy/postpartum or older-adult rules, or legal/privacy requirements. Existing per-exercise reviewer notes are preserved.

The active picker API requires `pick(..., today=<date>)`. The host app must derive that calendar date from the user's local timezone and pass it in; the picker does not use the server clock or infer a timezone. The standalone test script passes `FIXTURE_TODAY` only for deterministic demos.

The initial-level picker reapplies the existing 65+ Moderate-at-most cap after quit-reason and condition modifiers. A `too_easy` answer must not promote someone aged 65 or older to Challenging. This is a conservative code guard, not qualified review or approval of the older-adult exercise rules.

For `pregnancy_status="yes"`, the picker now requires a valid `pregnancy.due_date` in `YYYY-MM-DD` form and an explicit boolean `pregnancy.complication`; malformed or missing values return `safety_answers_required` rather than raising. An optional pregnancy/after-birth `before` history value must be a string. A supplied `after_birth` object must include boolean `cleared`. This validates current fields only; the host questionnaire and specialized pregnancy/postpartum release review remain open.

## Daily check-in contract

API: `daily_adjustments.evaluate(checkin, plan_items, library, returning_areas=None, goal_areas=None, require_approved=True)`. `plan_items` should be today's remaining session items (`[{"id": "...", "dose": "..."}]`); `library` maps those IDs to canonical exercise records. A normal sore-muscle check-in is shaped like `{"body":"sore_muscles","energy":3,"areas":["knees"],"severity":"moderate"}`. A pain check-in may add `pain_duration_days` and `pain_worsening`; if either is unreported, the engine returns a follow-up-needed flag. For a mid-workout pain report, pass only not-yet-completed items and set `during_workout: true`.

The module returns per-item directives; it does not invent substitutions or silently edit a workout.

- Mild soreness: replace the affected area's primary movers only.
- Moderate soreness: replace primary movers and heavy helpers; light/medium helpers stay.
- Strong soreness or pain: replace every exercise loading the affected area.
- Evaluate each planned warm-up, cardio, and strength item by its primary and secondary load tags. Unaffected work stays as planned.
- A returned area can use `half_sets_once` for its first session back. The host app must apply and test the approved dose transformation.
- Energy 1–2 offers “Go lighter”; it is never forced. A selected option is represented as a required configured adjustment, not guessed by this module.
- Persistent (7+ days) or worsening pain returns professional-advice wording; this advice alone does not force rest or change future plans.
- A mid-workout pain report affects only the remaining items passed by the host and returns the affected areas to carry forward to the next check-in.
- Replacements must be approved and pass all current filters. Otherwise shorten or recommend rest.
- Production mode fails closed if any planned exercise is not approved. Tests may set `require_approved=False` only with synthetic fixtures; resulting output is marked development-only.

## Weekly progression contract

API: create persisted state with `weekly_progression.initial_state(level="g", step=1)`, then call `weekly_progression.close_week(state, rating)` once per completed week. The serialized state contains `level`, `step`, `weeks_on_step`, and the three review counters. Example rating values are `too_easy`, `just_right`, `too_hard`; pass `None` when there was no weekly review.

`weekly_progression.py` is a pure state transition: pass a stored state and one explicit weekly review rating (`too_easy`, `just_right`, `too_hard`) or `None` when there was no review.

- Counts accumulate within the current step. “Just right” does not clear other counts. Daily “Go lighter” is not a weekly rating.
- Two “Too hard” ratings trigger a one-step downshift at the next weekly review, even during the three-week hold; this was the user's chosen rule on 2026-11-08. Too-hard takes priority if an upshift is also pending.
- At Step 1, a downshift moves one level lower and resets to Step 1 (e.g., Moderate 1 → Gentle 1), per the user's choice on 2026-11-08. Gentle 1 is the minimum.
- Two “Too easy” ratings or three “Just right” ratings qualify an upshift. A step-up cannot start before week 5; the step may change after the Week-4 easier week so the new dose starts in Week 5.
- Step 1 uses the template dose; Step 2's descriptor is +2 reps or +10 seconds per set; Step 3's descriptor is +1 set to main exercises. Step 3 advances to Step 1 of the next level. Challenging 3 is the maximum.
- The implementation repeats an easier week every fourth week while a user remains on the same step. This is an explicit software interpretation of the “three regular weeks, then an easier week” schedule and must be confirmed by a qualified reviewer before release.
- `dose_policy` returns descriptors only. The app must implement dose changes against reviewed exercises, including rounding and AMRAP rules, and obtain professional approval; do not infer precise medical doses from these descriptors.

### “Make it harder” request

**Status:** This is a pre-build requirement, not implemented behavior. The current reference code does not store pending variation requests or activate them through the progression gate. Keep the UI action disabled until the host app, persistence, and regression tests implement this contract.

- Keep the designed entry point on My Plan: it becomes available from Week 4 after beginner lessons 1 and 3 are completed; the user may select specific harder exercise variations.
- A selection is a pending request only. It does not change the active plan immediately.
- Apply the pending request only when the ordinary weekly progression rules authorize an upshift: after the Week-4 easier week, no earlier than Week 5, and only after the normal review threshold is met (two “Too easy” or three “Just right” ratings). The two-“Too hard” downshift takes priority.
- Treat an applied selection as the single harder change for that review; do not stack it with an additional step, level, or dose increase. The selected variation does not independently advance the stored level/step.
- Trainer and doctor review of the exercise and load rules is reported complete by the owner; implementing, persisting, and testing this product flow is still required before release.

## Open gates before real-user use

1. The owner reports trainer review of exercise technique, tags, doses, substitutions, and balance/support requirements, and doctor review of the listed clinical limits, pregnancy/postpartum rules, older-adult restrictions, and red-flag/check-in guidance. Reviewer names and signed records were not supplied.
2. Pregnancy follow-up validation fails closed on missing or malformed due dates and non-boolean complication answers. Still verify the implemented question routing so a person who may be pregnant is not missed; do not broaden access or weaken the gates.
3. The owner reports review of older-adult restrictions and eligibility. The 65+ standard/harder opt-in remains disabled in code; implement and regression-test the reviewed eligibility rule before enabling it. The picker still prevents the `too_easy` modifier from bypassing the existing Moderate-at-most cap.
4. The app's check-in and move ratings call the API, with an offline copy kept matching by `parity/`. Still to build: the weekly review and return-after-break screens, server-side storage, session resume, mid-workout carry-forward, and end-to-end tests.
5. Add exhaustive combined-filter/property tests so disallowed exercises cannot re-enter through swaps, coverage, fallback, rotation, or trimming.
6. Complete jurisdiction-specific legal/privacy review, teen-account review, health-data consent/deletion behavior, PAR-Q+ permissions, and WHO licence review.
7. Resolve source gaps (ACOG Committee Opinion 804, UNC Otago manual, and Nigeria Data Protection Act if applicable). The reported reviews do not resolve missing sources or replace jurisdiction-specific legal review.
8. Effectiveness remains unproven until a professionally supervised, consented study with predefined outcomes and appropriate governance is completed. Passing software tests is not outcome evidence.

## Re-run tests

From the project folder, on Linux (on Windows, use `..\.venv314\Scripts\python.exe` and run one line at a time):

```bash
cd "Exercise library"
../.venv314/bin/python library_tools.py check
cd "../Plan templates"
../.venv314/bin/python template_tools.py
../.venv314/bin/python plan_picker.py
../.venv314/bin/python -m unittest discover -p "test_*.py" -v
cd "../Decision Model"
../.venv314/bin/python -m unittest discover -p "test_*.py" -v
```

Results on 27 Nov 2026 and the other checks: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, sections 6.2 and 6.3.
