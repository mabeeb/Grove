# Build state

**The single source of truth for what's done, broken and next** (`docs/AI_RULES.md`, rule 3). Update it after every step, in the same commit as the step.

- **Last updated:** 28 Nov 2026, by Claude, on branch `docs/new-features-answers` (PR into `dev`): recorded the owner's answers on the new features plan.
- **How it was checked:** every command in the Evidence column was run on a clean clone on 27 Nov 2026 (Linux, Python 3.13, Node 22, Chrome). The owner moved to Linux on 27 Nov 2026 (stated by user); their own computer hasn't run these yet, so matching results there are **NEEDS CONFIRMATION**.
- **Tags:** VERIFIED means a command was run and its output seen, or the code was read. NEEDS CONFIRMATION means it wasn't, or only the owner knows.

## Status per component

| Component | Status | Files | Evidence (27 and 28 Nov 2026) |
| --- | --- | --- | --- |
| Plan engine (Python reference) | DONE | `Plan templates/plan_picker.py`, `template_tools.py`, `today_session.py`, `focus_workouts.py`, `templates.json`, `goal_variants.json`, `focus_workouts.json` | VERIFIED: `../.venv314/bin/python -m unittest discover -p "test_*.py"` in `Plan templates` gives `Ran 167 tests ... OK`. `plan_picker.py` gives `0 problems` |
| Template checks | DONE, with 4 known gaps | `Plan templates/template_tools.py`, `Template check report.md` | VERIFIED: `24 plans. 0 plan issues, 4 swap-test gaps, 0 trimming problems`. The gaps: `std-2/3/4/5-gentle` with a knee injury are short on thighs. Same as the committed report |
| Decision model (check-in, progression, streaks) | DONE | `Decision Model/daily_adjustments.py`, `weekly_progression.py`, `streaks.py` | VERIFIED: `Ran 89 tests ... OK` (28 Nov 2026, with the parity-case check) |
| 400-person model test | DONE | `Decision Model/model_test_report.py`, `goal_effect_report.py`, `Reports/` | VERIFIED: `360 plans, 353 different weeks, 0 crashes, safety 0, time 0, coverage 0, Gentle max sets 0`; goal effect `400 people -> 360 plans, 351 different plans` |
| Exercise library | DONE | `Exercise library/exercises.json` (74), `library_tools.py` | VERIFIED: `74 exercises, 0 tag problems`. Trainer approval is reported by the owner, not independently checked (see `Plan engine.md`) |
| API (FastAPI) | PARTIAL | `apps/api/main.py`, `requirements.txt`, `test_cors.py`, `test_checkin.py` | VERIFIED: starts with `.venv314/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000` from the project folder; `/`, `/health`, `/v1/content/bundle`, `/v1/focus-workouts` answer 200; `POST /v1/plan/pick` with empty answers returns `safety_answers_required`; `-m unittest apps.api.test_cors apps.api.test_checkin` gives 6 tests OK. Not built: database, real accounts |
| Linux launcher | DONE | `start-workout-app.sh` (added 27 Nov 2026) | VERIFIED: from a fresh copy it made `.venv314`, installed the packages, answered on 8000 and 8081, sent the right CORS header, and Ctrl+C stopped both. `--lan` not tried (no Wi-Fi on the test machine): NEEDS CONFIRMATION |
| App: clean install | DONE | `apps/web/package.json`, `package-lock.json`, `metro.config.js` | VERIFIED: `npm ci` gives `added 574 packages`, no errors, with no patches or `postinstall` step. React Native is used as installed: `npx expo export --platform android --dev` and `--platform ios` build, and the web app loads in dev mode in headless Chrome with no console errors. A real phone build (Expo Go or EAS) hasn't been tried: NEEDS CONFIRMATION |
| App: type check | DONE | `apps/web/tsconfig.json` | VERIFIED: `npx tsc --noEmit -p .` gives 0 errors |
| App: unit tests | DONE | `apps/web/utils/__tests__/` (15 files) | VERIFIED: `npx vitest run` gives `Test Files 15 passed (15)`, `Tests 180 passed (180)` (28 Nov 2026: the old on-device plan code and its 63 tests were removed; parity, API-first and 6 "Feeling strong" tests added) |
| App: web build | DONE | `apps/web/` | VERIFIED: `npx expo export --platform web` writes `dist/` with no errors |
| Task 0: clean starting point | DONE | — | VERIFIED: commit `c7412c7` (25 Nov) |
| Task 1: 4-tab shell | DONE | `App.tsx`, `components/AppTabBar.tsx`, `screens/MeScreen.tsx`, `screens/ChangeAvatarScreen.tsx` | VERIFIED: commit `c6b5b50`. The owner noted UI items to fix and will share a list (`PROGRESS LOG.md`) |
| Task 2: "Done for today" and system states | DONE | `App.tsx`, `utils/streaks.ts` | VERIFIED: commit `a450b9c`; `streaks.test.ts` |
| Task 3: "Make today work" | DONE in code | `components/MakeTodayWorkSheet.tsx`, `utils/todaySession.ts` | VERIFIED by reading the code: all six options (D2 short on time, D3 swap, D4 move a session, D5 somewhere different, D6 split, D7 feeling strong) through `/v1/today` and `/v1/today/swap-options`; `todaySession.test.ts` passes. Commit `147db3b`. **28 Nov 2026:** "Feeling strong" (D7) is now shown only after today's real check-in says `fine` with energy 4 or more and no health answer or shorter session blocks it (`feelingStrongBlockedReason()` in `utils/todaySession.ts`, the same rule as `_feeling_strong_blocked()` in `Plan templates/today_session.py`; 6 tests). It no longer sends a made-up check-in, and the server still makes the final call. VERIFIED by tests. The app doesn't track easier weeks yet, so that block is left to the server until Task 5. Owner's browser test: NEEDS CONFIRMATION |
| Task 4: guided workout player | DONE in code | `screens/WorkoutScreen.tsx`, `utils/workoutPlayer.ts` | VERIFIED by reading the code: E1 warm-up to E9 complete, including rest timer, pause, "Something hurts", find your load, cool-down, rating each move (`/v1/progression/move-feedback`) and ending early; `workoutPlayer.test.ts` passes. Commit `ff504aa`. **27 Nov 2026:** E9 now offers "Do an extra workout" (opens the focus workouts in Library) after a completed session or one ended early without pain; never after pain, a safety stop, "Go lighter today" or before Part 2 of a split (`canOfferExtraWorkout()`, 6 tests; the web build includes it). Tapping through it in a browser: NEEDS CONFIRMATION. Owner's browser test: NEEDS CONFIRMATION |
| Task 5: weekly loop | NOT STARTED | — | VERIFIED: no screen calls `/v1/progression/start` or `/close-week`. The weekly review will use the API; the app's old TypeScript `closeWeek` was removed on 28 Nov 2026 |
| Task 6: back after a break | NOT STARTED | — | VERIFIED: nothing calls `/v1/progression/return` |
| Task 7: Progress tab | DONE except badges and leaderboard | `screens/ProgressScreen.tsx`, `utils/progressHelpers.ts` | VERIFIED: commit `6b83c50` (logged as "Task 3"). Badges and the leaderboard wait for decisions |
| Task 8: Me tab, full | PARTIAL (first version) | `screens/MeScreen.tsx` | VERIFIED: avatar, nickname, Your plan, Change my avatar, Retake. No reminders, privacy, appearance, language or help |
| Task 9: Library additions | NOT STARTED | — | VERIFIED: no lesson or quiz screens |
| Task 10: Sign-up additions | NOT STARTED | — | VERIFIED: no "Before the health questions" or reminders opt-in screen |
| App: check-in sync | PARTIAL | `utils/offlineQueue.ts` | No real accounts, so the server answers 401 "Not authenticated" (`PROGRESS LOG.md`) |
| App: plan picker | DONE (API only) | `utils/UserContext.tsx` `regeneratePlan`, `utils/planEngine.ts` `fetchPlan`, `apps/api/main.py` `/v1/plan/pick` | VERIFIED 28 Nov 2026: `regeneratePlan` calls `fetchPlan`, which posts to `/v1/plan/pick`; the API runs `Plan templates/plan_picker.py` `pick()`. The old on-device plan maker (`generatePlan()` and the plan-building half of `templateTools.ts`) and the old weekly review (`closeWeek`, `progressedDose`, `adjustedDose`, `regionFeedback`, `afterBreak` in `weeklyProgression.ts`) were removed on 28 Nov 2026 (owner's request) |
| App: check-in and move ratings | DONE in code: API first, phone copy offline (28 Nov 2026) | `utils/checkinHelpers.ts` `evaluateCheckIn`, `screens/CheckinScreen.tsx`, `utils/workoutPlayer.ts` `submitMoveRatings`, `apps/api/main.py` `/v1/checkin/evaluate` | VERIFIED by tests: the check-in asks `POST /v1/checkin/evaluate` (now on today's session items) and the ratings ask `POST /v1/progression/move-feedback`; offline, a timeout or a server error uses the phone copy (`utils/__tests__/apiFirst.test.ts`, 5 tests; `apps/api/test_checkin.py`, 3 tests). Owner's choice, 28 Nov 2026. Tapping through it in a browser: NEEDS CONFIRMATION |
| App: offline copies of the rules | DONE, kept matching | `utils/dailyAdjustments.ts`, `utils/weeklyProgression.ts` `moveFeedback`; cases in `Decision Model/parity/`, made by `Decision Model/make_parity_cases.py` | VERIFIED: `utils/__tests__/parity.test.ts` gives the same decisions as the Python rules in 720 check-in cases and 160 rate-a-move cases; `Decision Model/test_parity_cases.py` fails if the cases are out of date. Still on the phone only: the safe-swap pick after a check-in (`checkinHelpers.ts` `selectSafeReplacement`) and the answer checks (`planEngine.ts` `buildVerifiedUserProfile`) |
| App: phone icons | PARTIAL | `components/ui.tsx` | Icons draw on the web only until `react-native-svg` is added |
| Screens download | DONE on Linux | `Design source/tools/refresh_download.sh`, `export.py`, `lib.py` | VERIFIED 27 Nov 2026: 194 of 194 screenshots, a 24 MB zip and a 12 MB PDF |
| Accounts, database, leaderboard, community, admin site | NOT STARTED | `Backend and database.md`, `Community (12 Nov 2026).md` | Build guide 10, "Later tasks (blocked)". **When accounts are built:** plans already work with or without sign-in (`get_optional_user`, `apps/api/main.py`), but a token that is sent must be valid, so an expired token makes `/v1/plan/pick` fail. The app must refresh the token or retry without it (VERIFIED by reading the code, 28 Nov 2026) |
| Engine tasks from the 17 Nov brief | NOT STARTED | `Coding tasks/02 Handoff brief for an AI helper (17 Nov 2026).md`, Part E | VERIFIED 28 Nov 2026: Task 5, variety without randomness (no `Plan templates/equivalents.json`, no `variant_seed` in `plan_picker.py`); Task 6, split reviewer notes from user tips (`exercises.json` cautions still include a reviewer note, "Fills the ... slot"); Task 7, the backend foundation. Tasks 1 to 4 of that brief are done (report tools, goal effect report, focus options, goal variants). Not in the build guide's task list: when to do them is the owner's call |
| 1-day plans | NOT STARTED (waiting) | `Plan templates/1-day plans (proposal, 12 Nov 2026).md` | Waiting for trainer approval |
| New features (owner's ideas, 28 Nov 2026): camera coach (V2), run tracking, streak points with no fixed cap, food scanner, progress photos, automated daily tips, daily pop-ups | NOT STARTED (planned only) | `New features plan (28 Nov 2026).md` | VERIFIED: nothing built; the plan only. After build guide Tasks 5 and 6 (owner, 28 Nov 2026). The proposed points numbers (section 5) and 6 more questions (section 12) wait for the owner. `screens/ProgressScreen.tsx` still shows "117 max": change it once the numbers are approved |

## Stopped at

**Task 4 (the guided workout player) is the last task built.** VERIFIED from the code and commits: Tasks 0 to 4 and the Progress screen from Task 7 are in the code, and nothing for Task 5 is. Since then (27 and 28 Nov 2026) the work has been docs, clean-up, the extra workout option and the API-first check-in (`Coding tasks/PROGRESS LOG.md`).

**Next in the build guide's order: Task 5, the weekly loop** (build guide section 10).

Still NEEDS CONFIRMATION from the owner:
- that Tasks 3 and 4 work in the browser (their "done when" lists need the owner's test);
- the "Option A" decision written in `utils/workoutPlayer.ts` ("ending early without pain leaves today open"): it isn't in the progress log.

## Decisions made

The dated decisions from before 27 Nov 2026 are in `Coding tasks/PROGRESS LOG.md` ("Decisions the owner made") and in build guide section 9. They're not copied here, so there's only one copy.

- **27 Nov 2026, stated by user:** these standing rules apply to every AI working on the project (`docs/AI_RULES.md`).
- **27 Nov 2026, stated by user:** work on `dev`, and send doc changes as a pull request into `dev`.
- **27 Nov 2026, stated by user:** keep `docs/BUILD_STATE.md` and `docs/USER_PROFILE.md`.
- **27 Nov 2026, stated by user:** keep the docs up to date with correct file paths.
- **27 Nov 2026, stated by user:** the owner moved to Linux: fix the react-native patch, and make the paths and commands in the docs and code work on Linux.
- **27 Nov 2026, stated by user:** delete `Plan templates/qa-results.json` and the one-off design scripts `update_9nov.py`, `update_9nov_b.py`, `update_11nov.py`, `pages_9nov.py` and `pages_community.py`. Done.
- **28 Nov 2026, stated by user:** delete the 6 old v4 review reports in `Decision Model/Reports/` (`validation_report.md`, `validation_report.json`, `Decision_Model_Testing_and_Analysis.md`, `reconciliation_notes.md`, `Literature_and_Decision_Model_Review.md`, `decision_model_evidence.json`) and `apps/web/LICENSE`. Done; references in `Start here.md` and `Sources/Sources.md` removed.
- **27 Nov 2026, stated by user:** don't add a rules note to every file. The entry files and the main docs point to `docs/AI_RULES.md`.
- **27 Nov 2026, stated by user:** work out where work stopped by checking the code (done above).
- ~~**27 Nov 2026, stated by user:** the project is in `~/Downloads` on Linux.~~ Changed 28 Nov 2026, stated by user (with a screenshot): the project is `~/Documents/workout-app`.
- **27 Nov 2026, stated by user:** add an option for an extra workout when a workout is finished early. Done: shown after a completed session and after ending early without pain. The "ending early leaves today open" rule is unchanged.
- **27 Nov 2026, stated by user:** merge everything once it's ready. PR #1 (`e71b339`) and PR #2 (`5abd84d`) merged.
- **28 Nov 2026, stated by user:** remove old and duplicate code and outdated files, and remove notes about issues that are already fixed: "remove the old and let work with the new; apply that to all aspects". Done: the old on-device plan maker and weekly review, `AI_HANDOFF.txt`, `Coding tasks/01`, the broken `refresh_download.ps1` and `shots.ps1`, and the fixed-issue notes in the docs.
- **28 Nov 2026, stated by user (decision card):** the check-in uses the API first, with the phone's copy only as the offline backup ("API first, offline backup"). Done, with shared parity tests. Consequence: making a plan, including the first one, needs the server (not an account).
- **28 Nov 2026, stated by user:** delete `Start-WorkoutApp.ps1` (the Windows launcher), `Full chat - workout app.md`, `Gemini UI brief (24 Nov 2026).md` with its 17 paste files, and `Audit (7 Nov 2026).md`. Done; the Windows launcher's test, the build guide's Windows section and the references were removed. The audit's 12 accepted rules stay in `Design decisions (7 Nov 2026).md`, section 11.
- **28 Nov 2026, stated by user (decision card):** merge the new features plan (PR #10). Done.
- **28 Nov 2026, stated by user:** answers on the new features plan: new features after build guide Tasks 5 and 6; the AI coach is V2 (a virtual coach); streaks add points with no fixed weekly cap, other tasks give fewer; add the food scanner, a daily encouragement pop-up and a daily check-in and workout pop-up; add the safe progress photo; automated daily tips; camera heart rate stays as a draft, to be decided; iPhone with Expo Go. This changes three 23 Nov decisions (streak points, food scanner, body photos); `Upgrades from Simple and Liftoff (23 Nov 2026).md` and the points docs now say so. Details: `New features plan (28 Nov 2026).md`, section 0.1.

## Next 3 actions

1. **Owner:** on the Linux computer, run `./start-workout-app.sh` and the tests in build guide section 6.2, and try Tasks 3 and 4 in the browser. Say if anything differs from this file.
2. **Owner:** confirm the "end early" rule in `utils/workoutPlayer.ts` (Option A, kept as it is), and that the extra workout option should also show after a full session, not only after ending early.
3. **Owner:** approve the points numbers and answer the 6 questions in `New features plan (28 Nov 2026).md`, section 12.
4. **Start Task 5, the weekly loop** (build guide section 10), after asking the owner its open question: when the weekly review opens (build guide 4.4, question 2).
