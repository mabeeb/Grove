# Product decisions and open flows — 2026-11-11 updated

## Confirmed in the current decision session

| Topic | V1 rule | Status |
|---|---|---|
| Technology | React Native mobile app; Python/FastAPI backend; PostgreSQL. | Confirmed; older backend drafts need reconciliation. |
| Cost / monetization | V1 is free; no subscription paywall or payment integration. | Confirmed. Future monetization is not defined here. |
| AI | Deferred to V2 because the user has no budget for an AI API. V1 workout decisions stay deterministic. | Confirmed. |
| No-compatible-plan state | Offer an eligible trainer-reviewed bodyweight/support option only if it passes all filters; otherwise explain no compatible plan is available and let the user change answers/equipment or stop. Never improvise. | Confirmed. |
| Equipment inventory | Offer no equipment, sturdy chair, wall, table/counter, doorway, stable step, and backpack. Do not offer bottles or dumbbells in V1. `backpack_or_bottles` exercises require backpack selection. | Confirmed based on current data and user correction. |
| Equipment profile change | Save inventory edits to the profile and apply them to future sessions. Leave today's workout unchanged unless the user chooses an exercise swap. | Confirmed. |
| Missing equipment | Offer an approved one-exercise swap or separate full-plan rebuild. Persistence choice is available; default swap is today only. | Confirmed. |
| Full rebuild | Rebuild future workouts only; preserve completed sessions, points, and progression. Replace today's unavailable exercise without replaying completed items. | Confirmed. |
| Age under 13 | Under-13s are not allowed to use the app. Stop onboarding; no account or child profile. | Confirmed; supersedes older wireframe/backend proposals. |
| Ages 13–17 | Parent/guardian consent checkbox before account data sync. Social and leaderboard access remains off pending review. | Product rule confirmed; legal review must confirm consent sufficiency. |
| Pregnancy/postpartum and older adults | Keep routes in V1, but generate plans only from explicit trainer-reviewed allowlists. If no eligible plan or required clearance is present, stop plan generation and use the safety/clearance flow. | Confirmed; qualified review is a release gate. |
| Gentle sets | Maximum 3 working sets per exercise; 1–2 are valid; 3 is a ceiling, not a default. | Trainer review reported complete by the project owner (21 Nov 2026); implementation and real-world validation remain open. |
| Gentle dose | Fixed, exercise-specific dose; no AMRAP, max tests, or sets to failure. See `Gentle dose rules (trainer review).md`. | Trainer review reported complete by the project owner (21 Nov 2026); implementation and real-world validation remain open. |
| Rest day | Full rest or optional very light walking/mobility; no jogging/running intervals or strength work. Pain/unwell report stops suggestions and follows the safety flow. | Confirmed at flow level; copy review pending. |
| Exercise literature/instructions | The user will provide existing literature and exercise material. Do not recreate it. Review the incoming material and map it to exercise records before asserting completeness. | User-provided material pending. The two supplied ZIPs do not contain the complete set. |
| Quick Workout | One-off session; does not change saved plan, weekly progression, or planned-session points. | Confirmed. |
| Saved low-frequency plan | Include a recurring 1–2 day/week plan; treat its sessions as planned workouts with normal tracking/review rules. | Confirmed distinction from Quick Workout. |
| Change-my-plan routing | Missing equipment uses swap/rebuild; too hard/easy follows review rules; less time adjusts today's workout only; pain/new symptoms use the safety flow; preferences/space changes rebuild future sessions while preserving completed work. “Other” comments do not automatically change plans. | Confirmed. |
| Offline/resume | Autosave and resume workouts. A loaded workout can be completed offline and synced without duplicate sessions/points. Plan changes and leaderboard updates wait for connection. Avoid silent cross-device overwrites; ask how to resolve conflicts. | Confirmed. |
| Community | Users can share workout progress, react, and comment; report/block are available; no member-to-member DMs in V1. Admin moderation is required. | Confirmed high-level scope. Moderation rules still need specification. |
| Leaderboard privacy | Opt-in, nickname only. Do not display age, gender, health answers, or location. | Confirmed. |
| Leaderboard scope | Global leaderboard plus optional self-selected country board; no GPS-based location collection. | Confirmed. Cohort/team model and reset timezone remain open. |
| Trainer profile/access | Trainer profiles stored in backend. New trainers submit profile/credentials and receive client/publishing tools only after platform-admin approval; admins may suspend/revoke. | Confirmed; credential criteria and operational review steps need definition. |
| Trainer permissions | Trainer workspace for own profile, availability, assigned clients, and content submissions. Trainers cannot change generated plans directly; submissions go through review. Platform admins retain global controls. | Confirmed high-level scope. |
| Platform admin | Trainer verification, content/exercise approval, moderation, team/role management, settings, and audit log. Sensitive health answers hidden by default; exceptional access must be restricted/logged. | Confirmed high-level scope; detailed permissions/API still needed. |
| Trainer data sharing | A trainer sees only information the user explicitly shares. Client connection can be ended by the user. | Confirmed. Exact consent fields remain to be specified. |
| Account data controls | V1 should allow in-app data export and account deletion, including profile and workout history. | Confirmed; timing, grace period, backup retention, and deletion behavior need legal/product specification. |

## Existing v12 rules to preserve

- Too-hard weekly ratings are cumulative, not consecutive. Two trigger one downshift at the next completed weekly review, including during the hold. Too hard takes priority.
- Two Too-easy reviews or three Just-right reviews may qualify for an upshift only after the Week-4 gate; no upshift before Week 5.
- Daily sleep/“Go lighter” does not count as a weekly progression rating. “Make it harder” is a pending request, not an immediate/stacked change.
- The latest v12 points rule is 117 maximum weekly points, including up to 7 daily sign-in points; no +10 all-workouts bonus.
- Existing test counts are inherited reports, not rerun or clinical evidence.

## Open flows and implementation gaps

1. **Leaderboard grouping and calendar:** choose whether to keep automatic weekly cohorts (draft: up to 30 people who joined around the same time), create invite-only teams, or omit groups. Confirm weekly reset timezone; old draft uses Monday 00:00 Africa/Lagos. Global + optional country boards and no GPS are already confirmed.
2. **Account and authentication:** reconcile “try first, save later” with signup/login, Google/email, guest-to-account merge, password recovery, device sessions, guardian consent, and offline accounts. User-facing sign-in methods and provider are not finalized.
3. **Teen consent/legal:** implement the requested parent/guardian checkbox and record wording/version/time, but do not treat a checkbox as legally sufficient without qualified review. Decide whether additional verification is required before syncing minor data.
4. **Age-data minimization:** onboarding asks for full date of birth while backend stores birth year only. Define a privacy-minimizing approach that correctly enforces under-13 exclusion and age transitions; seek legal/privacy review.
5. **Data rights:** export/delete are approved as features, but export format, verification, deletion grace period, backup expiry, withdrawal behavior, and retention exceptions are not finalized.
6. **Backend contract:** rewrite/reconcile the Node/Fastify-oriented draft to FastAPI/PostgreSQL; specify request/response schemas, migrations, authorization, content versions, errors, idempotency keys, sync cursors, and conflict resolution.
7. **Content handoff:** inspect the user’s incoming literature and exercise instructions. Map each source to the 58 exercise records, evidence/review status, attribution, and media permissions. Do not assume the source set is complete until inspected.
8. **Community safety:** define report categories, moderator actions/appeals, blocking behavior, retention, and age restrictions. V1 excludes member DMs. Teen social access remains disabled pending legal review.
9. **Trainer operations:** define credential criteria, assigned-client consent fields, trainer profile verification, availability/requests, and how content submissions are reviewed and published.
10. **Full source materials:** the full 136-screen project/index, complete flowcharts, and some referenced attachments are absent from the supplied archives. Obtain those before claiming the UI/flow inventory is complete.
11. **Release validation:** test the exact population filters, no-compatible-plan behavior, offline resume/retries, duplicate point prevention, rebuilds, data export/deletion, role permissions, and consent withdrawal. Qualified trainer, legal/privacy, and specialist review remain mandatory.

## Release gates

- Trainer/specialist review of all exercise doses, instructions, substitutions, and pregnancy/postpartum/older-adult allowlists.
- Legal/privacy review for minors, consent, health data, retention, data residency, and applicable media/content licenses.
- Passing software tests alone does not prove effectiveness, clinical safety, legal compliance, or production readiness.
