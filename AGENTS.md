# Workout App: read this first (for every AI agent)

Before anything else, every session:

1. Read and follow `docs/AI_RULES.md`: the owner's standing rules (never invent or assume; tag claims VERIFIED or NEEDS CONFIRMATION; resume from `docs/BUILD_STATE.md`; end every reply with the Done / Verified by / Needs your confirmation / Next action / Questions block). They win over any other file.
2. Read `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md` (what the owner has told us about how they work).
3. Check `git log --oneline -5`, `git status` and the test results (`Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.2). Trust the code over any document.
4. Reply "Resuming at: <task>" with a 3-line summary, then wait for the owner's task.

How to build, run and test: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.
The app's own Expo notes: `apps/web/AGENTS.md`.
Building or changing any screen? Follow `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`: what's built and protected, what to build next, and which built screen it goes in.
Work on branch `dev`.
