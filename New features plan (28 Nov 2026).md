# New features plan

Workout App · 28 Nov 2026 · a plan, not code · nothing in this file is built · written by Claude from the owner's message of 28 Nov 2026

**Read `docs/AI_RULES.md` first.** Tags: VERIFIED means checked in the code or docs (the place is named). NEEDS CONFIRMATION means it wasn't checked, comes from general knowledge of the tools, or only the owner can answer. **Sizes are rough guesses**, not estimates anyone has tested.

## 0. What the owner asked for (28 Nov 2026, stated by user)

1. **An AI gym coach** that coaches people as they train: it reads their movement through the camera, corrects posture, encourages them, shows how to do each move and asks them to follow it, tracks very small movements, and reads heart rate to tell whether someone is tired. (The idea came from alarm apps that make you do push-ups or scan something before the alarm turns off.)
2. **Run tracking** for planned runs, like a fitness watch: it tracks the run automatically and gives audio guidance.
3. **Streaks that add points** to the leaderboard.
4. **A food scanner** that says whether a food suits the person's plan: enough calories, or too much.
5. **A full-body progress photo every 3 weeks**, to document the journey and motivate.
6. **Daily tips.**

The owner's bug reports in the same message (the pregnancy question loop, the web and Expo start-up) are handled in a separate thread, not here.

## 1. Summary

| # | Feature | Size | Can it work in the current stack? | Needs accounts or a server? | Clashes with an earlier decision? | Suggested phase |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | Daily tips | S | Yes, today | No | No | A |
| 3 | Streaks feed points and the leaderboard | S (points rule) + L (leaderboard) | Yes, but the leaderboard needs the backend | **Yes**, for the leaderboard | **Yes**: "Points don't change" (23 Nov) and the 117 weekly maximum | A (rule) and C (leaderboard) |
| 1a | Camera coach: rep counting and a few big form checks | L | Only with a phone **development build**, not Expo Go; the web can do a test version | No (on the phone) | Partly: V1 is home training, gym plans are 1.1 | B, as a test first |
| 1b | Camera coach: "show the move, follow me" | M to L | Yes, once the move animations exist | No | No, but the animations aren't made yet | B |
| 1c | Camera coach: very small movements | XL, unreliable | Not reliably with a phone camera | No | No | Not recommended |
| 1d | Heart rate from the camera | XL, unreliable | Not reliably | No | No | **Not recommended**; use a watch or chest strap instead (L) |
| 1e | Tiredness ("are they tired?") | M | Yes, from rep speed and the questions the app already asks | No | No | B |
| 2 | Run tracking with audio guidance | L | Only with a phone development build; the web can't track in the background | No (on the phone) | No. "No GPS" in the docs is about the leaderboard, not runs | D |
| 5 | Progress photo every 3 weeks | M | Yes | No, if photos stay on the phone | **Yes**: "No body photos anywhere in the app" (23 Nov) | E, only if the owner changes that decision |
| 4 | Food scanner | L (barcodes) to XL (photos of meals) | Barcodes yes; meal photos need an AI service | A server for meal photos | **Yes**: "Weight log, food scanner: not in V1" and "no diet upsells" (23 Nov) | F, after V1 |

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

**The rule that sets the order:** "Do not skip or reorder phases I gave you" (`docs/AI_RULES.md`, rule 3). So this plan puts every new feature **after** build guide Tasks 5 and 6, unless the owner says otherwise (question 1 in section 10).

## 3. The AI gym coach (idea 1)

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

- **Heart rate from a face camera** (called remote photoplethysmography) is a research method. From general knowledge (NEEDS CONFIRMATION with sources before any decision): it's thrown off by movement, which is exactly what exercise is; by light; by distance; and **it is known to be less accurate on darker skin**, which matters for an app built for Nigeria. It isn't a medical reading and **shouldn't be used to make safety decisions**.
- **Heart rate from a fingertip on the camera** works somewhat at rest, but not during a workout.
- **A better way, if heart rate is wanted:** read it from a watch or a chest strap. That means Bluetooth heart rate straps, or Apple Health on iPhone and Health Connect on Android. Each needs a development build, permissions and, for Apple, an extra review. Size L. NEEDS CONFIRMATION: package choices.
- **Tiredness without heart rate (recommended):** the camera can see reps slowing down and the range getting shorter, which is a known sign of tiredness. Add that to what the app already asks: the daily check-in (`screens/CheckinScreen.tsx`) and the rating after each move (`/v1/progression/move-feedback`). The coach can then suggest a longer rest or "Go lighter today", using rules that already exist. **The person's own answers stay in charge**; the camera only adds a suggestion.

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
5. **Later, only if wanted:** heart rate from a watch or strap (L). Not from the camera.

## 4. Run tracking with audio guidance (idea 2)

- **What it needs:** GPS location with permission, including while the screen is off (for example `expo-location` with background location and `expo-task-manager`), spoken cues (`expo-speech`), and optionally step counting (`expo-sensors` Pedometer). NEEDS CONFIRMATION: all three for Expo SDK 58. Background location needs a development build; the web can't track a run with the screen off.
- **What it can do:** distance, time, pace and the route, and spoken cues that follow the plan, for example "Jog for 1 minute" then "Walk for 2 minutes" for the existing `walk-jog-intervals` sessions, and "Halfway" or "Slow down so you can still talk".
- **Where it fits:** the plans already have brisk walks and jog-walk intervals (VERIFIED, `templates.json`), so it can start with those. Longer runs would need new plans from the trainer.
- **Privacy:** a route shows where someone lives. Keep routes on the phone by default; never put them on the leaderboard or in the community (`Backend and database.md` already says no GPS for the leaderboard). If routes are ever synced, that needs its own consent.
- **Safety:** outdoor safety tips (traffic, heat, water, running in the dark) need to be written and reviewed. Pregnancy: only the talk test pace, no "faster" cues, and the warning signs come first. 65+ and Gentle: walking cues only unless the plan says jog.
- **App store review:** "always on" location gets extra checks from Apple and Google. NEEDS CONFIRMATION when the phone apps are submitted.
- **Size:** L.

## 5. Streaks that add points, and the leaderboard (idea 3)

- **What exists:** streaks are built (`Decision Model/streaks.py`, `POST /v1/streaks`, `utils/streaks.ts`, the streak card on Home). The points table and the leaderboard are designed (`Backend and database.md`, section 8).
- **The clash:** on 23 Nov 2026 the decision was **"Points don't change"** for streaks, and the weekly maximum is **117 points**, which rewards consistency and is checked on the server. A streak bonus would change that maximum or take points from somewhere else. The owner needs to choose (question 3 in section 10). Options:
  - **A.** Keep points as they are. Streaks already reward the same thing through the workout points, and show as a badge or flame on the leaderboard (no new points).
  - **B.** A small streak bonus, for example a few points for each full streak week, with a new weekly maximum.
  - **C.** A bonus that stays within 117 by lowering another value.
- **What it depends on:** the leaderboard needs **real accounts, a database and moderation** (build guide section 10, "Later tasks (blocked)"; engine brief Task 7, the backend foundation). The points must be worked out on the server so they can't be faked. Teens: no leaderboard until the legal review (VERIFIED, `Backend and database.md`).
- **Fairness:** protected sick days must never cost points or rank. That's already the streak rule.
- **Size:** the points rule is S once decided (engine plus tests). The leaderboard is L, after the backend foundation.

## 6. Food scanner (idea 4)

- **The clash:** `Upgrades from Simple and Liftoff (23 Nov 2026).md` section 5 says "Weight log, food scanner: not in V1, not planned", and "diet and supplement upsells" are on the "never copy" list. The owner needs to decide whether this changes (question 5).
- **The bigger gap:** to say "too many calories for your plan", the app needs a **calorie target**. VERIFIED: the app has no nutrition data, no body weight and no calorie target (nothing in `Plan engine.md` or the questionnaire asks for them). Calorie targets need weight, height, activity and goals, and **should be written or reviewed by a dietitian**, like the trainer reviews the exercises.
- **Two ways to scan:**
  - **Barcodes (L):** scan a packet and look it up in a food database. Open Food Facts is a free, open database (general knowledge). NEEDS CONFIRMATION: how many Nigerian products it has. The phone camera reads barcodes (`expo-camera` can, NEEDS CONFIRMATION for this SDK).
  - **Photos of a meal (XL):** an AI model guesses the food and the portion from a photo. Portion size from a photo is rough, and local dishes (jollof, swallow and soups, suya) need a model that knows them. This needs an AI service on a server, which costs money for each scan and sends food photos off the phone (consent needed).
- **Safety (important):**
  - **Teens:** calorie counting and "too much" messages can feed eating disorders. Recommended: **off for under-18s**. This fits the open question on teen weight-loss goals (build guide 4.4, question 5).
  - **Pregnancy and breastfeeding:** never tell them to eat less. Any advice for them needs the doctor reviewer. Recommended: off, or only "this has protein" style information, never limits.
  - **Everyone:** no "bad food" or shaming words, no supplement selling. Present it as information ("about 450 calories; your plan's guide for a meal is about X"), not judgement.
- **Size:** L to XL, plus the dietitian's work. Suggested after V1.

## 7. Progress photo every 3 weeks (idea 5)

- **The clash:** `Upgrades from Simple and Liftoff (23 Nov 2026).md`, section 2.2, says **"It's never a photo. No body photos anywhere in the app."**, and "body photos" is on the "never copy" list. The avatar was designed never to change body shape, "which is better for body image and safe for teens". The owner needs to decide whether this changes (question 6).
- **If the owner wants it, the safe version:**
  - **Adults only.** Never for teens: storing body photos of under-18s is a serious legal and safety risk.
  - **Optional and off by default,** with a gentle 3-week reminder that can be turned off.
  - **On the phone only.** Not uploaded, not on the server, not on the leaderboard or in the community. Hidden from the phone's main photo gallery if possible, and behind the phone's lock (NEEDS CONFIRMATION: how to do this with Expo).
  - **Delete anytime,** and say clearly that deleting the app deletes them.
  - **Pregnancy and after birth:** off by default; body changes there aren't "progress" in this sense.
  - **Something else to try first:** progress the app already measures, such as the level path, sessions done, the streak and "last time 3 × 10", plus an optional tape measure or "how do you feel" note. These motivate without a body photo.
- **Size:** M (camera, private storage, side-by-side view, reminder).

## 8. Daily tips (idea 6)

- **What it needs:** a list of short tips, a rule for which tip shows each day (the same for everyone on a day, or matched to the person's plan, level, pregnancy, 65+ and so on), and a small card on Home. Works offline; no server needed.
- **Content:** VERIFIED: the app has written lessons (`Written content/Lessons.md`, `lessons.json`) and per-exercise tips for beginners and advanced users (`Exercise library/Library fields.md`). Tips could come from those. **An AI helper must not write tip text** (build guide Task 9: "Never write lesson text yourself"), so the owner or the trainer supplies or approves them (question 7).
- **Safety:** tips for pregnancy, 65+ and teens must match their rules (no calorie or weight-loss tips for teens).
- **Size:** S, once the tip text exists.

## 9. Suggested order

The phases assume the owner keeps the build guide order (question 1).

| Order | What | Why here |
| --- | --- | --- |
| Now | **Build guide Task 5 (weekly loop) and Task 6 (back after a break)** | Already the next tasks; the rules say don't reorder phases |
| Phase A | **Daily tips**, and the **streak points decision** written into the engine and its tests | Small, no server, no new permissions |
| Phase B | **Camera coach**: web test first, then the phone development build, then coach v1; the tiredness hint | Biggest wish, but a test is needed before committing. The development build also unlocks Phases D and F |
| Phase C | **Backend foundation and accounts** (engine brief Task 7, build guide "Later tasks"), then the **leaderboard** with the streak points | The leaderboard can't exist without them |
| Phase D | **Run tracking** for the existing walk and jog sessions | Needs the development build from Phase B |
| Phase E | **Progress photos**, only if the owner changes the "no body photos" decision | Needs that decision first |
| Phase F | **Food scanner**, barcodes first, only if the owner changes the "not in V1" decision and a dietitian is found | Needs calorie targets that don't exist yet, and the most safety review |
| Not recommended | Heart rate from the camera, and "very small movement" tracking | Unreliable (section 3.2 and 3.3). Heart rate from a watch or strap can be added later instead |

The engine brief's Task 5 (variety) and Task 6 (reviewer notes and tips) are the owner's call to schedule (VERIFIED, `BUILD_STATE.md`). Engine Task 6 would help daily tips, because it separates real user tips from reviewer notes in the library.

## 10. Questions for the owner

1. **Order:** should these new features wait until build guide Tasks 5 and 6 are done (recommended), or should one of them jump ahead? If so, which?
2. **Your top priority** among the six ideas, and which (if any) must be in version 1?
3. **Streak points:** keep points as they are (A), a small streak bonus with a new weekly maximum (B), or a bonus inside 117 (C)? (Section 5.)
4. **Camera coach:** is a web test of rep counting on one or two moves a good first step? Which moves? Is "gym" meant as gym equipment (planned for 1.1), or "a coach like in a gym" for the current home plans?
5. **Food scanner:** this was "not in V1, not planned" on 23 Nov. Do you want to change that, and do you have a dietitian or nutrition reviewer?
6. **Progress photos:** this was "no body photos anywhere" on 23 Nov. Do you want to change that? If so, is the safe version in section 7 (adults only, off by default, on the phone only) acceptable?
7. **Daily tips:** who writes or approves the tip text: you, the trainer, or tips taken from the existing lessons and exercise write-ups?
8. **Heart rate:** is dropping camera heart rate OK, with heart rate from a watch or chest strap as a later option?
9. **Phones:** which phones do you and your testers use (iPhone, Android or both)? It decides which development build and health connection come first.

## 11. Sources in this project

- `docs/BUILD_STATE.md`: what's built and what's next.
- `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`: section 4.4 (open questions) and section 10 (tasks).
- `Upgrades from Simple and Liftoff (23 Nov 2026).md`: streaks (section 4), "no body photos" (section 2.2), "food scanner not in V1" (section 5).
- `Backend and database.md`: points and the leaderboard (section 8), privacy and the NDPA (section 9).
- `Home equipment and new features (9 Nov 2026).md`: pregnancy levels (section 4.1), later releases (section 10), animations (section 11).
- `apps/web/package.json`: current packages.

Outside facts in this file (pose models, camera heart rate accuracy, package names, Open Food Facts) come from general knowledge and are NEEDS CONFIRMATION until someone checks them for this project's versions.
