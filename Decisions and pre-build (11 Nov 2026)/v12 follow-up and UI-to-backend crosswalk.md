# Workout App handover follow-up — 2026-11-11

This package continues the supplied handover's engineering work. It updates the supplied source baseline; it does not claim whole-app production readiness.

## Completed

- Implemented the documented final time-trim step: reduce fixed reps by 2 (minimum 6) or timed holds by 5 seconds (minimum 15 seconds); AMRAP remains unchanged.
- Added a fail-closed `time_fit_review_required` result so `plan_picker.py` cannot return an over-limit workout as a released plan.
- Removed the fixed date from active age and pregnancy calculations. The host must pass `today=<date>` in the user's local timezone; the demo alone uses a fixed fixture date.
- Recorded all 58 exercise records as `approved` and updated the library validator. This is based on Miles Brymo's report that Mr Laycon, his personal trainer, reviewed the library on 2026-11-08 and approved it on 2026-11-10. This is user-reported, not independently verified, and applies only to the exercise library.
- Added fail-closed pregnancy follow-up validation: strict `YYYY-MM-DD` due date, explicit boolean complication answer, and safe validation of the optional history/after-birth clearance values. Malformed inputs now request corrected answers instead of raising.
- Reapplied the existing age-65+ Moderate-at-most cap after all initial-level modifiers, so a `too_easy` quit reason cannot promote an older adult to Challenging.
- Added regression tests and a reproducible test-user fixture. Preserved existing exercise cautions and reviewer notes.

## Verification

- Plan, age-routing, safety, time-fit, and date tests: **35 passed**.
- Decision-model tests: **38 passed**.
- Template checker: **24 plans; 0 plan issues, 0 swap-test gaps, 0 trimming problems**.
- Exercise-library checker: **58 exercises; 0 tag problems**.
- Standalone picker: the synthetic fixture passes the exercise-content gate and returns a fitting 10-minute `std-4-moderate` plan with 9/9 coverage groups.

## Still open

- Exercise-library approval does not approve the whole app or independently establish medical, legal, or privacy approval.
- Pregnancy question routing and specialist review remain open. The host must not release pregnancy/postpartum plans to real users until those rules are reviewed and an explicit release gate is implemented.
- The 65+ standard/harder opt-in remains disabled pending qualified review of the older-adult rules and exact exercise-tag allowlist. The new cap regression guard does not constitute that review.
- The host app must calculate and pass each user's local calendar date.
- Older-adult rules, teen consent, privacy/account flows, app/backend integration and persistence, and other release gates need their own review and implementation.
- Three exercise caution strings still say “reviewer to confirm”; they were left unchanged.

## Product decisions confirmed — 2026-11-11

These are pre-build requirements, not implemented app behavior. The handover contains no integrated app/backend, pending Make-it-harder request flow, or leaderboard points ledger.

- **Leaderboard points:** the weekly maximum is **117**. The previously agreed 110-point model is retained (planned sessions: 60 total; check-ins: 12; walks/movement breaks: 9; weekly review: 5; lesson reads: 9; quiz passes: 15), plus 1 daily sign-in point per day for up to 7 more. There is no +10 workout-completion bonus. Quick workouts do not change the standing plan or its points.
- **“Make it harder”:** follow progression rule B. The existing Week-4 entry and Lessons 1 and 3 prerequisites remain. User-selected harder variations stay pending until the normal weekly progression gate permits one change; no immediate change and no stacked level/step/dose increase. Two “Too hard” reviews retain priority. Qualified review of the harder variants remains required before release.

## Backend handover added — 2026-11-11

- Preserved the original Nov 8 backend plan, recovered from the source session export, at `Project/Backend/Backend and database - original 2026-11-08.md`.
- Added `Project/Backend/Backend Handover - pre-build review.md` with the UI alignment verdict, known conflicts, open decisions, and a no-code preparation sequence.
- These are handover/review documents only; they do not modify the app or backend code and do not replace qualified medical, privacy, or legal review.

## Pre-build UI-to-backend crosswalk — 2026-11-11

This is a mapping of the supplied UI flow onto the existing project rules, not a UI redesign or a new backend architecture. The UI remains the product-flow source of truth. The original ZIP did not include `Backend and database.md` as a standalone file, but its full text was recovered from the included session export and copied unchanged to `Project/Backend/Backend and database - original 2026-11-08.md`. The review in `Project/Backend/Backend Handover - pre-build review.md` compares it with the newer UI and decisions; route and schema changes remain proposals until reconciled.

| UI area / flow | Existing project responsibility | State the app must keep or request | Important behavior / build check |
|---|---|---|---|
| Onboarding: About you, Where and when, equipment, goals/preferences | Existing initial-plan picker and safety filters | Answers needed to generate a plan; active plan configuration; consent choices | Validate required safety answers and calculate age from the user's local date. Apply safety, age, injury, pregnancy, location, noise, and equipment filters before preferences. Health answers stay on-device by default; syncing them requires a separate opt-in. |
| Today: check-in and today's workout | `daily_adjustments.evaluate(...)` for today's remaining items | Today's check-in, plan items, completed items, remaining items, and any carry-forward areas | Only adjust today's remaining workout. Never invent a replacement: use an approved, currently eligible exercise or shorten/recommend rest. A mid-workout pain report must not re-present completed items; carry affected areas to the next check-in. |
| Resume workout | Host app/session persistence; not yet implemented by the reference modules | Session ID, active plan/date, completed item IDs, current item, remaining items, and any required safety/carry-forward state | Save progress at meaningful transitions. Resume at the next unfinished item, not the beginning; repeated save/complete requests must not duplicate completion or points. If state cannot be restored safely, show a clear recovery choice rather than silently rebuilding the session. |
| My Plan / weekly review | `weekly_progression.close_week(state, rating)` | Current level/step, weeks-on-step, review counters, pending variation request, and whether the week was already closed | Close a completed week once. Accept `too_easy`, `just_right`, `too_hard`, or no review. Preserve the documented gates: two Too-easy or three Just-right to qualify for an upshift; two Too-hard causes downshift and takes priority; no earlier than Week 5 for an upshift. |
| Make it harder (from My Plan) | Existing backend-plan reference is `/me/plan/harder`; the UI selection is a pending request | User-selected variation IDs and request status; active plan remains unchanged until eligible | Save the selection as pending only. Activate at most one harder change when the ordinary gate allows; do not stack an extra level/step/dose increase. Keep the UI disabled until persistence, activation, and regression tests exist. Qualified review of the variants remains a release gate. |
| Change my plan | Existing plan/constraint logic; exact backend contract needs verification | Selected reason and any follow-up answers; resulting plan/version if approved by the existing rules | Treat the UI's selected reason as structured input. Re-run applicable safety and equipment filters; do not let a preference or free-text response bypass them. |
| Quick Workout | One-off session flow; separate from standing-plan progression | Temporary workout configuration and session progress | A quick workout must not rewrite the standing plan, weekly progression state, or planned-session points. |
| Exercise Library, Lessons, quizzes | Approved content/library and lesson progress | Content version, lesson completion, quiz attempts/results | Show only content meeting the release approval gate. Preserve the agreed first-completion scoring and weekly limits; repeated reads/passes must not mint duplicate points. |
| Profile, leaderboard, privacy controls | Account/consent and points behavior in the product plan | Nickname, leaderboard opt-in, privacy choices, derived weekly points | Leaderboard is opt-in and uses nickname only. Weekly points are capped at 117 under the agreed model; do not award the removed +10 workout-completion bonus. Provide clear controls for consent and data handling; exact retention/deletion API remains to be confirmed in the full backend plan. |
| Admin / content review | Existing role and review requirements from the project plan | Staff role, content review status, audit history | Enforce role checks server-side; editors cannot publish their own content; log staff actions. Staff must not receive health answers. |

### API and persistence contract to verify against the full backend plan

For each screen action, the UI needs a defined request, response, validation/error state, and persistence owner. At minimum, the existing plan should specify how to: load the user's current plan and today's session; save/resume session progress; submit a daily check-in and receive adjustment directives; save a pending harder-variation request; close a weekly review idempotently; read approved library/lesson content and progress; and calculate or retrieve leaderboard points. This list describes behaviors to map to the existing plan—it does not add new endpoints.

### Preparation sequence before coding

1. Put the complete `Backend and database` specification beside this handover and verify every route/property against it.
2. Turn each supplied screen transition into a short state diagram: entry state → user action → success state → validation/error/recovery state.
3. Resolve the exact session-resume checkpoint and duplicate-submission behavior, then write acceptance cases for pause, close/reopen, offline/timeout, mid-workout check-in, and retry.
4. Trace each screen's data to its authoritative owner (local device, plan engine, or backend) and mark sensitive health fields explicitly.
5. Only then finalize the API contract and implementation checklist. No app code was started or changed as part of this crosswalk.
