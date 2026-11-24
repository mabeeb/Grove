# Area N: The admin site (laptop, staff only)

From the Workout App UI brief for Gemini (24 Nov 2026), area 14 of 14. Suggested order: A, C, D, E, F, G, K, H, B, I, J, L, M, N.

**How to use this file**
- **Gemini chat:** in a new chat, paste "00 Paste first" once, then paste this file. Ask for this area's screens only.
- **Google Stitch:** paste the "Design rules for Stitch" block below once per project, then the "Stitch prompt" block. Add screenshots of the UI 2.0 canvas boards as image references if you have them.
- File names like `NoWorkoutToday.dc.html` are old designs in the project folder. They are optional: the facts you need are written here.

## Screens in this area

Each entry: what it's for · what's on it · states to show · rules · status · files to read. **Status:** *Engine ready* = the logic exists in the engine, the screen doesn't; *Planned* = specified, not built; *Proposal* = an idea waiting for the owner. Design phone first; add laptop where marked **(+ laptop)**.

File: `Backend and database.md` §5 and §11; `Community (12 Nov 2026).md` §7; `Upgrades from Simple and Liftoff (23 Nov 2026).md` §3.3. Old designs: `Admin*.dc.html`. Built with an admin toolkit (Refine or React Admin) later, so keep to tables, forms, filters and detail panels.

**Look:** the same tokens, calmer: `bg` page, white cards and tables, a forest left menu with the app mark and the staff member's avatar initials, no Ayo animations (a small static Ayo on empty states is fine). Desktop 1440 × 900, with one 1024 view.

**Rules on every page:**
- The menu shows only sections the person has a permission for; buttons they can't use don't appear (an editor never sees "Publish"). The server checks too.
- **No page ever shows health answers.** Dashboards show totals; groups under 10 people are hidden.
- Staff use 2-step sign-in. Granting roles, changing settings and deleting things ask for the password again if the last sign-in was over 15 minutes ago.
- Every action is logged.

**Built-in roles:** Super admin, Admin, Content editor, Content reviewer, Moderator, Support, Communications, Viewer, **Trainer reviewer** (recovery queue only), and Trainer (2.0, greyed out).

**Pages:**
1. **Staff sign-in and 2-step code** · plus "lost my 2-step device".
2. **Overview** · active users, sign-ups, workouts, onboarding finish rate, week-2 return, and a card per section with its alerts. Staff without `insights.view` see their own work summary. `AdminOverview.dc.html`, `AdminEditorView.dc.html`
3. **People** · sign-ups over time, active users, age groups, states, guests vs accounts, deletion requests; search a person (account details only). `AdminPeople.dc.html`
4. **Training** · plans by level, days and minutes; sessions done vs planned; check-in and "go lighter" rates; weekly review results and level changes; most common swaps; doctor stops (totals only). `AdminTraining.dc.html`
5. **Leaderboard** · members, top lists, week/month/all time, adults or teens views as totals, open nickname reports. `AdminLeaderboard.dc.html`
6. **Exercises** · the library with status (Draft, In review, Published, Paused, Retired), search, insights strip (most viewed, most "Something hurts", missing media). `AdminExercises.dc.html`
7. **Exercise editor** · every tag, the write-up, media, preview as the app shows it, library checks, Submit / Publish / Pause. The reviewer must be a different person from the editor; publishing runs the library checks. `AdminExerciseEdit.dc.html`
8. **Media** · every image and video, where it's used, size, missing alt text, upload. `AdminMedia.dc.html`
9. **Lessons and quiz editor** · finish rate per lesson, first-try pass rate per quiz question. `AdminLessons.dc.html`, `AdminLessonEdit.dc.html`
10. **Feedback and safety** · safety alerts (an exercise with far more "Something hurts" than usual, with a Pause button), feedback, bug reports. `AdminFeedback.dc.html`
11. **Community posts** · reported posts and comments, auto-hidden after 3 reports; keep, remove (naming the rule), mute for 7 days, remove from the community; appeals decided by a different moderator; target 24 hours. Never shows age, location, email or health answers. `AdminCommunity.dc.html`
12. **Announcements** · an in-app card or a notification; audience everyone, a state, a level, or adults only (never health answers); schedule; past announcements. `AdminAnnouncements.dc.html`
13. **Requests** · account recovery, leaderboard reports, data download and deletion requests. `AdminRequests.dc.html`
14. **Recovery check queue (Trainer reviewer only)** · each request shows only a request number, age band, area, R2 to R5, style and level; decisions Approve / Keep lighter (1 or 2 weeks) / Suggest a physiotherapist; other admins see counts only; every view and decision logged; deleted 30 days after the decision (legal review). *New since the old designs.*
15. **Team** · staff list with roles, invite by email, change roles, add a backup super admin (the last super admin can't be removed). `AdminTeam.dc.html`
16. **Roles** · built-in and custom roles with their permissions; create or edit a custom role (super admin). `AdminRoles.dc.html`, `AdminRoleEdit.dc.html`
17. **Settings** · points values, feature switches (including Community), terms and privacy notice versions, minimum app version, maintenance message, community word list and limits. `AdminSettings.dc.html`
18. **System health** · server, database, sync errors, email delivery, push, storage, backups and the last restore test, app versions in use. `AdminSystem.dc.html`
19. **Audit log** · who did what and when, filters; never health answers. `AdminAudit.dc.html`
20. **My admin profile** · details, roles, a plain list of what you can and can't do, 2-step status, devices, your recent actions, "Request more access". `AdminProfile.dc.html`, `AdminEditorProfile.dc.html`
21. **Trainers (2.0)** · a greyed-out menu item only.
22. **Empty, loading, no-permission and error states** for tables and pages.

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

> Design a laptop admin site (1440×900) for staff of a workout app, using the same colours with a forest left menu, white tables and cards, and no health data ever shown (totals only; hide groups under 10). Pages: staff sign-in with a 2-step code; Overview dashboard (active users, sign-ups, workouts, onboarding finish rate, week-2 return, a card per section with alerts); People (charts, search by account details only); Training (plans by level, sessions done vs planned, check-in and go-lighter rates, review results, common swaps); Leaderboard; Exercises table with status (Draft, In review, Published, Paused, Retired) and an exercise editor (tags, write-up, media, preview, checks, Submit / Publish / Pause; reviewer must differ from editor); Media; Lessons and quiz editor; Feedback and safety alerts with a Pause button; Community moderation queue (keep, remove naming the rule, mute 7 days, remove from community, appeals by a different moderator); Announcements (audience, schedule); Requests; Recovery check queue for trainer reviewers (request number, age band, area, answers, style and level only; Approve / Keep lighter / Suggest a physio); Team; Roles and role editor with permission ticks; Settings; System health; Audit log; My admin profile with "Request more access". The menu shows only what the person's role allows.
