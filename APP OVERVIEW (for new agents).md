# Workout App: Overview for a New Agent

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md`.

Updated 28 Nov 2026. The status of every part, with evidence, is in `docs/BUILD_STATE.md`; this file describes the product and the code layout. Read this, then `Start here.md` (the file map and open questions). Where this file and an older document disagree, the newest dated decision wins. The decisions are in `Decisions and pre-build (11 Nov 2026)/` and at the top of `Design decisions (7 Nov 2026).md`.

**Links:**
- **Repository** (private): https://github.com/mabeeb/workout-app
- **Design canvas** (194 screens, version 81): https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
- **On the owner's computer:** the owner moved to Linux on 27 Nov 2026; the project is `~/Documents/workout-app` (stated by the owner, 28 Nov 2026).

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
- **Status:** the current status of each part, with evidence, is in `docs/BUILD_STATE.md`. The Python plan engine and FastAPI API run locally; the Expo app has a working UI and local storage, and the test suites pass. This remains a development prototype, not a production service. The owner reports trainer review on 21 Nov and qualified-doctor review on 17 Nov for the scoped exercise/training and clinical rules; reviewer names and signed records were not supplied. Legal approval, full app integration, and real-world validation remain open.

### Current implementation snapshot

- **Working locally:** plans from the API (the Python plan picker); today's changes ("Make today work"); the check-in and move ratings, which ask the API first and use the phone's copy of the rules only offline; the guided workout player; the Progress screen; the weekly review and coming back after a break; the lesson reader and quizzes; release-mode serving of the approved exercise bundle and reviewed focus workouts.
- **Reviewed content reported by the owner:** 74 approved exercise records, 24 weekly templates for 2–5 days, and focus workouts for Core, Glutes, Legs, Arms, and Upper body. Approval metadata records the reported reviews; it is not independent verification or proof of clinical effectiveness.
- **Not built yet (4 Dec 2026):** the owner's welcome and sign-in screens (build queue item 1, spec in `Coding tasks/05 Welcome and sign-in screens (4 Dec 2026).md`), the production database, the leaderboard, community, the admin site (staff, super admin, roles, dashboards), privacy tools and Me's account, settings, help and FAQs. They're in the build queue (build guide section 1). Email accounts, points on the phone and progress photos are built. See `docs/BUILD_STATE.md`.
- **Do not treat every feature below as shipped.** Section 3 describes the V1 product rules.

## 2. How the owner works, and the rules for any AI helper

- **The owner builds by step-by-step "vibe coding":** an AI gives the code one small step at a time (the file path, the complete file or block, and how to test it), and the owner pastes it into **VS Code**, runs it and commits. Claude reviews the work against the specs and tests.
- Work in the **one folder** above. Commit after each working step. Bigger changes go on a branch and pull request.
- **Never change files the step doesn't need.** Never invent exercises or doses, and never loosen a safety rule.
- **Run the tests before every commit** (using `.venv314/bin/python`, or `../.venv314/bin/python` from a subfolder). Results re-run on 29 Nov 2026:
  - `../.venv314/bin/python -m unittest discover -p "test_*.py"` in `Plan templates` (171 tests);
  - the same in `Decision Model` (89 tests);
  - `.venv314/bin/python -m unittest apps.api.test_cors apps.api.test_checkin apps.api.test_anon_store` from the project folder (12 tests);
  - in `apps/web`: `npx vitest run` (210 tests) and `npx tsc --noEmit -p .` (0 errors).
  - All the commands, with setup and troubleshooting: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.
- **Python:** use **3.14** for the virtual environment, `.venv314` in the project folder (`python3.14 -m venv .venv314`; 3.13 also works). Don't use Python 3.15: it's too new: some packages have no ready-made builds for it, and pip then tries to compile them and fails.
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
  - **red flags:** chest pain, dizziness or fainting, heart problem or high blood pressure, a doctor limiting exercise (one checklist with "None of these" since 29 Nov 2026; approved by the doctor the same day);
  - a long-term condition or daily medicine;
  - injuries or pain, on a 14-area body picker;
  - ("unwell today" moved to the daily check-in on 29 Nov 2026: "Fever or feeling ill · rest today");
  - **pregnancy:** pregnant, gave birth in the last 12 months, no, or prefer not to say, with follow-ups (due date, complications, exercise before; or weeks since birth, C-section, cleared, exercise before).
- **Ability:** can get down to and up from the floor; can stand on one leg; stairs; a fall in the last year (65+ only).
- **Starting point:** stairs, getting to the floor, standing on one leg, past experience, quit reasons (only if they stopped before), how hard to start. ("How active are you" was removed on 29 Nov 2026, owner decision.)
- **Goal:** up to 2 goals, plus a focus area for "shape a specific area".
- **Where and when:**
  - space: small indoor, room, outside or anywhere;
  - **equipment:** sturdy chair, wall, table or counter, doorway, step, backpack, or none of these. **Wall and Doorway start ticked.** There are no bottles, dumbbells or bands in V1;
  - days: 2 to 5 (1 is designed but waits for the trainer);
  - minutes: 10, 20, 30 or 45;
  - quiet workouts;
  - ("Preferred time" was removed on 29 Nov 2026, owner decision: reminders are fixed at 8:00.)
- **Habits** (they never change the plan): sleep hours and quality. ("Mostly sitting" was removed on 29 Nov 2026, owner decision.)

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
- **Starting level:** the level the person chooses ("How hard do you want to start?"; owner decision, 21 Nov 2026). Only safety limits lower it (`plan_picker.py` `starting_level`):
  - can't climb two flights of stairs: Gentle;
  - pregnant or after birth with little exercise before: Gentle;
  - a red flag cleared by a doctor: Gentle;
  - an ongoing condition or medication: one level gentler;
  - 65+ is capped at Moderate.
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

- **Points:** a completed planned week is worth 60, at every level. Check-ins, walks, reviews, lessons, quizzes and a daily sign-in add a little. **Changed 28 Nov 2026:** streaks add points and there's no fixed weekly maximum (was 117); the approved table is in `Backend and database.md`, section 8. There are no points for extra sessions, pushing through pain, or community posts.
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

- **The app:** **React Native with Expo (TypeScript)**, for phone and web, with local storage and an offline queue.
- **The backend:** **Python and FastAPI**; PostgreSQL and the admin site are future work. The server calls the real Python plan engine and serves the exercise library. Normal startup (`./start-workout-app.sh`) is loopback-only (`127.0.0.1`); `--lan` adds development-only local-Wi-Fi access (never public internet) when phone and laptop are on the same Wi-Fi.
- **The plan engine:** the Python engine (`Plan templates/`, `Decision Model/`) is the only engine; the API runs it. The app keeps two offline copies of its rules, used only when the API can't be reached: the check-in (`apps/web/utils/dailyAdjustments.ts`) and rating a move (`moveFeedback` in `weeklyProgression.ts`). Shared test cases (`Decision Model/parity/`) keep them giving the same answers as Python.
- **Latest synthetic model test:** 400 synthetic people; 360 plans, 20 time-fit reviews, 18 doctor gates, and 2 clearance gates. It reported no crashes, disallowed exercises, time overruns, or unexplained coverage gaps. This is software-rule testing, not clinical or real-world validation.

| Folder | What it is |
| --- | --- |
| `Plan templates/` | `templates.json`, `plan_picker.py`, `template_tools.py`, test users, tests and reports: the reference engine |
| `Decision Model/` | `daily_adjustments.py`, `weekly_progression.py`, tests, and the 400-person model test report |
| `Exercise library/` | `exercises.json` (74 approved exercises), `library_tools.py` (filters: `mode_for`) |
| `Design source/screens/` | All 194 screens as HTML, plus `canvas.json`; generator scripts in `Design source/tools/` |
| `apps/api/` | FastAPI backend using the Python plan engine and exercise library |
| `apps/web/` | The Expo React Native app |
| `Coding tasks/` | The build guide (`03`), the 17 Nov engine brief (`02`, its Tasks 5 to 7 aren't built) and the progress log |
| The specs | `Questionnaire.md`, `Plan engine.md`, `Backend and database.md` (tables, API, roles, points), `Flowcharts.md`, `Community (12 Nov 2026).md`; the look: `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md` |

## 5. What's done

`docs/BUILD_STATE.md` has the status of every part, with the evidence; `Coding tasks/PROGRESS LOG.md` has the history.

- **Start the app** (Linux, from the project folder): `./start-workout-app.sh`. Only the API: `.venv314/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000` (put `WORKOUT_APP_DRAFTS=1 ` in front for local draft testing). This loopback address is for local development only.

## 6. Next steps

**What to build next, in order: the build queue, `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 1** (rebuilt 4 Dec 2026 at the owner's request). `docs/BUILD_STATE.md` ("Next 3 actions") says where work stopped; `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md` says which built screen app work goes in.

## 7. Gates and open questions

- **Reported professional reviews (per the owner):** the trainer approved the exercise/training rules, doses, substitutions, draft moves and focus workouts on 21 Nov 2026; a qualified doctor reviewed the pregnancy/postpartum and older-adult restrictions, red-flag/check-in guidance, and progression/dose limits on 17 Nov 2026. Reviewer names and signed records were not supplied. This is not independent verification or real-world validation.
- **Still open after review:** the 1-day plans are not implemented; the library has thin areas and the Gentle knee swap tests still lack thigh coverage. The approved exercise library/templates now use "Backpack side raise", but the older written-content entry still says "Bottle side raise" and includes books/water-bottle wording; align that user-facing content with the V1 equipment list before release.
- **Pregnancy routing remains an implementation/review gate:** the questionnaire currently routes those questions by gender. Verify this cannot miss someone who may be pregnant; do not treat a skipped or declined answer as "No." See `Questionnaire.md` and `Plan engine.md`.
- **The legal review** (Nigeria Data Protection Act): teen accounts and the consent checkbox, date of birth and health data, the community rules, self-declared age, and where the servers are.
- **The owner** must confirm: the trimming order, and the easier-week rhythm (every 4th week on a step).
- **Housekeeping:** the screens download (zip and PDF) isn't kept in the project. For an offline copy of the screens, run `"Design source/tools/refresh_download.sh"` on Linux: it writes `Workout App UI UX (date).zip` (open its `index.html`) and a PDF to the project folder. Git ignores both.
- **API security:** `apps/api/requirements.txt` still pins `python-jose` 3.3.0 and `python-multipart` 0.0.6. Upgrade and validate them before launch; set a real `WORKOUT_APP_SECRET_KEY` on any deployed server.
