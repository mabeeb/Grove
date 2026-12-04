# Workout App

A home-first workout app for Nigeria, for phone and laptop. It builds a safe weekly bodyweight plan from a short questionnaire, then adjusts it with a daily check-in and a weekly review.

> **Every AI working on this project: read `docs/AI_RULES.md` first.** Those are the owner's standing rules, and they win over every other file. Then read `docs/BUILD_STATE.md` (what's done, broken and next) and `docs/USER_PROFILE.md`.

**Status (28 Nov 2026, branch `dev`; every part, with evidence: `docs/BUILD_STATE.md`):**
- The Expo app has four tabs (Today, Progress, Library, Me), guided sign-up, the check-in, a guided workout player and the Progress screen. The FastAPI server runs the Python plan engine (the only plan engine) and serves the 74-exercise library; the check-in and move ratings use the server first and the phone's copy of the rules only offline. It's still a development prototype, not a production service.
- **Checks re-run on 29 Nov 2026** (Linux): 171 plan-template tests, 89 decision-model tests, 12 API tests and 210 app tests pass, and the TypeScript check has 0 errors. The 400-person synthetic model test built 360 plans, with 0 crashes, unsafe exercises, time overruns or coverage gaps.
- The owner reports trainer review of exercises and training rules (21 Nov) and qualified-doctor review of the listed clinical rules (17 Nov). Signed records weren't supplied; these reports aren't independent verification or proof of real-world safety or effectiveness. Legal review and production readiness remain open. See `Plan engine.md`.

**The full build guide** (first-time setup, running, tests, check scripts, settings, troubleshooting): `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.

## Start the local app (Linux)

From the project folder, in a terminal:

```bash
./start-workout-app.sh
```

The launcher makes the Python environment (`.venv314`, with `python3.14`) and installs missing packages if needed, starts the API (`127.0.0.1:8000`) and the Expo web app (`localhost:8081`), reuses either one if it's already running, and opens `http://localhost:8081/`. Both run in that terminal, with their output in `logs/`. **Ctrl+C stops both.**

- `./start-workout-app.sh --reload`: the API restarts itself when you save a `.py` file in `apps/api`, `Plan templates` or `Exercise library`. Without it the API doesn't auto-reload, which is lightest on memory.
- `./start-workout-app.sh --lan`: **development-only** access from a phone on the same Wi-Fi. The API is never exposed to the public internet. It prints the addresses to use, and the `ufw` commands if your firewall blocks ports 8000 and 8081. Without `--lan` a phone can't reach the app (both servers listen only on this computer).
- `./start-workout-app.sh --tunnel`: **development-only** access from a phone on any network (mobile data or shared Wi-Fi). It needs `cloudflared` and `npx expo login` once, and gives the app and the API temporary public addresses while it runs (build guide 6.1).
- No Python 3.14? `WORKOUT_APP_PYTHON=python3.13 ./start-workout-app.sh` (3.13 passes every test).
- The web app builds with 2 workers to keep memory down, and the launcher warns if less than 1.5 GB of memory is free.

The launcher starts the API with the release approval gate on, so approved focus workouts are available without a "Draft" label. To test unreviewed content locally, start the API yourself with `WORKOUT_APP_DRAFTS=1 .venv314/bin/python -m uvicorn apps.api.main:app --port 8000` from the project folder. See `Plan engine.md`, section 6.

## If you're an AI helping with this project

1. **Read `docs/AI_RULES.md` and follow it.** Then `docs/BUILD_STATE.md` and `docs/USER_PROFILE.md`. Check `git log`, `git status` and the tests, and reply "Resuming at: <task>" before doing anything else.
2. Read `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`: **section 1 is the build queue, the order in which everything is built** (build its first unfinished item; never skip ahead), then how to work with the owner, how to build and test, and what's built. `Coding tasks/PROGRESS LOG.md` has the history.
3. For the whole picture: `APP OVERVIEW (for new agents).md` and `Start here.md` (the read order and open questions).
4. The newest product decisions are in `Decisions and pre-build (11 Nov 2026)/`, plus the dated sections at the top of `Design decisions (7 Nov 2026).md`. Newer decisions win over older wording.
5. **How we build: step-by-step vibe coding.** You (the AI) write the code, and the owner pastes it into VS Code. Give one small step at a time:
   - the exact file path;
   - the complete file, not fragments (or a patch script for large files: build guide 3.4);
   - how to run and test it.

   Change only what the step needs, follow the rules in `Plan engine.md`, and don't touch files the step doesn't need.
6. Before suggesting a commit, run all the tests (build guide 6.2), from the project folder:
   ```bash
   cd "Plan templates" && ../.venv314/bin/python -m unittest discover -p "test_*.py"; cd ..
   cd "Decision Model" && ../.venv314/bin/python -m unittest discover -p "test_*.py"; cd ..
   .venv314/bin/python -m unittest apps.api.test_cors apps.api.test_checkin
   cd apps/web && npx vitest run && npx tsc --noEmit -p .; cd ../..
   ```

## How work is saved

- **Small steps:** commit after every step that works, with a message that says what changed and why. In VS Code, use Source Control (Ctrl+Shift+G): Commit, then Sync Changes.
- **Work on `dev`.** Bigger changes go on their own branch (for example `fix/missing-answers`), then into a pull request to `dev`.
- **After each step,** update `docs/BUILD_STATE.md` in the same commit.
- **Before merging,** Claude reviews the pull request against `Plan engine.md` and the tests.

## What isn't in this repository

- **The screens download** (`Workout App UI UX (date).zip` and its PDF, both ignored by Git): the screens are in `Design source/screens/`, and on the canvas below. Make the offline copy with `"Design source/tools/refresh_download.sh"` (needs Chrome or Chromium and `zip`; about a minute).
- **Virtual environments and `node_modules`** are local-only; `./start-workout-app.sh` recreates them, or by hand: `python3.14 -m venv .venv314`, then `.venv314/bin/python -m pip install -r apps/api/requirements.txt`, and `npm ci` in `apps/web` (build guide 6.0).
- **The old pre-12 Nov copies** ("Older versions" folders and handover zips) were removed on 14 Nov 2026. Git's history starts on 12 Nov.
- **The design canvas** is online: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
