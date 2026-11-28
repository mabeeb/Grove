# Progress log

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md`, the single source of truth for status since 27 Nov 2026. This log keeps the step-by-step history and the owner's earlier decisions.

The shared memory for every AI helper. Read it before every answer. After each step that passes, the helper gives the complete updated file; the owner pastes it over this one and commits it with the step. Rules: `03 Build guide for an AI helper (24 Nov 2026).md`, section 2.

## Current task and step

**Task 4 is the last task built; next is Task 5, the weekly loop** (checked against the code on 28 Nov 2026; see `docs/BUILD_STATE.md`).

## Done

- **28 Nov 2026 (from the owner's laptop commit `28e27b7`, 27 Nov):** "Feeling strong" in the Make today work sheet only shows after a real, good check-in and no longer sends a made-up check-in (`feelingStrongBlockedReason()` in `utils/todaySession.ts`, 6 tests; 180 app tests pass). The laptop's old react-native patch fix wasn't needed: the patch was already removed on `dev`.
- **28 Nov 2026 (owner approved):** deleted `Start-WorkoutApp.ps1`, `Full chat - workout app.md`, the Gemini UI brief and its 17 paste files, and `Audit (7 Nov 2026).md`; removed the Windows launcher test (174 app tests) and the build guide's Windows section.
- **28 Nov 2026 (owner request: "remove the old and work with the new"):** removed the app's old on-device plan maker and weekly review (only tests used them; plans come from the API) with their 63 tests; the check-in and move ratings now ask the API first and use the phone's copy only offline (owner's choice); 880 shared parity cases keep the copy matching the Python rules. Removed `AI_HANDOFF.txt`, `Coding tasks/01` (done), and the broken Windows `refresh_download.ps1` and `shots.ps1`; removed notes about fixed issues from the docs.
- **28 Nov 2026:** removed the 6 old v4 review reports in `Decision Model/Reports/` and `apps/web/LICENSE` (owner approved; PR #4).
- **27 Nov 2026 (owner request):** "Do an extra workout" on the workout-complete screen, after a completed session or one ended early without pain; opens the focus workouts. Never after pain, a safety stop, "Go lighter today" or before Part 2 of a split (`canOfferExtraWorkout()` in `utils/workoutPlayer.ts`, 6 tests; 231 app tests pass).
- **25 Nov 2026 (build guide Task 4, found in the code on 27 Nov):** guided workout player, E1 to E9 (`ff504aa`).
- **25 Nov 2026 (build guide Task 3, found in the code on 27 Nov):** "Make today work" sheet with all six options, plus sync-queue and encoding fixes (`147db3b`).
- **25 Nov 2026 (Task 3):** built the full Progress screen (`apps/web/screens/ProgressScreen.tsx`) covering Area G (`G1` to `G4`, `G6`): summary stats strip (completed workouts, session streak, full weeks), 4-tab switcher (**Streak**, **Path**, **History**, **Points**), streak goal selector (`Off`, `2`, `4`, `8` weeks), Monday-first month streak calendar with done ticks, protected shields, today/planned rings, and zero red failure marks, level roadmap with the user's avatar on their current stage, week-grouped history (no health answers shown), and the `60 base, 117 max` weekly points guide. Extracted pure calendar/history helpers to `apps/web/utils/progressHelpers.ts` with 4 unit tests in `progressHelpers.test.ts` (208 app tests passing).
- **25 Nov 2026 (Task 2):** added `isWorkoutDoneToday` and `countDoneThisWeek` in `apps/web/utils/streaks.ts` (with 5 new unit tests in `streaks.test.ts`, bringing app tests to 199 passing). Updated `HomeScreen` in `apps/web/App.tsx` so finished sessions show the **"Done for today"** forest card (with Ayo cheering, weekly count, streak, and next workout card, without the start button) and added **offline**, **sync waiting**, **loading skeleton**, and **error (with Try again)** states.
- **25 Nov 2026 (Task 1):** built the 4-tab app shell (`Today`, `Progress`, `Library`, `Me`) with `@react-navigation/bottom-tabs`, a bottom bar on phones (`< 768px`), and a `248px` Forest Adire side menu on wide screens (`>= 768px`). Added `ProgressScreen` (first version with `StreakCard` and this week's list), `MeScreen` (first version with avatar, nickname, "Your plan", "Change my avatar", and "Retake the questionnaire"), and `ChangeAvatarScreen`.
- **25 Nov 2026 (Task 0):** kept and fixed `weeklyProgression.ts` and `weeklyProgression.test.ts` (`57c1f82`), extracted the 15 UI 2.0 round 3 prototype files into `Design source/ui-2.0-prototype/` (`3d8e8bd`), verified all 4 baseline checks (449 tests passing, 0 TypeScript errors), and committed the build guide (`c7412c7`).
- **24 Nov 2026:** UI 2.0 first pass built into the app (commit `9b794f8`).
  - Covered: tokens, fonts, shared components, Home, check-in, workout, Library, exercise detail, focus workouts, teen consent.
- **24 Nov 2026:** Gemini UI brief and paste files (`c106a74`, `f044350`).
- **24 Nov 2026:** UI 2.0 prototype round 3 (116 screens) made and checked.
- **24 Nov 2026:** build guide and this log written.

## Latest checks (28 Nov 2026; VERIFIED)

- Plan templates: `Ran 167 tests ... OK`
- Decision Model: `Ran 89 tests ... OK`
- API: `Ran 6 tests ... OK` (`apps.api.test_cors apps.api.test_checkin`, from the project folder)
- App: `Test Files 15 passed (15)`, `Tests 180 passed (180)`
- Type check: `0 errors`
- Web build: `npx expo export --platform web` with no errors

## Baseline checks (25 Nov 2026)

- Plan templates: `Ran 167 tests ... OK`
- Decision Model: `Ran 88 tests ... OK`
- App: `Tests 208 passed (208)`
- Type check: `0 errors`

## Decisions the owner made

- **25 Nov 2026:** Install `@react-navigation/bottom-tabs` for the tab bar; show the `248px` Forest Adire side menu on wide screens (`>= 768px`) and bottom tabs on phones (`< 768px`); reuse the avatar picker in a dedicated `ChangeAvatarScreen` opened from the Me tab.
- ~~**25 Nov 2026:** Keep `apps/web/utils/weeklyProgression.ts` and `apps/web/utils/__tests__/weeklyProgression.test.ts` (21 Nov 2026 rules) and fix the 3 TypeScript errors.~~ Changed 28 Nov 2026: only the levels and the offline copy of rating a move are kept; the weekly review runs on the API.
- **28 Nov 2026:** the check-in uses the API first, with the phone's copy only as the offline backup.
- **Look:** UI 2.0 "Fresh green, evolved" (23 Nov 2026).
- **Workflow:** step-by-step vibe coding (the AI gives code, the owner pastes, tests and commits), and Claude reviews.
- **Product decisions:** the facts in section 9 of the build guide.

## Open questions

See the build guide, section 4.4 (11 questions). Move each one here, with its answer, when the owner decides.

## Problems found

- Check-in sync returns 401 "Not authenticated" (no real accounts yet).
- Icons show only on the web until `react-native-svg` is added.
- Owner noted a few Task 1 UI items to fix and will share a compiled list later.

## Ideas for later

- (none yet)
