# Workout App: Overview for a New Agent

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md`.

Updated 21 Nov 2026; current code/status is `dev` at `ac5188f`. Read this first, then `AI_HANDOFF.txt` (a one-page summary) and `Start here.md` (the file map and open questions). Where this file and an older document disagree, the newest dated decision wins. The decisions are in `Decisions and pre-build (11 Nov 2026)/` and at the top of `Design decisions (7 Nov 2026).md`.

**Links:**
- **Repository** (private): https://github.com/mabeeb/workout-app
- **Design canvas** (194 screens, version 81): https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
- **On the owner's computer:** the owner moved to Linux on 27 Nov 2026; the project is in `~/Downloads` (stated by the owner); the exact folder is NEEDS CONFIRMATION (`find ~/Downloads -maxdepth 4 -name "Plan engine.md"` prints its path). Until then it was `C:\Users\HP\Downloads\Workout App\Workout App Project` on Windows.

---

## 1. The end goal

A **home-first workout app for Nigeria**, on phone and laptop, that gives each person a **safe, personal weekly plan** of bodyweight and household-item exercises. It adjusts the plan day by day and week by week, and keeps people coming back with points, a leaderboard, lessons and a community.

- **Who it's for:** beginners to regular exercisers aged 13 and over, including people 65+, pregnant women and women after birth (with stricter rules). Under 13s can't use it.
- **Where people train:** at home, in a small room or with more space, indoors or outside, with little or no equipment.
- **What makes it different:**
  - **Safety first, and the plan is never improvised.** Every exercise comes from a library the owner's trainer reviewed, filtered by the person's answers. If no safe plan fits, the app says so and keeps the library and lessons open.
  - **It treats a skipped or declined safety answer as unknown, never as "No".**
  - Sessions may run up to 5 minutes over the chosen time to preserve exercises; the app tells the person the estimated duration.
- **Version 1 is free,** with no payments. AI-made plans wait for version 2; V1 is rule-based.
- **Status:** as of 27 Nov 2026, branch `dev` is at commit `147db3b` (25 Nov, pushed to GitHub). For the current status of each part, with evidence, see `docs/BUILD_STATE.md`; this file's history below stops at 21 Nov. The Python plan engine and FastAPI API run locally; the Expo app has a working UI and local storage, and the test suites pass. This remains a development prototype, not a production service. The owner reports trainer review on 21 Nov and qualified-doctor review on 17 Nov for the scoped exercise/training and clinical rules; reviewer names and signed records were not supplied. Legal approval, full app integration, and real-world validation remain open.

### Current implementation snapshot

- **Working locally:** API-backed weekly plan generation; release-mode serving of the approved exercise bundle and reviewed focus workouts; Python plan and decision-model tests; the Expo app UI; and local storage/offline queue infrastructure.
- **Reviewed content reported by the owner:** 74 approved exercise records, 24 weekly templates for 2–5 days, and focus workouts for Core, Glutes, Legs, Arms, and Upper body. Approval metadata records the reported reviews; it is not independent verification or proof of clinical effectiveness.
- **Not yet end-to-end:** the app's offline check-in evaluation and safe replacement flow; TypeScript/Python rule parity; a network setup that lets a phone reach the API; production accounts/database and server-backed sync; and several specified product areas such as points, leaderboard, community moderation, and trainer tools.
- **Do not treat every feature below as shipped.** Sections 3 and 4 describe the V1 product rules and architecture; section 5 separates implemented work from open integration and release gates.

## 2. How the owner works, and the rules for any AI helper

- **The owner builds by step-by-step "vibe coding":** an AI gives the code one small step at a time (the file path, the complete file or block, and how to test it), and the owner pastes it into **VS Code**, runs it and commits. Claude reviews the work against the specs and tests.
- Work in the **one folder** above. Commit after each working step. Bigger changes go on a branch and pull request.
- **Never change files the step doesn't need.** Never invent exercises or doses, and never loosen a safety rule.
- **Run the tests before every commit** (using `.venv314/bin/python`, or `../.venv314/bin/python` from a subfolder; on Windows `.venv314\Scripts\python.exe`). Results re-run on 27 Nov 2026:
  - `../.venv314/bin/python -m unittest discover -p "test_*.py"` in `Plan templates` (167 tests);
  - the same in `Decision Model` (88 tests);
  - `.venv314/bin/python -m unittest apps.api.test_cors` from the project folder (3 tests);
  - in `apps/web`: `npx vitest run` (231 tests) and `npx tsc --noEmit -p .` (0 errors).
  - All the commands, with setup and troubleshooting: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.
- **Python:** use **3.14** for the virtual environment, `.venv314` in the project folder (`python3.14 -m venv .venv314` on Linux, `py -3.14 -m venv .venv314` on Windows; 3.13 also works). Don't use Python 3.15: it's too new: some packages have no ready-made builds for it, and pip then tries to compile them and fails.
- **Never put real users' health data** in the repo or in prompts.
- **Flag, don't guess,** anything about exercise safety (for the trainer) or law (for the legal review).

## 3. What the app does (V1 functionality)

This section describes the intended V1 behavior. Some items are implemented in the reference Python engine, API, or prototype UI, while others remain specifications or incomplete app flows; use sections 4–7 for the current implementation status.

### 3.1 Onboarding questionnaire

The full list is in `Questionnaire.md`, with each answer's saved key.

- **About you:**
  - `date_of_birth`, a full day, month and year (decided: one name everywhere);
  - gender (male, female, prefer not to say);
  - a nickname.
- **Health check:**
  - **red flags:** chest pain, dizziness or fainting, heart problem or high blood pressure, a doctor limiting exercise;
  - another condition or regular medication;
  - injuries or pain, on a 14-area body picker;
  - unwell today;
  - **pregnancy:** pregnant, gave birth in the last 12 months, no, or prefer not to say, with follow-ups (due date, complications, exercise before; or weeks since birth, C-section, cleared, exercise before).
- **Ability:** can get down to and up from the floor; can stand on one leg; stairs; a fall in the last year (65+ only).
- **Starting point:** activity level, past experience, quit reasons (only if they stopped before), how hard to start.
- **Goal:** up to 2 goals, plus a focus area for "shape a specific area".
- **Where and when:**
  - space: small indoor, room, outside or anywhere;
  - **equipment:** sturdy chair, wall, table or counter, doorway, step, backpack, or none of these. **Wall and Doorway start ticked.** There are no bottles, dumbbells or bands in V1;
  - days: 2 to 5 (1 is designed but waits for the trainer);
  - minutes: 10, 20, 30 or 45;
  - quiet workouts;
  - preferred time.
- **Habits** (optional; they never change the plan): mostly sitting, sleep hours and quality.

### 3.2 Safety gates, before any plan

- **Under 13:** no account and no plan ("This app is for ages 13 and over…").
- **Ages 13 to 17:**
  - an account needs a **parent or guardian consent checkbox** before data syncs (pending legal review);
  - teen limits apply ("max" sets become fixed reps, stopping 2 short);
  - no leaderboard or community.
- **Red flags without a doctor's clearance:** "see a doctor first". The library and lessons stay open, and the plan unlocks when they confirm clearance.
- **Pregnancy:**
  - complications need clearance, and a passed due date asks if the baby has arrived;
  - after birth, the plan waits for a doctor or midwife's clearance;
  - **"Prefer not to say" or no answer keeps the plan locked.**
- **Missing or invalid answers:** `incomplete_answers` or `invalid_answers`, never a guess.

### 3.3 Building the plan

The rules are in `Plan engine.md`; the reference code is `Plan templates/plan_picker.py` and `template_tools.py`.

- **Templates:** 24 plans (standard and 65+, for 2 to 5 days, at 3 levels: Gentle, Moderate, Challenging).
- **Starting level:** the lowest of activity, experience, chosen intensity and the stairs check. Then:
  - quit reasons and conditions adjust it;
  - 65+ is capped at Moderate;
  - a cleared red flag means Gentle.
- **Filters:** age, floor, balance support, pregnancy (no lying on the back after the first trimester, no head-down or fall-risk moves), injuries (nothing that loads an injured area, warm-ups and cool-downs included), space, noise, and **equipment: only ticked items**.
- **Swaps:** a removed exercise is swapped for the closest allowed one, never harder. **Gentle gets beginner moves only**, top-ups included.
- **Coverage:** each of 9 muscle groups is trained on 2 or more days.
  - **If a group falls short,** a safe exercise is added if one exists.
  - **Otherwise the group is paused, and the plan says why:** the injury, the level, or the missing equipment, with the items that would help.
- **Fitting the time:** sessions are trimmed in a set order, and 10-minute sessions run as a circuit.
- **Backstops:** a plan with any disallowed move returns `safety_review_required` instead of the plan, and a plan that can't fit the time isn't released.

### 3.4 Progression, check-ins and reviews

- **Steps:** each level has Steps 1 to 3.
  - Each step lasts 3 regular weeks; week 4 is easier (one set fewer); a step-up can start in week 5.
  - Step 2 adds 2 reps or 10 seconds; Step 3 also adds a set.
  - **Gentle caps:** at most 3 sets, 12 reps and 30 seconds, and never "max". This is `weekly_progression.progressed_dose()`.
- **The weekly review** (Too easy, Just right or Too hard):
  - 2 "Too easy", or 3 "Just right", qualify a step-up;
  - 2 "Too hard" step down;
  - "Too hard" wins if the answers conflict.
- **The daily check-in** changes **today only**:
  - low energy offers "Go lighter today";
  - unwell suggests rest;
  - a sore body area filters today's moves;
  - sleep is personal history only.
- **"Make it harder":** from week 4, after beginner lessons 1 and 3. It's saved as a pending request and starts only at the next allowed step-up.
- **"Change my plan"** has fixed reasons:
  - missing equipment: swap or rebuild;
  - too hard or too easy: the weekly-review rules;
  - less time: today only;
  - pain: the safety flow;
  - space: rebuild.
- **Quick workout:** a one-off session that doesn't change the plan or earn points.

### 3.5 Content

- **Exercise library:** 74 exercises, all marked approved based on the owner's report of trainer review (including 16 harder exercise records reviewed on 21 Nov 2026). Write-ups and animations are still planned (`Exercise library/`, `Written content/`).
- **Lessons:** 33 outlined, and 25 written with 75 quizzes. A 5-lesson beginner course is offered in week 1.

### 3.6 Points and leaderboard (adults only for now)

- **Points:** a completed planned week is worth 60, at every level. Check-ins, walks, reviews, lessons, quizzes and a daily sign-in add a little. **The weekly maximum is 117.** There are no points for extra sessions, pushing through pain, or community posts.
- **Boards:** global; country (optional); and **"My group"**, an automatic group of up to 30 people who joined around the same time, which is the default. Every board resets **Monday 00:00 Nigeria time (WAT)**. Only the nickname is shown.

### 3.7 Community (V1, adults only)

The spec is `Community (12 Nov 2026).md`.

- It's in **Me › Community**. Posts are a progress card and/or up to 280 characters; there are no photos.
- The feed is Everyone, with a "My group" filter. People can react, comment, report and block. **There are no direct messages and no points.**
- Text filters block phone numbers, emails and links. Moderation runs from the admin site.

### 3.8 Privacy, accounts and admin

- **Health answers are used on the device.** Syncing them to the server is a separate opt-in.
- **Download my data:** ready within 24 hours. **Delete my account:** after a 7-day wait. "Help improve the app" is an opt-in.
- **Accounts:** Google or email.
- **The admin site** (laptop, staff only) has roles and permissions, and **no role can read health answers**. It covers dashboards, the content editor and publishing, moderation, announcements, settings and an audit log.
- **Trainer profiles** are V1 scope but **not designed yet**.

## 4. Technology and structure

- **The app:** **React Native with Expo (TypeScript)**, for phone and web. It has local storage and an offline queue, but the mobile/offline engine is not at parity with Python yet.
- **The backend:** **Python and FastAPI**; PostgreSQL and the admin site are future work. The server calls the real Python plan engine and serves the exercise library. Normal startup (`./start-workout-app.sh` on Linux, `Start-WorkoutApp.ps1` on Windows) is loopback-only (`127.0.0.1`); `--lan` (Windows: `-Lan`) adds development-only local-Wi-Fi access (never public internet) when phone and laptop are on the same Wi-Fi, with an additive `LocalSubnet` Windows Firewall rule for port `8000` and unchanged offline cache behavior.
- **The plan engine:** the Python engine is the reference and the API uses it for plan generation. The TypeScript copy is behind the Python rules. The local check-in path is not integrated: its evaluator is unused, the handlers queue empty plan items and an empty library, and the screen attempts to read `plan.q` instead of the API's formatted schedule. The offline queue and cached content loader exist, but they are not yet wired into a safe, evaluated workout start.
- **Latest synthetic model test:** 400 synthetic people; 360 plans, 20 time-fit reviews, 18 doctor gates, and 2 clearance gates. It reported no crashes, disallowed exercises, time overruns, or unexplained coverage gaps. This is software-rule testing, not clinical or real-world validation.

| Folder | What it is |
| --- | --- |
| `Plan templates/` | `templates.json`, `plan_picker.py`, `template_tools.py`, test users, tests and reports: the reference engine |
| `Decision Model/` | `daily_adjustments.py`, `weekly_progression.py`, tests, and the 400-person model test report |
| `Exercise library/` | `exercises.json` (74 approved exercises), `library_tools.py` (filters: `mode_for`) |
| `Design source/screens/` | All 194 screens as HTML, plus `canvas.json`; generator scripts in `Design source/tools/` |
| `apps/api/` | FastAPI backend using the Python plan engine and exercise library |
| `apps/web/` | Expo React Native app UI and local storage/check-in code |
| `Coding tasks/` | Briefs for coding steps (Task 01 done) |
| The specs | `Questionnaire.md`, `Plan engine.md`, `Backend and database.md` (tables, API, roles, points), `Flowcharts.md`, `Look and feel.md`, `Community (12 Nov 2026).md` |

## 5. What's done (history up to 25 Nov 2026; the current status is in `docs/BUILD_STATE.md`)

- **Design:**
  - every spec;
  - 194 boards on the canvas (169 screens, 21 dark versions, 4 look boards), including the Community screens;
  - the Fresh green look, light and dark.
- **The reference engine, fixed and tested on 12 Nov:**
  - every answer checked;
  - injuries filtered in warm-ups and cool-downs too;
  - short muscle groups filled or explained;
  - Gentle caps enforced;
  - wall and doorway used only when ticked;
  - one name, `date_of_birth`;
  - the old wrong messages removed.
- **17 Nov updates (on branch `dev`):**
  - **Approved templates restored:** `Plan templates/templates.json` restored to the trainer-approved version (fixing the 8 Gentle 10-minute coverage test failures).
  - **Focus workouts built (review approval reported by owner):** one-off single-area sessions (`Core`, `Glutes`, `Legs`, `Arms`, `Upper body` for 10, 20, or 30 minutes) in `Plan templates/focus_workouts.json` and `focus_workouts.py`, with 17 tests in `test_focus_workouts.py` and the generated sheet `Focus workouts.md`. Their review does not resolve short/unavailable Gentle workouts.
  - **API wired to the real engine and library:** `apps/api/main.py` runs `plan_picker.pick()`, serves the approved exercise library on `GET /v1/content/bundle`, and serves focus workouts on `GET /v1/focus-workouts` and `POST /v1/focus-workouts/{id}` (unreviewed content requires `WORKOUT_APP_DRAFTS=1`).
  - **Stability fixes:** the launcher starts uvicorn without whole-project `--reload` (avoiding laptop freezes) and warns when memory is low.
- **21 Nov updates (commit `90631bd` on `dev`):**
  - Added flexible sessions and progression-built weeks, updated the app UI and ran system checks.
  - Approved-only template checking has 0 template validation problems; 4 Gentle knee-injury swap-test gaps remain (thigh coverage).
  - Removed the unused `passlib` dependency (it fails with bcrypt 5; password sign-in is not implemented).
  - Removed check-in body status and energy from the sync audit log; added a development-secret warning.
  - Latest checks: 164 plan-template tests, 74 decision-model tests, 189 app tests and a clean TypeScript check.
- **Latest 21 Nov update (commit `ac5188f` on `dev`):**
  - Recorded the owner's report that the trainer reviewed the exercise and training content on 21 Nov and a qualified doctor reviewed the specified clinical rules on 17 Nov. Reviewer names and signed records were not supplied; these reports are not independent verification.
  - Marked the 74 exercise records, including 16 harder additions, as approved and updated related review metadata. Release-mode content remains gated by approval status.
  - Regenerated the library, template, plan-picker, and synthetic model reports. The library check found 0 tag problems; the template report found 0 template problems, while its swap tests still find 4 Gentle knee-injury thigh-coverage gaps. The 400-person model report recorded 360 plans and no reported crash, exercise-safety, time, or unexplained-coverage failures.
  - Updated progression/reporting details and API/startup documentation. The server audit log no longer records check-in body status or energy.
- **Current app limitations:** local check-in rules are not called from the screen, and check-in queue entries receive empty plan/library data. The check-in modal code is behind an earlier return. The API binds only to loopback, so a phone on Wi-Fi cannot reach it. The TypeScript engine is behind the Python reference.
- **25 Nov updates (commits `c7412c7` to `147db3b` on `dev`):** Task 0 baseline; the four-tab shell (Today, Progress, Library, Me); "Done for today" and system states; the full Progress screen; the guided workout player; the "Make today work" sheet; sync-queue and text-encoding fixes. See `Coding tasks/PROGRESS LOG.md` and `docs/BUILD_STATE.md`.
- **Git and GitHub:** the work is on `dev`; latest commit `147db3b` (25 Nov) is pushed to `origin/dev`.
- **Start the API locally** (from the project folder): `.venv314/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000` (put `WORKOUT_APP_DRAFTS=1 ` in front for local draft testing). This loopback address is for local development only.

## 6. Next steps, in order

**Since 27 Nov 2026 the next steps are in `docs/BUILD_STATE.md` ("Next 3 actions"), and the task list is in `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 10.** The list below is from 21 Nov and is kept for the record.

Follow the active task list in **`02 Handoff brief for an AI helper (17 Nov 2026).md`** (Part E), after reconciling its date-specific status with the current code:

1. **Resolve the check-in limitation:** supply the approved exercise library and today's actual scheduled session to local evaluation; apply only safe, approved adjustments; block safely when inputs or cache are missing; test online and offline behavior.
2. **Make the API reachable to a phone:** choose a safe local-network/deployment setup; do not expose the development server directly to the internet.
3. **Review and verify pregnancy-question routing and the 65+ opt-in** across questionnaire, API, and plan generation; missing or declined safety answers must remain fail-closed.
4. **Keep the TypeScript engine in parity** with the Python engine and test both against the same cases.
5. **Implement remaining product flows:** trainer profiles, flexible-option screens, 1-day plans, and the specified points, leaderboard, lessons, community, and admin services where not yet integrated.
6. **Complete legal/privacy and release gates:** teen consent, health-data processing, jurisdiction-specific requirements, and security/privacy review. Owner-reported trainer/doctor reviews do not replace these gates.
7. **Before production:** configure `WORKOUT_APP_SECRET_KEY` and review/update the pinned `python-jose` and `python-multipart` versions.
8. **Later backend work:** PostgreSQL migrations, production accounts, reliable offline sync, and weekly points (max 117) per `Backend and database.md`.

## 7. Gates and open questions

- **Reported professional reviews (per the owner):** the trainer approved the exercise/training rules, doses, substitutions, draft moves and focus workouts on 21 Nov 2026; a qualified doctor reviewed the pregnancy/postpartum and older-adult restrictions, red-flag/check-in guidance, and progression/dose limits on 17 Nov 2026. Reviewer names and signed records were not supplied. This is not independent verification or real-world validation.
- **Still open after review:** the 1-day plans are not implemented; the library has thin areas and the Gentle knee swap tests still lack thigh coverage. The approved exercise library/templates now use "Backpack side raise", but the older written-content entry still says "Bottle side raise" and includes books/water-bottle wording; align that user-facing content with the V1 equipment list before release.
- **Pregnancy routing remains an implementation/review gate:** the questionnaire currently routes those questions by gender. Verify this cannot miss someone who may be pregnant; do not treat a skipped or declined answer as "No." See `Questionnaire.md` and `Plan engine.md`.
- **The legal review** (Nigeria Data Protection Act): teen accounts and the consent checkbox, date of birth and health data, the community rules, self-declared age, and where the servers are.
- **The owner** must confirm: the trimming order, and the easier-week rhythm (every 4th week on a step).
- **Housekeeping:** the screens download (zip and PDF) isn't kept in the project. For an offline copy of the screens, run `"Design source/tools/refresh_download.sh"` on Linux: it writes `Workout App UI UX (date).zip` (open its `index.html`) and a PDF to the project folder. Git ignores both. (The Windows `refresh_download.ps1` still points at old temporary folders.)
- **API security:** `apps/api/requirements.txt` still pins `python-jose` 3.3.0 and `python-multipart` 0.0.6. Upgrade and validate them before launch; set a real `WORKOUT_APP_SECRET_KEY` on any deployed server.
