# Progress log

The shared memory for every AI helper. Read it before every answer. After each step that passes, the helper gives the complete updated file; the owner pastes it over this one and commits it with the step. Rules: `03 Build guide for an AI helper (24 Nov 2026).md`, section 2.

## Current task and step

**Task 0 · step 1 of 4:** ask the owner about the uncommitted `weeklyProgression` files.

## Done

- **25 Nov 2026 (Task 0):** kept and fixed `weeklyProgression.ts` and `weeklyProgression.test.ts` (`57c1f82`), extracted the 15 UI 2.0 round 3 prototype files into `Design source/ui-2.0-prototype/` (`3d8e8bd`), verified all 4 baseline checks (449 tests passing, 0 TypeScript errors), and committed the build guide (`c7412c7`).
- **24 Nov 2026:** UI 2.0 first pass built into the app (commit `9b794f8`).
  - Covered: tokens, fonts, shared components, Home, check-in, workout, Library, exercise detail, focus workouts, teen consent.
- **24 Nov 2026:** Gemini UI brief and paste files (`c106a74`, `f044350`).
- **24 Nov 2026:** UI 2.0 prototype round 3 (116 screens) made and checked.
  - It's in `workout-app-ui-2.0-round3.zip` in the owner's Downloads folder, not yet in the repo (Task 0, step 2).
- **24 Nov 2026:** build guide and this log written.

## Baseline checks (24 Nov 2026)

- Plan templates: `Ran 167 tests ... OK`
- Decision Model: `Ran 88 tests ... OK`
- App: `Tests 194 passed (194)`
- Type check: 0 errors

## Decisions the owner made

- **25 Nov 2026:** Keep `apps/web/utils/weeklyProgression.ts` and `apps/web/utils/__tests__/weeklyProgression.test.ts` (21 Nov 2026 rules) and fix the 3 TypeScript errors.
- **Look:** UI 2.0 "Fresh green, evolved" (23 Nov 2026).
- **Workflow:** step-by-step vibe coding (the AI gives code, the owner pastes, tests and commits), and Claude reviews.
- **Product decisions:** the facts in section 9 of the build guide.

## Open questions

See the build guide, section 4.4 (11 questions). Move each one here, with its answer, when the owner decides.

## Problems found

- Check-in sync returns 401 "Not authenticated" (no real accounts yet).
- The TypeScript engine copy is behind the Python engine.
- Icons show only on the web until `react-native-svg` is added.
- Home's today card still says "Check in and start" after the workout is done (Task 2).

## Ideas for later

- (none yet)
