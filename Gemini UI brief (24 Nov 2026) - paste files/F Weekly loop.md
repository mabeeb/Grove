# Area F: The weekly loop

From the Workout App UI brief for Gemini (24 Nov 2026), area 6 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

1. **Weekly review** · "How was this week overall?" Too easy / Just right / Too hard as faces with words; a meter toward the next step ("From week 4, three 'just right' or two 'too easy' weeks move you up; two 'too hard' step you back"). *Engine ready.* `WeeklyReview.dc.html`
2. **Upper, lower and core** · the same three answers per region, optional; a region can go at most one set above the week. *Engine ready.*
3. **Your next week** · what changes, old and new side by side; easier weeks explained (every 4th week on a step is lighter); "Keep this week's plan". *Engine ready.* `WeekResult.dc.html`
4. **Level up** · the level path (Gentle, Moderate, Challenging; steps 1 to 3 inside each) with the new step, a celebration on forest. *Engine ready.*
5. **What changed in your plan** · after any rebuild (equipment, space, days): a before/after list. *Planned.* `WhatChanged.dc.html`
6. **Make it harder** · offered from week 4, after beginner lessons 1 and 3; saved as a request that starts at the next allowed step-up; shows the harder version of each move. *Planned.* `MakeHarder.dc.html`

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

> Design: weekly review "How was this week overall?" (Too easy / Just right / Too hard as faces with words, a meter toward the next step); optional upper body / lower body / core ratings; "Your next week" with old and new values side by side and a note that every 4th week is lighter; level up on forest with a level path (Gentle, Moderate, Challenging, steps 1–3 in each); "What changed in your plan" before/after list; "Make it harder" offered from week 4, saved as a request for the next step-up.
