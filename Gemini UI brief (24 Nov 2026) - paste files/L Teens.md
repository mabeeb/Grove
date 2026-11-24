# Area L: Teens (13 to 17)

From the Workout App UI brief for Gemini (24 Nov 2026), area 12 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

- Same screens, with Community and Leaderboard **hidden** everywhere (Me rows, "Share", Board tab).
- **Parent or guardian consent** (built, wording under legal review) and its laptop version: `ParentConsent.dc.html`.
- Show one Me screen and one Progress screen as a teen sees them.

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

> Show the same app for a 15-year-old: the Me tab without Community or Leaderboard rows, Progress without the Board tab, and Workout complete without "Share to Community". Nothing says "locked"; those things simply aren't there. Also the parent or guardian consent screen: a consent tick, the guardian's name and email, and "Use the app offline only". Mark the consent wording as draft for legal review.
