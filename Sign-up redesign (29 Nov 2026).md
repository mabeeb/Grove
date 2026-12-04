# Sign-up redesign: fewer, more direct questions (draft, 29 Nov 2026)

> **Status: DRAFT, partly built.** Built on 29 Nov 2026 (owner's decisions, section 0.1): no avatar step, no "how active are you", no "mostly sitting", no "when do you prefer to train"; and the health changes in sections 3 and 4 (the warning-signs checklist, the clearer condition question, "unwell today" moved to the daily check-in). **The doctor approved all three on 29 Nov 2026,** with "malaria" taken out of the check-in's rest answer at his note (section 0.2). Still proposals: the "Can you do these?" screen, cutting tried before and what made you stop, and the screen merges in Where and when. The starting-point changes still need the trainer (build guide section 4.1: never invent health wording; `docs/AI_RULES.md`). Read `docs/AI_RULES.md` first.
>
> **29 Nov 2026, later (owner):** another AI's half-done "Can you do these?" merge made sign-up loop; it was removed and the three separate questions are back. The merges ("Can you do these?", where + quiet, days + minutes) are parked: `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`, section 5.

## 0. Why

- **29 Nov 2026, stated by user:** reviewers said the sign-up has too many questions.
- **29 Nov 2026, stated by user:** reduce the health questions and some other questions, and make every question direct, so it gets the real information the plan needs. Example given: some people have a fever but "only" mild malaria, so a vague "are you unwell?" doesn't get the truth.

### 0.1 Owner's answers (29 Nov 2026, stated by user)

- **Workout style: keep it.** The other styles are planned, so the question stays.
- **Avatar: removed** from sign-up. Built: everyone starts with the default avatar (an avatar made earlier is kept on a retake); Me › Change my avatar changes it.
- **Mostly sitting: removed.** Built: not asked and no longer saved; an old saved answer is dropped on a retake.
- **How active are you: removed.** Built: not asked; the engine (`plan_picker.py`) and the app's checks (`planEngine.ts`) accept answers without it, and the app's level rule no longer uses it.
- **Preferred time: removed.** The owner first asked whether it's what gives a 45-minute session up to 5 extra minutes. It isn't: that's "How long per session?" (`minutes`), which stays. "When do you prefer to train?" (`preferred_time`) only changed one word in the plan text, so the owner chose to remove it. Built: not asked and no longer saved; an old answer is dropped on a retake.
- **Health wording: use the draft** (owner, 29 Nov 2026). Built: sections 3 and 4.

### 0.2 The doctor's review (29 Nov 2026; the owner filled in his answers in the review doc)

- **Approved:** the warning-signs checklist (change 1), the condition question with its examples (change 2), and illness in the daily check-in (change 3). No changes asked to the dropped "heart" and "ever".
- **His note on change 3:** "they can workout even if they just recovered from malaria or fever, having malaria doesnt mean workout rest, use longterm question instead yes".
- **Owner's decision on it (29 Nov 2026):** take "malaria" out of the rest answer. Built: "Fever or feeling ill · rest today". A fever or feeling ill today still means rest.
- **Settled (29 Nov 2026, stated by user):** a fever or feeling ill today still means rest (yes). Malaria treatment is **not** asked under the long-term condition question (no). Focus workouts ask about illness first (yes). Built: before a focus workout, "How are you feeling before your session?" with "Feeling fine and ready" or "Fever or feeling ill · rest today"; the second shows the same rest message and emergency line as the check-in. Both screens read the wording from `apps/web/utils/illnessWording.ts`.

## 1. The test every question must pass

A question stays in sign-up only if its answer does at least one of these:

1. **Keeps someone safe** (it can lock the plan, lower the level, or remove moves).
2. **Changes the plan** (which moves, how many days, how long, how hard).

If it does neither, it's cut, or asked later when it's useful.

## 2. What each question does today

VERIFIED on 29 Nov 2026 by reading the `steps` lists in the six sign-up screens (`apps/web/screens/`), the server engine (`Plan templates/plan_picker.py`: `safety_gate`, `starting_level`, `build_profile`, `validate`, the plan notes) and the app's copy (`apps/web/utils/planEngine.ts`).

A typical adult (no pain, no red flag, not pregnant, under 65, doesn't pick "shape an area") answers **29 questions on about 34 screens** (plus the welcome, two "review your answers" screens, the loading screen and the commit screen). Follow-ups can make it 37.

| # | Screen | Question today | Saved as | What the plan does with it | Verdict |
| --- | --- | --- | --- | --- | --- |
| 1 | About you | What should I call you? | `nickname` | Nothing in the plan; shown in the app (and later the leaderboard) | **Keep** (one quick answer) |
| 2 | About you | Let's make your avatar | `avatar` | Nothing | **Removed 29 Nov 2026** (owner): everyone gets a default; "Change my avatar" is in Me |
| 3 | About you | What's your date of birth? | `date_of_birth` | Under-13 stop, teen limits, 65+ rules | **Keep** |
| 4 | About you | What's your gender? | `gender` | Decides whether the pregnancy questions are asked | **Keep** |
| 5 | Health check | Any joint, bone or muscle pain, or an injury in the last 3 months? (+ where) | `injury_areas` | Removes every move that loads those areas | **Keep** |
| 6–9 | Health check | Four separate yes/no screens: chest pain; fainting or dizziness; heart problem or high blood pressure; a doctor said to limit exercise | `red_flags` (one list) | **All four do the same thing:** any one, without clearance, locks the plan ("See a doctor first"); with clearance, Gentle | **Merged into one checklist 29 Nov 2026** (owner; approved by the doctor 29 Nov 2026) |
| – | Health check | Has a doctor checked this and cleared you? (only after a red flag) | `cleared_by_doctor` | Unlocks the plan at Gentle | **Keep** |
| 10 | Health check | Another ongoing condition, or regular medication? | `other_condition` | One level gentler, and a caution note | **Reworded 29 Nov 2026** (owner; approved by the doctor 29 Nov 2026) |
| 11 | Health check | Are you unwell right now, for example with a fever? | `sick_today` | Only adds a note to the plan. **And the answer is saved and never cleared** (section 4) | **Removed 29 Nov 2026** (owner); the daily check-in asks every day |
| 12 | Health check | Pregnant, or given birth in the last 12 months? (+ follow-ups) | `pregnancy_status`, `pregnancy`, `after_birth` | Pregnancy and after-birth rules, clearance | **Keep** |
| – | Health check | A fall in the last year? (65+ only) | `fall_last_year` | No one-leg moves, extra caution | **Keep** |
| 13 | Starting point | In a normal week, how active are you? | `activity` | **Nothing since 21 Nov 2026** (owner decision: the level is the one people pick). The engine only checks it was answered | **Removed 29 Nov 2026** (owner) |
| 14 | Starting point | Climb two flights of stairs without resting? | `stairs_ok` | No → Gentle | **Keep** |
| 15 | Starting point | Get down to the floor and back up without help? | `floor_ok` | No → no floor moves | **Keep** |
| 16 | Starting point | Stand on one leg for about 10 seconds? | `one_leg_ok` | No → no one-leg moves | **Keep** |
| 17 | Starting point | Have you tried working out before? | `tried_before` | Only decides whether "What made you stop?" is asked | **Cut** |
| (17b) | Starting point | What made you stop? | `quit_reasons` | Server: "embarrassed" → indoor and quiet; "no time" → 10-minute sessions first; "boring" → a note. The quiet and minutes questions already cover the two real effects | **Cut** |
| 18 | Starting point | How hard do you want to start? | `start_intensity` | Sets the level | **Keep** |
| 19 | Your goal | What do you want most? (+ area and focus if "shape an area") | `goals`, `focus_area`, `focus_mode` | Chooses the plan's moves | **Keep** |
| 20 | Your goal | What kind of workouts do you want? | `workout_style` | **Nothing yet:** only "Normal workout" can be picked; the other 6 say "Coming soon" | **Keep** (owner, 29 Nov 2026: the styles are planned) |
| 21 | Where and when | Where can you train? | `where` | Small space, indoor only | **Keep** |
| 22 | Where and when | Which of these do you have? | `equipment` | Only moves you have the kit for | **Keep** |
| 23 | Where and when | Do you need quiet, low-impact workouts? | `quiet` | No jumping | **Keep** |
| 24 | Where and when | How many days a week? | `days` | The plan's days | **Keep** |
| 25 | Where and when | How long per session? | `minutes` | Session length | **Keep** |
| 26 | Where and when | When do you prefer to train? | `preferred_time` | Only the word "morning" in one line of plan text. Reminders are fixed at 8:00 (owner decision, 28 Nov 2026). Not the session length: that's #25 | **Removed 29 Nov 2026** (owner) |
| 27 | Daily habits | Mostly sitting, or on your feet? | `mostly_sitting` | One note in the plan, one line in the workout screen | **Removed 29 Nov 2026** (owner) |
| 28 | Daily habits | How many hours do you sleep? | `sleep_hours` | Nothing | **Move later or cut** |
| 29 | Daily habits | How well do you sleep? | `sleep_quality` | Nothing | **Move later or cut** |

## 3. The new sign-up (proposed)

A typical adult answers **14 questions**, down from 29. With what's built on 29 Nov 2026 it's 21. Every safety question is still asked, and no answer is ever assumed to be "No". Lines marked **DRAFT** are new wording for the doctor or trainer to approve.

**About you (3)**
1. What should I call you? (unchanged)
2. What's your date of birth? (unchanged)
3. What's your gender? (unchanged)

**Health check (4, plus follow-ups when needed)**

4. Pain or injury in the last 3 months? (+ where) (unchanged)
5. **One checklist instead of four screens (approved by the doctor, 29 Nov 2026).** The four lines are the doctor-reviewed questions from 17 Nov, only turned into a list:

   > Do any of these apply to you? Tick all that apply.
   > - Chest pain or tightness, at rest or when active
   > - You fainted, or felt dizzy enough to lose your balance, in the last year
   > - A doctor told you that you have a heart problem or high blood pressure
   > - A doctor told you to limit exercise, or to exercise only with supervision
   >
   > Buttons: **None of these** · **Next**

   Nothing starts ticked. **Next** stays off until something is ticked, and **None of these** is its own button, so every person gives an answer. If anything is ticked, the existing "Has a doctor checked this and cleared you?" follows. The engine gets the same `red_flags` list as today, so no engine change is needed for this one.
6. **Ongoing condition, more direct (approved by the doctor with these examples, 29 Nov 2026):**

   > Do you have a long-term health condition, or take medicine for one every day? For example diabetes, asthma, sickle cell disease or epilepsy.

   The examples are suggestions; the doctor chooses them. (High blood pressure is left out because the checklist already asks it.)
7. Pregnant, or given birth in the last 12 months? (+ follow-ups) (unchanged)
   - 65+ only: a fall in the last year? (unchanged)

**Starting point (2)**

8. **One "Can you do these?" screen (DRAFT, for the trainer).** The same three questions, each row with its own Yes / No, and Next stays off until all three are answered:
   - Climb two flights of stairs without stopping to rest
   - Get down to the floor and back up without help
   - Stand on one leg for about 10 seconds
9. How hard do you want to start? (unchanged)

**Your goal (2, plus follow-ups when needed)**

10. What do you want most? Pick up to 2. (+ area and focus if "shape an area") (unchanged)
11. What kind of workouts do you want? (unchanged; kept by the owner)

**Where and when (3)**

12. Where can you train? On the same screen: "Do you need quiet, low-impact workouts?" Yes / No.
13. Which of these do you have? (unchanged)
14. How many days a week, and how long each time? Both on one screen.

**Then:** the plan is made, and the commit screen.

**Asked later instead (owner to choose where):** sleep (in the first weekly review, in Me, or not at all).

**Not asked any more:** avatar, activity level, mostly sitting and preferred time (done 29 Nov 2026); proposed: tried before, what made you stop, unwell today (moves to the daily check-in, section 4).

**Also update:** the welcome screen says "Takes about 4 minutes"; time it again after the change.

## 4. Fever and malaria (owner's point)

**Today:**
- The sign-up asks once: "Are you unwell right now, for example with a fever?" (`HealthCheckScreen.tsx`).
- The daily check-in has the option "Unwell or fever · rest today" (`CheckinScreen.tsx`), and every **planned** workout already starts with "Check in and start" (`App.tsx`; the workout screen only opens from the check-in, `CheckinScreen.tsx`).
- **A gap (VERIFIED by reading the code):** focus workouts from the Library (`FocusWorkoutScreen.tsx`) start without any check-in, so nothing asks about fever or illness before them.

**Problems:**
1. **The question is vague (owner, 29 Nov 2026).** Someone with mild malaria may not call themselves "unwell".
2. **The sign-up answer goes stale.** VERIFIED by reading the code, not yet tried in the app: `sick_today` is saved with the other answers and never cleared. If someone answers Yes on day 1:
   - `utils/checkinHelpers.ts` keeps answering "rest" when the check-in looks for a safe swap (`buildVerifiedUserProfile` returns `status: 'rest'`);
   - "Feeling strong" stays hidden (`utils/todaySession.ts`, `Plan templates/today_session.py`);
   - until they retake the whole questionnaire.

**Built 29 Nov 2026 (owner: "use the draft"; approved by the doctor the same day):** illness is asked only in the daily check-in, where it's asked fresh every day. At the doctor's note, "malaria" was taken out of the rest answer: having malaria doesn't by itself mean rest.

- **Check-in option (built):** "Fever or feeling ill · rest today" (the draft said "Fever, malaria or feeling ill")
- **Rest message (built):** "You said you have a fever or feel ill. Rest today, and skip exercise until you feel well again. See a doctor if you're worried."
- **`sick_today` is no longer saved at sign-up,** and an old value is removed when the app loads (`utils/retiredAnswers.ts`, used by `UserContext.tsx`). The saved plan is kept, because it doesn't depend on that answer, so nothing has to be rebuilt.
- **Focus workouts:** built 29 Nov 2026 (owner: yes). The same question and answers as the check-in come before every focus workout (`FocusWorkoutScreen.tsx`).

**Questions only the doctor can answer (don't guess these):**
1. Is the wording above right and clear for people in Nigeria?
2. After malaria treatment, when can someone exercise again, and should the app say so?
3. Should "being treated for malaria this week" mean rest even when there's no fever today?

**The doctor's answers (29 Nov 2026):** 1, the wording is approved, without "malaria" in the rest answer. 2, people can work out once they've recovered from malaria or a fever. 3, having malaria doesn't by itself mean rest; he suggested the long-term condition question instead (still open, section 0.2).

## 5. What changes in the code (only after approval)

- **Screens:**
  - `OnboardingScreen.tsx`: no avatar step; a default avatar.
  - `HealthCheckScreen.tsx`: the red-flag checklist; the clearer condition question; no "unwell today".
  - `StartingPointScreen.tsx`: the "Can you do these?" screen; no activity, tried-before or quit-reasons steps.
  - `YourGoalScreen.tsx`: no style step (saves `workout_style: 'general'` as today).
  - `WhereAndWhenScreen.tsx`: where + quiet on one screen; days + minutes on one screen; no preferred time.
  - `DailyHabitsScreen.tsx`: removed from sign-up, or moved (owner's choice).
  - `CheckinScreen.tsx`: the fever and malaria wording.
- **Engine and answer checks:**
  - `Plan templates/plan_picker.py` (`validate`) and `apps/web/utils/planEngine.ts` (`validateAnswers`) still require `activity` and `tried_before`, so they must accept answers without them. Today they also require `quit_reasons` after "tried and stopped".
  - **A mismatch to fix on the way (VERIFIED by reading the code):** the app's copy of the level rule (`startingLevel` in `apps/web/utils/planEngine.ts`) still lowers or raises the level by activity, experience and the "too hard" or "too easy" quit reasons. The server stopped doing that on 21 Nov 2026 (`starting_level` in `plan_picker.py`). The app's copy is used during the check-in (`buildVerifiedUserProfile`), so the check-in can work with a different level than the plan.
- **Tests:** the Python plan tests (167) and `Plan templates/test_users.json` use these answers; update them with the change. `Decision Model/goal_effect_report.py` and `Plan templates/focus_workouts.py` also fill them in.
- **Docs:** `Questionnaire.md`, `Plan engine.md`, the build guide and `docs/BUILD_STATE.md`.

## 6. Who must approve what

| Change | Who |
| --- | --- |
| Cut avatar, mostly sitting, activity level, preferred time | Owner: **done 29 Nov 2026** |
| Move or cut the sleep questions | Owner |
| Cut tried before, what made you stop (they set the level before 21 Nov) | Owner and trainer |
| The "Can you do these?" screen | Trainer |
| The red-flag checklist, the condition question, removing "unwell today" from sign-up, the fever and malaria wording | Doctor: **approved 29 Nov 2026** ("malaria" taken out of the rest answer) |
| Several questions on one screen (changes the 23 Nov "one question at a time" layout) | Owner |

## 7. Make it feel faster too (no question changes)

After every answer Fola shows a reaction for at least 1.1 seconds before the next question (`useReaction` in `components/Guided.tsx`; longer for long lines), and each question types in at 2 letters every 22 ms (`Speech` in `components/Guide.tsx`). A shorter pause and faster typing would make every remaining question quicker. The exact timings are the owner's choice.
