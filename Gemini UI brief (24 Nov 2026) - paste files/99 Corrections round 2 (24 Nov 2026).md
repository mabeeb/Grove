# Corrections, round 2: workout-app-ui-2.0-fixed.zip

Paste this into the same Gemini chat that made `workout-app-ui-2.0-fixed.zip`. In a new chat, paste `00 Paste first` before this.

Round 2 is a big step forward: all 114 screens open with no console errors, and the recovery check, Community, Me, Teens, Trainer profiles and the admin site now follow the spec. Thank you.

Some areas picked up new mistakes while being redone. This round has two rules:
1. **Change only what this list names.** On every other screen, keep the text and layout exactly as they are now. Section 4 lists what's right.
2. **When your idea and the facts below differ, the facts win.** Put your idea in the open questions instead.

---

## 1. Facts to copy exactly (don't paraphrase or round these)

| Topic | The fact |
| --- | --- |
| Levels | Three: **Gentle, Moderate, Challenging**. There is no "Strong" level |
| Steps | Each level has **Steps 1 to 3**. There is no Step 4. Each step is 3 regular weeks, then week 4 is lighter (one set fewer); a step-up can start in week 5. After Gentle Step 3 comes Moderate Step 1 |
| Weekly review | From week 4: three "Just right" or two "Too easy" answers qualify a step up; two "Too hard" step back; "Too hard" wins if answers conflict |
| How hard to start (sign-up) | Very gentle · Moderate · Challenging. The person's choice sets the level; only safety limits lower it |
| Goals | Feel healthier overall · Build strength · Shape a specific area · Improve stamina · Lose body fat · Loosen up stiffness. Up to 2; the first is the main goal |
| Days and minutes | Days: 2, 3, 4 or 5. Minutes: **10, 20, 30 or 45** (and "I'm not sure", which starts at 20). There is no 15-minute option |
| Workout styles | Normal workout (available) · Calisthenics · Yoga-style stretch · Pilates · Ballet-inspired (barre) · Walking workouts · Dance cardio (all six "Coming soon"). No other styles |
| Red flags | Chest pain, dizziness or fainting, a heart problem or high blood pressure, or a doctor limiting exercise, **without a doctor's clearance → "See a doctor first"**. The plan locks, the library and lessons stay open, and "My doctor has cleared me" unlocks it. The 112 line is only for symptoms happening **right now**: "Chest pain, fainting or trouble breathing right now? Call emergency services (112 in Nigeria)" |
| Back after a break | The app knows how long someone was away; never ask. Under 2 weeks: no change. 2–3 weeks: **one** step back. 4–7 weeks: **two** steps back. 8+ weeks: the start of the level below (Gentle: its start). Weekly reviews start again |
| Leaderboard | Adults only, opt-in. Boards: **My group** (default: **up to 30** people who joined around the same time), **country** (optional) and **global**. Resets Monday 00:00 WAT. Nickname only |
| Points | 60 for a full planned week at every level. Check-ins, weekly reviews, lessons, quizzes and a daily sign-in "add a little": **the values are set by admin Settings and aren't decided yet**, so don't show numbers for them. 117 a week at most |
| Exercise library | **74** exercises |
| Accounts | Guest first. Accounts are **Google or email** |

## 2. Fix these

### C · Sign-up additions: replace C1 to C8

Sign-up already exists in the app: welcome, name, avatar, date of birth, gender, health check, starting point, goals, style, where and when, habits, plan ready. **Don't redesign it.** Remove your C1, C2, C3, C5, C6, C7 and C8; they repeat built screens and contain errors (wrong styles, goals, minutes and levels, and the emergency line on past red flags). Design the brief's C1 to C8 instead:

1. **C1 Before the health questions:** why we ask, answers stay on this phone, "Skip for now" is allowed and counts as unknown, never as "no". Draft: legal review.
2. **C2 Pregnancy and after-birth follow-ups:**
   - pregnant: due date, complications, exercised before;
   - after birth: weeks since birth, C-section, cleared by a doctor or midwife, exercised before.

   "Prefer not to say" keeps the plan locked. Draft: doctor and legal review.
3. **C3 Waiting for your doctor's or midwife's OK:** the plan is locked, the library and lessons stay open, and "I've been cleared".
4. **C4 Equipment:** keep your current C4 exactly. It's right.
5. **C5 Body picture for pain:** a simple front-on figure with 7 tappable zones beside the 14 area chips.
6. **C6 Quick strength check:** push-ups in a row, 0 / 1–5 / 6–15 / 16+. It only **suggests** a level ("Your answers suggest Moderate. Your choice still decides.").
7. **C7 Making your plan:** forest, Ayo thinking, and steps that tick as they finish (answers checked, injuries kept safe, moves chosen, week set).
8. **C8 Reminders opt-in with a preview:** the real notification text, time chips (morning, lunch, evening), "Only on workout days", Turn on reminders / Not now.

### B · Accounts: match the brief's B1 to B7

- The welcome screen already exists. Make **B1 "Save your plan"**: why save (new phone, leaderboard, community), **Continue with Google**, Continue with email, Not now.
- **B2 Create account with email:** email and password only. Don't ask the date of birth again; sign-up already has it.
- **B4 Sign in:** add **Continue with Google** above email.
- **Add B6 Recover account** (for someone who lost access to their email; it goes to Support) and **B7 Start my plan over** (what's kept, what resets, a calm confirm).
- Keep the verify-email and reset-password screens.

### E · Workout player: renumber to the brief's E1 to E9

- **Remove** your E1 "pre-session pain check". The daily check-in is already built (energy, sleep, body, sore areas, "go lighter") and runs before the session. Don't add a new rule that sends people to a rest day.
- **Add "Rate each move"** (Too easy / Just right / Too hard per move, optional; the result shows under the answer: "Next time: one set fewer on this move").
- Numbering: E1 Warm-up · E2 Exercise player · E3 Rest timer · E4 Pause and leave · E5 Something hurts · E6 Find your load · E7 Cool-down · E8 Rate each move · E9 Workout complete.
- **Pause and leave:** remove "counts as done for today's streak". How an early finish counts is the owner's decision. Use neutral text ("You've done 4 of 6 moves. Resume, or finish here?") and add it to the open questions.
- **Cues, doses and timings** ("8 slow reps · 2 seconds in, 2 seconds out", "keep ribs tucked", "hold 20 seconds, never bounce", "breathe through your nose"): label every one "example". The real text comes from the exercise library and the trainer.

### D · Today: one-day changes

- **D9 Welcome back:** remove the "How long have you been away?" question and use the break rules in section 1 ("You've been away 3 weeks: one step back").
- **D4 Move a session:** remove "we will ease leg sets slightly". The engine only warns about back-to-back days ("You can still pick it, but Saturday gives your legs a rest").
- **D2 Short on time:** a slider from 10 minutes up to today's planned time, plus the "what fits" list (sets go first, then moves from the end; balance work stays; never below the level's minimum sets).
- **D3 and H3:** "Supported half-squat" and "Seated leg extension" aren't library names. Label them "example".

### F and G · Levels, steps and the leaderboard

- **Everywhere:** Steps 1 to 3 only, and the levels Gentle, Moderate, Challenging. Fix:
  - G1 "Step 3 of 4", G2 "Steps 1–4" and "Strong";
  - F1 "Step 3 → Step 4";
  - F3 "Week 5 Gentle Step 4";
  - F4 "Gentle Step 4", "4 steady weeks".

  Example: "Gentle Step 3 → Moderate Step 1".
- **G4 Points:** keep "60 for a full planned week" and "117 at most"; replace "+10", "+15" and the other extra values with "check-ins, reviews, lessons, quizzes and a daily sign-in add a little".
- **G7:** "a small group of up to 30 adults who joined around the same time" (not 20).
- **G8:** add the three boards as tabs: My group (default), Country, Global.

### H · Library: match the brief's H1 to H7

- The Library home, search and exercise detail already exist. Use the brief's numbering:
  - H1 Lessons list
  - H2 Beginner course
  - H3 Lesson reader
  - H4 Quiz and quiz result
  - **H5 Workout style preview** for the six coming styles (it's missing): what you'll get, "every move is being checked by our trainer first", "Tell me when it's ready"
  - H6 Equipment pages (keep yours)
  - H7 Exercise detail additions (illustration slot, "Make it harder" ladder)
- **Remove "Saved moves & offline packs (14 MB)".** It isn't in the spec. The app already works offline.
- Library counts say **74** exercises (also admin N2 "Published moves 70").
- **Lesson titles and lesson text:** label them "example". The real ones come from the written lessons.

### Small fixes

- **K3 Change my plan:** minutes 10, 20, 30, 45 (remove 15).
- **K9:** remove "anonymous app stability metrics only". What "Help improve the app" collects isn't decided; just say "Off unless you turn it on".
- **J2 and J3 example post:** remove the knee detail ("Gentle swaps kept my knees comfortable!"). It shares health details, which the app asks people not to do. Use "Finished Full Body A before work. Feeling good!"
- **L3:** remove "Community and Leaderboards do not exist in Teen Mode". Teens simply don't see them; don't point it out. Use the session's real name style ("Full Body A") instead of "Athletic Strength & Balance".
- **A5:** "Weekly review opens … on Sunday evening" is a timing nobody has decided. Say "when the week's planned sessions are done", and add the Sunday idea to the open questions.

## 3. Hand back

- A new zip, with **only the files you changed**, plus a change list per screen.
- The console check again: each changed file, "0 errors, all screens draw".
- The updated open questions, adding: how an early finish counts for the streak; when the weekly review opens; the point values for extras.

## 4. Keep (right in round 2, don't change)

- **Every file opens:** one selector entry per screen, the viewport and state toggles.
- **I Recovery check, I1 to I6:** exactly as it is now.
- **J Community:** everything except the example post text.
- **N Admin site:** all 22 pages, the 10 roles, the publishing steps, the 24-hour moderation target, the N14 rules. Fix only the "70" count.
- **M:** the four owner questions.
- **L:** date-of-birth age check, guardian consent with "Use the app offline only", teen Progress without Board, teen Me without Community and Leaderboard, Workout complete without Share.
- **K:** everything except the minutes and the K9 wording.
- **A1 to A4.**
- **E5 Something hurts, E6 Find your load (placeholder), E9 Workout complete.**
- **D1, D5, D6, D7, D8, D10.** Keep them, but label the "2m × 2m space" and "desk or morning mobility flow" details "example".
- **F2, F5, F6.**
- **G3, G5, G6, G9, G10.**
- **C4 Equipment** and **H6 Equipment pages.**
- **Everywhere:** no emoji, line icons, Ayo as drawn, fake-looking examples labelled "(example)", and "Call emergency services (112 in Nigeria)".
