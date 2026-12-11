# UI map for the remaining screens (29 Nov 2026, revised the same day)

> **Out of date on the look (11 Dec 2026):** the owner routed every screen to the mint and teal look and the UI 2.0 prototype was deleted. For how screens look, use `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md` and `12 UI image prompts, mint and teal look (11 Dec 2026).md`. This file still describes what each screen holds.

> **For any AI helper doing UI work** (OpenCode, Claude, Gemini or any other). This is the plan for every screen and feature that isn't built yet, fitted into the screens that **are** built. Read `docs/AI_RULES.md` first: it wins over this file. If this file and the code disagree, trust the code and tell the owner.
>
> **4 Dec 2026: Batches A to F are built. What to build next is the build queue in `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 1.** This map still decides *where* app work goes (protected files, which built screen, the building blocks in section 7).
>
> **Revised 29 Nov 2026 at the owner's request.** The first version of this map planned about 20 new screens. The owner asked to remove the 7 new Me screens another agent had added, restore the pages as they were, and then go through every planned screen: drop what isn't needed, and **put what is needed inside the screens already built** rather than adding new ones. Section 2 has the owner's words and decisions.

## Paste this into the agent

```
Read docs/AI_RULES.md, docs/BUILD_STATE.md and docs/USER_PROFILE.md, then
"Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md".
Build only what its section 6 lists, one batch at a time, in that order,
inside the screens it names. Never add a screen it doesn't name. Never
change a protected file (section 4) except where the batch says exactly
what to add. After each batch, in apps/web: npx tsc --noEmit -p .  and
npx vitest run ; check every changed screen in the browser at 375x812;
report the files changed; update docs/BUILD_STATE.md; commit on dev.
```

---

## 1. Where things stand (VERIFIED 29 Nov 2026)

- **The 7 new Me screens are gone** and the pages are back as they were before them: `MeScreen.tsx`, `StartingPointScreen.tsx`, `App.tsx` and `utils/storage.ts` match commit `56b924c`, except that Me keeps the owner's earlier request (the dev-only "Dev: open weekly review" row stays removed). The owner said no backup is needed ("no need to save recovery"), so the removed work was deleted, not kept.
- **Sign-up works again.** The half-done "Can you do these?" merge, which looped and stopped anyone finishing sign-up, was removed with them. `StartingPointScreen.tsx` is the committed version: stairs, floor and one leg as three questions.
- **Kept, because they fix or improve built parts and add no screen:** "Feeling strong" (D7) in "Make today work" now asks the server before it shows, and the "Split it in two" (D6) list uses a proper bullet (`components/MakeTodayWorkSheet.tsx`); the phone's starting-level rule matches the Python engine (`utils/planEngine.ts`, 28 tests).
- **New package:** `expo-notifications` `~58.1.10`, installed with `npx expo install` (the version Expo picks for SDK 58). Nothing uses it yet: Batch C does.
- **Tests:** `npx tsc --noEmit -p .` 0 errors; `npx vitest run` 22 files, 210 tests passed; `npx expo export --platform web` builds. `npm audit` reports the same 12 warnings before and after the install (checked on both lock files), so the package added none.
- **In the browser at 375x812:** the app opens on Today with no console errors, and the Me tab shows the restored page (profile, "No workout plan yet", Change my avatar, Retake the questionnaire) with no dev link.

## 2. The owner's decisions (29 Nov 2026, stated by user)

- "Remove the new screens and restore the page before adding the new screen." Done (section 1).
- "Using the already built screens, filter out unnecessary screens or not needed features, or route them to inside the app if fully necessary instead of deleting it." Section 5 gives every planned screen one of three decisions: **keep** (already built), **fold** (built inside an existing screen) or **park** (not built now, kept in this file for later, never deleted).
- "I made changes to the already built UI. I don't want to change anything if not making it better." So the built screens are protected (section 4), and every change below has to make the screen better, not only different.
- **Beginner course:** lessons 1 to 5 (`l01` to `l05`).
- **Reminders:** "install package to send real phone notification". Installed (section 1).
- **"Every function in the app should be able to work live in real time."** So: no switch, button or row that does nothing. If something can't work for real yet, it isn't shown. Text that only describes a feature is not the feature.
- **"You decide when to build it"** (the reminders opt-in). Decided by Claude: it's built in Batch C, as a one-time card on Today right after the commit screen, not as an extra sign-up screen. Why: sign-up was just cut from 29 to 21 questions because reviewers said it was too long; the commit page is the owner's own design and shouldn't change; and people understand why they'd want a reminder once they have a plan.

## 3. How to tell whether a feature is "needed" (used for section 5)

A feature is built now only if all three are true:
1. **It does something real today** (it can work live, with the server, data and packages the app has).
2. **No built screen already does it.** If one does, improve that screen instead.
3. **It has approved content** (no invented health, exercise, food, legal or tip wording).

If 1 or 3 fails, it's **parked** with the reason. If 2 fails, it's **folded** into the built screen.

## 4. Protected: the built UI (improve only where a batch says so)

| File | What it is | Allowed change |
| --- | --- | --- |
| `theme.ts` | colour tokens, `type`, `radius`, `space`, `useReduceMotion` | None |
| `components/ui.tsx` | `Page` (with the orchid board), `Card`, `Eyebrow`, `RowLink`, `Note`, `Pill`, `Adire`, `Icon`, `IconWell` | **Add** icon paths to `PATHS`. Nothing else |
| `components/Guided.tsx` | `GuidedScreen`, `OptionCard`, `Chip`, `Button`, `Hint`, `Flame`, `useReaction`, `SECTIONS` | None |
| `components/Guide.tsx`, `assets/ayo/*.png` | the detailed 7-layer Fola and `Speech` | None |
| `components/OrchidBoard.tsx`, `AppTabBar.tsx`, `Avatar.tsx`, `StreakCard.tsx`, `DatePicker.tsx`, `MakeTodayWorkSheet.tsx` | background, tab bar, avatar, streak card, date boxes, "Make today work" | None |
| `screens/CommitScreen.tsx`, `assets/ayo-coin.png`, `app.json`, the app icons | the hold-the-coin commit page, name, icons | None |
| `screens/OnboardingScreen.tsx`, `TeenConsentScreen.tsx`, `HealthCheckScreen.tsx`, `StartingPointScreen.tsx`, `YourGoalScreen.tsx`, `DailyHabitsScreen.tsx` | sign-up; the health wording was approved by the doctor on 29 Nov | None |
| `screens/WhereAndWhenScreen.tsx` | sign-up: where, equipment, quiet, days, minutes | Batch B adds an edit mode; the sign-up path stays exactly the same |
| `screens/CheckinScreen.tsx`, `FocusWorkoutScreen.tsx`, `utils/illnessWording.ts` | check-in and the approved illness wording | None |
| `screens/WorkoutScreen.tsx` | the guided player, E1 to E9 | Batch D adds one points line on E9 |
| `screens/ProgressScreen.tsx` | Progress tabs | Batch D replaces the Points tab's content |
| `screens/WeeklyReviewScreen.tsx` | the weekly review | Batch D adds the "Full week" line to its forest result |
| `screens/MeScreen.tsx` | Me | Batch B adds one row; Batch C adds the Reminders card |
| `screens/LibraryScreen.tsx` | Library | Batch A (lessons, chips, equipment filter); Batch E adds Tips |
| `screens/WelcomeBackScreen.tsx`, `LessonScreen.tsx`, `LessonQuizScreen.tsx`, `ExerciseDetailScreen.tsx`, `ChangeAvatarScreen.tsx` | built and working | None |
| `App.tsx` (Home and the navigator) | Today | Batch C adds the reminders card and the morning sheet; Batch E adds the tip card; **build queue item 1 (4 Dec 2026)** puts the owner's Welcome page before sign-in (`AccountGate`): spec in `Coding tasks/05 Welcome and sign-in screens (4 Dec 2026).md`, which has its own look, not UI 2.0 |
| `Plan templates/`, `Decision Model/`, `Exercise library/exercises.json`, `Written content/lessons.json`, `apps/api/` | engine, reviewed content, API | None without the owner (build guide 4.1 and 4.2) |

## 5. Every planned screen and feature, with its decision

### Me tab (build guide Task 8, prototype Area K)

| Planned | Decision | Where it goes, or why it's parked |
| --- | --- | --- |
| K1 Me hub | **Keep** | Built (avatar, nickname, Your plan, Change my avatar, Retake). |
| K2 My plan (read-only) | **Keep** | Already in Me's "Your plan" card (level, days, plan notes) and Today's "This week". No new screen. |
| K3 Change my plan | **Fold** (Batch B) | Into the built `WhereAndWhenScreen`, opened from a new Me row in an edit mode: same questions, prefilled, saves and rebuilds the plan, goes back. The "Sets / Circuit" choice is left out (at Gentle the engine ignores it, and 10-minute sessions are always circuits). |
| K4 Edit profile and avatar | **Keep** | `ChangeAvatarScreen` is built. |
| K5 Equipment at home | **Fold** (Batch B) | Part of the same edit mode (equipment is a Where-and-when question). |
| K6 Health and injuries | **Park** | "Retake the questionnaire" already updates health answers through the doctor-approved questions, and today's pain goes through the check-in. A second place to edit health answers needs the owner and doctor, and the health check still has an open bug (pregnancy route loop, `BUILD_STATE.md`). |
| K7 Reminders | **Fold** (Batch C) | A "Reminders" card inside `MeScreen`: two switches that really schedule phone notifications. |
| K8 Appearance and language | **Park** | One theme and one language exist, so there's nothing to choose. Dark mode and languages are later tasks (build guide 10). |
| K9 Privacy and data | **Queued** (build queue item 9, 4 Dec 2026) | Download and delete are possible now that accounts exist (2 Dec 2026). Earlier note: "Help improve" has no analytics behind it; download and delete need accounts (not built). Neither can work live yet. |
| K10 Account | **Partly built; rest queued** (build queue items 5 and 9) | `AccountScreen` exists (sign-up, code, sign-in, sign-out, 2 Dec 2026); password change, recovery and the account's privacy controls are queued. |
| K11 Help and safety | **Queued** (build queue item 9, with the owner's FAQ answers) | Earlier note: No approved help text yet. The emergency line already shows where it matters (check-in, "Something hurts", the on-hold card), and Library lessons l05 ("Sore muscles or pain?") and l06 ("When to stop") cover the basics. |

### Library (build guide Task 9, prototype Area H)

| Planned | Decision | Where it goes, or why it's parked |
| --- | --- | --- |
| H1 Lessons list | **Fold** (Batch A) | `LibraryScreen` shows only the first 5 lessons today (`lessons.lessons.slice(0, 5)`), so 20 of 25 can't be opened (VERIFIED). Show all 25, grouped by module, inside the same screen. |
| H2 Beginner course | **Fold** (Batch A) | Lessons 1 to 5 (owner, 29 Nov). The built "Beginner lessons" card already lists `l01` to `l05`: improve it into the course (progress, the "Make it harder" note). No new screen. |
| H3 Reader, H4 Quiz | **Keep** | Built. |
| H5 Style previews | **Park** | No other style works yet, and "Your goal" in sign-up already shows the 6 as "Coming soon". A preview page with nothing to start isn't live. |
| H6 Equipment pages | **Fold** (Batch A), text **parked** | The useful, live part (which moves use an item) becomes an equipment filter on the Library's exercise list. The setup and safety text waits for the trainer (`Design source/ui-2.0-prototype/HANDOFF.md`, section 3); the "Trainer's instructions go here" box already shows in the player (E6). |
| H7 "Make it harder" | **Keep** | Built (gated on `l01`, `l03` and week 4). |

### Sign-up (build guide Task 10, prototype Area C)

| Planned | Decision | Where it goes, or why it's parked |
| --- | --- | --- |
| C1 Before the health questions | **Park** | An extra screen in a sign-up that was just shortened; its text is a legal-review draft, and its "You can skip any question" line is out of date (skips were removed 29 Nov). |
| C2 Pregnancy and after-birth follow-ups | **Keep** | Built in `HealthCheckScreen`. |
| C3 Waiting for clearance | **Keep, no change** | Today's built on-hold card already does this (Fola, the reason, the emergency line on `see_doctor`, "My doctor has cleared me", "Update my answers", the Library link). An after-birth "I've been cleared" button needs the owner and the doctor. |
| C4 Equipment | **Keep** | Built in `WhereAndWhenScreen`. |
| C5 Body picture, C6 Strength check | **Park** | C5 waits for the owner's go-ahead (`react-native-svg` is installed since 4 Dec 2026); C6 is a proposal for the owner and trainer. |
| C7 Making your plan | **Keep** | Built (`DailyHabitsScreen`, "making" step). |
| C8 Reminders opt-in | **Fold** (Batch C) | A one-time card on Today after the commit (section 2). Not a sign-up screen. |
| Merge stairs, floor and one leg into one screen | **Park** | The merged screen is a trainer draft, and the half-done attempt broke sign-up. Restored as three questions. |
| Merge where + quiet, and days + minutes | **Park** | Changes the owner-approved "one question at a time" layout; doesn't cut any question. |
| Cut "tried before" and "what made you stop" | **Park** | Needs the owner and the trainer (`Sign-up redesign (29 Nov 2026).md`, section 6). |
| Move or cut the sleep questions | **Park** | The owner's choice; `DailyHabitsScreen` still asks them and makes the plan. |

### New features (owner, 28 Nov 2026; `Gemini UI brief - new features (28 Nov 2026).md`)

| Planned | Decision | Where it goes, or why it's parked |
| --- | --- | --- |
| P Points | **Fold** (Batch D) | The Points tab in `ProgressScreen`, one line on "Workout complete" (E9), and the "Full week" moment inside the weekly review's forest result. The review already opens right after the last planned session of the week (owner, 28 Nov), which is exactly when a full week happens, so no extra screen. |
| P Leaderboard rows | **Park** | Needs accounts. |
| Q Daily tips | **Fold** (Batch E), waits for content | A card on Today and a "Tips" section in Library, with the full tip opening in place. `Written content/tips.json` doesn't exist yet: build when it does. |
| R Morning pop-up and notifications | **Fold** (Batch C) | A bottom sheet on Today (like "Make today work") and real 8:00 notifications on phones. |
| S Progress photos | **Park until the owner approves the packages** (Batch F) | A "Photos" tab inside `ProgressScreen`; the camera view is the one screen it really needs. |
| T Food scanner | **Park until the owner approves the packages and a food database** (Batch F) | A "Food" section inside Library; the barcode camera is the one screen it really needs. |
| U Run tracking | **Park until the owner approves the packages** (Batch F) | Opens from the walk and jog moves inside the built workout player; one full-screen run view. |

## 6. What to build, in this order (decided by Claude, 29 Nov 2026; all six batches built by 4 Dec 2026)

Smallest and safest first; each batch works live on its own. One batch at a time; tests, browser check, `BUILD_STATE.md` and a commit after each (`docs/AI_RULES.md`, rule 3).

### Batch A. Library: every lesson, the beginner course, and an equipment filter

All inside `LibraryScreen.tsx`. No new screen, no new route.

1. **Section chips** under the title: `Exercises` (selected first), `Lessons`, `Focus workouts`. One section shows at a time. The search, the focus tiles and the exercise list stay exactly as they are, inside their sections. (Batch E adds `Tips`.)
2. **Beginner course** at the top of Lessons: the built "Beginner lessons" card becomes "Beginner course", lessons `l01` to `l05` in order, with "{n} of 5 done" from `utils/lessonProgress.ts` and one `Note tone="info"`: lessons 1 and 3 unlock "Make it harder" from week 4 (the built gate, `l01` and `l03`). Keep the rows as they are (book icon, title, Read or Not read, the number of questions). Don't show minutes: `lessons.json` has no reading time.
3. **Every other lesson** below it (`l06` to `l25`), grouped by the `module` field with an `Eyebrow` per module (Your body and safety, How movements work, Goals, Progress, Special groups), same rows. Keep the "draft" note.
4. **Equipment filter** in Exercises: a row of `Chip`s for the six V1 items (Sturdy chair, Wall, Table or counter, Doorway, Step or stairs, Backpack) that narrows the list to moves using that item (`Exercise.equipment`), combined with the search. One chip at a time; tap again to clear. Counts in the library (VERIFIED): chair 13, backpack 7, wall 5, table or counter 3, doorway 2, step 1.
5. **Check:** all 25 lessons open; the course count changes after reading a lesson; each equipment chip shows its count.

### Batch B. Change my days, time or equipment (inside the built sign-up screen)

1. **Me:** one new `RowLink` between "Your plan" and "Change my avatar": icon `swap`, "Change my days, time or equipment", sub "Where you train, equipment, quiet, days and minutes", opening `navigation.navigate('WhereAndWhen', { edit: true })`.
2. **`WhereAndWhenScreen.tsx`, edit mode only** (when `route.params?.edit` is true):
   - start from the saved answers (`useUser().answers`: `where`, `equipment`, `quiet`, `days`, `minutes`) instead of the sign-up defaults;
   - on the last question, call `regeneratePlan({ where, equipment, quiet, days, minutes }, await getProgressionState())` and then `navigation.goBack()`, instead of going to `DailyHabits`;
   - **pass the progression state** (`getProgressionState()` from `utils/progressionSync.ts`), as `WeeklyReviewScreen` and `WelcomeBackScreen` do: without it the server builds the plan from the answers alone, at the starting level, so someone who has stepped up would drop back (VERIFIED by reading `regeneratePlan` in `utils/UserContext.tsx` and `fetchPlan` in `utils/planEngine.ts`);
   - `regeneratePlan` doesn't throw: it saves the new answers first, then puts any server error in `regenerationError` (from `useUser()`). If that's set after the call, stay on the screen and show it in a `Note tone="warn"` with "Try again";
   - the questions, wording, Fola's lines and the sign-up path stay exactly as they are.
3. Days stay 2 to 5 (the engine's limit).
4. **Check:** with a plan, change days from 3 to 4 in Me; Today and Me show 4 days and the same level; a full sign-up still ends at the commit screen.
5. **Also check (NEEDS CONFIRMATION, found while reading):** Today's "My doctor has cleared me" and "switch focus" (`App.tsx`, lines 123 and 132) call `regeneratePlan(updated)` without the progression state too. Tell the owner whether that resets a stepped-up level; don't change it without their OK.

### Batch C. Reminders that really arrive, and the morning sheet

**Facts (VERIFIED in `node_modules/expo-notifications`, SDK 58):** daily and date triggers exist (`SchedulableTriggerInputTypes.DAILY`, `DATE`); **on the web, `scheduleNotificationAsync` throws "unavailable"** (the web scheduler is an empty stub). So phones get real notifications; the web gets the in-app morning sheet only. Whether local notifications work in **Expo Go on the owner's iPhone** with SDK 58: NEEDS CONFIRMATION (test it first, before the rest of the batch).

1. **`utils/reminders.ts`** (new, with tests that mock `expo-notifications`):
   - settings `{ morning: boolean, checkin: boolean }`, saved under a new `STORAGE_KEYS.REMINDERS`, **both off until the person turns them on**;
   - `requestPermission()`; `scheduleWeek(plan, settings)`: cancels this app's earlier reminders and schedules the next 7 mornings at **8:00 local time** (fixed, owner 28 Nov), one notification a morning at most (encouragement and the check-in nudge combine on the same morning, brief R2); on a workout day it names today's session and minutes, on a rest day it's the check-in nudge;
   - call `scheduleWeek` when the app opens, after a plan change, and after a check-in or workout (so the text stays right);
   - does nothing on the web (`Platform.OS === 'web'`).
2. **Notification text:** there's no approved list yet. Until the owner approves lines, use only the brief's R2 lines, shown to the owner first as "draft" (for example "Your 20 min session is ready. Check in first so it fits how you feel." and "Rest day. A 1-minute check-in keeps your streak on track."). NEEDS CONFIRMATION before release.
3. **Today, one-time opt-in card** (`App.tsx`, after the commit, when no reminder choice is saved yet, never on top of the on-hold card): "Morning reminders" with the line "Every day at 8:00 am, your time.", a `Button` "Turn on reminders" (asks the phone's permission, then saves both on and schedules) and a ghost "Not now" (saves both off). Shown once. On the web it says reminders arrive on the phone app and offers only "OK" (no dead button).
4. **Me, "Reminders" card** (`MeScreen.tsx`): two `OptionCard`s, "Morning encouragement" and "Check-in and workout reminder", each with `tag` On or Off, and `Note tone="info" icon="clock"` "Every day at 8:00 am, your time." If the phone's permission is **denied**, a `Note tone="warn"`: notifications are off in the phone's settings. On the web, the card says reminders work in the phone app and shows no switches.
5. **Morning sheet on Today** (brief R3 and R4; the same modal look as `MakeTodayWorkSheet`): the first time the app opens each day at or after 8:00 local time, with Fola (`talk`), today in one line ("Today: {session}, {minutes} min"), the streak pill, one main button ("Check in", or "Start workout" once checked in) and a ghost "Later". Save the date it was shown. Never on top of the on-hold card; not when today's session is done; on a check-in rest day "Rest day for your health. Your streak is safe." with no workout button; after yesterday's pain or safety stop, "How are you feeling today?" and "Check in" only. **No encouragement line until there's an approved list** (the sheet still works without it).
6. **Check:** on the iPhone in Expo Go, turn reminders on and receive a test notification (temporarily schedule one a minute ahead, then put it back to 8:00); in the browser, the morning sheet opens once a day and never over the on-hold card.

### Batch D. Points

> **Built 4 Dec 2026 by Claude** (it had been left out: an earlier note used "Batch D" for a temporary test-notification button). Files: `utils/points.ts`, `components/PointsPanel.tsx`, and one addition each in `ProgressScreen.tsx`, `WorkoutScreen.tsx` (E9 line), `WeeklyReviewScreen.tsx` (Full week card), `CheckinScreen.tsx`, `utils/lessonProgress.ts` and `utils/streaks.ts`. No new screen or route. Details and evidence: `docs/BUILD_STATE.md`, row "App: points (04 map Batch D)".

1. **`utils/points.ts`** (new, with `utils/__tests__/points.test.ts`), the approved table (Gemini brief area P; `Backend and database.md` section 8): planned sessions share 60 a week (2 days = 30 each, 3 = 20, 4 = 15, 5 = 12); +1 per planned session once the session streak is 3 or more; week streak bonus `5 + Math.floor(weekStreak / 4)` once per full week, no top limit; check-in 1 (up to 6 a week); rest-day walk 2 (up to 3 a week); weekly review 3 (once a week); first read of a lesson 2 (up to 3 a week); first pass of a quiz 3 (up to 3 a week); 0 for everything else. The tests must give the brief's two totals: **96** for a perfect first week with 3 planned days, **111** after a year of full weeks.
2. **Rest-day walk:** nothing logs one yet (VERIFIED by searching the code), so it counts 0; say so on the Points tab only if it matters, never show a way to earn it that doesn't exist.
3. **Progress › Points** (`ProgressScreen.tsx`, around lines 590 to 640, which still says "60 base · 117 max"): replace that content with brief P1: this week's total, the streak bonus, "How you earn points" rows with icon wells (only actions that exist), the 5 → 6 → 7 step graph drawn with views and "you are here", "What never earns points" with "so nobody is pushed to overtrain", and the four states.
4. **"Workout complete"** (`WorkoutScreen.tsx`, E9, around line 378): one line under the streak, for example "+20 workout · +1 streak bonus". Nothing after an extra workout.
5. **Full week** (`WeeklyReviewScreen.tsx`, its forest result): when the week just reviewed had every planned session done, add "Full week done", "Week streak: N" and "+N streak bonus". Nothing when the review opened because the week ended without every session.
6. Teens see Points like everyone (there's no leaderboard to hide yet).

### Batch E. Daily tips (when `Written content/tips.json` exists)

1. Build against part 4 of `Written content/Tip library prompt (28 Nov 2026).md`. Never write tips; test data is labelled "example". Until the file exists, nothing shows (no empty card).
2. **`utils/tips.ts`** with tests: pick one tip a day matched to the person and to today, no repeat within a year, never a weight-loss or calorie tip for a teen.
3. **Today:** a `Card` below the `StreakCard` (`App.tsx`, around line 389): `Eyebrow` "Tip of the day", topic icon, title, 1 to 3 sentences, "Save" and "More tips".
4. **Library › Tips** (a fourth chip): today's tip, past tips by date, a "Saved" chip and topic chips; tapping a tip opens it in place, with its linked lesson or exercise.

### Batch F. Photos, food scanner, run tracking: ask the owner first

All three need new native packages (camera and barcode scanning, location, speech, keeping the screen awake) and the food scanner needs an outside food database (Open Food Facts suggested; its Nigerian coverage is NEEDS CONFIRMATION). Build guide 4.2: ask first, with the package names and the versions `npx expo install` picks. Screen-off run tracking needs a development build and an Apple Developer account, which the owner can't pay for yet, so V1 keeps the screen on (owner, 28 Nov). When approved, follow the brief's areas S, T and U, inside the places in section 5, and keep their rules: teens never see photos and get food facts only; no share buttons, no "before and after", no comments on the body; corner marks on the camera, never a body outline; photos and routes stay on the phone; no points for scans or photos; no red warnings or "bad food".

## 7. The building blocks (VERIFIED by reading the files)

```tsx
import { Adire, Card, Eyebrow, Icon, IconWell, Note, Page, Pill, RowLink } from '../components/ui';
import { Button, Chip, GuidedScreen, Hint, OptionCard, SECTIONS, useReaction } from '../components/Guided';
import { Ayo, Speech } from '../components/Guide';
import { radius, space, type, useTokens } from '../theme';
```

`Button`, `OptionCard` and `Chip` live in `components/Guided.tsx`, **not** in `ui.tsx`.

| Piece | Props, exactly as in the code | How to use it |
| --- | --- | --- |
| `Page` | `children, gap = 14, padTop = 20, style, bg` | Draws the orchid board behind the scroll unless `bg` is given. Tab screens use `padTop={insets.top + 18}`; pushed screens under the stack header keep the default. |
| `GuidedScreen` | `section, sectionIndex?, step?, steps?, say, sub?, mood?, reaction?, onBack?, big?, children, footer?` | Orchid board, back arrow, progress bar (only with `sectionIndex`), Fola and `Speech`. |
| `OptionCard` | `title, detail?, tag?, selected?, disabled?, icon?, onPress` | There's no switch component: for on/off use `selected` with `tag={on ? 'On' : 'Off'}`. |
| `Chip` | `label, selected?, onPress` | In a row: `{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }`. |
| `Button` | `label, onPress, variant?: 'primary' \| 'ghost' \| 'mint' \| 'glass' \| 'danger', disabled?, icon?` | Primary at most once per screen; mint and glass only on forest. |
| `RowLink` | `icon, iconBg?, iconColor?, title, sub?, onPress, label?` | Only for rows that open something real. |
| `Note` | `tone: 'info' \| 'protect' \| 'warn' \| 'danger' \| 'ok' \| 'lighter', title?, children, icon?` | |
| `Pill` | `label, tone?: 'glass' \| 'lighter' \| 'streak' \| 'soft' \| 'plain', icon?` | `glass` only on forest; `lighter` is the dashed draft look. |
| `Adire` | `style, children` | Forest with the pattern, at most one per screen. |
| `Ayo` (draws **Fola**, the guide's name since 4 Dec 2026) | `mood: 'idle' \| 'talk' \| 'nod' \| 'hop' \| 'think' \| 'care' \| 'cheer' \| 'serious'`, `size` | Never on a data or privacy-only screen; never `cheer` on a health answer. |
| `Eyebrow` | `children, color?` | Upper-cases by itself: write "Beginner course". |
| `Icon` names | `home chart play check shield clock swap calendar info alert back chevron heart book down search lock star close person redo` | Need another (bell, bookmark, camera)? Add a 24px path to `PATHS` in `ui.tsx`. Icons draw on the web and, since 4 Dec 2026, on phones too (`react-native-svg`). |
| Colours and type | `const t = useTokens();` and `type.*` from `theme.ts` | Never type a hex colour. |

**Navigation:** if a batch ever does need a screen, add it as a `Stack.Screen` in `App.tsx`; pushed screens cover the tab bar by themselves. Never add a `Tab.Screen`.

**Copy (build guide section 8):** no emoji; sentence case; digits; "you" for the app, "I" for Fola; buttons start with a verb. Never write health, exercise-safety, food, legal or tip wording yourself.

**Data (VERIFIED):** `useUser()` (`answers`, `plan`, `regeneratePlan`, `saveAnswers`) from `utils/UserContext.tsx`; `STORAGE_KEYS` in `utils/storage.ts`; lessons via `loadLessons()` in `data/exercisesData.ts` (25 lessons, field `module`), progress in `utils/lessonProgress.ts`; `Exercise.equipment: string[]`; age via `ageOn()` in `utils/planEngine.ts` (private: export it rather than writing a second one); plan statuses in `utils/planEngine.ts` line 83.

## 8. Report after every batch

1. Files changed (and any screen or route added: there should be none until Batch F).
2. The last lines of `npx tsc --noEmit -p .` and `npx vitest run`.
3. A browser check at 375x812 of every changed screen, with a screenshot and no console errors; for Batch C, the iPhone result too.
4. Which protected files were touched, and how each change makes the screen better.
5. Any text that isn't from an approved source (marked draft), and open questions in one numbered list.
6. `docs/BUILD_STATE.md` updated, and the batch committed on `dev`.

## 9. Open questions for the owner

1. **Batch C notification text:** approve the brief's R2 lines as the first reminder text, or send your own?
2. **Batch C:** who writes and approves the morning encouragement lines? (The sheet works without them.)
3. **Batch F:** approve the camera, location, speech and keep-awake packages, and a food database?
