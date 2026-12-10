# 07 Screen rebuild in the welcome look (10 Dec 2026)

**The last task in the queue** (`Coding tasks/06 Finish plan with direct instructions (10 Dec 2026).md`, item 11). Do it only after items 1 to 10.

**Owner, 10 Dec 2026:** "rebuild the screens to fit the welcome screen ... using the welcome pages as the blueprint you will make matching screens of the whole app, screens done and yet to be done ... the colour specification, what it'll need, everything it needs. All Gemini has to do is follow the instructions and build."

**The blueprint:** the signed-out screens as built and approved on 9 and 10 Dec 2026: `apps/web/screens/WelcomePreview.tsx` and `apps/web/components/welcome/*`. Look at them running (`./start-workout-app.sh`, open `http://localhost:8081` signed out) before you start.

**Three rules for this task**
1. **Change the look only.** Same logic files (`utils/*`), same wording, same navigation, same tests passing. If a screen's code mixes logic and look, move the look into components; don't rewrite the logic.
2. **One screen per step.** The owner tests each on the iPhone before the next (owner, 9 Dec 2026).
3. **Nothing in this file is wording.** Every word on every screen stays as it is today. New words are drafts for the owner.

---

## 1. Ask the owner before you start (one numbered batch)

1. **Fola:** keep today's colour Fola on the pencil pages (an allowed colour exception, like the coin and the flowers), or draw a new pencil-sketch Fola? (Default if no answer: keep today's Fola.)
2. **Scene headers:** use crops of the two existing welcome pictures (no new art; section 3.3), or new pencil scenes made from file 08's prompts?
3. **Dark mode** stays out (03, section 1.4)? (Default: yes, light only.)

---

## 2. The design system (everything comes from what's already built)

### 2.1 Colours (exact values from `apps/web/components/welcome/palette.ts`)

| Name | Value | Use |
| --- | --- | --- |
| Paper | `#F2ECE1` (`WELCOME_PAPER.base`) | every page background, the paper mist |
| Paper vignette | `#DDD4C3` (`WELCOME_PAPER.vignette`) | soft darker corners of the page |
| Paper grain | `#CFC5B2` (`WELCOME_PAPER.grain`), `assets/welcome/paper-grain.svg` | faint grain over the page |
| Field paper | `rgba(238, 243, 230, 0.92)` (`PENCIL_FIELD.paper`) | inside boxes, notes, cards |
| Graphite 900 | `#2A2826` | main text, typed text, digits |
| Graphite 700 | `#4A4642` | body sentences, pencil lines |
| Graphite 500 | `#77726B` | small notes, hints, second lines |
| Graphite 300 | `#A9A39A` | disabled, light dividers |
| Graphite 150 | `#D3CDC2` | faint fills, empty bars |
| Wood face / grain / groove / highlight | `#8C8173` / `#6E6457` / `#3B332B` / `#C9BFB1` | wooden surfaces (tab bar edge, side menu) |
| Carved dark | stripes `#6B6154`, `#4C4338`, `#5E5447`; highlight `#E2D9CB`; groove `#241D17` | carved words on paper (headings, labels, links on the mist) |
| Carved light | stripes `#D8CEBE`, `#B5AA98`, `#C6BBA9`; highlight `#F3ECE0`; groove `#1A1511` | carved words over pictures |
| Carved moss | stripes `#C9D3AE`, `#98AA80`, `#B3C096`; highlight `#DFE7C9`; groove `#0E1A13` | the selected tab, "done" marks |
| Paper tag | paper `#EFE6D5`, edge `#6C6255`, stitch `#9B8F7E`, ink `#27382C`, dash `#4B5B45` | every main button |
| Orchid pink / violet / lip | `#C79AA4` / `#A89BB8` / `#B57B8A` | the only colours: petals, the streak flame, small accents; lip for "danger" marks |
| Soft yellow | `#D4BE8A` | "warn" marks (on hold, lighter day) |

Text on paper is always Graphite 900 or 700 (contrast is fine). Never write long text in orchid or yellow; use those only for marks and small icons. Status meaning is also given by an icon and words, never by colour alone.

### 2.2 Words: two kinds only

- **Carved** (Cinzel Bold, `assets/fonts/Cinzel-Bold.ttf`, drawn by `CarvedLine` in `components/welcome/CarvedText.tsx`): page titles 26 pt (`depth={2}`), section titles 17 pt, labels above boxes 13 pt, links 14 to 15 pt with `underline`, tab names 12 pt, button words inside `PaperTag` (17 pt). Tone `dark` on paper, `light` over pictures, `moss` for "selected/done". Carved words are for short words only (one line, at most about 26 characters at 26 pt in a 343-point column; measure with `measureCinzel`).
- **Plain** (the system font): every sentence, list, number and typed text. Body 15/20 Graphite 700; small notes 13/18 Graphite 500; big numbers (stats, timers) 28 to 56 Graphite 900, weight 600; typed text 17 Graphite 900.

### 2.3 Surfaces

- **Page:** Paper background, faint grain, vignette corners; content in a column 343 points wide on a 375-point phone (16 each side), centred, at most 720 on laptops.
- **Paper mist** (`components/welcome/PaperMist.tsx`): wherever words sit over a picture (kept by the owner, 10 Dec 2026).
- **Sheet** (a card): field paper inside a hand-drawn pencil frame (`assets/welcome/pencil-box-wide.png` for wide cards, `pencil-box-small.png` for small ones, stretched; or the SVG two-pass frame used in `PencilTick.tsx` and `CodeBoxes.tsx` for odd sizes). Corner radius about 10. No shadows except the paper tag's soft one.
- **Main button:** `PaperTag` (`components/welcome/PaperTag.tsx`, variant `form`, full column width, 48 high, pencil dots while busy). The one most important button on a page may use the heartbeat (`beat`), like the welcome "Sign in".
- **Second button:** a carved link with a dotted underline (like "Forgot password?").
- **Danger button** (Sign out, Delete): carved dark words in a sheet with an orchid-lip pencil frame (draft for the owner).
- **Boxes:** `PencilField` (with `hint` and a carved label above, like sign-up); dates `DatePicker look="pencil"`; codes `CodeBoxes`; ticks `PencilTick`.
- **Messages:** `PencilNote` (`kind="alert"` with "!", `kind="info"` with "i").

### 2.4 Shared pieces: reuse these, build the missing ones first (step 1 of section 4)

Already built (`apps/web/components/welcome/`): `CarvedLine`, `PaperTag`, `PencilField`, `PencilNote`, `PencilTick`, `CodeBoxes`, `PaperMist`, `MistPage` (+ `useKeepInView`), `GardenScene`, `GroveLogo`, `GoogleSignInLink`, `palette.ts`, `motion.ts` (`tween`, `EASE`, `NATIVE`, `Director`), `cinzelMetrics.ts`; `components/DatePicker.tsx` (`look="pencil"`).

To build, in a new folder `apps/web/components/grove/` (names proposed):
1. `GrovePage`: the page (paper, grain, vignette, safe areas, scrolling, keyboard handling from `useKeepInView`), with an optional `scene` header (section 3.3) and a carved `title`.
2. `CarvedTitle`: `CarvedLine` with heading role, and wrapping onto two lines by words when too wide.
3. `PaperSheet`: the card (section 2.3), props `size: 'wide' | 'small'`, `tone: 'plain' | 'danger' | 'done'`.
4. `PaperButton`: wraps `PaperTag` (`main`), the carved link (`link`) and the danger sheet button (`danger`), with the same busy and disabled rules.
5. `PencilChip`: a small pencil-framed choice (replaces `Chip`); selected = moss carved word plus a pencil tick.
6. `PencilTabs`: segmented carved words with a pencil underline under the selected one (replaces chip rows used as tabs).
7. `PencilOptionCard`: replaces `OptionCard` (sign-up questions): sheet, plain title 17, note 13, pencil tick when chosen.
8. `PencilProgress`: a hand-drawn bar (graphite outline, hatched fill in Graphite 500, moss when complete).
9. `PencilIcon`: today's `Icon` paths drawn in Graphite 700, stroke 1.6, with a second faint pass (like `PencilNote`'s circle).
10. `PencilRow`: replaces `RowLink`: plain text 15, a small pencil arrow, a hand-drawn divider line.
11. `PencilSheetModal`: replaces bottom sheets: paper with a torn top edge, a pencil handle line, rises like a page.
12. `SceneHeader`: section 3.3.

Every new piece: memo, no re-render while something moves, labels for screen readers, a Vitest test where it has logic.

### 2.5 Motion (same rules as the welcome screens)

- A page arrives by rising from the shadows (opacity 0 → 1, 24 points up, 1.0 s, ease-out, blur 6 → 0 on the web) and leaves by sinking (0.6 s). Bottom sheets rise the same way.
- Life only in scene headers: one or two birds and the odd falling leaf (reuse `LivingBirds`/`TreeLeaves` logic with fewer actors); nothing moves behind text being read.
- **Calm mode** (`useReduceMotion()`): nothing moves; pages switch at once.
- Use the native driver (`NATIVE`), never animate layout, keep animated values in refs, memo the moving parts (the 9 Dec flicker lessons in `docs/BUILD_STATE.md`).

### 2.6 Sizes

Tap targets at least 44 × 44. Column 343 on phones; forms 86 % of the width up to 360 (as sign-up). Laptops (768 wide and more): a paper side menu 248 wide with a wooden right edge (Wood colours), content up to 720.

---

## 3. The app's frame

### 3.1 Bottom tab bar (phones) and side menu (laptops)
- **Files:** `components/AppTabBar.tsx`, `App.tsx` (`Tab.Navigator`).
- **Tab bar:** a strip of paper 64 high plus the safe area, a hand-drawn pencil line along its top edge, four places: Today, Progress, Library, Me (today's names). Each: a `PencilIcon` 24 over a carved word 12 pt (dark). Selected: carved moss word, the icon in Graphite 900, a short pencil underline.
- **Side menu (≥ 768 wide):** paper panel 248 wide, the `GroveLogo` coin and carved "Grove" at the top, the four places as `PencilRow`s with carved words 15 pt, a wooden right edge 6 wide (Wood face with grain lines).

### 3.2 Page header
Carved title 26 pt (dark) on the page; a back arrow (`PencilIcon` chevron) at the left when there's somewhere to go back to; no grey navigation bar (hide React Navigation's header and draw this one).

### 3.3 Scene headers (owner chooses: crops or new art; section 1, question 2)
A picture strip 180 to 220 high at the top of each tab's main page, fading into the paper with `PaperMist` (fade 110):
- **Today:** the crown of the tree with two birds (crop of `assets/welcome/scene-A.jpg`, top).
- **Progress:** the stone path through the garden (crop of `scene-B.jpg`, lower middle).
- **Library:** the hollow of the old trunk (crop of `scene-A.jpg`, left middle).
- **Me:** the garden gate with its bird (crop of `scene-B.jpg`, right).
Use the "-toned" versions (green grade baked in) like the welcome screens.

---

## 4. Order of work

1. The shared pieces of section 2.4, with a test page that shows each one (remove the test page after the owner approves).
2. The frame (section 3).
3. Today, then Check-in, Workout (with Run), Progress (with photos), Library (with lessons, focus, food), Weekly review and Welcome back, Me (with Account and the Me items of queue item 9), the sign-up questions, the new screens of items 5 to 9 (leaderboard, community, privacy, settings, help, recovery), and last the admin site.
4. After each screen: `tsc`, `vitest`, the server tests, a web export, screenshots at 375 × 812 and 1440 × 900, then the owner's iPhone test.

---

## 5. Every screen

For each: **File**, **Top to bottom**, **States**, **Notes**. "Today's words" means: keep every word in the file as it is.

### 5.1 Signed out (already in the look: keep as they are)
Welcome A, Sign in B, Sign up, the 6-digit code, Forgot password (2 pages), A few details first (Google). Files: `screens/WelcomePreview.tsx`, `components/welcome/*`. Spec: `Coding tasks/05 Welcome and sign-in screens (4 Dec 2026).md`.

### 5.2 Sign-up questions (after the account; one question per page with Fola)
Shared look for all: `GrovePage` without a scene; top: a thin `PencilProgress` showing the step, and the back arrow; Fola small (64) at the left with today's speech bubble drawn as a paper sheet with a pencil tail; the question as plain 20/26 Graphite 900 (not carved: questions are sentences); answers as `PencilOptionCard`s or `PencilChip`s; the main button "Continue" (today's words) as `PaperTag` at the bottom; pages change by sink and rise.
- **Onboarding** (`screens/OnboardingScreen.tsx`): welcome, nickname (`PencilField`), date of birth (`DatePicker look="pencil"`), gender (option cards), the under-13 stop (a sheet with today's words, no button but "Back").
- **Teen consent** (`TeenConsentScreen.tsx`): the guardian sheet as in sign-up (carved heading, note, `PencilTick`, two `PencilField`s). Wording waits for the legal review.
- **Health check** (`HealthCheckScreen.tsx`): pain areas (chips; the body list stays a list), red flags (one checklist of `PencilTick`s), conditions, pregnancy and after-birth follow-ups, doctor clearance; any "stop" answer shows a danger `PaperSheet` with today's words.
- **Starting point** (`StartingPointScreen.tsx`), **Your goal** (`YourGoalScreen.tsx`, up to 2 goals: the third tap shows today's note), **Where and when** (`WhereAndWhenScreen.tsx`: space, equipment chips, quiet, day chips Mon to Sun, minutes chips; also opens from Me in edit mode with a "Save" button), **Daily habits** (`DailyHabitsScreen.tsx`).
- **Commit** (`CommitScreen.tsx`): plan ready sheet (what the week looks like as pencil day marks), streak goal chips, and the **coin to hold**: the existing coin, larger (160), on a paper sheet; holding fills a pencil ring around it; the falling orchid flowers stay (they are already petals: draw them with `assets/welcome/petal-*.png`); after commit the coin fades slowly (today's behaviour).

### 5.3 Today (`App.tsx` Home, `components/StreakCard.tsx`, `MakeTodayWorkSheet.tsx`, `MorningSheet.tsx`)
- **Top to bottom:** scene header (Today); greeting line plain 15 (today's words) with the avatar 40 at the right; **today's session** sheet (wide): carved title of the session (or "Rest day" words), plain lines for minutes, moves count and focus, main button "Start" (today's word) with the heartbeat; **streak** sheet: the orchid flame icon, the number 40, "This week" as seven pencil day marks (filled moss = done, outlined = planned, dot = rest); **Your plan** row; **Library** row; the tip of the day as an info sheet; the photo day card (adults) as a sheet with a small coin.
- **States:** new person (welcome card); plan on hold (soft-yellow mark + "My doctor has cleared me" as main button); focus unavailable; done for today (moss carved "Done" and the next session's day); offline, sync waiting, loading (three pencil dots), error (`PencilNote` alert + "Try again" link).
- **Sheets:** "Make today work" (six options as `PencilOptionCard`s) and the morning sheet use `PencilSheetModal`. The one-time reminders card is a sheet with two buttons (today's words).

### 5.4 Check-in (`screens/CheckinScreen.tsx`)
`GrovePage` without a scene, carved title (today's), then energy, sleep, body, soreness: each a plain question and a row of `PencilChip`s (5 levels); pain areas as chips; "Go lighter today" as `PencilTick`; main button. **Today, adjusted** sheet: `PencilSheetModal` listing the changes as plain lines with pencil bullets. **Rest and safety stop:** a calm page, the scene crop of the tree at dusk is not needed: paper, a soft-yellow mark, today's words, the streak protected note as an info sheet.

### 5.5 Workout player (`screens/WorkoutScreen.tsx`, `utils/workoutPlayer.ts`)
- **Move page:** the exercise picture or video in a pencil-framed sheet (16:9), carved move name 20, plain cue lines, sets × reps or the timer as a big number 56 in the middle, `PencilProgress` for the session, main button "Done" (today's), carved links "Skip", "Something hurts".
- **Rest timer:** big number 56, a pencil ring that empties, "Skip rest" link.
- **Something hurts:** `PencilSheetModal`, today's triage choices as option cards; a stop answer shows the danger sheet.
- **Rate the move:** three `PencilChip`s (today's words).
- **Workout complete:** scene crop with a bird landing (Today crop), carved "Workout complete" (today's), the streak number, the points line, main button; "Do an extra workout" as a link.
- **Rest-day page:** paper, a falling leaf, today's words.
- Keep the screen awake rules as today.

### 5.6 Run (`screens/RunScreen.tsx`)
Big time 56 and distance 40 in Graphite 900 on paper; auto-pause shown as a soft-yellow mark with today's word; main button Pause/Resume, danger link "End". No map art needed.

### 5.7 Progress (`screens/ProgressScreen.tsx`, `components/PointsPanel.tsx`, `components/PhotosPanel.tsx`)
Scene header (Progress); summary stats as three small sheets (big number 28 + plain label 13); `PencilTabs`: Streak, Path, History, Points, Photos (adults only).
- **Streak:** flame, number, the month as a grid of pencil day marks.
- **Path:** the weeks as stepping stones drawn as pencil ovals along a curved pencil line; done stones hatched moss.
- **History:** `PencilRow`s, date at the left (plain 13 Graphite 500), session name 15.
- **Points:** total 40, the week's lines as rows, the "Full week" card as a sheet with a moss tick.
- **Photos:** the albums as paper sheets with three thumbnails each, the coin watermark visible; the next photo day line.
- **Photo capture** (`PhotoCaptureScreen.tsx`): the camera full screen; the guide outline in a light pencil line; carved light words over the camera on a paper mist strip at the bottom; front, left, right steps as three marks.
- **Photo album** (`PhotoAlbumScreen.tsx`): paper page; tap → slideshow; hold → the photo lifts (scale 1.03, soft shadow); full size on tap.

### 5.8 Library (`screens/LibraryScreen.tsx` and its screens)
Scene header (Library); search box (`PencilField`, hint today's); `PencilTabs` for the sections (Exercises, Lessons, Focus workouts, Tips, Food).
- **Exercises:** equipment `PencilChip`s with counts; rows with a small pencil-framed thumbnail.
- **Lessons:** the beginner course (lessons 1 to 5) as a sheet with `PencilProgress` and "x of 5 done"; then modules as carved section titles 17 with lesson rows (moss tick when read).
- **Focus workouts:** five sheets (Core, Glutes, Legs, Arms, Upper body), each with 10/20/30-minute chips; it first asks "How are you feeling before your session?" (chips).
- **Tips:** today's tip as an info sheet.
- **Food:** a sheet with "Scan a barcode" as the main button.
- **Exercise detail** (`ExerciseDetailScreen.tsx`): framed picture/video, carved name, plain how-to steps with pencil numbers, safety notes as alert sheets.
- **Focus workout** (`FocusWorkoutScreen.tsx`): as above, then the player (5.5).
- **Lesson** (`LessonScreen.tsx`): carved title, plain text 17/26 for reading, pictures in pencil frames, "Mark as read" main button.
- **Lesson quiz** (`LessonQuizScreen.tsx`): one question per page like sign-up; right answer moss tick, wrong answer orchid-lip mark plus today's explanation.
- **Food scanner** (`FoodScannerScreen.tsx`): camera full screen with a pencil frame for the barcode; results as a sheet of plain facts (today's words); no food advice (waits for the chef and dietitian).

### 5.9 Weekly review and welcome back (`WeeklyReviewScreen.tsx`, `WelcomeBackScreen.tsx`)
Weekly review: carved title, the week as seven day marks, three summary sheets, the "Full week" card, the next week's plan line, main button. Welcome back: scene crop (Today), Fola, today's words, the easier restart choices as option cards.

### 5.10 Me (`screens/MeScreen.tsx`, `ChangeAvatarScreen.tsx`, `AccountScreen.tsx`)
Scene header (Me); the avatar 88 in a pencil circle, the nickname carved 20; rows (`PencilRow`): Your plan, Change my days, time or equipment, Reminders (the card as a sheet with its switches drawn as pencil toggles), Change my avatar, Retake the questionnaire, Account.
- **Change my avatar:** the choices in a grid of pencil-framed squares.
- **Account (Me › Account):** sheet with the email (plain 17), name and date of birth (13), the "Saved to your account:" info sheet, danger button "Sign out".
- **New with queue item 9 (same look):** Change password (two `PencilField`s, rule note, main button), Download my data (sheet, main button, status line), Delete my account (danger sheet, the 7-day note, `PencilField` to type the word the owner chooses), Settings (rows with pencil toggles), Help and FAQs (carved section titles, questions as rows that open plain answers; the emergency line as an alert sheet).

### 5.11 New screens from the queue (items 5, 6, 8)
- **Leaderboard** (Progress or Me: the owner decides): `PencilTabs` My group / My country / Everyone and This week / This month; rows: rank number 17, initials badge in a pencil circle, nickname 15, country 13, points 15 at the right, a small orchid flame with the streak; your own row as a moss-edged sheet pinned at the bottom. **Join** page: one sheet explaining (owner's words), nickname check, main button. **States:** teen (no board; own points only), empty group, reported nickname.
- **Community:** feed of paper sheets (author initials, plain text, time 13); report as a link; rules link. Waits for the owner's rules text.
- **Recover account:** like "Forgot password?" step 1, with the owner's questions as `PencilField`s and a "We'll review it" info sheet.
- **Token ended:** screen B with a short info note at the top (draft for the owner).

---

## 6. The admin site (`apps/admin`, laptop, staff only)

Same colours and words rules, made for dense work:
- **Frame:** paper side menu 248 with the coin and carved "Grove admin", the sections as carved 15 rows; top bar on paper with the staff member's name and "Sign out" link.
- **Pages:** carved title 26; tables on a wide sheet: header row carved 12 (dark), rows plain 14 Graphite 900 with hand-drawn dividers every row, zebra rows in field paper; filters as `PencilChip`s; forms with `PencilField`s and labels above; main actions as `PaperTag`; destructive actions as the danger sheet with a confirm step.
- **Framework theme:** whichever the owner chooses (Refine or React Admin), set its theme to these colours and fonts rather than drawing every table by hand: background `#F2ECE1`, surfaces `rgba(238,243,230,0.92)`, text `#2A2826`, secondary `#77726B`, primary `#27382C` (paper-tag ink), error `#B57B8A`, warning `#D4BE8A`, success `#98AA80`; headings in Cinzel Bold (plain CSS font here; the carved stripe effect is optional on the web with a CSS gradient text fill).
- **Pages to theme:** Sign in (2-step), Team, Roles, Edit role, My admin profile, Audit log, Exercises, Exercise edit, Media, Lessons, Lesson edit, Editor view, Editor profile, Overview, People, Training, Leaderboard, Feedback, Announcements, Requests, Settings, System health, Community. Content and fields: the wireframes in `Design source/screens/Admin*.dc.html`.

---

## 7. Better ways (the owner asked: "if there are better ways tell me")

1. **Build the kit first (section 2.4), then the screens.** Most screens are the same few pieces; once the kit exists, each screen is mostly swapping components. It's the cheapest and the most consistent way.
2. **Use crops of the two welcome pictures** for the scene headers before making new art: no new assets, the same world, and the owner can still swap in new pictures later.
3. **Carve only short words.** The carved letters are SVG drawings; using them for sentences or long lists would slow phones. Sentences stay plain.
4. **Theme the admin framework** instead of hand-drawing its pages (section 6).
5. **Keep one switch while rebuilding:** rebuild a screen in a new file next to the old one, switch the route when the owner approves, delete the old file in the same commit. The app never breaks between steps.

---

## 8. Done when

Every screen in section 5 (and the admin pages in section 6) uses only the pieces in section 2; today's words and behaviour are unchanged (all tests pass); calm mode keeps everything still; screen readers read every control; 375 × 812 and 1440 × 900 screenshots look right; and the owner approves each screen on the iPhone.
