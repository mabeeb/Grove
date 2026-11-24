# 00 Paste first: rules and design system

From the Workout App UI brief for Gemini (24 Nov 2026). **Paste this whole file once at the start of a Gemini chat**, then paste one area file at a time. Everything Gemini needs is in these files; it does not need the project folder.

## The area files

Design them in this order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

- `A App shell and navigation.md`: App shell and navigation
- `B Accounts.md`: Accounts (guest first, account later) (+ laptop)
- `C Sign-up additions.md`: Sign-up additions
- `D Today one-day changes.md`: Today: one-day changes (all *Engine ready*)
- `E Workout player.md`: The workout player (+ laptop)
- `F Weekly loop.md`: The weekly loop
- `G Progress tab.md`: Progress tab (+ laptop)
- `H Library additions.md`: Library additions (+ laptop)
- `I Recovery check.md`: Injury recovery check (all *Planned*; needs the legal review and the trainer's wording)
- `J Community.md`: Community (adults 18+ with an account) (+ laptop)
- `K Me tab.md`: Me tab (+ laptop)
- `L Teens.md`: Teens (13 to 17)
- `M Trainer profiles.md`: Trainer profiles (V1 scope, not specified yet)
- `N Admin site.md`: The admin site (laptop, staff only)

## 1. The app in one paragraph

A home-first workout app for Nigeria, on phone and laptop, for people aged 13 and over (under 13s can't use it). It asks a short guided questionnaire, then builds a **safe, personal weekly plan** of bodyweight and household-item exercises from a trainer-reviewed library. It adjusts **today** with a daily check-in, adjusts **next week** with a weekly review, and keeps people coming back with streaks, badges, lessons, a leaderboard and an adults-only community. A guide character, **Ayo** (an African grey parrot), asks the questions and reacts. Each person has an **avatar** that never changes body shape. Version 1 is free and rule-based (no AI-made plans). Staff run it from an **admin site** on a laptop.

## 2. Rules you must follow

**Safety and honesty**
- **Never invent exercises, doses, rules or features.** Use the exercise names, numbers and rules in this brief and the files it points to. If you need an example, label it "example".
- **Safety screens are calm and give one next step.** Name the reason, then the action. Emergency lines give the number: "Call emergency services (112 in Nigeria)." Never celebrate on a health answer.
- **A skipped or declined safety answer is "unknown", never "no".** Screens never imply otherwise.
- **Flag, don't guess.** Anything about exercise safety goes to the trainer; anything about law (teen consent, health data, age checks, data retention) goes to the legal review. Put these in your questions list.
- **Final wording waits for review** on: the age gates, teen consent, health questions, pregnancy and after-birth questions, the recovery check, and the community rules. Draft it in the voice below and mark it "draft".

**Privacy**
- Health answers stay on the phone unless the person opts in to sync. **No staff role can read health answers, not even the super admin.** Admin dashboards show totals only, and groups under 10 people are hidden.
- Community and leaderboard show the **nickname only**: never age, location, level, plan, points, health answers, photos, email or real name.
- No body photos anywhere. The avatar is never a photo.
- Use made-up names in mock-ups. Never put real people's data in a design or a prompt.

**Teens (13 to 17)**
- No leaderboard and no community: their Me rows and "Share" links are **hidden**, not locked.
- Teen limits apply to plans, and a parent or guardian consent step comes before any data syncs.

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
| Ayo | feather #9AA4A7, wing #737E82, belly #C9D0D2, face #EEF1F1, beak #2A2D2E, tail #C8312A, headband = `primary` | |
| Avatar skin tones | #F1C9A5, #D9A066, #A8693D, #7A4A2A, #4E2F1E | Hair #221B17 |

Dark values exist in `theme.ts`, but **dark mode is not designed yet**: design light first.

### 3.2 Type, space and shape
- **Bricolage Grotesque** (weight 700 in the app) for: timer 72px, hero 36px, display 32px, title 28px (34px on laptop), heading 20px. **Inter** for: subheading 17/600, body 16/400, body-small 15, note 13, label 12/600 uppercase with letter spacing. Nothing smaller than 12px; inputs 16px.
- Spacing on a 4px grid (4, 8, 12, 16, 20, 24, 32, 40). Phone side gutter 20px. Laptop content max 1200px wide.
- Corners: 12 icon wells and inputs · 16 buttons and notes · 20 cards, option rows, bubbles · 28 the forest hero · pill for chips, pills and dots.
- Tap targets at least 44px; main buttons 56px tall and full width on phones.
- Depth: borders on paper. Only Ayo's bubble and bottom sheets have a shadow.
- Motion 150 to 250ms ease-out; all of it stops with "reduce motion". The rest timer never flashes.
- Focus: a 2px `primaryText` outline, 2px away (mint on forest).

### 3.3 Components to reuse (don't redraw them differently)
- **Button:** primary (green), ghost (outline), mint (on forest), glass (quiet, on forest), danger (red outline, for "Something hurts"). Verb first, sentence case.
- **Answer card (OptionRow):** full-width row, optional icon well, a `<small>` line, an optional right tag ("Main goal", "Soon"). Selected = 2px `primary` border on `primarySoft`.
- **Chip:** pill, 44px tall, for short answers.
- **Speech bubble:** Ayo's question, white on paper, tail corner bottom-left; the person's reply on `primarySoft`, right-aligned.
- **Note:** soft ground plus an icon, one or two sentences. Tones: info, protect (shield), warn, danger, ok, lighter (dashed gold outline).
- **Hero card:** forest with the adire pattern, eyebrow in mint, title in Bricolage, pills, one mint button, Ayo peeking from the corner.
- **Streak card:** two-tone flame, "5 sessions · in a row · 2 full weeks", Ayo's line, seven day dots (done tick, today ring, upcoming outline, protected shield, rest grey), goal bar, and the line "Rest days and check-in rest days never break your streak".
- **Pill, Card, Row link** (icon well + title + line + chevron), **icon well**, line icons on a 24px grid (1.6 to 2px stroke, round caps).

### 3.4 Voice
- A kind coach: friendly, plain words, short sentences, never shaming. No "no excuses", no guilt about missed days.
- "You" for the app; Ayo speaks as "I". Sentence case everywhere. Numbers as digits ("30 min", "3 sets of 12", "12 each side").
- Say exactly what changed: "3 sets per move becomes 2", with old and new side by side.
- No emoji in app copy.

### 3.5 Ayo and the avatar
- **Ayo's moods:** idle (waiting), talk (asking), nod (most answers), hop (a goal, a style, the days), think (a number, "making your plan"), care (an injury, a health answer, feeling unwell: never a celebration), serious (a red flag: still, no play), cheer (real achievements only: plan ready, workout done, streak, level up).
- Ayo sits bottom-left of the bubble: 56 to 88px on question screens, 120 to 230px in heroes, 36 to 44px in menus. Every question is also plain text for screen readers.
- Never: Ayo hurt, tired, cross, scolding, or on a screen that's only about data or privacy.
- **Avatar:** 5 skin tones, 4 hair options (low cut, braids, locs, headwrap). It never changes body shape: progress unlocks outfits and accessories. Never a photo.

### 3.6 Layout
- **Phone:** 390 × 844 frames. Four tabs at the bottom: **Today, Progress, Library, Me**. Question screens have a back button, a step label and a progress bar at the top, Ayo and the question in the middle, answers and "Next" in a footer.
- **Laptop:** a 248px forest side menu with Ayo, the same four items and the avatar card; content centred, up to 1200px; cards in a 1.65 : 1 grid. Under 1180px the grid becomes one column; under 900px the side menu becomes a top bar. The workout player has no side menu.
- **Admin site:** laptop only, its own layout (section 5, area N).

## 4. What already exists (don't redesign these)

**Built in the app with the UI 2.0 look** (code on `dev`):
- Sign-up: welcome, nickname, avatar builder, date of birth, gender, the health check (pain areas as chips, red flags), starting point (activity, stairs, floor, balance, experience, quit reasons, how hard to start), goals (up to 2), workout style (Normal now; six "Coming soon"), where and when (space, equipment, quiet, days, minutes, time of day), daily habits, the plan-ready screen with a streak goal and hold-to-commit, teen consent, under 13.
- Today (Home): greeting with avatar, forest hero for today's session or a rest-day card, streak card, this week, your plan, plan-on-hold and focus-unavailable states, welcome for new people.
- Check-in: energy tiles, sleep, body answers, soreness, pain areas, "Go lighter today", the "Today, adjusted" sheet, the rest and safety-stop screen.
- Workout: overview with moves and "Form", rest-day page, "Workout complete" on forest with the streak.
- Library home, exercise detail, focus workouts (Core, Glutes, Legs, Arms, Upper body; 10, 20 or 30 min).

**Already designed on the UI 2.0 canvas, not built** (use as the starting point, keep the look): equipment pictures, body-picture picker, strength check, reminders with a preview, "Make today work" with short on time, swap and move, the workout player, rest timer, rate each move, weekly review, upper/lower/core ratings, next week and level up, level path, streak calendar, badges and outfits, leaderboard, style preview, recovery check (4 screens), community (3 screens), Me (4 screens), laptop Today, workout and Library.

**Older designs with the right content but the old look:** 194 boards as HTML in `Design source/screens/` (for example `WeeklyReview.dc.html`, `AdminOverview.dc.html`). Use them for **what's on each screen**; use section 3 for **how it looks**.

**Rules the UI 2.0 canvas now follows** (fixed in canvas version 30, 24 Nov 2026; older screenshots may still show the mistakes):
- **Equipment:** V1 has only sturdy chair, wall, table or kitchen counter, doorway, step or stairs, backpack, and "none of these". Wall and Doorway start ticked. **No water bottles, dumbbells, resistance bands or mats in V1.**
- **Community reactions** are three positive words, **Well done, Strong, Keep going**, one per person per post, not a heart.
- **Teens never see Community:** the Me row and "Share" link are hidden. Don't design a "not available" screen for teens; the canvas now shows the Report screen in that place.
- **Where the leaderboard lives:** the spec puts Leaderboard in Me (next to Community); the UI 2.0 canvas puts it in Progress. **Ask the owner** and design it so it can sit in either.

## 6. What to hand back

- **Frames:** phone 390 × 844; laptop 1440 × 900 (plus 860 for the top-bar layout); admin 1440 × 900 (plus one 1024).
- **Names:** `Area-Number Name`, for example `D2 Short on time`, `N14 Recovery queue`.
- **Per screen:** the default state plus the states listed (empty, loading, error, teen, offline) where they apply.
- **Real content** from this brief and the files; examples labelled "example".
- **A questions list** at the end: anything you had to assume, and every item for the trainer, the doctor, the legal review or the owner.
- **Order:** A, C, D, E, F, G, K, H, B, I, J, L, N. Today, the workout and the weekly loop matter most to people.

## 8. Open questions to raise with the owner

1. Leaderboard in Progress (UI 2.0) or in Me next to Community (spec)?
2. Badges: which ones, and which unlock outfits?
3. Ending a workout early: when does it count as done for the streak?
4. Recovery check: the trainer's response-time target (2 days proposed) and the wording [trainer, legal].
5. Account deletion: what happens if someone changes their mind during the 7-day wait?
6. Languages after English, and in what order.
7. Trainer profiles (V1 scope): what they are, before any design.
8. Dark mode: when to design it.
9. Confirm 112 as the emergency number to show [legal].
