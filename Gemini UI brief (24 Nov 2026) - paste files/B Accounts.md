# Area B: Accounts (guest first, account later) (+ laptop)

From the Workout App UI brief for Gemini (24 Nov 2026), area 2 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

People start as guests on the phone. An account saves the plan to the server and is needed for the leaderboard and community. Accounts are Google or email.

1. **Save your plan** · why save (new phone, leaderboard, community), Google button, email button, "Not now". *Planned.* `SavePlan.dc.html`
2. **Create account with email** · email, password with rules shown, terms and privacy links (versions from admin). *Planned.* `CreateAccount.dc.html`
3. **Verify email** · a 6-digit code, resend timer, wrong-code state. *Planned.* `VerifyEmail.dc.html`
4. **Sign in** · Google, email and password, "Forgot password". *Planned.* `SignIn.dc.html`
5. **Forgot and reset password** · two screens, plus "check your email". *Planned.* `ForgotPassword.dc.html`, `ResetPassword.dc.html`
6. **Recover account** · for people who lost access to their email; sends a request to Support. *Planned.* `RecoverAccount.dc.html`
7. **Start my plan over** · what's kept (account, streak history) and what resets; a calm confirm. *Planned.* `StartOver.dc.html`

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

> Design guest-to-account screens: "Save your plan" (why: new phone, leaderboard, community; Continue with Google; Continue with email; Not now), create account with email, verify a 6-digit email code, sign in, forgot and reset password, recover account, and "Start my plan over" (what's kept, what resets).
