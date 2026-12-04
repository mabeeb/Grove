# UI brief for Gemini: the new features (28 Nov 2026)

Workout App · 28 Nov 2026 · for design work in Google Stitch or a Gemini chat · written by Claude from `New features plan (28 Nov 2026).md`, the owner's answers of 28 Nov 2026, `apps/web/theme.ts` and the earlier Gemini UI brief of 24 Nov 2026 (deleted on 28 Nov 2026; its design system section is copied here unchanged, and `theme.ts` still has the same colours, VERIFIED on 28 Nov 2026)

**Why this exists (stated by user, 28 Nov 2026):** the new features have no UI yet, so this brief describes every screen in detail for Gemini to design. The designs then guide the build.

**How to use this brief**
- **A Gemini chat that can't open files:** paste sections 1 to 3 once, then one area of section 5 at a time (P to V). Each area stands on its own.
- **A Gemini chat that can read this repository:** read sections 1 to 4 once, then design one area of section 5 at a time.
- **Google Stitch:** paste the "Design rules" block from section 7 first, then one area prompt at a time. Stitch can't read the repository, so the prompts carry the facts.
- **Design only.** Don't change the app code in `apps/web/`. Hand back designs (images, Figma or HTML mock-ups) and a list of questions (section 6).
- **Text in this brief marked "example" or "draft" is not final.** Tip text, encouragement lines, food guidance and safety wording come from the approved libraries and reviewers, not from the design.

---

## 1. The app in one paragraph

A home-first workout app for Nigeria, on phone and laptop, for people aged 13 and over (under 13s can't use it). It asks a short guided questionnaire, then builds a **safe, personal weekly plan** of bodyweight and household-item exercises from a trainer-reviewed library. It adjusts **today** with a daily check-in, adjusts **next week** with a weekly review, and keeps people coming back with streaks, badges, lessons, a leaderboard and an adults-only community. A guide character, **Fola** (an African grey parrot), asks the questions and reacts. Each person has an **avatar** that never changes body shape. Version 1 is free. Staff run it from an **admin site** on a laptop.

**New in version 1 (owner, 28 Nov 2026):** points for streaks with no fixed weekly cap, automated daily tips, a morning pop-up and notification at 8:00 local time, an optional progress photo every 3 weeks (adults only, kept on the phone), a food scanner, and run tracking with spoken guidance. **In version 2:** a virtual AI coach that watches form through the camera.

## 2. Rules you must follow

**Safety and honesty**
- **Never invent exercises, doses, rules, numbers or features.** Use the names and numbers in this brief. If you need an example, label it "example".
- **Safety screens are calm and give one next step.** Name the reason, then the action. Emergency lines give the number: "Call emergency services (112 in Nigeria)." Never celebrate on a health answer.
- **Flag, don't guess.** Anything about exercise safety goes to the trainer, food advice to the food reviewer, and law (teen rules, health data, photos, location) to the legal review. Put these in your questions list.

**Privacy**
- Health answers stay on the phone unless the person opts in to sync.
- Community and leaderboard show the **nickname only**: never age, location, level, plan, health answers, photos, email or real name.
- **Progress photos and run routes stay on the phone.** They are never uploaded, never shared, and never appear on the leaderboard, in the community or on a share card.
- The avatar is never a photo and never changes body shape.
- Use made-up names in mock-ups, and **plain grey placeholder figures instead of real body photos**. Never put real people's data or photos in a design or a prompt.

**Groups with their own rules**
- **Teens (13 to 17):** no leaderboard, no community, **no progress photos**, and the food scanner shows **information only** (no "too much" messages). Hidden, not locked: teens simply don't see those things.
- **Pregnancy and after birth:** no progress photo reminders, never "eat less", only easy-pace running cues (the talk test), and the pregnancy warning signs always come first.
- **65+ and the Gentle level:** walking cues unless the plan says jog.

**Motivation without pressure**
- No guilt or fear: never "You'll lose your streak!", never "No excuses".
- Never push after pain, a safety stop, or a check-in that turned today into a rest day.
- No "good food" and "bad food", no body-shape talk ("burn fat", "beach body"), no supplements.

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
| Fola | feather #9AA4A7, wing #737E82, belly #C9D0D2, face #EEF1F1, beak #2A2D2E, tail #C8312A, headband = `primary` | |
| Avatar skin tones | #F1C9A5, #D9A066, #A8693D, #7A4A2A, #4E2F1E | Hair #221B17 |

Dark values exist in `theme.ts`, but **dark mode is not designed yet**: design light first.

### 3.2 Type, space and shape
- **Bricolage Grotesque** (weight 700 in the app) for: timer 72px, hero 36px, display 32px, title 28px (34px on laptop), heading 20px. **Inter** for: subheading 17/600, body 16/400, body-small 15, note 13, label 12/600 uppercase with letter spacing. Nothing smaller than 12px; inputs 16px.
- Spacing on a 4px grid (4, 8, 12, 16, 20, 24, 32, 40). Phone side gutter 20px. Laptop content max 1200px wide.
- Corners: 12 icon wells and inputs · 16 buttons and notes · 20 cards, option rows, bubbles · 28 the forest hero · pill for chips, pills and dots.
- Tap targets at least 44px; main buttons 56px tall and full width on phones.
- Depth: borders on paper. Only Fola's bubble and bottom sheets have a shadow.
- Motion 150 to 250ms ease-out; all of it stops with "reduce motion". The rest timer never flashes.
- Focus: a 2px `primaryText` outline, 2px away (mint on forest).

### 3.3 Components to reuse (don't redraw them differently)
- **Button:** primary (green), ghost (outline), mint (on forest), glass (quiet, on forest), danger (red outline, for "Something hurts"). Verb first, sentence case.
- **Answer card (OptionRow):** full-width row, optional icon well, a `<small>` line, an optional right tag ("Main goal", "Soon"). Selected = 2px `primary` border on `primarySoft`.
- **Chip:** pill, 44px tall, for short answers.
- **Speech bubble:** Fola's question, white on paper, tail corner bottom-left; the person's reply on `primarySoft`, right-aligned.
- **Note:** soft ground plus an icon, one or two sentences. Tones: info, protect (shield), warn, danger, ok, lighter (dashed gold outline).
- **Hero card:** forest with the adire pattern, eyebrow in mint, title in Bricolage, pills, one mint button, Fola peeking from the corner.
- **Streak card:** two-tone flame, "5 sessions · in a row · 2 full weeks", Fola's line, seven day dots (done tick, today ring, upcoming outline, protected shield, rest grey), goal bar, and the line "Rest days and check-in rest days never break your streak".
- **Pill, Card, Row link** (icon well + title + line + chevron), **icon well**, line icons on a 24px grid (1.6 to 2px stroke, round caps).

### 3.4 Voice
- A kind coach: friendly, plain words, short sentences, never shaming. No "no excuses", no guilt about missed days.
- "You" for the app; Fola speaks as "I". Sentence case everywhere. Numbers as digits ("30 min", "3 sets of 12", "12 each side").
- Say exactly what changed: "3 sets per move becomes 2", with old and new side by side.
- No emoji in app copy.

### 3.5 Fola and the avatar
- **Fola's moods:** idle (waiting), talk (asking), nod (most answers), hop (a goal, a style, the days), think (a number, "making your plan"), care (an injury, a health answer, feeling unwell: never a celebration), serious (a red flag: still, no play), cheer (real achievements only: plan ready, workout done, streak, level up).
- Fola sits bottom-left of the bubble: 56 to 88px on question screens, 120 to 230px in heroes, 36 to 44px in menus. Every question is also plain text for screen readers.
- Never: Fola hurt, tired, cross, scolding, or on a screen that's only about data or privacy.
- **Avatar:** 5 skin tones, 4 hair options (low cut, braids, locs, headwrap). It never changes body shape: progress unlocks outfits and accessories. Never a photo.

### 3.6 Layout
- **Phone:** 390 × 844 frames. Four tabs at the bottom: **Today, Progress, Library, Me**. Question screens have a back button, a step label and a progress bar at the top, Fola and the question in the middle, answers and "Next" in a footer.
- **Laptop:** a 248px forest side menu with Fola, the same four items and the avatar card; content centred, up to 1200px; cards in a 1.65 : 1 grid. Under 1180px the grid becomes one column; under 900px the side menu becomes a top bar. The workout player has no side menu.
- **Admin site:** laptop only, its own layout (section 5, area N).


## 4. Where the new screens fit

- **Built today** (code on `dev`, VERIFIED 28 Nov 2026): sign-up; Today (greeting, forest hero for today's session, streak card, this week); check-in; workout overview and "Workout complete"; Library home, exercise detail and focus workouts; Progress (path, streak, history and a Points tab that still says "60 base · 117 max", which this brief replaces); Me (first version).
- **Designed on the UI 2.0 canvas, not built:** the workout player, rest timer, rate each move, weekly review, level path, streak calendar, badges, leaderboard, Me rows, reminders opt-in. Reuse their look.
- **The four tabs stay: Today, Progress, Library, Me.** The new features live inside them:

| Feature | Where it lives |
| --- | --- |
| Points and streak points | Progress › Points, "Workout complete", a new "Full week" moment, the leaderboard |
| Daily tips | A card on Today, and Library › Tips |
| Morning pop-up and notifications | Phone notifications at 8:00 local time, a once-a-day pop-up in the app, and Me › Reminders |
| Progress photos | Progress › Photos (adults only), Me › Privacy and data, a reminder card on Today |
| Food scanner | Library › Food, with a "Scan food" button |
| Run tracking | Opens from planned walk and jog sessions on Today |
| AI coach (version 2) | Inside the workout player |

> **29 Nov 2026:** where each feature goes inside the built screens, and what waits, is now in `Coding tasks/04 UI map for the remaining screens (29 Nov 2026).md`, section 5. The "Full week" moment is part of the weekly review's result, not a separate screen.

## 5. Screens to design

Each area lists the screens, what's on each, the states to show and the rules. Design phone first (390 × 844); add laptop where marked **(+ laptop)**. **Status** is *Decided* (the owner chose it) or *Pending* (waiting for an owner choice).

### P. Points and streak points (+ laptop) · Decided

**The approved points (owner, 28 Nov 2026).** Use these numbers exactly.

| Action | Points | Limit |
| --- | --- | --- |
| Finish a planned session | 60 a week, split over the planned days: 1 day = 60, 2 = 30 each, 3 = 20, 4 = 15, 5 = 12 | Each planned session once |
| Session streak bonus | +1 per planned session | Once the session streak is 3 or more |
| Week streak bonus | 5, plus 1 for every 4 weeks of the week streak (weeks 1 to 3: 5, weeks 4 to 7: 6, weeks 8 to 11: 7 … week 52: 18). No top limit | Once per full week |
| Daily check-in | 1 | Up to 6 a week |
| Rest-day walk or movement break | 2 | Up to 3 a week |
| Weekly review | 3 | Once a week |
| Read a lesson | 2 | First read; up to 3 a week |
| Pass a quiz | 3 | First pass; up to 3 a week |
| Opening the app, extra workouts, "Make it harder", pushing through pain, community posts, food scans, photos | 0 | |

There is **no fixed weekly maximum**. A perfect first week with 3 planned days is 96 points; after a year of full weeks it is 111.

1. **Progress › Points (replaces "60 base · 117 max")**
   - Top: this week's points as a big number, and the streak bonus you're earning ("Week streak bonus: +6").
   - "How you earn points": the table above as simple rows, each with an icon well.
   - A "Your streak bonus grows" strip: a small step graph, 5 → 6 → 7 …, with "you are here" and when the next step comes ("+7 from week 8").
   - "What never earns points": extra workouts, pushing through pain, opening the app, food scans, photos. One line on why: "so nobody is pushed to overtrain".
   - States: no streak yet; streak running; a protected rest day this week ("Rest day for your health. Your streak and bonus are safe."); a streak that just ended ("A new streak starts today. Your best is 12 sessions." and the bonus back to 5).
2. **"Workout complete" (add to the existing forest screen)** · a points line: "+20 workout · +1 streak bonus", under the streak. No points line after an extra workout; show the existing note instead.
3. **"Full week" moment (new, forest)** · shown once, on the first open after a full streak week: Fola cheering, "Full week done", "Week streak: 4", "+6 streak bonus", and the next step ("Keep it going: +7 from week 8"). One mint button: "See my points".
4. **Leaderboard rows (adjust the canvas design)** · nickname, initials badge, country, points, and a small streak flame with the streak length next to the nickname (decided 28 Nov 2026).
5. **Teens** · they see Points and the bonus, but no leaderboard rows or "Join the leaderboard" link.

### Q. Daily tips (+ laptop) · Decided

The app picks a new tip each day from a large tip library, matched to the person (level, goal, pregnancy, 65+, teen, injury) and to today (workout day, rest day, after a poor-sleep check-in). A tip never repeats within a year. Tips work offline.

1. **Tip card on Today** · below the streak card. Eyebrow "Tip of the day", a small topic icon (form, recovery, sleep, water, food, mindset, safety), a short title, and 1 to 3 sentences. Actions: "Save" (bookmark) and "More tips". Example text only, marked "example".
2. **Library › Tips** · today's tip at the top, then past tips by date, a "Saved" filter and topic chips.
3. **Tip detail** · the full tip, its topic, and a link to the related lesson or exercise when there is one ("Read the lesson: Sleep and recovery").
4. **States:** a rest-day tip, a pregnancy tip (with a soft "Checked for pregnancy" tag; wording draft), the first day, and offline (still shows).
5. **Rules:** no emoji; never shaming; a teen never sees weight-loss or calorie tips.

### R. Morning pop-up and notifications · Decided

**Owner, 28 Nov 2026:** both a phone notification and a pop-up in the app, every morning at **8:00 in the person's own time zone**. Two kinds: **encouragement**, and a **nudge to check in and do today's workout** for the streak.

1. **Reminders opt-in (sign-up, and Me › Reminders)** · Fola explains in one line, then two switches: "Morning encouragement" and "Check-in and workout reminder", each with a preview of the real notification. A line "Every day at 8:00 am, your time". A main button "Turn on reminders" that leads to the phone's own permission prompt, and "Not now". The time is fixed at 8:00 (decided 28 Nov 2026): no time picker.
2. **Notification previews (iPhone lock screen and Android)** · the app icon, "Workout App", and one line. Examples, marked "example":
   - Workout day: "Your 20 min session is ready. Check in first so it fits how you feel."
   - Rest day: "Rest day. A 1-minute check-in keeps your streak on track."
   - Streak running: "5 sessions in a row. Today keeps it going."
   - Encouragement: one short line from the approved list.
   - At most one encouragement and one reminder a day; on the same morning they can be one combined notification.
3. **Morning pop-up in the app** · a bottom sheet the first time the app opens each day (not on top of a safety screen): Fola, the encouragement line, today in one line ("Today: Lower body, 20 min"), the streak count, and one main button: "Check in" (if not done), then "Start workout". A quiet "Later". Shown once a day.
4. **States of the pop-up:**
   - the check-in made today a rest day: "Rest day for your health. Your streak is safe." and no workout button;
   - yesterday ended with pain or a safety stop: "How are you feeling today?" and "Check in", never "Start workout";
   - the session is already done: no pop-up;
   - a pregnancy plan: the same calm tone, no "push" words.
5. **Me › Reminders** · the two switches, the time line, "Only on days I have a workout" (proposal), and a link to the phone's notification settings when permission is off ("Notifications are off in your phone's settings").

### S. Progress photos (adults only) (+ laptop) · Decided

**Owner, 28 Nov 2026:** a full-body photo every 3 weeks, to see the journey and stay motivated. Safe version: **adults only, off by default, kept on the phone only.** Teens never see any of this. Pregnancy and after-birth plans don't get the reminders.

1. **Turn on progress photos** · reached from Progress › Photos. What it is, and three promises with icons: "Only on this phone", "Never uploaded or shared", "Delete anytime". Then "Turn on" and "Not now".
2. **Before the photo** · how to take a good one: same place, same light, similar clothes, phone propped at waist height, a 10-second timer. "Front" and "Side (optional)".
3. **Camera** · a full-body frame guide (simple corner marks and a centre line; **not** an outlined body shape), the timer counting down in a big number, flip camera, close.
4. **Check the photo** · the photo, "Retake" and "Save". Saving says "Saved on this phone only".
5. **Progress › Photos (the timeline)** · photos by date, every 3 weeks, with "Next photo: 19 Dec". A "Compare" view: two dates side by side or a slider. Under it, what the app measures ("Since 7 Nov: 18 sessions, best streak 9, Moderate step 2"), so the photo isn't the only sign of progress.
6. **Photo day card on Today** · "Progress photo day" with "Take photo" and "Skip this time". A matching 8:00 notification, only if photos are on.
7. **Delete and turn off** · delete one photo, delete all, turn off. A calm confirm: "Deleting can't be undone."
8. **States:** no photos yet; one photo (compare not yet possible); locked behind Face ID or the phone's passcode (proposal, pending a technical check); camera permission off.
9. **Rules:** no comments on the body from Fola or the app ("You look slimmer" is never allowed); no "before and after" labels; no share button anywhere on these screens; grey placeholder figures in mock-ups.

### T. Food scanner (+ laptop) · Decided: barcodes first

**Owner, 28 Nov 2026:** add a food scanner so the app teaches people about their diet and helps their discipline. A chef will review the food content. **Decided (28 Nov 2026): barcodes first.** Design the barcode flow fully. The meal photo flow is for later: design it only if there's time, and mark it "later".

- **Barcode:** scan the barcode on a packet (noodles, a drink, biscuits) and the app looks up what's in it from a food database.
- **Meal photo:** take a photo of a plate (for example jollof rice and chicken) and the app guesses the food and the portion. Less exact, so it shows ranges.

1. **Library › Food** · a big "Scan food" button, "Recent scans", "Food lessons" (from the reviewed content), and "Your food guide" (a short guide for the person's goal, wording pending review).
2. **Camera permission** · why the camera is needed, "Photos of food aren't kept" (for barcodes) and "Allow camera".
3. **Barcode scanner** · a camera view with a wide frame, "Point at the barcode", a torch button and "Type the number instead".
4. **Result (barcode)** · product name and picture placeholder; per serving: calories, protein, sugar, fat, salt, as simple bars or numbers; a serving size you can change; one plain-words guide chip, for example "A good fit for your goal", "Fine now and then" or "High in sugar", with one line on why; "Learn more" to a food lesson; the data source in small text. Example values only.
5. **Not found** · "We couldn't find this one" with "Try again" and "Type the number".
6. **Meal photo flow (later)** · take a photo; result with the dish name it guessed ("Jollof rice with chicken", example), "Is this right?" to change it, a portion picker (small, medium, large), and ranges ("about 450 to 600 calories"), with a note that photo results are a rough guide.
7. **States and groups:**
   - **teens:** the same facts, no guide chip and no "too much" words;
   - **pregnancy and breastfeeding:** no limits; a note "Ask your doctor or midwife about food in pregnancy";
   - offline: barcode lookup needs the internet ("Scan when you're back online").
8. **Rules:** no "bad food", no red warnings for food, no streaks or points for scanning, no supplements.

### U. Run tracking with spoken guidance · Decided

**Decided (28 Nov 2026):** it pauses by itself when the person stops moving. The owner wants screen-off tracking, but there's no Apple Developer account yet, so V1 on iPhone keeps the app open with the screen awake (decided 28 Nov 2026). Design both: the screen-awake version, and the screen-off notification for later.

Opens from the walk and jog sessions already in the plans (`brisk-walk`, and `walk-jog-intervals`: "1 min jog, 2 min walk" or "2 min jog, 1 min walk"). Tracks time, distance and pace, and speaks the intervals.

1. **Before the run** · the session from the plan ("Walk and jog · 20 min · 1 min jog, 2 min walk"), a "Spoken guidance" switch, a short safety check (water, traffic, daylight; wording draft), "Start". A location permission screen before the first run: why, and "Your route stays on this phone".
2. **During the run (forest)** · the current interval as a big word ("Jog") with a countdown ring, "Next: walk 2 min", total time, distance and pace, a small map (optional), pause, and "Something hurts" (danger style, as in the workout player). Big enough to read while moving. The run keeps going with the screen off.
3. **Spoken lines (write as a list on the board):** "Jog for 1 minute", "Walk for 2 minutes", "Halfway", "Slow down so you can still talk", "Last interval", "Done. Walk slowly to cool down". Examples, marked "example".
4. **Pause and end early** · reuse the workout player's pause sheet: resume, end early, something hurts.
5. **Summary** · time, distance, intervals done, route map ("Only on this phone"), the existing "How did it feel?" rating, and the streak and points line.
6. **States:**
   - weak GPS: "Distance may be off. Time still counts.";
   - location off: it still works as a timer with spoken cues;
   - **auto-paused:** the big word changes to "Paused" with "You stopped moving. We'll carry on when you do.", and a voice says "Paused"; then "Back on" when they move again;
   - **keep the screen on (V1 on iPhone, decided):** a small "Screen stays on during your run" note and a dimmed look to save battery;
   - **screen off (later, once there's an Apple account):** a lock-screen notification shows the run is being tracked (time, distance, current interval) with a pause button;
   - pregnancy: only talk-test cues, never "faster";
   - 65+ and Gentle: walking cues.
7. **Rules:** never share routes; no "beat your record" pressure.

### V. AI coach (version 2, design later) · Decided for V2

Not needed for version 1. Include only if there's time. A virtual coach inside the workout player: it watches through the camera, counts reps, gives a few form tips, encourages, and shows the move to follow.

1. **Set up the camera** · where to put the phone (about 2 m away, whole body in view), a live check ("We can see you"), "Video stays on this phone and isn't saved".
2. **Coaching in the player** · the existing player with a small camera view, a rep count from the camera, one short form tip at a time ("Knees out a little", example), and encouragement.
3. **Follow me** · a move animation next to the camera view.
4. **"Getting tired?" hint** · when reps slow down: "Take a longer rest?" with "Rest 30 sec more" and "I'm fine".
5. **Heart rate (draft, to be decided)** · a space for a heart rate reading from a watch or the camera, marked "draft".
6. **Rules:** camera off by default; a guide, not a trainer; no form tips for pregnancy plans until reviewed.

## 6. What to hand back

- Phone designs for areas P to U (V if there's time), each state listed above, and laptop versions where marked.
- A list of every piece of text you wrote, marked "example" or "draft".
- Your questions, numbered, in one list, including anything you think is unsafe, unclear or missing.


## 7. Prompts for Google Stitch

Paste the design rules once, then one area prompt at a time.

**Design rules (paste first)**

> Design screens for "Workout App", a home workout app for Nigeria (ages 13+), mobile first (390×844), with laptop versions later. Look: "Fresh green, evolved". Paper background #F7F8F6, white cards #FFFFFF with #E1E6E2 borders, text #17201B / #45514A / #58645D. One action colour on paper: green #1E6B4A (white text). Special "moment" screens use a deep forest #0E3B2C ground with a subtle adire-style dot and diagonal weave pattern; on forest only, the action is mint #6FD3A0 (dark text #06291C) and highlights are gold #F2C25B. Soft notes: blue #E1EAF5 with #1F4A78, sand #F4EBDB with #6E4A0E (shield = protected), cream #FFF6E5 with #8A5A00 (caution), pink #FBE9E7 with #5C1712 (emergency). Fonts: Bricolage Grotesque bold for titles and big numbers, Inter for text; nothing under 12px. Corners: 16px buttons, 20px cards, 28px hero cards, pill chips. Buttons 56px tall, full width, sentence case, verb first. Borders, not shadows. Line icons, round caps. A friendly African grey parrot guide called Fola (grey, red tail, green headband) speaks in a white speech bubble; the user has a simple round avatar, never a photo, never body-shape changes. Voice: kind coach, plain short sentences, never shaming, no guilt, no emoji. Safety screens are calm with one next step. Bottom tabs: Today, Progress, Library, Me. Use grey placeholder figures, never real body photos.

**P: Points and streak points**

> Design (1) Progress › Points: this week's points as a big number, "Week streak bonus: +6", rows for how you earn points (planned session 60 a week split over the planned days; +1 per session once the session streak is 3 or more; week streak bonus 5, plus 1 for every 4 weeks, no limit; check-in 1, up to 6 a week; rest-day walk 2, up to 3 a week; weekly review 3; lesson 2, up to 3 a week; quiz 3, up to 3 a week), a small step graph showing the bonus growing 5 → 6 → 7 with "you are here", and "What never earns points" (extra workouts, pushing through pain, opening the app, food scans, photos). (2) The forest "Workout complete" screen with "+20 workout · +1 streak bonus". (3) A forest "Full week done" moment with Fola cheering, "Week streak: 4", "+6 streak bonus", "Keep it going: +7 from week 8", and a mint "See my points" button. (4) Leaderboard rows with nickname, initials, country, points and a small streak flame with the number. Also states: a protected rest day ("Your streak and bonus are safe") and a streak that just ended ("A new streak starts today. Your best is 12 sessions.").

**Q: Daily tips**

> Design (1) a "Tip of the day" card on the Today screen below the streak card: topic icon, short title, 1 to 3 sentences of example text, "Save" and "More tips"; (2) Library › Tips: today's tip, past tips by date, a Saved filter and topic chips (form, recovery, sleep, water, food, mindset, safety); (3) a tip detail with a link to a related lesson. Show a rest-day tip and a pregnancy tip with a soft "Checked for pregnancy" tag. Mark all tip text "example".

**R: Morning pop-up and notifications**

> Design (1) a reminders opt-in screen: Fola explains, two switches ("Morning encouragement", "Check-in and workout reminder") each with a preview of the notification, "Every day at 8:00 am, your time", a "Turn on reminders" button and "Not now"; (2) iPhone lock-screen notifications: "Your 20 min session is ready. Check in first so it fits how you feel.", "Rest day. A 1-minute check-in keeps your streak on track.", "5 sessions in a row. Today keeps it going."; (3) a morning bottom sheet in the app with Fola, an encouragement line, "Today: Lower body, 20 min", the streak count, a main "Check in" button and a quiet "Later"; its states: a rest day for health (no workout button), the day after pain ("How are you feeling today?"); (4) Me › Reminders with the two switches and a note when notifications are off in the phone's settings. Never guilt or "you'll lose your streak". Text is example.

**S: Progress photos (adults only)**

> Design an optional progress photo feature, private and kept on the phone only. (1) "Turn on progress photos" with three promises: Only on this phone, Never uploaded or shared, Delete anytime; (2) tips before the photo (same place, same light, phone at waist height, 10-second timer, front and optional side); (3) a camera screen with corner frame marks (no body outline) and a big countdown; (4) check the photo: Retake / Save, "Saved on this phone only"; (5) Progress › Photos: a timeline every 3 weeks, "Next photo: 19 Dec", a side-by-side compare with a slider, and stats under it ("Since 7 Nov: 18 sessions, best streak 9"); (6) a "Progress photo day" card on Today with "Take photo" and "Skip this time"; (7) delete one, delete all, turn off. Use grey placeholder figures. No share buttons, no body comments, no "before and after" labels.

**T: Food scanner**

> Design a food scanner in Library › Food: (1) Food home with a big "Scan food" button, recent scans, food lessons and "Your food guide"; (2) a barcode camera view with a frame, torch and "Type the number instead"; (3) the result for a packaged food: name, per serving calories, protein, sugar, fat and salt, a serving size control, one plain-words chip ("A good fit for your goal", "Fine now and then" or "High in sugar") with one line on why, "Learn more"; (4) not found; (5) optionally, a meal photo flow marked "later": photo, guessed dish ("Jollof rice with chicken"), "Is this right?", small / medium / large portion, and ranges ("about 450 to 600 calories") with a rough-guide note. Also a teen version with no chip and a pregnancy note "Ask your doctor or midwife about food in pregnancy". No "bad food", no red warnings, no points. Values are example.

**U: Run tracking**

> Design run tracking for a planned "Walk and jog · 20 min · 1 min jog, 2 min walk" session: (1) before the run: the session, a "Spoken guidance" switch, a short safety check, Start, and a location permission screen saying "Your route stays on this phone"; (2) during the run on forest: the current interval as a big word ("Jog") with a countdown ring, "Next: walk 2 min", total time, distance, pace, a small map, pause, and a red-outline "Something hurts" button; (3) a board listing the spoken lines ("Jog for 1 minute", "Walk for 2 minutes", "Halfway", "Slow down so you can still talk", "Last interval", "Done. Walk slowly to cool down"); (4) the summary: time, distance, intervals, route map "Only on this phone", "How did it feel?" and the streak and points line; (5) states: auto-paused ("Paused. You stopped moving. We'll carry on when you do."), the lock-screen notification while the screen is off (time, distance, interval, pause button), weak GPS ("Distance may be off. Time still counts."), location off (timer only).

## 8. Questions for the owner (from this brief)

These are also in `New features plan (28 Nov 2026).md`, section 12:

3. ~~Food scanner: barcodes, meal photos, or both?~~ Answered: barcodes first.
4. ~~Morning reminders: always 8:00 local time, or can people change the time?~~ Answered: fixed at 8:00.
5. ~~Leaderboard: show a streak flame next to each nickname?~~ Answered: yes.
