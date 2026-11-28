# Design Decisions

Workout App 1.0 · Settled 7 Nov 2026 · Draft for trainer and physiotherapist review

This decision log records the accepted choices and later clarifications. The latest-clarifications section at the top takes precedence over any older wording below. Section 9 lists affected specs; section 11 records the audit rules.

| # | Decision | In one line |
| --- | --- | --- |
| 1 | Under-18 users | Any level is allowed. Max-effort sets, training to failure, and heavy loads are not. |
| 2 | Pregnancy | Personalized, not gentle by default. Fall-risk moves are removed, and so are back-lying exercises after the first trimester. |
| 3 | After birth | Every post-birth user waits for a doctor's or midwife's clearance, then gets a personalized gradual plan. A C-section adds no separate automatic exercise restriction until a qualified reviewer defines one. |
| 4 | Low energy | The app offers a "go lighter today" button. The user decides. |
| 5 | Sleep and sitting | Sitting leads to daily movement breaks. Sleep is personal tracking only and never changes the routine or progression. |
| 6 | Progression | Step-based progression: 3 regular weeks, easier week 4, and a scheduled step-up no earlier than week 5 when feedback qualifies. |
| 7 | Sleep in the check-in | One tap a day for quality, and usual hours in the weekly review. |

## Decisions of 12 Nov 2026

- **Community:**
  - **Where:** in Me, next to Leaderboard.
  - **Posts:** a progress card and up to 280 characters. No photos or videos in V1.
  - **Who sees them:** everyone in the community, with a "My group" filter (the leaderboard group).
  - **Rules:** adults only for now, and no points for posting.
  - The proposed rules, moderation, data and API, for your review and the legal review: `Community (12 Nov 2026).md`.
- **Equipment:** Wall and Doorway start ticked on Where and when, with a hint to untick them. "None of these" clears every tick. The plan uses a wall or doorway only when ticked.

## Decisions of 11 Nov 2026 — these override everything below

The full record is `Decisions and pre-build (11 Nov 2026)/Product decisions and open flows.md`. In short:

- **Technology and cost:** React Native app, Python/FastAPI backend, PostgreSQL. V1 is free, with no payments. AI waits for V2; V1 decisions stay rule-based.
- **Equipment (replaces the 9 Nov "home kit"):** offer no equipment, sturdy chair, wall, table or counter, doorway, stable step and backpack. **No bottles, dumbbells or resistance bands in V1.** Exercises tagged `backpack_or_bottles` need a backpack.
- **Teens (13 to 17):** a parent or guardian consent **checkbox** before account data syncs. Legal review must confirm it's enough. No leaderboard or community for teens until that review.
- **Under 13:** not allowed; onboarding stops with no account or child profile.
- **Leaderboard:** opt-in, nickname only, no age, gender, health answers or location shown. A global board plus an optional country board the user picks; no GPS. **Decided 11 Nov:** there are also automatic weekly groups of up to 30 people who joined around the same time. These are the default tab; there are no invite teams. Every board resets on Monday at 00:00 Nigeria time (Africa/Lagos, WAT) for everyone.
- **"Make it harder":** choices are saved as a pending request. They start only when the weekly review allows a step-up, and never stack with another increase.
- **Gentle doses:** at most 3 sets per exercise; fixed reps or seconds, never "max" or to failure. The starting ranges and caps wait for your trainer (`Gentle dose rules (trainer review).md`).
- **Exercises:** all 58 are marked approved, from your report of your trainer's review (8 to 10 Nov). This covers the exercise library only, not the whole app.
- **Pregnancy, after birth, 65+:** routes stay in V1, but plans come only from allowlists your trainer has approved; otherwise the safety or clearance flow. **Decided 11 Nov:** "prefer not to say", or no answer, to the pregnancy question keeps the personal plan locked; the library and lessons stay open. A declined answer is never a No. (The v12 code already does this.)
- **Change my plan:**
  - missing equipment: swap or rebuild;
  - too hard or too easy: the weekly review rules;
  - less time: today only;
  - pain: the safety flow;
  - space or preferences: rebuild future sessions;
  - "Other": changes nothing on its own.
- **New for V1:**
  - a saved 1- or 2-day weekly plan (1-day plans designed 12 Nov: `Plan templates/1-day plans (proposal, 12 Nov 2026).md`);
  - offline resume and sync without duplicate points;
  - a community (share progress, react, comment, report, block; no messaging between members; designed 12 Nov, see above);
  - trainer profiles approved by admins;
  - in-app data export and account deletion.
- **No compatible plan:** offer an approved option only if it passes every filter; otherwise say so, and let the user change answers or stop. Never improvise.

## Latest clarifications (8 Nov 2026) — these override conflicting older wording below

- **Ages and accounts:** collect full date of birth for exact age bands. Under 13 cannot create an account or receive a personalized plan. Ages 13–17 can create accounts without a parent-consent gate in the product flow; they use teen exercise rules and 2–5 training days are allowed. Legal review is still required before launch.
- **Pregnancy routing:** do not show pregnancy questions to users who select Male. Show them for Female or Prefer not to say. If Prefer not to say is selected on the pregnancy question, treat it as No and let the user update it later. **[Superseded, decided 11 Nov]** "Prefer not to say" (or no answer) keeps the plan locked, and the library and lessons stay open. That matches "skipped answers are not No".
- **Required safety answers and data:** users must answer safety questions to receive a personalized plan; skipped answers are not No. Answers filter locally. A separate opt-in controls server sync of health answers. Declining health sync still allows non-health account sync; no personalized plan is offered when required safety answers are missing. Users may view their own history; admins see aggregates only.
- **Sleep:** keep sleep in the user's personal history (and aggregate-only reporting if synced with consent). Sleep never changes today's routine, plan level, or progression.
- **Daily check-in:** energy 1–2 offers an optional “Go lighter today” choice; it changes today's session only. Selecting it is not a weekly “Too hard” rating and does not count toward progression. Unwell suggests rest. Safety/body-area filters are applied before any low-energy adjustment.
- **Progression:** hold each step for 3 regular weeks; week 4 is easier with no increase; a qualified step-up begins no earlier than week 5. Two Too-easy ratings qualify for a scheduled step-up; two Too-hard ratings qualify for a one-step reduction; three Just-right ratings qualify for a scheduled step-up. Counts accumulate within the current step; Just right does not erase Too-easy/Too-hard counts. Too hard takes priority if directions conflict. Reset counts after a step change. Just right alone does not change the plan.
- **Points:** a completed planned week earns 60 workout points distributed by scheduled days; no completion bonus. Quiz points are limited to the first pass on each unique quiz and at most 3 point-earning passes per week; retries remain unlimited. Maximum is 110 points per week under the current table in `Backend and database.md`. **Updated 9 Nov 2026:** a daily sign-in adds 1 point a day, up to 7, so the maximum is now 117.
- **9 Nov 2026 decisions** (the equipment and "Make it harder" parts were replaced on 11 Nov; see the top of this file): home kit (dumbbells, bands, makeshift weights) in 1.0 and gym plans in 1.1; "Make it harder" swaps to harder versions from week 4 on a step; sleep questions stay as optional history (and 2.0 data with consent); daily sign-in points; under 13 stays blocked. Details and the equipment age, pregnancy and load rules are in `Home equipment and new features (9 Nov 2026).md`.
- **Goal and stamina rules:** goal focus is now in `Plan engine.md`, section 6. The proposed 5-minute weekly aerobic increment remains provisional and requires professional review; it is not an implemented app behavior.
- **Age 65+ exercise opt-in:** the requested eligibility checks are explicit request, Yes to both ability checks, and No to a fall in the last year. The exact exercise tags that may become eligible are not defined; the picker keeps the 65+ family and does not broaden eligibility until a qualified reviewer approves the tag allowlist. The opt-in must not change level or progression.
- **Equipment checklist:** separate checkboxes for sturdy chair, table/counter, step/stairs, backpack, water bottles, dumbbells, and resistance bands. “None of these” is exclusive; dumbbells and bands are distinct, not interchangeable. Only checked equipment may be used by the plan; wall and doorway are assumed. **[Superseded 11 Nov]** Wall and doorway are choices on the list now, used only when ticked (in the code since 12 Nov).
- **No equipment quit reason:** the equipment checklist remains the source for exercise filtering. Show reassurance that the plan uses bodyweight and only checked equipment; do not alter level or require a purchase.
- **Lost motivation quit reason:** show “Why this plan” first and offer reminders, but do not enable reminders unless the user explicitly grants notification permission.
- **Boring quit reason:** rotate among equivalent, reviewed exercises while preserving safety filters, coverage, time, equipment, dose, and level; add no volume or days.
- **After-birth gate clarification:** 12 months ends postpartum-specific exercise filters, not an uncleared personalized-plan gate. Keep the plan blocked until clearance is explicitly recorded; do not auto-unlock at 12 months.
- **Focus-area wording:** prefer eligible exercises within an existing accessory slot; do not promise a larger main block or add volume/time.
- **Open safety definitions:** the exact exercise-tag changes allowed by the 65+ opt-in and the pregnancy-question routing need qualified review before implementation.

## 1. Under-18 users (13 to 17)

- Teens can reach any level, including Challenging. This replaces the "under 18 starts no higher than Moderate" cap in the plan engine.
- **Not allowed:** training to failure, max-effort sets, and heavy loads (for example an overloaded backpack). Every set carries the "stop 2 reps before failure" cue.
- **Why:** WHO asks young people for vigorous activity and muscle- and bone-strengthening work on at least 3 days a week. A Moderate cap works against that.
- Accounts are allowed for ages 13–17 without a parent-consent gate in the product flow; legal review remains required.

A 2-day plan remains available to teens; do not impose a 3-day minimum. Explain that the plan does not meet the WHO 3-day strengthening frequency on its own.

## 2. Pregnancy

**Principle: pregnancy is not a fitness limitation by default.** The plan is personalized on trimester, exercise history, current fitness, goals, physical condition, and any medical restrictions.

**Extra questions** (shown when she answers yes to pregnancy in Part A):

1. What's your due date? If she doesn't know it, she enters weeks pregnant. The app works out the trimester and updates it as the weeks pass, so the answer never goes stale.
2. Before pregnancy, how did you exercise? None, light or now and then, regular cardio, regular strength training, or both.
3. Has a doctor or midwife told you to limit exercise, or do you have a pregnancy complication? Yes or no. Help text gives examples, but only the yes/no flag is saved, following the privacy rule.

Her goal and current fitness come from the normal Part B questions.

**How the plan is built**

| Situation | What the app does |
| --- | --- |
| Complication or restriction = yes | No plan yet. The library and lessons stay open, with advice to talk to her doctor or midwife. The plan unlocks when she confirms they have cleared her. |
| Regular exercise before pregnancy | She keeps her usual level and type, including strength training, adjusted by the rules below. WHO says women active before pregnancy can continue. |
| Little or no exercise before | She starts Gentle and builds up gradually, as WHO advises. |
| Any trimester | Exercises with significant fall risk (high balance demand, jumping, fast direction changes), contact, or abdominal impact are removed. |
| After the first trimester | No prolonged exercises lying flat on the back, and none lying face down on the belly (added 7 Nov 2026 after the plan picker test gave a pregnant user Superman holds). They are swapped for side-lying, inclined, seated, or standing versions, using the exercise's `position` tag. |
| Every session | A hydration and overheating cue. No training in heavy heat or humidity, and outdoor sessions are steered to cooler times. |

**Daily check-in:** for pregnant users, the "something else feels wrong" option lists pregnancy warning signs. Any of them means stop and contact her doctor or midwife. Draft list, following ACOG: vaginal bleeding, fluid leaking, regular painful contractions, dizziness or feeling faint, chest pain, headache, calf pain or swelling, breathlessness before starting, and muscle weakness that affects balance. WHO says women should be told these signs but doesn't list them, so the reviewer must confirm the list.

**Lessons:** pelvic floor training can be done daily (WHO), so it gets a lesson and an optional short daily routine.

## 3. After birth (within 12 months)

**Extra questions:** weeks since the birth, whether it was a C-section, and clearance. Postpartum-specific exercise filters end at 12 months. If clearance has not been confirmed, the personalized-plan gate remains until it is explicitly recorded; do not auto-unlock at 12 months. The C-section answer is saved as context; it does not add a separate automatic exercise restriction under the current rule.

- **Clearance first.** The plan waits until she confirms a doctor or midwife has cleared her, usually at the postnatal check. The library and lessons stay open.
- **Then personalize** the same way as in pregnancy, from her exercise history and current fitness, building up gradually.
- **Core and pelvic floor lessons**, with the optional daily pelvic floor routine.

Note: WHO asks for a health-care provider's input specifically after a C-section. The app's clearance gate for every birth is a stricter product choice and still needs reviewer confirmation. Any additional C-section-specific exercise guidance and the after-birth warning signs for the check-in must be defined by a qualified reviewer before launch.

## 4. Low energy (1 or 2 out of 5)

- The check-in still never changes the plan by itself.
- On low energy it offers a **"go lighter today"** button with fewer sets and easier versions of the same exercises. The user decides.
- The app records whether they took it.

This replaces rule 4 in the check-in spec ("Energy is logged only") and gives the "one-third cut" in section 9 a purpose: it becomes the size of the lighter option, for the reviewer to set.

## 5. Sleep and sitting

**Sleep**

- Sleep hours and quality are recorded for the user's personal history and, if synced with consent, aggregate-only reporting.
- Sleep never changes today's workout, routine, level, or progression. Do not use a poor-sleep pattern to hold or alter a step.


**Sitting**

- Mostly sitting means short movement breaks, mobility exercises, and light daily activity **every day, rest days included**, with optional reminders at times the user picks.
- WHO says replacing sitting time with activity of any intensity, even light, brings health benefits.

**Keeping habits current:** a "My habits" page the user can edit any time, plus a monthly "Has anything changed?" prompt covering sleep, work pattern, and schedule. Sleep changes personal history only; plan-affecting answers may rebuild the plan, and health changes re-run the safety check.

## 6. Progression: reviewed steps

A level is Gentle, Moderate, or Challenging; each level has Steps 1–3. Hold a step for three regular weeks. Week 4 is easier (one set fewer, never below one) and has no increase. The next step can begin in week 5 only if the user's feedback qualifies. “Make it harder” cannot bypass the schedule or feedback thresholds.

Feedback counts accumulate separately within the current step and do not need to be consecutive. Just right does not erase Too-easy or Too-hard counts.

- **Too easy:** two ratings qualify for one scheduled step-up.
- **Too hard:** two ratings qualify for one-step reduction at the next review. If an up-step and down-step are pending, Too hard takes priority.
- **Just right:** three ratings qualify for a scheduled step-up; one or two do not change the plan.
- Reset all three counts after any step change. Just right by itself never increases or decreases the plan.
- At Challenging Step 3, do not add unreviewed time, days, or difficulty. At Gentle Step 1, offer a shorter/easier session rather than dropping below the minimum.
- Sleep does not affect progression. The daily check-in affects today only.

## 7. Sleep and daily check-in

The daily check-in asks energy and body status; sleep can be recorded as personal tracking. Sleep does not affect a workout, routine, or progression. Low energy (1–2) offers “Go lighter today” (fewer sets/easier versions), which the user may accept or decline. Safety and body-area filters run first. See `Plan engine.md`, section 8, and the updated check-in spec for full behavior.

## 8. Question audit: what every question changes

| Question | What it changes |
| --- | --- |
| **Part A** | |
| Age | Age-band rules (13 to 17, 18 to 64, 65+) |
| Gender | Pregnancy question shown only to Female or Prefer not to say; not Male |
| Pregnant, or gave birth in the last 12 months | Pregnancy or after-birth rules (sections 2 and 3) |
| Chest pain, dizziness or fainting, heart or blood pressure, doctor-advised limits | Red flag: no plan, library and lessons open |
| Other ongoing condition or medication | Gentler start and a caution note |
| Joint or muscle problem, and where | Removes exercises that load that area |
| Sick today | Suggest rest; count as a check-in rest day |
| Fall in the last year (65+) | Supported versions and balance work every session |
| **Part B** | |
| Goal and focus area | Preference among already-eligible exercises; stamina ramp remains provisional |
| Activity level, stairs check, starting intensity | Starting level |
| Tried working out before | Starting level, and shows the quit-reasons question |
| Quit reasons | Too hard/too easy affect the initial level only; no time: 10-minute sessions; embarrassed: indoor/quiet; no equipment: reassurance only, while checkboxes filter equipment; lost motivation: show “Why this plan” first and offer reminders with permission; boring uses equivalent exercise rotation; sore/hurt is historical context only and causes no automatic level, progression, or stretching change |
| Where, equipment, quiet | Exercise filters and household substitutes |
| Days and minutes | Template choice |
| Preferred time | Reminder times |
| Mostly sitting | Daily movement breaks and mobility, rest days included |
| Usual sleep (hours and quality) | User's personal history only; does not change workouts or progression |
| Floor check, one-leg check | Floor and balance filters (age and ability rules) |
| **Pregnancy and after-birth follow-ups** | Sections 2 and 3 |

Every question now changes something.

## 9. What changes in the spec

| Where | Change |
| --- | --- |
| Check-in spec, section 1 (Principles) | Check-in adjustments affect today only. Low energy offers optional "Go lighter today"; body-area and safety filters come first. Sleep never changes routine or progression. |
| Check-in spec, section 2 (Check-in screen) | Keep sleep as personal tracking only; add pregnancy warning signs for relevant users to "something else feels wrong". |
| Check-in spec, section 4, rule 4 | Energy 1 or 2: offer "go lighter today". |
| Check-in spec, section 9 | Do not impose a fixed one-third cut; “Go lighter” uses fewer sets and/or easier versions, with exact dose reviewed by a trainer. |
| Check-in spec, section 10 (Weekly review) | Replace with section 6 here, and add the usual-hours question. |
| Questionnaire, Part A | Add the pregnancy and after-birth follow-up questions. |
| Questionnaire, Part B | Sleep question gains quality. Sitting question gains its effect. |
| Plan engine rules | Remove the under-18 Moderate cap. Add the teen limits, pregnancy, after-birth, and progression rules. |
| Settings | Add the "My habits" page and the monthly prompt. |

## 10. For the trainer and physiotherapist review

- The size of the "go lighter" option.
- The pregnancy warning-sign list, and the after-birth warning signs.
- Clearance after every birth, which is stricter than WHO.

Legal review remains required for the product's age, date-of-birth, health-data, and teen-account choices. The product flow has no parent-consent gate for ages 13–17; this does not assert legal compliance.

## 11. Rules accepted from the audit (7 Nov 2026)

All 12 recommendations from the 7 Nov audit were accepted. They're the table below (the audit itself is in the Git history).

| # | Situation | Rule | Where it goes |
| --- | --- | --- | --- |
| 1 | A missed session | Move it to the next rest day. Never two sessions in one day. If the week runs out, skip it with no catch-up. | Plan engine |
| 2 | What a "step up" is | Within a level: step 1 is the template; step 2 adds 2 reps or 10 seconds per set; step 3 adds a set to the main exercises. After step 3, the weekly review can move the level. Easier week (every 4th): one set fewer per exercise, never below 1. | Plan engine, with section 6 |
| 3 | Pain during a workout | A "Something hurts" button on the workout screen asks where, skips today's remaining exercises that load that area, and carries over to the next check-in | Workout screen, check-in spec |
| 4 | Sick on a later day | "I'm unwell (fever, flu)" in the check-in suggests rest and counts as a check-in rest day | Check-in spec, section 2 |
| 5 | Red-flag users | A "My doctor has cleared me" button unlocks the plan, starting at Gentle | Questionnaire, Part A |
| 6 | Pregnancy ends | From the due date, ask "Has your baby arrived?"; yes switches to the after-birth rules (section 3) | Pregnancy rules |
| 7 | Turning 18 or 65 | Store full date of birth privately and calculate exact transitions. At 18 the teen limits lift. At 65, ask "Switch to the 65+ plans or keep yours?"; keeping is fine while weekly reviews say just right or too easy. | Questionnaire, Part A; plan engine |
| 8 | Teens and "max" sets | Under 18, "max" sets become fixed reps (Gentle 8, Moderate 12, Challenging 15) | Plan engine, with section 1 |
| 9 | Pike push-up in pregnancy | Left out of pregnancy plans in every trimester until the reviewer approves it (tag `head_below_hips`) | Done in the library filters |
| 10 | The equipment question | A checklist: sturdy chair (no wheels), table or counter, step or stairs, backpack, water bottles, dumbbells, resistance bands, or "none of these"; the two added items are separate options and "none" is exclusive | Questionnaire, Part B |
| 11 | Injury areas at sign-up | The same 14-area body picker as the check-in | Questionnaire, Part A |
| 12 | Health changes after sign-up | The monthly "Has anything changed?" also asks about new injuries and health changes, and re-runs the safety questions when needed | Settings, with section 5 |

For rule 8, the fixed rep counts match the checker's estimate of a "max" set at each level; the reviewer should confirm them.

## 12. Session length and 5-day plans (built 7 Nov 2026)

**Fitting the user's minutes.** No session is ever longer than the answer to "How long per session?". When a session runs over, the app cuts in this order, rechecking after each cut and starting from the end of the session, since the first exercise is the main one:

1. Sets above 2, down to 2
2. Cardio, down to half its planned time (never under 5 minutes)
3. Sets, down to 1
4. An exercise the weekly muscle-group check doesn't need
5. Cardio, down to 3 minutes
6. Shorter sets: 2 fewer reps, or 5 seconds off a hold (never under 6 reps or 15 seconds)

Balance exercises are reduced but never dropped. At 10 minutes the session runs as a **circuit**: one pass through every exercise is a round, with 15 seconds between exercises, 30 seconds between rounds, and a 1-minute warm-up and cool-down. Tested on all 24 plans at 10, 20, 30, and 45 minutes: every session fits and all 9 muscle groups stay on 2+ days.

**5-day users.** They get the 4-day plan plus a lighter Wednesday: walk and core (standard) or walk and balance (65+). Weekly cardio rises to 21–50 minutes.

**Days follow the user's answer at every level (decided 7 Nov 2026).** A Gentle user who picks 4 or 5 days gets 4 or 5 days. This replaces the earlier plan-engine guide of "Gentle: 2 to 3 days". Gentle sessions are short (11 to 19 minutes), the fifth day is light, and the first plan follows the user's own answers.

## 13. App structure (7 Nov 2026)

Five bottom tabs: **Today** (check-in, today's session, rest-day walk), **My plan** (the week, why this plan, make it harder), **Library** (search and exercise pages), **Lessons** (modules, lessons, quizzes), and **Me** (profile, reminders, history, privacy). See `Flowcharts.md`, chart 1.

**Profile** (added 7 Nov 2026): in the Me tab, users view and edit their name, photo, and every questionnaire answer. It replaces the separate "My habits" page. Edit rules, accepted 7 Nov 2026 (`Flowcharts.md`, chart 8):

| What's edited | What happens |
| --- | --- |
| Name or photo | Saved; nothing else changes |
| Birth year or gender | The age band and pregnancy question are re-checked; the plan rebuilds if affected |
| Health answers | The safety check re-runs; a new red flag pauses the plan |
| Goal, where and when, habits | The plan rebuilds; level and progress are kept |
| Starting-point answers | Saved; the level stays where the weekly review put it |
| "Start my plan over" (with confirmation) | Rebuilds from all answers, level included; progress resets |

The library can be searched and filtered by body area, equipment, level, and space. After each lesson quiz, the app shows why each answer is right and lets the user try again (chart 7).

**Points and leaderboard:** parked on 7 Nov 2026, then agreed on 8 Nov 2026 (section 15). The approved points rules are in `Backend and database.md`, section 8.

## 14. Design basics (7 Nov 2026)

| Choice | Decision |
| --- | --- |
| App name | A placeholder ("Workout App") until you choose one |
| Look and feel | Calm and encouraging: soft colours, rounded shapes, friendly wording |
| Screen size | Phone first, plus a laptop layout: a side menu instead of bottom tabs, and two columns where they help |
| Dark mode | An Appearance setting in the profile: Light, Dark, or Match my phone (the default). Kept on 7 Nov 2026 even though Apple advises against app-only appearance settings, because laptops and many older Android phones have no system dark mode. Dark colours are designed with the light ones at the look-and-feel stage |
| From the references (7 Nov 2026) | A rest state on the workout screen; "Why we ask" lines and save-as-you-go in onboarding; a "Building your plan" moment; reminders that say how to turn them off and never re-ask after "Not now"; an "Install app" entry in the laptop menu. See `Design references.md` |
| Order | Wireframes (layout only, grey boxes), then reference designs gathered online for patterns, then the look and feel |
| Colours (decided 8 Nov 2026) | **Direction A, Fresh green**: green for health and growth, gold for points, red only for stops. Light and dark sets pass WCAG AA (body text AAA). All tokens, type and CSS are in `Look and feel.md` |
| Type (8 Nov 2026) | Inter only (400, 500, 600), self-hosted for offline use and low data; body 16px, nothing under 12px; tabular numbers for timers |

## 15. Accounts, backend, admin, leaderboard, and privacy (8 Nov 2026)

You asked for all of these on 8 Nov 2026. The full plan is in `Backend and database.md`, and the flows are in `Flowcharts.md`, charts 9 to 12.

| Topic | Decision |
| --- | --- |
| Why accounts | So the laptop shows the same plan as the phone, so the leaderboard knows who is who, and so a lost phone doesn't lose the plan and history |
| When | **Try first, save later.** Onboarding and the first plan work without an account and are saved on the device. After the plan is ready, the app offers "Save your plan". Non-health data can sync when an account is made; health answers sync only with separate opt-in consent. |
| Sign-in | **Google**, or **email and password**. Email codes (6 digits) verify the email address and reset a forgotten password. No SMS codes, because every message costs money |
| Getting back in | Forgot password: a code by email, then a new password. Lost the email or Google account: a backup email set in Account, or a recovery request that a Support person checks by hand |
| Under 13 | Can't use the app (onboarding stops) |
| 13 to 17 | Can create an account without a parent-consent gate in the product flow; teen exercise rules and teen-only leaderboard groups apply. Legal review is required before launch. |
| Health answers | Used locally for safety filters; server sync is a separate opt-in. If synced, store choices/flags only, never free text. Users can see their own history; staff cannot see row-level health answers and dashboards show aggregates only. |
| Backend | **Your own backend**, with a database. It serves the library and lessons, which staff upload through an admin site. Recommended stack: TypeScript and PostgreSQL (reasons in `Backend and database.md`) |
| Admin rights | **Super admin** (you, plus one backup you trust) grants roles: admin, content editor, content reviewer, moderator, support, communications, viewer. The super admin can also make **custom roles** by ticking permissions. Each staff member sees only the pages and buttons their permissions allow, and has a **My admin profile** page listing their details and rights. Every staff action is logged. **Trainer** is set up now for version 2.0 |
| Admin site (decided 8 Nov 2026) | Each section has an overview: People, Training, Leaderboard, Exercises, Lessons. The whole app has an Overview page. Plus media, a feedback and safety inbox, announcements, settings and switches, system health, team and roles. Dashboards show totals only, and hide any group under 10 people |
| Build approach (decided 8 Nov 2026) | Your own API, plus an admin toolkit (Refine or React Admin) for the tables and forms. One repository holding the app, the admin site, the API and the shared plan engine. Content and the admin editor come first |
| Leaderboard | Opt-in, needs an account. Members see their **weekly group** (up to 30 people), their **state**, and **everyone** (top 50 plus their own rank). Admin also sees leaders per state and top 10 in Nigeria and the world, for week, month and all time. Teens are ranked only with teens. Members can report a nickname, and a moderator can reset it |
| Location (decided 8 Nov 2026) | Asked only when joining the leaderboard, and optional: a state for Nigeria, a country for everyone else. Changeable or removable in Privacy |
| Room for 2.0 | Plan source, trainer and organisation tables, content language, an event log from day one, custom roles, feature switches with an audience, and a versioned API (`Backend and database.md`, section 12) |
| Points | **Agreed:** 60 workout points for a completed planned week, distributed by scheduled days, no completion bonus; first quiz pass only and at most 3 point-earning passes per week. Weekly maximum 110. Full table in `Backend and database.md`, section 8. |
| Privacy | A Privacy page: what's stored, "Download my data", consent switches, leaderboard visibility, and "Delete my account" (7 days to change your mind, then everything is erased). Health-answer sync is a separate opt-in; local safety filtering remains available if declined. |

**Still needs review:**
- Legal review of age-related consent, date-of-birth handling, and health-data processing for users aged 13–17.
- Trainer/physiotherapist review of provisional exercise and aerobic-ramp values.

## Sources

- WHO guidelines on physical activity and sedentary behaviour (2020), pages 47 to 48: pregnant and postpartum recommendations and safety statements. `Sources/WHO 2020 physical activity guidelines (full).pdf`
- Bull et al., 2020 (BJSM), Table 4, page 1456: children and adolescents, older adults, and sitting time. `Sources/WHO 2020 guidelines summary paper (BJSM).pdf`
- ACOG warning signs for exercise in pregnancy: not downloaded yet, and needs confirming.
