# Area E: The workout player (+ laptop)

From the Workout App UI brief for Gemini (24 Nov 2026), area 5 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

Today the app shows a list with "Finish workout". These screens guide the session one move at a time.

1. **Warm-up** · each warm-up move with a timer, "Skip warm-up" only with a caution. *Planned.* `WarmUp.dc.html`
2. **Exercise player** · move 2 of 6, set 2 of 3, a big illustration area, the rep count or a countdown ring for timed moves, "each side" handling, two short cues, voice cues on/off, "Set done" as the main button, previous and pause. *Planned.*
3. **Rest timer** · forest, a ring countdown, "+15 sec", "Skip rest", next up, a breathing tip from Ayo. Never flashes. *Planned.* `Rest.dc.html`
4. **Pause and leave** · resume, end early (it still counts as done if most of it was done: ask the owner the rule), "Something hurts". *Planned.*
5. **Something hurts (mid-workout)** · where, how strong, then: skip this move, swap it, or end today; strong pain ends the session with the emergency note. Records a protected day when the session ends for health. *Planned.* `SomethingHurts.dc.html`
6. **Find your load (backpack)** · for backpack moves: how to load it safely and check the weight feels right. Wording from the trainer. *Planned.* `WeightCheck.dc.html`, `EquipmentPage.dc.html`
7. **Cool-down** · as warm-up. *Planned.*
8. **Rate each move** · Too easy / Just right / Too hard per move, the result shown under the answer ("Next time: one set fewer on this move"). Optional. *Engine ready.* `weekly_progression.py` (`move_feedback`)
9. **Workout complete additions** · "Share to Community" (adults with an account only; never for quick workouts), badge earned (if badges are approved). *Planned.* `SessionDone.dc.html`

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

> Design a one-move-at-a-time workout player: warm-up with a timer; exercise player (move 2 of 6, set 2 of 3, large illustration area, a huge rep count or a countdown ring for timed moves, two short form cues, "Set done" main button, previous and pause); rest timer on forest with a ring countdown, +15 sec, Skip rest, next up and a breathing tip; pause sheet (resume, end early, something hurts); "Something hurts" flow (where, how strong, then skip / swap / end today; strong pain ends the session calmly with the emergency note); cool-down; "rate each move" (Too easy / Just right / Too hard per move, with the result under each answer).
