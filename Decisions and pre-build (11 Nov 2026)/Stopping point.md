# Current stopping point — 2026-11-11

## Work phase

Pre-coding product/flow mapping. Raymond writes the code. No app or backend implementation was created in this continuation.

## Most recent confirmed decisions

- **Leaderboard scope:** include a global board and an optional country board based on a user's own country selection; do not request GPS location. The user asked to update the handover after confirming this.
- **Leaderboard privacy:** opt-in, nickname only; do not show age, gender, health answers, or location. Under-13s cannot use the app. Teen social/leaderboard access remains off pending legal review.
- **V1 cost/scope:** V1 is free, with no subscription paywall or payment integration. AI is V2 because the user does not have budget for an AI API. Keep V1 plan logic deterministic.
- **Age eligibility:** under 13 is not allowed; block onboarding and account creation. Ages 13–17 require a parent/guardian consent checkbox before account data sync. Legal review must confirm whether this checkbox is sufficient.
- **Equipment choices:** no equipment, sturdy chair, wall, table/counter, doorway, stable step, and backpack. Do not offer bottles or dumbbells. Exercises tagged `backpack_or_bottles` must require a backpack in V1.
- **Exercise material:** the user will supply existing literature and exercise content; do not recreate it. The supplied ZIPs did not contain a complete learner-facing exercise library or complete literature package. Review the incoming material before deciding what is still missing.

## Other confirmed product rules

See `PRODUCT_DECISIONS_AND_OPEN_FLOWS.md` for the full record. Important rules already settled include: no-compatible-plan fallback (approved compatible option or no-plan state, never improvise); profile equipment edits apply to future sessions; approved population allowlists; Quick Workout versus saved 1–2 day plan; plan-change routes; offline resume/sync; community and trainer/admin roles; data export/deletion; weekly progression; Gentle limits; and rest-day behavior.

## Exact next unresolved item

The user has confirmed global plus optional self-selected country leaderboard scope, but has **not** selected whether to retain the backend draft's automatically assigned weekly cohorts (up to 30 users who joined around the same time), use user-created invite teams, or omit those groups. The weekly reset timezone also remains unconfirmed; the old draft says Monday 00:00 Africa/Lagos.

## Next steps after handover

1. Clarify leaderboard grouping and weekly reset timezone.
2. Reconcile account/authentication, guardian-consent recording, DOB/age-data minimization, consent withdrawal, and export/deletion details with the confirmed user flows and legal review.
3. Reconcile all backend routes, database schemas, roles, errors, idempotency, sync cursors, and conflict behavior to Python/FastAPI/PostgreSQL and the confirmed UI.
4. Inspect the user's incoming literature and exercise content; map it to the 58 existing exercise tags and record gaps, approvals, and any media permissions.
5. Keep exercise and population rules behind trainer-reviewed allowlists; complete legal/privacy and specialist reviews before real-user release. Do not start coding unless Raymond asks.
