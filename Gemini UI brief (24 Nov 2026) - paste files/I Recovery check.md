# Area I: Injury recovery check (all *Planned*; needs the legal review and the trainer's wording)

From the Workout App UI brief for Gemini (24 Nov 2026), area 9 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

File: `Upgrades from Simple and Liftoff (23 Nov 2026).md` §3.

1. **Area status on Home** · "Your knee: lighter plan for now" with a "Feeling better?" button.
2. **The questions** · R1 which area; R2 how long it has felt normal (less than a week / 1 to 2 weeks / more than 2 weeks); R3 does it hurt now in daily life (not at all / a little / yes); R4 has a doctor or physio said to keep resting it (yes / no / I haven't seen anyone); R5 a test move for the area, for example 5 sit-to-stands for a knee (yes / no / I didn't try).
3. **Not yet** · shown unless R3 is "Not at all", R4 isn't "Yes" and R5 is "Yes": "Let's keep the lighter plan a bit longer. Try the check again in a week." If it hurts more or has hurt about a week: see a doctor or physiotherapist.
4. **Consent** · what the trainer sees (area, the answers, style and level) and what they never see (name, contact details, other health answers); Agree and send / Not now; withdraw any time in Me › Health.
5. **Waiting** · a three-step timeline (sent, trainer reviewing, decision); the lighter plan keeps going; withdraw consent. Response target is the owner's call (2 days proposed).
6. **Decisions** · Approved (the area unlocks; the next session has about half the sets for that area, then normal; if it hurts again, the check-in brings back the lighter plan at once) · Keep lighter for now (check again in 1 or 2 weeks) · Suggest a physiotherapist (a fixed, kind message).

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

> Design an injury recovery check: Home shows "Your knee: lighter plan for now · Feeling better?"; questions (how long has it felt normal; does it hurt now in daily life; has a doctor or physio said to keep resting it; can you do 5 sit-to-stands without pain); a "not yet, try again in a week" result; consent (the trainer sees the area, these answers, style and level; never name, contact details or other health answers; Agree and send / Not now); waiting timeline (sent, trainer reviewing, decision) with "your lighter plan keeps going"; approved on forest; keep lighter for now; see a physiotherapist.
