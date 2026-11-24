# Area C: Sign-up additions

From the Workout App UI brief for Gemini (24 Nov 2026), area 3 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

1. **Before the health questions** · why we ask, what stays on the phone, "Skip for now" is allowed and treated as unknown. *Planned; wording needs legal review.* `Consent.dc.html`
2. **Pregnancy and after-birth follow-ups** · pregnant: due date, complications, exercised before; after birth: weeks since, C-section, cleared, exercised before. "Prefer not to say" keeps the plan locked. Check whether `apps/web/screens/HealthCheckScreen.tsx` already asks these before designing. *Planned; doctor and legal review.* `Pregnancy.dc.html`, `AfterBirth.dc.html`, `Questionnaire.md`
3. **Waiting for your doctor's or midwife's OK** · the locked plan for after birth or complications, with what stays open (library, lessons) and "I've been cleared". *Planned.* `WaitClearance.dc.html`
4. **Equipment as pictures (P8)** · a tap grid with a tick on each pick, **V1 list only** (section 4). *Proposal.*
5. **Body picture for pain (P5)** · a simple front-on figure with 7 tappable zones beside the 14 area chips. *Proposal.*
6. **Quick strength check (P3)** · push-ups in a row: 0 / 1–5 / 6–15 / 16+, used only to *suggest* a level; the person's choice still decides. Thresholds wait for the trainer. *Proposal.*
7. **Building your plan** · forest, Ayo thinking inside a filling ring, steps that tick as the engine finishes (answers checked, injuries kept safe, moves chosen, week set). *Planned (canvas has it).* `Building.dc.html`
8. **Reminders opt-in with a preview (P10)** · the real notification text, time chips, "only on workout days", Turn on / Not now. Asked after the plan, never during health questions. *Proposal.* `Reminders.dc.html`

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

> Design sign-up additions in the same guided style (Ayo asks in a bubble, big answer cards, progress bar at the top). (1) "Before the health questions": why we ask, answers stay on this phone, skipping is allowed and counts as unknown, Continue. (2) Pregnancy follow-ups (due date, complications yes or no, exercised before) and after-birth follow-ups (weeks since birth, C-section, cleared by a doctor or midwife, exercised before); "Prefer not to say" keeps the plan locked. (3) "Let's wait for your doctor's or midwife's OK": the library and lessons stay open, and "I've been cleared". (4) Equipment as a picture grid with ticks: sturdy chair without wheels, wall (ticked for you), table or kitchen counter, doorway (ticked for you), step or stairs, backpack, none of these. No bottles, dumbbells, bands or mats. (5) A simple front-on body picture with tappable zones next to area chips, for "where does it hurt". (6) A quick strength check: push-ups in a row 0 / 1–5 / 6–15 / 16+, which only suggests a level. (7) "Making your plan" on forest with Ayo thinking and steps ticking as they finish. (8) Reminders opt-in showing the real notification text, time chips and "only on workout days". Mark all health wording as draft.
