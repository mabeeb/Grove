# Workout App: Overview for a New Agent

Written 14 Nov 2026, from the whole design-and-build conversation. Read this first, then `AI_HANDOFF.txt` (a one-page summary) and `Start here.md` (the file map and open questions). Where this file and an older document disagree, the newest dated decision wins. The decisions are in `Decisions and pre-build (11 Nov 2026)/` and at the top of `Design decisions (7 Nov 2026).md`.

**Links:**
- **Repository** (private): https://github.com/mabeeb/workout-app
- **Design canvas** (194 screens, version 81): https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
- **On the owner's computer:** `C:\Users\HP\Downloads\Workout App\Workout App Project`

---

## 1. The end goal

A **home-first workout app for Nigeria**, on phone and laptop, that gives each person a **safe, personal weekly plan** of bodyweight and household-item exercises. It adjusts the plan day by day and week by week, and keeps people coming back with points, a leaderboard, lessons and a community.

- **Who it's for:** beginners to regular exercisers aged 13 and over, including people 65+, pregnant women and women after birth (with stricter rules). Under 13s can't use it.
- **Where people train:** at home, in a small room or with more space, indoors or outside, with little or no equipment.
- **What makes it different:**
  - **Safety first, and the plan is never improvised.** Every exercise comes from a library the owner's trainer reviewed, filtered by the person's answers. If no safe plan fits, the app says so and keeps the library and lessons open.
  - **It treats a skipped or declined safety answer as unknown, never as "No".**
  - Sessions never run longer than the minutes the person picked.
- **Version 1 is free,** with no payments. AI-made plans wait for version 2; V1 is rule-based.
- **Status:** the rules, screens and reference code are done and tested. The app and backend are at the **scaffold stage, on purpose** (section 5): a working skeleton with stand-ins, to be swapped for the real parts (section 6).

## 2. How the owner works, and the rules for any AI helper

- **The owner builds by step-by-step "vibe coding":** an AI gives the code one small step at a time (the file path, the complete file or block, and how to test it), and the owner pastes it into **VS Code**, runs it and commits. Claude reviews the work against the specs and tests.
- Work in the **one folder** above. Commit after each working step. Bigger changes go on a branch and pull request.
- **Never change files the step doesn't need.** Never invent exercises or doses, and never loosen a safety rule.
- **Run the tests before every commit:**
  - `python -m unittest discover -p "test_*.py"` in `Plan templates` (94 tests);
  - the same in `Decision Model` (49 tests);
  - all pass as of 12 Nov.
- **Python:** use **3.14** for virtual environments (`py -3.14 -m venv venv`). Python 3.15 is installed and is now the default `python`, but it's too new: some packages have no ready-made builds for it, and pip then tries to compile them and fails.
- **Never put real users' health data** in the repo or in prompts.
- **Flag, don't guess,** anything about exercise safety (for the trainer) or law (for the legal review).

## 3. What the app does (V1 functionality)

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

- **Exercise library:** 58 exercises, all marked approved from the trainer's review, with tags, write-ups and animations planned (`Exercise library/`, `Written content/`).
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

- **The app:** **React Native with Expo (TypeScript)**, for phone and web. It's offline-first: it saves on the device and syncs later.
- **The backend:** **Python, FastAPI and PostgreSQL**, with the admin site built on Refine or React Admin. For a Postgres driver, use `psycopg[binary]` (psycopg 3).
- **The plan engine exists twice, kept identical:**
  - the **Python reference**, which the server uses to re-check plans;
  - a **TypeScript port** that runs in the app.

  Run the same test cases against both. `Decision Model/model_test_report.py` makes 400 test people (380 get a plan, 0 unsafe).

| Folder | What it is |
| --- | --- |
| `Plan templates/` | `templates.json`, `plan_picker.py`, `template_tools.py`, test users, tests and reports: the reference engine |
| `Decision Model/` | `daily_adjustments.py`, `weekly_progression.py`, tests, and the 400-person model test report |
| `Exercise library/` | `exercises.json` (58), `library_tools.py` (filters: `mode_for`) |
| `Design source/screens/` | All 194 screens as HTML, plus `canvas.json`; generator scripts in `Design source/tools/` |
| `apps/api/` | The FastAPI backend: a scaffold (started 13 Nov) |
| `apps/web/` | The Expo React Native app: a scaffold (started 13 Nov) |
| `Coding tasks/` | Briefs for coding steps (Task 01 done) |
| The specs | `Questionnaire.md`, `Plan engine.md`, `Backend and database.md` (tables, API, roles, points), `Flowcharts.md`, `Look and feel.md`, `Community (12 Nov 2026).md` |

## 5. What's done (as of 14 Nov 2026)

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
- **Git and GitHub** set up. VS Code is ready.
- **The app scaffolds (on GitHub since 14 Nov).** The owner is building a working skeleton first, then using it to build the real app. The stand-ins below are expected at this stage; they are not bugs. **Every one must be swapped before real people use the app.**
  - **What's real:** `apps/web` has navigation, device storage and 10 screens (Onboarding, Health check, Starting point, Your goal, Where and when, Daily habits, Check-in, Workout, Library, Exercise detail). `apps/api` starts and answers.
  - **What's a stand-in:**
    - `apps/web/utils/planEngine.ts`, a placeholder plan engine;
    - `apps/web/data/exercisesData.ts`, a hand-made exercise list;
    - `/v1/content/bundle` in `apps/api/main.py`, 4 hand-typed sample exercises.

    Section 6 says what replaces each one.
- **The API runs:** `apps/api` starts with `.\venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000`, and answers `/` and `/v1/content/bundle`. Its `venv` was rebuilt on Python 3.14 on 14 Nov, with current packages pinned in `requirements.txt`.

## 6. Next steps, in order

Steps 1 and 2 turn the scaffold into the real app, one stand-in at a time.

1. **Don't use the app's placeholder engine.** `apps/web/utils/planEngine.ts` is a 63-line placeholder:
   - **a missing date of birth becomes age 30;**
   - **it has no safety gates, filters or templates.**

   It must be replaced by a faithful TypeScript port of `plan_picker.py` and `template_tools.py`, checked against the same test cases (or the app asks the API, which runs the Python engine). Until then, it must never produce plans for real people.
2. **Serve the real content:**
   - `/v1/content/bundle` should return `Exercise library/exercises.json` (58 exercises) and the lessons;
   - it now returns 4 hand-typed exercises whose IDs don't match the library (`wall_push_up` vs `wall-push-up`);
   - `apps/web/data/exercisesData.ts` is another hand-made copy, and should load the same bundle.
3. **Backend foundation** (`Backend and database.md`, section 13): database migrations, then accounts and sync, events, points and the leaderboard.
4. **Goal focus** isn't built: the picker ignores goals today. The draft rules are in `Plan engine.md` section 6. The four safe rules (strength, shape an area, stiffness, and leaving health and fat loss as they are) can be built marked "pending trainer review"; the stamina +5-minute ramp waits for the trainer. Until then, tell people honestly that the plan is balanced for the whole body.
5. **The 1-day plans,** once the trainer approves them. Two designs need a lower-back move (`Plan templates/1-day plans (proposal, 12 Nov 2026).md`).
6. **Trainer profiles:** design them.

## 7. Gates and open questions

- **The trainer** must confirm:
  - the Gentle caps, and the three doses already at 12 reps;
  - the 65+ and pregnancy allowlists;
  - the 1-day plans;
  - the substitute moves (for example Seated march for a knee injury);
  - new beginner moves to remove most pauses (a shoulder move that doesn't load the upper back or neck; an arm move that doesn't load the chest);
  - renaming "Bottle side raise";
  - rewording the "books or water bottles" cautions.
- **The legal review** (Nigeria Data Protection Act): teen accounts and the consent checkbox, date of birth and health data, the community rules, self-declared age, and where the servers are.
- **The owner** must confirm: the trimming order, and the easier-week rhythm (every 4th week on a step).
- **Housekeeping:** the screens download (zip and PDF) isn't kept in the project. For an offline copy of the screens, run `Design source/tools/refresh_download.ps1`: it writes `Workout App UI UX (date).zip` (open its `index.html`) and a PDF to the project folder. Git ignores both.
