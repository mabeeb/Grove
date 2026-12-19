# Workout App: read this first (for every AI agent)

Before anything else, every session:

1. Read and follow `docs/AI_RULES.md`: the owner's standing rules (never invent or assume; tag claims VERIFIED or NEEDS CONFIRMATION; resume from `docs/BUILD_STATE.md`; end every reply with the Done / Verified by / Needs your confirmation / Next action / Questions block). They win over any other file.
2. **Mandatory after every step:** `docs/LOG_AND_TEST_RULES.md` (the log in `docs/BUILD_STATE.md` and the owner's test list in `docs/THINGS_TO_TEST.md`; problems he wrote there come before new work).
3. Read `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md` (what the owner has told us about how they work).
4. Check `git log --oneline -5`, `git status` and the test results (`Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.2). Trust the code over any document.
5. Reply "Resuming at: <task>" with a 3-line summary, then wait for the owner's task. <task> is the first item of the **build queue** that isn't DONE.

**What to build: the build queue** (`Coding tasks/06 Finish plan with direct instructions (10 Dec 2026).md`, section 2; the instructions for items 13 to 15 are in `Coding tasks/14 Next work with direct instructions (19 Dec 2026).md`). It replaced the table in file 03, section 1.3; how to work (03, sections 0 and 1.1) still counts. One ordered list; build its first unfinished item, ask that item's "Ask the owner first" questions before coding, never skip ahead or reorder it, and never build anything that isn't on it without the owner's OK (rules in section 1.1).

How to build, run and test: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.
The app's own Expo notes: `apps/web/AGENTS.md`.
Building or changing any app screen? Follow `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`: what's built and protected, and which built screen new work goes in.
Work on branch `dev`.
