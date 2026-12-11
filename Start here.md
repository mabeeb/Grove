# Start Here

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md`.

Workout App 1.0 · updated 28 Nov 2026 · what's in this folder, the order to read it in, and what's waiting on you. The build status is in `docs/BUILD_STATE.md`.

The rules, flowcharts, wireframes, look and feel, and backend plan are done. You'll build it by vibe coding (decided 12 Nov 2026): an AI gives the code step by step, you paste it into VS Code, and Claude reviews it. These files are the rules, data, and tests to build from.
- **9 Nov 2026:** the corrected specs from your v4 handoff (the 8 Nov clarifications) were merged in.
- **11 Nov 2026:** your other chat's handover was merged in:
  - the v12 code and tests;
  - the 11 Nov decisions;
  - the Gentle dose rules;
  - the backend pre-build review.

See "Open questions" below. The newest decisions are in `Decisions and pre-build (11 Nov 2026)/`, and they win over anything older.

## Read in this order

| # | File | What it is |
| --- | --- | --- |
| 0 | `Decisions and pre-build (11 Nov 2026)/` | **Read first.** The 11 Nov product decisions and open flows, the Gentle dose rules for your trainer, the backend pre-build review, and the v12 follow-up with its screen-to-backend table |
| 2 | `Spec doc - Daily Check-in and Adjustment Spec.pdf` | Your spec doc's check-in tab, updated 8 Nov 2026 (a `.txt` copy sits next to it) |
| 3 | `Design decisions (7 Nov 2026).md` | Every decision made here, numbered. The 8 Nov clarifications at the top override older wording |
| 4 | `Age and ability rules (spec addition).md` | Age, ability, and 65+ rules |
| 6 | `Questionnaire.md` | Every onboarding question, with its saved key and effect |
| 7 | `Plan engine.md` | How plans are built and change: the main file to code from |
| 8 | `Flowcharts.md` | How people move through the app (12 charts, including accounts, privacy, points and admin) |
| 8b | `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md` | The look (mint and teal, 11 Dec 2026): colours, type, pieces, every screen. Replaces `Look and feel.md` |
| 9 | `Backend and database.md` | Your server: accounts, sign-in and recovery, roles and admin rights, database tables, API, agreed points rules, privacy |
| 9b | `Community (12 Nov 2026).md` | The members' community: who can join, posts and progress cards, the rules, reports and blocks, moderation, how long things are kept, its tables, API and tests |
| 10 | `Exercise library/` | `Library fields.md` (the tags and write-up fields), `exercises.json` (74 exercises), the content outline, the lessons outline (33 lessons), and the writing brief for the other chat. The fields, brief and lessons were updated on 9 Nov 2026 for home equipment, variations, form, overdoing it, equipment pages and animation notes |
| 11 | `Plan templates/` | `Templates.md` (24 plans side by side), `plan_picker.py` and `template_tools.py` (the v12 versions since 11 Nov), six test files, `test_users.json` (the v12 test user plus the 9 hand-made users), and the three test reports |
| 7b | `Home equipment and new features (9 Nov 2026).md` | Your 9 Nov improvements as rules: home equipment in 1.0, load by level, equipment rules by age and pregnancy, "Make it harder", "Change my plan", quick workouts, rest days, the beginner course, daily sign-in, the library fields, data for a future AI, and the 1.1 and 2.0 plans |
| 12 | `Decision Model/` | Reference code for the daily check-in (`daily_adjustments.py`) and weekly progression (`weekly_progression.py`), their tests and `Implementation_Contract.md`. **`model_test_report.py`** runs 400 made-up people through the whole model and writes `Reports/Model test report.md`: the file to show others that the model works |
| 13 | `Written content/` | The generated words: 58 exercise write-ups (`exercise_content.json`, `Exercise_Library.md`), 25 lessons with 75 quizzes (`lessons.json`, `Lessons.md`), a review sheet, and `data_dictionary.md` |
| 14 | `Sources/` | PAR-Q+, the WHO guidelines and summary paper, the free-exercise-db dataset, `Sources.md` (where each piece of content came from), and `Research and data sources.md` (what to download next, datasets, and animation tools) |
| 14b | `Exercise library/Library expansion candidates.md` | The shortlist for growing the library: 316 home and 335 gym exercises from free-exercise-db, by muscle |
| — | `HANDOVER PROCESS.md` | How to continue in a new chat (the opening message to paste), and the steps for making the next handover. **Since 12 Nov 2026 the project is on GitHub** (private): https://github.com/mabeeb/workout-app. The latest zip handover is `Workout-App-Handoff-2026-11-09-v6.zip`, in the `Workout App` folder |
| — | `README.md`, `CLAUDE.md`, `AGENTS.md` | The GitHub front page, and the first file each AI tool reads |

## Design: done

Every screen is on the [design canvas](https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE) (194 boards: 169 screens, 21 dark versions and 4 look boards) and in `Design source/screens` (the old look: use them for what each screen holds). **The look now is mint and teal** (11 Dec 2026): `Coding tasks/11` and the pictures from `Coding tasks/12`. The UI 2.0 prototype was deleted.

- **The specs:** `Flowcharts.md` (every flowchart step has a screen), `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md` (the look, and in section 2.7 the rules kept from the deleted `Look and feel.md`, `Design references.md` and Gemini UI brief), `Community (12 Nov 2026).md`.
- **Points:** `Backend and database.md`, section 8: 60 workout points for a completed planned week, no completion bonus, and a 117-point weekly cap (with the daily sign-in point). **Changed 28 Nov 2026:** no fixed cap, streak points, no sign-in point; the approved table is in `Backend and database.md`, section 8.
- **Still to design:** the app name and icon, an illustration style, and the trainer profiles.
- **Offline copy of the screens:** run `"Design source/tools/refresh_download.sh"`: it writes `Workout App UI UX (date).zip` (open its `index.html`) and a PDF to the project folder. Git ignores both.

## Open questions (updated 28 Nov 2026)

Marked **[OPEN, 11 Nov]** or **[OPEN, 9 Nov review]** where they appear.

1. **Leaderboard groups and time zone: decided 11 Nov.**
   - **Groups:** automatic weekly groups of up to 30 people who joined around the same time, as the default tab, alongside the global and country boards. No invite teams.
   - **Reset:** every board resets on Monday at 00:00 Nigeria time (WAT).
2. **Pregnancy "Prefer not to say": decided 11 Nov.** It, or no answer, keeps the personal plan locked, with the library and lessons open; a declined answer is never a No. Still for review: whether the gender routing could miss someone who may be pregnant (`Questionnaire.md` 1.2).
3. **Trimming order:** since 12 Nov, Gentle top-ups use beginner moves only, and v12 no longer cuts from the end of the session first, so main exercises may be cut first. Confirm that's intended (`Plan engine.md`, section 12).
4. **Gentle limits: checked 12 Nov.** `Plan templates/Gentle dose check (12 Nov 2026).md` lists every Gentle dose, its Step 2 and Step 3, and its cap.
   - Nothing is over the caps, and `progressed_dose()` in `weekly_progression.py` holds at 12 reps, 30 seconds and 3 sets for every exercise, swaps and top-ups included.
   - **Your trainer:** confirm the caps; decide whether the three doses already at 12 reps should start at 10; and check the written content, which still says "Bottle side raise" (the plans use "Backpack side raise"; V1 has no bottles).
5. **1-day plans: designed 12 Nov.**
   - Standard and 65+ one-session plans at all 3 levels, tried on a copy: they fit their target lengths and cover all 9 areas.
   - The days question offers 1 on the screens and in the Questionnaire.
   - Waiting on your code: add the designs to `templates.json`, set the coverage target to min(2, days), let the picker accept 1 day, and add the "2 or more days do more" note.
   - **Not implemented** (waiting for trainer approval): on 12 Nov, 900 of 900 trial cases got a safe plan. But `std-1-gentle` and `std-1-challenging` don't train the lower back as written; the picker adds Superman hold on its own. Your trainer should put a lower-back move in those two designs. Details in the proposal file.
   - Details: `Plan templates/1-day plans (proposal, 12 Nov 2026).md`.
6. **Parent checkbox wording:** needs legal review (NDPA), and so does whether a checkbox is enough.
7. **Easier week:** the code makes every 4th week on a step easier (weeks 4, 8, 12…). Confirm.
8. **65+ and pregnancy allowlists:** routes stay, but plans need exact lists your trainer approves; the 65+ harder opt-in stays off.
9. **Community: designed 12 Nov.** Screens, rules, moderation, permission, tables and API: `Community (12 Nov 2026).md`. For your review: the limits (3 posts and 30 comments a day), the auto-hide at 3 reports, and keeping posts 90 days. For the legal review: 18+ only, the self-declared age, the help lines, and the moderator's guide.
10. **Trainer profiles** are V1 scope. Their screens, approval steps and permissions still need designing.

## Waiting on you

- The **open questions** above.
- Your **other improvements**: you said you'd bring them once the design is finished.
- **Backend choices:** the stack is decided (11 Nov): React Native, Python/FastAPI, PostgreSQL. Still open: the hosting region and an email service (`Backend and database.md`, section 13).
- **Your exercise content:** you said the literature is already written. Bring it, and it'll be mapped to the 74 exercises before anything new is written.
- The goal-focus and aerobic-ramp rules are now in `Plan engine.md`, section 6. The aerobic increment remains provisional for professional review.
- Your **real questionnaire answers**, to rerun your own plan (or edit `Plan templates/test_users.json`).
- The **open items** at the end of `Questionnaire.md`, and the open decisions in `Plan engine.md`, section 12.
- **Your trainer:**
  - All 74 exercises are marked `approved` based on your report of trainer review (the 16 harder records were reviewed on 21 Nov 2026).
  - Still for them: the Gentle dose caps, the pregnancy, after-birth and 65+ allowlists, the harder variants, and about 46 `[CHECK]` points in the lessons.

## Sources to download

Save these to your downloads folder (or tell me where), and I'll read them and update the files.

| Source | Link | What it's for |
| --- | --- | --- |
| ACOG Committee Opinion 804 (2020): exercise in pregnancy and after birth | [acog.org](https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2020/04/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period) | Confirms the pregnancy warning signs (decision 2, lesson L24). Save the page as a PDF, or use its PDF link. |
| Otago Exercise Program manual (UNC, April 2024 update) | [PDF](https://www.med.unc.edu/aging/cgwep/wp-content/uploads/sites/865/2024/04/Otago-Guide-for-PT_April-2024-update.pdf) · [tools page](https://www.med.unc.edu/aging/cgec/exercise-program/tools) | Checks the older-adult strength and balance exercises (age rules, section 6) |
| Nigeria Data Protection Act 2023 (official) | [PDF](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf) · [NDPC page](https://www.ndpc.gov.ng/ndp-act-2023/) | Legal review of teen accounts, date-of-birth collection, and health-data handling |

These sources still need legal review. In particular, confirm the applicable requirements for ages 13–17, full-date-of-birth collection, and health-data processing. The product flow currently has no parent-consent gate; this is not a legal-compliance determination.

**Why the NDPA matters most:** law-firm summaries say the NDPA's section 31 requires a parent's or guardian's consent to process the data of anyone under 18, which would cover your 13 to 17 group, and health answers count as sensitive data. The Act itself hasn't been read for this project yet, so get it checked before launch.

**Licences:** PAR-Q+ needs written permission before it's built into an app, and the WHO guideline material is licensed for non-commercial use (CC BY-NC-SA), which matters if the app ever charges money.

## Running the checks

Every command, with setup and troubleshooting, is in `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6. Run them from the project folder (`~/Documents/workout-app` on the owner's Linux computer).

- **Source checks:** `Exercise library/library_tools.py check`, `Plan templates/template_tools.py`, and `Plan templates/plan_picker.py`. Each writes a Markdown report next to it. The picker command writes synthetic previews in development-only mode; its `pick()` function defaults to a release gate that blocks unapproved exercise content.
- **Tests** (re-run 28 Nov 2026): in `Plan templates/` and in `Decision Model/`, `../.venv314/bin/python -m unittest discover -p "test_*.py"` (167 and 89 tests); the API and app tests are in the build guide, 6.2.
- The daily and weekly modules run on the server (`apps/api/main.py`); the app keeps offline copies of the check-in and rate-a-move rules, checked against `Decision Model/parity/`. See `Decision Model/Implementation_Contract.md` for the release blockers.
