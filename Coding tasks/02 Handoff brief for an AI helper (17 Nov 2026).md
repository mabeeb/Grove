# Workout App: Handoff Brief for an AI Helper

Written 17 Nov 2026 for an AI helper that **cannot see the owner's computer**. The owner will give you this brief and upload the files each task needs. Read all of it before you write any code.

---

## Part A. How you must work

### A1. Who you're working with

- The **owner** builds the app by step-by-step "vibe coding". You write the code one small step at a time; the owner pastes or runs it in **VS Code on Windows**, runs the tests, and sends you the results. They are not a professional programmer, so explain each step in plain words.
- **Claude** (another AI with access to the files) reviews your work later and does the screen design work. **Do not change how any screen looks** (see A5).
- Answer in plain English. Short sentences. No jargon without a one-line explanation.

### A2. You can't see files: rules that follow from that

1. **Before you change a file, ask the owner to upload or paste it.** Each task in Part E lists the files it needs. Ask for all of them in one message at the start of the task.
2. **Never guess what a file contains.** If you need a file you don't have, ask for it. If a function you expected isn't in the file, say so and stop.
3. **How to hand over code changes:**
   - **New file, or a file under about 200 lines:** give the **complete file**, with its exact path.
   - **A larger file** (`plan_picker.py` is about 730 lines, `template_tools.py` about 950): give a **patch script**, a small Python file that finds an exact piece of old text, checks it appears **exactly once**, replaces it, and saves. The owner runs it from the project folder. Use the template in A6. Never ask the owner to hand-edit long code: mistakes in pasting (wrong indentation, half a function) have broken the project before.
4. **One step at a time.** After each step, give the test command and what a pass looks like, then **wait for the owner's result** before the next step.
5. **Keep everything else as it is.** Change only what the step needs: don't reformat files, rename things, or "tidy up" code you weren't asked to touch.

### A3. The project and its tools

- **Project folder:** `C:\Users\HP\Downloads\Workout App\Workout App Project`
- **Python:** use the **Python 3.14** environment in `.venv314`. Python 3.15 is installed and is the default `python`, but it's too new: pip tries to compile packages and fails. Always give commands with `.\.venv314\Scripts\python.exe`, or `..\.venv314\Scripts\python.exe` from a subfolder.
- **Shell:** Windows PowerShell 5.1. Don't use `&&` (it's an error there); use `;` or separate lines.
- **The laptop has 8 GB of memory and has frozen** when too much was running. Don't suggest running extra heavy tools. The web app builds with `--max-workers 2`. Never run `uvicorn --reload` over the whole project folder (see Part C).

**Test commands** (run these before every commit):

```powershell
cd "C:\Users\HP\Downloads\Workout App\Workout App Project\Plan templates"
..\.venv314\Scripts\python.exe -m unittest discover -p "test_*.py"
# Pass today: "Ran 117 tests ... OK"

cd "..\Decision Model"
..\.venv314\Scripts\python.exe -m unittest discover -p "test_*.py"
# Pass today: "Ran 49 tests ... OK"

cd "..\apps\web"
npx.cmd tsc --noEmit
# Pass: no output, exit code 0 (only needed when app code changed)
```

**Report tools** (each writes a Markdown report next to it):

```powershell
cd "C:\Users\HP\Downloads\Workout App\Workout App Project\Plan templates"
..\.venv314\Scripts\python.exe template_tools.py     # writes Templates.md and Template check report.md
..\.venv314\Scripts\python.exe focus_workouts.py     # writes Focus workouts.md

cd "C:\Users\HP\Downloads\Workout App\Workout App Project\Exercise library"
..\.venv314\Scripts\python.exe library_tools.py      # writes Library check report.md

cd "C:\Users\HP\Downloads\Workout App\Workout App Project\Decision Model"
..\.venv314\Scripts\python.exe model_test_report.py  # writes Reports\Model test report.md (400 made-up people)
```

**Starting the app:** `.\Start-WorkoutApp.ps1` from the project folder. It starts the API (port 8000, no auto-reload; add `-Reload` to watch only `apps\api`, `Plan templates` and `Exercise library`) and the Expo web app (port 8081, 2 workers), then opens the browser. It sets `WORKOUT_APP_DRAFTS=1` so draft content shows during local testing.

### A4. Safety rules: never break these

These come from the owner's specs and decisions. If a task seems to need breaking one, stop and ask.

1. **A skipped or declined safety answer is never a "No".** Missing answers keep the plan locked (`incomplete_answers`). "Prefer not to say" on pregnancy keeps it locked.
2. **Never improvise a plan.** Every exercise comes from the approved library (`"review": "approved"`). **Never invent an exercise or a dose.** Doses come from the approved templates, or the engine's standard added-move dose (`REPAIR_DOSE` in `template_tools.py`).
3. **Safety gates come first,** in this order: under 13 means no account; red flags without a doctor's clearance mean "see a doctor"; pregnancy and after-birth rules apply; missing or invalid answers lock the plan. All of this is in `plan_picker.safety_gate()` and `validate_answers()`. **Reuse those functions; never copy or loosen them.**
4. **Filters:** age (65+), floor, balance, pregnancy (no lying on the back after the first trimester; no head-below-hips moves), injuries (nothing that loads an injured area, warm-ups and cool-downs included), space, noise, and **equipment: only the items the person ticked**. Wall and Doorway are ticked by default on the screens, but the engine only uses what's ticked. All of this is `library_tools.mode_for(exercise, profile)`.
5. **Gentle level:** beginner moves only, and the caps are at most 3 sets, 12 reps and 30 seconds, never "max". This is `weekly_progression.GENTLE_CAPS` / `progressed_dose()`.
6. **Under 18:** "max" sets become fixed reps (stop 2 short), and teens get no leaderboard or community.
7. **65+:** capped at Moderate, no floor work, and the older warm-up.
8. **Coverage:** in the weekly plan, every one of the 9 muscle groups (chest, shoulders, upper back, lower back, arms and elbows, core, glutes, thighs, calves and shins) is trained on **2 or more days**. If that isn't possible, the group is paused and the plan says why (injury, level or equipment). Don't silently drop a group.
9. **Sessions never run longer than the minutes the person picked.** At 10 minutes the session is a circuit.
10. **Backstops stay:** `safety_review_required` if a disallowed move slips through; `time_fit_review_required` if the time can't be met; `coverage_review_required` if a group falls short although a safe move exists; `content_not_approved` in release mode when content isn't approved.
11. **The same answers give the same plan.** No randomness in the engine. Variety must come from people's answers or from a fixed per-person choice between trainer-approved, equal alternatives (Task 5).
12. **Trainer-reviewed content** (`templates.json`, `exercises.json`, the doses) is changed only with the trainer's approval. New content goes in as a **draft**, clearly marked, and the API hides it unless `WORKOUT_APP_DRAFTS=1`.
13. **Don't guess about exercise safety or the law.** Flag it for the trainer (exercise safety) or the legal review (Nigeria Data Protection Act, teens, health data).
14. **Never put real people's health data** in the repo or in prompts. Never commit secrets (`.env`, keys, tokens).
15. **The 1-day plans are not to be built** until the owner confirms the trainer approved them.

### A5. Don't touch the screens' look

The app is a **scaffold** (a working skeleton). The owner will have Claude redo the screens later, so **don't restyle, redesign or add screens**.

- **What you may change in `apps/web`:** non-visual logic, such as which API is called, what data is saved, how dates are worked out, or a bug that stops something working.
- **If a task would need a visible change,** like a new button, new wording or a removed option, **don't make it**. Write it under "UI later" in your write-up (A7).

Already parked for later (don't do these):
- the colours (the app should use the "Fresh green" tokens in `Look and feel.md`);
- black buttons;
- "Welcome back" for new users;
- times shown with decimals ("19.9 mins");
- warm-ups and cool-downs not shown in the weekly plan;
- the "Main goal (100%)" and "60% / 40%" wording;
- the "Focused-only" option on the goal screen.

### A6. Patch script template

Give large-file changes in this form. The owner saves it as e.g. `patch_01.py` in the project folder and runs `.\.venv314\Scripts\python.exe patch_01.py`, then deletes it after the tests pass.

```python
# patch_01.py: <what this patch does, in one line>
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EDITS = [
    # (file, exact old text, new text). Old text must appear exactly once.
    ("Plan templates/plan_picker.py",
     '''<exact old text, copied from the file the owner uploaded>''',
     '''<new text>'''),
]

for rel, old, new in EDITS:
    path = ROOT / rel
    text = path.read_text(encoding="utf-8")
    count = text.count(old)
    if count != 1:
        raise SystemExit(f"STOPPED: {rel}: the old text appears {count} times (expected 1). Nothing was changed.")

for rel, old, new in EDITS:
    path = ROOT / rel
    text = path.read_text(encoding="utf-8")
    path.write_text(text.replace(old, new, 1), encoding="utf-8", newline="\n")
    print(f"Patched {rel}")
```

It checks every edit before writing any, so a mismatch changes nothing. Copy the old text **exactly** from the uploaded file, including indentation.

### A7. The write-up: whenever the owner asks

Whenever the owner asks for a "write-up", "write-off", "summary", "report" or "details of what you did", reply with **one Markdown document** using exactly these sections. Be complete and specific: another AI (or Claude) will use it to continue your work without seeing this chat.

```markdown
# Write-up: <short title> (<date>)

## 1. What I did
Every task and step, in order, with the outcome of each (done / partly done / not started).

## 2. Files I worked on
| File (full path from the project folder) | New, changed or deleted | What changed and why |

## 3. Tests and checks
Each command run, and its exact result (for example "Ran 117 tests ... OK").
Say which checks were NOT run.

## 4. Issues I found
Problems in the code, data or specs, even ones I didn't fix, with the file and function.

## 5. Errors along the way
For each error: the exact message, what caused it, and how it was fixed (or that it wasn't).

## 6. The current error or open problem
The exact error text (if any), and **how we got to it step by step**: what was being done,
what changed just before, what has been tried, and what to try next.
If there is none, say "No open errors".

## 7. Improvements I suggest
Ordered by importance, with why.

## 8. Waiting for a decision
Questions for the owner, the trainer or the legal review. Nothing here gets built until answered.

## 9. UI later
Visible changes this work will need, for Claude to do in the screen redesign.

## 10. Next steps
Exactly what to do next, and which files the next helper will need.
```

---

## Part B. What the app is

**The end goal:** a **home-first workout app for Nigeria**, on phone and laptop. It gives each person a **safe, personal weekly plan** of bodyweight and household-item exercises, adjusts it day by day (check-in) and week by week (review), and keeps people coming back with points, a leaderboard, lessons and a community.

- **Who it's for:**
  - beginners to regular exercisers, aged 13 and over;
  - people 65+, pregnant women and women after birth, with stricter rules;
  - not under 13s: they get no account.
- **Where people train:** at home, in a small room or more space, indoors or out. Little or no equipment: a sturdy chair, wall, table or counter, doorway, step, or backpack. No dumbbells or bands in version 1.
- **Version 1** is free and rule-based. AI-made plans wait for version 2.

**Technology:**
- **The app:** React Native with Expo (TypeScript), in `apps/web`. It runs in a browser now and on phones later, and is meant to work offline first.
- **The backend:** Python **FastAPI**, in `apps/api`, with PostgreSQL later (driver: `psycopg[binary]`, i.e. psycopg 3). The admin site comes later.
- **The plan engine:** Python, in `Plan templates/` and `Decision Model/`. It's the "reference engine": tested, and the source of truth. The app currently **asks the API**, which runs the Python engine. A TypeScript copy for offline use comes later (Task 9).

### B1. The questionnaire answers (the engine's input)

The full list is in `Questionnaire.md`. These are the saved keys, exactly as the engine reads them:

| Key | Values |
| --- | --- |
| `date_of_birth` | `YYYY-MM-DD` (required; decides under 13, 13 to 17 and 65+) |
| `gender` | `male`, `female`, `prefer_not` |
| `nickname` | text, optional |
| `red_flags` | list of `chest_pain`, `dizziness`, `heart_or_bp`, `doctor_limits` (`[]` = all answered No) |
| `cleared_by_doctor` | true/false |
| `other_condition`, `sick_today` | true/false |
| `injury_areas` | list of 14 areas: `neck`, `shoulders`, `upper_back`, `lower_back`, `chest`, `arms_elbows`, `wrists`, `core`, `hips`, `glutes`, `thighs`, `knees`, `calves_shins`, `ankles_feet` (`[]` = no pain) |
| `pregnancy_status` | `yes`, `no`, `prefer_not_to_say` (Male users get `no` without being asked) |
| `pregnancy` | `{due_date, complication: bool, before}` when pregnant, else null |
| `after_birth` | `{cleared: bool, before}` after birth, else null |
| `fall_last_year` | true/false, 65+ only |
| `activity` | `barely`, `light`, `moderate`, `regular` |
| `stairs_ok`, `floor_ok`, `one_leg_ok` | true/false |
| `tried_before` | `never`, `tried_and_stopped`, `on_and_off`, `consistent` |
| `quit_reasons` | list (only if stopped before): `too_hard`, `sore_or_hurt`, `boring`, `no_time`, `no_equipment`, `embarrassed`, `lost_motivation`, `too_easy` |
| `start_intensity` | `very_gentle`, `moderate`, `challenging` |
| `goals` | 1 or 2 of `health`, `strength`, `shape_area`, `stamina`, `body_fat`, `stiffness` |
| `focus_area` | with `shape_area`: list of `arms`, `chest`, `core`, `glutes`, `legs`, `upper_body`, or `no_preference` |
| `focus_mode` | `general`, `balanced`, `focused_only` (see Task 3) |
| `where` | `small_indoor`, `indoor_room`, `outside`, `anywhere` |
| `equipment` | list of `wall`, `doorway`, `table_or_counter`, `sturdy_chair`, `stable_step`, `backpack`, or `["none"]` |
| `quiet` | true/false |
| `days` | 2 to 5 (1 waits for the trainer) |
| `minutes` | 10, 20, 30 or 45 |
| `preferred_time`, `mostly_sitting`, `sleep_hours`, `sleep_quality` | optional; they never change the plan |

### B2. How a weekly plan is built today

The code is `plan_picker.pick()`; the rules are in `Plan engine.md`.

1. **Gates:** `age_on()`, then `safety_gate()`, then `validate_answers()`.
2. **Template:** one of **24 templates** in `templates.json`: family (standard, or 65+) × days (2 to 5) × level (Gentle `g`, Moderate `m`, Challenging `c`). Each template is a "design" with sessions, and each session has slots with a pick and dose per level.
3. **Starting level** (`starting_level()`): the lowest of activity, experience, chosen intensity and the stairs check. Then:
   - quit reasons, an ongoing condition, pregnancy and a cleared red flag adjust it;
   - 65+ is capped at Moderate.
4. **Profile** (`build_profile()`): which filters apply to this person.
5. **Filters and swaps** (`template_tools.apply_profile()`): a disallowed move is swapped for the closest allowed one, never harder. Warm-ups and cool-downs are filtered too. Then `repair_coverage()` adds moves so each muscle group gets 2 days, and `fill_thin_sessions()` tops up thin sessions.
6. **Goal focus** (added by Gemini on 14 Nov): `_refine_slots_for_goals()` swaps some moves for goal-matching ones; `focused_only` mode does more (Task 3).
7. **Fitting the time** (`trim_plan()`): cuts in a fixed order until each session fits the minutes. 10 minutes gives a circuit.
8. **Backstops and coverage report,** then the notes and "why" lines.

**Progression** (`Decision Model/weekly_progression.py`):
- Steps 1 to 3 per level, each 3 weeks; week 4 is easier; a step-up can start in week 5.
- Step 2 adds 2 reps or 10 seconds; Step 3 also adds a set.
- The weekly review: 2 "Too easy" or 3 "Just right" qualify a step-up; 2 "Too hard" step down.

**Daily check-in** (`Decision Model/daily_adjustments.py`) changes **today only**:
- low energy: go lighter;
- unwell: rest;
- sore areas: those moves are filtered out.

### B3. What the API does today (`apps/api/main.py`)

- `GET /`: status, plus the counts of exercises (58) and templates (24).
- `GET /v1/content/bundle`: the real 58-exercise library.
- `POST /v1/plan/pick` with `{answers, local_date}`: runs `pick()`, adds `formatted_schedule` (weekday, name, circuit, minutes, items with name, dose text and cautions).
- `GET /v1/focus-workouts`: the list of focus workouts, and whether they're available (drafts need `WORKOUT_APP_DRAFTS=1`).
- `POST /v1/focus-workouts/{id}` with `{answers, minutes, local_date, rest_day, pain_areas, level}`: one focus workout.

### B4. The app today (`apps/web`, a scaffold)

**Screens:**
- the questionnaire: About you, Health check, Starting point, Your goal, Where and when, Daily habits;
- Today (the weekly plan);
- Daily check-in;
- Workout;
- Library, with the new Focus workouts row;
- Exercise detail;
- Focus workout.

**How it's wired:**
- `utils/planEngine.ts` calls the API and saves the plan on the device (key `@workout_app_verified_plan`).
- `utils/focusWorkouts.ts` calls the focus workout API, works out whether today is a rest day, and keeps its own log (`@workout_app_quick_log`).
- `data/exercisesData.ts` loads the library from the API and keeps an offline copy.
- Answers are saved under `@workout_app_answers`.

---

## Part C. Where things stand (17 Nov 2026)

### C1. Git and GitHub

- **Repository:** private, https://github.com/mabeeb/workout-app.
- **`main` on GitHub is at `cc49676`.** It does **not** have the work below yet.
- **All newer work is on the branch `backup/2026-11-17`.** Its last commit adds this brief. The commits before it, oldest first:
  1. `f234ed8`: the snapshot of the 14 Nov goal-focus work and app screens.
  2. `9304282`: the launcher no longer uses whole-project reload.
  3. `acf0537`: Expo builds with 2 workers, plus a low-memory warning.
  4. `5ed3e48`: no pre-answered safety questions, the empty workout screen fixed, the approved templates restored.
  5. `f7c5b99`: focus workouts.
- **On the owner's laptop,** the working folder is still on `main`, with the same files as the backup branch as uncommitted changes. The one exception: `APP OVERVIEW (for new agents).md` shows as deleted there (nobody knows who deleted it; it's safe in Git).
- **`main` is waiting:** the work won't go onto `main` until the owner decides about "Focused-only" (Task 3).

### C2. Tests and checks today

- Plan templates: **117 tests OK**, including 7 goal-focus tests and 16 focus-workout tests.
- Decision Model: **49 tests OK**.
- `tsc --noEmit`: OK.
- Template checker: 24 plans, 0 plan issues, 0 swap-test gaps, 0 trimming problems.
- **No failing tests or open errors right now.**

### C3. How we got here (the history)

- **7–12 Nov:** the owner and Claude designed everything:
  - the specs and 194 screen designs;
  - the Fresh green look;
  - the reference engine, fixed and tested on 12 Nov: answers checked, injuries filtered in warm-ups and cool-downs, short muscle groups filled or explained, Gentle caps, wall and doorway only when ticked, one `date_of_birth` key, old messages removed.
- **13 Nov:** the app and API scaffolds were started (Expo and FastAPI).
- **14 Nov:**
  - GitHub set up;
  - `APP OVERVIEW (for new agents).md` written;
  - the API's Python environment rebuilt on 3.14, because 3.15 failed to install `pydantic-core` without Rust.
- **14 Nov, later (Gemini, uncommitted):**
  - goal focus added to `plan_picker.py` and `template_tools.py` (`balanced` and `focused_only` modes, goal scoring with 60/40 weights for two goals);
  - the API now runs the real engine and serves the real library;
  - the app screens were expanded;
  - `templates.json` was rewritten: Gentle cut to 3–4 moves, doses lowered, moves swapped;
  - the report-writing code was removed from `plan_picker.py`, and the report in `template_tools.py` shortened.
- **17 Nov, morning:** the laptop froze and was force-restarted.
  - **What the logs showed:** 5 unexpected shutdowns in 9 days, some before the app existed. 8 GB of memory, very little free.
  - **Likely trigger:** heavy memory use while Expo built the web app, plus the API's whole-project reload (the uvicorn reloader rescans 5,559 folders 4 times a second, because `watchfiles` isn't installed).
  - **Fixes:** the launcher now starts the API without reload, and Expo with 2 workers, with a low-memory warning.
  - **Separately:** the battery is worn, holding 58% of its design capacity after 533 cycles.
- **17 Nov, review of Gemini's work** (Claude, in the app):
  1. The health questions came **pre-answered "No"**, the ability questions **"Yes"**, and the date of birth **pre-filled 15 June 1995**. **Fixed:** they start unanswered, unanswered questions are left out (the plan stays locked), and Next lists what's open.
  2. **The workout screen was always empty:** it read `formatted_schedule`, but the plan is saved as `schedule`. **Fixed,** and rest days now show "Rest day" and the next session.
  3. **The rewritten `templates.json` broke 8 tests** (Gentle 10-minute plans lost coverage) and changed trainer-approved content. **Fixed:** restored to the approved version.
  4. **"Focused-only" drops whole-body training:** 3–4 of 9 groups. **Not fixed:** waiting for the owner's decision (Task 3).
- **17 Nov, measurement** (one person, only the goal changed): every goal gave **the same template**. "Shape my glutes" added only 2 glute moves a week, and "Stamina" added no cardio. Across 400 made-up people, there were 360 different plans for 380 people: different answers do give different plans, but **the goal barely matters**.
- **17 Nov, focus workouts** built (Core, Glutes, Legs, Arms, Upper body), as a draft for the trainer. See Part D.

### C4. Known problems not fixed yet

1. "Focused-only" drops whole-body coverage (Task 3).
2. Report code removed from `plan_picker.py` (`profile_text`, `write_report`, `main`, `if __name__ == "__main__"`), and `template_tools.write_report()` shortened (Task 1).
3. `APP OVERVIEW (for new agents).md` is deleted on the laptop (Task 0).
4. **Library "cautions" mix user tips with notes for reviewers** (for example "Fills the 'Lunges' slot in the sample plan"), and the app shows them as tips (Task 6).
5. **The goal barely changes the weekly plan** (Task 4).
6. **The API address is written two ways:** `planEngine.ts` uses `http://localhost:8000` (or `EXPO_PUBLIC_API_URL`), while `exercisesData.ts` uses `http://127.0.0.1:8000` (Task 7).
7. **The check-in saves the date in UTC** (`toISOString`), not the person's local date (Task 7).
8. **`apps/web/AGENTS.md` says to use Expo Router,** but the app uses React Navigation (Task 7).
9. **The library has few beginner moves for some areas.** For example, there's no Gentle arms focus workout with only a wall and a doorway, and no core workout without floor work or a chair or table (Task 6).
10. **Extra unused Python environments** (`.venv`, `.venv-1`, `.venv-2`, `apps/api/venv`) take space. Leave them unless the owner asks.
11. **`library_tools.mode_for()` has two blocks copied twice** (harmless; leave it unless you're changing that function anyway).

---

## Part D. Focus workouts (built 17 Nov; you'll build on this)

- **What they are:** one-off sessions for one area, the "Quick workout" of `Home equipment and new features (9 Nov 2026).md`, section 5.3. They **never change** the plan, the level or the progression, and **earn no points**.
- **Files:**
  - `Plan templates/focus_workouts.json` (the 5 workouts, minutes 10/20/30, `review: "pending_trainer_review"`);
  - `Plan templates/focus_workouts.py` (the builder, plus the review sheet writer);
  - `Plan templates/test_focus_workouts.py` (16 tests);
  - `Plan templates/Focus workouts.md` (the review sheet for the trainer).
- **How `build()` works:**
  1. The same gates as the weekly plan.
  2. The rest-day rule: no strength work on a rest day at Gentle or Moderate (spec 5.4).
  3. The profile, plus today's sore areas.
  4. Candidates: approved strength moves that train the area (main area, or a heavy helper, via `is_focus_match`), that pass `mode_for` and suit the level.
  5. A fixed order: focus area as the main area first; difficulty by level; library rank; one move per family before repeats.
  6. Doses: the most common dose the templates give that move at that level (the smaller one on a tie), or `REPAIR_DOSE`.
  7. Moves are added while the session fits, then `trim_plan()`, then the backstop.
- **Not possible yet:** some workouts are unavailable or short at Gentle, because the library lacks beginner moves.
- **Open question for the owner:** is a focus workout allowed on a training day as well as the planned session? It's allowed now.

---

## Part E. The tasks, in order

For every task:
1. Ask for the listed files.
2. Explain the plan in a few lines.
3. Work in small steps, with tests after each.
4. Finish with a write-up (A7) if the owner asks.

**The files the owner should give you for every task** ("always"):
- this brief;
- `APP OVERVIEW (for new agents).md` (after Task 0);
- `Plan engine.md`;
- `Questionnaire.md`.

### Task 0. Put the work on a branch, and bring back the overview (owner commands; no code)

**Why:** the owner is on `main` with a pile of uncommitted changes. Working on a branch keeps `main` clean, and the changes become normal commits.

**Steps:** give the owner these commands, to run one at a time in PowerShell in the project folder. **None of them changes any file's content.**

```powershell
git fetch origin
git branch dev origin/backup/2026-11-17
git symbolic-ref HEAD refs/heads/dev
git reset
git status
```

- **After `git status`:** it should say "On branch dev" and "Your branch is up to date with 'origin/backup/2026-11-17'", and list only `deleted: APP OVERVIEW (for new agents).md`. (These steps were rehearsed on a copy of the repository on 17 Nov and gave exactly that.) If it lists other files, **stop** and ask the owner to send you the output.
- **Then bring the overview back:**

```powershell
git restore "APP OVERVIEW (for new agents).md"
git push -u origin dev
```

**From now on:**
- every step that passes the tests gets a commit on `dev`:

```powershell
git add -A
git commit -m "<what changed>"
git push
```

- `main` changes only by a pull request on GitHub, after Claude's review.

**Done when:** `git status` says "On branch dev", the working tree is clean, and the overview file is back.

**Then update the overview:**
- **Files:** `APP OVERVIEW (for new agents).md`, `Plan engine.md`.
- **What to update:**
  - section 5 (done): the 17 Nov fixes and focus workouts;
  - section 6 (next steps): point to this brief's tasks;
  - the test counts: 117 and 49.
- **Keep the rest as it is.**

### Task 1. Bring back the report tools

**Why:** the trainer reviews plans through reports. `python plan_picker.py` used to write `Plan picker test.md`: every test user's plan, checked. That code was deleted on 14 Nov. `template_tools.write_report()` also lost its explanations and the "Example: what changes in the 4-day Moderate plan" section.

**Files to ask for:**
- `Plan templates/plan_picker.py` and `template_tools.py` (current);
- `Plan templates/test_users.json`;
- the **old versions** from `main` (`cc49676`) of `plan_picker.py`, `template_tools.py` and `Plan picker test.md`.

**How the owner gets the old versions:** this command puts a full copy of the project as it was at `cc49676` into a separate folder, without touching the working folder. (Don't use `git show ... > file` in PowerShell 5.1: it saves the file in an encoding that garbles characters like "×".)

```powershell
git worktree add "$env:TEMP\workout-main" cc49676
# the old files are now in  $env:TEMP\workout-main\Plan templates\
# when the task is done:
git worktree remove "$env:TEMP\workout-main"
```

They can also open old files on GitHub: `https://github.com/mabeeb/workout-app/blob/cc49676/Plan%20templates/plan_picker.py`.

**Steps:**
1. Compare the old and new `plan_picker.py`. Restore `profile_text()`, `write_report()`, `main()` and the `if __name__ == "__main__": main()` block, **adapted to the current `pick()`**:
   - it has new statuses: `focus_unavailable`, `coverage_review_required`, `content_not_approved`;
   - it has new result fields: `focus_mode`, `focus_area`, `reasons`, `alternatives`.
   - Users whose result isn't `"plan"` are listed with their status and message.
2. Restore the explanatory text and the example section in `template_tools.write_report()`. Keep any new checks the current version adds.
3. **Don't change how plans are picked.** Only report code.

**Tests and done when:**
- `..\.venv314\Scripts\python.exe plan_picker.py` writes `Plan picker test.md` with **0 problems**.
- `template_tools.py` writes the full report again, still with 0 issues, 0 swap gaps and 0 trimming problems.
- All 117 and 49 tests still pass.
- Compare the new reports with `main`'s. Any difference must be explained in your write-up: it should only come from the goal-focus work.

### Task 2. Measure before changing: the model test and a "goal effect" report

**Why:** before making the goal shape the plan (Task 4), you need numbers you can compare before and after.

**Files to ask for:**
- `Decision Model/model_test_report.py`;
- `Decision Model/Reports/Model test report.md`;
- `Plan templates/plan_picker.py`;
- `Plan templates/template_tools.py`;
- `Exercise library/library_tools.py`.

**Steps:**
1. Ask the owner to run `model_test_report.py`, and send you the output and the top of the report. It should still give 380 plans for 400 people, with 0 safety problems. If it fails, fix only what the goal-focus changes broke (for example, people made by `make_person()` may need `focus_mode`).
2. Write a new script, `Decision Model/goal_effect_report.py`. It writes `Decision Model/Reports/Goal effect report.md`, using the same made-up people (`model_test_report.make_person`, seed 2026):
   - **Variety:** how many different plans there are (compare each day's exercise ids and doses), how many people share the most common plan, and how many templates are used.
   - **Goal effect:** for 5 fixed example people (Gentle, Moderate and Challenging; 3 and 5 days; with and without items), make one plan per goal (`health`, `strength`, `stamina`, `body_fat`, `stiffness`), plus `shape_area` for each focus area in `balanced` mode. For each, show the template, the moves per week, and the number of moves for each focus area (count moves where `tt.is_focus_match` is true for that area's tags). Mark plans that are identical.
   - Today's numbers, for reference: 360 different plans for 380 people, at most 4 people sharing one plan. One Moderate 3-day person got 16 moves a week for every goal; "shape glutes, balanced" gave 2 glute moves, against 0 for "health".
3. **Read-only:** the script must not change any engine file.

**Done when:** both reports are written and the numbers are in your write-up. This is the "before" picture for Task 4.

### Task 3. "Focused-only": rework it, after the owner decides

**Why:**
- **What it does now:** `focus_mode: "focused_only"` makes at least 80% of main moves hit the focus area, with at least 3 per session (`MIN_FOCUSED_MAIN_PER_SESSION`, `MIN_FOCUSED_MATCH_RATIO`). It **switches off the coverage check**: in `pick()`, `short = [] if focus_mode == "focused_only" ...`, and `repair_coverage()` and `fill_thin_sessions()` return early.
- **The effect:** a legs-only plan trained 4 of 9 muscle groups, and an arms-only plan 3.
- **The spec** (`Plan engine.md` section 6) says: "Shape a specific area: ... retain whole-body coverage and do not promise spot reduction."
- **What the owner wants:** people who want only abs or glutes should get a real focused plan.

**First, ask the owner to choose.** Don't start coding before they answer:
- **A. Recommended: "Focused" with a small whole-body base.** Most of the week's strength moves go to the chosen area. Every muscle group still gets a **minimum base**: proposed as 1 move on 2 days, or whatever the trainer sets (the trainer decides the number). This keeps the health guideline and the coverage rule, and still makes the plan clearly focused.
- **B.** Remove "Focused-only" for version 1. Keep `general` and `balanced`, and leave focused training to focus workouts (Part D) until the goal-shaped plans (Task 4) exist.

**Files to ask for:**
- `Plan templates/plan_picker.py`, `template_tools.py`, `test_goal_focus.py`, `test_time_fit.py`, `test_coverage_pauses.py`;
- `Exercise library/library_tools.py`, `exercises.json`;
- `Plan engine.md`, `Questionnaire.md`;
- `apps/api/main.py` (to check what it passes through).

**Steps for A:**
1. Add a new mode value, `focused`. **Keep accepting `focused_only`** from older saved answers, and treat it as `focused`; the screen change comes later (UI later).
2. **Coverage stays on:** `repair_coverage()` runs, with the base set by the trainer. Until then, use the current rule of 2 days, as a constant like `FOCUSED_BASE_DAYS = 2`, marked "pending trainer review".
3. Raise the focus share in this order:
   - (a) swap eligible slots for focus moves (as `_adapt_existing_slots_for_focused_only` does now), but never take a group below its base;
   - (b) when trimming for time, drop non-focus moves first, but never below the base (`trim_step` already has focus-aware dropping);
   - (c) use only approved moves and template or `REPAIR_DOSE` doses.
4. Report the focus share in the result (for example `focus_share: 0.62`), and add a note that names the area and says it's still a whole-body plan.
5. **Tests:**
   - coverage holds for every focused plan, or the group is paused with a reason;
   - the focus share is higher than `balanced`, which is higher than `general`, for the same person;
   - safety filters are never overridden;
   - same answers, same plan;
   - Gentle caps;
   - time fits;
   - old `focused_only` answers still work.
6. Update `Plan engine.md` section 6 and `Questionnaire.md` (`focus_mode` values). Mark the base rule "pending trainer review".

**Steps for B:**
1. Map `focused_only` to `balanced` in `pick()`.
2. Remove the focused-only paths, and update `test_goal_focus.py`.
3. Update the docs.
4. Note the screen change under UI later.

**Done when:** all tests pass, every plan keeps whole-body coverage (or pauses a group with a reason), and the docs match the code.

### Task 4. Goal-shaped weekly plans (the big one; draft for the trainer)

**Why:** today the goal only swaps a few moves inside the same template (Task 2 shows how little). The owner wants each person's goal to really shape their plan. The rules must stay safe, explainable and deterministic.

**What to build** (the owner and Claude agreed the shape; the trainer approves the content):
- **Goal variants of each template:**
  - **Families:** `glutes_legs`, `core`, `upper_body`, `stamina`, `mobility` (for stiffness), plus the existing `balanced` (health, strength, body fat).
  - **Data:** keep them in a **new file**, `Plan templates/goal_variants.json`, so the approved `templates.json` isn't touched.
  - **Format:** for each template design (`std-2` to `std-5`, `older-2` to `older-5`), each variant lists slot replacements or additions, as `{"design": "std-3", "variant": "glutes_legs", "session": "Full body A", "slot": 2, "g": [exercise, dose], "m": [...], "c": [...]}`, or whatever form you design, **using only approved exercise ids and doses that already appear in `templates.json` for that exercise and level, or `REPAIR_DOSE`**.
  - **Status:** `"review": "pending_trainer_review"` at the top.
- **How the goal maps to a variant:**

  | Goal | Variant | What changes |
  | --- | --- | --- |
  | `shape_area` + glutes or legs | `glutes_legs` | more glute and leg moves |
  | `shape_area` + core | `core` | more core moves |
  | `shape_area` + arms, chest or upper body | `upper_body` | more upper-body moves |
  | `stamina` | `stamina` | the aerobic ramp of `Plan engine.md` section 6: +5 minutes of weekly cardio per step, spread over existing sessions, never past the person's minutes. **Provisional, needs the trainer**, and not for teens, pregnancy, after birth, red-flag users or people with exercise limits |
  | `stiffness` | `mobility` | longer reviewed mobility warm-ups and cool-downs, within the time |
  | `health`, `strength`, `body_fat` | `balanced` | strength prefers resistance moves among equal options (already in goal scoring); no extra sets |

  - **Two goals:** the first goal picks the variant; the second only breaks ties among equal options (60/40 weights already exist in `GOAL_WEIGHTS`).
- **Rules every variant must keep:** everything in A4. In particular:
  - **whole-body coverage** of 2 days per group (or as Task 3 decides);
  - **Gentle caps** and beginner-only moves at Gentle;
  - the safety filters run **after** the variant is applied, exactly as for templates;
  - the time limit;
  - **no promise of spot fat loss**: the wording in notes says "stronger, more shaped", never "lose belly fat".
- **Release gating:** in release mode, an unapproved variant is **not used**. The person gets the normal balanced plan, plus a note that their goal-shaped version is waiting for review. **They still get a plan.** With `release_mode=False`, or the API started with `WORKOUT_APP_DRAFTS=1`, the variant is used and the result says `"draft": true`.
- **Explain it:** add a "why" line, such as "Your goal (glutes) adds glute and leg moves on Mon and Fri."
- **Review sheet:** a script that writes `Plan templates/Goal variants.md` (each variant × level, for the standard and 65+ families), like `Focus workouts.md`, for the trainer.

**Files to ask for:**
- `Plan templates/templates.json`, `template_tools.py`, `plan_picker.py`, `focus_workouts.py` (as a pattern);
- `Plan templates/test_goal_focus.py`, `test_gentle_limits.py`, `test_time_fit.py`, `test_coverage_pauses.py`, `test_injury_blocks.py`, `test_template_isolation.py`, `test_warmup_safety.py`, `test_users.json`;
- `Exercise library/exercises.json`, `library_tools.py`;
- `Decision Model/weekly_progression.py`, `model_test_report.py`, and your `goal_effect_report.py` from Task 2;
- `Plan engine.md`, `Questionnaire.md`, `Home equipment and new features (9 Nov 2026).md`, `Decisions and pre-build (11 Nov 2026)/Gentle dose rules (trainer review).md`.

**Steps (small, testable):**
1. Write the data format and one variant (`glutes_legs` for `std-3`). Write the loader, and a checker in the style of `template_tools.check()`. The checker covers: approved ids only; doses taken from templates or `REPAIR_DOSE`; Gentle caps; 65+ allowlist; coverage before filters.
2. Apply the variant in `pick()` **before** `apply_profile()`, behind release gating. Add tests.
3. Add the other variants and designs one family at a time, with tests after each.
4. Build the stamina ramp last. It touches progression (`weekly_progression.py`), so ask before starting it.
5. Run Task 2's report again, and put the before and after numbers side by side in your write-up.

**Tests and done when:**
- **For each variant × design × level, for the standard and the filter-heavy profiles:**
  - coverage holds (or the group is paused with a reason);
  - Gentle caps hold;
  - the time fits;
  - no move goes against `mode_for`;
  - only approved ids;
  - doses come from templates or `REPAIR_DOSE`;
  - same answers, same plan.
- **The goal changes the plan:** for the same person, the focus-area move count is higher for its variant than for `health`.
- **Release mode** falls back to balanced, with a note.
- All old tests still pass.

### Task 5. Variety without randomness

**Why:** people with the same answers get the same plan, which is correct and must stay. But the owner doesn't want 50 people with identical answers to see one copy-pasted list. Variety must never come from chance, and never ignore the answers.

**What to build:**
- **Equal alternatives per slot:** `templates.json` slots can already carry a third value, an "optional alternative" (`"option"` in `expand()`). Collect these, plus any the trainer adds, into **equivalence groups**: same muscles, same difficulty, same safety tags, a dose from the templates. Keep them in a new file, `Plan templates/equivalents.json`, `review: pending_trainer_review`.
- **A per-person choice:** a stable `variant_seed`, a whole number saved with the answers once at onboarding. The app part is UI later: until then the engine treats a missing seed as 0, which means "the first option". The engine picks `options[(seed + step_number) % len(options)]` among the options **that pass the person's filters**. So:
  - it's fixed for the person;
  - it changes every progression step (about every 4 weeks), keeping things fresh;
  - it's explainable ("we rotate between equal moves every 4 weeks").
- **"Boring" quit reason:** rotate every 2 weeks instead of every step (spec: `Questionnaire.md` 3.6). Ask the owner to confirm the 2 weeks.
- **Release gating:** unapproved equivalents aren't used in release mode.

**Files to ask for:**
- `templates.json`, `template_tools.py` (`expand`, `apply_profile`, `find_swap`), `plan_picker.py`;
- `Decision Model/weekly_progression.py` (for the step number);
- `test_template_isolation.py`, `test_users.json`;
- `Questionnaire.md`.

**Tests:**
- the same seed and step give the same plan;
- different seeds give different, equally valid plans;
- every chosen option passes `mode_for`;
- Gentle caps hold;
- coverage holds;
- the time fits;
- unapproved equivalents aren't used in release mode.

### Task 6. Library: split reviewer notes from user tips, and list the gaps for the trainer

**Why:**
- Some `cautions` are notes for reviewers, not user tips (for example "Fills the 'Lunges' slot in the sample plan", or "Holding a chair or wall makes it a common older-adult exercise"). The app shows them as "Tip:".
- Some areas lack beginner moves, which limits focus workouts and goal variants.

**Files to ask for:**
- `Exercise library/exercises.json`, `library_tools.py`;
- `Exercise library/Library fields.md`, `Library check report.md`, `Library expansion candidates.md`, `Writing brief.md`;
- `Written content/exercise_content.json`;
- `apps/api/main.py`.

**Steps:**
1. **Find the reviewer notes:** list every `cautions` entry, with your suggested classification (user tip or reviewer note), **as a table for the owner and trainer to confirm**. Don't move anything yet.
2. **After confirmation:**
   - move the reviewer notes to a new field, `review_notes`;
   - update `library_tools.py` validation and `Library fields.md`;
   - make `GET /v1/content/bundle` and the plan and focus responses **leave out `review_notes`**. The app then shows only real tips, with no UI change needed.
3. **The gap report:** a script, or an addition to `library_tools.py`, that writes `Exercise library/Library gaps.md`:
   - for each focus area × level (g/m/c) × common profile (Wall and Doorway only; no floor; pregnant after the first trimester; 65+; quiet small room), how many safe strength moves exist;
   - flag anything under 3.
4. **Candidates for the trainer:** from `Library expansion candidates.md` (bodyweight only; plus chair, wall, table, doorway, step or backpack), pick candidates that would fill the gaps, for example:
   - glutes: clamshell, donkey kick, fire hydrant;
   - core: side plank on the knees, standing core moves;
   - arms: moves that use a wall, chair or table.
   - **List them only. Don't add them to `exercises.json`:** every new exercise needs the trainer's choice, all the library fields, a write-up, and `"review": "approved"` before use.

**Done when:**
- the tables are ready for the trainer;
- after confirmation, `review_notes` exists and the API never sends it;
- the gap report exists;
- `library_tools.py` reports 0 problems.

### Task 7. Small fixes behind the scenes (no visible change)

**Files to ask for:**
- `apps/web/utils/planEngine.ts`, `apps/web/utils/focusWorkouts.ts`, `apps/web/data/exercisesData.ts`;
- `apps/web/screens/CheckinScreen.tsx`, `apps/web/screens/WorkoutScreen.tsx`;
- `apps/web/AGENTS.md`.

**Steps:**
1. **One API address:** export `API_BASE_URL` from `planEngine.ts` (it already is), and use it in `exercisesData.ts` instead of its own `http://127.0.0.1:8000`. Keep the `EXPO_PUBLIC_API_URL` override.
2. **Local dates:** the check-in saves `date: new Date().toISOString().split('T')[0]`, which is the UTC date. Add one helper, `localIsoDate()` (it already exists in `focusWorkouts.ts`; move it to a shared `utils/dates.ts`), and use it:
   - in `CheckinScreen.tsx` (the saved check-in date);
   - in `focusWorkouts.ts` (comparing with today);
   - in `WorkoutScreen.tsx` and `FocusWorkoutScreen.tsx` (log dates).
   Don't change anything visible.
3. **`apps/web/AGENTS.md`:** it tells AI helpers to use Expo Router and a `src/app/` folder, but the app uses `@react-navigation/native-stack` with screens in `screens/`. Correct that section to match the app (keep the rest).

**Tests:** `npx.cmd tsc --noEmit`. Ask the owner to complete a check-in and confirm the saved date is today's local date. In the browser console, `localStorage.getItem('@workout_app_last_checkin')` shows it.

### Task 8. The backend foundation (later: start only when the owner says so)

**Why:** accounts, sync, points and the leaderboard need a database. `Backend and database.md`, section 13, gives the build order.

**Files to ask for:**
- `Backend and database.md`;
- `Decisions and pre-build (11 Nov 2026)/Backend pre-build review.md`, `Product decisions and open flows.md`, `v12 follow-up and UI-to-backend crosswalk.md`;
- `apps/api/main.py`, `apps/api/requirements.txt`.

**Must include, from the pre-build review:**
- `workout_logs` with a **planned versus quick** field (focus workouts are "quick" and never earn plan points);
- a resumable session checkpoint;
- idempotent point awards;
- offline sync;
- the weekly points maximum of 117;
- a Monday 00:00 WAT reset;
- **no staff role can read health answers**;
- health answers sync only with a separate opt-in.

**Rules:**
- Python 3.14 and `psycopg[binary]`;
- migrations first;
- never commit `.env`;
- legal review items (teens, consent, data location) stay flagged.

### Task 9. The offline engine (later)

The specs want the plan engine on the phone too (offline-first): a **faithful TypeScript port** of `plan_picker.py`, `template_tools.py`, `library_tools.py` (the filters) and `focus_workouts.py`, checked against the **same test cases**. Until it exists, the app needs the API, and must never invent plans itself. Start only when the owner asks.

---

## Part F. Decisions waiting (don't build these until answered)

| Decision | Who | Notes |
| --- | --- | --- |
| "Focused-only": rework (A) or remove (B) | Owner | Task 3 |
| The whole-body base size for focused plans | Trainer | Task 3 |
| The focus workouts and their doses (`Focus workouts.md`) | Trainer | Part D |
| A focus workout on a training day, as well as the planned session? | Owner | allowed now |
| Goal variants, equivalents and new exercises | Trainer | Tasks 4–6 |
| The stamina +5-minute ramp | Trainer | `Plan engine.md` section 6 |
| "Boring": rotate every 2 weeks? | Owner | Task 5 |
| The 1-day plans (`Plan templates/1-day plans (proposal, 12 Nov 2026).md`) | Trainer, then owner | don't build |
| The trimming order, and the easier week every 4th week | Owner | `Plan engine.md` |
| The Gentle caps, the 65+ and pregnancy allowlists, substitute moves | Trainer | `Gentle dose rules (trainer review).md` |
| Teen accounts and consent, date of birth and health data, community rules, server location | Legal review | Nigeria Data Protection Act |

---

## Part G. File index (what each file is, so the owner knows what to upload)

**Start here (docs):**
- `APP OVERVIEW (for new agents).md`: the full picture.
- `README.md`: how to start the app.
- `AI_HANDOFF.txt`: a one-page summary.
- `Start here.md`: the file map and open questions.
- `HANDOVER PROCESS.md`.

**Specs:**
- `Questionnaire.md`: every question and saved key.
- `Plan engine.md`: the plan rules.
- `Flowcharts.md`.
- `Home equipment and new features (9 Nov 2026).md`: equipment, Quick workout, rest days.
- `Age and ability rules (spec addition).md`.
- `Design decisions (7 Nov 2026).md`.
- `Backend and database.md`.
- `Community (12 Nov 2026).md`.
- `Look and feel.md`: colours and type (for the later UI work).
- `Decisions and pre-build (11 Nov 2026)/`: decisions and the backend review.

**The engine:**
- **`Plan templates/`:**
  - `templates.json`: the 24 approved templates;
  - `plan_picker.py`: the weekly plan;
  - `template_tools.py`: expanding templates, filters, swaps, coverage, trimming, goal scoring, the checker;
  - `focus_workouts.py` and `.json`: focus workouts;
  - `test_*.py`: tests;
  - `test_users.json`: example answer sets;
  - generated reports: `Templates.md`, `Template check report.md`, `Plan picker test.md`, `Focus workouts.md`;
  - `qa-results.json`: Gemini's goal-focus test output;
  - the 1-day proposals.
- **`Decision Model/`:**
  - `weekly_progression.py`: steps, reviews, Gentle caps;
  - `daily_adjustments.py`: the check-in;
  - `model_test_report.py`: 400 made-up people;
  - tests;
  - `Reports/`.
- **`Exercise library/`:**
  - `exercises.json`: 58 approved exercises with all their tags;
  - `library_tools.py`: `mode_for` (the safety filter), labels, the library check;
  - `Library fields.md`: what each tag means;
  - `Library expansion candidates.md`;
  - `Writing brief.md`.
- **`Written content/`:** exercise write-ups and lessons (JSON and Markdown).

**The apps:**
- **`apps/api/`:** `main.py` (FastAPI), `requirements.txt` (fastapi 0.162.7, uvicorn 0.54.0, pydantic 2.14.3).
- **`apps/web/`:**
  - `App.tsx`: navigation and the Today screen;
  - `screens/*.tsx`;
  - `utils/planEngine.ts`, `utils/focusWorkouts.ts`, `utils/storage.ts`;
  - `data/exercisesData.ts`;
  - `package.json`: Expo 58, React Native 0.88.1, React 19.3, React Navigation.
- **`Start-WorkoutApp.ps1`:** the launcher.

**Not needed for coding:**
- `Design source/` (the screen designs, for the UI work later);
- `Sources/` (research PDFs);
- `Full chat - workout app.md` (the original chat, very long).
