# New features plan

Workout App · 28 Nov 2026 · a plan, not code · nothing in this file is built · written by Claude from the owner's messages of 28 Nov 2026 · **updated the same day with the owner's answers (sections 0.1, 0.2 and 0.3)**

**Read `docs/AI_RULES.md` first.** Tags: VERIFIED means checked in the code or docs (the place is named). NEEDS CONFIRMATION means it wasn't checked, comes from general knowledge of the tools, or only the owner can answer. **Sizes are rough guesses**, not estimates anyone has tested.

## 0. What the owner asked for (28 Nov 2026, stated by user)

1. **An AI gym coach** that coaches people as they train: it reads their movement through the camera, corrects posture, encourages them, shows how to do each move and asks them to follow it, tracks very small movements, and reads heart rate to tell whether someone is tired. (The idea came from alarm apps that make you do push-ups or scan something before the alarm turns off.)
2. **Run tracking** for planned runs, like a fitness watch: it tracks the run automatically and gives audio guidance.
3. **Streaks that add points** to the leaderboard.
4. **A food scanner** that says whether a food suits the person's plan: enough calories, or too much.
5. **A full-body progress photo every 3 weeks**, to document the journey and motivate.
6. **Daily tips.**

The owner's bug reports in the same message (the pregnancy question loop, the web and Expo start-up) are handled in a separate thread, not here.

## 0.1 The owner's answers (28 Nov 2026, stated by user)

The owner answered the 9 questions of the first version of this plan. Their words are summed up here; the sections below now follow them.

| # | Question | Owner's answer (28 Nov 2026, stated by user) |
| --- | --- | --- |
| 1 | Wait until build guide Tasks 5 and 6 are done? | **Yes.** |
| 2 | Top priority, and what's in version 1? | **The AI coach is for V2.** The other ideas: not said yet (question 2 in section 12) |
| 3 | Streak points? | **Streaks add points too.** Rethink the points: **no fixed weekly cap**, but points are **harder to get**, and points from other tasks go down, so point farming isn't a problem and points stay fair. Numbers proposed in section 5 |
| 4 | What "gym coach" means | **A virtual coach**: guiding people's form, giving pointers, corrections and motivation, like a gym coach but cheaper. Not "gym equipment" |
| 5 | Food scanner? | **Add it.** "It's a workout app; it should be able to educate users on their diet for discipline." Also new: **a daily encouragement pop-up**, and **a daily pop-up urging people to check in and work out** for their streak (section 9) |
| 6 | Progress photos (safe version: adults only, off by default, on the phone only)? | **Yes** |
| 7 | Who writes the daily tips? | **Automated tips** that are different every day and really helpful (section 8) |
| 8 | Drop heart rate from the camera? | The owner asked **why** (answered in section 3.3), then said: **keep it in the plan as a draft, to be decided**. So camera heart rate is now **DRAFT, to be decided**, with the watch and chest strap options next to it |
| 9 | Which phone? | **An iPhone, with Expo Go** (section 10) |

These answers **change three decisions of 23 Nov 2026** (`Upgrades from Simple and Liftoff (23 Nov 2026).md`): "Points don't change" for streaks, "food scanner: not in V1, not planned" and "no body photos anywhere in the app". That file now says so where those decisions are.

## 0.2 The owner's second answers (28 Nov 2026, stated by user)

| # | Question | Owner's answer (28 Nov 2026, stated by user) |
| --- | --- | --- |
| 1 | Approve the points table (section 5.1)? | **Yes.** The numbers in section 5.1 are now decided |
| 2 | Which features are in V1? | **All of them:** streak points, daily tips, daily pop-ups, progress photos, food scanner and run tracking. (The AI coach stays V2.) There is no UI for them yet, so **write a detailed UI description for Gemini to design the screens**: the Gemini UI brief (deleted 11 Dec 2026; its rules are in `Coding tasks/11 ...`, section 2.7, its AI coach screens in section 3.6 below) |
| 3 | How are tips made? | **An extensive, large enough tip library, approved by AI.** See section 8 for the clash with an earlier rule |
| 4 | Pop-ups: notifications, in-app, or both? Time? | **Both. Always in the morning, by 8:00 am, in every time zone** (8:00 in the person's own local time) |
| 5 | Who reviews the food advice? Barcodes first? | **A chef will look at it.** The owner didn't know what barcode scanning means, so it was explained; then chose **barcodes first** on a decision card |
| 6 | Apple Developer account? | **Not decided.** The owner didn't know what it is. It's only needed for the V2 coach and screen-off run tracking, so it can wait (section 10) |

## 0.3 The owner's third answers (28 Nov 2026, stated by user)

| # | Question | Owner's answer (28 Nov 2026, stated by user) |
| --- | --- | --- |
| 1 | Tips approved by AI; trainer spot-check? | **The owner will generate the tip text and verify it**, and asked for a detailed prompt: `Written content/Tip library prompt (28 Nov 2026).md`. **Yes** to the trainer spot-checking the pregnancy, after-birth, 65+, injury and food tips |
| 2 | A dietitian as well as the chef? | **Yes** |
| 3 | Morning reminder time | **Fixed at 8:00** local time; people can't change it |
| 4 | Streak flame on the leaderboard | **Yes** |
| 5 | Run tracking only while the app is open? | **No:** it should work while the app is minimised or the phone screen is off, and it should **notice when the person stops**, so the timer stops too (section 4) |

## 1. Summary

| # | Feature | Size | Can it work in the current stack? | Needs accounts or a server? | Clashes with an earlier decision? | Suggested phase |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | Daily tips, automated (and daily pop-ups) | S + content (tips), M (pop-ups) | Yes, today | No | No | A |
| 3 | Streaks feed points; no fixed weekly cap | S to M (points rules) + L (leaderboard) | Yes, but the leaderboard needs the backend | **Yes**, for the leaderboard | Changed by the owner, 28 Nov 2026 (was "Points don't change" and 117 a week) | A (rules) and D (leaderboard) |
| 1a | Camera coach: rep counting and a few big form checks | L | Only with a phone **development build**, not Expo Go; the web can do a test version | No (on the phone) | No: owner decided V2, a virtual coach for the app's plans | V2, test first |
| 1b | Camera coach: "show the move, follow me" | M to L | Yes, once the move animations exist | No | No, but the animations aren't made yet | V2 |
| 1c | Camera coach: very small movements | XL, unreliable | Not reliably with a phone camera | No | No | Not recommended |
| 1d | Heart rate from the camera | XL, unreliable | Not reliably | No | No | **DRAFT, to be decided** (owner, 28 Nov 2026). Watch or chest strap listed next to it (L) |
| 1e | Tiredness ("are they tired?") | M | Yes, from rep speed and the questions the app already asks | No | No | V2 |
| 2 | Run tracking with audio guidance | L | App open: probably in Expo Go. Screen off: development build only | No (on the phone) | No. "No GPS" in the docs is about the leaderboard, not runs | E |
| 5 | Progress photo every 3 weeks | M | Yes | No, photos stay on the phone | Changed by the owner, 28 Nov 2026 (was "No body photos anywhere") | B |
| 4 | Food scanner | L (barcodes) to XL (photos of meals) | Barcodes yes; meal photos need an AI service | A server for meal photos | Changed by the owner, 28 Nov 2026 (was "not in V1, not planned") | C (barcodes), V2 (meal photos) |

Sizes: **S** is about a day of work, **M** a few days, **L** one to three weeks, **XL** more than that or a research project. NEEDS CONFIRMATION: these are guesses for one AI helper working in small steps with the owner testing.

## 2. Where the project is now (what the order depends on)

- **VERIFIED (`docs/BUILD_STATE.md`):** build guide Tasks 0 to 4 are done in code; **Task 5, the weekly loop, is next**; Task 6 (back after a break) isn't started; Task 7 (Progress tab) is done except badges and the leaderboard.
- **VERIFIED (`docs/BUILD_STATE.md`, "Engine tasks from the 17 Nov brief"):** there is a second list with its own Task 5 (variety without randomness), Task 6 (split reviewer notes from user tips) and Task 7 (the backend foundation). Both lists use the numbers 5 to 7, so this file always says which list.
- **VERIFIED (`apps/web/package.json`):** the app is Expo SDK 58, React Native 0.88.1 and React Native Web. It has no camera, location, sensor, speech or health packages.
- **VERIFIED (`docs/BUILD_STATE.md`):** accounts, the database and the leaderboard are NOT STARTED, and they are "Later tasks (blocked)" in build guide section 10.
- **VERIFIED (`docs/BUILD_STATE.md`, "App: clean install"):** a real phone build (Expo Go or EAS) has never been tried.
- **VERIFIED (`Plan templates/templates.json`, `Exercise library/exercises.json`):** plans already include `brisk-walk` and `walk-jog-intervals` ("1 min jog, 2 min walk", "2 min jog, 1 min walk"), and rest days suggest a walk. There are no long runs.
- **VERIFIED (`Decision Model/streaks.py`, `Upgrades from Simple and Liftoff (23 Nov 2026).md` section 4):** streaks are built and protect sick days. Points were deliberately left unchanged by streaks.
- **VERIFIED (`Backend and database.md` section 8):** the leaderboard, its points (weekly maximum 117) and its groups are designed; teens have no leaderboard until the legal review.

**The rule that sets the order:** "Do not skip or reorder phases I gave you" (`docs/AI_RULES.md`, rule 3). The owner confirmed on 28 Nov 2026 that every new feature comes **after** build guide Tasks 5 and 6.

## 3. The AI gym coach (idea 1)

**Decided (28 Nov 2026, stated by user):** this is for **V2**. "Gym coach" means a virtual coach that guides form and gives pointers, corrections and motivation, cheaper than a real coach. It's for the app's plans, not gym equipment.

### 3.1 What it needs

- **The camera** on the phone (and a web version for testing) with permission.
- **Pose tracking:** a model that finds body points (shoulders, hips, knees, ankles and so on) in each video frame. Known options, from general knowledge: Google's MediaPipe Pose Landmarker (has a web version and phone versions) and TensorFlow's MoveNet or BlazePose. NEEDS CONFIRMATION: which of these works with Expo SDK 58 and React Native 0.88.1 hasn't been checked.
- **On the phone:** a camera library that can hand frames to the model, such as `react-native-vision-camera` with a frame processor plugin. These are native code, so they **don't run in Expo Go**. They need an Expo **development build** (EAS Build or a local build), and nobody has built the app for a real phone yet (VERIFIED, `BUILD_STATE.md`). NEEDS CONFIRMATION: the exact packages and that they support this Expo version.
- **Rules for each move:** what "good form" means as angles and positions (for example "knee doesn't go past the toes by more than X", "hips level"), what counts as one rep, and what the coach says when it's wrong. **These must come from the trainer**, like every other exercise rule in this project. An AI helper must not invent them (`docs/AI_RULES.md`, rule 1).
- **Spoken coaching:** short, fixed, trainer-approved lines ("Slower on the way down", "Great, two more"), spoken with the phone's text-to-speech (for example `expo-speech`, NEEDS CONFIRMATION that it fits this SDK) or recorded voice. A large language model isn't needed for this. Fixed lines are safer, cheaper, work offline and can be reviewed.
- **"Show the move and follow me":** the short move animations planned in `Home equipment and new features (9 Nov 2026).md`, section 11 (Mixamo and Blender, or AI video checked by the trainer). VERIFIED: they aren't made yet. The coach can't show a move until its animation exists.

### 3.2 What is realistic, and what isn't (honest view)

| Part | How well it can work | Why |
| --- | --- | --- |
| Counting reps for big, clear moves (squats, sit-to-stand, wall push-ups, lunges, jumping jacks) | **Good**, if the whole body is in view and the light is fair | Big joint angle changes are easy to see. This is what the alarm apps do |
| Catching a few big form faults (knees caving in on a squat, hips sagging in a plank, not going deep enough) | **Fair**, on a small list of moves, with the phone placed where the app says | A phone camera sees in 2D. Side and front views see different faults, so each check needs a set camera position |
| "Very small movements" (a few degrees at a joint, wrist angle, small spine changes, breathing) | **Poor** | The body points jitter from frame to frame by more than these changes. Loose clothes, a dark room, the floor, a chair or other people in the frame make it worse. Treating that noise as a real fault would give wrong corrections |
| Floor moves, lying down, moves facing away, anything with a chair or table in front of the body | **Poor to fair** | Parts of the body are hidden |
| Gym machines and barbells | **Poor** for now | The machine hides the body, and gym plans are version 1.1 anyway (`Home equipment and new features`, section 10) |
| Encouragement and timing ("halfway", "last set") | **Good** | Comes from the workout player, which already knows the set, rep and rest (`utils/workoutPlayer.ts`) |

**Main risk:** a wrong correction is worse than none. If the coach says "bad form" when it's fine, people stop trusting it. If it says "good" when it's not, they may get hurt and think the app approved it. So the coach should only speak up when it's confident, and must always say it's a guide, not a trainer.

### 3.3 Heart rate and tiredness (honest view)

**Why not heart rate from the camera (the owner asked "why", 28 Nov 2026).** The facts below come from general knowledge of how this works. The skin tone and movement points are well known in research, but no source has been checked for this project yet: NEEDS CONFIRMATION before it goes into any user-facing text.

1. **How it works.** Each heartbeat pushes a little more blood into the face. The skin's colour changes by a tiny amount, far too small to see with your eyes. Software measures that change in the video and counts the beats. The signal is very weak to begin with.
2. **Exercise ruins the signal.** When someone squats, jumps or turns their head, the light on their face and the face's place in the picture change far more than the heartbeat does. Sweat, breathing hard and a shaking phone add more noise. So it is least accurate exactly when the app would need it, in the middle of a set. It works best on someone sitting still, close to the camera, in good light.
3. **The phone is far away.** To see the whole body for form checks, the phone sits about 2 metres away. Then the face is a small part of the picture, with few pixels to measure.
4. **It is less accurate on darker skin.** Darker skin has more melanin, which absorbs more of the light that carries the signal, so the signal is weaker still. Studies of camera and even some watch heart rate methods have found bigger errors on darker skin. For an app built for Nigeria, that means it would work worst for most of its users.
5. **A wrong number is a safety problem.** If it says "your heart rate is fine" when it isn't, someone may keep going when they should stop. If it shows a number that's too high, it may scare someone for nothing. Pregnant users and people 65+ are the most at risk. The app's rule is that a wrong answer must never be worse than no answer.
6. **It could count as a medical device.** Showing heart rate and deciding "you are tired, stop" from it can count as a health measurement in law. That brings extra legal review (the NDPA review is already needed for health data, `Backend and database.md` section 9). NEEDS CONFIRMATION by the legal review.

**Status: DRAFT, to be decided (owner, 28 Nov 2026).** Camera heart rate stays in the plan. Before it's decided, a test should measure it against a watch or chest strap during real workouts, on people with darker skin as well as lighter, and the legal review should look at the wording. It should never make a safety decision on its own.

**The other options, next to it:**
- **Apple Watch or another watch, through Apple Health.** The owner uses an iPhone, so this is the natural first choice. The watch measures heart rate from the wrist, much more reliably during exercise, and the app reads it with permission. It needs a development build, not Expo Go (section 10). Size L.
- **A Bluetooth chest strap.** The most accurate for exercise, and cheap. Also needs a development build.
- **Tiredness without heart rate (recommended for V2's first coach):** the camera can see reps slowing down and getting shorter, which is a known sign of tiredness and is far easier to measure than heart rate. Add that to what the app already asks: the daily check-in (`screens/CheckinScreen.tsx`) and the rating after each move (`/v1/progression/move-feedback`). The coach can then suggest a longer rest or "Go lighter today", using rules that already exist. **The person's own answers stay in charge**; the camera only adds a suggestion.

### 3.4 Privacy and safety

- **Video stays on the phone.** Process the frames on the device, keep nothing, upload nothing. Say so on the permission screen. This keeps it working offline and away from the NDPA questions about storing body images (`Backend and database.md`, section 9).
- **Camera off by default**, turned on per workout, with an obvious way to stop it. The workout works the same without it.
- **People in the room:** the camera may see children or other people. Another reason to keep nothing.
- **Pregnancy (P1 and P2 levels, `Home equipment and new features`, section 4.1):** the form rules for pregnancy differ (bump, balance, no lying flat later in pregnancy). **Default: no form corrections for pregnancy until the trainer and the doctor reviewer write pregnancy-specific checks.** Counting and encouragement can still work. The pregnancy warning signs that stop every session must always come first, and the camera must never suggest "push on". No tiredness or heart rate claims for pregnant users.
- **After birth, 65+, injuries and the Gentle level:** same approach. Only checks the trainer has approved for that group; never encourage someone to push past the app's limits.
- **Teens:** on-device only and nothing stored, so it may be fine, but the legal review should confirm (NEEDS CONFIRMATION).
- **Words:** "guide" and "tip", never "diagnosis". It's not a medical device. NEEDS CONFIRMATION from the legal review that the heart rate and tiredness wording doesn't make it a health device.

### 3.5 Suggested way to build it

1. **A test first (M):** on the web (where the build already works), take one move, for example sit-to-stand or a squat, count reps with a pose model, and test it in different rooms and light, with the owner and a few people of different skin tones and body types. Decide go or stop from what it actually does.
2. **A phone development build (M):** needed for any camera, location or health feature (ideas 1, 2 and 4). It's also the first real phone build, which `BUILD_STATE.md` lists as never tried.
3. **Coach v1 (L):** rep counting, 3 to 5 trainer-approved form checks, fixed spoken lines, and the "slowing down" tiredness hint, inside the existing workout player.
4. **"Follow me" (M to L):** once the move animations are made and approved.
5. **Later, only if wanted:** heart rate from a watch or strap (L). Heart rate from the camera is DRAFT, to be decided (section 3.3).

### 3.6 The coach's screens (moved from the Gemini UI brief, area V, on 11 Dec 2026)

1. **Set up the camera:** where to put the phone (about 2 m away, whole body in view), a live check ("We can see you", example), and that the video stays on the phone and isn't saved.
2. **Coaching in the player:** the existing player with a small camera view, a rep count from the camera, one short form tip at a time ("Knees out a little", example), and encouragement.
3. **Follow me:** a move animation next to the camera view.
4. **"Getting tired?" hint:** when reps slow down, "Take a longer rest?" with "Rest 30 sec more" and "I'm fine" (examples).
5. **Heart rate (draft, to be decided):** a space for a reading from a watch or the camera, marked "draft".
6. **Rules:** camera off by default; a guide, not a trainer; no form tips for pregnancy plans until reviewed. Built in the mint and teal look (`Coding tasks/11`).

## 4. Run tracking with audio guidance (idea 2)

**Decided (28 Nov 2026, stated by user):** in V1, and it must keep working while the app is minimised or the screen is off, and notice when the person stops so the timer stops too.

- **What that needs (honest view):** tracking with the screen off needs **background location** on the phone. On an iPhone that means the app must be built with its own settings for it. From general knowledge (NEEDS CONFIRMATION for Expo SDK 58): **Expo Go can't do background location on iPhone**, so run tracking needs a **development build** (EAS Build, which works from Linux), and installing that on the owner's iPhone needs the **paid Apple Developer Program** (about US$99 a year, NEEDS CONFIRMATION). So the Apple account is needed **before V1's run tracking**, not only for the V2 coach (question 1 in section 12).
- **Noticing a stop (auto-pause):** when the GPS speed stays below walking pace for about 10 seconds, the timer pauses and a voice says "Paused". It restarts when they move again ("Back on"). The phone's motion sensor can help tell standing still from slow walking. The exact numbers (speed and seconds) need testing on real runs: NEEDS CONFIRMATION. Interval timing (jog 1 minute, walk 2 minutes) also pauses, so the plan's intervals stay right.
- **No Apple Developer account for now (28 Nov 2026, stated by user):** the owner can't pay for it yet. There is no way around it on an iPhone: background location only works in an app built and signed with that permission, and Expo Go is Expo's own app without it. **Decided V1 plan (28 Nov 2026, stated by user, decision card: "iPhone, screen kept awake"):**
  - **V1 on iPhone (Expo Go):** run tracking with the app open and the screen kept awake during the run (for example with `expo-keep-awake`; NEEDS CONFIRMATION it works in Expo Go on SDK 58), with spoken cues and **auto-pause** (both work with the app open).
  - **Screen-off tracking:** added when the Apple account is bought.
  - **Another route:** custom builds for **Android** can be made and installed without paying (EAS Build; publishing on Google Play has its own one-time fee, NEEDS CONFIRMATION), so screen-off tracking could be tested on an Android phone first.
- **Battery:** GPS with the screen off uses battery. Tracking stops when the run ends, and the phone shows that location is in use while it runs.

- **What it needs:** GPS location with permission, including while the screen is off (for example `expo-location` with background location and `expo-task-manager`), spoken cues (`expo-speech`), and optionally step counting (`expo-sensors` Pedometer). NEEDS CONFIRMATION: all three for Expo SDK 58. Background location needs a development build; the web can't track a run with the screen off.
- **What it can do:** distance, time, pace and the route, and spoken cues that follow the plan, for example "Jog for 1 minute" then "Walk for 2 minutes" for the existing `walk-jog-intervals` sessions, and "Halfway" or "Slow down so you can still talk".
- **Where it fits:** the plans already have brisk walks and jog-walk intervals (VERIFIED, `templates.json`), so it can start with those. Longer runs would need new plans from the trainer.
- **Privacy:** a route shows where someone lives. Keep routes on the phone by default; never put them on the leaderboard or in the community (`Backend and database.md` already says no GPS for the leaderboard). If routes are ever synced, that needs its own consent.
- **Safety:** outdoor safety tips (traffic, heat, water, running in the dark) need to be written and reviewed. Pregnancy: only the talk test pace, no "faster" cues, and the warning signs come first. 65+ and Gentle: walking cues only unless the plan says jog.
- **App store review:** "always on" location gets extra checks from Apple and Google. NEEDS CONFIRMATION when the phone apps are submitted.
- **Size:** L.

## 5. Streaks that add points, and the new points rules (idea 3)

**Decided (28 Nov 2026, stated by user):** streaks add points. No fixed weekly cap, but points are harder to get, and other tasks give fewer points, so farming doesn't pay and points stay fair. **The numbers below were proposed by Claude and approved by the owner on 28 Nov 2026 (stated by user).**

### 5.1 Points table (approved 28 Nov 2026)

| Action | Now (`Backend and database.md` section 8) | Proposed | Limit (unchanged unless said) |
| --- | --- | --- | --- |
| Finish a planned session | 60 a week, split over the planned days (3 days = 20 each) | **Same** | Each planned session once; one a day; open for at least half its planned time |
| **New: session streak bonus** | none | **+1** for each planned session finished while the session streak is 3 or more | At most one per planned session (so at most 5 a week) |
| **New: week streak bonus** | none | **5 + 1 for every 4 weeks** of the current week streak: weeks 1 to 3 give 5, weeks 4 to 7 give 6, weeks 8 to 11 give 7, week 52 gives 18. **No top limit** | Once per full streak week (every planned, unprotected session done) |
| Daily check-in | 2 | **1** | Up to 6 a week (6) |
| Rest-day walk or movement break | 3 | **2** | Up to 3 a week (6) |
| Weekly review | 5 | **3** | Once a week |
| Read a lesson | 3 | **2** | First read only; up to 3 a week (6) |
| Pass a quiz | 5 | **3** | First pass only; up to 3 a week (9) |
| Daily sign-in (opening the app) | 1 | **0 (removed)** | It's the easiest to farm and rewards nothing healthy; the streak now rewards showing up |
| Extra workouts, "Make it harder", pushing through pain, community posts | 0 | **0** | Unchanged: never reward overtraining |
| Food scanner, progress photos, pop-ups, tips | (new features) | **0** | Rewarding food logging or photos could push unhealthy habits |

### 5.2 What a full week is worth

| Example (3 planned days, everything done) | Now | Proposed |
| --- | --- | --- |
| First week (the session streak reaches 3 on the third session) | 117 | 60 + 1 + 5 + 30 = **96** |
| Session streak of 3 or more, week streak 1 | 117 | 60 + 3 + 5 + 30 = **98** |
| After a year (week streak 52) | 117 | 60 + 3 + 18 + 30 = **111** |
| After two years (week streak 104) | 117 | 60 + 3 + 31 + 30 = **124** |

**Why this shape:**
- **Harder to get:** a perfect first week is 96 instead of 117, and the non-workout share drops from 57 to 30 points.
- **Farming doesn't pay:** every action still has its own limit, and nothing repeatable (opening the app, extra workouts) earns points.
- **No fixed cap, but fair:** the only part that keeps growing is the streak bonus, and it grows slowly. After a year of perfect weeks, someone earns 13 more a week (111) than someone a few weeks in (98). Workouts stay most of the points (60 of 98), at every level.
- **Honest note:** "no cap" here means no fixed weekly number. A truly unlimited total would have to come from something people can repeat without limit, like extra workouts, and that would reward overtraining, which the safety rules forbid. So each action keeps its own limit.
- **Leaderboard streak flame (owner, 28 Nov 2026):** a small flame with the streak length shows next to each nickname.
- **Sick days:** a protected day never breaks a streak (VERIFIED, `Decision Model/streaks.py` rules in `Upgrades` section 4), so it never costs a streak bonus.
- **Teens:** can earn points and streaks, but there's still no leaderboard for under-18s until the legal review (VERIFIED, `Backend and database.md`).

### 5.3 What changes now that it's approved

- Docs, updated 28 Nov 2026: `Backend and database.md` section 8 now has the approved table; `APP OVERVIEW (for new agents).md`, `Start here.md`, `Community (12 Nov 2026).md` and the build guide (sections 4.4 and 9) point here.
- Code, not changed yet (this is a plan): `apps/web/screens/ProgressScreen.tsx` shows "60 base · 117 max" and "117 pts" (VERIFIED by reading the file). It changes when the points feature is built. The streak bonus is worked out on the server, from `Decision Model/streaks.py`, with tests.
- The leaderboard itself still needs real accounts, a database and moderation (build guide section 10, "Later tasks (blocked)"; engine brief Task 7). Size: the points rules are S to M once approved; the leaderboard is L, after the backend foundation.

## 6. Food scanner (idea 4)

**Decided (28 Nov 2026, stated by user):** add it, so the app can teach people about their diet and help their discipline. This replaces "Weight log, food scanner: not in V1, not planned" (23 Nov 2026).

- **The gap:** to say "too much for your plan", the app needs a **calorie and food guide for each person**. VERIFIED: the app has no nutrition data, body weight or calorie target today (nothing in `Plan engine.md` or `Questionnaire.md` asks for them). **Owner, 28 Nov 2026 (stated by user): a chef will review it.** A chef knows food and local dishes well. Calorie targets and advice for health conditions, pregnancy and teens are usually a dietitian's or nutritionist's job, so a dietitian check of those parts was recommended. **Owner, 28 Nov 2026: yes, a dietitian checks them too.**
- **Decided (28 Nov 2026, stated by user, decision card): barcodes first.** Meal photos can come later.
- **Suggested first version (L): barcodes plus teaching.**
  - Scan a packet's barcode and look it up in a food database. Open Food Facts is a free, open one (general knowledge; NEEDS CONFIRMATION: how many Nigerian products it has).
  - Show what's in it per serving (calories, protein, sugar, fat, salt) in plain words, and a simple, reviewed guide: "a good fit for your goal", "fine now and then", or "high in sugar".
  - Short diet lessons in the Library, for example local meals, protein, water and portion sizes, written or approved by the reviewer.
- **Later (XL, suggested V2): photos of a meal.** An AI model guesses the food and the portion from a photo. Portion size from a photo is rough, and local dishes (jollof, swallow and soups, suya) need a model that knows them. It needs an AI service on a server, which costs money for each scan and sends food photos off the phone (needs consent).
- **Safety (recommended rules):**
  - **Teens:** no calorie limits or "too much" messages; information only. This links to the open question on teen weight-loss goals (build guide 4.4, question 5).
  - **Pregnancy and breastfeeding:** never "eat less". Any advice needs the doctor reviewer.
  - **Everyone:** no "bad food" or shaming words, no supplement selling (still on the "never copy" list). Information, not judgement. No points for scanning.
- **On the owner's iPhone with Expo Go:** barcode scanning with `expo-camera` should work in Expo Go (NEEDS CONFIRMATION for SDK 58).

## 7. Progress photo every 3 weeks (idea 5)

**Decided (28 Nov 2026, stated by user):** yes, the safe version. This replaces "No body photos anywhere in the app" (23 Nov 2026) for this one feature. The avatar still never changes body shape.

- **Adults only.** Never for teens: storing body photos of under-18s is a serious legal and safety risk.
- **Optional and off by default,** with a gentle reminder every 3 weeks that can be turned off.
- **On the phone only.** Not uploaded, not on the server, not on the leaderboard or in the community, kept in the app's own storage rather than the phone's photo gallery. NEEDS CONFIRMATION: the exact way to do this with Expo, and whether a Face ID lock works in Expo Go.
- **Delete anytime,** and say clearly that deleting the app deletes the photos.
- **Pregnancy and after birth:** off by default, and the reminder isn't sent.
- **Shown next to** what the app already measures: the level path, sessions done, the streak, and "last time 3 × 10". No points.
- **Size:** M (camera, private storage, side-by-side view, reminder).

## 8. Daily tips, automated (idea 6)

**Decided (28 Nov 2026, stated by user):** tips should be automated, different every day, and really helpful.

**Decided (28 Nov 2026, stated by user):** an extensive, large enough tip library, **approved by AI**. So option A below, with an AI doing the approving.

**Settled (28 Nov 2026, stated by user):** the owner generates the tip text with an AI and verifies it, using `Written content/Tip library prompt (28 Nov 2026).md`, and the trainer spot-checks the pregnancy, after-birth, 65+, injury and food tips (the dietitian checks food tips). The earlier clash, kept for the record: the build guide says AI helpers never write user text themselves (Task 9: "Never write lesson text yourself"), and the project has had every exercise rule and dose reviewed by the trainer. Tips about pregnancy, 65+, injuries and food are safety advice. The owner's answer changes that rule for tips. Recommended: an AI writes and checks the whole library, and the trainer only spot-checks the tips tagged pregnancy, after birth, 65+, injury and food.

The two ways that were offered:

- **A. Recommended: an approved tip library that the app picks from automatically.**
  - A large set of tips (for example 365 or more), each tagged with who it suits (level, pregnancy, 65+, teen, injury, goal) and when (rest day, workout day, after a poor-sleep check-in).
  - Every day the app picks a new tip for that person by itself: never a repeat within a year, and matched to their plan and today.
  - The tips can be drafted in batches by an AI and **approved by the owner or the trainer** before they go in. The build guide says AI helpers never write user text themselves (Task 9), so the owner needs to OK AI drafting (question 3).
  - Works offline, costs nothing per tip, and every tip has been checked.
- **B. An AI writes a new tip live every day for each person.** More variety, but nobody checks a tip before people read it. A wrong tip about pregnancy, an injury or food could hurt someone. It also costs money per tip and needs the internet and a server. Not recommended for V1.
- **Size:** S for the picking code; the work is in writing and approving the tips. Engine brief Task 6 (split reviewer notes from user tips in the library) helps, because the exercise write-ups already hold real tips.

## 9. Daily pop-ups (new, 28 Nov 2026)

**Asked for (28 Nov 2026, stated by user):** a daily encouragement pop-up, and a daily pop-up urging people to check in and do their workout for their streak.

**Decided (28 Nov 2026, stated by user):** both kinds, every morning at **8:00 in the person's own time zone**. **The time is fixed at 8:00** (owner, 28 Nov 2026); people can't change it.

- **Two kinds of pop-up:**
  - **In the app:** a card that shows once a day when the person opens the app. No permission needed. Works on the web and in Expo Go today.
  - **Phone notifications:** reach people when the app is closed. They need `expo-notifications` and the person's permission. Local, scheduled notifications should work in Expo Go on iPhone (NEEDS CONFIRMATION for SDK 58); notifications sent from a server need a development build.
- **Daily encouragement:** one short line a day from an approved list (the same review as the tips). On a day the check-in turned into a rest day, a gentle rest message instead ("Rest day for your health. Your streak is safe.", already in `Upgrades` section 4).
- **Daily check-in and workout reminder:**
  - At 8:00 local time (owner, 28 Nov 2026). Only on planned days when the session isn't done yet; on rest days, a check-in reminder only.
  - Uses the streak's "at risk" state, which is already designed for reminders (`Upgrades` section 4: "Today never breaks it... the streak shows 'at risk', for a reminder").
  - **Never guilt or pressure:** no "You'll lose your streak!". Never after a safety stop, pain or a pregnancy warning sign.
- **Limits:** at most one reminder and one encouragement a day, no messages at night, and one switch to turn each off in Me › Reminders.
- **Fits existing tasks:** "Enable reminders only after explicit permission" (VERIFIED, `Plan engine.md`), the reminders settings in build guide Task 8, and the reminders opt-in screen (`C8`) in Task 10. So this can be built as part of those tasks.
- **Size:** M.

## 10. The owner's iPhone and Expo Go

**Stated by user (28 Nov 2026):** the owner uses an iPhone with Expo Go. (Expo Go not starting is handled in a separate thread.)

Expo Go only runs the native code that's built into it. Anything else needs a **development build**: the app built for the phone with its own native code. From general knowledge (NEEDS CONFIRMATION for SDK 58):

| Feature | In Expo Go on iPhone? |
| --- | --- |
| Daily tips, in-app pop-ups, the new points rules | Yes (no new native code) |
| Phone notifications scheduled on the phone | Probably yes |
| Food barcode scanner, progress photos (camera) | Probably yes (`expo-camera` is in Expo Go) |
| Run tracking with the app open | Probably yes (`expo-location`) |
| Run tracking with the screen off, and auto-pause | No: development build (owner wants this in V1) |
| AI coach (pose tracking on camera frames) | No: development build |
| Heart rate from Apple Watch (Apple Health) | No: development build |

- A development build can be made in the cloud with EAS Build, which works from Linux. Installing it on a real iPhone needs a **paid Apple Developer Program** membership (about US$99 a year; NEEDS CONFIRMATION of the current price). **Not decided (28 Nov 2026):** the owner didn't know what it is. It's Apple's paid membership that lets a developer install their own app builds on an iPhone and later publish to the App Store. Nothing in V1 needs it while testing in Expo Go; it's needed for the V2 coach and for screen-off run tracking, and for publishing the iPhone app (question 7 in section 12).
- **Changed 28 Nov 2026:** the owner wants screen-off run tracking in V1, so the development build and the Apple account are needed for V1, before run tracking is built.

## 11. Suggested order

The owner said yes to keeping build guide Tasks 5 and 6 first (28 Nov 2026). All six V1 features are in version 1 (owner, 28 Nov 2026). The order of the phases is a suggestion. **Step 0 for all of them:** Gemini designs the screens from `Gemini UI brief - new features (28 Nov 2026).md`.

| Order | What | Why here |
| --- | --- | --- |
| Now | **Build guide Task 5 (weekly loop) and Task 6 (back after a break)** | Decided by the owner, 28 Nov 2026 |
| Phase A | **New points rules with streak points** (engine and tests, numbers approved), **daily tips**, **daily pop-ups** (with Task 8 reminders and the Task 10 opt-in) | Small or medium, no server, work in Expo Go |
| Phase B | **Progress photos** (adults, on the phone) | Medium, works in Expo Go |
| Phase C | **Food scanner with barcodes** (owner, 28 Nov 2026) **and food lessons** | Needs the chef's review and the food guide first |
| Phase D | **Backend foundation and accounts**, then the **leaderboard** with the new points | The leaderboard can't exist without them |
| Phase E | **Run tracking** for the existing walk and jog sessions, pausing when the person stops. With the app open and the screen awake in V1 (owner, 28 Nov 2026); screen-off once the Apple account exists | V1 (owner, 28 Nov 2026). No Apple account yet (owner, 28 Nov 2026) |
| V2 | **AI coach**: web test of rep counting, development build, coach v1 with the tiredness hint, then "follow me" once the animations exist. **Heart rate from Apple Watch**, if wanted. **Meal photo scanning** (barcodes come first, owner 28 Nov 2026) | Decided V2 by the owner (coach), 28 Nov 2026 |
| DRAFT, to be decided | **Heart rate from the camera** (V2 at the earliest, tested against a watch or strap first) | Owner asked to keep it as a draft, 28 Nov 2026. Unreliable today (section 3.3) |
| Not planned | "Very small movement" tracking | Unreliable (section 3.2) |

The engine brief's Task 5 (variety) and Task 6 (reviewer notes and tips) are still the owner's call to schedule (VERIFIED, `BUILD_STATE.md`).

## 12. Questions for the owner

None open on 28 Nov 2026. The last one (run tracking without the Apple account) was answered: iPhone with the screen kept awake.

## 13. Sources in this project

- `docs/BUILD_STATE.md`: what's built and what's next.
- `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`: section 4.4 (open questions) and section 10 (tasks).
- `Upgrades from Simple and Liftoff (23 Nov 2026).md`: streaks (section 4), the old "no body photos" (section 2.2) and "food scanner not in V1" (section 5).
- `Backend and database.md`: points and the leaderboard (section 8), privacy and the NDPA (section 9).
- `Home equipment and new features (9 Nov 2026).md`: pregnancy levels (section 4.1), later releases (section 10), animations (section 11).
- `Plan engine.md`: reminders only after permission.
- `apps/web/package.json`, `apps/web/screens/ProgressScreen.tsx`: current packages and the points screen.

Outside facts in this file (pose models, camera heart rate accuracy, Expo Go support, package names, Apple's price, Open Food Facts) come from general knowledge and are NEEDS CONFIRMATION until someone checks them for this project's versions.
