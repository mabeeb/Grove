# Start Here

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md`.

Workout App 1.0 · updated 12 Nov 2026 · what's in this folder, the order to read it in, and what's waiting on you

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
| 1 | `Full chat - workout app.md` | The original planning chat, start to finish |
| 2 | `Spec doc - Daily Check-in and Adjustment Spec.pdf` | Your spec doc's check-in tab, updated 8 Nov 2026 (a `.txt` copy sits next to it) |
| 3 | `Design decisions (7 Nov 2026).md` | Every decision made here, numbered. The 8 Nov clarifications at the top override older wording |
| 4 | `Age and ability rules (spec addition).md` | Age, ability, and 65+ rules |
| 5 | `Audit (7 Nov 2026).md` | What testing found, and the 12 rules you accepted |
| 6 | `Questionnaire.md` | Every onboarding question, with its saved key and effect |
| 7 | `Plan engine.md` | How plans are built and change: the main file to code from |
| 8 | `Flowcharts.md` | How people move through the app (12 charts, including accounts, privacy, points and admin) |
| 8b | `Look and feel.md` | Colours (light and dark), type, basics, and CSS to copy |
| 9 | `Backend and database.md` | Your server: accounts, sign-in and recovery, roles and admin rights, database tables, API, agreed points rules, privacy |
| 9b | `Community (12 Nov 2026).md` | The members' community: who can join, posts and progress cards, the rules, reports and blocks, moderation, how long things are kept, its tables, API and tests |
| 10 | `Exercise library/` | `Library fields.md` (the tags and write-up fields), `exercises.json` (74 exercises), the content outline, the lessons outline (33 lessons), and the writing brief for the other chat. The fields, brief and lessons were updated on 9 Nov 2026 for home equipment, variations, form, overdoing it, equipment pages and animation notes |
| 11 | `Plan templates/` | `Templates.md` (24 plans side by side), `plan_picker.py` and `template_tools.py` (the v12 versions since 11 Nov), six test files, `test_users.json` (the v12 test user plus the 9 hand-made users), and the three test reports |
| 7b | `Home equipment and new features (9 Nov 2026).md` | Your 9 Nov improvements as rules: home equipment in 1.0, load by level, equipment rules by age and pregnancy, "Make it harder", "Change my plan", quick workouts, rest days, the beginner course, daily sign-in, the library fields, data for a future AI, and the 1.1 and 2.0 plans |
| 12 | `Decision Model/` | Reference code for the daily check-in (`daily_adjustments.py`) and weekly progression (`weekly_progression.py`), their tests, `Implementation_Contract.md`, and the v4 review reports in `Reports/`. **`model_test_report.py`** runs 400 made-up people through the whole model and writes `Reports/Model test report.md`: the file to show others that the model works |
| 13 | `Written content/` | The generated words: 58 exercise write-ups (`exercise_content.json`, `Exercise_Library.md`), 25 lessons with 75 quizzes (`lessons.json`, `Lessons.md`), a review sheet, and `data_dictionary.md` |
| 14 | `Sources/` | PAR-Q+, the WHO guidelines and summary paper, the free-exercise-db dataset, `Sources.md` (where each piece of content came from), and `Research and data sources.md` (what to download next, datasets, and animation tools) |
| 14b | `Exercise library/Library expansion candidates.md` | The shortlist for growing the library: 316 home and 335 gym exercises from free-exercise-db, by muscle |
| — | `HANDOVER PROCESS.md` | How to continue in a new chat (the opening message to paste), and the steps for making the next handover. **Since 12 Nov 2026 the project is on GitHub** (private): https://github.com/mabeeb/workout-app. The latest zip handover is `Workout-App-Handoff-2026-11-09-v6.zip`, in the `Workout App` folder |
| — | `AI_HANDOFF.txt` and `README.md` | A one-page summary for any AI or person picking the project up, and the GitHub front page |

## Coming up

1. **Wireframes: done (8 Nov 2026).** All 136 are on the [design canvas](https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE): 58 phone screens, 57 laptop pages, and 21 admin site pages, in labelled rows (five phone, five laptop, two admin).
   - **Admin site:**
     - An overview of everything, plus overviews for People, Training, the Leaderboard (leader of each state, top 10 in Nigeria and the world), Exercises and Lessons.
     - Media, feedback and safety, announcements, requests.
     - Team: invite staff and assign roles. Roles: create custom roles.
     - Settings and switches, system health, the audit log.
     - **My admin profile**, shown for the super admin and for a content editor. The editor's version shows a menu with only the pages their rights allow.
   - **Leaderboard:** tabs for My group, My state and Everyone. The state is asked (optional) when joining, and can be changed in Privacy.
   - **Every flowchart step has a screen**, including the gaps found on 8 Nov:
     - under 13, consent, and pregnancy/after-birth questions (shown only to Female or Prefer not to say);
     - the 65+ fall question;
     - check-in results, unwell, "no workout today", warm-up and timed moves, "Something hurts";
     - the week's result and the monthly check;
     - lesson pages and quiz results;
     - reminders, history, privacy, and "what changed".
   - **New with accounts:**
     - save your plan, create account, verify email, parent consent (to be replaced by optional health-answer sync: see item 5);
     - sign in, forgot password, reset, account recovery;
     - account, delete account;
     - the leaderboard and joining it;
     - the admin site.
   - **Links stay on one platform:** phone screens link to phone screens, laptop pages to laptop pages. A script checks this, and checks that no page is unreachable.
   - **Laptop layout:**
     - The workout screens fill the whole screen, with no side menu.
     - The other pages keep the side menu.
   - **Prototype only:** some screens open on their own in the real app, because of an answer, a date or a check-in. The "Shortcuts" board at the end of each Me row links to all of them.
2. **Reference designs:** gathered in `Design references.md`. All five changes are applied, and you kept the in-app Light/Dark setting.
3. **Look and feel: done (8 Nov 2026).**
   - **Colours:** Direction A, Fresh green, in light and dark.
   - **Screens:** all 136 are coloured, and the 21 main screens also have a dark version (the "Dark mode" row near the top of the canvas).
   - **To code from:** `Look and feel.md` has the colour tokens, what each one is for, contrast results, type, basics, ready-made CSS, and how each wireframe grey maps to a token.
   - **Next:** the app name and icon, and an illustration style.
   - **Download:** not kept in the project since 14 Nov 2026. For an offline copy of the screens, run `"Design source/tools/refresh_download.sh"` on Linux: it writes `Workout App UI UX (date).zip` (open its `index.html`) and a PDF to the project folder. Git ignores both. (The Windows `refresh_download.ps1` still points at old temporary folders.)
4. **Points:** the agreed rules are in `Backend and database.md`, section 8: 60 workout points for a completed planned week, no completion bonus, and, since the daily sign-in point was added on 9 Nov, a 117-point weekly cap.
5. **Screens updated for the 8 Nov clarifications (9 Nov 2026):** 34 screens, phone and laptop, plus their 7 dark copies, are updated on the canvas and in `Design source/screens`:
   - **Date of birth:** About you and laptop onboarding ask for day, month and year; Profile says "date of birth"; the under-13 screens say the app can't make an account or plan, with "Change my date of birth".
   - **Consent:** answering the health questions is needed for a personal plan (the library and lessons stay open without them); answers are used on the device and saved to an account only by choice. The opt-in itself stays on Create account and Privacy.
   - **Equipment:** Where and when and laptop Profile edit add dumbbells and resistance bands; "None of these" clears the others.
   - **Sleep:** marked "for your history only" in Habits, the check-in and the weekly review. The poor-sleep card on Week result, "only a pattern over a week does" and "130 held for poor sleep" are gone.
   - **Progression:** Week result shows step 1, week 2 of 3, the easier week 4, and the Too easy / Just right / Too hard counts; the weekly review and My plan say a step-up can start from week 5 at the earliest.
   - **Points:** the admin points table has no +10 bonus, adds the daily sign-in, and says "at most 117 a week"; no leaderboard shows more than 110; the "Draft" notes and the "streak is frozen" lines are gone.
   - **Check-in result:** "Go lighter" says it doesn't change your level.
   - **Still waiting** (open questions below): everything tied to parent consent (the parent consent screens, the teen notes on About you, Consent, Save plan and Verify email, and the "teens waiting for a parent" numbers in the admin site).
6. **Screens for the 9 Nov features: done (9 Nov 2026).** 9 phone screens and 9 laptop pages, in two new rows at the bottom of the canvas ("Phone: new for 9 Nov 2026" and "Laptop: new for 9 Nov 2026"):
   - **Your equipment:** bottle size, heaviest dumbbells, band strengths, and "Can you make your own weights?". Opens from Where and when.
   - **Make it harder:** pick exercises to swap for harder versions, with the week-4 and beginner-lesson conditions. **Change my plan:** six reasons, each tied to a rule. Both open from My plan.
   - **Quick workout** and **your quick session:** open from Today.
   - **Beginner course:** opens from Lessons. **Equipment guide (dumbbells and homemade weights):** opens from Library.
   - **Find your weight** (first workout with weights) and **Help improve the app** (after week 1): they open on their own, so they're on the Shortcuts boards.
   - **Also changed:** Privacy gets a "Help improve the app" switch (off), and the rest day says "no jogging or strength work today".
   - The script is `Design source/tools/pages_9nov.py` (removed 27 Nov 2026 after it had run; it's in the Git history).
7. **Screens updated for the 11 Nov decisions (11 Nov 2026):** 34 files on the canvas (version 77) and in `Design source/screens`, by `Design source/tools/update_11nov.py` (removed 27 Nov 2026 after it had run; it's in the Git history). There are now 152 screens, plus 21 dark versions and 4 look boards.
   - **Equipment:**
     - Where and when and laptop Profile edit offer chair, wall, table or counter, doorway, step and backpack (no bottles, dumbbells or bands).
     - The two "Your equipment" screens are removed.
     - The equipment guide is now about the backpack, and "Find your weight" is now "Find your load" with a backpack.
   - **Teens:**
     - Parent consent is a checkbox ("pending legal review"), not an email.
     - Save plan and Consent say so.
     - The admin site counts "teens without a parent's OK yet".
   - **Leaderboard:**
     - a country board ("Nigeria") instead of a state board;
     - no state question when joining;
     - "for ages 18 and over for now";
     - admin location figures by country.
   - **Make it harder:** "Nothing changes today: your choice starts at your next step-up", and the button is now "Save my choice".
   - **Change my plan:** "less time" shortens today's workout only.
8. **Community screens: done (12 Nov 2026).** 8 phone screens, 8 laptop pages and 1 admin page, in two new rows at the bottom of the canvas (version 80), by `Design source/tools/pages_community.py` (removed 27 Nov 2026 after it had run; it's in the Git history). There are now 169 screens, plus 21 dark versions and 4 look boards.
   - **Your choices:** inside Me, next to Leaderboard; a progress card and up to 280 characters, no photos; everyone sees posts, with a "My group" filter.
   - **Screens:** join, the feed (Everyone and My group), new post, a post with its comments, report and block, community settings (blocked people, leave), and "your post was removed" with one appeal. The admin site has a new **Community posts** page.
   - **Links:** Me (phone and laptop), "Share to Community" on Workout done, the admin menu, the "Moderate community posts" permission in Roles, Privacy and Shortcuts.
   - **Also fixed:** the phone Me screen now scrolls. "Your answers" was being cut off, and the new button row made it worse.
   - The rules and the backend are in `Community (12 Nov 2026).md`.

## Open questions (updated 11 Nov 2026)

Marked **[OPEN, 11 Nov]** or **[OPEN, 9 Nov review]** where they appear. Fixed since 9 Nov, by the v12 code: the Gentle Step 1 counts, and templates leaking between users.

1. **Leaderboard groups and time zone: decided 11 Nov.**
   - **Groups:** automatic weekly groups of up to 30 people who joined around the same time, as the default tab, alongside the global and country boards. No invite teams.
   - **Reset:** every board resets on Monday at 00:00 Nigeria time (WAT).
   - This was where your other chat stopped.
2. **Pregnancy "Prefer not to say": decided 11 Nov.** It, or no answer, keeps the personal plan locked, with the library and lessons open; a declined answer is never a No. The v12 code already does this. The laptop health check now offers "Prefer not to say", with that note. Still for review: whether the gender routing could miss someone who may be pregnant (`Questionnaire.md` 1.2).
3. **Code fixes (yours)**, details in `Plan engine.md` section 12 and `Decision Model/Reports/Model test report.md`:
   - **Unsafe warm-ups: fixed 12 Nov.** The short 10-minute warm-up and cool-down now go through the person's filters, and a plan with a disallowed move is never returned (0 of 367 test plans now).
   - **No plan at all: fixed 12 Nov.** A muscle group left short by an injury gets a safe exercise added if one exists; otherwise it's paused and the plan says why. Everyone in the 400-person test who passes the safety gates now gets a plan (380).
   - **Missing answers: fixed 12 Nov** (Task 01). The picker checks every answer first and says what's missing or invalid, instead of crashing or treating a skipped answer as No.
   - **Answer names: fixed 12 Nov.** One name everywhere: `date_of_birth`, with day, month and year (no year-only fallback). `pregnancy_status` is in place.
   - **Old messages: cleared 12 Nov.** Under 13 uses the screen's wording; no sleep, "slower ramp" or stale goal notes; the indoors note shows once. Still open: goal focus (`Plan engine.md` section 6) isn't built into the picker yet.
   - **Gentle top-ups: fixed 12 Nov** (beginner moves only). Still to confirm: the trimming order changed.
   - **Wall and doorway: fixed 12 Nov.** They're used only when ticked, and a plan short of a muscle group for lack of items says which items would help. **Decided:** Wall and Doorway start ticked on Where and when (screens updated on the canvas).
4. **Gentle limits: checked 12 Nov.** `Plan templates/Gentle dose check (12 Nov 2026).md` lists every Gentle dose, its Step 2 and Step 3, and its cap.
   - **Fixed:** Seated heel raise 1×15 → 1×12. Nothing is over the caps now.
   - **Code: done 12 Nov.** `progressed_dose()` in `weekly_progression.py` applies Steps 2 and 3 and holds at 12 reps, 30 seconds and 3 sets, for every exercise including swaps and top-ups.
   - **Your trainer:** confirm the caps; decide whether the three doses already at 12 reps should start at 10; and rename or replace "Bottle side raise", since V1 has no bottles.
5. **1-day plans: designed 12 Nov.**
   - Standard and 65+ one-session plans at all 3 levels, tried on a copy: they fit their target lengths and cover all 9 areas.
   - The days question offers 1 on the screens and in the Questionnaire.
   - Waiting on your code: add the designs to `templates.json`, set the coverage target to min(2, days), let the picker accept 1 day, and add the "2 or more days do more" note.
   - **Checked again 12 Nov, not implemented** (waiting for trainer approval): through today's fixed picker, 900 of 900 trial cases got a safe plan. But `std-1-gentle` and `std-1-challenging` don't train the lower back as written; the picker adds Superman hold on its own. Your trainer should put a lower-back move in those two designs. Details in the proposal file.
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

The project now lives in a normal folder (`Downloads\Workout App\Workout App Project`), so the commands run from there.

- **Source checks:** `Exercise library/library_tools.py check`, `Plan templates/template_tools.py`, and `Plan templates/plan_picker.py`. Each writes a Markdown report next to it. The picker command writes synthetic previews in development-only mode; its `pick()` function defaults to a release gate that blocks unapproved exercise content.
- **Tests** (re-run 27 Nov 2026): in `Plan templates/` and in `Decision Model/`, `../.venv314/bin/python -m unittest discover -p "test_*.py"` (167 and 88 tests). The app and API tests, and every other command: `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6. (`test_decision_model.py`, named here before, no longer exists.)
- The daily and weekly modules are reference code, not yet joined to the picker or an app. See `Decision Model/Implementation_Contract.md` for the full commands and release blockers.
