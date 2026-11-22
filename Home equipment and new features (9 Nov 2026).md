# Home Equipment and New Features

Workout App · 9 Nov 2026 · rules reviewed status reported by the project owner on 21 Nov 2026; names and signed records not supplied · implementation and legal review remain open

This file adds equipment plans and the new features to the decision model. Where it changes an older rule, it says so. `Plan engine.md`, `Backend and database.md`, `Design decisions (7 Nov 2026).md` and `Start here.md` point here.

## Updated 11 Nov 2026: read this first

Your 11 Nov decisions (`Decisions and pre-build (11 Nov 2026)/Product decisions and open flows.md`) change parts of this file:

- **Equipment:**
  - **No bottles, dumbbells or resistance bands in V1.**
  - The equipment list is: no equipment, sturdy chair, wall, table or counter, doorway, stable step, backpack.
  - Homemade weights are out too. A loaded backpack is the only added load in V1.
  - Section 2 has the new list. In sections 3 and 4, read "weights" as "a loaded backpack"; the dumbbell, bottle and band rows apply only if home kit returns in a later version.
- **"Make it harder"** (section 5.1): choices are saved as a pending request, and start only when the weekly review allows a step-up.
- **Change my plan, less time** (section 5.2): changes today's workout only.
- **Gentle doses:** at most 3 sets; fixed reps or seconds, never "max"; trainer review reported complete on 21 Nov 2026 (`Gentle dose rules (trainer review).md`).
- **Teens:** a parent or guardian consent checkbox before account data syncs; no leaderboard or community for now.
- **Moved into V1** (section 10): a community without messaging between members, trainer profiles, and a saved 1- or 2-day plan.
- **Unchanged:** quick workouts, rest days, the beginner course, daily sign-in points (117 a week), and data for a future AI (still V2).

## 1. Decisions made on 9 Nov 2026

| # | Question | Decision |
| --- | --- | --- |
| 9.1 | What does 1.0 cover? | **Replaced 11 Nov: V1 has no bottles, dumbbells or bands; see the update above.** Was: **Home kit in 1.0, gym in 1.1.** 1.0 adds dumbbells, resistance bands and makeshift weights (water bottles, a loaded backpack, a jerrycan or bucket of water) to the home plans. Full gym plans (barbell, bench, cable, machines) come in 1.1, after the trainer review. The selling point stays: training at home, with little or nothing. |
| 9.2 | How does "Make it harder" work? | **Changed 11 Nov: a pending request that starts at the next allowed step-up (section 5.1).** Was: **Harder versions after 3 weeks.** From week 4 on a step, the user can swap any exercise for the next harder version in its family (wall push-up → incline → knee → full). Sets, minutes, level and step stay the same. A "Too hard" weekly rating puts every swapped exercise back. It never skips the progression schedule (section 6). |
| 9.3 | Sleep questions, now that sleep doesn't change the plan? | **Keep them, optional, "for your history only".** They also feed the 2.0 AI data, only for people who opt in (section 9). They are the one agreed exception to "every question must change something" (section 8). |
| 9.4 | Daily sign-in points? | **1 point a day for opening the app, up to 7 a week.** The weekly maximum goes from 110 to **117**. A finished workout week (60) is still worth far more. |
| 9.5 | Under 13? | **Unchanged: no account and no plan.** Your note asked that under-13s never get equipment workouts; that's already true, because they get no plan at all. The equipment age rules below start at 13. |

## 2. The equipment question

**V1 (decided 11 Nov 2026):** one checklist in "Where and when" (`Questionnaire.md` 5.2):
- sturdy chair;
- wall;
- table or counter;
- doorway;
- stable step or stairs;
- backpack;
- "None of these", which clears the others.

There are no follow-up questions, and nothing homemade. An exercise is picked only if every item it needs is ticked; `backpack_or_bottles` needs the backpack. The fallback rule below still applies: a bodyweight version, or the no-compatible-plan state.

**Kept for a later version** (the 9 Nov design, not in V1):

| Item | Follow-up | Saved as |
| --- | --- | --- |
| Sturdy chair, table or counter, step or stairs, backpack | none | `equipment` |
| Water bottles | "How big?" 0.5 L · 1.5 L | `equipment`, `bottle_size` |
| Dumbbells | "Heaviest pair you have?" up to 5 kg · 6 to 12 kg · over 12 kg | `equipment`, `dumbbell_max` |
| Resistance bands | "Which strengths?" light · medium · heavy | `equipment`, `band_levels` |
| None of these | clears the others | `equipment: ["none"]` |
| "I can make my own weights" | shown when dumbbells aren't ticked | `makeshift_ok` |

**The rule that stops a plan the user can't do:** an exercise is picked only if every item it needs is ticked, or it lists a makeshift version the user said yes to. Every equipment exercise has a bodyweight or makeshift fallback in its family, so no slot is left empty. If the user later finds they can't use an item, "Change my plan" (section 5) rebuilds without it.

**Makeshift versions** (each needs a short "how to make it" card in the library): 1.5 L bottles filled with water (about 1.5 kg) or sand (about 2.5 kg) for light dumbbells; a backpack with books or a bag of rice for rows, squats and presses; a jerrycan or bucket with handles for carries and deadlifts; a towel for sliding and band-like pulls. Makeshift loads are never used for overhead pressing above 5 kg, because they shift and slip.

## 3. How heavy: load by level

Load is set by effort, not by a kilogram number, because people's bottles and dumbbells differ. The app shows "reps left in the tank" (RIR): how many more good reps the user could have done when they stop.

| Level | Rep range | Stop with | Plain words in the app |
| --- | --- | --- | --- |
| Gentle | 12 to 15 | 4 or more reps left | "Easy to finish, with good form all the way." |
| Moderate | 10 to 12 | 2 to 3 reps left | "The last reps take effort, but your form stays clean." |
| Challenging | 8 to 12 | 1 to 2 reps left | "Hard at the end, never to the point you can't finish a rep." |

- **Never to failure in 1.0**, at any level, for anyone.
- **Starting weight test:** in the first session with a weighted exercise, the app asks the user to try a weight for the level's rep range and answer "Too light / About right / Too heavy". It saves the answer per exercise and suggests the next weight next time.
- **Going up:** reps rise first, within the range. The weight goes up by the smallest step available (+0.5 to 1 kg, or the next band) only at a step-up (the schedule in section 6), and only when the top of the rep range felt easy.
- **Progression steps with weights:** Step 1 is the template, Step 2 adds 2 reps per set, Step 3 adds a set to the main exercises. That's the same as bodyweight, so the schedule doesn't change.

## 4. Who can use which equipment

These rules run before any other choice. Unknown or skipped answers block the riskier option; they never count as "No".

| Who | Allowed | Not allowed | Load cap |
| --- | --- | --- | --- |
| Under 13 | no plan (decision 9.5) | everything | – |
| 13 to 17 | bodyweight, bands, bottles, backpack, dumbbells | max-effort sets, training to failure, single heavy lifts, Olympic lifts; gym barbells in 1.1 only with a coach | Gentle loads for the first 4 weeks; never fewer than 8 reps a set |
| 18 to 64 | everything in the home kit | – | by level (section 3) |
| 65 to 74 | bands, bottles, light dumbbells, chair-supported moves | lying presses with free weights (floor or bench press), heavy overhead lifts, loaded jumping, loaded floor work | dumbbells up to 5 kg until a trainer clears more; 12+ reps |
| 75 and over, or anyone 65+ who fell in the last year or failed a balance check | bands and bottles, seated or holding support | free weights while standing unsupported, anything lying down with a weight, overhead pressing above shoulder height | bottles or light bands; 12 to 15 reps |
| Pregnant | section 4.1 | section 4.1 | section 4.1 |
| After birth | the same as their age group, once cleared; start Gentle with bands and bottles for the first 4 weeks | anything until clearance is recorded | Gentle for the first 4 weeks after clearance |
| Injury or pain area | as the area rules in `Plan engine.md` allow | any weighted exercise loading the area | – |

Your example fits these rules: an 80-year-old never gets a bench press. It's a gym move (1.1), and lying presses with free weights are blocked from 65.

### 4.1 Pregnancy with equipment

The app picks one of two pregnancy load levels. Both need no complication, and the same warning signs stop every session.

| Level | Who | What's allowed |
| --- | --- | --- |
| P1, light | Inactive or lightly active before pregnancy, or anyone in the third trimester | Bands and bottles only; 12 to 15 reps with 4+ left; seated or standing; the talk test (able to hold a conversation) |
| P2, moderate | Regular strength training before pregnancy, first or second trimester | Also light dumbbells, using exercises they already know; 10 to 15 reps with 3+ left |

For both levels:
- no lying on the back after the first trimester;
- no breath-holding or straining (exhale on the effort);
- no fall-risk or one-leg loaded moves;
- no heavy overhead lifts;
- stop and seek help on any warning sign;
- the load comes down as the bump grows, never up.

The levels follow the Canadian 2019 pregnancy guideline and ACOG, and need a reviewer's sign-off. Sources are in `Sources/Research and data sources.md`.

## 5. New features in 1.0

### 5.1 "Make it harder" (decision 9.2, changed 11 Nov 2026: progression rule B)

- **When:** from week 4 on a step, once beginner lessons 1 and 3 are read. Never for pregnancy or the 65+ family, unless an approved allowlist covers it.
- **What it does:** the user picks exercises that have a harder version they're allowed. The harder version must pass every filter and be approved by your trainer. The choice is saved as a **pending request**: today's plan doesn't change.
- **When it starts:** only when the weekly review allows a step-up: week 5 or later, after 2 "Too easy" or 3 "Just right". That step-up **is** the harder version; it's never stacked with an extra step, level or dose increase.
- **"Too hard" wins:** 2 "Too hard" ratings still move the plan down a step first.
- **Backend:** `POST /me/plan/harder` saves the pending request; the weekly review activates it. Keep the button off until saving, activating and the tests exist.

### 5.2 "Change my plan" (structured, no free text)

In My plan. The user picks a reason, and each reason maps to a rule, so the change is predictable and needs no AI:

| Reason | What the app does |
| --- | --- |
| I can't do this exercise | Swap it for the next easier version in its family, or another reviewed move for the same muscles |
| I don't have this item | Untick the item and rebuild the plan |
| Not enough time | Shorten **today's** workout only (decided 11 Nov 2026). To change the minutes for good, edit "Where and when" in the profile |
| It's too noisy or I don't have the space | Turn on quiet or small space; rebuild |
| The whole plan is too hard | Offer "Go lighter" this week and count it as a "Too hard" weekly rating |
| Something hurts | Open the check-in pain flow |
| Start again from my answers | The existing "Start my plan over" (level resets, after confirming) |

Free-text comments ("tell us why") and an AI-tailored new plan are **2.0, premium** (section 10). Free text about health is never stored in 1.0.

### 5.3 Quick workout (a day or two)

For people who just want something to do today, or anyone outside their plan:
- Asks how many minutes (10, 20 or 30), where (place), which items, an optional focus area, and a level. The level defaults to the user's own; guests pick one.
- Builds one session from the same library with the same safety filters, plus a second different one if asked.
- **Doesn't change** the plan, the level or the progression, and **earns no points**, because extra sessions never do.
- For guests, it's a way to try the app before onboarding.

### 5.4 Rest days

- **Rest days are for recovery:** an easy walk of 10 to 20 minutes at a pace where you can talk in full sentences, or 5 to 10 minutes of gentle mobility.
- **No jogging, intervals or strength work on a rest day** at Gentle and Moderate.
- **If the legs feel shaky or sore,** walk less, or rest completely.
- **Points:** rest-day walks earn the usual movement points (3 each, up to 3 a week).
- **Lesson:** a short one on rest days. Example story: "You jogged 5 × 1 minute on a rest day and your legs are shaking: that was a training session, not rest."

### 5.5 Beginner course

A short "Start here" module in Lessons, offered in week 1 (lessons L26 to L29, plus L05, in `Exercise library/Lessons outline.md`):
1. Slow and steady wins: why your plan waits 4 weeks before it gets harder.
2. Progress takes time: what feels easier first, and why changes in how you look are slow (no dates or promises).
3. Form before more: why the harder version comes after good form.
4. Sore or hurt? How to tell, and what the app does with each.
5. Rest days are training too.

**Decision-model link:** the first "Make it harder" unlock also needs lessons 1 and 3 read (they take about 6 minutes). The progression schedule already blocks step-ups before week 5 whatever the ratings say, which is the "minimum number of weeks" you asked for.

### 5.6 Daily sign-in

1 point the first time the app is opened each local day, up to 7 a week (decision 9.4). It's counted on the server and can't be repeated by reopening the app.

## 6. Progression stays the same

The weekly rules from 8 Nov apply to equipment plans unchanged:
- hold each step for 3 regular weeks, with an easier week 4;
- a step-up can start from week 5 at the earliest, after 2 "Too easy" or 3 "Just right" ratings;
- 2 "Too hard" ratings drop a step at any time.

"Make it harder" and heavier weights both fit inside this schedule and never skip it.

## 7. The library, expanded

**Goal:** every exercise a home user could meet, documented properly. Gym exercises come in 1.1. `Exercise library/Library expansion candidates.md` lists the shortlist: 316 home candidates (bodyweight, dumbbells, bands, Russian twist included) and 335 gym ones, from the public-domain free-exercise-db. A trainer picks which go in.

**New fields for every exercise** (add to `Library fields.md` and `Writing brief.md`):

| Field | What it holds |
| --- | --- |
| `variations` | The family ladder, easiest to hardest. Push-up family: wall → incline → knee → full → wide → close-grip (diamond) → decline → pike. "Military push-up" is a strict push-up with elbows tucked. |
| `form_steps` | Numbered steps to do it right |
| `do` and `dont` | What to do, and the common mistakes that cause injury |
| `muscles_plain` | Main and helper muscles in plain words, matching the 14 body areas |
| `benefits` | What it does for the body |
| `overdoing` | What happens if it's overdone: for example joint pain, strain, or soreness that lasts more than 3 days |
| `load_guide` | For weighted moves: reps and reps-left by level (section 3) |
| `makeshift` | For equipment moves: the homemade version, if safe |
| `equipment_page` | Link to an equipment page: what the item looks like, sizes, how to choose, a makeshift version, safety |
| `animation` | The animation file (section 11) |

## 8. Every question must change something

Your rule, checked against the questionnaire. Each answer must change the plan, a filter, a dose, a message or a reminder. Otherwise it goes.

| Question | What it changes |
| --- | --- |
| Name or nickname | Greeting and leaderboard nickname |
| Date of birth, gender | Age band, family, teen, 65+ and pregnancy routing |
| Health check, pregnancy, after birth, fall | Safety gate, filters and load caps (section 4) |
| Activity, stairs, experience, intensity, quit reasons | Starting level and quit-reason rules |
| Goals and focus area | Goal focus and aerobic ramp (`Plan engine.md` section 6) |
| Where, equipment, quiet | Filters, makeshift options, quiet plan |
| Days, minutes | Template and trimming |
| Preferred time | Reminder time |
| Mostly sitting | Daily movement breaks |
| **Sleep hours and quality** | **Nothing in the plan: the agreed exception (decision 9.3)**, labelled "for your history only" |
| Check-in: energy, body, area, soreness | Today's session (`Plan engine.md` section 8) |
| Check-in: sleep | History only (same exception) |
| Weekly review rating | Progression counts |
| Monthly "Has anything changed?" | Re-runs the affected part |
| Quizzes | Points and lesson completion; a failed quiz offers the lesson again |

## 9. Data for a future AI (2.0)

- A **separate, optional consent**, "Help improve the app", off by default and asked after the first week. It's not tied to health-answer sync.
- **Stored for those who agree, de-identified:**
  - age band (not date of birth), level, plan template and changes;
  - sessions done, weekly ratings, and check-in flags (never free text);
  - which swaps and "Change my plan" reasons were used.
- **Health answers** are included only if health sync is also on.
- **Withdrawing** stops collection and deletes the de-identified records within 30 days.
- This needs the NDPA legal review before launch, like teen accounts.

## 10. Later releases

**1.1: gym plans**
- Barbell, bench, cable and machine exercises from the shortlist, with gym templates (the same 3 levels and schedule).
- Gym age rules: under 18 only with a coach; 65+ prefer machines (the NSCA's advice for frail or new older lifters); no free-weight lying presses from 75.

**Moved into V1 on 11 Nov 2026** (high-level scope; details still to write):
- **Community:**
  - share progress, react, comment, report and block;
  - no messaging between members;
  - admin moderation;
  - off for teens until the legal review.
- **Trainer profiles:**
  - trainers submit a profile and credentials, and an admin approves them;
  - trainers see only what a user chooses to share;
  - they can't change generated plans directly.
- **A saved 1- or 2-day weekly plan,** tracked like any planned workout.

V1 is free. The premium ideas below wait for V2.

**2.0: premium features**

| Feature | What it is |
| --- | --- |
| AI personalisation | A new plan tailored from the user's comments and history, using the opted-in data (section 9) |
| Instructors | Verified trainers anywhere in Nigeria coach users through the app, with or without equipment. Under consideration. |
| Friends and community | Add friends, chat, see profiles and plans the owner made visible, and posts. Needs moderation, reporting, and teen safety rules: teens can't be messaged by adults they haven't added, and teens see teens-only spaces. |

**Free and premium:** everything in 1.0 is free.

## 11. Animations instead of photos

- **Best for accuracy: 3D animation.** Rig a character with Mixamo (free, Adobe), animate or adjust each exercise in Blender (free), and export short loops (MP4, or WebM for low data).
  - Mixamo has some exercise clips, but most of our moves will need hand animation.
  - This takes more time, but the form is exactly what the trainer approves.
- **Fastest: AI video.** Kling has the biggest free daily allowance (about 66 credits a day, about 5-second clips, watermarked, non-commercial on the free plan). Hailuo, PixVerse and Google Veo (through Flow) also have free tiers.
  - AI video often gets exercise form subtly wrong: knees caving in, a back that rounds. Every clip needs the trainer's check.
  - Free tiers usually can't be used commercially, so a paid plan is needed before launch.
- **Avoid** copying GIFs from exercise sites or ExerciseDB without a paid licence. Their terms forbid storing the files, and they can revoke use when a subscription ends.

## 12. Testing the model with data

- **What tests the plan engine:** a rule-based model is tested with test people and the written rules, not with a big workout dataset. `Decision Model/model_test_report.py` does this for 400 people. Its report (`Decision Model/Reports/Model test report.md`) shows the plans are personal (294 different weeks for 385 people), Gentle stays gentle, and the rules work. It also found 3 bugs.
- **What adds confidence:** a trainer writes 10 to 20 reference plans for typical people (a shy student, a busy mother, a 70-year-old with a bad knee), and we compare. Plans another AI generates aren't a good reference: they're unchecked and often too hard.
- **Datasets:** only exercise lists help, for the library, not for testing the rules. The links are in `Sources/Research and data sources.md`.
- **Social-media videos:** I can't watch TikTok videos, and influencer workouts aren't checked sources. A trainer's review and the published guidelines are the reference.
