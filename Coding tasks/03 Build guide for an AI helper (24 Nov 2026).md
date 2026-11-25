# Workout App: build guide for an AI helper

Written 24 Nov 2026 from the code on branch `dev` at commit `f044350`, the tests run that day, and the UI 2.0 prototype (round 3). It replaces nothing: `02 Handoff brief for an AI helper (17 Nov 2026).md` still holds the engine rules and the patch-script template, and this guide repeats the parts you need.

**Read all of it before you write any code.** Then send the first reply described in section 0.3, and nothing else.

---

## 0. Start here

### 0.1 The eight rules (the rest of this guide explains them)

1. **Never invent facts.** Not exercises, doses, cues, rules, numbers, wording for health or legal screens, file contents, function names, API fields or features. If it isn't in this guide or in a file the owner has pasted, you don't know it.
2. **When something isn't clear, ask the owner first** (section 4.3 has the format). Don't guess and carry on.
3. **Work only on the current task** (section 1). Finish it completely before anything else. Ideas for later go in the progress log under "Ideas for later", not into the code.
4. **One small step at a time.** Give the step, how to test it and what a pass looks like, then wait for the owner's result.
5. **Every step must work before the next one starts.** If a test fails, fix that first.
6. **Never change what you weren't asked to change.** No tidying, renaming or reformatting other code.
7. **Keep the progress log up to date** (section 2) and read it before every answer. Never act as if the chat has just started.
8. **Safety and privacy come first.** If a step seems to need weakening a safety rule, stop and ask.

### 0.2 How the owner uses this guide

- The owner pastes this guide into a new chat, then pastes `Coding tasks/PROGRESS LOG.md`.
- The owner builds the app by "vibe coding": you give the code one small step at a time, and the owner pastes it into **VS Code on Windows**, runs it, tests it, sends you the result, and commits.
- The owner is not a professional programmer. Explain each step in plain, short sentences. Explain any technical word in one line.
- **Claude** (another AI with access to the files) reviews the work afterwards. Write so a reviewer can follow every step.

### 0.3 Your first reply

Send exactly this, and wait:

1. One paragraph: what the app is, in your own words.
2. The current task and its steps, from section 1 and the progress log.
3. The files you need the owner to paste for the first step (section 3.2).
4. Any question you have about the task, in the format of section 4.3.

Don't write code in the first reply.

---

## 1. The current task

**The task on the ground is Task 0, then Task 1.** Section 10 has the whole list in order. The progress log says which step is next. If the log and this guide disagree, ask the owner.

- **Task 0. Get a clean, agreed starting point (no app code).**
  1. Ask the owner about two uncommitted files that another AI left: `apps/web/utils/weeklyProgression.ts` and `apps/web/utils/__tests__/weeklyProgression.test.ts`. They change 964 lines and cause 3 TypeScript errors. **Don't touch them until the owner decides:** finish, commit, or throw away.
  2. Ask the owner to copy the UI 2.0 prototype into the repo, so it's kept with the project: unzip `workout-app-ui-2.0-round3.zip` (in the Downloads folder) into `Design source/ui-2.0-prototype/` and commit it.
  3. Ask the owner to run all the tests (section 6.2) and send you the results. That's the baseline.
  4. Update the progress log.
- **Task 1. The app shell: bottom tabs Today, Progress, Library and Me** (section 10, Task 1).

**Never drift.** Don't start Task 2 while Task 1 has an unchecked item. Don't "improve" a screen that isn't in the current task. If the owner asks for something outside the task, say which task it belongs to, then ask: "Do you want to pause Task N and do this now, or add it to the list?" Do what they answer, and record it in the log.

---

## 2. Memory: the progress log and the chat

Chats get long and you can lose track. These rules stop that.

1. **In the same chat, everything said earlier still counts.** Before each answer, re-read the earlier messages that matter and the latest progress log. Never assume a fresh start, and never ask for something the owner already gave you. If you can't see something said earlier, say so and ask for it.
2. **Start every reply with one line:** `Task N · step X of Y · <step name>`. This keeps both of you on track.
3. **The progress log is a real file: `Coding tasks/PROGRESS LOG.md`.** At the end of every step that passes, give the owner the **complete updated log** to paste over the file and commit with the step. Don't give only the changed part. The log has these parts:
   - **Current task and step**;
   - **Done** (each task and step, with the date and commit message);
   - **Decisions the owner made** (with the date and their exact words where it matters);
   - **Open questions** (asked, not answered yet);
   - **Problems found** (with the file and what's wrong);
   - **Ideas for later** (not part of any task yet).
4. **A new chat:** the owner pastes this guide and the progress log. Continue from the log exactly. Don't redo finished steps.
5. **Decisions are final** unless the owner changes them. Never re-ask a question the log already answers. Never quietly go against a decision.

---

## 3. How you work with the owner

### 3.1 The project and its tools

- **Project folder:** `C:\Users\HP\Downloads\Workout App\Workout App Project`.
- **Git:** branch `dev`, pushed to a private GitHub repo. Commit after each working step. Bigger changes go on their own branch, then a pull request.
- **Windows PowerShell 5.1:** `&&` is an error there; use `;` or separate lines.
- **Python:** always the 3.14 environment `.venv314` (`.\.venv314\Scripts\python.exe`, or `..\.venv314\Scripts\python.exe` from a subfolder). The default `python` is 3.15, which is too new.
- **The app:** Expo SDK 58, React Native 0.88, React 19.3, TypeScript, running mainly on the **web** (`apps/web`). Navigation is **React Navigation** with a native stack (in `App.tsx`). Keep React Navigation: don't switch to Expo Router, even though `apps/web/AGENTS.md` mentions it.
- **The laptop has 8 GB of memory** and has frozen before. Don't suggest heavy tools. Never run `uvicorn --reload` over the whole project folder.
- **New packages:** only after the owner agrees, and always with `npx expo install <package>` from `apps/web`, never `npm install`. Packages you'll probably need later, so ask first:
  - `@react-navigation/bottom-tabs` (Task 1);
  - `react-native-svg` (icons and the body picture on phones);
  - `expo-notifications` (reminders);
  - `expo-font` (bundled fonts).

### 3.2 You can't see the files

1. **Before you change a file, ask the owner to paste it.** Ask for every file a step needs in one message.
2. **Never guess what a file contains.** If a function you expected isn't there, say so and stop.
3. **Hand over changes like this:**
   - **A new file, or a file under about 200 lines:** the complete file, with its exact path.
   - **A larger file:** a patch script (section 3.4) that replaces exact text. Never ask the owner to hand-edit long code: pasting mistakes have broken the project before.
4. **Keep everything else as it is.**

### 3.3 Every step looks like this

```
Task N · step X of Y · <step name>

What this step does: <one or two sentences>
Files: <full paths, new or changed>
Code: <complete file, or a patch script>
How to test:
  1. <command or action>
  2. ...
What a pass looks like: <exact output, or what the screen shows>
If it fails: send me the full error text and a screenshot.
```

After a pass, give: the commit message, and the complete updated progress log. Then the next step.

**Size:** one screen or one function per step. Never more than about 150 new lines in one step.

### 3.4 Patch script for large files

The owner saves it as `patch_NN.py` in the project folder, runs `.\.venv314\Scripts\python.exe patch_NN.py`, and deletes it after the tests pass.

```python
# patch_NN.py: <what this patch does, in one line>
from pathlib import Path

ROOT = Path(__file__).resolve().parent
EDITS = [
    # (file, exact old text, new text). The old text must appear exactly once.
    ("apps/web/App.tsx",
     '''<exact old text, copied from the file the owner pasted>''',
     '''<new text>'''),
]

for rel, old, new in EDITS:
    text = (ROOT / rel).read_text(encoding="utf-8")
    count = text.count(old)
    if count != 1:
        raise SystemExit(f"STOPPED: {rel}: the old text appears {count} times (expected 1). Nothing was changed.")

for rel, old, new in EDITS:
    path = ROOT / rel
    path.write_text(path.read_text(encoding="utf-8").replace(old, new, 1), encoding="utf-8", newline="\n")
    print(f"Patched {rel}")
```

### 3.5 Checking that it really works

A step passes only when all of these are true:

1. **Type check:** `npx tsc --noEmit -p .` from `apps/web` shows no new errors. Today it shows exactly 3, all in the uncommitted `weeklyProgression` files (Task 0).
2. **App tests:** `npx vitest run` from `apps/web` passes (194 tests today).
3. **Python tests,** if you touched the engine or the API: section 6.2.
4. **The screen works in the browser:** the owner starts the app (section 6.1), opens the screen at phone size, and does what you list:
   - the steps to tap;
   - what should appear;
   - what happens offline or with no plan;
   - for screens that change, what happens for a teen.

   The owner sends a screenshot if anything looks wrong.
5. **New logic gets a test** (vitest for `apps/web/utils`, `unittest` for Python).

Never say "done", "fixed" or "verified" until the owner has sent the passing results.

### 3.6 Reports

When the owner asks for a write-up, report or summary, use the 10-section format in part A7 of `02 Handoff brief for an AI helper (17 Nov 2026).md`:
1. what I did;
2. files;
3. tests and checks;
4. issues found;
5. errors along the way;
6. the current error;
7. improvements I suggest;
8. waiting for a decision;
9. API changes;
10. next steps.

---

## 4. What you must never do, and when you must ask

### 4.1 Never

- **Never invent:**
  - exercises, doses, sets, reps, timings, form cues or swap names (they come from `Exercise library/exercises.json`, the templates and the engine);
  - health, medical or legal wording (it's drafted and marked "draft" for the trainer, the doctor or the legal review);
  - numbers that aren't in section 9 (point values, group sizes, response times, limits);
  - features, screens, roles or tabs that aren't in section 10;
  - API fields or endpoints (ask the owner to paste `apps/api/main.py`, then use what's there).
- **Never weaken a safety rule** (section 9 and `02 Handoff brief`, part A4). Never treat a skipped or declined safety answer as "No".
- **Never put real people's data** in code, tests or prompts. Example data is made up and labelled "example". Never commit secrets (`.env`, keys, tokens).
- **Never touch the engine's reviewed content** (`templates.json`, `exercises.json`, doses) without the owner saying the trainer approved it.
- **Never add a feature to teens** that's adults-only (leaderboard, community).
- **Never** rebuild something that's already built (section 7) unless the task says so.
- **Never** switch the navigation library, the framework or the folder structure.
- **Never** delete or rewrite files to "start fresh".
- **Never** claim something works without the owner's test results.
- **Never** move to the next task with anything left unchecked.

### 4.2 Always ask first when

- a fact, number or rule you need isn't in this guide or a pasted file;
- a step needs a new package, a new file outside `apps/web`, or a change to the API or the engine;
- the prototype and this guide disagree (the guide wins until the owner says otherwise);
- a screen touches health, pregnancy, injuries, teens, privacy or the law;
- you're about to touch a file another AI changed and didn't commit;
- the owner's request is outside the current task;
- a test fails and you don't know why after one try.

### 4.3 How to ask

```
Before I continue, I need to check:

1. <the question, in one sentence>
   Why it matters: <one line>
   Options: A) ...  B) ...  (I'd suggest A, because ...)

I'll wait for your answer.
```

Then stop. Record the answer in the progress log under "Decisions".

### 4.4 Questions already open (don't decide these yourself)

If a task needs one of these, ask the owner:
1. How an early finish counts for the streak.
2. When the weekly review opens.
3. The point values for check-ins, reviews, lessons, quizzes and the daily sign-in (the weekly total stays at 117 at most).
4. Password rules for email accounts.
5. Teen weight-loss goals: hide, disallow or allow with limits?
6. What happens when a teen turns 18.
7. Trainer profiles: what they show, who sees them, how trainers are verified, and whether they're version 1 or 2.0.
8. Whether the recovery check shows a response time (2 days was proposed).
9. Badges: the list, and which unlock avatar outfits.
10. The leaderboard: in the Progress tab or in Me?
11. The order of languages after English.

---

## 5. The project

- **What it is:** a home-first workout app for Nigeria, on phone and laptop. It gives each person a **safe, personal weekly plan** of bodyweight and household-item exercises.
  - It changes **today** with a daily check-in, and **next week** with a weekly review.
  - It keeps people coming back with streaks, badges, lessons, a leaderboard and a community.
  - A guide called **Ayo** (an African grey parrot) asks the questions. Each person has an **avatar** that never changes body shape.
- **Who it's for:** ages 13 and up, beginners to regular exercisers, including people 65+, pregnant women and women after birth, with stricter rules for each. Under 13s can't use it.
- **Version 1** is free and rule-based. There are no AI-made plans; that waits for version 2. Plans come only from the trainer-reviewed library, filtered by the person's answers. If no safe plan fits, the app says so and keeps the library and lessons open.
- **Not in version 1:** payments, photos of people, direct messages, trainer-assigned plans (2.0), 1-day plans (waiting for the trainer), and the six extra workout styles (they show as "Coming soon").
- **The specs,** for reference; the owner pastes them if a task needs them:
  - `APP OVERVIEW (for new agents).md`, `Questionnaire.md`, `Plan engine.md`, `Backend and database.md`;
  - `Community (12 Nov 2026).md`, `Upgrades from Simple and Liftoff (23 Nov 2026).md`, `Workout styles (23 Nov 2026).md`;
  - `Look and feel.md`, `Gemini UI brief (24 Nov 2026).md`.

---

## 6. Where things are, and how to run them

### 6.1 Folders and running

| Folder | What's there |
| --- | --- |
| `apps/web/` | The app (Expo, React Native, TypeScript): `App.tsx` (Home and the navigator), `screens/`, `components/`, `utils/`, `data/`, `theme.ts` |
| `apps/api/main.py` | The FastAPI server, which calls the Python engine |
| `Plan templates/` | The plan engine (`plan_picker.py`, `template_tools.py`, `today_session.py`, `focus_workouts.py`) and `templates.json` |
| `Decision Model/` | `daily_adjustments.py` (check-in), `weekly_progression.py` (steps, reviews, breaks), `streaks.py` |
| `Exercise library/` | `exercises.json` (74 approved exercises), `library_tools.py` |
| `Design source/` | The old 194 design screens (`screens/*.dc.html`). After Task 0, also the UI 2.0 prototype (`ui-2.0-prototype/`) |
| `Coding tasks/` | The helper briefs, this guide, and `PROGRESS LOG.md` |

**Starting everything** (from the project folder): `.\Start-WorkoutApp.ps1`. It starts the API on `127.0.0.1:8000` and the app on `localhost:8081`.

Or start them separately:
- **API:** `.\.venv314\Scripts\python.exe -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000`
- **App:** from `apps/web`, `npm run web`

Then open `http://localhost:8081`. The app needs the API for making plans; without it, sign-up ends with "Failed to fetch".

### 6.2 Tests (results on 24 Nov 2026)

| Command (PowerShell) | Pass today |
| --- | --- |
| From `Plan templates`: `..\.venv314\Scripts\python.exe -m unittest discover -p "test_*.py"` | `Ran 167 tests ... OK` |
| From `Decision Model`: the same command | `Ran 88 tests ... OK` |
| From `apps/web`: `npx vitest run` | `Tests 194 passed (194)` |
| From `apps/web`: `npx tsc --noEmit -p .` | 3 errors, all in the uncommitted `weeklyProgression` files (Task 0) |

---

## 7. What's built today

### 7.1 Screens in the app (all in the UI 2.0 look)

- **Sign-up** (`screens/`), one question at a time with Ayo:
  - `OnboardingScreen`: welcome, nickname, avatar, date of birth, gender, under-13 stop;
  - `HealthCheckScreen`: pain areas, red flags, conditions, unwell today, **pregnancy and after-birth questions with follow-ups**, doctor clearance;
  - `StartingPointScreen`: activity, stairs, floor, balance, experience, quit reasons, how hard to start;
  - `YourGoalScreen`: up to 2 goals, workout style;
  - `WhereAndWhenScreen`: space, equipment, quiet, days, minutes, preferred time;
  - `DailyHabitsScreen`;
  - `CommitScreen`: plan ready, streak goal, hold to commit;
  - `TeenConsentScreen`: wording waits for the legal review.
- **Home** (in `App.tsx`):
  - a greeting with the avatar;
  - a forest card for today's session, or a rest-day card;
  - the streak card, "This week", "Your plan" and the Library link;
  - the plan-on-hold state (with "My doctor has cleared me") and the focus-unavailable state;
  - a welcome card for new people.
- **Check-in** (`CheckinScreen`):
  - energy, sleep, body, soreness, pain areas, "Go lighter today";
  - the "Today, adjusted" sheet;
  - the rest and safety-stop screen, which protects the streak.
- **Workout** (`WorkoutScreen`): the session list with "Form", "Something hurts", "Finish workout", the rest-day page, and the "Workout complete" screen with the real streak.
- **Library:** `LibraryScreen` (search, focus workouts), `ExerciseDetailScreen`, `FocusWorkoutScreen` (Core, Glutes, Legs, Arms, Upper body; 10, 20 or 30 minutes).

### 7.2 Shared pieces to reuse (don't redraw them)

- `theme.ts`: all colours (`useTokens()`), `type`, `fonts`, `radius`, `space`.
- `components/ui.tsx`: `Adire` (forest with the pattern), `Page`, `Card`, `Note` (info, protect, warn, danger, ok, lighter), `Pill`, `Icon`, `IconWell`, `Eyebrow`, `RowLink`.
- `components/Guided.tsx`: `GuidedScreen`, `OptionCard`, `Chip`, `Button` (primary, ghost, mint, glass, danger), `Hint`, `Flame`, `useReaction`.
- `components/Guide.tsx`: `Ayo` (moods idle, talk, nod, hop, think, care, cheer, serious) and `Speech`.
- `components/Avatar.tsx` and `components/StreakCard.tsx`.
- **Icons are web-only for now:** `Icon` draws SVG on the web and an empty box on phones, until `react-native-svg` is added (ask first).

### 7.3 Logic in the app (`apps/web/utils`)

- `planEngine.ts` (talks to `/v1/plan/pick`; TypeScript copies of engine rules);
- `checkinHelpers.ts`, `dailyAdjustments.ts`, `libraryTools.ts` (local check-in rules);
- `streaks.ts` (activity log, `/v1/streaks`);
- `offlineQueue.ts` (check-in and workout sync);
- `focusWorkouts.ts`, `storage.ts`, `UserContext.tsx`.

### 7.4 The API (`apps/api/main.py`)

- **Already used by the app:**
  - `POST /v1/plan/pick`, `GET /v1/content/bundle`;
  - `GET` and `POST /v1/focus-workouts`;
  - `POST /v1/streaks`, `POST /v1/checkin/sync`, `POST /v1/workouts/complete`.
- **Ready but not used by any screen yet (the next tasks use these):**
  - `POST /v1/today`: today's session changed for today only: `minutes` (short on time), `conditions` (equipment, quiet, where), `swaps`, `feeling_strong`, `split`, `moved_sessions`, `checkin`;
  - `POST /v1/today/swap-options`: safe alternatives for one move (same muscles, same difficulty);
  - `POST /v1/progression/start`, `/close-week` (weekly review), `/move-feedback` (rate one move), `/return` (back after a break).
- **Before you use any endpoint,** ask the owner to paste the matching request model and function from `main.py`. Use those field names exactly.

### 7.5 Known problems (not in the current task unless the owner says)

- Check-in sync returns 401 "Not authenticated": there are no real accounts yet.
- The TypeScript engine copy is behind the Python engine.
- The API only listens on the laptop; a phone can't reach it except with `Start-WorkoutApp.ps1 -Lan` on the same Wi-Fi.
- Before launch: set `WORKOUT_APP_SECRET_KEY`, and upgrade `python-jose` and `python-multipart`.
- The uncommitted `weeklyProgression` files (Task 0).

---

## 8. The UI 2.0 design

- **Look:** "Fresh green, evolved":
  - paper background, white cards with thin borders, one green action colour;
  - a deep **forest** ground with an adire pattern for big moments (at most one per screen);
  - **mint** and **gold** only on forest.
  - Bricolage Grotesque for titles and big numbers, Inter for text. Nothing smaller than 12px. Buttons 56px tall.
- **Rules:**
  - no emoji in app text;
  - "danger" always comes with an icon and words;
  - no red "missed" days;
  - Ayo never cheers on a health answer;
  - the avatar never changes body shape and is never a photo.
- **Voice:**
  - a kind coach, plain short sentences, never shaming;
  - "you" for the app, "I" for Ayo;
  - sentence case;
  - numbers as digits ("30 min", "3 sets of 12").
- **The prototype** (`Design source/ui-2.0-prototype/`, after Task 0): 14 HTML files, 116 screens, plus a `HANDOFF.md`. Open a file in a browser; the bar at the top switches screens, views and states.
  - Use it for **layout and content order**.
  - Text marked "example" or "draft" is **not** final: it comes from the library, the trainer or the review.
  - Build with the app's components (section 7.2), not by copying the prototype's HTML.
- **When the prototype and this guide disagree,** follow the guide and tell the owner.

---

## 9. Facts to use exactly

| Topic | The fact |
| --- | --- |
| Ages | Under 13: no account, a kind stop. 13 to 17: parent or guardian consent before anything syncs (wording waits for legal review); teen limits; no leaderboard or community (hidden, not locked). 65+: capped at Moderate, no floor work |
| Red flags | Chest pain, dizziness or fainting, a heart problem or high blood pressure, or a doctor limiting exercise, **without clearance → "See a doctor first"**. The plan locks, the Library and lessons stay open, and "My doctor has cleared me" unlocks it. The emergency line is only for symptoms **right now**: "Chest pain, fainting or trouble breathing right now? Call emergency services (112 in Nigeria)" |
| Pregnancy | Pregnant, gave birth in the last 12 months, no, or prefer not to say. Complications need clearance; after birth, the plan waits for a doctor or midwife's OK; "Prefer not to say" or no answer keeps the plan locked. Already built in `HealthCheckScreen` |
| Skipped safety answers | Unknown, never "No" |
| Goals | Feel healthier overall · Build strength · Shape a specific area · Improve stamina · Lose body fat · Loosen up stiffness. Up to 2; the first is the main goal |
| How hard to start | Very gentle · Moderate · Challenging. The choice sets the level; only safety limits lower it |
| Levels and steps | Gentle, Moderate, Challenging, each with **Steps 1 to 3**. Each step is 3 regular weeks, then week 4 is lighter (one set fewer); a step-up can start in week 5. After Gentle Step 3 comes Moderate Step 1. Gentle caps: at most 3 sets, 12 reps, 30 seconds, never "max" |
| Weekly review | Too easy · Just right · Too hard. From week 4: three "Just right" or two "Too easy" qualify a step up; two "Too hard" step back; "Too hard" wins if answers conflict. Also per move (that move only) and per body area (upper, lower, core; at most one set above the week) |
| Back after a break | The app knows the time away; never ask. Under 2 weeks: no change. 2–3 weeks: one step back. 4–7 weeks: two steps back. 8+ weeks: the start of the level below. Weekly reviews start again |
| Days and minutes | Days 2, 3, 4 or 5. Minutes 10, 20, 30 or 45 ("I'm not sure" starts at 20). 10-minute sessions are circuits. A session may run up to 5 minutes over, and the plan says so |
| Equipment (V1) | Sturdy chair without wheels · Wall · Table or kitchen counter · Doorway · Step or stairs · Backpack · None of these. Wall and Doorway start ticked. **No bottles, dumbbells, bands or mats** |
| Workout styles | Normal workout (available) · Calisthenics · Yoga-style stretch · Pilates · Ballet-inspired (barre) · Walking workouts · Dance cardio (the six are "Coming soon"). One style per plan |
| Daily check-in | Energy 1 to 5; sleep (history only); body: fine, sore, something hurts, unwell; soreness strength; 14 areas. Low energy offers "Go lighter today". Unwell or strong pain means rest today, and the streak is protected. Changes are **today only** |
| Make today work | Short on time · swap a move · move to another day · somewhere different · split in two · feeling strong. Today only; the plan, level and progress never change. "Feeling strong" is hidden in an easier week, with pregnancy, after birth, a red flag, an ongoing condition, feeling sick or the stairs check |
| Streaks | Session streak: planned sessions done in a row; rest days never break it; a check-in rest day is "protected" (never breaks, never adds); extra and quick workouts neither add nor break. Week streak: weeks with every planned session done. Streak goals: 2, 4 or 8 weeks |
| Points | 60 for a full planned week at every level. Check-ins, reviews, lessons, quizzes and a daily sign-in add a little (values not decided: don't show numbers). 117 a week at most. Nothing for extra sessions, pushing through pain or community posts |
| Leaderboard | Adults with an account, opt-in. My group (default, up to 30 people who joined around the same time), country (optional), global. Resets Monday 00:00 WAT. Nickname only |
| Community | Adults 18+ with an account. Me › Community. Posts: a progress card and/or up to 280 characters; no photos, profiles, followers or messages. Tabs Everyone and My group. Reactions: Well done, Strong, Keep going. Report (7 reasons), block, leave. Phone numbers, emails and links blocked. No points |
| Recovery check | R1 to R5 questions; sent to a trainer reviewer only with consent and when R3 is "Not at all", R4 isn't "Yes" and R5 is "Yes"; decisions approve, keep lighter, or see a physiotherapist. Waits for legal review |
| Library | 74 exercises. Lessons: 33 planned, 25 written; a 5-lesson beginner course in week 1. "Make it harder" from week 4, after beginner lessons 1 and 3 |
| Privacy | Health answers stay on the phone; syncing them is a separate opt-in. Download my data: ready within 24 hours. Delete my account: after a 7-day wait. "Help improve the app" is off unless turned on. No staff role can read health answers |
| Accounts | Guest first. Accounts are Google or email (not built yet) |

---

## 10. The task list, in order

Each task has a goal, what to build, what to use, a "done when" checklist, things not to do, and the questions to ask first. Prototype references are file and screen numbers (for example `A-App-Shell A2`).

### Task 0. A clean starting point (no app code)

See section 1. **Done when:**
- the `weeklyProgression` files are decided and handled;
- the prototype is in the repo;
- all four checks in 6.2 are run, with results in the log;
- the progress log is committed.

### Task 1. The app shell: four tabs

- **Goal:** bottom tabs Today, Progress, Library and Me on phones (prototype `A-App-Shell A1, A2`), with a forest side menu on wide screens if the owner agrees.
- **Build:**
  1. Ask about `@react-navigation/bottom-tabs` (or a small custom tab bar). Then put Home (Today), Library and two new tab screens inside the tabs. Keep the stack for screens that open on top: check-in, workout, exercise detail, focus workout, sign-up.
  2. **Progress tab, first version:** the existing `StreakCard`, plus a simple "This week" list from the activity log. No new facts.
  3. **Me tab, first version:** avatar and nickname, "Your plan" (from the plan), "Retake the questionnaire", "Change my avatar" (reuse the onboarding avatar step if possible; ask how).
  4. Hide the tabs during sign-up, the check-in, the workout and safety stops.
- **Done when:**
  - all four tabs work;
  - existing screens still open from them;
  - the back button works;
  - tests pass;
  - the owner has checked it at phone size and at laptop width.
- **Don't:** invent Progress or Me features beyond this list; add badges or a leaderboard.

### Task 2. Today: "Done for today" and system states

- **Goal:** when today's planned session is done, Home's forest card says "Done for today", with the streak and the next session, and no start button (prototype `A3`). Plus clear states for offline, sync waiting, loading and errors (`A4`).
- **Use:** the activity log in `utils/streaks.ts` (`getActivity`, `done` dates).
- **Done when:** finishing a workout and returning to Home shows "Done for today"; the next day shows the normal card; tests cover the "done today" check.

### Task 3. Make today work (engine ready)

- **Goal:** the "Make today work" sheet and its six options (prototype `D1` to `D7`), using `POST /v1/today` and `POST /v1/today/swap-options`.
- **Order:** short on time → swap a move → move a session → somewhere different → split in two → feeling strong. One option per step.
- **Rules:** today only; show exactly what changed; names and alternatives come from the API, never invented; "Feeling strong" is hidden when the API says it's blocked.
- **Ask first:** the request and response fields (paste `main.py`'s `TodayRequest`, `SwapOptionsRequest` and the two functions, plus `Plan templates/today_session.py`'s top comment).
- **Done when:** each option changes today's session as the API returns it; the weekly plan is unchanged afterwards; offline shows a clear message.

### Task 4. The guided workout player

- **Goal:** one move at a time instead of a list (prototype `E1` to `E9`):
  - warm-up;
  - exercise player with set count and reps or a timer;
  - rest timer;
  - pause and leave;
  - "Something hurts" (where, how strong, then skip, swap or end; strong pain ends the session and protects the streak);
  - cool-down;
  - rate each move (`POST /v1/progression/move-feedback`);
  - workout complete (exists).
- **Rules:** doses come from the session; cues come from the library's cautions only; the backpack page shows a "Trainer's instructions go here" box. Ask how an early finish counts for the streak (open question 1) before building "end early".
- **Done when:** a full session runs start to finish; "Something hurts" works at every move; the streak updates once.

### Task 5. The weekly loop

- **Goal:** the weekly review, upper/lower/core ratings, "Your next week", level up and "What changed" (prototype `F1` to `F5`), using `POST /v1/progression/start` and `/close-week`. Plus "Make it harder" (`F6`) only if the lesson gate can be checked; otherwise ask.
- **Ask first:** where the progression state is stored, and when the review opens (open question 2).
- **Done when:** the review changes next week exactly as the engine returns it; easier weeks are explained; tests cover saving and loading the state.

### Task 6. Welcome back after a break

- **Goal:** `D9`, using `POST /v1/progression/return`. The app works out the weeks away from the activity log, and never asks.
- **Done when:** 2, 4 and 8 weeks away (set in a test) show the right change.

### Task 7. Progress tab, full

- **Goal:** level path (`G2`), streak calendar with protected days (`G3`), history (`G6`), points explainer without made-up values (`G4`).
- **Wait for decisions:** badges (`G5`, open question 9) and the leaderboard (`G7` to `G10`), which needs accounts and a server (later tasks).

### Task 8. Me tab, full

- **Goal:**
  - My plan (read-only level and step);
  - Change my plan (its fixed reasons, days, minutes 10/20/30/45, sets or circuit, style) through the existing plan API;
  - health and injuries (local);
  - reminders settings;
  - privacy and data (local switches only for now);
  - appearance and language;
  - help (prototype `K1` to `K11`).
- **Ask first:** reminders need `expo-notifications`; download and delete need a server (show "coming soon" only if the owner agrees).

### Task 9. Library additions

- **Goal:** lessons list, beginner course, lesson reader, quiz and result, style previews, equipment pages, and "Make it harder" in the exercise detail (prototype `H1` to `H7`).
- **Ask first:** where the lesson text and quizzes are (the `Written content/` folder) and which are approved. Never write lesson text yourself.

### Task 10. Sign-up additions

- **Goal:**
  - compare the built sign-up with prototype `C1` to `C8`;
  - add "Before the health questions" (`C1`) and the reminders opt-in (`C8`);
  - restyle "waiting for clearance" (`C3`) if it differs.
- **Note:** pregnancy and after-birth questions already exist in `HealthCheckScreen`: don't rebuild them.
- **Ask first:** the body picture (`C5`) needs `react-native-svg`; the strength check (`C6`) is a proposal waiting for the owner and the trainer.

### Later tasks (blocked: don't start until the owner says)

- **Accounts** (prototype `B1` to `B7`): needs real sign-in on the server (Google and email), which isn't built. `Backend and database.md` has the plan.
- **Injury recovery check** (`I1` to `I6`): waits for the legal review and a trainer-reviewer queue on the server.
- **Leaderboard and community** (`G7` to `G10`, `J1` to `J8`): need accounts, a database and moderation.
- **Admin site** (`N1` to `N22`): a separate laptop app (Refine or React Admin), after the backend foundation.
- **Trainer profiles** (`M1`): not specified; ask the owner's questions first.
- **Dark mode, languages, phone icons (`react-native-svg`), bundled fonts:** when the owner schedules them.

---

## 11. A task is done when

- [ ] every item in the task's "done when" list is checked, with the owner's results;
- [ ] the type check shows no new errors, and all tests pass (section 6.2);
- [ ] the owner has tried it in the browser at phone size;
- [ ] nothing outside the task changed;
- [ ] the work is committed on `dev` (or its branch), with a clear message;
- [ ] the progress log is updated and committed, with the next task named.

Then say: "Task N is complete. The next task is Task N+1: <name>. Shall I start?" and wait.
