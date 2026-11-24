# Area J: Community (adults 18+ with an account) (+ laptop)

From the Workout App UI brief for Gemini (24 Nov 2026), area 10 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

File: `Community (12 Nov 2026).md`. Lives in Me › Community. No photos, videos, profiles, followers, links or messages. No points.

1. **Join** · what others see, what they never see, the rules, the nickname, "I agree to the community rules". `JoinCommunity.dc.html`
2. **Feed: Everyone** · newest first, last 30 days, 20 at a time; posts are a progress card and/or up to 280 characters; three reactions (Well done, Strong, Keep going) with counts; comments; "More" for report/block (or delete on your own). `Community.dc.html`
3. **Feed: My group** · the same, filtered to your leaderboard group; if you're not on the leaderboard, a note with "Join the leaderboard". `CommunityGroup.dc.html`
4. **New post** · pick a progress card (never level, step, pain or check-in answers; never a quick workout), up to 280 characters, comments on or off, the "Don't share health details" reminder; blocked phone numbers, emails, links and rude words shown inline while typing; limits 3 posts and 30 comments a day. `NewPost.dc.html`
5. **Post and comments** · one post, its comments, the comment box; no editing in V1 (delete and post again). `PostDetail.dc.html`
6. **Report** · reasons (rude or bullying; hate or harassment; unsafe exercise or health advice; selling or spam; someone's private details; sexual content; something else with a 200-character note) and "Also block". `ReportPost.dc.html`
7. **Community settings** · nickname, the comment dot on/off, blocked people, the rules, Leave (posts hidden at once, deleted within 30 days). `CommunitySettings.dc.html`
8. **Post removed** · which rule, "Ask us to look again" (a different moderator decides; final). `PostRemoved.dc.html`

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

> Design an adults-only community with no photos, profiles or messages: join screen (what others see: nickname and initials; never age, location, level, points or health; the rules; "I agree"); feed with Everyone and My group tabs, posts as a progress card and/or up to 280 characters, three reactions (Well done, Strong, Keep going) with counts, comments, a More menu (report, block, or delete your own); new post with inline warnings for phone numbers, emails and links and a "Don't share health details" reminder; post with comments; report reasons with "Also block"; community settings (nickname, blocked people, rules, leave); "Your post was removed" with "Ask us to look again".
