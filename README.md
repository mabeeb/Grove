# Workout App

A home-first workout app for Nigeria, for phone and laptop. It builds a safe weekly bodyweight plan from a short questionnaire, then adjusts it with a daily check-in and a weekly review.

**Status (14 Nov 2026):**
- **Done:** the rules, the screens, the backend plan, and the reference Python engine (fixed and tested on 12 Nov).
- **Started (13 Nov):** the app (`apps/web`, React Native with Expo) and the server (`apps/api`, FastAPI). The app's `utils/planEngine.ts` is only a placeholder, not the real engine: see `APP OVERVIEW (for new agents).md`, section 6.
- **Not yet approved:** nothing here that gives health or exercise advice is approved until the trainer review and the legal review.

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

- **The two `Older versions` folders** are on the owner's computer only. Every file in them is also in the v6 and 11 Nov v2 handover zips. Some documents still mention them.
- **The `Workout App UI UX (...).zip`** of the screens: rebuild it with `Design source/tools/refresh_download.ps1`. The screens themselves are in `Design source/screens/`, and the PDF of them is here.
- **The design canvas** is online: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE
