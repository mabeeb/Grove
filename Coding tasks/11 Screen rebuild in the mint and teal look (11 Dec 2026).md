# 11 Screen rebuild in the mint and teal look (11 Dec 2026)

**This replaces the old pencil-garden rebuild plan** (files 05, 07, 08 and 10 were deleted on 11 Dec 2026). **Everything routes to this look** (owner, 11 Dec 2026: "delete the old ui, we gon route everything to the new ui"): the UI 2.0 prototype (`Design source/ui-2.0-prototype`) is deleted, and the forest "UI 2.0" look in `theme.ts` and `components/ui.tsx` is replaced screen by screen by this file. Older docs (03) that point to the prototype or to `04 UI map` are out of date on the look; this file wins. It's the last task in the queue: `Coding tasks/06 Finish plan with direct instructions (10 Dec 2026).md`, item 11.

**Owner, 11 Dec 2026:** "yes and let's implement this, so now we have to update the UI using the new design ... rebuild [the] build doc so I can have Gemini do that." Earlier the same day:
- the colours: background `#ECF5EF`, accent `#0D9488` (picked in the colour picker);
- "the button have glass effect that feels like touching water when you tap it";
- "don't make the water glass the app['s] whole identity, it's to be used as design ... buttons, pop[-ups], small small things";
- "rebuild the sign in, welcome, sign up, forget password, everything, then link to questionnaire, so sign up or sign in first always".

**The blueprint is built and approved:**
- the signed-out pages: `apps/web/screens/AuthScreen.tsx`;
- the shared pieces: `apps/web/components/auth/*`.

Run the app signed out (`./start-workout-app.sh`, then `http://localhost:8081`) and tap through welcome, sign in, sign up, the code step and "Forgot password?" before you start. Reference pictures:
- `Coding tasks/UI compare pictures/D1 New look sign-in pages.png`;
- `D2 New look Today (prototype).png`;
- the owner's generated pictures, made with file 12.

**Rules for this task**
1. **Change the look only.** Keep the same logic files (`utils/*`), wording, navigation and tests. If a screen mixes logic and look, move the look into components; don't rewrite the logic.
2. **One screen per step.** The owner tests each one on the iPhone before the next (owner, 9 Dec 2026).
3. **Nothing in this file is wording.** Every word on every screen stays as it is today. New words are drafts for the owner.
4. **Glass is a detail, not the look.** Pages are pale mint with white cards. Glass goes only on buttons, the floating tab bar, round icon buttons, pop-ups, sheets and small chips.
5. **No dead buttons, and calm mode everywhere.** When the phone asks for less motion, there are no ripples and nothing moves.

---

## 1. Ask the owner before you start (one numbered batch)

1. **Fola:** keep today's Fola in the sign-up questions and Welcome back only, smaller (64 points)? (Default: yes.)
2. **Warning colour** for "on hold" and "lighter day": amber text `#B45309` on `#FFF7E6`? (Default: yes; draft.)
3. **Dark mode** stays out? (Default: yes, light only.)

---

## 2. The design system (copy it exactly from what's built)

### 2.1 Colours (`components/auth/look.ts`, `AUTH`)

| Name | Value | Use |
| --- | --- | --- |
| `bg` | `#ECF5EF` | every page's background |
| `accent` | `#0D9488` | main buttons, selected things, done marks, highlights, the welcome arc |
| `accentLight` | `#14B8A6` | top of the button sheen |
| `accentDark` | `#0B7C72` | text links (darker, so they're readable) |
| `ink` | `#111827` | titles, main text, numbers |
| `ink2` | `rgba(17,24,39,0.66)` | body sentences, labels |
| `ink3` | `rgba(17,24,39,0.45)` | hints, disabled |
| `card` | `#FFFFFF` | every card |
| `field` | `#F7FAF9` | boxes, empty day circles |
| `chip` | `#F2F8F6` | small tiles inside cards (fact chips, stat chips) |
| `line` | `rgba(17,24,39,0.10)` | box borders, dividers |
| `ring` | `rgba(13,148,136,0.18)` | the focus ring around a box being typed in |
| `danger` / `dangerBg` | `#B42318` / `#FEF3F2` | alert notes, "Delete", "Sign out" |
| `infoBg` | `rgba(13,148,136,0.08)` | info notes |
| warning (question 2) | `#B45309` on `#FFF7E6` | "on hold", "lighter day" |
| streak flame | `#F97316` | the flame icon only |

Status is never shown by colour alone: always an icon and words too.

### 2.2 Type (`theme.ts` `fonts`: Bricolage Grotesque for titles and numbers, Inter for text)

| Use | Size / line height | Font | Colour |
| --- | --- | --- | --- |
| Welcome hero | 64 / 62, letter spacing −2.4 | Bricolage 700 | ink (second line accent) |
| Page title | 42 / 46, −1.4 | Bricolage 700 | ink |
| Card title (today's session) | 34 / 36, −1 | Bricolage 700 | ink |
| Greeting on the main tabs | 24 / 28, −0.5, with a 13 date line above it | Bricolage 700 | ink |
| Section title in a card ("This week") | 16, weight 700 | Inter | ink |
| Big numbers | 56, 40 or 30, −1.2 | Bricolage 700 | ink, with a 13 label under it |
| Body | 16 / 23 or 15 / 21 | Inter 400 | ink2 |
| Notes, labels above boxes | 13 / 18, labels weight 600 | Inter | ink2 |
| Small labels (tab names, chip labels) | 11 or 12, weight 600 | Inter | ink2, accent when selected |
| Buttons | 17, weight 700 (14 when two share a row) | Inter | white on teal; ink on glass |
| Links | 15, weight 700 | Inter | accentDark |

Nothing is smaller than 11, and boxes use 16 (so Safari doesn't zoom in).

### 2.3 Shape, space, shadow

- **Side padding:** 18. Content column at most 440 wide on phones, 720 on laptops, centred.
- **Spacing between cards:** 12.
- **Card padding:** 20 (14 for small tiles).
- **Corners:** big cards 28, small cards and tiles 20 to 24, boxes and chips 16, the code boxes 14, round buttons are circles.
- **Card shadow:** `0 1px 2px rgba(17,24,39,0.04), 0 14px 34px rgba(20,90,70,0.10)` (`cardShadow` in `look.ts`; the phone version is there too).
- **Page glows:** two soft teal glows (`Glow` with `GLOW_LEFT_TOP` or `GLOW_RIGHT_TOP` in `AuthForms.tsx`), behind the top of the page and one lower corner. Busy reading pages (lessons, help, admin tables) get one glow at the top only. The rings and arc appear on the welcome page only.

### 2.4 Glass and water (the detail that makes it feel alive)

- **`LiquidButton`** (`components/auth/LiquidButton.tsx`) is every button:
  - `primary`: teal glass with a light top edge;
  - `glass`: clear frosted white;
  - `round` with `icon`: back, avatar, close, and small icon buttons.
  - On press it squishes to 96.5 %, two rings ripple from the finger, and it springs back. In calm mode there's none of this.
- **Floating tab bar:** a frosted glass pill, 16 from the bottom and the sides, with a white bubble behind the current tab that springs across when the tab changes.
- **Sheets and pop-ups** ("Make today work", the morning sheet, "Something hurts", confirmations, toasts): frosted glass panels rising from the bottom. On the web: `backdropFilter: blur(22px) saturate(160%)` with `rgba(255,255,255,0.6)`. On phones: `rgba(255,255,255,0.92)`, or `expo-blur` if the owner OKs adding it.
- **Small chips** (filters, choices, tabs inside a page): white glass with an accent ring when selected.
- **Never glass:** cards, boxes, lists, page backgrounds.

### 2.5 Pieces

**Already built** (`components/auth/`; reuse them, don't redraw):
- `LiquidButton`;
- `Field` (box with a label, focus ring and an eye button for passwords);
- `Card`, `Note` (alert/info), `TextLink`, `Tick`, `CodeInput`, `PasswordRule`;
- `Glow`;
- `look.ts`;
- the date picker with `tint={DATE_TINT}`.

**To build first**, in `apps/web/components/ui2/` (step 1 of section 4):
1. `AppPage`: background `bg` and the glows, safe areas, scrolling, keyboard handling, the optional header (2), room for the floating tab bar.
2. `PageHeader`:
   - main tabs: a 13 date line, a 24 greeting or title, and the round glass avatar (40) on the right, which opens Me;
   - inner pages: the round glass back button and a 42 title, or a 24 title when the page is busy.
3. `GlassTabBar`: section 2.4, wired to React Navigation's tab bar (replaces `components/AppTabBar.tsx`'s look). Laptops: a frosted glass side panel 248 wide with the same bubble.
4. `StatTile`: a white tile with a big number (30), an optional icon, and a 13 label.
5. `WeekStrip`: seven day circles 36 with letters under them.
   - Done: teal fill and a white tick.
   - Rest: a grey `field` circle with a dash.
   - Planned: an outline.
   - Today: an accent ring with a gentle pulse (still in calm mode).
   - It replaces the streak card's dots.
6. `ChoiceChip`: a glass chip, 44 high, accent ring and tick when chosen. It replaces `Chip`.
7. `OptionCard`: a white card with a 17 title, a 13 note, and an accent ring and tick when chosen. It replaces the sign-up questions' option cards.
8. `ListRow`: a 38 icon tile in `infoBg`, a title (15, 700), a 13 line, a chevron, and dividers between rows. It replaces `RowLink`.
9. `GlassSheet`: a bottom sheet (section 2.4) with a handle and a 24 title. It replaces the bottom sheets.
10. `ProgressBar`: a 6-high bar in `field` with a teal fill.
11. `Segmented`: tabs inside a page as a glass track with a white sliding bubble (Progress, Library, Leaderboard).
12. `Toggle`: a teal switch.
13. `BigNumber`: a 56 or 40 number with its label, for timers, run and stats.

Every new piece: memo, a screen-reader label, 44 × 44 tap targets, calm mode, and a Vitest test where it has logic.

### 2.6 Motion

- **Pages:** a page arrives by rising 24 points and fading in (0.45 s); this is already in `AuthScreen`'s `Layer`.
- **Buttons:** the ripple and spring of section 2.4.
- **Small touches:**
  - numbers count up when they change;
  - a ticked day pops (scale 1.15 → 1);
  - the tab bubble springs across.
- **Calm mode:** nothing moves; pages switch at once.
- **Speed:** use the native driver, never animate layout, memo the moving parts.

### 2.7 Rules carried over from the deleted old-look docs (11 Dec 2026)

`Look and feel.md`, `Design references.md` and `Gemini UI brief - new features (28 Nov 2026).md` were deleted (owner: "if the function is needed and implemented in the new UI, yes delete"). What they held that still applies is here.

**Readable and easy to use** (from `Look and feel.md`):
- Contrast (WCAG 2.2 AA): small text at least 4.5:1 on its background; large text (24, or 19 bold), icons and box borders at least 3:1. Check every new colour pair.
- Tap targets at least 44 × 44; main buttons 56 tall.
- A visible focus ring on everything you can tab to on a laptop.
- Typing boxes use 16-point text, so iPhones don't zoom in.
- Red only for stops, warnings and delete, always with an icon and words, never colour alone.
- Colours come from tokens (`look.ts`), never a hex typed inside a screen.
- The rest timer never flashes.

**Asks and prompts** (from `Design references.md`):
- Never ask for notification permission on arrival: show the app's own explanation first, and the phone's prompt only after "yes". After "Not now", don't ask again; the option stays in Me › Reminders.
- Offer "Add to home screen" after a meaningful step (the plan is ready), not on first load; on laptops, an "Install app" entry in the menu.
- The rest state: a big countdown, −15 s and +15 s on either side of "Skip rest", and what's next underneath; Pause, Skip rest and End workout clearly apart.
- Long sign-up questions feel lighter: a one-line "Why we ask", answers saved as they go, and the short "Building your plan" moment.
- Dark mode, if it comes back (question 3): follow the phone by default, with Light and Dark in settings; dark backgrounds are tinted greys, never pure black.

**Product rules every screen keeps** (from the Gemini brief, section 2):
- Never invent exercises, numbers, rules or features; examples are labelled "example".
- Safety screens are calm and give one next step; emergency lines give the number ("Call emergency services (112 in Nigeria)"). Never celebrate a health answer.
- Health answers are saved to the account (owner, 11 Dec 2026), except for teens without a parent's OK, whose answers stay on the phone.
- Community and leaderboard show the nickname only: never age, location, level, plan, health answers, photos, email or real name.
- Progress photos and run routes stay on the phone: never uploaded, shared, or on a share card.
- The avatar is never a photo and never changes body shape. Mock-ups use made-up names and grey placeholder figures.
- Teens (13 to 17): no leaderboard, no community, no progress photos; the food scanner shows information only. Hidden, not locked.
- Pregnancy and after birth: no progress-photo reminders, never "eat less", easy-pace running cues only; the warning signs always come first.
- 65+ and Gentle: walking cues unless the plan says jog.
- No guilt or fear ("You'll lose your streak!", "No excuses"); never push after pain, a safety stop, or a rest day from the check-in. No "good food"/"bad food", no body-shape talk, no supplements.
- The new features of the brief (points, tips, morning pop-up, photos, food scanner, run) are already built; their new-look pictures are prompts 37, 50, 61 to 65, 75 and 76 in file 12. The AI coach (version 2) is in `New features plan (28 Nov 2026).md`, section 3.

---

## 3. The frame

- **Tabs:** Today, Progress, Library, Me (today's names) in the `GlassTabBar`. Icons: today's `Icon` paths, 22, in ink2, or accent when selected.
- **Stack screens:** hide React Navigation's grey header everywhere and use `PageHeader` instead.
- **After sign-in:** the questionnaire opens first when it isn't done (already built: `App.tsx` `MainApp`). Don't change it.

---

## 4. Order of work

1. ~~Delete the old pencil-garden files.~~ **Done 11 Dec 2026** (owner: "first delete all the old UI screens and prompts and codes"): `screens/WelcomePreview.tsx`, `components/welcome/*`, `assets/welcome/*`, the Cinzel fonts and the date picker's pencil look are gone. The painted coin is kept as `assets/brand/coin.png`.
**Owner, 11 Dec 2026 (asked: rebuild first, or finish the tasks first?):** "yes" to: the pieces first, then the remaining tasks built with them, then the restyle. In file 06 that's queue item 1b, then items 2 to 10, then item 11.

2. **Now (queue item 1b):** build the pieces of section 2.5, with a test page that shows each one. Remove the test page after the owner's OK.
3. **During queue items 2 to 10:** every new screen (section 5.11 and the admin site, section 6) is built with these pieces, in the new look.
4. **Last (queue item 11):** the frame (section 3), then the existing screens of section 5, in this order:
   - Today; Check-in; the workout player and Run;
   - Progress (with photos); Library (with lessons, focus, food);
   - Weekly review and Welcome back; Me (with Account and the planned Me items);
   - the sign-up questions;
   - the new screens of items 5 to 9;
   - last, the admin site.
5. After each screen:
   - `tsc`, `vitest`, the API tests, and a web export;
   - screenshots at 390 × 844 and 1440 × 900;
   - the owner's iPhone test.

---

## 5. Every screen

"Today's words" means: keep every word in the file as it is. The section headings name each screen's file(s).

### 5.1 Signed out: done
`AuthScreen.tsx`. Don't change it except to fix bugs.

### 5.2 Today (`App.tsx` Home, `components/StreakCard.tsx`, `MakeTodayWorkSheet.tsx`, `MorningSheet.tsx`)

**Top to bottom:**
- `PageHeader` (date, "Good morning, <name>" in today's words, avatar).
- **Session card:**
  - a 13 accent label ("Today · <day>", today's words), the session name at 34, and the first moves in 14;
  - two `BigNumber`s: minutes and moves;
  - a row of two `LiquidButton`s: primary "Check in and start" (play icon) and glass "Make today work".
- **Two `StatTile`s:** the flame with the streak number, and "x of y done this week" (today's words).
- **"This week" card** with a `WeekStrip`, and "Rest days never break your streak" if today's file has it (otherwise none).
- **Tip of the day** card (an "i" tile and the tip).
- `ListRow`s: Your plan, Library.
- The photo day card (adults): a white card with a small coin, the line, and a glass button.

**States** (each a version of the session card):
- **Rest day:** the "Rest day" title and today's line, no buttons.
- **Plan on hold:** a warning note with today's words, and the main button "My doctor has cleared me".
- **Done for today:** a teal tick badge, "Done" (today's word) and the next session's day.
- **New person:** today's welcome card with "Let's start".
- **Focus unavailable:** today's note.
- **Offline / waiting to sync:** a small note under the header.
- **Loading:** three pulsing dots in the card.
- **Error:** an alert `Note` plus a "Try again" link.

**Sheets:** "Make today work" (six `OptionCard`s), the morning sheet and the reminders card, all as `GlassSheet` or a card with glass buttons.

### 5.3 Check-in (`screens/CheckinScreen.tsx`)
- `PageHeader` (back, today's title).
- **One card per question** (energy, sleep, body, soreness): a 16 question and a row of five `ChoiceChip`s.
- Pain areas as `ChoiceChip`s; "Go lighter today" as `Tick`; the main button at the bottom.
- **"Today, adjusted":** a `GlassSheet` with the changes as rows.
- **Rest and safety stop:** a card with a warning badge, today's title and lines, an info `Note` (streak protected) and the main button.

### 5.4 Workout player (`screens/WorkoutScreen.tsx`, `utils/workoutPlayer.ts`)
- **Move page:**
  - the picture or video in a 16:9 white card with corners 24;
  - the move name at 34, cue lines at 15;
  - sets × reps or the timer as a 56 `BigNumber`;
  - a `ProgressBar` for the session, "3 of 9" in 13;
  - the main button "Done", and links "Skip" and "Something hurts".
  - **Plain `bg` page, no glows** (the move needs calm).
- **Rest timer:** a 56 number inside a teal ring that empties, and a "Skip rest" link.
- **Something hurts:** a `GlassSheet` with today's choices as `OptionCard`s; a stop answer shows a danger card.
- **Rate the move:** three `ChoiceChip`s.
- **Workout complete:**
  - glows; a big teal tick badge;
  - "Workout complete" at 42;
  - the streak `StatTile` and the points line;
  - the main button, and the "Do an extra workout" link.
- **Rest-day page:** a card with today's words.
- Keep the screen-awake rules.

### 5.5 Run (`screens/RunScreen.tsx`)
- Time as a 56 `BigNumber` and distance at 40, in one card.
- Auto-pause as a warning chip.
- The main button Pause / Resume, and a danger glass button "End".

### 5.6 Progress (`ProgressScreen.tsx`, `PointsPanel.tsx`, `PhotosPanel.tsx`)
- `PageHeader` ("Progress"); three `StatTile`s; a `Segmented` control: Streak, Path, History, Points, Photos (adults).
- **Tabs:**
  - **Streak:** the month as small day circles, 7 columns.
  - **Path:** the weeks as connected teal nodes on a line, done ones filled.
  - **History:** `ListRow`s with the date on the left.
  - **Points:** the total as a 56 `BigNumber`, rows, and the "Full week" card with a teal tick.
  - **Photos:** album cards with three thumbnails and the coin watermark.
- **Photo capture:**
  - the camera full screen with a light body outline;
  - a glass strip at the bottom with three step dots and a glass shutter button.
- **Photo album:** a grid of white cards; tap for a slideshow.

### 5.7 Library (`LibraryScreen.tsx` and its screens)
- `PageHeader` ("Library"); a search `Field`; a `Segmented` control: Exercises, Lessons, Focus, Tips, Food.
- **Exercises:** equipment `ChoiceChip`s with counts, and rows with a 56 rounded thumbnail.
- **Lessons:**
  - a beginner-course card with a `ProgressBar` and "x of 5 done";
  - module titles at 16 with lesson `ListRow`s, a teal tick when read.
- **Focus:** five cards (Core, Glutes, Legs, Arms, Upper body), each with 10/20/30 `ChoiceChip`s; the "How are you feeling?" question first.
- **Tips:** the tip card.
- **Food:** a card with the "Scan a barcode" main button.
- **Exercise detail:** a picture card, the name at 34, numbered steps (a teal number disc 28), and safety alert `Note`s.
- **Lesson:**
  - reading text 17 / 26 in a white card;
  - pictures with corners 20;
  - "Mark as read" at the end;
  - one glow only.
- **Quiz:** one question per page; answers as `OptionCard`s (teal tick for right; danger ring and today's explanation for wrong).
- **Food scanner:** the camera with a rounded scan frame; results in a white card.

### 5.8 Weekly review and Welcome back (`WeeklyReviewScreen.tsx`, `WelcomeBackScreen.tsx`)
- **Weekly review:** a title, a `WeekStrip`, three `StatTile`s, the "Full week" card, the next week line, and the main button.
- **Welcome back:** Fola small (64), today's words in a card, restart choices as `OptionCard`s, and the main button.

### 5.9 Me (`MeScreen.tsx`, `ChangeAvatarScreen.tsx`, `AccountScreen.tsx`)
- **Top:** the avatar 88 in a white circle with an accent ring, and the nickname at 24.
- **`ListRow`s:** Your plan, Change my days, time or equipment, Reminders (card with `Toggle`s), Change my avatar, Retake the questionnaire, Account.
- **Change my avatar:** a 3-column grid of white tiles, an accent ring and tick on the chosen one.
- **Account:**
  - a card with the email (17) and name and date of birth (13);
  - the "Saved to your account:" info `Note`;
  - a danger glass button "Sign out".
- **Planned (queue item 9), same pieces:**
  - Change password (`Field`s with `PasswordRule`);
  - Download my data (card, button, status);
  - Delete my account (a danger card, today's 7-day note, a confirm `Field`);
  - Settings (`Toggle` rows);
  - Help and FAQs (rows that open to show the answers; the emergency line as an alert `Note`).

### 5.10 Sign-up questions (`OnboardingScreen`, `TeenConsentScreen`, `HealthCheckScreen`, `StartingPointScreen`, `YourGoalScreen`, `WhereAndWhenScreen`, `DailyHabitsScreen`, `CommitScreen`)
- **Every page:**
  - a `ProgressBar` at the top with the round glass back button;
  - Fola (64) with a speech bubble as a white card with a tail (question 1);
  - the question at 24 Bricolage;
  - answers as `OptionCard`s or `ChoiceChip`s;
  - the main button "Continue" (today's word), pinned at the bottom.
- **Health answers line (owner, 11 Dec 2026: "they stay on the account ... I've synced that"):** VERIFIED in `utils/cloudSync.ts` (`SYNC_KEYS` includes `USER_ANSWERS`), so the old line "Your health answers stay on your phone" was wrong. It now reads "Your health answers are saved to your account." in `OnboardingScreen.tsx` and `HealthCheckScreen.tsx`: DRAFT wording, NEEDS CONFIRMATION by the owner. Keep whatever the owner approves.
- **Stops** (under 13, "See a doctor first"): a danger card with today's words and the "Back" link. The Library stays open as today.
- **Commit:**
  - the plan-ready card with a `WeekStrip`;
  - streak goal `ChoiceChip`s;
  - **hold the coin:** the coin (140) in a white circle, and holding fills a teal ring around it (keep today's behaviour and the falling petals).

### 5.11 New screens (queue items 5, 6, 8, 9)
- **Leaderboard:**
  - `Segmented` (My group / My country / Everyone) and chips for This week / This month;
  - rows: rank (Bricolage 20), an initials circle, nickname, country, points and a small flame;
  - your own row pinned at the bottom with an accent ring;
  - **Join** page (a card, the nickname `Field`, the main button);
  - teen view (own points only); empty group.
- **Community:**
  - a feed of white post cards (initials, text, time, reactions as small glass chips: Well done, Strong, Keep going);
  - Report as a link;
  - the rules link.
- **Recover account and sign-in ended:** in `AuthScreen`'s look, built with `AuthPage`.

---

## 6. The admin site (`apps/admin`, laptop, staff only)

- **Theme:** the framework (Refine or React Admin, the owner's choice) themed with these colours and fonts, not hand-drawn:
  - background `#ECF5EF`, paper `#FFFFFF`;
  - text `#111827` and `rgba(17,24,39,0.66)`;
  - primary `#0D9488`, error `#B42318`, warning `#B45309`, success `#0D9488`;
  - headings in Bricolage Grotesque, body in Inter;
  - corners 16 to 24, the card shadow of 2.3.
- **Frame:** a frosted glass side panel 248 wide with the "Grove admin" word logo and a white bubble on the current page; a top bar with the staff name and the "Sign out" glass button.
- **Pages:**
  - **Title:** 32 Bricolage.
  - **Tables:** in one white card; headings 12 / 600 ink2, rows 14 with thin dividers, row hover `field`.
  - **Filters:** glass chips.
  - **Forms:** `Field`-style boxes.
  - **Buttons:** main actions as teal glass buttons; Delete as a danger button with a confirm sheet.
  - **Overview:** four `StatTile`s and simple line charts (teal line, grey grid).
  - **Sign-in:** a centred white card on the mint page with the glows, two boxes, then the code boxes.
- **The pages:** Sign in (2-step), Team, Roles, Edit role, My admin profile, Audit log, Exercises, Exercise edit, Media, Lessons, Lesson edit, Editor view, Editor profile, Overview, People, Training, Leaderboard, Feedback, Announcements, Requests, Settings, System health, Community. Content and fields: prompts A1–A23 in file 12 (taken from `Design source/screens/Admin*.dc.html`). Build them in this order: A23 Sign in, A1 Overview, then the rest by menu group.

---

## 7. Done when

- Every screen in section 5 and the admin pages in section 6 use only the pieces in section 2.
- Today's words and behaviour are unchanged, and all tests pass.
- Calm mode keeps everything still.
- Screen readers read every control.
- Glass appears only where section 2.4 allows.
- Screenshots at 390 × 844 and 1440 × 900 look like the reference pictures.
- The owner approves each screen on the iPhone.
