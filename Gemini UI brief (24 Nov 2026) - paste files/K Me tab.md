# Area K: Me tab (+ laptop)

From the Workout App UI brief for Gemini (24 Nov 2026), area 11 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

1. **Profile** · avatar header, name, level and style, streak; rows: My plan, Health and injuries (with the area status), Change my avatar, Community and Leaderboard (adults only), Reminders, Account, Privacy and data, Appearance and language, Help. *Planned.* `Profile.dc.html`
2. **My plan** · the week, level and step, style, days, minutes, what's paused and why. *Planned.* `MyPlan.dc.html`
3. **Change my plan** · fixed reasons: missing equipment (swap or rebuild), too hard or too easy (weekly-review rules), less time (today only), pain (the safety flow), space (rebuild); plus days, minutes, how moves are grouped (sets or circuit) and workout style. "Your level and progress stay." *Engine ready.* `ChangePlan.dc.html`
4. **Edit where and when** · *Planned.* `ProfileEdit.dc.html`
5. **Health and injuries** · areas on the lighter plan, the recovery check entry, cleared red flags, consent for the recovery check. *Planned.*
6. **Avatar and outfits editor** · tone, hair, unlocked outfits. *Planned.*
7. **Reminders settings** · on/off, time, workout days only. *Planned.* `RemindersSettings.dc.html`
8. **Account** · sign-in method, email, sign out, delete account. *Planned.* `Account.dc.html`
9. **Privacy and data** · "Your health answers stay on this phone"; health-answer sync (off unless turned on); "Help improve the app" (off unless turned on); what we store; Download my data (ready within 24 hours); Delete my account (after a 7-day wait). *Planned; legal review.* `Privacy.dc.html`, `ImproveConsent.dc.html`, `DeleteAccount.dc.html`
10. **Appearance and language** · Light, Dark, Match my phone (dark later); English now; Pidgin, Yoruba, Igbo and Hausa later (the owner sets the order); bigger text; "Calmer Ayo" (less motion); voice cues. *Planned.*
11. **Help** · FAQs, contact Support, report a bug (goes to the admin feedback inbox). *Planned.*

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

> Design the Me tab: profile header with the avatar on forest; rows for My plan, Health and injuries (showing "Knee: lighter"), Change my avatar, Community and Leaderboard (adults only), Reminders, Account, Privacy and data, Appearance and language, Help. Then: Change my plan (reasons: missing equipment, too hard or too easy, less time, pain, space; plus days, minutes, sets or circuit, workout style; "Your level and progress stay"); Privacy and data ("Your health answers stay on this phone", health sync off by default, help improve off by default, download my data within 24 hours, delete my account after a 7-day wait); Appearance and language (Light, Dark, Match phone; English now, Pidgin, Yoruba, Igbo, Hausa later; bigger text; Calmer Ayo).
