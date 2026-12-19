# 14 Next work with direct instructions (19 Dec 2026)

**Written by Claude on 19 Dec 2026, for the next AI helper (the owner: "put all these in the build, I'll have Gemini work on them").** It continues `Coding tasks/06 Finish plan with direct instructions (10 Dec 2026).md`: that file has the queue and its order, this one has the instructions for items 13 to 15.

**Read first, in this order:** `docs/AI_RULES.md` (wins over everything), `docs/BUILD_STATE.md` ("Stopped at"), `docs/USER_PROFILE.md`, file 06 (sections 0 and 2), then this file.

---

## 0. Rules that are easy to break here

1. **Never approve content yourself.** No AI sets `"review": "approved"`, `review_status: approved` or `published` on an exercise, lesson, tip, plan or style. The owner does that, in the admin site, after the right person has checked it. Changing the code so drafts show to real people is the same mistake (`WORKOUT_APP_DRAFTS` stays 0 outside your own test runs).
2. **Never invent** doses, cautions, muscle tags, medical words or sources. Write them as drafts, say where each comes from, and list them for the trainer.
3. **Every safety filter stays** in every workout style: injuries, pregnancy, after birth, 65+, under 18, no floor, no one-leg standing, quiet, small space, equipment.
4. **The owner commits.** You give one command (the pattern is at the end of this file). Security rules: file 06, section 0.2.
5. **New words on a screen or in an email need the owner's OK.** Show them in a short list.
6. Small steps, all tests after each one, then `docs/BUILD_STATE.md`.

---

## Item 13. Turn the lessons and the daily tips on

**What the owner sees now:** Library > Lessons says "Coming soon."

**Why (checked in the code, 19 Dec 2026):** nothing is broken. All 25 lessons and all 15 tips have the status `draft`. The server only sends `published` ones (`apps/api/content_store.py`, `get_content_bundle`), and `screens/LibraryScreen.tsx` shows "Coming soon." when there are none. Their writer marked many of them with things to check (`review_flags` in `Written content/lessons.json`).

**How one is published:** Grove admin > Lessons & quizzes > Edit > "Submit for Super admin review", then Approve in the list. Phones get it the next time the app opens.

**Steps**

1. **Nothing left to check (the owner can publish these as soon as he has read them):** l02 How hard should it feel?, l03 Warm-up and cool-down, l04 Training at home, l11 Squat and lunge, l12 The hip hinge, l14 Balance. Their `review_flags` are empty. Lesson 3 is one of the two that unlock "Make it harder".
2. **Only to be compared with the app: your work.** Read each flag, compare the lesson with the code, correct the lesson where the app works differently, and give the owner a list: lesson, what it said, what the app does, the new words. l01, l07, l08, l15, l20, l21 (its scheduling part). Correct them in `Written content/lessons.json`: the server passes corrections on to a database that was filled earlier, as long as staff haven't edited that lesson (`refresh_seeds`). Take a flag away only when it's really answered, and write in BUILD_STATE how.
3. **Need a professional. Don't touch their meaning, don't publish:** l05, l06, l24, l25 (doctor or midwife), l22 (youth training, and legal), l23 (older adults), l09, l10, l13, l16, l17, l19 (trainer), l18 (trainer or dietitian). Make one document for each reviewer in `Written content/For review/`: the full text, the flags as questions, and a place for name, date, "OK" or changes. Use the Docs or Word format the owner asks for.
4. **Tips:** the same three groups for the 15 tips in `Written content/tips.json`. Pregnancy, after birth, 65+, pain and food go to a professional.
5. **A faster way to publish (build it):** on the admin Lessons and Daily tips pages, a Super admin can tick several and press "Submit" or "Approve" once. Same permission checks and one audit line for each, server side (`submit`, `review_admin_lesson`, `review_admin_tip`). Show the open `review_flags` beside each lesson, and ask "This lesson still has N things to check. Approve anyway?" when there are any.
6. **The empty page:** while only some lessons are published, show those; the line "Lessons 1 and 3 unlock..." only when both are published; never a module with nothing in it.

**Done when:** published lessons and tips show in the app with their quiz, unpublished ones never do (test both), the unlock still works, and the reviewer documents exist.

---

## Item 14. News and tips by email

**Owner, 19 Dec 2026:** "yes and tips too" (asked whether users should also get news by email; they would have to say yes first).

**Ask the owner first:**
1. How often do tips come by email? (Suggested: one a week, Monday 7:00 Nigeria time.)
2. People aged 13 to 17: no emails of this kind at all? (Suggested: none.)
3. The words of the two switches, the two emails and the "stop" page (show your drafts).

**Rules**
- **Off until the person turns it on**, each one by itself: "News by email" and "Tips by email". Keep when they said yes and when they stopped.
- **Every such email has a "Stop these emails" link that works without signing in**, plus the headers `List-Unsubscribe` and `List-Unsubscribe-Post`. One tap on the page stops it. The link holds a long random key that can do only this; store it scrambled, like `download_links`.
- Emails about the account (sign-in, password, requests, appeals) are something else: always sent, no switch. Don't mix them.
- **Nothing about health, weight, pain or the plan** decides what someone gets, and none of it is in an email. Tips come only from published tips.
- Never to an account that isn't verified, is being deleted or is closed (see `mailer.tell_person`).
- **Sending limit:** Gmail allows roughly 500 emails a day, and codes must always get through. Put these in a queue (like `push_queue`) that sends a few a minute, at most 300 a day, and stops for the day when sending fails. Say in the admin site when a message will take more than a day. Real numbers of people need the lasting sender from item 10.

**Build**
1. Migration `0022_email_choices.sql`: a table with `user_id` (deleted with the account), `news`, `tips`, when each was turned on or off, and the scrambled stop key; a table for the queue. Add it to the two version lists in `test_migrations.py`.
2. Server: `apps/api/letters.py`. Read and change my choices (signed in), stop by link (open; add it to the list in `test_security.py` on purpose), fill the queue, send. Run it from the same hourly loop as the others (`system_health.py`). Include the choices in "Download my data" (`privacy.collect`).
3. Admin > Announcements: "How?" gets "Email too", with the number of people who said yes (fewer than 10 is shown as "fewer than 10"). The audit log says how many, never who.
4. App: Me > Settings > Notifications: the two switches, for people of 18 and over with a confirmed email. Short line under them: what they get and how often.
5. System health: emails waiting and sent today.

**Done when:** tests show that nobody gets one without saying yes, that the link stops only that kind and can't do anything else, that a deleted or closed account gets none, and that the daily limit holds; the browser check covers switch on > announcement with email > stop link > no more.

---

## Item 15. The new kinds of workouts (yoga, calisthenics and the others)

**Owner, 19 Dec 2026:** "we wanted to add new workout section, the yoga, calisthenics and all; it's time to work on them now."

**The design is already decided:** `Workout styles (23 Nov 2026).md` (what each style is, how a week is built, the safety extras, how many moves). Read all of it. Also `Plan engine.md`, `Exercise library/Library fields.md`, `Writing brief.md` and `Library expansion candidates.md` (a source list), and `Questionnaire.md` 4.4.

**Today in the app:** the question exists (`screens/YourGoalScreen.tsx`, `STYLES`); only "Normal workout" is ready and the rest say "Coming soon". The server doesn't know `workout_style` yet. The library has 74 approved moves; plans come from 8 designs in `Plan templates/templates.json` (`std-2` to `std-5`, `older-2` to `older-5`), each with Gentle, Moderate and Challenging.

**Ask the owner first** (section 7 of the design):
1. The yoga name: "Yoga-style stretch", or one without the word yoga, such as "Stretch and balance"?
2. Who is the trainer that checks the new moves, and how do they want to get them (document, or an admin account with the role Content reviewer)?
3. Dance cardio needs filmed steps and music Grove may use. Leave it as "Coming soon" for now? (Suggested: yes.)

**Order: one style at a time, each finished before the next.**

| # | Style | Why here | New moves (about) |
| --- | --- | --- | --- |
| 1 | Calisthenics | nearly all its moves are in the library already | 6 |
| 2 | Walking workouts | few and simple moves | 5 to 10 |
| 3 | Yoga-style stretch | the owner's wish; needs the most new moves | 25 and 2 breathing items |
| 4 | Pilates | | 20 |
| 5 | Ballet-inspired (barre) | | 20 |
| 6 | Dance cardio | needs videos and music first | 15 and routines |

**Step A. The foundation (once, before the first style)**
1. `workout_style` in `validate_answers` (`Plan templates/plan_picker.py`): the seven names in the design; missing means `general`; anything else is refused. Same list in the app (`utils/planEngine.ts`).
2. `styles` on every move (`Exercise library/exercises.json`, checked in `library_tools.py` `validate`, shown and editable in the admin exercise form). Today's 74 moves get `["general"]`; a move may have several. Add the tags `deep_twist` and `injury_ok` from section 6 of the design.
3. A design in `templates.json` gets `"style"` (missing means `general`). In `pick()` the design name is made of family and days (`std-3`): add the style in front for the others (`calisthenics-std-3`).
4. **Swaps, repairs, harder versions and focus changes stay inside the style.** Every place that chooses a move from the library must look at `styles` (`find_swap`, `repair_coverage`, `fill_thin_sessions`, `_use_harder_versions`, `_refine_slots_for_goals`, `_adapt_slots_for_focused`, the fallback, and "swap" on Today in `today_session.py`). One filter at the start of `pick()`, beside the one for drafts, does most of it; check each of the others.
5. **New moves must reach a database that is already filled.** `ensure_seeded` fills the moves only once, and `refresh_seeds` handles lessons and tips only. Add new moves from the file to `content_exercises` **as drafts**, without touching any that exist or that staff changed. Test it on a copy of an old database.
6. **Which styles are ready comes from the server, not from the app's code:** a style is ready when every move in its designs is published and its designs are approved. Send the list with `/v1/app/config`; `STYLES` in the app uses it, so a style appears by itself when it's approved, without a new app version.
7. **Old plans don't change.** No style saved = exactly the same plan as today: keep a test that compares the plans for all the practice people (`Plan templates/test_users.json`) before and after.

**Step B. For each style**
1. **The list for the trainer:** every move with all its fields, cautions, easier and harder versions, and where it comes from, as drafts, in `Exercise library/<Style> moves for review (date).md`. Use the look of `Draft moves for review (21 Nov 2026).md`. Never copy text from a source; for pictures, read the licence of `Sources/free-exercise-db exercises.json` first and write it down, then say which picture belongs to which move.
2. **The words for each move** (how to do it, common mistakes, breathing) in the form of `Written content/exercise_content.json`, as drafts.
3. **The plans:** 2 to 5 days, the three levels, and the 65+ family where the design allows it, following section 4 of the design. Run `template_tools.py` and `library_tools.py check` until there are no problems.
4. **Doses that are different:** yoga holds in seconds (5 seconds = one breath), Pilates and barre slow reps (4 seconds). Change the timing per style, never for "general".
5. **Progress, step by step** (section 4, the table "a harder step is"): the same record as now.
6. **Wait for the trainer's OK.** Then the owner publishes the moves and approves the designs. Until then it stays "Coming soon" for everybody.

**Step C. The screens** (mint and teal pieces, file 11)
1. The question: each style with its picture and one line; a style that an answer limits says why ("Low-impact steps only: you chose quiet").
2. **Me > My answers** (or where goals are changed): change the style any time. Say what happens: "Your plan is made again in this style. Your level and progress stay."
3. **Library:** a filter by style, showing only published moves.
4. **Today and the plan:** the style's name on the card. When an injury limits it, the sentence from section 5 of the design.

**Tests for every style:** all days, levels and lengths fit the minutes; each muscle group gets its days, or the app says why not; no move from another style; no draft for a real person; pregnancy, 65+, 13 to 17, each injury area, no floor, quiet and nothing ticked each give a safe plan or a clear reason; a person who changes style keeps their level and points. Add people to `test_users.json`, don't change those that are there.

**Done when:** the trainer has approved it in writing (name and date in BUILD_STATE), the owner has published it, and the tests and the browser check pass.

---

## The browser checks

The tests from this build are in `Browser checks/` (read its README). Run the ones that touch what you changed, and add one for each new item.

## The commit command

Change only the first line's text and the message. It stops if a test fails or a private file would go in.

```
cd ~/Documents/workout-app && { set -o pipefail; echo "=== $(date) WHAT ==="; P="$PWD/.venv314/bin/python"; $P -m pip install -q -r apps/api/requirements.txt && (cd apps/web && npm install --no-fund --no-audit) && $P -c "from apps.api import system_health; print('backup:', system_health.back_up())" && $P -W ignore -m unittest $(ls apps/api/test_*.py | sed 's#/#.#g;s#\.py$##') && (cd "Plan templates" && $P -W ignore -m unittest discover -p "test_*.py") && (cd "Decision Model" && $P -W ignore -m unittest discover -p "test_*.py") && (cd apps/web && npx tsc --noEmit && npx vitest run) && (cd apps/admin && npm run build) && git add apps docs "Written content" "Decision Model" "Exercise library" "Coding tasks" "Design source/avatar" "Browser checks" AGENTS.md CLAUDE.md GEMINI.md "Community (12 Nov 2026).md" start-workout-app.sh && if git diff --cached --name-only | grep -E 'secret\.key|credentials\.json|token\.json|\.env|\.pem$|\.key$|grove-code-|welcome/raw/|\.sqlite3|profile_pictures/|appeal_selfies/|erased\.txt'; then echo "STOPPED: a private file is in the list above. Nothing was committed."; else git commit -m "MESSAGE" && echo DONE; fi; } 2>&1 | tee -a ~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt
```

Then send it to GitHub, because a commit is only on the laptop:

```
cd ~/Documents/workout-app && { set -o pipefail; echo "=== $(date) online copy ==="; if git log --diff-filter=AM --name-only --format= origin/dev..dev | sort -u | grep -E 'secret\.key|credentials\.json|token\.json|\.env|\.pem$|\.key$|grove-code-|welcome/raw/|\.sqlite3|profile_pictures/|appeal_selfies/|erased\.txt'; then echo "STOPPED: a private file is in the list above. Nothing was sent."; else git push origin dev && echo DONE; fi; } 2>&1 | tee -a ~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt
```
