# Corrections, round 1: workout-app-ui-2.0-complete.zip

Paste this into the same Gemini chat that made `workout-app-ui-2.0-complete.zip`. In a new chat, paste `00 Paste first` before this.

Thank you for the first pass. A review found three kinds of problem: **8 of the 14 files don't open**, **some areas go against the spec**, and **some screens are missing**. Fix them in the order below. Everything under "Keep" in section 5 is right: don't change it.

---

## 1. Make every file open (do this first)

- **Areas A, D, E, F, K, L, M and N show a blank page.** The browser console says `Uncaught SyntaxError: Unexpected identifier 's'`. An apostrophe inside a single-quoted JavaScript string ends the string early, in words like `today's` or `don't`. Put all copy in backtick template strings or double quotes, or escape the apostrophe.
- **Area N** also has `Uncaught SyntaxError: Unexpected token '<'`: a stray `<` outside a string.
- **Before you hand back,** open every file in Chrome with the console open and check, for each file:
  - zero errors;
  - every screen in the selector draws;
  - every viewport (phone, laptop, top bar) works;
  - every state (default, teen, offline, empty, loading, error) works.
- **Don't write "verified"** unless you did that. Hand back the list of files you checked.
- **One selector entry per screen,** numbered as in the brief, for example N1, N2 … N22 separately, never "N3–N6" grouped. The counts in HANDOFF.md must match the files.

## 2. Rules broken in several areas

1. **No emoji in app text.** Replace 🛡 ★ 🔒 👏 ☐ with line icons (shield, star, lock and so on, 24px grid, round caps).
2. **No letter placeholders for pictures** ("ST", "WA" in C4). Use a simple line icon for each item, or a clearly marked "Illustration" slot.
3. **Draw Ayo as specified everywhere,** at the brief's sizes (56 to 88px beside a bubble, 120 to 230px in heroes): an African grey parrot, grey body, light belly, white face patch, dark beak, red tail, green headband.
4. **Points are per week, never per session.** A full planned week is 60 at every level; small extras for check-ins, reviews, lessons, quizzes and a daily sign-in; 117 at most. E9 says "+20 plan points earned": remove that.
5. **Don't invent exercise instructions or safety rules.** Where the trainer's wording is missing, write "Trainer's instructions go here" in a placeholder box. This applies to E6 (backpack) and H6 (equipment pages).
6. **Example data must look fake and say "example":**
   - no real-looking email addresses (use `guardian@example.com`);
   - no credential numbers (no "NIS-2021-4491");
   - no locations in nicknames or posts (no "Kemi_Lagos", no "before work in Ikeja").

## 3. Areas to redo

### I · Injury recovery check: redo from scratch to the brief's area I

Remove everything Gemini added: the urgent-symptom checklist, the "sensation" and "timeline" questions, "Workouts are paused", the automatic on-device swap, "Step 1 of 5 · Safety Check" and the "24–48h SLA". None of it is in the spec, and none of it has been reviewed.

**What it is:** someone whose injured area is on the lighter plan asks to get their full plan back. A qualified trainer decides, with their consent. Number the screens I1 to I6:

1. **I1 Area status on Home:** "Your knee: lighter plan for now", with a "Feeling better?" button.
2. **I2 The questions, exactly these:**
   - R1 Which area feels better? (the person's areas on the lighter plan)
   - R2 How long has it felt normal in daily life? Less than a week · 1 to 2 weeks · More than 2 weeks
   - R3 Does it hurt now when you walk, use stairs, or use it normally? Not at all · A little · Yes
   - R4 Has a doctor or physiotherapist told you to keep resting it? Yes · No · I haven't seen anyone
   - R5 Can you do this without pain? (a test move for the area, for example 5 sit-to-stands for a knee) Yes · No · I didn't try

   Mark the wording "draft: trainer and doctor review".
3. **I3 Not yet:** shown unless R3 is "Not at all", R4 isn't "Yes" and R5 is "Yes". Text: "Let's keep the lighter plan a bit longer. Try the check again in a week." If it hurts more, or has hurt for about a week, advise seeing a doctor or physiotherapist.
4. **I4 Consent:** "To unlock your full plan, a qualified trainer needs to see: which area, your answers above, your workout style and level. Nothing else from your health check is shared." Agree and send · Not now · "You can withdraw this in Me › Health." Don't also write "Staff never see your health records": with consent, the trainer reviewer does see these answers.
5. **I5 Waiting:** a timeline (sent, trainer reviewing, decision), "Your lighter plan keeps going while you wait", and "Withdraw my consent". No promised response time; the owner hasn't set one.
6. **I6 Decisions, three versions:**
   - **Approved:** the area unlocks, the next session has about half the sets for that area, then normal; if it hurts again, the check-in brings back the lighter plan at once.
   - **Keep lighter for now:** check again in 1 or 2 weeks.
   - **Suggest a physiotherapist:** a fixed, kind message.

### J · Community: follow the brief's area J (J1 to J8)

- **Remove:** the "Following" feed, "Follow fellow adults" and the "Trainer tips" tab. The spec has no followers, no profiles and no trainer posts.
- **Feed tabs:** Everyone (default) and My group (your leaderboard group). If you're not on the leaderboard, My group explains it and offers "Join the leaderboard".
- **Reactions:** three positive words, Well done · Strong · Keep going, one per person per post, with counts. No hearts or claps.
- **Add the missing screens:**
  - J1 Join: what others see (nickname and initials); what they never see (age, location, level, plan, points, health answers, photo, email, name); the rules; the nickname; "I agree to the community rules".
  - J4 New post: pick a progress card, up to 280 characters, comments on or off, a "Don't share health details" reminder, inline warnings for phone numbers, emails and links, limits of 3 posts and 30 comments a day. Quick workouts can't be shared.
  - J7 Community settings: nickname, the comment dot, blocked people, the rules, Leave (posts hidden at once, deleted within 30 days).
  - J8 Post removed: which rule, and "Ask us to look again" (a different moderator decides, and that's final).
- **J6 Report:** list the seven reasons (rude or bullying; hate or harassment; unsafe exercise or health advice; selling or spam; someone's private details; sexual content; something else with a 200-character note) and "Also block".

### M · Trainer profiles: remove the designs

The brief said not to design these yet. Remove M1 to M6: the directory, public profiles, credentials, the application form, the trainer portal, the review workbench and the tip composer. Replace them with one page listing the questions the owner must answer first:
- What does a trainer profile show?
- Who can see it?
- How are trainers verified?
- Is it version 1 or 2.0?

### N · Admin site: match the spec's roles and pages (N1 to N22)

- **Roles,** exactly: Super admin, Admin, Content editor, Content reviewer, Moderator, Support, Communications, Viewer, Trainer reviewer, and Trainer (2.0, greyed out). Remove "Content Admin", "Safety Moderator" and "Support Agent".
- **Remove** N7 to N10 (trainer applications and roster) and the "Trainer sign-off + Clinical check" dual gate.
- **Publishing** is Draft → In review → Published, plus Paused (by a safety alert) and Retired. The reviewer must be a different person from the editor, and publishing runs the library checks.
- **N14 recovery queue:** shows only a request number, age band, area, the R2 to R5 answers, style and level.
  - Decisions: Approve · Keep lighter (1 or 2 weeks) · Suggest a physiotherapist.
  - Only the Trainer reviewer role sees requests; others see counts only; every view and decision is logged.
  - Don't show Gemini's "Mild stiffness · 1–3 days" summaries.
- **Community moderation:** keep · remove (naming the rule) · mute for 7 days · remove from the community; appeals decided by a different moderator; target 24 hours (not "under 4 hours").
- **One screen per page,** as numbered in the brief:
  - N1 sign-in with a 2-step code, N2 Overview, N3 People, N4 Training, N5 Leaderboard;
  - N6 Exercises, N7 Exercise editor, N8 Media, N9 Lessons and quiz editor;
  - N10 Feedback and safety, N11 Community posts, N12 Announcements, N13 Requests, N14 Recovery queue;
  - N15 Team, N16 Roles and role editor, N17 Settings, N18 System health, N19 Audit log, N20 My admin profile;
  - N21 Trainers (2.0, greyed out), N22 empty, loading and no-permission states.

### L · Teens: match what's built

- **L1:** age comes from the **date of birth** asked in sign-up, not "How old are you?" buttons. Under 13 gets the stop screen.
- **L2:** match the built consent screen: a consent tick, the guardian's full name and email, and "Use the app offline only". Remove the email-link approval and the "Approved ✓" status. Mark the wording "draft: legal review".
- **Remove** L5 "Turning 18". It isn't in the spec; list it as a question for the owner instead.
- **Remove "Trainer DMs":** the app has no messages at all.
- **Don't state "no weight-loss goals":** list it as a question for the owner.
- **Keep** L4 (Progress without the Board tab). **Add** the teen Me tab without Community and Leaderboard rows, and Workout complete without "Share to Community". Nothing says "locked": those things simply aren't there.

### K · Me tab: match the brief's area K (K1 to K11)

- **Remove** the "Trainer Portal entry" and the profile's location line ("Lagos, Nigeria · Account verified").
- **K3:** no direct level picker. The level changes only through weekly reviews. Use "Change my plan" with its fixed reasons (missing equipment, too hard or too easy, less time, pain, space) plus days, minutes, sets or circuit, and workout style, with "Your level and progress stay".
- **K7 Privacy and data:**
  - "Download my data" is **ready within 24 hours**, not an instant JSON file.
  - "Delete my account" happens **after a 7-day wait**, not at once.
  - Health-answer sync and "Help improve the app" are both **off unless turned on**.
- **Add:** My plan, Account, Appearance and language (Light, Dark, Match my phone; English now, others later; bigger text; Calmer Ayo), and Help (FAQs, contact Support, report a bug).

## 4. Smaller fixes

- **A:**
  - Remove A3 (the check-in is already built).
  - Add A3 "Done for today", A4 the system-states board (offline, sync failed, loading, empty, update the app, maintenance, announcement card) and A5 screens the app opens on its own.
  - Show the laptop side menu at 1440 and the top bar at 860.
- **E5 Something hurts:** where, how strong, then Skip this move / Swap it / End today. Strong pain ends the session calmly with the emergency note and "Your streak is protected".
- **E9 Workout complete:** show the streak and "this week: 2 of 3 sessions done", with no points per session. "Share to Community" appears only for adults with an account, never after a quick workout.
- **D and F:** once they open, check each screen against the D and F area files.

## 5. Keep (these are right)

- **C4:** the V1 equipment list (sturdy chair, wall, table or kitchen counter, doorway, step or stairs, backpack, none of these) with Wall and Doorway pre-ticked.
- **Progress:** 60 points a week, 117 at most, the Monday 00:00 WAT reset, no red "missed" days, and the Board tab hidden for teens.
- **Safety and privacy:**
  - the emergency line "Call emergency services (112 in Nigeria)", used consistently;
  - "health answers are never visible in admin";
  - draft labels on health wording.
- **Lessons:** 33 planned, 25 written, 5-lesson beginner course.
- **D10:** quick workouts change nothing, earn 0 points and can't be shared.
- **The screen selector with viewport and state toggles:** a good format.

## 6. Hand back

- A new zip with the fixed files.
- A short change list per area.
- The console check: each file, "0 errors, all screens draw".
- An updated open-questions list, including the ones raised above (Turning 18, teen weight-loss goals, trainer profiles, the recovery-check response time).
