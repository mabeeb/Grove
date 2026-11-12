# Backend Handover — pre-build review

**Status:** Review baseline and gap list; not an implementation spec yet.  
**Date:** 2026-11-11  
**Code status:** No app/backend code was written or changed as part of this review.

## What this handover contains

- `Backend and database - original 2026-11-08.md` is the backend specification recovered unchanged from the original session export. It is the historical baseline, not automatically the latest authority.
- The Nov 11 UI screenshots and the more recent product decisions are later than that backend draft. Where they conflict, use the newest confirmed decision and flag any unresolved legal or product choice.
- `../../Project/Decision Model/Implementation_Contract.md` is the current deterministic behavior contract candidate. It is not clinical approval or production authorization.
- The original ZIP contains the UI screenshots and older flowcharts. Some flowchart parts are explicitly proposals and predate the latest screens.

## Verdict

The architecture direction is workable: a custom backend, PostgreSQL, an offline-first responsive app, local plan/check-in execution, account sync, content management, privacy controls, and server-validated points fit the product. The original plan is **not ready to code from unchanged**: points, progression, privacy/consent, session persistence, and several UI actions need a single reconciled contract first.

## Confirmed alignment to preserve

- Phone-first app with laptop support and the five areas: Today, My Plan, Library, Lessons, and Me.
- “Try first, save later”: onboarding and the initial plan can work before account creation; account sync supports phone/laptop continuity and recovery.
- A deterministic plan engine, offline use, published content bundle, server-side points, admin roles, review-before-publish, audit logging, privacy export/deletion, and opt-in leaderboard membership.
- Quick workouts are separate from the standing plan and must not change its progression or points.

## Required reconciliations before coding

| Priority | Area | Existing mismatch | Handover requirement |
| --- | --- | --- | --- |
| Done (draft) | Points | Reconciled in `Backend and database - working draft.md`, section 8. The historical original still shows the earlier 114-point/+10-bonus model and is intentionally unchanged. | Use the confirmed 117-point breakdown with no +10 bonus. Award only from qualifying server-side events; enforce caps and idempotency. The confirmed safety-stop exception is recorded in working draft section 8; detailed session event/checkpoint storage will be finalized with the session/resume issue. |
| Done (draft) | Weekly progression | Reconciled in working draft sections 3 and 6 with the newer UI and `Implementation_Contract.md`; the historical Nov 8 source remains unchanged. | Persist the explicit weekly transition, step/counters, and one review per scoring week. Sleep and daily “Go lighter” do not affect progression; keep dose approval as a release gate. |
| P0 | Make it harder | The UI offers selected harder variations; the API lists `/me/plan/harder`, but the schema does not define a pending request or activation state. | Persist selected variation IDs as a pending request; leave the active plan unchanged until the normal gate authorizes one change. Do not stack a level/step/dose increase. Keep the UI action disabled until storage, activation, regression tests, and qualified review are complete. |
| P0 | Workout resume and Quick Workout | `workout_logs` does not specify a resumable checkpoint or a planned-vs-quick discriminator. The UI says Quick Workout does not change the plan or progress. | Define a durable session ID and checkpoint (completed items, current/next item, remaining items, status, and relevant safety carry-forward). Resume without replaying completed work. Distinguish planned and quick sessions and make retries/point awards idempotent, including offline sync. |
| P0 | Health-data sync | The plan says the guest's answers upload on account creation, while privacy decisions require health answers to remain on-device by default and syncing them to require separate opt-in. | Make sync consent authoritative per data category. Do not upload health answers with an account merge unless the user has separately opted in; withdrawing consent must stop future sync and trigger the documented deletion behavior. Staff still must not see health answers. |
| P0 | Teen consent | The backend draft specifies a parent email and agreement link. Later scope records an end-of-form parent/guardian-consent checkbox; legal sufficiency is unresolved. | Update the product flow to the latest intended UX, but keep teen account/sync behavior behind legal review. Do not treat a checkbox as legal approval. |
| P1 | Age-data minimization | The UI's About You screen asks for day, month, and year; the backend stores birth year only. | Decide whether exact birthday is needed for age-threshold changes. Prefer on-device calculation and minimum server storage; do not silently sync full date of birth. Update the UI or schema to match the approved choice. |
| P1 | Change My Plan | The UI has structured reasons (exercise, equipment, time, space/noise, whole plan too hard). The backend lists generic rebuild/start-over routes but no request/response semantics for these choices. | Map every UI choice to a validated structured input, expected result, persistence behavior, and error/recovery state. It must not bypass safety filters or silently change weekly progression. |
| P1 | Read APIs and sync | `/sync` is described generically; UI includes current plan, history, lessons, profile, and leaderboard views. Several read/write payloads and conflict rules are unspecified. | Define event types, version/cursor semantics, stable IDs, idempotency keys, conflict handling, and exact read/write contracts for check-ins, sessions, walks, plan changes, history, lessons, and points. Preserve logs as append-only events. |
| P1 | Leaderboard scope | The UI/product scope includes more than the backend's `GET /leaderboard/this-week`; region/state/world views and region membership are not fully represented in the schema. | Confirm which ranking scopes are in Version 1.0. If all remain in scope, define opt-in location data, age separation, grouping rules, endpoints, and privacy behavior. |
| P1 | Timezone | Training dates and reminders are local-time experiences; reminder storage has days and time but no timezone, while the leaderboard reset is specified as Lagos time. | Define an IANA timezone for local scheduling and day boundaries, and state explicitly whether leaderboard weeks always use Africa/Lagos or each user's timezone. |
| P1 | Content status | The reference exercise data uses `approved`; the backend content workflow uses `draft`, `in_review`, `published`, and `retired`. | Define the mapping between exercise-review approval and publication status. Trainer sign-off on the exercise library is not whole-app, medical, privacy, or legal approval. |
| P1 | Shared plan engine | The backend recommends TypeScript for app and server, while the current deterministic reference implementation is Python. | Choose the implementation stack and a parity strategy before coding. If porting to TypeScript, use the current contract and fixtures as cross-language golden tests; store engine/content versions on generated plans. |

## Decisions still open

1. Final language/server framework; the backend draft recommends TypeScript with Node.js and Fastify or NestJS, but leaves the choice open.
2. Hosting region and email provider; resolve data-residency and privacy review before handling real user data.
3. Whether the UI should collect only birth year or use exact birthday locally while storing less on the server.
4. Teen consent implementation after legal review.
5. Version 1.0 leaderboard scopes (group only, or group plus state/country/world).
6. Exact request/response payloads and conflict behavior for offline sync.

The weekly points total, the progression gate, the pending “Make it harder” behavior, and Quick Workout's separation from the standing plan are **not** open product decisions; they are the latest recorded requirements to reflect in the backend spec.

## Recommended handover sequence

1. Keep the recovered Nov 8 plan unchanged as the historical source.
2. Revise a separate backend-spec draft to incorporate the requirements above; do not rename old routes or add schema fields without documenting them.
3. Cross-check every designed screen action against a request, response, stored state, and error/recovery state.
4. Write acceptance cases for resume/retry/offline sync, duplicate point prevention, plan rebuilds, week closure, consent withdrawal, and leaderboard opt-in/out.
5. Review privacy, minors' consent, and all specialized exercise rules with the appropriate qualified reviewers before real-user release.
6. Begin implementation only after the spec and UI contract are reconciled. Passing software tests is not evidence of medical effectiveness or approval.


## Issue-by-issue status

1. **Points — resolved in working draft.** The historical source is preserved; the working draft uses the 117-point model, removes the old +10 bonus, adds daily sign-in, and defines server-side idempotent award sources. A workout stopped for “Something hurts”/an app safety stop receives its planned-session points and protects the weekly streak, even before the half-duration threshold. Detailed session event/checkpoint storage remains for the session/resume issue.
2. **Weekly progression — reconciled in the working draft.** The state fields and atomic/idempotent week-close rule are specified, along with the Week-5 gate, counter behavior, downshift priority, easier-week schedule, and sleep exclusion. The reference progression test suite passes (18 tests). Qualified review of dose rules remains open.
