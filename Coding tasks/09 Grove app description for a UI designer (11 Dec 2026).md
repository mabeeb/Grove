# 09 Grove: the full app, described for a UI designer (11 Dec 2026)

**Why this file exists.** The owner, 11 Dec 2026: "write up a full detailed description of the app, the flow, everything; I'll give [it to another AI] to suggest a new UI, and make a separate document describing the two UIs so I'd tell it to compare with what it did."

**How to use it.**
1. Give this whole file to the AI and ask: *"Suggest a complete new UI for this app: the design system, then every screen and state in section 7, then the admin site. Keep every rule in section 8."*

**Sources.** Written from the project's own files on 11 Dec 2026: `Coding tasks/03 Build guide ...` (sections 1, 5, 7 to 9), `06 Finish plan`, `docs/BUILD_STATE.md`, and the app code (`apps/web`). Where the 03 guide is older than a later decision, the later decision is used (noted in place).

---

## 1. What Grove is

- **Grove** is a **home-first workout app for Nigeria**, on phone and laptop.
- It gives each person a **safe, personal weekly plan** of bodyweight and household-item exercises (a chair, a wall, a table, a doorway, a step, a backpack).
- **Today's session** changes with a short daily **check-in**; **next week** changes with a **weekly review**.
- People keep coming back through **streaks, points, lessons, a leaderboard and a community**.
- A guide called **Fola**, an African grey parrot, asks the sign-up questions and appears at key moments.
- **Version 1 is free and rule-based.** Plans come only from a trainer-reviewed library of 74 exercises, filtered by the person's answers. There are no AI-made plans in version 1. If no safe plan fits, the app says so and keeps the library and lessons open.

## 2. Who it's for

- **Ages 13 and up**, from complete beginners to regular exercisers, including people **65+**, **pregnant women** and **women after birth**, each with stricter rules.
  - **Under 13:** no account; a kind stop page.
  - **13 to 17:** a parent or guardian consents before anything syncs; teen limits; **no leaderboard or community** (hidden, not locked).
  - **65+:** capped at Moderate, no floor work.
- **Home-first:** small rooms, shared homes, sometimes needing to be quiet; no gym equipment (no dumbbells, bands, mats or bottles in version 1).
- **Nigeria:** the emergency number shown is 112; the leaderboard week resets on Monday 00:00 Nigeria time (WAT).

## 3. Platforms and screen sizes

- **The app:** one codebase (Expo, React Native) for the **iPhone** and the **web**; Android later. It's tested on the owner's iPhone.
  - **Phones** (under 768 points wide): a bottom tab bar.
  - **Laptops** (768 and wider): a side menu 248 wide; content up to about 600 to 720 wide.
- **The admin site:** a separate **laptop website for staff only** (`apps/admin`), with 2-step sign-in.
- **Light mode only** for now; dark mode is waiting.

## 4. Brand assets that already exist

- **Name:** Grove.
- **Fola:** an African grey parrot (grey feathers, a pale face, a black hooked beak and a red tail). Today it's drawn in the app as a flat, layered vector character with moods (idle, talk, nod, hop, think, care, cheer, serious).
- **The Grove coin:** a gold coin with a **painted, lifelike African grey** (head and shoulders, facing right, red tail). The owner loves this bird ("the good bird in the Grove coin"); any new Fola should look like it. The coin is also **burned into every progress photo** as a watermark.
- **The avatar:** each person has a drawn avatar. It **never changes body shape and is never a photo**. Everyone starts with a default avatar and changes it in Me.
- **The forest pattern:** a deep forest green with an **adire-inspired** dot-and-weave pattern (adire is a Nigerian indigo-dyed cloth).
- **Fonts used today:** Bricolage Grotesque (titles, big numbers) and Inter (text); Cinzel Bold on the welcome and sign-in pages.

## 5. Voice and words

- A **kind coach**: plain, short sentences, never shaming.
- "You" for the app; "I" only for Fola.
- Sentence case; numbers as digits ("30 min", "3 sets of 12").
- **No emoji** in app text.
- **Every word on every screen is the owner's.** A designer may propose layout and look, but any new wording is a draft for the owner to approve.

---

## 6. The flow

```
First open (signed out)
  Welcome ──► Sign in ──► (Forgot password? ► email ► 6-digit code + new password)
          └─► Sign up ──► 6-digit email code ──► Sign-up questions with Fola ──► Commit ──► Today
                         (Sign in with Google ► "A few details first")

Every day
  Today ──► Check-in ──► (today adjusted, or a rest/safety stop) ──► Workout player ──► Workout complete
     │         └─ Make today work (short on time, swap a move, move day, somewhere different, split, feeling strong)
     └─ rest day / plan on hold / done for today

Every week
  Weekly review (too easy / just right / too hard) ──► next week's plan
  Back after a break ──► Welcome back ──► an easier restart

Any time: Progress · Library · Me      Admin site (staff, laptop)
```

### 6.1 Signed out (built in the mint and teal look, 11 Dec 2026: `screens/AuthScreen.tsx`)

- **Since 2 Dec 2026, the app shows only the signed-out pages until someone signs in.** There is no guest mode any more; the 03 guide's "guest first" is out of date.
- **Welcome:** the name "Grove" beside the coin, and a "Sign in" button.
- **Sign in:** email and password boxes, "Sign in", "Forgot password?" and "Sign up?".
  - **Wrong details:** "Email or password is incorrect."
  - **Lock:** 10 wrong tries in 15 minutes lock that email for 15 minutes.
- **Sign up:** email, password, date of birth and nickname.
  - **Password rule (owner, 10 Dec 2026):** at least 8 characters, with a letter, a number and a symbol; no maximum.
  - **A teen birthday (13 to 17)** shows the guardian consent part (a tick and the guardian's details).
- **Email code:** 6 boxes. Paste fills them all; there's "Resend code" and "Use a different email". The code is sent by email.
- **Forgot password?:** step 1, the email; step 2, the 6-digit code and a new password. A reset signs out every other phone.
- **Sign in with Google:** built for the web, but hidden until the owner sets up Google's web client ID. On phones it needs a real app build. Google's button keeps Google's own design (Google's rules).
- **"A few details first":** the date of birth and nickname, for Google sign-ups.

### 6.2 Sign-up questions (one question per page, with Fola)

Each page has a thin progress bar and a back arrow; Fola with a speech bubble; the question; option cards or chips; a "Continue" button.

1. **Onboarding:** welcome, nickname, date of birth, gender; the **under-13 stop**.
2. **Teen consent** (13 to 17): the guardian page. Its wording waits for a legal review.
3. **Health check:** pain areas; red flags (one checklist); conditions; **pregnancy and after-birth questions with follow-ups**; doctor clearance.
   - **Red flags** (chest pain, dizziness or fainting, a heart problem or high blood pressure, a doctor limiting exercise) without clearance → **"See a doctor first"**: the plan locks, the Library and lessons stay open, and "My doctor has cleared me" unlocks it.
   - **A skipped safety answer counts as unknown, never "No".**
4. **Starting point:** stairs, floor, balance, experience, reasons people quit, and how hard to start (Very gentle, Moderate, Challenging).
5. **Your goal:** up to 2 of: feel healthier overall, build strength, shape a specific area, improve stamina, lose body fat, loosen up stiffness. Plus the workout style: "Normal workout" is available; Calisthenics, Yoga-style stretch, Pilates, Barre, Walking workouts and Dance cardio show as "Coming soon".
6. **Where and when:**
   - space, equipment (chair, wall, table, doorway, step, backpack, none), whether it needs to be quiet;
   - **days** (2, 3, 4 or 5) and **minutes** (10, 20, 30 or 45; 10-minute sessions are circuits).
   - This page also opens from Me in edit mode.
7. **Daily habits.**
8. **Commit:** "plan ready" (the week at a glance), a streak goal (2, 4 or 8 weeks), and **hold the coin to commit**: holding fills a ring around the coin, with orchid flowers falling.

### 6.3 Today (the home tab)

- **On the page:**
  - a greeting with the avatar;
  - **today's session**: the day, the session name, the first moves, minutes, number of moves, "Check in and start" and "Make today work";
  - the **streak**;
  - **This week**: each planned day, done or not;
  - **Your plan**, the Library link, the **tip of the day**, and the **progress-photo day** card (adults, every 21 days).
- **States:**
  - **Rest day:** "Rest day", with a kind line; rest days never break the streak.
  - **Plan on hold:** a red flag without clearance; the button is "My doctor has cleared me".
  - **Focus unavailable.**
  - **New person:** a welcome card.
  - **Done for today:** the next session's day.
  - **Offline, waiting to sync, loading, error.**
- **Sheets:**
  - **Make today work:** six options (short on time, swap a move, move to another day, somewhere different, split in two, feeling strong). They change today only; the plan never changes. "Feeling strong" is hidden in easier weeks and for safety cases.
  - **The morning sheet** (on the web, instead of the 8:00 notification).
  - **A one-time reminders card.**

### 6.4 Check-in and the workout

- **Check-in:**
  - energy 1 to 5, sleep, body (fine, sore, something hurts, unwell), soreness, 14 body areas, and "Go lighter today";
  - then **"Today, adjusted"** (what changed);
  - or a **rest and safety stop**, which protects the streak. Unwell or strong pain means rest today.
- **The workout player:**
  - one move at a time: a picture or video, the move name, cues, sets × reps or a timer, "Done", "Skip" and "Something hurts";
  - a **rest timer**;
  - **"Something hurts"** triage, which can stop the session;
  - **rate the move** (easy, right, hard).
- **Workout complete:** the streak, the points line, the main button, and "Do an extra workout".
- **Run:** opened from the walking moves; time and distance, auto-pause and spoken cues; the screen stays on.

### 6.5 The weekly loop

- **Weekly review:** too easy, just right or too hard.
  - From week 4: three "Just right" or two "Too easy" answers qualify a step up; two "Too hard" step back.
  - The same goes per move and per body area.
- **Levels:** Gentle, Moderate and Challenging, each with steps 1 to 3. Each step is 3 weeks, and week 4 is lighter.
- **Welcome back after a break:** the app knows the time away and never asks. 2 to 3 weeks away goes one step back, up to the level below after 8+ weeks. Fola offers easier restart choices.

### 6.6 Progress (tab)

- Summary stats, then tabs:
  - **Streak:** the month of days;
  - **Path:** the weeks as steps along a path;
  - **History:** the sessions done;
  - **Points:** the total, the week's lines, and a "Full week" card (60 points for a full planned week; other values aren't decided, so don't show numbers);
  - **Photos** (adults only): albums of front, left and right photos every 21 days, the coin burned in, stored for the owner only.
- **Photo capture:** the camera with a body outline guide, in 3 steps.
- **Photo album:** tap for a slideshow.

### 6.7 Library (tab)

- Search, then sections:
  - **Exercises** (74; an equipment filter);
  - **Lessons:** a 5-lesson beginner course in week 1, then 25 lessons by module, each with a quiz;
  - **Focus workouts:** Core, Glutes, Legs, Arms, Upper body; 10, 20 or 30 minutes; it first asks "How are you feeling before your session?";
  - **Tips:** today's tip;
  - **Food:** a barcode scanner showing facts from Open Food Facts. There is **no food advice** until a chef and a dietitian approve it.
- **Exercise detail:** picture or video, the steps, safety notes.
- **Lesson:** reading, then "Mark as read".
- **Lesson quiz.**

### 6.8 Me (tab)

- **Built:**
  - avatar and nickname; Your plan;
  - "Change my days, time or equipment";
  - Reminders (8:00 local notifications on phones);
  - Change my avatar;
  - Retake the questionnaire;
  - **Account** (email, name, date of birth, sign out).
- **Planned (queue item 9):**
  - change password;
  - **download my data** (ready within 24 hours, downloadable for 7 days);
  - **delete my account** (a 7-day wait; signing in cancels it);
  - settings;
  - **Help and FAQs**, with the emergency line: "Chest pain, fainting or trouble breathing right now? Call emergency services (112 in Nigeria)".

### 6.9 Planned social features

- **Leaderboard** (adults only, opt-in, nickname only):
  - tabs **My group** (up to 30 people who joined around the same time; the default), **My country** (optional, chosen by the person, never GPS) and **Everyone**; this week and this month;
  - a row shows rank, initials badge, nickname, country, points and a small streak flame. **Never** age, gender, health or location.
  - There's a **Join** page and a "report a nickname" option. Teens see only their own points.
  - Whether it sits under Progress or Me is still the owner's choice.
- **Community** (adults, Me › Community):
  - posts are a progress card and/or up to 280 characters; **no photos, profiles, followers or messages**;
  - tabs Everyone and My group; reactions **Well done, Strong, Keep going**;
  - report (7 reasons), block, leave; phone numbers, emails and links are blocked; no points.
- **Recover account:** for someone who lost access to their email.
- **Sign-in ended:** a note when the 7-day sign-in runs out.

### 6.10 The admin site (staff only, laptop)

- **Who:** the super admin (the owner), a backup super admin, and roles made by ticking permissions. **No role can read health answers or progress photos**, not even the super admin. Every staff action is logged.
- **Pages:**
  - Sign in (2-step); Team; Roles; Edit role; My admin profile; Audit log;
  - Exercises and Exercise edit; Media; Lessons and Lesson edit (Draft → In review → Published → Paused → Retired; the reviewer must be a different person from the editor); Editor view; Editor profile;
  - Overview; People; Training; Leaderboard (totals only; groups under 10 hidden);
  - Feedback (and safety alerts); Announcements; Requests (recovery, reports, data downloads and deletions);
  - Settings (points values, feature switches, terms and privacy versions, minimum app version, maintenance message); System health; Community.
- **Page types:** a table page, an edit form, an overview with stat cards and charts, sign-in, and the role editor (a long list of tick boxes). Wireframes exist in `Design source/screens/Admin*.dc.html`.

---

## 7. Every screen to design (checklist)

The **Built** column means: the screen works today. Every screen still needs the new look.

| Area | Screen or state | Built |
| --- | --- | --- |
| Signed out | Welcome; Sign in; Sign up; Email code; Forgot password (2 steps); A few details first (Google); Sign-in ended; Recover account | first six yes; last two planned |
| Sign-up | Onboarding (4 questions); Under-13 stop; Teen consent; Health check (5 parts) and "See a doctor first"; Starting point; Your goal; Where and when; Daily habits; Commit (plan ready, streak goal, hold the coin) | yes |
| Today | Session; Rest day; Plan on hold; Done for today; New person; Offline / syncing / loading / error; Make today work sheet; Morning sheet; Reminders card | yes |
| Check-in | Questions; Today adjusted; Rest and safety stop | yes |
| Workout | A move; Rest timer; Something hurts; Rate the move; Workout complete; Rest-day page; Run | yes |
| Weekly | Weekly review; Welcome back | yes |
| Progress | Streak; Path; History; Points; Photos; Photo capture; Photo album and slideshow | yes |
| Library | Exercises; Exercise detail; Lessons; Lesson; Quiz; Focus workouts (with the feeling question); Tips; Food scanner | yes |
| Me | Me; Account; Change my avatar; Reminders; Change password; Download my data; Delete my account; Settings; Help and FAQs | first four yes; rest planned |
| Social | Leaderboard (and Join, teen view, empty group, reported nickname); Community feed (and report, block) | planned |
| Frame | Bottom tab bar (Today, Progress, Library, Me); laptop side menu; page header with back arrow | yes |
| Admin | The 23 pages in 6.10 | planned |

---

## 8. Rules any new UI must keep

1. **Safety first:**
   - "danger" always comes with an icon **and** words, never colour alone;
   - **no red "missed" days**;
   - **Fola never cheers on a health answer**;
   - the emergency line only appears for symptoms right now.
2. **Privacy:**
   - nickname only in social features; no health data or photos anywhere public;
   - the avatar is never a photo and never changes body shape.
3. **Readable and reachable:**
   - nothing smaller than 12 points;
   - tap targets at least 44 × 44, main buttons 56 tall;
   - every control has a screen-reader label;
   - status is never shown by colour alone.
4. **Calm mode:** when the phone asks for reduced motion, nothing moves.
5. **Works offline:** the plan, the timer and the session work without a connection; there are states for "offline" and "waiting to sync".
6. **No dead buttons:** every button does something real.
7. **Change the look, not the behaviour:** same logic, same wording, same tests. New words are drafts for the owner.
8. **Google's button** keeps Google's own design.
9. **Fast on ordinary phones:** no heavy effects that make scrolling stutter.

## 9. Not in version 1

Payments; photos of people other than the private progress photos; direct messages; trainer-assigned plans and trainer profiles (version 2); AI coach (version 2); 1-day plans; the six extra workout styles ("Coming soon"); badges and avatar outfits; dark mode; other languages.

## 10. What to ask the designer for

1. **The idea** in a few sentences: the feeling, and how it says "workout app" at a glance.
2. **A design system:** colours (with exact values), fonts and sizes, spacing, corners, shadows, buttons, boxes, cards, sheets, tabs, chips, icons, the progress pieces (streak, this week, progress bars), how Fola and the coin are used, and motion (with calm mode).
3. **Every screen and state** in section 7, top to bottom.
4. **The admin site**, using the five page types in 6.10.
5. **What it would build first**, and why.
