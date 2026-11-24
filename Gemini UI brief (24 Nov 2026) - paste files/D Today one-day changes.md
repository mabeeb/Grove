# Area D: Today: one-day changes (all *Engine ready*)

From the Workout App UI brief for Gemini (24 Nov 2026), area 4 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

The engine changes **today only**; the plan, level and progress never change here. File: `Plan templates/today_session.py`.

1. **"Make today work" sheet** · six options: short on time; swap a move; move it to another day; somewhere different (other kit, need quiet, less space); split it in two; feeling strong. "Feeling strong" is hidden when the check-in or a safety rule says no (easier week, pregnancy, after birth, red flag, ongoing condition, feeling sick).
2. **Short on time** · a big minutes number and slider (10 up to the planned time), a "what fits" list (warm-up short, sets cut first, then moves from the end, balance work kept), never below the level's minimum sets.
3. **Swap a move** · the move being swapped on forest, then alternatives that train the same muscles at the same difficulty, each with what it uses. Names come from the engine.
4. **Move a session** · the week as a list, taken days marked, a back-to-back warning on the day it affects ("two leg days in a row"), "A moved session counts on its new day."
5. **Somewhere different** · today's equipment, quiet and space, then the rebuilt session with every safety rule.
6. **Split it in two** · part 1 now, part 2 later, each with its own warm-up and cool-down; how the second part is reached later.
7. **Feeling strong** · "one more set on the main moves, within your level", confirm.
8. **No workout today** · a plan day with nothing safe left after the check-in, or no plan yet; what to do instead. *Planned.* `NoWorkoutToday.dc.html`
9. **Welcome back after a break** · Ayo hops; "You've been away 3 weeks"; what changes (under 2 weeks: nothing; 2–3 weeks: one step back; 4–7 weeks: two steps back; 8+ weeks: start of the level below); "Weekly reviews start again"; this week's sessions; streak restarts, best kept. *Engine ready.* `Decision Model/weekly_progression.py` (`after_break`)
10. **Quick workout and quick session** · a one-off workout that doesn't change the plan, earns no points and can't be shared. *Planned.* `QuickWorkout.dc.html`, `QuickSession.dc.html`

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

> Design a bottom sheet "Make today work · Just for today. Your plan stays the same." with six options: I'm short on time; Swap a move (same muscles, same difficulty); Move it to another day (your streak follows it); I'm somewhere different (other kit, need quiet, less space); Split it in two (each part has a warm-up); I'm feeling strong (one more set on the main moves). Then one screen per option: short on time with a big minutes number and slider and a "what fits" list; swap a move with the current move on forest and 3 example alternatives; move a session as a week list with a back-to-back warning; somewhere different; split in two; feeling strong. Also "Welcome back" after 3 weeks away: one step back (3 sets become 2), same level and moves, weekly reviews start again, this week's 3 sessions, streak restarts.
