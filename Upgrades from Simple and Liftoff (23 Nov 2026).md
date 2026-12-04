# Upgrades from Simple and Liftoff

Workout App · 23 Nov 2026 · owner decisions of 23 Nov 2026 · streaks are built (section 4); everything else is design only · the recovery check needs the legal review and the trainer's wording

What we take from two competitor apps, made safer and better for our users:
- **Simple:** its "Military Calisthenics" sign-up quiz, gone through on 23 Nov 2026.
- **Liftoff:** 123 screenshots of its sign-up, home, ranks and social screens, 17 Nov 2026.

The smaller question ideas (P1 to P12) are in `Questionnaire.md`, and the workout styles are in `Workout styles (23 Nov 2026).md`.

## 1. Decided (owner, 23 Nov 2026)

- **The guide and the avatar:** the questions are asked by our own guide character, in a conversation, and the person has their own avatar for progress (section 2).
- **The injury recovery check:** an injury keeps the chosen style with lighter work for that area. A qualified trainer approves the full plan coming back, with the person's consent (section 3).
- **Streaks:** sessions in a row and weeks in a row, which never punish a sick day (section 4). Built.
- **Workout styles:** one style per plan, from seven (the other file).

## 2. How the questions are presented

### 2.1 The guide

- **Our own character, never a copy.** Proposed: an **African grey parrot**, a talking bird from West Africa, which suits a character who asks questions. The name is the owner's choice; working name "Ayo" (Yoruba for joy). **4 Dec 2026, the owner chose the name: "Fola".** The prototype (section 7) shows it.
- **It talks.** Each question appears in its speech bubble, typed in with the beak moving, then the answers appear below.
- **It reacts to the answer**, briefly and in a way that fits:

| Moment | What the guide does |
| --- | --- |
| Waiting for an answer | Blinks and bobs gently every few seconds |
| Most answers | A nod, sometimes with a short line that answers back (P2) |
| A goal, a style, the days | A small happy hop |
| A time or a number | A thinking pose |
| An injury or a health answer | A calm, caring look and a reassuring line; never a celebration |
| A red flag ("See a doctor first") | Still and serious, with no playful animation |
| Plan ready, a first workout, a streak | A celebration: a hop and wings up, for real achievements only |

- **How it talks:** friendly, plain words, and never shaming. No "no excuses" lines. Translations into Pidgin, Yoruba, Igbo and Hausa come later.
- **Accessibility:**
  - The question is also plain text on the screen, so screen readers read it.
  - "Reduce motion" (phone setting or app setting) stops the animations.
  - Answers are large, easy to tap, and work one-handed.
- **Light on data:** the guide is a small vector animation stored in the app (Rive or Lottie; or SVG with React Native's Animated for V1). It never needs a download or video, so it works offline.

### 2.2 The person's avatar

- **Made in step 1** (About you), right after the name. The person picks a skin tone from a range that includes deep tones, then hair (including braids, locs, low cut, and a headwrap or hijab option), then clothes. Skipping gives a default avatar.
- **It never changes body shape.** Liftoff's avatar grows muscles. Ours unlocks outfits and accessories with badges and streaks instead, which is better for body image and safe for teens.
- **What it does:**
  - stands on Home next to the streak;
  - reacts when a workout is done (a stretch, a high-five);
  - shows the recovery body picture (P12);
  - wears earned badges.
- **It's never a photo.** ~~No body photos anywhere in the app.~~ **Changed 28 Nov 2026, stated by user:** an optional progress photo every 3 weeks, for adults only, off by default and kept on the phone only (`New features plan (28 Nov 2026).md`, section 7). The avatar itself is still never a photo.

### 2.3 A question screen

- **At the top:** the progress bar with the screen's name, and a back arrow.
- **The guide** with its speech bubble.
- **Answers as big cards** with an icon or picture, and labels where they help (P7). A one-answer question moves on when tapped (P1).
- **"You can change this later"** under answers that can be changed.
- **We still don't ask weight or height.** Liftoff needs them for its ranks; we don't, and leaving them out protects people with eating worries, and teens.

## 3. The injury recovery check

### 3.1 While an injury is active

- **The plan:** the chosen style, with lighter work for the area (`Workout styles (23 Nov 2026).md`, section 5).
- **Home shows the area's status**, for example "Your knee: lighter plan for now", with a **Feeling better?** button.

### 3.2 The recovery check (a separate section)

Found under Profile › Health, and through the **Feeling better?** button. The questions are drafts; the trainer and the doctor reviewer set the final wording and the test move for each area [TRAINER REVIEW]:

| # | Question | Answers |
| --- | --- | --- |
| R1 | Which area feels better? | the areas from 2.6a |
| R2 | How long has it felt normal in daily life? | Less than a week · 1 to 2 weeks · More than 2 weeks |
| R3 | Does it hurt now when you walk, use stairs, or use it normally? | Not at all · A little · Yes |
| R4 | Has a doctor or physiotherapist told you to keep resting it? | Yes · No · I haven't seen anyone |
| R5 | Can you do this without pain? (a test move for the area, for example 5 sit-to-stands for a knee) | Yes · No · I didn't try |

- **Sent to the trainer** only when R3 is "Not at all", R4 isn't "Yes", and R5 is "Yes".
  - **Otherwise:** "Let's keep the lighter plan a bit longer. Try the check again in a week."
  - **If it hurts more, or has hurt for about a week:** the existing advice to see a doctor or physiotherapist.
- **Consent before anything is sent:** "To unlock your full plan, a qualified trainer needs to see: which area, your answers above, your workout style and level. Nothing else from your health check is shared." The person picks **Agree and send** or **Not now**, and can withdraw it in the profile.

### 3.3 The trainer's review (admin site)

- **Only staff with the "Trainer reviewer" role** see the queue: qualified trainers, named in the admin user list. Other admins see counts only. This is the one exception to "staff see totals only", and it's covered by the person's consent.
- **Each request shows only:** a request number, the age band, the area, R2 to R5, and the style and level. It doesn't show the name, contact details or other health answers.
- **Decisions:**
  - **Approve.**
  - **Keep lighter for now:** check again in 1 or 2 weeks.
  - **Suggest seeing a physiotherapist:** a fixed, kind message.
- **While waiting:** the lighter plan continues. **[OWNER]** Decide the target response time (proposed: 2 days).
- **Every view and decision is logged** (who and when), with no health answers in the log: only the request number and the decision.
- **[OWNER, LEGAL]** The request is deleted 30 days after the decision.

### 3.4 After approval

- **The area unlocks.** Its first session has about half the sets for that area (the check-in's "Coming back" rule), then the plan is normal again.
- **If it hurts again,** a check-in with "pain" puts that area back on the lighter plan at once, and a new recovery check can follow later.

### 3.5 Needed before it's built

- **The legal review:** health data seen by staff, consent under the NDPA, and how it works for 13 to 17 year olds.
- **The privacy notice** gets the one exception.
- **A trainer reviewer** is named.
- **Engine:** an `injury_status` for each area: `active`, `pending_review`, or `approved` with a date. The picker uses lighter versions while it's active or pending.
- **API:** a request endpoint that stores only the fields above, plus the admin endpoints.

## 4. Streaks (built 23 Nov 2026)

`Decision Model/streaks.py` (`compute_streaks`), `POST /v1/streaks`, tests in `Decision Model/test_streaks.py`.

**What keeps a streak going:**
- **Session streak:** planned sessions completed in a row. Rest days never break it.
- **Health comes first:** a planned day the check-in turned into a rest day (unwell, something feels wrong, or pain) is "protected". It never breaks the streak and never adds to it.
- **Moved sessions:** a moved session counts on its new day, and the old day isn't missed. The app sends the week's planned days after any move.
- **Lighter sessions count:** "Short on time", "go lighter" and split sessions all count when marked done.
- **Extra workouts** (focus workouts and anything unplanned) neither add to the streak nor break it.
- **What ends it:** a planned session that wasn't done, wasn't protected, and whose day is over.
- **Today never breaks it.** Today's session can't end the streak until the day is over; until then the streak shows "at risk", for a reminder.

**The week streak:** weeks (Monday to Sunday) in which every planned, unprotected session was done. A week with nothing planned (for example a paused plan) neither adds nor breaks.

**The rest:**
- **The best streaks** are kept. A streak goal (P9: 2, 4 or 8 weeks) shows how close the person is.
- **Kind messages:**
  - when a streak ends: "A new streak starts today. Your best is 12 sessions.";
  - on a protected day: "Rest day for your health. Your streak is safe."
- ~~**Points don't change.**~~ **Changed 28 Nov 2026, stated by user:** streaks add points, with no fixed weekly cap (`New features plan (28 Nov 2026).md`, section 5). There are no streak leaderboards for anyone under 18 (the existing leaderboard and community rules).

## 5. Everything worth taking, and how ours is better

| Idea | Seen in | Our version | Status |
| --- | --- | --- | --- |
| Guide character asking the questions | Liftoff | Our own guide, reacting with care to health answers (2.1) | Decided |
| Avatar | Liftoff | No body-shape changes; outfits unlock instead (2.2) | Decided |
| Intro slides before sign-up | Liftoff | 3 slides: built around your health and your home, no equipment needed, works offline. Skip allowed | Proposed |
| Language picker on the first screen | Liftoff | English first; Pidgin, Yoruba, Igbo and Hausa later | Proposed |
| Reviews on screen | both | Only real reviews, after launch; never made up | Proposed |
| Commitment step, encouraging labels, lines that answer back | both | P9, P7, P2 | Proposed |
| Strength check, like-or-skip cards, body pictures, "I'm not sure" | both | P3, P4, P5, P6 | Proposed |
| Equipment pictures, workout preview reminder, first badge | Liftoff | P8, P10, P11 | Proposed |
| Recovery body picture on Home | Liftoff | P12: from completed sessions and the check-in; never pushes an extra workout | Proposed |
| Streak flame and calendar | Liftoff | Built (section 4). The calendar shows protected days with a shield, not a gap | Built (engine and API) |
| "Welcome quest" checklist | Liftoff | A first-week checklist: finish set-up, first workout, first check-in, reminders on. Badges, not points | Proposed |
| Level bar | Liftoff | Our real progression: "Moderate, 4 sets: 2 weeks to the next step" | Proposed |
| Recent workouts summary | Liftoff | A "This week" card: sessions done, minutes, muscle groups trained | Proposed |
| Home-screen widget | Liftoff | Today's session and the streak (needs the phone app, not the web version) | Later |
| Leaderboards | Liftoff | Ours as decided (global, country, groups of 30, adults only), plus a Friends view and a minimum activity before the global board, like Liftoff's level 15 | Proposed |
| Feed with photos | Liftoff | No photos: our community card and 280 characters, as decided | Decided earlier |
| Copy a friend's workout | Liftoff | "Do this workout too", re-checked against the copier's own answers first | Proposed |
| Share cards | both | A streak or badge picture, with no health data | Proposed |
| Notes and last time's results per move | Liftoff | Private notes, and "last time: 3 × 10" next to each move | Proposed |
| Trial timeline (if the app is ever paid) | Liftoff | A clear timeline, a reminder before any charge, prices in Naira, and no paywall before the first workout | Later |
| Weight log, food scanner | both | ~~Not in V1~~ **Food scanner added, 28 Nov 2026, stated by user** (`New features plan (28 Nov 2026).md`, section 6). Weight log: not planned | Planned |

**What we never copy:**
- dated promises of results;
- "You're eligible!" screens;
- loose science;
- ranking people against strangers on day one;
- fake "calculating" screens;
- body photos (except the optional, phone-only progress photo the owner added on 28 Nov 2026);
- diet and supplement upsells;
- men-only design;
- "OK"-only cookie banners;
- asking "How did you hear of us?" in the middle of onboarding.

## 6. How we beat both

1. **Safe for everyone:** a real health check, plus pregnancy, 65+ and injury rules with a recovery check, all reviewed by a trainer and a doctor. Neither app asks.
2. **Plans that really follow the answers:** in our 400-person test, 361 plans came out as 351 different weeks.
3. **Built for Nigeria:**
   - works offline and light on data;
   - household equipment (chair, wall, backpack);
   - quiet mode for shared homes, and small spaces;
   - Afrobeats dance cardio;
   - Naira prices and local languages later.
4. **Adapts every day:** the extra 5 minutes, short on time, moving a session, today's conditions, swaps, splitting, and the check-in.
5. **Honest motivation:** streaks that protect sick days, no shaming, no invented numbers.
6. **Teen-safe:** parent consent, and no leaderboards or community under 18.
7. **Seven workout styles** from one set of answers.

## 7. The prototype

A clickable prototype of the new sign-up (guide, avatar, workout styles, the injury path and the streak) was published as a private page for the owner, and approved on 23 Nov 2026.

**Built in the app the same day** (`apps/web`):
- **The guided sign-up:** the six onboarding screens now ask one question at a time, presented by Fola (named Ayo until 4 Dec 2026), who reacts to each answer. The guide is the `Ayo` component in `components/Guide.tsx`, the layout in `components/Guided.tsx`, and the colours in `theme.ts`.
- **The avatar:** made in step 1 and shown on Home (`components/Avatar.tsx`).
- **The workout-style question:** only Normal workout can be chosen; the other six show "Coming soon".
- **The commit screen:** a streak goal with press and hold (`screens/CommitScreen.tsx`).
- **The streak card on Home** (`components/StreakCard.tsx`, `utils/streaks.ts`). Finished workouts and check-in rest days are recorded on the phone.
- **Not built yet:**
  - the recovery check (it waits for the legal review);
  - the like-or-skip cards and the other proposals;
  - dark mode for the rest of the app.

## 8. Open questions

1. **[OWNER]** The guide's name and look (an African grey parrot is proposed).
2. **[OWNER]** Is the avatar optional (proposed) or required?
3. **[OWNER, LEGAL]** The recovery check: response time, deletion, and how it works for teens.
4. **[OWNER]** Streak goal lengths, and whether adults' streaks show on leaderboards.
5. **[OWNER]** No weight log in V1 (proposed)?
