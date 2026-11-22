# Workout App

A home-first workout app for Nigeria, for phone and laptop. It builds a safe weekly bodyweight plan from a short questionnaire, then adjusts it with a daily check-in and a weekly review.

**Status (21 Nov 2026):**
- The Expo app has a working local UI, and the FastAPI server uses the Python plan engine and exercise library. This is still a development prototype, not a production service.
- By default, `Start-WorkoutApp.ps1` binds the API to `127.0.0.1` (loopback-only). Passing `Start-WorkoutApp.ps1 -Lan` enables development-only local-Wi-Fi access (without exposing the API to the public internet) and sets `EXPO_PUBLIC_API_URL` so both the exercise bundle and plan/check-in requests reach the LAN API while preserving offline cache fallback.
- The latest checks reported 164 plan-template tests, 74 decision-model tests and 189 app tests passing, with a clean TypeScript check. In the 400-person synthetic model test, 360 plans were built with no crashes, unsafe exercises, time overruns or unexplained coverage gaps.
- The owner reports trainer review of exercises and training rules (21 Nov) and qualified-doctor review of the listed clinical rules (17 Nov). Reviewer names and signed records were not supplied; these reports are not independent verification or proof of real-world safety/effectiveness. Legal review and production readiness remain open. See `Plan engine.md`.

## Start the local app (Windows)

Run this once from the project root in PowerShell:

```powershell
.\Start-WorkoutApp.ps1
```

The launcher creates the Python 3.14 environment and installs missing dependencies if needed, starts the API and Expo web app in separate terminals, reuses them if they are already responding, and opens `http://localhost:8081/`. Keep the two server terminals open while using the app.

### Local Wi-Fi testing (`-Lan`, development-only)

- Normal `.\Start-WorkoutApp.ps1` is **loopback-only** (`127.0.0.1:8000` and `localhost:8081`).
- Run `.\Start-WorkoutApp.ps1 -Lan` to enable **local-Wi-Fi access** for a phone on the same Wi-Fi network. This is **development-only**; the API is never exposed to the public internet or router port forwarding.
- Keep your phone and Windows laptop on the same Wi-Fi network.
- Windows Defender Firewall may block inbound LAN connections to port `8000`. Run `.\Start-WorkoutApp.ps1 -Lan -EnsureFirewall` in an elevated PowerShell (or run the printed `New-NetFirewallRule` command) to add an additive `LocalSubnet`-only rule for TCP port `8000`.
- Offline exercise-bundle caching and local safety fallbacks remain active; `-Lan` adds local-network connectivity only.

The API starts without auto-reload, which is lightest on the laptop: after changing API code, press Ctrl+C in its terminal and run the launcher again. To have it restart itself on save, run `.\Start-WorkoutApp.ps1 -Reload` (it watches only `apps\api`, `Plan templates` and `Exercise library`). The web app builds with 2 workers to keep memory down, and the launcher warns if less than 1.5 GB of memory is free.

The launcher starts the API with the release approval gate on, so approved focus workouts are available without a "Draft" label. To test unreviewed content locally, start Uvicorn manually with `$env:WORKOUT_APP_DRAFTS = "1"`; the normal launcher intentionally stays in release mode. See `Plan engine.md`, section 6.

## If you're an AI helping with this project

1. Read `APP OVERVIEW (for new agents).md` (the full picture: what the app does, the end goal, what's done and what's next), then `AI_HANDOFF.txt` (a one-page summary).
2. Then read `Start here.md`, which gives the read order and the open questions.
3. The newest decisions are in `Decisions and pre-build (11 Nov 2026)/`, plus the dated sections at the top of `Design decisions (7 Nov 2026).md`. Newer decisions win over older wording.
4. **How we build: step-by-step vibe coding.** You (the AI) write the code, and the owner pastes it into VS Code. Give one small step at a time:
   - the exact file path;
   - the complete file, not fragments;
   - how to run and test it.

   Change only what the step needs, follow the rules in `Plan engine.md`, and don't touch files the step doesn't need.
5. Before suggesting a commit, run the tests:
   ```
   cd "Plan templates"
   python -m unittest discover -p "test_*.py"
   cd "../Decision Model"
   python -m unittest discover -p "test_*.py"
   ```

## How work is saved

- **Small steps:** commit after every step that works, with a message that says what changed and why. In VS Code, use Source Control (Ctrl+Shift+G): Commit, then Sync Changes.
- **New code goes on a branch** (for example `fix/missing-answers`), then into a pull request.
- **Before merging,** Claude reviews the pull request against `Plan engine.md` and the tests.

## What isn't in this repository

- **The screens download** (`Workout App UI UX (...).zip` and its PDF): the screens are in `Design source/screens/`, and on the canvas below. For an offline copy of the screens, run `Design source/tools/refresh_download.ps1`: it writes `Workout App UI UX (date).zip` (open its `index.html`) and a PDF to the project folder. Git ignores both.
- **Virtual environments and `node_modules`** are local-only; recreate the API environment with Python 3.14 and `pip install -r apps\api\requirements.txt`, and the app dependencies with `npm install` in `apps\web`.
- **The old pre-12 Nov copies** ("Older versions" folders and handover zips) were removed on 14 Nov 2026. Git's history starts on 12 Nov.
- **The design canvas** is online: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
