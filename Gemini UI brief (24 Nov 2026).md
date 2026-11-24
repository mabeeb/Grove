# UI brief for Gemini: every screen still to design

Workout App · 24 Nov 2026 · for design work in Google Stitch or a Gemini chat · written from the specs in this folder, the "Workout App UI 2.0" canvas and the code on `dev` at `9b794f8`

**How to use this brief**
- **A Gemini chat that can't open files (paste instead):** use the folder `Gemini UI brief (24 Nov 2026) - paste files`. Paste `00 Paste first` once, then one area file (A to N) at a time. Each file stands on its own and includes its Stitch prompt.
- **A Gemini chat that can read this repository:** read sections 1 to 4 once, then design one area of section 5 at a time. Every screen lists the files to read for its content.
- **Google Stitch:** paste the "Design rules" block from section 7 first, then one area prompt from section 7 at a time. Stitch can't read this repository, so the prompts carry the facts it needs.
- **This brief is for design only.** Don't change the app code in `apps/web/`: another agent is building the UI there, and two editors would clash. Hand back designs (images, Figma or HTML mock-ups) and a list of questions.

---

## 1. The app in one paragraph

A home-first workout app for Nigeria, on phone and laptop, for people aged 13 and over (under 13s can't use it). It asks a short guided questionnaire, then builds a **safe, personal weekly plan** of bodyweight and household-item exercises from a trainer-reviewed library. It adjusts **today** with a daily check-in, adjusts **next week** with a weekly review, and keeps people coming back with streaks, badges, lessons, a leaderboard and an adults-only community. A guide character, **Ayo** (an African grey parrot), asks the questions and reacts. Each person has an **avatar** that never changes body shape. Version 1 is free and rule-based (no AI-made plans). Staff run it from an **admin site** on a laptop.

## 2. Rules you must follow

**Safety and honesty**
- **Never invent exercises, doses, rules or features.** Use the exercise names, numbers and rules in this brief and the files it points to. If you need an example, label it "example".
- **Safety screens are calm and give one next step.** Name the reason, then the action. Emergency lines give the number: "Call emergency services (112 in Nigeria)." Never celebrate on a health answer.
- **A skipped or declined safety answer is "unknown", never "no".** Screens never imply otherwise.
- **Flag, don't guess.** Anything about exercise safety goes to the trainer; anything about law (teen consent, health data, age checks, data retention) goes to the legal review. Put these in your questions list.
- **Final wording waits for review** on: the age gates, teen consent, health questions, pregnancy and after-birth questions, the recovery check, and the community rules. Draft it in the voice below and mark it "draft".

**Privacy**
- Health answers stay on the phone unless the person opts in to sync. **No staff role can read health answers, not even the super admin.** Admin dashboards show totals only, and groups under 10 people are hidden.
- Community and leaderboard show the **nickname only**: never age, location, level, plan, points, health answers, photos, email or real name.
- No body photos anywhere. The avatar is never a photo.
- Use made-up names in mock-ups. Never put real people's data in a design or a prompt.

**Teens (13 to 17)**
- No leaderboard and no community: their Me rows and "Share" links are **hidden**, not locked.
- Teen limits apply to plans, and a parent or guardian consent step comes before any data syncs.

## 3. The design system (UI 2.0, approved 23 Nov 2026)

Sources, in order of truth:
1. `apps/web/theme.ts`: the colour, type, radius and spacing tokens used in the app.
2. `apps/web/components/ui.tsx`, `Guided.tsx`, `Guide.tsx`, `StreakCard.tsx`, `Avatar.tsx`: the built components.
3. `Look and feel.md`: the base rules (contrast, touch sizes, motion).
4. The "Workout App" Design System and the "Workout App UI 2.0" canvas on claude.ai. Both are private; ask the owner for access or screenshots.

### 3.1 Colour (light theme)

| Token | Hex | Use |
| --- | --- | --- |
| `bg` | #F7F8F6 | Page background |
| `surface` | #FFFFFF | Cards, sheets, option rows, tab bar |
| `fill` | #EEF2EF | Icon wells, back buttons, quiet panels, rest-day dots, disabled buttons |
| `line` | #E1E6E2 | Card borders and dividers (decorative only) |
| `lineStrong` | #7F8B84 | Input and ghost-button borders, upcoming day dots |
| `text` / `text2` / `text3` | #17201B / #45514A / #58645D | Main, secondary, hints |
| `primary` | #1E6B4A | The one action colour on paper: main buttons, selected outlines, progress, done dots |
| `onPrimary` | #FFFFFF | Text on primary |
| `primaryText` | #1E6B4A | Links, active tab, focus outline |
| `primarySoft` | #E2F1E8 | Selected options and chips, rest-day hero, "all good" notes |
| `forest` | #0E3B2C | **Moments, not chrome:** today's session hero, welcome, celebrations, rest timer, laptop side menu. Always with the adire pattern (dots `rgba(111,211,160,.18)` every 28px plus a faint diagonal weave). At most one forest block per phone screen |
| `mint` | #6FD3A0 | The action colour **on forest only** (main button, eyebrow labels, progress rings, "worked" body zones). Text on it: `onMint` #06291C |
| `gold` | #F2C25B | Highlights **on forest only**: current level step, best streak, "Knee-friendly" dashed tag. Text on a gold fill: `onGold` #4A3208 |
| `accent` | #B7791F | Icons, big numbers and the dashed "lighter for now" outline. Never small text |
| Note pairs | `infoSoft` #E1EAF5 + `info` #1F4A78 · `accentSoft` #F4EBDB + `accentInk` #6E4A0E · `warningSoft` #FFF6E5 + `warning` #8A5A00 · `dangerSoft` #FBE9E7 + `dangerInk` #5C1712 · `flameSoft` #FFF1E8 + `flameInk` #8A3306 | Info, protected/shield, caution, emergency, streak |
| `danger` | #B3261E | Stops and "Something hurts". Always with an icon and words |
| `success` | #1E7A45 | Done ticks |
| Streak flame | `flame` #E8590C outside, `flameCore` #F2C25B inside | An icon, never text |
| Ayo | feather #9AA4A7, wing #737E82, belly #C9D0D2, face #EEF1F1, beak #2A2D2E, tail #C8312A, headband = `primary` | |
| Avatar skin tones | #F1C9A5, #D9A066, #A8693D, #7A4A2A, #4E2F1E | Hair #221B17 |

Dark values exist in `theme.ts`, but **dark mode is not designed yet**: design light first.

### 3.2 Type, space and shape
- **Bricolage Grotesque** (weight 700 in the app) for: timer 72px, hero 36px, display 32px, title 28px (34px on laptop), heading 20px. **Inter** for: subheading 17/600, body 16/400, body-small 15, note 13, label 12/600 uppercase with letter spacing. Nothing smaller than 12px; inputs 16px.
- Spacing on a 4px grid (4, 8, 12, 16, 20, 24, 32, 40). Phone side gutter 20px. Laptop content max 1200px wide.
- Corners: 12 icon wells and inputs · 16 buttons and notes · 20 cards, option rows, bubbles · 28 the forest hero · pill for chips, pills and dots.
- Tap targets at least 44px; main buttons 56px tall and full width on phones.
- Depth: borders on paper. Only Ayo's bubble and bottom sheets have a shadow.
- Motion 150 to 250ms ease-out; all of it stops with "reduce motion". The rest timer never flashes.
- Focus: a 2px `primaryText` outline, 2px away (mint on forest).

### 3.3 Components to reuse (don't redraw them differently)
- **Button:** primary (green), ghost (outline), mint (on forest), glass (quiet, on forest), danger (red outline, for "Something hurts"). Verb first, sentence case.
- **Answer card (OptionRow):** full-width row, optional icon well, a `<small>` line, an optional right tag ("Main goal", "Soon"). Selected = 2px `primary` border on `primarySoft`.
- **Chip:** pill, 44px tall, for short answers.
- **Speech bubble:** Ayo's question, white on paper, tail corner bottom-left; the person's reply on `primarySoft`, right-aligned.
- **Note:** soft ground plus an icon, one or two sentences. Tones: info, protect (shield), warn, danger, ok, lighter (dashed gold outline).
- **Hero card:** forest with the adire pattern, eyebrow in mint, title in Bricolage, pills, one mint button, Ayo peeking from the corner.
- **Streak card:** two-tone flame, "5 sessions · in a row · 2 full weeks", Ayo's line, seven day dots (done tick, today ring, upcoming outline, protected shield, rest grey), goal bar, and the line "Rest days and check-in rest days never break your streak".
- **Pill, Card, Row link** (icon well + title + line + chevron), **icon well**, line icons on a 24px grid (1.6 to 2px stroke, round caps).

### 3.4 Voice
- A kind coach: friendly, plain words, short sentences, never shaming. No "no excuses", no guilt about missed days.
- "You" for the app; Ayo speaks as "I". Sentence case everywhere. Numbers as digits ("30 min", "3 sets of 12", "12 each side").
- Say exactly what changed: "3 sets per move becomes 2", with old and new side by side.
- No emoji in app copy.

### 3.5 Ayo and the avatar
- **Ayo's moods:** idle (waiting), talk (asking), nod (most answers), hop (a goal, a style, the days), think (a number, "making your plan"), care (an injury, a health answer, feeling unwell: never a celebration), serious (a red flag: still, no play), cheer (real achievements only: plan ready, workout done, streak, level up).
- Ayo sits bottom-left of the bubble: 56 to 88px on question screens, 120 to 230px in heroes, 36 to 44px in menus. Every question is also plain text for screen readers.
- Never: Ayo hurt, tired, cross, scolding, or on a screen that's only about data or privacy.
- **Avatar:** 5 skin tones, 4 hair options (low cut, braids, locs, headwrap). It never changes body shape: progress unlocks outfits and accessories. Never a photo.

### 3.6 Layout
- **Phone:** 390 × 844 frames. Four tabs at the bottom: **Today, Progress, Library, Me**. Question screens have a back button, a step label and a progress bar at the top, Ayo and the question in the middle, answers and "Next" in a footer.
- **Laptop:** a 248px forest side menu with Ayo, the same four items and the avatar card; content centred, up to 1200px; cards in a 1.65 : 1 grid. Under 1180px the grid becomes one column; under 900px the side menu becomes a top bar. The workout player has no side menu.
- **Admin site:** laptop only, its own layout (section 5, area N).

## 4. What already exists (don't redesign these)

**Built in the app with the UI 2.0 look** (code on `dev`):
- Sign-up: welcome, nickname, avatar builder, date of birth, gender, the health check (pain areas as chips, red flags), starting point (activity, stairs, floor, balance, experience, quit reasons, how hard to start), goals (up to 2), workout style (Normal now; six "Coming soon"), where and when (space, equipment, quiet, days, minutes, time of day), daily habits, the plan-ready screen with a streak goal and hold-to-commit, teen consent, under 13.
- Today (Home): greeting with avatar, forest hero for today's session or a rest-day card, streak card, this week, your plan, plan-on-hold and focus-unavailable states, welcome for new people.
- Check-in: energy tiles, sleep, body answers, soreness, pain areas, "Go lighter today", the "Today, adjusted" sheet, the rest and safety-stop screen.
- Workout: overview with moves and "Form", rest-day page, "Workout complete" on forest with the streak.
- Library home, exercise detail, focus workouts (Core, Glutes, Legs, Arms, Upper body; 10, 20 or 30 min).

**Already designed on the UI 2.0 canvas, not built** (use as the starting point, keep the look): equipment pictures, body-picture picker, strength check, reminders with a preview, "Make today work" with short on time, swap and move, the workout player, rest timer, rate each move, weekly review, upper/lower/core ratings, next week and level up, level path, streak calendar, badges and outfits, leaderboard, style preview, recovery check (4 screens), community (3 screens), Me (4 screens), laptop Today, workout and Library.

**Older designs with the right content but the old look:** 194 boards as HTML in `Design source/screens/` (for example `WeeklyReview.dc.html`, `AdminOverview.dc.html`). Use them for **what's on each screen**; use section 3 for **how it looks**.

**Rules the UI 2.0 canvas now follows** (fixed in canvas version 30, 24 Nov 2026; older screenshots may still show the mistakes):
- **Equipment:** V1 has only sturdy chair, wall, table or kitchen counter, doorway, step or stairs, backpack, and "none of these". Wall and Doorway start ticked. **No water bottles, dumbbells, resistance bands or mats in V1.**
- **Community reactions** are three positive words, **Well done, Strong, Keep going**, one per person per post, not a heart.
- **Teens never see Community:** the Me row and "Share" link are hidden. Don't design a "not available" screen for teens; the canvas now shows the Report screen in that place.
- **Where the leaderboard lives:** the spec puts Leaderboard in Me (next to Community); the UI 2.0 canvas puts it in Progress. **Ask the owner** and design it so it can sit in either.

---

## 5. Screens to design

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

### A. App shell and navigation

1. **Tab bar (phone)** · four tabs: Today, Progress, Library, Me, each a line icon with its word; the current tab on `primarySoft`. Hidden during sign-up, check-in, workouts and safety stops. Teens see the same four tabs. *Planned.*
2. **Laptop side menu and top bar** · section 3.6. Show the side menu at 1440 and the top bar at 860. *Planned.*
3. **Today when the workout is done** · the hero changes to "Done for today" with what was done, the streak count and a quiet link to the session. No second "Start" button. *Planned.*
4. **System states, one board:** offline (still works, syncs later: "3 check-ins waiting to sync"), sync failed, loading, empty lists, "Update the app" (minimum version from admin settings), maintenance message, and an announcement card on Today (from admin). *Planned.* Files: `Backend and database.md` §11 Settings.
5. **Screens the app opens on its own** · post removed (community), moderation notice card, announcement card, reminder landing. *Planned.* File: `Shortcuts.dc.html`.

### B. Accounts (guest first, account later) (+ laptop)

People start as guests on the phone. An account saves the plan to the server and is needed for the leaderboard and community. Accounts are Google or email.

1. **Save your plan** · why save (new phone, leaderboard, community), Google button, email button, "Not now". *Planned.* `SavePlan.dc.html`
2. **Create account with email** · email, password with rules shown, terms and privacy links (versions from admin). *Planned.* `CreateAccount.dc.html`
3. **Verify email** · a 6-digit code, resend timer, wrong-code state. *Planned.* `VerifyEmail.dc.html`
4. **Sign in** · Google, email and password, "Forgot password". *Planned.* `SignIn.dc.html`
5. **Forgot and reset password** · two screens, plus "check your email". *Planned.* `ForgotPassword.dc.html`, `ResetPassword.dc.html`
6. **Recover account** · for people who lost access to their email; sends a request to Support. *Planned.* `RecoverAccount.dc.html`
7. **Start my plan over** · what's kept (account, streak history) and what resets; a calm confirm. *Planned.* `StartOver.dc.html`

### C. Sign-up additions

1. **Before the health questions** · why we ask, what stays on the phone, "Skip for now" is allowed and treated as unknown. *Planned; wording needs legal review.* `Consent.dc.html`
2. **Pregnancy and after-birth follow-ups** · pregnant: due date, complications, exercised before; after birth: weeks since, C-section, cleared, exercised before. "Prefer not to say" keeps the plan locked. Check whether `apps/web/screens/HealthCheckScreen.tsx` already asks these before designing. *Planned; doctor and legal review.* `Pregnancy.dc.html`, `AfterBirth.dc.html`, `Questionnaire.md`
3. **Waiting for your doctor's or midwife's OK** · the locked plan for after birth or complications, with what stays open (library, lessons) and "I've been cleared". *Planned.* `WaitClearance.dc.html`
4. **Equipment as pictures (P8)** · a tap grid with a tick on each pick, **V1 list only** (section 4). *Proposal.*
5. **Body picture for pain (P5)** · a simple front-on figure with 7 tappable zones beside the 14 area chips. *Proposal.*
6. **Quick strength check (P3)** · push-ups in a row: 0 / 1–5 / 6–15 / 16+, used only to *suggest* a level; the person's choice still decides. Thresholds wait for the trainer. *Proposal.*
7. **Building your plan** · forest, Ayo thinking inside a filling ring, steps that tick as the engine finishes (answers checked, injuries kept safe, moves chosen, week set). *Planned (canvas has it).* `Building.dc.html`
8. **Reminders opt-in with a preview (P10)** · the real notification text, time chips, "only on workout days", Turn on / Not now. Asked after the plan, never during health questions. *Proposal.* `Reminders.dc.html`

### D. Today: one-day changes (all *Engine ready*)

The engine changes **today only**; the plan, level and progress never change here. File: `Plan templates/today_session.py`.

1. **"Make today work" sheet** · six options: short on time; swap a move; move it to another day; somewhere different (other kit, need quiet, less space); split it in two; feeling strong. "Feeling strong" is hidden when the check-in or a safety rule says no (easier week, pregnancy, after birth, red flag, ongoing condition, feeling sick).
2. **Short on time** · a big minutes number and slider (10 up to the planned time), a "what fits" list (warm-up short, sets cut first, then moves from the end, balance work kept), never below the level's minimum sets.
3. **Swap a move** · the move being swapped on forest, then alternatives that train the same muscles at the same difficulty, each with what it uses. Names come from the engine.
4. **Move a session** · the week as a list, taken days marked, a back-to-back warning on the day it affects ("two leg days in a row"), "A moved session counts on its new day."
5. **Somewhere different** · today's equipment, quiet and space, then the rebuilt session with every safety rule.
6. **Split it in two** · part 1 now, part 2 later, each with its own warm-up and cool-down; how the second part is reached later.
7. **Feeling strong** · "one more set on the main moves, within your level", confirm.
8. **No workout today** · a plan day with nothing safe left after the check-in, or no plan yet; what to do instead. *Planned.* `NoWorkoutToday.dc.html`
9. **Welcome back after a break** · Ayo hops; "You've been away 3 weeks"; what changes (under 2 weeks: nothing; 2–3 weeks: one step back; 4–7 weeks: two steps back; 8+ weeks: start of the level below); "Weekly reviews start again"; this week's sessions; streak restarts, best kept. *Engine ready.* `Decision Model/weekly_progression.py` (`after_break`)
10. **Quick workout and quick session** · a one-off workout that doesn't change the plan, earns no points and can't be shared. *Planned.* `QuickWorkout.dc.html`, `QuickSession.dc.html`

### E. The workout player (+ laptop)

Today the app shows a list with "Finish workout". These screens guide the session one move at a time.

1. **Warm-up** · each warm-up move with a timer, "Skip warm-up" only with a caution. *Planned.* `WarmUp.dc.html`
2. **Exercise player** · move 2 of 6, set 2 of 3, a big illustration area, the rep count or a countdown ring for timed moves, "each side" handling, two short cues, voice cues on/off, "Set done" as the main button, previous and pause. *Planned.*
3. **Rest timer** · forest, a ring countdown, "+15 sec", "Skip rest", next up, a breathing tip from Ayo. Never flashes. *Planned.* `Rest.dc.html`
4. **Pause and leave** · resume, end early (it still counts as done if most of it was done: ask the owner the rule), "Something hurts". *Planned.*
5. **Something hurts (mid-workout)** · where, how strong, then: skip this move, swap it, or end today; strong pain ends the session with the emergency note. Records a protected day when the session ends for health. *Planned.* `SomethingHurts.dc.html`
6. **Find your load (backpack)** · for backpack moves: how to load it safely and check the weight feels right. Wording from the trainer. *Planned.* `WeightCheck.dc.html`, `EquipmentPage.dc.html`
7. **Cool-down** · as warm-up. *Planned.*
8. **Rate each move** · Too easy / Just right / Too hard per move, the result shown under the answer ("Next time: one set fewer on this move"). Optional. *Engine ready.* `weekly_progression.py` (`move_feedback`)
9. **Workout complete additions** · "Share to Community" (adults with an account only; never for quick workouts), badge earned (if badges are approved). *Planned.* `SessionDone.dc.html`

### F. The weekly loop

1. **Weekly review** · "How was this week overall?" Too easy / Just right / Too hard as faces with words; a meter toward the next step ("From week 4, three 'just right' or two 'too easy' weeks move you up; two 'too hard' step you back"). *Engine ready.* `WeeklyReview.dc.html`
2. **Upper, lower and core** · the same three answers per region, optional; a region can go at most one set above the week. *Engine ready.*
3. **Your next week** · what changes, old and new side by side; easier weeks explained (every 4th week on a step is lighter); "Keep this week's plan". *Engine ready.* `WeekResult.dc.html`
4. **Level up** · the level path (Gentle, Moderate, Challenging; steps 1 to 3 inside each) with the new step, a celebration on forest. *Engine ready.*
5. **What changed in your plan** · after any rebuild (equipment, space, days): a before/after list. *Planned.* `WhatChanged.dc.html`
6. **Make it harder** · offered from week 4, after beginner lessons 1 and 3; saved as a request that starts at the next allowed step-up; shows the harder version of each move. *Planned.* `MakeHarder.dc.html`

### G. Progress tab (+ laptop)

1. **Progress overview** · tabs: Path, Streak, Badges, Board (Board only for adults with an account). Stats: workouts, time moving, week of training. *Planned.*
2. **Level path** · a winding road through the three levels and their steps, the avatar on the current step, the next step in outline, Challenging locked until reached. *Engine ready.*
3. **Streak calendar** · a month grid: done (green tick), protected rest (gold shield), today (ring), rest (blank). **No red "missed" days.** Current and best streak, goal progress. *Engine ready.* `Decision Model/streaks.py`
4. **History** · past weeks and sessions, with what was lighter or swapped; no health answers shown. *Planned.* `History.dc.html`
5. **Badges and outfits** · badges reward habits and listening to your body, never pushing through pain; some unlock avatar outfits (adire-print tee, gold headband). The badge list is a proposal for the owner. *Proposal.*
6. **Points explained** · a full planned week is 60 points at every level; check-ins, walks, weekly reviews, lessons, quizzes and a daily sign-in add a little; **the weekly maximum is 117**; no points for extra sessions, pushing through pain or community posts. *Planned.* `Backend and database.md`
7. **Join the leaderboard** · adults with an account; what others see (nickname only); nickname check; agree. *Planned.* `JoinLeaderboard.dc.html`
8. **Leaderboard** · boards: **My group** (default: up to 30 people who joined around the same time), country (optional), global; your row highlighted; your points out of 117; "Resets Monday 00:00 Nigeria time (WAT)"; report a nickname. *Planned.* `Leaderboard.dc.html`, `LeaderboardState.dc.html`

### H. Library additions (+ laptop)

1. **Lessons list** · 33 lessons planned (25 written, each with quizzes); progress per lesson. *Planned.* `LessonsList.dc.html`
2. **Beginner course** · 5 short lessons offered in week 1. *Planned.* `BeginnerCourse.dc.html`
3. **Lesson reader** · short sections, an illustration slot, "Take the quiz". *Planned.* `Lesson.dc.html`
4. **Quiz and quiz result** · one question at a time, kind feedback on wrong answers, points note. *Planned.* `Quiz.dc.html`, `QuizResult.dc.html`
5. **Workout style preview** · one page per coming style (Calisthenics, Yoga-style stretch, Pilates, Ballet-inspired barre, Walking, Dance cardio): what you'll get, "every move is being checked by our trainer first", "Tell me when it's ready". Walking and dance include a short strength part. *Planned.* `Workout styles (23 Nov 2026).md`
6. **Equipment pages** · how to set up each V1 item safely (chair, wall, table or counter, doorway, step, backpack). Wording from the trainer. *Planned.* `EquipmentPage.dc.html`
7. **Exercise detail additions** · an illustration or video slot, the "Make it harder" ladder (from the engine's harder steps), seated version link (exists). *Planned.*

### I. Injury recovery check (all *Planned*; needs the legal review and the trainer's wording)

File: `Upgrades from Simple and Liftoff (23 Nov 2026).md` §3.

1. **Area status on Home** · "Your knee: lighter plan for now" with a "Feeling better?" button.
2. **The questions** · R1 which area; R2 how long it has felt normal (less than a week / 1 to 2 weeks / more than 2 weeks); R3 does it hurt now in daily life (not at all / a little / yes); R4 has a doctor or physio said to keep resting it (yes / no / I haven't seen anyone); R5 a test move for the area, for example 5 sit-to-stands for a knee (yes / no / I didn't try).
3. **Not yet** · shown unless R3 is "Not at all", R4 isn't "Yes" and R5 is "Yes": "Let's keep the lighter plan a bit longer. Try the check again in a week." If it hurts more or has hurt about a week: see a doctor or physiotherapist.
4. **Consent** · what the trainer sees (area, the answers, style and level) and what they never see (name, contact details, other health answers); Agree and send / Not now; withdraw any time in Me › Health.
5. **Waiting** · a three-step timeline (sent, trainer reviewing, decision); the lighter plan keeps going; withdraw consent. Response target is the owner's call (2 days proposed).
6. **Decisions** · Approved (the area unlocks; the next session has about half the sets for that area, then normal; if it hurts again, the check-in brings back the lighter plan at once) · Keep lighter for now (check again in 1 or 2 weeks) · Suggest a physiotherapist (a fixed, kind message).

### J. Community (adults 18+ with an account) (+ laptop)

File: `Community (12 Nov 2026).md`. Lives in Me › Community. No photos, videos, profiles, followers, links or messages. No points.

1. **Join** · what others see, what they never see, the rules, the nickname, "I agree to the community rules". `JoinCommunity.dc.html`
2. **Feed: Everyone** · newest first, last 30 days, 20 at a time; posts are a progress card and/or up to 280 characters; three reactions (Well done, Strong, Keep going) with counts; comments; "More" for report/block (or delete on your own). `Community.dc.html`
3. **Feed: My group** · the same, filtered to your leaderboard group; if you're not on the leaderboard, a note with "Join the leaderboard". `CommunityGroup.dc.html`
4. **New post** · pick a progress card (never level, step, pain or check-in answers; never a quick workout), up to 280 characters, comments on or off, the "Don't share health details" reminder; blocked phone numbers, emails, links and rude words shown inline while typing; limits 3 posts and 30 comments a day. `NewPost.dc.html`
5. **Post and comments** · one post, its comments, the comment box; no editing in V1 (delete and post again). `PostDetail.dc.html`
6. **Report** · reasons (rude or bullying; hate or harassment; unsafe exercise or health advice; selling or spam; someone's private details; sexual content; something else with a 200-character note) and "Also block". `ReportPost.dc.html`
7. **Community settings** · nickname, the comment dot on/off, blocked people, the rules, Leave (posts hidden at once, deleted within 30 days). `CommunitySettings.dc.html`
8. **Post removed** · which rule, "Ask us to look again" (a different moderator decides; final). `PostRemoved.dc.html`

### K. Me tab (+ laptop)

1. **Profile** · avatar header, name, level and style, streak; rows: My plan, Health and injuries (with the area status), Change my avatar, Community and Leaderboard (adults only), Reminders, Account, Privacy and data, Appearance and language, Help. *Planned.* `Profile.dc.html`
2. **My plan** · the week, level and step, style, days, minutes, what's paused and why. *Planned.* `MyPlan.dc.html`
3. **Change my plan** · fixed reasons: missing equipment (swap or rebuild), too hard or too easy (weekly-review rules), less time (today only), pain (the safety flow), space (rebuild); plus days, minutes, how moves are grouped (sets or circuit) and workout style. "Your level and progress stay." *Engine ready.* `ChangePlan.dc.html`
4. **Edit where and when** · *Planned.* `ProfileEdit.dc.html`
5. **Health and injuries** · areas on the lighter plan, the recovery check entry, cleared red flags, consent for the recovery check. *Planned.*
6. **Avatar and outfits editor** · tone, hair, unlocked outfits. *Planned.*
7. **Reminders settings** · on/off, time, workout days only. *Planned.* `RemindersSettings.dc.html`
8. **Account** · sign-in method, email, sign out, delete account. *Planned.* `Account.dc.html`
9. **Privacy and data** · "Your health answers stay on this phone"; health-answer sync (off unless turned on); "Help improve the app" (off unless turned on); what we store; Download my data (ready within 24 hours); Delete my account (after a 7-day wait). *Planned; legal review.* `Privacy.dc.html`, `ImproveConsent.dc.html`, `DeleteAccount.dc.html`
10. **Appearance and language** · Light, Dark, Match my phone (dark later); English now; Pidgin, Yoruba, Igbo and Hausa later (the owner sets the order); bigger text; "Calmer Ayo" (less motion); voice cues. *Planned.*
11. **Help** · FAQs, contact Support, report a bug (goes to the admin feedback inbox). *Planned.*

### L. Teens (13 to 17)

- Same screens, with Community and Leaderboard **hidden** everywhere (Me rows, "Share", Board tab).
- **Parent or guardian consent** (built, wording under legal review) and its laptop version: `ParentConsent.dc.html`.
- Show one Me screen and one Progress screen as a teen sees them.

### M. Trainer profiles (V1 scope, not specified yet)

The overview lists trainer profiles as V1 scope but **not designed and not specified**. Don't design them yet: list the questions the owner must answer first (what a profile shows, who can see it, how trainers are verified).

### N. The admin site (laptop, staff only)

File: `Backend and database.md` §5 and §11; `Community (12 Nov 2026).md` §7; `Upgrades from Simple and Liftoff (23 Nov 2026).md` §3.3. Old designs: `Admin*.dc.html`. Built with an admin toolkit (Refine or React Admin) later, so keep to tables, forms, filters and detail panels.

**Look:** the same tokens, calmer: `bg` page, white cards and tables, a forest left menu with the app mark and the staff member's avatar initials, no Ayo animations (a small static Ayo on empty states is fine). Desktop 1440 × 900, with one 1024 view.

**Rules on every page:**
- The menu shows only sections the person has a permission for; buttons they can't use don't appear (an editor never sees "Publish"). The server checks too.
- **No page ever shows health answers.** Dashboards show totals; groups under 10 people are hidden.
- Staff use 2-step sign-in. Granting roles, changing settings and deleting things ask for the password again if the last sign-in was over 15 minutes ago.
- Every action is logged.

**Built-in roles:** Super admin, Admin, Content editor, Content reviewer, Moderator, Support, Communications, Viewer, **Trainer reviewer** (recovery queue only), and Trainer (2.0, greyed out).

**Pages:**
1. **Staff sign-in and 2-step code** · plus "lost my 2-step device".
2. **Overview** · active users, sign-ups, workouts, onboarding finish rate, week-2 return, and a card per section with its alerts. Staff without `insights.view` see their own work summary. `AdminOverview.dc.html`, `AdminEditorView.dc.html`
3. **People** · sign-ups over time, active users, age groups, states, guests vs accounts, deletion requests; search a person (account details only). `AdminPeople.dc.html`
4. **Training** · plans by level, days and minutes; sessions done vs planned; check-in and "go lighter" rates; weekly review results and level changes; most common swaps; doctor stops (totals only). `AdminTraining.dc.html`
5. **Leaderboard** · members, top lists, week/month/all time, adults or teens views as totals, open nickname reports. `AdminLeaderboard.dc.html`
6. **Exercises** · the library with status (Draft, In review, Published, Paused, Retired), search, insights strip (most viewed, most "Something hurts", missing media). `AdminExercises.dc.html`
7. **Exercise editor** · every tag, the write-up, media, preview as the app shows it, library checks, Submit / Publish / Pause. The reviewer must be a different person from the editor; publishing runs the library checks. `AdminExerciseEdit.dc.html`
8. **Media** · every image and video, where it's used, size, missing alt text, upload. `AdminMedia.dc.html`
9. **Lessons and quiz editor** · finish rate per lesson, first-try pass rate per quiz question. `AdminLessons.dc.html`, `AdminLessonEdit.dc.html`
10. **Feedback and safety** · safety alerts (an exercise with far more "Something hurts" than usual, with a Pause button), feedback, bug reports. `AdminFeedback.dc.html`
11. **Community posts** · reported posts and comments, auto-hidden after 3 reports; keep, remove (naming the rule), mute for 7 days, remove from the community; appeals decided by a different moderator; target 24 hours. Never shows age, location, email or health answers. `AdminCommunity.dc.html`
12. **Announcements** · an in-app card or a notification; audience everyone, a state, a level, or adults only (never health answers); schedule; past announcements. `AdminAnnouncements.dc.html`
13. **Requests** · account recovery, leaderboard reports, data download and deletion requests. `AdminRequests.dc.html`
14. **Recovery check queue (Trainer reviewer only)** · each request shows only a request number, age band, area, R2 to R5, style and level; decisions Approve / Keep lighter (1 or 2 weeks) / Suggest a physiotherapist; other admins see counts only; every view and decision logged; deleted 30 days after the decision (legal review). *New since the old designs.*
15. **Team** · staff list with roles, invite by email, change roles, add a backup super admin (the last super admin can't be removed). `AdminTeam.dc.html`
16. **Roles** · built-in and custom roles with their permissions; create or edit a custom role (super admin). `AdminRoles.dc.html`, `AdminRoleEdit.dc.html`
17. **Settings** · points values, feature switches (including Community), terms and privacy notice versions, minimum app version, maintenance message, community word list and limits. `AdminSettings.dc.html`
18. **System health** · server, database, sync errors, email delivery, push, storage, backups and the last restore test, app versions in use. `AdminSystem.dc.html`
19. **Audit log** · who did what and when, filters; never health answers. `AdminAudit.dc.html`
20. **My admin profile** · details, roles, a plain list of what you can and can't do, 2-step status, devices, your recent actions, "Request more access". `AdminProfile.dc.html`, `AdminEditorProfile.dc.html`
21. **Trainers (2.0)** · a greyed-out menu item only.
22. **Empty, loading, no-permission and error states** for tables and pages.

---

## 6. What to hand back

- **Frames:** phone 390 × 844; laptop 1440 × 900 (plus 860 for the top-bar layout); admin 1440 × 900 (plus one 1024).
- **Names:** `Area-Number Name`, for example `D2 Short on time`, `N14 Recovery queue`.
- **Per screen:** the default state plus the states listed (empty, loading, error, teen, offline) where they apply.
- **Real content** from this brief and the files; examples labelled "example".
- **A questions list** at the end: anything you had to assume, and every item for the trainer, the doctor, the legal review or the owner.
- **Order:** A, C, D, E, F, G, K, H, B, I, J, L, N. Today, the workout and the weekly loop matter most to people.

---

## 7. Prompts for Google Stitch

Paste the design rules once at the start of a project, then one area prompt at a time. Shorten if Stitch says the prompt is too long.

**Design rules (paste first)**

> Design screens for "Workout App", a home workout app for Nigeria (ages 13+), mobile first (390×844), with laptop versions later. Look: "Fresh green, evolved". Paper background #F7F8F6, white cards #FFFFFF with #E1E6E2 borders, text #17201B / #45514A / #58645D. One action colour on paper: green #1E6B4A (white text). Special "moment" screens use a deep forest #0E3B2C ground with a subtle adire-style dot and diagonal weave pattern; on forest only, the action is mint #6FD3A0 (dark text #06291C) and highlights are gold #F2C25B. Soft notes: blue #E1EAF5 with #1F4A78, sand #F4EBDB with #6E4A0E (shield = protected), cream #FFF6E5 with #8A5A00 (caution), pink #FBE9E7 with #5C1712 (emergency). Fonts: Bricolage Grotesque bold for titles and big numbers, Inter for text; nothing under 12px. Corners: 16px buttons, 20px cards, 28px hero cards, pill chips. Buttons 56px tall, full width, sentence case, verb first. Borders, not shadows. Line icons, round caps. A friendly African grey parrot guide called Ayo (grey, red tail, green headband) asks questions in a white speech bubble; the user has a simple round avatar (5 skin tones, low cut / braids / locs / headwrap), never a photo, never body-shape changes. Voice: kind coach, plain short sentences, never shaming, no emoji. Safety screens are calm with one next step; emergencies say "Call emergency services (112 in Nigeria)". Never show health details on shared screens. Bottom tabs: Today, Progress, Library, Me.

**A + Today extras**

> Design: (1) the bottom tab bar with Today, Progress, Library, Me; (2) the Today screen after today's workout is done: the forest hero says "Done for today" with what was done and the streak, no start button; (3) a system-states board: offline with "3 check-ins waiting to sync", loading, empty list, "Update the app", maintenance message, and an announcement card.

**C: Sign-up additions**

> Design sign-up additions in the same guided style (Ayo asks in a bubble, big answer cards, progress bar at the top). (1) "Before the health questions": why we ask, answers stay on this phone, skipping is allowed and counts as unknown, Continue. (2) Pregnancy follow-ups (due date, complications yes or no, exercised before) and after-birth follow-ups (weeks since birth, C-section, cleared by a doctor or midwife, exercised before); "Prefer not to say" keeps the plan locked. (3) "Let's wait for your doctor's or midwife's OK": the library and lessons stay open, and "I've been cleared". (4) Equipment as a picture grid with ticks: sturdy chair without wheels, wall (ticked for you), table or kitchen counter, doorway (ticked for you), step or stairs, backpack, none of these. No bottles, dumbbells, bands or mats. (5) A simple front-on body picture with tappable zones next to area chips, for "where does it hurt". (6) A quick strength check: push-ups in a row 0 / 1–5 / 6–15 / 16+, which only suggests a level. (7) "Making your plan" on forest with Ayo thinking and steps ticking as they finish. (8) Reminders opt-in showing the real notification text, time chips and "only on workout days". Mark all health wording as draft.

**L: Teens**

> Show the same app for a 15-year-old: the Me tab without Community or Leaderboard rows, Progress without the Board tab, and Workout complete without "Share to Community". Nothing says "locked"; those things simply aren't there. Also the parent or guardian consent screen: a consent tick, the guardian's name and email, and "Use the app offline only". Mark the consent wording as draft for legal review.

**D: Make today work**

> Design a bottom sheet "Make today work · Just for today. Your plan stays the same." with six options: I'm short on time; Swap a move (same muscles, same difficulty); Move it to another day (your streak follows it); I'm somewhere different (other kit, need quiet, less space); Split it in two (each part has a warm-up); I'm feeling strong (one more set on the main moves). Then one screen per option: short on time with a big minutes number and slider and a "what fits" list; swap a move with the current move on forest and 3 example alternatives; move a session as a week list with a back-to-back warning; somewhere different; split in two; feeling strong. Also "Welcome back" after 3 weeks away: one step back (3 sets become 2), same level and moves, weekly reviews start again, this week's 3 sessions, streak restarts.

**E: Workout player**

> Design a one-move-at-a-time workout player: warm-up with a timer; exercise player (move 2 of 6, set 2 of 3, large illustration area, a huge rep count or a countdown ring for timed moves, two short form cues, "Set done" main button, previous and pause); rest timer on forest with a ring countdown, +15 sec, Skip rest, next up and a breathing tip; pause sheet (resume, end early, something hurts); "Something hurts" flow (where, how strong, then skip / swap / end today; strong pain ends the session calmly with the emergency note); cool-down; "rate each move" (Too easy / Just right / Too hard per move, with the result under each answer).

**F: Weekly loop**

> Design: weekly review "How was this week overall?" (Too easy / Just right / Too hard as faces with words, a meter toward the next step); optional upper body / lower body / core ratings; "Your next week" with old and new values side by side and a note that every 4th week is lighter; level up on forest with a level path (Gentle, Moderate, Challenging, steps 1–3 in each); "What changed in your plan" before/after list; "Make it harder" offered from week 4, saved as a request for the next step-up.

**G: Progress**

> Design the Progress tab with tabs Path, Streak, Badges, Board: a winding level path with the avatar on the current step; a month streak calendar (green tick done, gold shield protected rest, ring today, blank rest, never red missed days); history of past weeks; badges that reward habits and listening to your body, some unlocking avatar outfits; a points explainer (60 for a full planned week, small extras for check-ins, reviews, lessons, quizzes and a daily sign-in, weekly maximum 117, nothing for extra sessions or pushing through pain); join the leaderboard (adults, nickname only); the leaderboard with My group (up to 30 people), country and global, your row highlighted, "Resets Monday 00:00 WAT".

**K: Me**

> Design the Me tab: profile header with the avatar on forest; rows for My plan, Health and injuries (showing "Knee: lighter"), Change my avatar, Community and Leaderboard (adults only), Reminders, Account, Privacy and data, Appearance and language, Help. Then: Change my plan (reasons: missing equipment, too hard or too easy, less time, pain, space; plus days, minutes, sets or circuit, workout style; "Your level and progress stay"); Privacy and data ("Your health answers stay on this phone", health sync off by default, help improve off by default, download my data within 24 hours, delete my account after a 7-day wait); Appearance and language (Light, Dark, Match phone; English now, Pidgin, Yoruba, Igbo, Hausa later; bigger text; Calmer Ayo).

**H: Library and lessons**

> Design: lessons list with progress; a 5-lesson beginner course; a lesson reader with an illustration slot and "Take the quiz"; a quiz (one question at a time, kind feedback) and result; a "Coming soon" preview page for a workout style (Yoga-style stretch: poses, balance and breathing; every pose checked by our trainer first; "Tell me when it's ready"); an equipment page for using a sturdy chair safely.

**B: Accounts**

> Design guest-to-account screens: "Save your plan" (why: new phone, leaderboard, community; Continue with Google; Continue with email; Not now), create account with email, verify a 6-digit email code, sign in, forgot and reset password, recover account, and "Start my plan over" (what's kept, what resets).

**I: Recovery check**

> Design an injury recovery check: Home shows "Your knee: lighter plan for now · Feeling better?"; questions (how long has it felt normal; does it hurt now in daily life; has a doctor or physio said to keep resting it; can you do 5 sit-to-stands without pain); a "not yet, try again in a week" result; consent (the trainer sees the area, these answers, style and level; never name, contact details or other health answers; Agree and send / Not now); waiting timeline (sent, trainer reviewing, decision) with "your lighter plan keeps going"; approved on forest; keep lighter for now; see a physiotherapist.

**J: Community (adults only)**

> Design an adults-only community with no photos, profiles or messages: join screen (what others see: nickname and initials; never age, location, level, points or health; the rules; "I agree"); feed with Everyone and My group tabs, posts as a progress card and/or up to 280 characters, three reactions (Well done, Strong, Keep going) with counts, comments, a More menu (report, block, or delete your own); new post with inline warnings for phone numbers, emails and links and a "Don't share health details" reminder; post with comments; report reasons with "Also block"; community settings (nickname, blocked people, rules, leave); "Your post was removed" with "Ask us to look again".

**N: Admin site**

> Design a laptop admin site (1440×900) for staff of a workout app, using the same colours with a forest left menu, white tables and cards, and no health data ever shown (totals only; hide groups under 10). Pages: staff sign-in with a 2-step code; Overview dashboard (active users, sign-ups, workouts, onboarding finish rate, week-2 return, a card per section with alerts); People (charts, search by account details only); Training (plans by level, sessions done vs planned, check-in and go-lighter rates, review results, common swaps); Leaderboard; Exercises table with status (Draft, In review, Published, Paused, Retired) and an exercise editor (tags, write-up, media, preview, checks, Submit / Publish / Pause; reviewer must differ from editor); Media; Lessons and quiz editor; Feedback and safety alerts with a Pause button; Community moderation queue (keep, remove naming the rule, mute 7 days, remove from community, appeals by a different moderator); Announcements (audience, schedule); Requests; Recovery check queue for trainer reviewers (request number, age band, area, answers, style and level only; Approve / Keep lighter / Suggest a physio); Team; Roles and role editor with permission ticks; Settings; System health; Audit log; My admin profile with "Request more access". The menu shows only what the person's role allows.

---

## 8. Open questions to raise with the owner

1. Leaderboard in Progress (UI 2.0) or in Me next to Community (spec)?
2. Badges: which ones, and which unlock outfits?
3. Ending a workout early: when does it count as done for the streak?
4. Recovery check: the trainer's response-time target (2 days proposed) and the wording [trainer, legal].
5. Account deletion: what happens if someone changes their mind during the 7-day wait?
6. Languages after English, and in what order.
7. Trainer profiles (V1 scope): what they are, before any design.
8. Dark mode: when to design it.
9. Confirm 112 as the emergency number to show [legal].
