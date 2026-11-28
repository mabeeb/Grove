# User profile

How the owner wants AI helpers to work (`docs/AI_RULES.md`, rule 2).

**What goes in here:** only what the owner has said directly, with the date and "stated by user". Nothing guessed from how they behave. No passwords, API keys, tokens or personal IDs.

**Changing an entry:** if the owner says something different later, don't delete the old entry. Strike it through, add the new one with its date, and tell the owner what changed.

**Decisions from before 27 Nov 2026** (vibe coding in VS Code on Windows, the app's look, packages, and so on) are recorded in `Coding tasks/PROGRESS LOG.md` and build guide section 9 by earlier AI helpers. They weren't told to this file's author directly, so they aren't copied here. Ask the owner before you move any of them in.

## How to work with me

| Date | Entry | Source |
| --- | --- | --- |
| 27 Nov 2026 | Follow the standing rules in `docs/AI_RULES.md` in every task and every session. If a later instruction conflicts with them, tell me about the conflict instead of quietly picking one. | stated by user |
| 27 Nov 2026 | The rules apply to every AI that works on the project, not only one tool. They must be hard to miss, so AIs don't drift off them later. | stated by user |
| 27 Nov 2026 | Tag important statements VERIFIED (with how) or NEEDS CONFIRMATION. End every reply with the Done / Verified by / Needs your confirmation / Next action / Questions block. | stated by user |
| 28 Nov 2026 | Prefers detailed explanations. (Recorded by another AI session on the laptop, commit `bae5e38`, copied here on 28 Nov.) | stated by user |
| 28 Nov 2026 | Uses a touchscreen without a mouse, so save long command output to a text file instead of asking me to select text. (Same source.) | stated by user |
| 27 Nov 2026 | Ask everything only I know in one short, numbered batch, and keep working on the parts that aren't blocked. | stated by user |
| 27 Nov 2026 | Be honest, not flattering: name the problem or the better option before doing it, then follow my decision. | stated by user |

## Project and repository

| Date | Entry | Source |
| --- | --- | --- |
| 27 Nov 2026 | Work on branch `dev`, and open pull requests into `dev`. | stated by user |
| 27 Nov 2026 | Keep the GitHub docs up to date, especially the build doc (`Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`): thoroughly detailed, with correct file paths. | stated by user |
| 27 Nov 2026 | Remove files that aren't needed. | stated by user |
| 27 Nov 2026 | Moved from Windows to Linux. Fix the paths and commands in the docs and code for Linux. | stated by user |
| 27 Nov 2026 | Approved deleting `Plan templates/qa-results.json` and the one-off design scripts (`update_9nov.py`, `update_9nov_b.py`, `update_11nov.py`, `pages_9nov.py`, `pages_community.py`). | stated by user |
| 28 Nov 2026 | Approved deleting the Windows launcher (`Start-WorkoutApp.ps1`), the full planning chat, the Gemini UI brief and its paste files, and the 7 Nov audit. | stated by user |
| 28 Nov 2026 | Remove old and duplicate code, outdated files and notes about issues already fixed: "remove the old and let work with the new; apply that to all aspects". | stated by user |
| 28 Nov 2026 | The check-in uses the API first, with the phone's copy only as an offline backup (chosen on a decision card). | stated by user |
| 28 Nov 2026 | Approved deleting the 6 old v4 review reports in `Decision Model/Reports/` and `apps/web/LICENSE`. | stated by user |
| 27 Nov 2026 | No rules note in every file; the entry files and main docs are enough. | stated by user |
| ~~27 Nov 2026~~ | ~~The project is in my Downloads folder on Linux.~~ Replaced by the 28 Nov entry. | stated by user |
| 28 Nov 2026 | The project is at `~/Documents/workout-app` (screenshot of the Files app). | stated by user |
| 28 Nov 2026 | Ubuntu desktop on an HP EliteBook 830 G6. (Recorded by another AI session, commit `bae5e38`.) | stated by user |
| 27 Nov 2026 | Add an option for an extra workout when a workout is finished early. | stated by user |
| 27 Nov 2026 | Merge everything once it's ready. | stated by user |
| 27 Nov 2026 | When I don't know where work stopped, check the code and tests yourself instead of asking me. | stated by user |
| 28 Nov 2026 | New features (camera coach, run tracking, streak points, food scanner, progress photos, daily tips) wait until build guide Tasks 5 and 6 are done. | stated by user |
| 28 Nov 2026 | The AI coach is for V2. It's a virtual coach (form guidance, pointers, corrections, motivation), cheaper than a real one, not a "gym equipment" feature. | stated by user |
| 28 Nov 2026 | Streaks add points. No fixed weekly points cap; points harder to get, and other tasks give fewer points, so farming doesn't pay and points stay fair. Replaces "Points don't change" (23 Nov). Numbers not approved yet. | stated by user |
| 28 Nov 2026 | Add the food scanner, to teach users about diet for discipline. Replaces "food scanner: not in V1" (23 Nov). | stated by user |
| 28 Nov 2026 | Add a daily encouragement pop-up and a daily pop-up urging users to check in and work out for their streak. | stated by user |
| 28 Nov 2026 | Add the progress photo every 3 weeks, in the safe version (adults only, off by default, on the phone only). Replaces "no body photos anywhere" (23 Nov) for this feature. | stated by user |
| 28 Nov 2026 | Daily tips should be automated, different every day and really helpful. | stated by user |
| 28 Nov 2026 | Keep heart rate from the camera in the plan as a draft, to be decided. | stated by user |
| 28 Nov 2026 | Uses an iPhone with Expo Go. | stated by user |
| 28 Nov 2026 | Approved the new points table (streak bonuses, no fixed weekly cap, lower values for other actions, no sign-in point). | stated by user |
| 28 Nov 2026 | All six new features are in V1: streak points, daily tips, daily pop-ups, progress photos, food scanner, run tracking. The AI coach stays V2. | stated by user |
| 28 Nov 2026 | There's no UI for the new features: write a detailed UI description so Gemini can design the screens, then use it to work on the app. | stated by user |
| 28 Nov 2026 | Daily tips: an extensive, large enough tip library, approved by AI. | stated by user |
| 28 Nov 2026 | Daily pop-ups: both phone notifications and in-app pop-ups, always in the morning by 8:00 am, in every time zone (local time). | stated by user |
| 28 Nov 2026 | A chef will review the food scanner content. | stated by user |
| 28 Nov 2026 | Didn't know what barcode scanning or an Apple Developer account is; both explained, neither decided yet. | stated by user |
| 28 Nov 2026 | Food scanner: barcodes first; meal photos later (decision card). | stated by user |
| 28 Nov 2026 | Will generate the daily tip text with an AI and verify it; wants a detailed prompt for it. The trainer spot-checks the pregnancy, after-birth, 65+, injury and food tips. | stated by user |
| 28 Nov 2026 | A dietitian also checks the food content (with the chef). | stated by user |
| 28 Nov 2026 | Morning reminders are fixed at 8:00 local time. | stated by user |
| 28 Nov 2026 | Show a streak flame next to each nickname on the leaderboard. | stated by user |
| 28 Nov 2026 | Run tracking must work while the app is minimised or the screen is off, and notice when the user stops so the timer stops too. | stated by user |
| 28 Nov 2026 | Can't pay for the Apple Developer account yet. | stated by user |
| 28 Nov 2026 | V1 run tracking on iPhone: app open with the screen kept awake, with auto-pause; screen-off tracking once there's an Apple account (decision card). | stated by user |

## Still to ask

- Preferred tone (explanation depth is answered above). Not asked yet.
