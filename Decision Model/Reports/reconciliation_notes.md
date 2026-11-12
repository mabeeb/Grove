# Reconciliation and remaining review — v4

## Preserved source material

- Canonical 58-exercise metadata, 58 matched write-ups, plan templates, lessons, quizzes, sources, and all previous project specifications are preserved.
- The v3 candidate is included unchanged beside v4. Original inputs and zero-byte placeholders remain under `Original_Inputs/`.
- v4 adds `Project/Decision Model/` reference code and tests; it does not mark any draft content approved.

## v4 candidate checks (2026-11-08)

- 58 exercise records; 0 structural tag problems; 0 currently approved records.
- 24 plans; 0 template issues, swap gaps, or trimming problems.
- 9 synthetic picker profiles; 0 reported issues in development-only mode.
- 23 initial-picker tests and 37 daily/weekly reference-engine tests passed (60 total).
- Python compilation passed.
- 25 lesson drafts, 86 subtopics, 75 quiz questions; 46 lesson review flags remain.

## Changes in v4

- Production-mode initial plan selection defaults to blocking if any selected exercise is not professionally approved.
- Daily check-in reference logic identifies area-based adjustments and stop/rest responses; it never invents or auto-selects unreviewed exercise swaps.
- Weekly progression reference logic applies accumulated review counts and records the user's choices on downshift timing and Step-1 level transitions.
- A repeated Week-4 easier-week schedule is documented as a provisional software interpretation requiring professional review.

## Current blockers

- Professional review/approval for exercises, cues, tags, doses, substitutions, lesson health claims, warning/stop wording, and progression dose modifiers.
- Pregnancy routing and 65+ opt-in allowlist remain unresolved; keep affected personalization fail-closed.
- The new modules are not integrated into a mobile app. Dose transformations, persistent state, data sync/privacy behavior, and end-to-end tests remain application work.
- Combined-filter/property tests, legal/privacy review, source/licensing review, and any supervised outcomes study remain outstanding.
- Passing tests establish software conformance only; they do not establish safety, effectiveness, fairness, or clinical approval.
