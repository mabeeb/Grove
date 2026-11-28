# Workout App

A home-first workout app for Nigeria, for phone and laptop. It builds a safe weekly bodyweight plan from a short questionnaire, then adjusts it with a daily check-in and a weekly review.

> **Every AI working on this project: read `docs/AI_RULES.md` first.** Those are the owner's standing rules, and they win over every other file. Then read `docs/BUILD_STATE.md` (what's done, broken and next) and `docs/USER_PROFILE.md`.

**Status (27 Nov 2026, branch `dev`, commit `147db3b`):**
- The Expo app has four tabs (Today, Progress, Library, Me), guided sign-up, the check-in, a guided workout player and the Progress screen. The FastAPI server runs the Python plan engine and serves the 74-exercise library. It's still a development prototype, not a production service.
- **Checks re-run on 27 Nov 2026** (clean clone): 167 plan-template tests, 88 decision-model tests, 3 API tests and 225 app tests pass, and the TypeScript check has 0 errors. The 400-person synthetic model test built 360 plans, with 0 crashes, unsafe exercises, time overruns or coverage gaps.
- **Known problem:** on a fresh `npm ci`, the react-native patch in `apps/web/patches/` fails to apply. Details and the full status: `docs/BUILD_STATE.md`.
- The owner reports trainer review of exercises and training rules (21 Nov) and qualified-doctor review of the listed clinical rules (17 Nov). Signed records weren't supplied; these reports aren't independent verification or proof of real-world safety or effectiveness. Legal review and production readiness remain open. See `Plan engine.md`.

**The full build guide** (first-time setup, running, tests, check scripts, settings, troubleshooting): `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.

## Start the local app (Windows)

Run this once from the project root in PowerShell:

```powershell
.\Start-WorkoutApp.ps1
```

The launcher creates the Python 3.14 environment (`.venv314`) with `py -3.14` and installs missing dependencies if needed, starts the API and Expo web app in separate terminals, reuses them if they are already responding, and opens `http://localhost:8081/`. Keep the two server terminals open while using the app.

### Local Wi-Fi testing (`-Lan`, development-only)

- Normal `.\Start-WorkoutApp.ps1` is **loopback-only** (`127.0.0.1:8000` and `localhost:8081`).
- Run `.\Start-WorkoutApp.ps1 -Lan` to enable **local-Wi-Fi access** for a phone on the same Wi-Fi network. This is **development-only**; the API is never exposed to the public internet or router port forwarding.
- Keep your phone and Windows laptop on the same Wi-Fi network.
- Windows Defender Firewall may block inbound LAN connections to port `8000`. Run `.\Start-WorkoutApp.ps1 -Lan -EnsureFirewall` in an elevated PowerShell (or run the printed `New-NetFirewallRule` command) to add an additive `LocalSubnet`-only rule for TCP port `8000`.
- Offline exercise-bundle caching and local safety fallbacks remain active; `-Lan` adds local-network connectivity only.

The API starts without auto-reload, which is lightest on the laptop: after changing API code, press Ctrl+C in its terminal and run the launcher again. To have it restart itself on save, run `.\Start-WorkoutApp.ps1 -Reload` (it watches only `apps\api`, `Plan templates` and `Exercise library`). The web app builds with 2 workers to keep memory down, and the launcher warns if less than 1.5 GB of memory is free.

The launcher starts the API with the release approval gate on, so approved focus workouts are available without a "Draft" label. To test unreviewed content locally, start Uvicorn manually with `$env:WORKOUT_APP_DRAFTS = "1"`; the normal launcher intentionally stays in release mode. See `Plan engine.md`, section 6.

## If you're an AI helping with this project

1. **Read `docs/AI_RULES.md` and follow it.** Then `docs/BUILD_STATE.md` and `docs/USER_PROFILE.md`. Check `git log`, `git status` and the tests, and reply "Resuming at: <task>" before doing anything else.
2. Read `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md` (how to work with the owner, how to build and test, what's built, the task list) and `Coding tasks/PROGRESS LOG.md` (the history).
3. For the whole picture: `APP OVERVIEW (for new agents).md`, `AI_HANDOFF.txt` (one page) and `Start here.md` (the read order and open questions).
4. The newest product decisions are in `Decisions and pre-build (11 Nov 2026)/`, plus the dated sections at the top of `Design decisions (7 Nov 2026).md`. Newer decisions win over older wording.
5. **How we build: step-by-step vibe coding.** You (the AI) write the code, and the owner pastes it into VS Code. Give one small step at a time:
   - the exact file path;
   - the complete file, not fragments (or a patch script for large files: build guide 3.4);
   - how to run and test it.

   Change only what the step needs, follow the rules in `Plan engine.md`, and don't touch files the step doesn't need.
6. Before suggesting a commit, run all the tests (build guide 6.2), from the project folder in PowerShell, one line at a time:
   ```
   cd "Plan templates"
   ..\.venv314\Scripts\python.exe -m unittest discover -p "test_*.py"
   cd "..\Decision Model"
   ..\.venv314\Scripts\python.exe -m unittest discover -p "test_*.py"
   cd ..
   .\.venv314\Scripts\python.exe -m unittest apps.api.test_cors
   cd apps\web
   npx vitest run
   npx tsc --noEmit -p .
   ```

## How work is saved

- **Small steps:** commit after every step that works, with a message that says what changed and why. In VS Code, use Source Control (Ctrl+Shift+G): Commit, then Sync Changes.
- **Work on `dev`.** Bigger changes go on their own branch (for example `fix/missing-answers`), then into a pull request to `dev`.
- **After each step,** update `docs/BUILD_STATE.md` in the same commit.
- **Before merging,** Claude reviews the pull request against `Plan engine.md` and the tests.

## What isn't in this repository

- **The screens download** (`Workout App UI UX (...).zip` and its PDF): the screens are in `Design source/screens/`, and on the canvas below. `Design source/tools/refresh_download.ps1` made the offline copy (`Workout App UI UX (date).zip` and a PDF, both ignored by Git), but it won't run as it is: its paths point at old temporary folders (see `Design source/README.md`).
- **Virtual environments and `node_modules`** are local-only; recreate the API environment with `py -3.14 -m venv .venv314` and `.\.venv314\Scripts\python.exe -m pip install -r apps\api\requirements.txt`, and the app dependencies with `npm ci` in `apps\web` (build guide 6.0).
- **The old pre-12 Nov copies** ("Older versions" folders and handover zips) were removed on 14 Nov 2026. Git's history starts on 12 Nov.
- **The design canvas** is online: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
