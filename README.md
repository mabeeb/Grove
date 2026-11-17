# Workout App

A home-first workout app for Nigeria, for phone and laptop. It builds a safe weekly bodyweight plan from a short questionnaire, then adjusts it with a daily check-in and a weekly review.

**Status (14 Nov 2026):**
- **Done:** the rules, the screens, the backend plan, and the reference Python engine (fixed and tested on 12 Nov).
- **Started (13 Nov):** the app (`apps/web`, React Native with Expo) and the server (`apps/api`, FastAPI). The app's `utils/planEngine.ts` is only a placeholder, not the real engine: see `APP OVERVIEW (for new agents).md`, section 6.
- **Not yet approved:** nothing here that gives health or exercise advice is approved until the trainer review and the legal review.

## Start the local app (Windows)

Run this once from the project root in PowerShell:

```powershell
.\Start-WorkoutApp.ps1
```

The launcher creates the Python 3.14 environment and installs missing dependencies if needed, starts the API and Expo web app in separate terminals, reuses them if they are already responding, and opens `http://localhost:8081/`. Keep the two server terminals open while using the app.

The API starts without auto-reload, which is lightest on the laptop: after changing API code, press Ctrl+C in its terminal and run the launcher again. To have it restart itself on save, run `.\Start-WorkoutApp.ps1 -Reload` (it watches only `apps\api`, `Plan templates` and `Exercise library`). The web app builds with 2 workers to keep memory down, and the launcher warns if less than 1.5 GB of memory is free.

The launcher also starts the API with `WORKOUT_APP_DRAFTS=1`, so the Library shows the **focus workouts** (Core, Glutes, Legs, Arms, Upper body), marked "Draft" because they're waiting for the trainer's review. Without it, the API hides them. See `Plan engine.md`, section 6.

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
- **`venv` and `node_modules`** in `apps/`: recreate them with `pip install -r requirements.txt` (Python 3.14) and `npm install`.
- **The old pre-12 Nov copies** ("Older versions" folders and handover zips) were removed on 14 Nov 2026. Git's history starts on 12 Nov.
- **The design canvas** is online: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
