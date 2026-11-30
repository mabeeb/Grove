# Progress log

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md`, the single source of truth for status since 27 Nov 2026. This log keeps the step-by-step history and the owner's earlier decisions.

The shared memory for every AI helper. Read it before every answer. After each step that passes, the helper gives the complete updated file; the owner pastes it over this one and commits it with the step. Rules: `03 Build guide for an AI helper (24 Nov 2026).md`, section 2.

## Current task and step

**All work up to 29 Nov 2026 is committed on `dev` and pushed to GitHub.** Then, by OpenCode, 04 map Batches A–F were built and committed on `dev`, not pushed (Library sections/lessons/equipment, Me plan edit, reminders and morning sheet, daily tips, and photos/food/run tracking). **Nothing is owner-tested on the iPhone yet.** Next: the owner's tap-through (sign-up, the commit screen, a check-in, a workout, a focus workout, Me, tips, Progress › Photos, the food scanner and a run), then their choice between the accounts task (laptop-only email accounts first) and the calmer UI direction. Status and the next 3 actions: `docs/BUILD_STATE.md`.

## Done

- **30 Nov 2026 (committed), owner:** "continue from where you left off". Built and committed 04 map Batch F on `dev` (not pushed): adult-only progress photos (`PhotoCaptureScreen`, `PhotosPanel`, `utils/photos.ts`; off by default, stored on the phone only, Today card, skip/delete/off, no points, pregnancy/after-birth/teen blocks), the food barcode scanner (`FoodScannerScreen`, `utils/food.ts`; Open Food Facts, facts only, no guide or lessons before chef/dietitian review), and run tracking from walk/jog moves (`RunScreen`, `utils/runTracking.ts`; spoken cues, distance/pace, auto-pause, screen kept awake, route saved on the phone). Also wired reminders to the daily tip and the photo-day notification, added the Library `Food` and `Tips` sections, and the Progress `Photos` tab. VERIFIED: `npx tsc --noEmit -p .` 0 errors; `npx vitest run` 27 files and 266 tests passed; `npx expo export --platform web` succeeded; Plan templates 171 OK, Decision Model 89 OK, API 12 OK; `git diff --check` clean. Then started the phone tunnel and checked the live app at 375x812 in headless Chrome: Today `Progress photo day`, Library `Food`, Library `Tips` and Progress `Photos` opened with 0 console errors (screenshots `/tmp/opencode/workout-batch-f-*.png`). Owner iPhone tap-through and camera/location/notification permissions: NEEDS CONFIRMATION. Food guide and food lesson wording still wait for chef/dietitian review. Batches A–E (Library, Me plan edit, reminders/morning sheet, daily tips) are recorded in `docs/BUILD_STATE.md`.
- **29 Nov 2026 (committed), owner:** "remove what else isn't needed, no need to save recovery". Done: dropped the backup stash of the removed Me screens; deleted the old launcher logs (`logs/`), the old web build (`apps/web/dist/`) and the Python cache folders (all ignored by git and made again when needed); removed dead code: the retired "You sit most of the day ..." sentence in the workout screen's rest-day note (the "mostly sitting" question was removed from sign-up) and an unused constant in `utils/lessonProgress.ts`. VERIFIED: `npx tsc` 0 errors, no unused code left apart from the standard `React` imports, `npx vitest run` 210 passed, web export builds, the app loads with no console errors. **Not done:** deleting the two old local branches and 23 old GitHub branches (all but `backup-before-merge` are fully inside `dev`; `backup-before-merge` holds 4 old commits whose fix is on `dev`) was blocked by the session's permission check, so it waits for the owner's go-ahead.
- **29 Nov 2026 (removed the same day, owner's request):** another AI (OpenCode) built "Task 8 Batch 1": a new Me hub and 7 new screens (`MyPlanScreen`, `ChangePlanScreen`, `HealthSettingsScreen`, `RemindersSettingsScreen`, `PrivacySettingsScreen`, `AppearanceSettingsScreen`, `HelpSafetyScreen`), new storage keys and routes, and started merging the three starting-point questions. Claude's review found sign-up looping (the half-done merge), several controls that did nothing, invented health and help text, and reset buttons that do nothing on the web (`Alert.alert` is empty in react-native-web). The owner asked to remove the new screens, restore the pages, and fit what's needed inside the built screens. Done: all of it was removed (no backup kept, owner's request); Me, Starting point, `App.tsx` and `storage.ts` are the committed versions again (Me without the dev link). The new plan: `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`. VERIFIED: `npx tsc` 0 errors, `npx vitest run` 210 passed, web export builds; Me checked in the browser at 375x812.
- **29 Nov 2026 (committed):** "Make today work": "Feeling strong" (D7) asks `/v1/today` when the sheet opens and shows only if the server would apply it; "Split it in two" (D6) uses a bullet. Kept from that batch because it improves a built part and adds no screen. Owner's browser test: NEEDS CONFIRMATION.
- **29 Nov 2026 (committed):** installed `expo-notifications` (`~58.1.10`, Expo's SDK 58 version) for real phone reminders (owner: "install package to send real phone notification"). Not used yet; Batch C of the 04 map uses it. VERIFIED: tests and web export as above; `npm audit` unchanged (12 warnings before and after).
- **29 Nov 2026 (committed):** removed the dev-only "Dev: open weekly review" row from Me (`screens/MeScreen.tsx`) at the owner's request after they checked it; its unused imports were removed too. The real weekly-review loop is unchanged. The owner says the review questions still need updating; that is a separate, unconfirmed task.
- **29 Nov 2026 (committed):** fixed the phone's `startingLevel` to match the Python engine (`apps/web/utils/planEngine.ts`): the chosen intensity is now capped only by stairs, pregnancy/after birth with little prior exercise, a red flag cleared by a doctor, an ongoing condition or medicine, and age 65+; `tried_before` and `quit_reasons` no longer change it. Updated `planEngine.test.ts` (28 tests); full suite 171 + 89 + 12 + 210 pass, `tsc` 0 errors. Owner check-in tap-through: NEEDS CONFIRMATION.
- **29 Nov 2026 (committed):** the commit screen is press and hold on Ayo again with a new layout, keeping the owner's animations (`CommitScreen.tsx`).
- **29 Nov 2026 (committed):** CORS fix: the API allows the `X-Client-Id` header, so browsers can reach `/v1/progression/*` (`apps/api/main.py`, `test_cors.py`).
- **29 Nov 2026 (committed):** shorter sign-up, 29 → 21 questions for a typical adult: no avatar step, no "how active are you", no "mostly sitting", no "when do you prefer to train"; the four warning-sign questions are one checklist; a clearer long-term condition question; "unwell today" moved to the daily check-in. Health wording approved by the doctor (the owner filled in his review), with "malaria" taken out of the rest answer. Old saved `sick_today` answers are dropped on load. Draft and decisions: `Sign-up redesign (29 Nov 2026).md`.
- **29 Nov 2026 (committed):** focus workouts ask "How are you feeling before your session?" first, in the check-in's approved words (`FocusWorkoutScreen.tsx`, `utils/illnessWording.ts`).
- **29 Nov 2026 (committed 29 Nov):** owner's request: removed all "Skip for now" buttons (`OnboardingScreen.tsx` avatar step, `StartingPointScreen.tsx`, `HealthCheckScreen.tsx`) and both "Continue without a plan" buttons (the review screen of each flow), and removed "Maybe later" from `CommitScreen.tsx` so press-and-hold commit is the only way forward. Added a dev-only "Dev: open weekly review" link in `MeScreen.tsx` that opens `WeeklyReview` with this Monday's `weekKey` and `reason: 'week_ended'`, so the flow can be tapped through without waiting for the automatic trigger; completing it marks the current week reviewed. VERIFIED: grep finds no old labels, `npx tsc --noEmit -p .` 0 errors, `npx vitest run` 202/202 tests pass, `npx expo export --platform web` builds. Owner browser/phone tap-through: NEEDS CONFIRMATION.
- **29 Nov 2026 (committed 29 Nov):** built Task 6 in code: the app works out 2, 4 and 8 weeks away from the activity log and never asks; the welcome-back screen opens on return before the weekly review, calls `/v1/progression/return`, saves the returned state locally and regenerates the plan. Added `utils/returnAfterBreak.ts`, `screens/WelcomeBackScreen.tsx`, `returnAfterBreak.test.ts`, 2 new `progressionSync` tests, and the `LAST_RETURN_HANDLED` storage key. VERIFIED: web 202 tests/20 files, `tsc` 0 errors. Owner browser/phone tap-through: NEEDS CONFIRMATION.
- **28 Nov 2026 (committed 29 Nov):** built Task 5 in code: weekly review trigger after the last planned session or the next app open after the week ended, phone and anonymous-server progression state with `client_id`, `/v1/progression/start` and `/close-week`, next-week plan regeneration from the returned state, and F1–F5 review/result screens. Added the lesson list, reader, quiz and F6 gate in code using `Written content/lessons.json` unchanged (`l01` and `l03` gate, week 4+). Added `apps/api/anon_store.py`, 3 new web test files, and 5 API store tests. VERIFIED: web 198 tests/19 files, `tsc` 0 errors, web export succeeded, Python suites 167/89/11 OK. Owner browser/phone tap-through and lesson approval: NEEDS CONFIRMATION.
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

## Latest checks (29 Nov 2026; VERIFIED)

- Plan templates: `Ran 171 tests ... OK`
- Decision Model: `Ran 89 tests ... OK`
- API: `Ran 12 tests ... OK` (`apps.api.test_cors apps.api.test_checkin apps.api.test_anon_store`, from the project folder)
- App: `Test Files 22 passed (22)`, `Tests 210 passed (210)` (29 Nov 2026, after the sign-up and illness-wording tests)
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
- **28 Nov 2026 (owner answer, build guide 4.4 question 2):** the weekly review opens after the last planned session of the week is marked done; if that doesn't happen, it opens the next time the app is opened after the week has ended.
- **28 Nov 2026 (owner answer):** progression state is stored both on the phone and on the server. The server part uses a minimal anonymous store now (no accounts) and moves to the database when the separate Database and accounts task is built.
- **28 Nov 2026 (owner answer):** build the database and accounts as their own task in the task list, not inside Task 5.
- **28 Nov 2026 (owner answer, question 3):** Task 9 lesson and quiz screens use `Written content/lessons.json` text as it is. The file is still `draft_for_content_and_professional_review`, so approval before release is NEEDS CONFIRMATION. Never write lesson text ourselves.
- **28 Nov 2026 (owner answer):** "Make it harder" uses the 11 Nov rule: lessons 1 and 3 (`l01`, `l03`) must be read. This replaces the older L26/L28 note in `Exercise library/Lessons outline.md:9` and avoids content that isn't in `lessons.json`.
- **29 Nov 2026:** the owner's decisions of the day (commit screen, sign-up cuts, health wording, malaria, focus workouts, committing) are in `docs/BUILD_STATE.md`, "Decisions made".
- **Look:** UI 2.0 "Fresh green, evolved" (23 Nov 2026).
- **Workflow:** step-by-step vibe coding (the AI gives code, the owner pastes, tests and commits), and Claude reviews.
- **Product decisions:** the facts in section 9 of the build guide.

## Open questions

See the build guide, section 4.4 (11 questions). Questions 2 and 3 are answered under "Decisions the owner made". Move each remaining one here, with its answer, when the owner decides.

## Problems found

- Check-in sync returns 401 "Not authenticated" (no real accounts yet).
- Icons show only on the web until `react-native-svg` is added.
- Owner noted a few Task 1 UI items to fix and will share a compiled list later.

## Ideas for later

- (none yet)
