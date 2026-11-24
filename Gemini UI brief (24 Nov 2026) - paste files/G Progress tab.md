# Area G: Progress tab (+ laptop)

From the Workout App UI brief for Gemini (24 Nov 2026), area 7 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

1. **Progress overview** · tabs: Path, Streak, Badges, Board (Board only for adults with an account). Stats: workouts, time moving, week of training. *Planned.*
2. **Level path** · a winding road through the three levels and their steps, the avatar on the current step, the next step in outline, Challenging locked until reached. *Engine ready.*
3. **Streak calendar** · a month grid: done (green tick), protected rest (gold shield), today (ring), rest (blank). **No red "missed" days.** Current and best streak, goal progress. *Engine ready.* `Decision Model/streaks.py`
4. **History** · past weeks and sessions, with what was lighter or swapped; no health answers shown. *Planned.* `History.dc.html`
5. **Badges and outfits** · badges reward habits and listening to your body, never pushing through pain; some unlock avatar outfits (adire-print tee, gold headband). The badge list is a proposal for the owner. *Proposal.*
6. **Points explained** · a full planned week is 60 points at every level; check-ins, walks, weekly reviews, lessons, quizzes and a daily sign-in add a little; **the weekly maximum is 117**; no points for extra sessions, pushing through pain or community posts. *Planned.* `Backend and database.md`
7. **Join the leaderboard** · adults with an account; what others see (nickname only); nickname check; agree. *Planned.* `JoinLeaderboard.dc.html`
8. **Leaderboard** · boards: **My group** (default: up to 30 people who joined around the same time), country (optional), global; your row highlighted; your points out of 117; "Resets Monday 00:00 Nigeria time (WAT)"; report a nickname. *Planned.* `Leaderboard.dc.html`, `LeaderboardState.dc.html`

## What to hand back

- **Frames:** phone 390 × 844; laptop 1440 × 900 (plus 860 for the top-bar layout); admin 1440 × 900 (plus one 1024).
- **Names:** `Area-Number Name`, for example `D2 Short on time`, `N14 Recovery queue`.
- **Per screen:** the default state plus the states listed (empty, loading, error, teen, offline) where they apply.
- **Real content** from this brief and the files; examples labelled "example".
- **A questions list** at the end: anything you had to assume, and every item for the trainer, the doctor, the legal review or the owner.
- **Order:** A, C, D, E, F, G, K, H, B, I, J, L, N. Today, the workout and the weekly loop matter most to people.

## Design rules for Stitch (paste first)

> Design screens for "Workout App", a home workout app for Nigeria (ages 13+), mobile first (390×844), with laptop versions later. Look: "Fresh green, evolved". Paper background #F7F8F6, white cards #FFFFFF with #E1E6E2 borders, text #17201B / #45514A / #58645D. One action colour on paper: green #1E6B4A (white text). Special "moment" screens use a deep forest #0E3B2C ground with a subtle adire-style dot and diagonal weave pattern; on forest only, the action is mint #6FD3A0 (dark text #06291C) and highlights are gold #F2C25B. Soft notes: blue #E1EAF5 with #1F4A78, sand #F4EBDB with #6E4A0E (shield = protected), cream #FFF6E5 with #8A5A00 (caution), pink #FBE9E7 with #5C1712 (emergency). Fonts: Bricolage Grotesque bold for titles and big numbers, Inter for text; nothing under 12px. Corners: 16px buttons, 20px cards, 28px hero cards, pill chips. Buttons 56px tall, full width, sentence case, verb first. Borders, not shadows. Line icons, round caps. A friendly African grey parrot guide called Ayo (grey, red tail, green headband) asks questions in a white speech bubble; the user has a simple round avatar (5 skin tones, low cut / braids / locs / headwrap), never a photo, never body-shape changes. Voice: kind coach, plain short sentences, never shaming, no emoji. Safety screens are calm with one next step; emergencies say "Call emergency services (112 in Nigeria)". Never show health details on shared screens. Bottom tabs: Today, Progress, Library, Me.

## Stitch prompt for this area

> Design the Progress tab with tabs Path, Streak, Badges, Board: a winding level path with the avatar on the current step; a month streak calendar (green tick done, gold shield protected rest, ring today, blank rest, never red missed days); history of past weeks; badges that reward habits and listening to your body, some unlocking avatar outfits; a points explainer (60 for a full planned week, small extras for check-ins, reviews, lessons, quizzes and a daily sign-in, weekly maximum 117, nothing for extra sessions or pushing through pain); join the leaderboard (adults, nickname only); the leaderboard with My group (up to 30 people), country and global, your row highlighted, "Resets Monday 00:00 WAT".
