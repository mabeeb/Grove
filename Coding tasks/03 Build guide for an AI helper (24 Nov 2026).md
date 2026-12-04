# Workout App: build guide for an AI helper

> **Every AI: read `docs/AI_RULES.md` first.** Those are the owner's standing rules. They win over this guide. Then read `docs/BUILD_STATE.md`, the single source of truth for what's done, broken and next, and `docs/USER_PROFILE.md`.

Written 24 Nov 2026 from the code on branch `dev` at commit `f044350`, the tests run that day, and the UI 2.0 prototype (round 3). **Updated 28 Nov 2026**: every path, command and result in sections 3, 6 and 7 was checked against the code and re-run (Linux, Python 3.13, Node 22). The owner moved from Windows to Linux on 27 Nov 2026, so section 6 is now Linux-first; the owner's own computer hasn't run the commands yet (NEEDS CONFIRMATION). It replaces nothing: `02 Handoff brief for an AI helper (17 Nov 2026).md` still holds the engine rules and the patch-script template, and this guide repeats the parts you need.

**Read all of it before you write any code.** Then send the first reply described in section 0.3, and nothing else.

---

## 0. Start here

### 0.1 The eight rules (the rest of this guide explains them)

These sit under the owner's standing rules in `docs/AI_RULES.md`. If anything here disagrees with that file, follow `docs/AI_RULES.md` and tell the owner.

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
- The owner builds the app by "vibe coding": you give the code one small step at a time, and the owner pastes it into **VS Code on Linux** (Windows until 27 Nov 2026), runs it, tests it, sends you the result, and commits.
- The owner is not a professional programmer. Explain each step in plain, short sentences. Explain any technical word in one line.
- **Claude** (another AI with access to the files) reviews the work afterwards. Write so a reviewer can follow every step.

### 0.3 Your first reply

Send exactly this, and wait:

0. "Resuming at: <task>" with a 3-line summary from `docs/BUILD_STATE.md` (`docs/AI_RULES.md`, rule 3).
1. One paragraph: what the app is, in your own words.
2. The current task and its steps, from section 1 and the progress log.
3. The files you need the owner to paste for the first step (section 3.2).
4. Any question you have about the task, in the format of section 4.3.

Don't write code in the first reply.

---

## 1. The current task

**`docs/BUILD_STATE.md` says which task is current** ("Stopped at" and "Next 3 actions"). Section 10 has the whole list in order. If `BUILD_STATE.md`, the progress log and this guide disagree, show the owner the difference and ask.

**Done since 24 Nov 2026** (VERIFIED from the commits on `dev`): Task 0 (`c7412c7`), Task 1, the four tabs (`c6b5b50`), Task 2, "Done for today" (`a450b9c`), the Progress screen from Task 7 (`6b83c50`, logged as "Task 3"), Task 3, "Make today work" (`147db3b`: all six options, D2 to D7), and Task 4, the guided workout player (`ff504aa`: E1 to E9, with ending early). The owner's browser test of them is NEEDS CONFIRMATION. Task 5, Task 6, and the lesson/quiz part of Task 9 are built in code on 28–29 Nov 2026 and committed on 29 Nov, not yet owner-tested. 29 Nov also brought the shorter sign-up and the doctor-approved health wording (`Sign-up redesign (29 Nov 2026).md`). **29 Nov 2026, later:** the owner had another AI's new Me screens removed and the pages restored, then asked for every unbuilt screen to be fitted inside the built screens, with nothing that can't work live. **For any UI work, follow `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`**: what's built and protected, what each planned screen became (keep, fold in, or park), and the batches in order. **Next:** its Batch A. The owner's iPhone tap-through is still open.

**Note on numbers:** the progress log numbered the Progress screen "Task 3", but in section 10 it's Task 7, and Task 3 is "Make today work". Use the numbers in section 10 unless the owner says otherwise.

**Never drift.** Don't start Task 2 while Task 1 has an unchecked item. Don't "improve" a screen that isn't in the current task. If the owner asks for something outside the task, say which task it belongs to, then ask: "Do you want to pause Task N and do this now, or add it to the list?" Do what they answer, and record it in the log.

---

## 2. Memory: the progress log and the chat

Chats get long and you can lose track. These rules stop that.

1. **In the same chat, everything said earlier still counts.** Before each answer, re-read the earlier messages that matter and the latest progress log. Never assume a fresh start, and never ask for something the owner already gave you. If you can't see something said earlier, say so and ask for it.
2. **Start every reply with one line:** `Task N · step X of Y · <step name>`. This keeps both of you on track.
3. **Status lives in `docs/BUILD_STATE.md`** (`docs/AI_RULES.md`, rule 3): the status table, "Stopped at", decisions and the next 3 actions. Update it after every step that passes, in the same commit.
4. **The progress log is a real file: `Coding tasks/PROGRESS LOG.md`.** It keeps the step-by-step history. At the end of every step that passes, give the owner the **complete updated log** to paste over the file and commit with the step. Don't give only the changed part. The log has these parts:
   - **Current task and step**;
   - **Done** (each task and step, with the date and commit message);
   - **Decisions the owner made** (with the date and their exact words where it matters);
   - **Open questions** (asked, not answered yet);
   - **Problems found** (with the file and what's wrong);
   - **Ideas for later** (not part of any task yet).
5. **A new chat:** the owner pastes `docs/AI_RULES.md`, `docs/BUILD_STATE.md`, this guide and the progress log. Continue from the log exactly. Don't redo finished steps.
6. **Decisions are final** unless the owner changes them. Never re-ask a question the log already answers. Never quietly go against a decision.

---

## 3. How you work with the owner

### 3.1 The project and its tools

- **Project folder:** `~/Documents/workout-app` on Linux (stated by the owner, 28 Nov 2026, with a screenshot).
- **Git:** branch `dev`, pushed to a private GitHub repo. Commit after each working step. Bigger changes go on their own branch, then a pull request.
- **The terminal:** bash on Linux.
- **Python:** always the 3.14 environment `.venv314` in the project folder (`.venv314/bin/python`, or `../.venv314/bin/python` from a subfolder). Don't use Python 3.15: it's too new. Section 6.0 says how to make it.
- **The app:** Expo SDK 58, React Native 0.88, React 19.3, TypeScript, running mainly on the **web** (`apps/web`). Navigation is **React Navigation** with a native stack (in `App.tsx`). Keep React Navigation: don't switch to Expo Router, even though `apps/web/AGENTS.md` mentions it.
- **The laptop had 8 GB of memory** and froze before (on Windows; whether that's the same computer on Linux is NEEDS CONFIRMATION). Don't suggest heavy tools. Never run `uvicorn --reload` over the whole project folder.
- **New packages:** only after the owner agrees, and always with `npx expo install <package>` from `apps/web`, never `npm install`. Already installed: `@react-navigation/bottom-tabs` (Task 1, 25 Nov), `@react-native-community/netinfo` and `react-native-svg` `15.16.0` (4 Dec 2026, owner's OK: phone icons; the body picture `C5` is still parked). Packages you'll probably need later, so ask first:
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

The owner saves it as `patch_NN.py` in the project folder, runs `.venv314/bin/python patch_NN.py`, and deletes it after the tests pass.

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

1. **Type check:** `npx tsc --noEmit -p .` from `apps/web` shows no errors (0 on 27 Nov 2026).
2. **App tests:** `npx vitest run` (or `npm test`) from `apps/web` passes (31 files, 300 tests on 4 Dec 2026).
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
2. When the weekly review opens. **28 Nov 2026, stated by user:** after the last planned session of the week is marked done, with the next app open after the week ended as the fallback.
3. The point values for check-ins, reviews, lessons, quizzes and the daily sign-in. **28 Nov 2026, stated by user:** no fixed weekly cap, streaks add points, other tasks give fewer; the numbers were approved the same day and are in `Backend and database.md`, section 8.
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
  - `Look and feel.md`.

---

## 6. Where things are, and how to run them

**The owner moved to Linux on 27 Nov 2026** (stated by the owner), so the commands below are for Linux. Every Linux command was run on 27 Nov 2026 on a clean clone (Linux, Python 3.13, Node 22), and the results shown are the ones it gave: **VERIFIED** there. The owner's own Linux computer hasn't run them yet: NEEDS CONFIRMATION until they do. If a result stops matching, fix this section in the same commit as the change that broke it, and update `docs/BUILD_STATE.md`.

Folder names have spaces, so keep the quotes. Commands start from the **project folder** (the folder the repository was cloned into) unless they say otherwise.

### 6.0 First-time setup on a new computer

**Tools to install once:**

| Tool | Version | Check it with |
| --- | --- | --- |
| Git | any recent | `git --version` |
| VS Code | any recent | — |
| Python | **3.14** for `.venv314` (3.13 also ran every test on 27 Nov 2026). Not 3.15: some API packages have no ready-made builds for it yet | `python3.14 --version` |
| `python3.14-venv` (Debian and Ubuntu only) | — | Without it, `python3.14 -m venv` fails with "ensurepip is not available" |
| Node.js | **22.13 or newer in the 22 line, or 24.3 or newer** (LTS). Expo SDK 58 and React Native 0.88 refuse older versions (their `engines` field) | `node --version` |
| npm | comes with Node.js (10.9 tested) | `npm --version` |
| curl | any | `curl --version` (the launcher uses it) |
| Google Chrome or Chromium, and `zip` | any | Only for the screens download (6.5) |

If your Linux doesn't offer Python 3.14 yet, 3.13 works: use `python3.13` wherever this guide says `python3.14`, and keep the folder name `.venv314` so every command still matches.

**Get the code** (the repository is private: https://github.com/mabeeb/workout-app):

```bash
git clone https://github.com/mabeeb/workout-app.git
cd workout-app
git checkout dev
```

Start each session in the project folder with `git pull`, then `git log --oneline -5`. (On the owner's Linux computer the project is `~/Documents/workout-app`: `cd ~/Documents/workout-app`.)

**The Python environment** (`.venv314`, in the project folder, used by the engine, the API and the launcher):

```bash
python3.14 -m venv .venv314
.venv314/bin/python -m pip install -r apps/api/requirements.txt
```

`requirements.txt` pins `fastapi`, `uvicorn`, `pydantic`, `python-jose[cryptography]`, `bcrypt`, `slowapi`, `python-multipart` and `structlog`. The engine and its tests use only Python's built-in modules. `./start-workout-app.sh` makes `.venv314` and installs these itself if they're missing.

**The app's packages:**

```bash
cd apps/web
npm ci
```

`npm ci` installs exactly what's in `package-lock.json` (574 packages, about 10 seconds with a warm cache). It should finish with no errors. (Until 27 Nov 2026 it printed a `patch-package` error: that broken patch is gone, see 7.5.)

### 6.1 Folders and running

| Folder | What's there |
| --- | --- |
| `apps/web/` | The app (Expo SDK 58, React Native 0.88, TypeScript): `App.tsx` (the navigator and Home), `screens/`, `components/`, `utils/` (with tests in `utils/__tests__/`), `data/`, `theme.ts`, `metro.config.js` |
| `apps/api/` | `main.py`, the FastAPI server, which loads the Python engine and the exercise library from the project folder; `test_cors.py`, `test_checkin.py`; `requirements.txt` |
| `Plan templates/` | The plan engine (`plan_picker.py`, `template_tools.py`, `today_session.py`, `focus_workouts.py`), `templates.json`, `goal_variants.json`, `focus_workouts.json`, `test_users.json`, tests |
| `Decision Model/` | `daily_adjustments.py` (check-in), `weekly_progression.py` (steps, reviews, breaks), `streaks.py`, `model_test_report.py`, `goal_effect_report.py`, tests, `Reports/` |
| `Exercise library/` | `exercises.json` (74 exercises), `library_tools.py` |
| `Design source/` | The old 194 design screens (`screens/*.dc.html`) and their scripts (`tools/`), and the UI 2.0 prototype (`ui-2.0-prototype/`: 14 HTML files and `HANDOFF.md`) |
| `Coding tasks/` | The helper briefs, this guide, and `PROGRESS LOG.md` |
| `docs/` | `AI_RULES.md` (the owner's standing rules), `BUILD_STATE.md` (status), `USER_PROFILE.md` |
| Project root | `start-workout-app.sh` (the launcher), `CLAUDE.md` and `AGENTS.md` (they point every AI to `docs/AI_RULES.md`), the specs |

**Starting everything** (from the project folder):

```bash
./start-workout-app.sh
```

It makes `.venv314` and installs packages if they're missing, starts the API on `127.0.0.1:8000` and the app on `localhost:8081` (with 2 build workers, and a warning if less than 1.5 GB of memory is free), and opens the browser. Both run in that terminal; their output goes to `logs/api.log` and `logs/web.log` (ignored by Git). **Ctrl+C stops both.** If one is already running, it's reused. Options:
- `--reload`: restart the API when a `.py` file in `apps/api`, `Plan templates` or `Exercise library` is saved;
- `--lan`: development-only access from a phone on the same Wi-Fi. It prints the addresses to use, and sets `EXPO_PUBLIC_API_URL` and `ALLOWED_ORIGINS` for them. If you use the `ufw` firewall, it prints the commands to allow ports 8000 (API) and 8081 (Metro, which Expo Go loads the app from) from your home network. Without `--lan`, a phone can't reach either server;
- `--tunnel`: development-only access from a phone on **any** network (mobile data, or shared Wi-Fi that stops devices from seeing each other). The app goes through Expo's own tunnel (Expo SDK 58's default; it needs `npx expo login` once on this computer), and the API through a Cloudflare quick tunnel (needs `cloudflared`, no account). Both get temporary **public** https addresses while it runs, and they stop with Ctrl+C. The banner shows the `exp://` address for Expo Go. Can't be combined with `--lan`;
- `WORKOUT_APP_PYTHON=python3.13 ./start-workout-app.sh`: make `.venv314` with another Python if 3.14 isn't installed.

VERIFIED on 27 Nov 2026: from a fresh copy, it made the environment, installed the packages, answered on both ports, sent the right CORS header, and Ctrl+C stopped both servers. `--lan` wasn't tried (no Wi-Fi on the test machine): NEEDS CONFIRMATION.

**Running the app on a phone with Expo Go** (development only):
1. **Phone and laptop on the same Wi-Fi network.** Turn mobile data (LTE/4G/5G) off on the phone, or at least make sure Wi-Fi is on and connected to the same network as the laptop. On mobile data the phone can't reach the laptop's `exp://192.168.…` address.
   **No Wi-Fi router?** Use the phone's own hotspot: on the phone turn on Personal Hotspot (iPhone: Settings › Personal Hotspot › Allow Others to Join), and join that network from the laptop. The phone and laptop are then on the same network, and `--lan` works as usual. Nothing is put on the internet. The phone itself can stay on mobile data (5G/LTE) in this case. Expo Go reported "Could not connect to the server" when the phone was on 5G and the laptop on another network (owner's screenshot, 28 Nov 2026). The hotspot route itself: NEEDS CONFIRMATION on the owner's phone.
2. **Sign in to the Expo CLI with the same Expo account as Expo Go.** If Expo Go on the phone is signed in, it refuses to open the project until the laptop is signed in to the same account. The message is: *"You're signed in to Expo Go as "<name>", but not signed in to Expo CLI. Run "npx expo login" on your computer…"* (owner's phone screenshot, 28 Nov 2026). Fix, once, on the laptop: `cd ~/Documents/workout-app/apps/web && npx expo login`, then sign in with the same account. `npx expo whoami` shows who is signed in.
3. **If Expo Go still says "Could not connect to the server"** on the same network: on an iPhone, check Settings › Privacy & Security › Local Network › Expo Go is on (iOS asks once and blocks local addresses if it was declined). NEEDS CONFIRMATION that this was the cause on the owner's phone.
   **On shared Wi-Fi** (school, office, café) devices are often kept from seeing each other. Use `--tunnel` instead (step 5).
4. From the project folder: `./start-workout-app.sh --lan`. When the banner says the app is ready, in Expo Go tap **Enter URL manually** and type the `exp://…:8081` address it shows.
5. If the phone still can't connect and the laptop uses `ufw`, run the two `sudo ufw allow …` lines from the banner (ports 8000 and 8081, for the network the laptop is on), then tap **Try again**.
6. **Any network: `--tunnel`.** Once: install `cloudflared` (`curl -L -o /tmp/cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb`, then `sudo dpkg -i /tmp/cloudflared.deb`) and sign in with `npx expo login` (step 2). Then run `./start-workout-app.sh --tunnel` and type the `exp://…` address from the banner into Expo Go. The launcher stops with a clear message if `cloudflared` or the Expo login is missing, or if Expo's tunnel fails. The tunnels themselves couldn't be tried on the test machine (the tunnel services are blocked there): NEEDS CONFIRMATION.

Steps 1 and 2 come from the owner's phone screen on 28 Nov 2026 (VERIFIED). A full run on a real phone hasn't been seen working yet: NEEDS CONFIRMATION.

**Or start them separately,** each in its own terminal:
- **API,** from the project folder (not from `apps/api`: `main.py` is loaded as `apps.api.main`):
  `.venv314/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000`
- **App,** from `apps/web`: `npm run web`

Then open `http://localhost:8081`. The app needs the API for making plans; without it, sign-up ends with "Failed to fetch".

**Check the API is up** in a browser:

| Address | What you should get (27 Nov 2026) |
| --- | --- |
| http://127.0.0.1:8000/ | `"status":"online"`, `"exercises_loaded":74`, `"templates_loaded":24` |
| http://127.0.0.1:8000/health | `"status":"healthy"` |
| http://127.0.0.1:8000/docs | FastAPI's page listing every endpoint |

**The app's other scripts** (from `apps/web`, in `package.json`): `npm start` (QR code for Expo Go on a phone), `npm run android`, `npm run ios` (macOS only), `npm test`, `npm run test:watch`, `npm run test:coverage`. In the dev server window, `r` reloads and Ctrl+C stops. After a package change, restart with a clear cache: `npx expo start -c`.

**A web build** (a folder of files, not needed for daily work): `npx expo export --platform web` from `apps/web` writes `apps/web/dist/` (ignored by Git). Builds for the app stores aren't set up: there's no `eas.json`. Since 29 Nov 2026 `app.json` names the app `"Workout App"` (slug `workout-app`), and the icons, splash and browser-tab icon are the engraved coin from the commit screen, not Expo's starter artwork. They and `assets/ayo-coin.png` (the commit screen's coin) are drawn by `Design source/tools/ayo_coin.py`: change the art there and run `python3 "Design source/tools/ayo_coin.py"` from the project folder (needs `google-chrome` or `chromium` and Pillow); `--out <folder>` writes them somewhere else to look at first.

### 6.2 Tests (results on 4 Dec 2026)

| Command | Pass on 4 Dec 2026 (VERIFIED) |
| --- | --- |
| From `Plan templates`: `../.venv314/bin/python -m unittest discover -p "test_*.py"` | `Ran 171 tests ... OK` |
| From `Decision Model`: the same command | `Ran 89 tests ... OK` |
| From the project folder: `.venv314/bin/python -W ignore::DeprecationWarning -m unittest apps.api.test_cors apps.api.test_checkin apps.api.test_anon_store apps.api.test_accounts apps.api.test_photos apps.api.test_user_state` | `Ran 29 tests ... OK`. It must run from the project folder: from `apps/api` it fails with an import error. `test_checkin` starts its own API on a free port for a second |
| From `apps/web`: `npx vitest run` | `Test Files 31 passed (31)`, `Tests 300 passed (300)` (4 Dec 2026) |
| From `apps/web`: `npx tsc --noEmit -p .` | No output, 0 errors |

The tests write nothing to the repository. **After changing `Decision Model/daily_adjustments.py` or `weekly_progression.py`,** run `.venv314/bin/python "Decision Model/make_parity_cases.py"`: it rewrites the shared cases in `Decision Model/parity/`, and `test_parity_cases.py` fails until you do. Then the app's `parity.test.ts` shows whether the phone's offline copy needs the same change.

### 6.3 Check scripts and reports

Run these after changing exercises, templates or rules. Each prints one line and **rewrites a report next to itself**: commit the report with the change that caused it. Use `../.venv314/bin/python` for `python`.

| Run this | From | Result on 27 Nov 2026 (VERIFIED) | Rewrites |
| --- | --- | --- | --- |
| `python library_tools.py check` | `Exercise library` | `74 exercises, 0 tag problems` | `Library check report.md` |
| `python template_tools.py` | `Plan templates` | `24 plans. 0 plan issues, 4 swap-test gaps, 0 trimming problems` (the 4 gaps: `std-2/3/4/5-gentle` with a knee injury are short on thighs; the committed report shows the same) | `Template check report.md` |
| `python plan_picker.py` | `Plan templates` | one line per test user, then `0 problems` | `Plan picker test.md` |
| `python focus_workouts.py` | `Plan templates` | `Wrote ...Focus workouts.md` | `Focus workouts.md` |
| `python model_test_report.py` | `Decision Model` | `360 plans, 353 different weeks, 0 crashes, safety 0, time 0, coverage 0, Gentle max sets 0` | `Reports/Model test report.md`, `Reports/Model test data/` |
| `python goal_effect_report.py` | `Decision Model` | `400 people -> 360 plans, 351 different plans (weeks: 353), max shared 5, templates used 20/24` | `Reports/Goal effect report.md` |

The two `Decision Model` reports are dated, so they always show as changed in Git; undo an unwanted refresh with `git restore "Decision Model/Reports"`.

### 6.4 Settings (environment variables)

There's no `.env` file. These are read from the environment (VERIFIED in the code):

| Name | Read by | Default | What it does |
| --- | --- | --- | --- |
| `WORKOUT_APP_SECRET_KEY` | `apps/api/main.py` | `dev-secret-change-in-production` | Signs sign-in tokens. **A real server must set it**: with the default, anyone could make valid tokens |
| `WORKOUT_APP_DRAFTS` | `apps/api/main.py` | off | `1` shows unreviewed content, for local testing only. The launchers set it to `0` |
| `ALLOWED_ORIGINS` | `apps/api/main.py` | `http://localhost:8081`, `http://127.0.0.1:8081`, `http://localhost:19006`, `exp://localhost:19000` | Comma-separated web addresses allowed to call the API. `*` is always dropped |
| `EXPO_PUBLIC_API_URL` | `apps/web/utils/planEngine.ts` | `http://127.0.0.1:8000` | The API address the app calls. It's built into the app, where anyone can read it, so never put a secret in it |
| `REACT_NATIVE_PACKAGER_HOSTNAME` | Expo | — | Set by the launchers' LAN mode to the computer's Wi-Fi address |
| `WORKOUT_APP_PYTHON` | `start-workout-app.sh` | `python3.14` | The Python used to make `.venv314` |
| `WORKOUT_APP_EXPORT_DIR`, `WORKOUT_APP_EXPORT_DATE` | `Design source/tools/export.py`, `refresh_download.sh` | `build/ui-export`, today | Where the screens download is built, and the date on it |
| `WORKOUT_APP_DESIGN_OUT` | `Design source/tools/lib.py` | `build/design-out` | Where the screen generator scripts write |

To set one for one command: `WORKOUT_APP_DRAFTS=1 .venv314/bin/python -m uvicorn apps.api.main:app --port 8000`. `.env` and `.env.*` are ignored by Git (root `.gitignore`), and so are `*.key` and `*.pem`. Never commit secrets.

### 6.5 The design screens download

`"Design source/tools/refresh_download.sh"` (Linux and macOS) makes the offline copy of the 194 screens: it runs `export.py`, screenshots every screen with headless Chrome or Chromium, prints a PDF, and writes `Workout App UI UX (<date>).zip` (open its `index.html`) and `Workout App UI UX (<date>).pdf` to the project folder. Git ignores both. VERIFIED on 27 Nov 2026: 194 of 194 screenshots, a 24 MB zip and a 12 MB PDF, in about a minute. It needs `python3`, `zip`, and `google-chrome`, `chromium` or `chromium-browser` (or `CHROME=/path/to/chrome`).

### 6.6 When something goes wrong

| What you see | What to do |
| --- | --- |
| `ensurepip is not available` when making the venv | Install `python3.14-venv` (Debian and Ubuntu), or use another Python (6.0) |
| `pip install` tries to compile something and fails (Rust, `cargo` or a C compiler) | The venv was made with Python 3.15. Delete `.venv314` and make it again with 3.14 (or 3.13) |
| `No module named 'apps'` when starting the API or running `test_cors` | You're in `apps/api`. Run it from the project folder |
| `Permission denied` running `./start-workout-app.sh` | `chmod +x start-workout-app.sh` (Git normally keeps it executable) |
| "address already in use" on port 8000 or 8081 | It's already running somewhere. The launcher reuses a running API; to find what holds a port, `ss -ltnp | grep 8000` |
| `npm` prints `EBADENGINE` for `expo` or `react-native` | Node.js is too old: install 22 LTS (22.13 or newer) or 24 LTS |
| Sign-up ends with "Failed to fetch" | The API isn't running, or `EXPO_PUBLIC_API_URL` points somewhere else |
| A phone can't reach the API | Use `./start-workout-app.sh --lan` on the same Wi-Fi, and check the firewall (6.1) |
| Expo Go: "You're signed in to Expo Go as … but not signed in to Expo CLI" | On the laptop, in `apps/web`: `npx expo login` with the same Expo account as the phone, then restart the launcher (6.1, "Running the app on a phone") |
| Expo Go: "Could not connect to the server" | The phone is on mobile data or another network. Connect the phone and laptop to the same Wi-Fi, or join the laptop to the phone's hotspot (6.1), then run `./start-workout-app.sh --lan` again |
| The app shows old code after a package change | Stop it, then `npx expo start -c` |
| `ENOSPC: System limit for number of file watchers reached` | Linux limit for Metro's file watching: `echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf && sudo sysctl -p` |
| The computer freezes during a build | Close browsers and other apps; the launcher already limits the build to 2 workers |

---

## 7. What's built today

Checked against the files on 27 Nov 2026 (commit `147db3b`). `docs/BUILD_STATE.md` has the status of each part.

### 7.1 Screens in the app (all in the UI 2.0 look)

- **Sign-up** (`screens/`), one question at a time with Ayo:
  - `OnboardingScreen`: welcome, nickname, date of birth, gender, under-13 stop (no avatar step since 29 Nov 2026: everyone gets the default avatar and changes it in Me);
  - `HealthCheckScreen`: pain areas, red flags (one checklist since 29 Nov 2026), conditions, **pregnancy and after-birth questions with follow-ups**, doctor clearance ("unwell today" moved to the daily check-in on 29 Nov 2026; the new health wording was approved by the doctor on 29 Nov 2026);
  - `StartingPointScreen`: stairs, floor, balance, experience, quit reasons, how hard to start ("how active are you" removed 29 Nov 2026);
  - `YourGoalScreen`: up to 2 goals, workout style;
  - `WhereAndWhenScreen`: space, equipment, quiet, days, minutes ("preferred time" removed 29 Nov 2026);
  - `DailyHabitsScreen`;
  - `CommitScreen`: plan ready, streak goal, hold to commit;
  - `TeenConsentScreen`: wording waits for the legal review.
- **The app shell** (`App.tsx`, `components/AppTabBar.tsx`): four tabs, Today, Progress, Library and Me. A bottom bar on phones (under 768px wide) and a 248px forest side menu on wider screens (Task 1, 25 Nov).
- **Home** (in `App.tsx`):
  - a greeting with the avatar;
  - a forest card for today's session, or a rest-day card;
  - the streak card, "This week", "Your plan" and the Library link;
  - the plan-on-hold state (with "My doctor has cleared me") and the focus-unavailable state;
  - a welcome card for new people;
  - "Done for today" once today's session is finished, and the offline, sync-waiting, loading and error states (Task 2, 25 Nov);
  - the "Make today work" sheet (`components/MakeTodayWorkSheet.tsx`, added 25 Nov in `147db3b`: all six options, D2 to D7; see Task 3).
- **Check-in** (`CheckinScreen`):
  - energy, sleep, body, soreness, pain areas, "Go lighter today";
  - the "Today, adjusted" sheet;
  - the rest and safety-stop screen, which protects the streak.
- **Workout** (`WorkoutScreen`, with `utils/workoutPlayer.ts`): the guided player from prototype `E1` to `E9` (one move at a time, rest timer, "Something hurts" triage, rating each move), the rest-day page, and the "Workout complete" screen with the real streak (commit `ff504aa`, 25 Nov), plus the "Do an extra workout" option (27 Nov).
- **Progress** (`ProgressScreen`, with `utils/progressHelpers.ts`): summary stats, and the Streak, Path, History and Points tabs (commit `6b83c50`, 25 Nov).
- **Me** (`MeScreen`, `ChangeAvatarScreen`): avatar, nickname, "Your plan", "Change my avatar" and "Retake the questionnaire" (first version, 25 Nov).
- **Library:** `LibraryScreen` (search, focus workouts), `ExerciseDetailScreen`, `FocusWorkoutScreen` (Core, Glutes, Legs, Arms, Upper body; 10, 20 or 30 minutes; since 29 Nov it first asks "How are you feeling before your session?").
- **Weekly loop and lessons (28–29 Nov):** `WeeklyReviewScreen`, `WelcomeBackScreen`, `LessonScreen`, `LessonQuizScreen`.

### 7.2 Shared pieces to reuse (don't redraw them)

- `theme.ts`: all colours (`useTokens()`), `type`, `fonts`, `radius`, `space`.
- `components/ui.tsx`: `Adire` (forest with the pattern), `Page`, `Card`, `Note` (info, protect, warn, danger, ok, lighter), `Pill`, `Icon`, `IconWell`, `Eyebrow`, `RowLink`.
- `components/Guided.tsx`: `GuidedScreen`, `OptionCard`, `Chip`, `Button` (primary, ghost, mint, glass, danger), `Hint`, `Flame`, `useReaction`.
- `components/Guide.tsx`: `Ayo` (moods idle, talk, nod, hop, think, care, cheer, serious) and `Speech`. Since 29 Nov 2026 Ayo is seven picture layers in `apps/web/assets/ayo/`, drawn by `Design source/tools/ayo_parts.py` (run `python3 "Design source/tools/ayo_parts.py"` after changing his drawing, then copy its printed pivots into `PIVOT` in `Guide.tsx`).
- `components/Avatar.tsx`, `components/StreakCard.tsx` and `components/AppTabBar.tsx`.
- **Phone notifications:** `expo-notifications` (`~58.1.10`) is installed (29 Nov 2026, owner's request) but not used yet. On the web it can't schedule (`scheduleNotificationAsync` throws "unavailable"); phones get real notifications. Batch C of the 04 map uses it.
- **Icons:** `Icon` draws inline SVG on the web and the same paths with `react-native-svg` on phones (since 4 Dec 2026). The `Adire` forest pattern is still web-only: plain forest on phones.

### 7.3 Logic in the app (`apps/web/utils`)

- `planEngine.ts` (plan types, `fetchPlan` for `/v1/plan/pick`, `API_BASE_URL`, today's-session helpers and the answer checks); `templateTools.ts` (plan shapes, `doseText`); `weeklyProgression.ts` (levels, ratings, and `moveFeedback`, the offline copy of rating a move);
- `checkinHelpers.ts` (`evaluateCheckIn`: the API first, then the offline copy in `dailyAdjustments.ts`; safe swaps), `libraryTools.ts` (the exercise filters);
- `streaks.ts` (activity log, `/v1/streaks`), `progressHelpers.ts` (Progress screen);
- `todaySession.ts` (`/v1/today`, `/v1/today/swap-options`), `workoutPlayer.ts` (the guided player, `/v1/progression/move-feedback`);
- `offlineQueue.ts` (check-in and workout sync);
- `focusWorkouts.ts`, `storage.ts`, `UserContext.tsx`, `fonts.ts`.
- `progressionSync.ts`, `weeklyReview.ts`, `returnAfterBreak.ts` (Tasks 5 and 6); `lessonProgress.ts` (Task 9); `illnessWording.ts` (the doctor-approved illness answer, shared by the check-in and the focus workouts); `retiredAnswers.ts` (drops an old saved `sick_today` when the app loads).
- Tests: 22 files in `utils/__tests__/` (210 tests, 29 Nov 2026), including `parity.test.ts` (the offline copies against `Decision Model/parity/`) and `apiFirst.test.ts`.

### 7.4 The API (`apps/api/main.py`)

Every route in `main.py` on 27 Nov 2026 (VERIFIED), and whether the app calls it (VERIFIED by searching `apps/web` outside the tests):

| Route | What it does | Called by the app |
| --- | --- | --- |
| `GET /`, `GET /health` | Server status | No |
| `GET /v1/content/bundle` | The exercise library | Yes |
| `GET /v1/focus-workouts`, `POST /v1/focus-workouts/{workout_id}` | Focus workouts | Yes |
| `POST /v1/plan/pick` | Makes a plan from the answers | Yes |
| `POST /v1/auth/register` | Makes a guest token | No (accounts aren't built) |
| `POST /v1/checkin/evaluate` | The check-in rules on today's session items (`checkin`, `plan_items`) | Yes (`utils/checkinHelpers.ts`, `evaluateCheckIn`) |
| `POST /v1/checkin/sync`, `POST /v1/workouts/complete`, `POST /v1/streaks` | Sync and the activity log | Yes |
| `POST /v1/today` | Today's session changed for today only: `minutes`, `conditions`, `swaps`, `feeling_strong`, `split`, `moved_sessions`, `checkin` | Yes (`utils/todaySession.ts`) |
| `POST /v1/today/swap-options` | Safe alternatives for one move | Yes (`utils/todaySession.ts`) |
| `POST /v1/progression/move-feedback` | Rate one move | Yes (`utils/workoutPlayer.ts`) |
| `GET /v1/progression/state`, `POST /v1/progression/start`, `/close-week`, `/return` | Weekly review and coming back after a break, kept per anonymous `client_id` (sent as `X-Client-Id`, allowed by CORS since 29 Nov 2026) | Yes (`utils/progressionSync.ts`) |

- **Before you use any endpoint,** ask the owner to paste the matching request model and function from `main.py`. Use those field names exactly.

### 7.5 Known problems (not in the current task unless the owner says)

- Check-in sync returns 401 "Not authenticated": there are no real accounts yet.
- A phone can reach the API only with `./start-workout-app.sh --lan` on the same Wi-Fi (not tried yet: NEEDS CONFIRMATION).
- Before launch: set `WORKOUT_APP_SECRET_KEY`, and upgrade `python-jose` and `python-multipart`.
- Completed workouts aren't sent to the server: `queueWorkout()` in `utils/offlineQueue.ts` exists but nothing calls it (it needs accounts).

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
- **The prototype** (`Design source/ui-2.0-prototype/`, added in Task 0): 14 HTML files, 116 screens, plus a `HANDOFF.md`. Open a file in a browser; the bar at the top switches screens, views and states.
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
| Points | 60 for a full planned week at every level. Check-ins, reviews, lessons, quizzes and a daily sign-in add a little (values not decided: don't show numbers). Was 117 a week at most; **28 Nov 2026:** no fixed cap, streak points and lower values for the other actions, approved (`Backend and database.md`, section 8). Nothing for extra sessions, pushing through pain or community posts |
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

**Status: done 25 Nov 2026** (`c7412c7`, VERIFIED from the commits).

See section 1. **Done when:**
- the `weeklyProgression` files are decided and handled;
- the prototype is in the repo;
- all four checks in 6.2 are run, with results in the log;
- the progress log is committed.

### Task 1. The app shell: four tabs

**Status: done 25 Nov 2026** (`c6b5b50`). The owner noted some UI items to fix and will share a list (`PROGRESS LOG.md`).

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

**Status: done 25 Nov 2026** (`a450b9c`).

- **Goal:** when today's planned session is done, Home's forest card says "Done for today", with the streak and the next session, and no start button (prototype `A3`). Plus clear states for offline, sync waiting, loading and errors (`A4`).
- **Use:** the activity log in `utils/streaks.ts` (`getActivity`, `done` dates).
- **Done when:** finishing a workout and returning to Home shows "Done for today"; the next day shows the normal card; tests cover the "done today" check.

### Task 3. Make today work (engine ready)

**Status: built 25 Nov 2026** (`147db3b`, VERIFIED against the code on 27 Nov): `components/MakeTodayWorkSheet.tsx` has all six options (D2 short on time, D3 swap, D4 move a session, D5 somewhere different, D6 split in two, D7 feeling strong), using `/v1/today` and `/v1/today/swap-options` through `utils/todaySession.ts`, with tests in `todaySession.test.ts`. The owner's browser test ("done when") is NEEDS CONFIRMATION.

- **Goal:** the "Make today work" sheet and its six options (prototype `D1` to `D7`), using `POST /v1/today` and `POST /v1/today/swap-options`.
- **Order:** short on time → swap a move → move a session → somewhere different → split in two → feeling strong. One option per step.
- **Rules:** today only; show exactly what changed; names and alternatives come from the API, never invented; "Feeling strong" is hidden when the API says it's blocked.
- **Ask first:** the request and response fields (paste `main.py`'s `TodayRequest`, `SwapOptionsRequest` and the two functions, plus `Plan templates/today_session.py`'s top comment).
- **Done when:** each option changes today's session as the API returns it; the weekly plan is unchanged afterwards; offline shows a clear message.

### Task 4. The guided workout player

**Status: built 25 Nov 2026** (`ff504aa`, VERIFIED against the code on 27 Nov): `utils/workoutPlayer.ts` and `WorkoutScreen` have E1 warm-up, E2 move and set, E3 rest timer, E4 paused, E5 something hurts, E6 find your load (with the "Trainer's instructions go here" box), E7 cool-down, E8 rate each move (`/v1/progression/move-feedback`) and E9 complete, with tests in `workoutPlayer.test.ts`. **Added 27 Nov 2026 (owner request):** after a completed session, or one ended early without pain, E9 offers "Do an extra workout", which opens the focus workouts in the Library tab. It's never offered after pain, a safety stop, a "Go lighter today" check-in, or before Part 2 of a split session (`canOfferExtraWorkout()`, 6 tests). Ending early: the code says "Option A (owner decision): ending early without pain leaves today open". That decision isn't in the progress log, so it's NEEDS CONFIRMATION. The owner's browser test is NEEDS CONFIRMATION.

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

**Status: done in code, committed 29 Nov 2026, not owner-tested** (VERIFIED 28 Nov 2026: `screens/WeeklyReviewScreen.tsx` calls `/v1/progression/start` through `utils/progressionSync.ts` and `/close-week`; `App.tsx` opens the review from the completed week or week-ended fallback).

- **Goal:** the weekly review, upper/lower/core ratings, "Your next week", level up and "What changed" (prototype `F1` to `F5`), using `POST /v1/progression/start` and `/close-week`. Plus "Make it harder" (`F6`) only if the lesson gate can be checked; otherwise ask.
- **Decided 28 Nov 2026:** progression state is stored both on the phone and on the server. The server side starts as a minimal anonymous store (no accounts) and moves to the database when the separate Database and accounts task is built. The review opens after the last planned session of the week is done, with the next app open after the week ended as fallback. "Make it harder" uses lessons 1 and 3 (`l01`, `l03`) as its gate, not the older L26/L28 note. See the progress log under "Decisions the owner made".
- **Done when:** the review changes next week exactly as the engine returns it; easier weeks are explained; tests cover saving and loading the state.

### Task 6. Welcome back after a break

**Status: done in code, committed 29 Nov 2026, not owner-tested** (VERIFIED 29 Nov 2026: `utils/returnAfterBreak.ts` works out 2, 4 and 8 weeks away from the activity log; `screens/WelcomeBackScreen.tsx` calls `/v1/progression/return` through `utils/progressionSync.ts`, saves the returned state and regenerates the plan; `App.tsx` opens it before the weekly review).

- **Goal:** `D9`, using `POST /v1/progression/return`. The app works out the weeks away from the activity log, and never asks.
- **Done when:** 2, 4 and 8 weeks away (set in a test) show the right change.

### Task 7. Progress tab, full

**Status: the four goals below are built** (`6b83c50`, 25 Nov, logged as "Task 3"). Badges and the leaderboard still wait.

- **Goal:** level path (`G2`), streak calendar with protected days (`G3`), history (`G6`), points explainer without made-up values (`G4`).
- **Wait for decisions:** badges (`G5`, open question 9) and the leaderboard (`G7` to `G10`), which needs accounts and a server (later tasks).

### Task 8. Me tab, full

**Status: first version built; the rest re-planned on 29 Nov 2026** (`MeScreen`: avatar, nickname, Your plan, Change my avatar, Retake). Another AI's 7 new Me screens were removed at the owner's request on 29 Nov 2026 (no backup kept, owner's request).

- **Plan** (owner, 29 Nov 2026: fit what's needed into the built screens; nothing that can't work live): `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`, section 5 and Batches B and C:
  - change days, time, equipment, space and quiet through the built `WhereAndWhenScreen` in an edit mode, from a row in Me;
  - a Reminders card in Me with real phone notifications at 8:00 (`expo-notifications`, installed 29 Nov 2026);
  - parked: health and injuries (Retake covers it), appearance and language, privacy and data, account, help.
- **Ask first:** anything on the parked list.

### Task 9. Library additions

**Status: partial, committed 29 Nov 2026, not owner-tested** (VERIFIED 28 Nov 2026: lesson list, reader, quiz and F6 gate are built from `Written content/lessons.json`; the Library opens only the first 5 lessons).

- **Plan (29 Nov 2026):** Batch A of the 04 map, all inside `LibraryScreen`: all 25 lessons by module, the beginner course (lessons 1 to 5, owner 29 Nov 2026) and an equipment filter on the exercise list. Style previews and equipment pages are parked (no other style can start yet; the equipment text waits for the trainer).
- **Decided 28 Nov 2026:** the lesson text and quizzes come from `Written content/lessons.json` and are used unchanged. The file is still `draft_for_content_and_professional_review`, so approval before release is NEEDS CONFIRMATION. Never write lesson text yourself.

### Task 10. Sign-up additions

**Status: re-planned 29 Nov 2026: no new sign-up screens** (the owner: don't add screens that aren't needed; sign-up was just shortened).

- **Plan (04 map, section 5):** `C1` parked; `C3` is Today's built on-hold card, unchanged; `C8` becomes a one-time reminders card on Today after the commit (Batch C); the starting-point and Where-and-when merges are parked.
- **Note:** pregnancy and after-birth questions already exist in `HealthCheckScreen`: don't rebuild them.
- **Ask first:** the body picture (`C5`) is parked (`react-native-svg` is installed now, but the screen needs the owner's go-ahead); the strength check (`C6`) is a proposal waiting for the owner and the trainer.

### Later tasks (blocked: don't start until the owner says)

- **Database and accounts** (its own task, not part of Task 5): the owner decided on 28 Nov 2026 that it belongs in this task list. Task 5 starts with a minimal anonymous server store; move that state here when this task is built. `Backend and database.md` has the plan.
- **Accounts** (prototype `B1` to `B7`): needs real sign-in on the server (Google and email), which isn't built. `Backend and database.md` has the plan.
- **Injury recovery check** (`I1` to `I6`): waits for the legal review and a trainer-reviewer queue on the server.
- **Leaderboard and community** (`G7` to `G10`, `J1` to `J8`): need accounts, a database and moderation.
- **Admin site** (`N1` to `N22`): a separate laptop app (Refine or React Admin), after the backend foundation.
- **Trainer profiles** (`M1`): not specified; ask the owner's questions first.
- **Dark mode, languages, bundled fonts:** when the owner schedules them. (Phone icons were done on 4 Dec 2026.)

---

## 11. A task is done when

- [ ] every item in the task's "done when" list is checked, with the owner's results;
- [ ] the type check shows no new errors, and all tests pass (section 6.2);
- [ ] the owner has tried it in the browser at phone size;
- [ ] nothing outside the task changed;
- [ ] the work is committed on `dev` (or its branch), with a clear message;
- [ ] `docs/BUILD_STATE.md` and the progress log are updated and committed, with the next task named.

Then say: "Task N is complete. The next task is Task N+1: <name>. Shall I start?" and wait.
