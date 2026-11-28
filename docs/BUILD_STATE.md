# Build state

**The single source of truth for what's done, broken and next** (`docs/AI_RULES.md`, rule 3). Update it after every step, in the same commit as the step.

- **Last updated:** 27 Nov 2026, by Claude, from branch `dev` at commit `147db3b` (25 Nov 2026).
- **How it was checked:** every command in the Evidence column was run on a clean clone on 27 Nov 2026 (Linux, Python 3.13, Node 22). The owner's computer (Windows, Python 3.14 in `.venv314`) wasn't used. Results there should match, but that's **NEEDS CONFIRMATION** until the owner runs them.
- **Tags:** VERIFIED means a command was run and its output seen. NEEDS CONFIRMATION means it wasn't, or only the owner knows.

## Status per component

| Component | Status | Files | Evidence (27 Nov 2026) |
| --- | --- | --- | --- |
| Plan engine (Python reference) | DONE | `Plan templates/plan_picker.py`, `template_tools.py`, `today_session.py`, `focus_workouts.py`, `templates.json`, `goal_variants.json`, `focus_workouts.json` | VERIFIED: `python -m unittest discover -p "test_*.py"` in `Plan templates` gives `Ran 167 tests ... OK`. `python plan_picker.py` gives `0 problems` |
| Template checks | DONE, with 4 known gaps | `Plan templates/template_tools.py`, `Template check report.md` | VERIFIED: `python template_tools.py` gives `24 plans. 0 plan issues, 4 swap-test gaps, 0 trimming problems`. The 4 gaps: `std-2/3/4/5-gentle` with a knee injury are short on thighs. Same as the committed report |
| Decision model (check-in, progression, streaks) | DONE | `Decision Model/daily_adjustments.py`, `weekly_progression.py`, `streaks.py` | VERIFIED: `python -m unittest discover -p "test_*.py"` in `Decision Model` gives `Ran 88 tests ... OK` |
| 400-person model test | DONE | `Decision Model/model_test_report.py`, `goal_effect_report.py`, `Reports/` | VERIFIED: `360 plans, 353 different weeks, 0 crashes, safety 0, time 0, coverage 0, Gentle max sets 0`. Goal effect: `400 people -> 360 plans, 351 different plans` |
| Exercise library | DONE | `Exercise library/exercises.json` (74 exercises), `library_tools.py` | VERIFIED: `python library_tools.py check` gives `74 exercises, 0 tag problems`. Trainer approval is reported by the owner, not independently checked (NEEDS CONFIRMATION, see `Plan engine.md`) |
| API (FastAPI) | PARTIAL | `apps/api/main.py`, `requirements.txt`, `test_cors.py` | VERIFIED: starts with `python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000` from the project root. `GET /` reports 74 exercises and 24 templates; `/health`, `/v1/content/bundle` and `/v1/focus-workouts` answer 200; `POST /v1/plan/pick` with empty answers returns `safety_answers_required`. `python -m unittest apps.api.test_cors` gives 3 tests OK. Not built: database, real accounts |
| App: type check | DONE | `apps/web/tsconfig.json` | VERIFIED: `npx tsc --noEmit -p .` in `apps/web` gives 0 errors |
| App: unit tests | DONE | `apps/web/utils/__tests__/` (13 files) | VERIFIED: `npx vitest run` gives `Tests 225 passed (225)` |
| App: install from a clean clone | BROKEN | `apps/web/patches/react-native+0.88.1.patch`, `package.json` (`postinstall`) | VERIFIED: `npm ci` prints `**ERROR** Failed to apply patch for package react-native ... could not be parsed`. The patch was hand-written (its `index 1234567..abcdefg` line is a placeholder). The install still finishes, and the web build and dev bundle still build, so what the missing patch changes in the browser is NEEDS CONFIRMATION |
| App: web build | DONE | `apps/web/` | VERIFIED: `npx expo export --platform web` writes `dist/` with no errors. The dev server serves the bundle (HTTP 200) |
| App: 4-tab shell (Today, Progress, Library, Me) | DONE | `App.tsx`, `components/AppTabBar.tsx`, `screens/MeScreen.tsx`, `screens/ChangeAvatarScreen.tsx` | VERIFIED: files exist; commit `c6b5b50`. Owner noted Task 1 UI items still to fix (`PROGRESS LOG.md`, Problems found) |
| App: "Done for today" and system states | DONE | `App.tsx`, `utils/streaks.ts` | VERIFIED: commit `a450b9c`; covered by `streaks.test.ts` |
| App: Progress screen | DONE | `screens/ProgressScreen.tsx`, `utils/progressHelpers.ts` | VERIFIED: commit `6b83c50`; covered by `progressHelpers.test.ts` |
| App: guided workout player (E1 to E9) | PARTIAL | `screens/WorkoutScreen.tsx`, `utils/workoutPlayer.ts` | VERIFIED: commit `ff504aa`; covered by `workoutPlayer.test.ts`. Not in the progress log, and the open question on early finishes (build guide 4.4, question 1) has no recorded answer, so whether it's finished is NEEDS CONFIRMATION |
| App: "Make today work" sheet | PARTIAL | `components/MakeTodayWorkSheet.tsx`, `utils/todaySession.ts` | VERIFIED: added in commit `147db3b`; covered by `todaySession.test.ts`. Not in the progress log, so which of its 6 options are done is NEEDS CONFIRMATION |
| App: check-in sync | PARTIAL | `utils/offlineQueue.ts` | VERIFIED: commit `147db3b` gates sync on a stored token. There are no real accounts, so the server answers 401 "Not authenticated" (`PROGRESS LOG.md`) |
| App: TypeScript engine copy | PARTIAL | `utils/planEngine.ts`, `templateTools.ts`, `weeklyProgression.ts`, `dailyAdjustments.ts`, `libraryTools.ts` | `PROGRESS LOG.md` says it's behind the Python engine. Plans come from the API (`POST /v1/plan/pick`) |
| App: phone icons | PARTIAL | `components/ui.tsx` | Icons draw on the web only until `react-native-svg` is added (build guide 7.2) |
| Launcher | DONE on Windows | `Start-WorkoutApp.ps1` | Read, not run (it's PowerShell for Windows). NEEDS CONFIRMATION on the owner's computer |
| Accounts, database, leaderboard, community, admin site | NOT STARTED | `Backend and database.md`, `Community (12 Nov 2026).md` | Build guide 10, "Later tasks (blocked)" |
| Offline screens download | BROKEN | `Design source/tools/refresh_download.ps1`, `export.py`, `lib.py` | VERIFIED by reading: the paths are hard-coded to old temporary folders (`C:\Users\HP\AppData\Local\Temp\claude\...`) and the date is fixed at 12 Nov 2026 |
| 1-day plans | NOT STARTED (waiting) | `Plan templates/1-day plans (proposal, 12 Nov 2026).md` | Waiting for trainer approval |

## Stopped at

**NEEDS CONFIRMATION.** The records disagree:
- `Coding tasks/PROGRESS LOG.md` says "Task 2, step 3 of 3 (complete). Next: Task 3, step 1 of 3: Progress". But its own "Done" list has Task 3 (the Progress screen) done on 25 Nov.
- The last two commits (`ff504aa` workout player, `147db3b` "Make today work", sync and encoding fixes, both 25 Nov) aren't in the progress log at all.
- The progress log numbers tasks differently from the build guide. The log's Task 3 is the Progress screen, which is Task 7 in build guide section 10. The workout player is Task 4 in the guide.

**Last verified point:** commit `147db3b` (25 Nov 2026), `fix(web): repair UI copy encoding and let the sync queue drain`, in `apps/web/utils/offlineQueue.ts` and `components/MakeTodayWorkSheet.tsx`.

## Decisions made

The dated decisions from before 27 Nov 2026 are in `Coding tasks/PROGRESS LOG.md` ("Decisions the owner made") and in build guide section 9. They're not copied here, so there's only one copy.

- **27 Nov 2026, stated by user:** these standing rules apply to every AI working on the project (`docs/AI_RULES.md`).
- **27 Nov 2026, stated by user:** work on `dev`, and send doc changes as a pull request into `dev`.
- **27 Nov 2026, stated by user:** keep `docs/BUILD_STATE.md` and `docs/USER_PROFILE.md`.
- **27 Nov 2026, stated by user:** keep the docs up to date with correct file paths, and remove files that aren't needed. Each removal needs the owner's OK first.

## Next 3 actions

1. **Owner:** confirm where work stopped (the questions under "Stopped at"), so this file and the progress log can name the current task.
2. **Fix the broken install:** remake `apps/web/patches/react-native+0.88.1.patch` with `npx patch-package react-native` after editing the file in `node_modules`, or remove the patch if the web error no longer happens. Owner's OK needed (it changes app setup).
3. **Owner:** run the checks in build guide section 6.2 on the Windows computer and confirm the results match the table above.
