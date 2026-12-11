# 12 UI image prompts: mint and teal look (11 Dec 2026)

**For the owner:** "write a prompt so I can generate and see what they all look like." It replaces the old garden prompts (deleted 11 Dec 2026).

**Updated 11 Dec 2026, 12:10 (owner: "the admin screens are incomplete, where's the rest of the screens"):** every screen now has its own prompt: 96 app screens (1–96) and all 23 admin pages (A1–A23), taken from the full wireframe list in `Design source/screens`. The words in the prompts are examples from the wireframes; the app keeps its own words. Each picture is for the look only; the real words come from the app (file 11, rule 3). Save each picture as `Design source/rebuild-refs/<number> <screen>.png` (admin: `A<number> <page>.png`) so Gemini can see it.

## How to use it (Google Stitch, a new project)

1. Start a **new** Stitch project.
2. **Attach two pictures** from `Coding tasks/UI compare pictures/`:
   - `D1 New look sign-in pages.png`;
   - `D2 New look Today (prototype).png`.
3. Paste **the style block** and then **prompt 28 (Today)**. That Today screen becomes the template for all the others.
4. For every next screen: click the **Today** screen you made (prompt 28) so it's selected, then paste **the template line** and the screen's prompt. Copy the prompt without its number and bold name.
5. Fix one thing per message (for example "make the cards white, not glass"), never "make it better".
6. Admin pages: start a **separate** Stitch project for the admin site. Paste the admin style line (above A1) with A1 (Overview), then select it and use the admin template line for the rest.
7. Work through one section at a time; Stitch is best with one screen per message.

**The template line:**

> Use the selected screen as the exact template: same pale mint background with soft teal glows, white cards with soft shadows, Bricolage Grotesque titles, Inter text, teal glass buttons, floating glass tab bar, sizes, spacing and colours. Only glass on buttons, the tab bar, chips and pop-up sheets. Make this screen:

**The style block (paste once, with prompt 28):**

> Mobile app screen, iPhone 390 × 844, flat front view, no phone frame. Match the attached screenshots exactly.
> - **Background:** pale mint #ECF5EF with two soft blurred teal glows (#0D9488) at the top corner and one lower corner.
> - **Cards:** solid white, corners 24 to 28, very soft shadow, 18px side margins, 12px between cards.
> - **Type:** titles and big numbers in Bricolage Grotesque Bold, near-black #111827; text in Inter, grey rgba(17,24,39,0.66); nothing smaller than 11px.
> - **Accent** teal #0D9488 for buttons, selected items, done ticks and highlights.
> - **Buttons:** teal liquid glass, 56px tall, corners 20, with a light top edge and a soft teal glow underneath; secondary buttons are clear frosted white glass.
> - **Round glass icon buttons** for back and the avatar.
> - **Floating frosted glass tab bar** 16px above the bottom with Today, Progress, Library, Me and a white bubble behind the current tab.
> - **Glass only** on buttons, the tab bar, small chips and pop-up sheets: cards, lists and boxes are solid.
> - **Boxes:** pale #F7FAF9 with a thin border, corners 16.
> - **Notes:** soft red #FEF3F2 with a red "!" or soft teal with an "i".
> - Clean, fresh, sporty, calm. No purple, no dark mode, no stock photos.

---

## 1. Signed out (already built; make these only if you want them in the set)

1. **Welcome.** Top left the word logo "Grove." with a teal dot. A huge two-line title "Stronger / at home." (second line teal), a grey line under it. At the bottom a white card with three small fact chips (74 home moves, 10–45 minutes, 0 gym gear), a teal glass button "Create account" and a white glass button "Sign in". Soft teal rings and an arc at the top right.
2. **Sign in.** Round glass back button, big title "Sign in", a white card with "Email address" and "Password" boxes (eye icon), a "Forgot password?" link, a teal button "Sign in", "or", a white "Sign in with Google" button; a "Sign up?" link at the bottom.
3. **Create your account.** Title, grey line, a white card: Email, Password with four small bars and "8+ characters · a letter · a number · a symbol", Name or nickname, Date of birth (Day, Month, Year boxes), a small note; a teal button "Create account"; "Sign in?" link.
4. **Verify your email.** Title, "Sent to ada@example.com", a soft teal info note, six code boxes, a teal button "Verify email", links "Resend code" and "Use a different email".
5. **Reset your password, step 1.** Title, a line, the email box, a teal button "Send code".
6. **Reset your password, step 2.** Six code boxes, a "New password" box with the rule bars, a teal button "Save new password", a "Resend code" link.
7. **Can't get into your email? (recover account).** A white card with two choices: "Send a code to my backup email" (teal button) or a form: old email, new email, nickname, when you joined and your last workout; teal button "Send request".
8. **A few details first (Google).** Title, a card with Name or nickname, Date of birth and the age note, a teal button "Continue".
9. **Signed out note.** The sign-in page with a soft teal note at the top: your sign-in ended, please sign in again.

## 2. Questionnaire (opens straight after sign-up)

10. **Step 1 of 6, About you.** A thin teal progress bar "Step 1 of 6" and a round glass back button; a small grey parrot with a white speech card; boxes "What should we call you? (optional)" and date of birth; gender chips; a teal "Next" pinned at the bottom.
11. **Under 13.** A red-edged card: "This app is for ages 13 and over", a link "Change my date of birth".
12. **Parent or guardian's OK (13 to 17).** A card with a short explanation, a "Pending legal review" chip, the guardian's name and email boxes, a tick box, a teal "Continue", a link "Keep using it on this phone only".
13. **Before the health questions.** A card explaining why we ask, a teal "Continue", a link "Read the privacy notice".
14. **Step 2 of 6, A quick health check.** A "Why we ask" info note; a checklist of white rows with tick boxes (chest pain, dizziness or fainting, heart problem or high blood pressure, a doctor limiting exercise); body-area chips for pain; teal "Next".
15. **About your pregnancy.** "When is your baby due?" date boxes; chips Regularly / Sometimes / No for exercise before; Yes / No / Not sure; teal "Next".
16. **After your baby's birth.** Chips Under 6 weeks / 6 to 12 weeks / 3 to 6 months / 6 to 12 months; Yes / No; Regularly / Sometimes / Not yet; teal "Next".
17. **See a doctor first (red flag).** A red-edged card "Please see a doctor before you start"; "While you wait, you can still": two rows "Browse the exercise library", "Read the lessons"; a teal button "My doctor has cleared me" with a small note "Your plan then starts at Gentle."; a link "I made a mistake in my answers".
18. **Wait for clearance (pregnancy).** The same style: "Let's wait for your doctor's or midwife's OK", rows for the library and "Read: Exercise in pregnancy", teal "I've been cleared", the mistake link.
19. **Step 3 of 6, Your starting point.** Questions as white option cards: stairs, getting up from the floor, "Stand on one leg for about 10 seconds?", "Had a fall in the last year?" (65 and over), experience; then how hard to start: Very gentle / Moderate / Challenging cards; teal "Next".
20. **Step 4 of 6, Your goal.** "Pick up to 2": six option cards (feel healthier overall, build strength, shape a specific area, improve stamina, lose body fat, loosen up stiffness), two selected; "Which area?" chips; workout style cards with "Coming soon" chips on five of them; teal "Next".
21. **Step 5 of 6, Where and when.** Space chips; equipment chips (Chair, Wall, Table, Doorway, Step, Backpack, None); a "Quiet workouts" toggle; days chips 2, 3, 4, 5; minutes chips 10, 20, 30, 45; time of day chips; teal "Next".
22. **Step 6 of 6, Daily habits.** Small chip questions (sleep, sitting, steps) marked "(for your history only)"; a teal button "I understand, build my plan".
23. **Building your plan.** A centred white card with a teal progress ring, "Building your plan", "About 3 seconds".
24. **Your plan is ready.** A card listing Mon Full body A, Wed Full body B, Fri Cardio and full body, a "Why this plan" link; a reminders card "Want a reminder on training days?" with teal "Turn on reminders" and "Not now".
25. **Commit: streak goal and hold the coin.** Chips 2, 4, 8 weeks; the gold coin (140px) in a white circle with a teal ring partly filled; "Hold to commit"; a few white petals falling.
26. **Help improve the app?** A card: what we'd use (age band) and what never (name, email, photo, health answers); teal "Yes, help improve" and a glass "No thanks".
27. **Reminders setup.** "Mon, Wed and Fri, in the morning"; a card with steps to add the app to the home screen (small phone picture); "Allow notifications" teal button; "Also add to your calendar (optional)"; "Done".

## 3. Today (home tab)

28. **Today.** Small date line and "Good morning, Ada", round glass avatar. A big white card: teal label "Today · Monday · week 1", title "Full body A", grey first moves, big numbers "19 minutes" and "6 moves", teal "Check in and start" with a play icon beside a white glass "Make today work". Two small tiles: an orange flame "12 sessions in a row", "22 points · 4th". A "This week" card with seven day circles (teal ticks done, grey dashes rest, outline planned, teal ring today). A "Quick workout" row ("A short session outside your plan"). Tip of the day card. Rows Your plan and Library. Floating glass tab bar.
29. **Today, rest day.** The big card: "Rest day", "Tuesday · week 1", a soft illustration of an easy walk, "A casual walk, if you like" with a glass "Log a walk", a "3-minute lesson for today" row, "Next session: Wednesday · Full body B".
30. **Today, plan on hold.** The big card with an amber note and a teal "My doctor has cleared me".
31. **Today, done for today.** A teal tick badge, "Done", the next session line; today ticked in the week strip.
32. **Today, new person.** A welcome card with a small grey parrot, two lines and a teal "Let's start".
33. **No workout today.** A card "No workout today" with a glass "Browse the library" and a link "Back to Today".
34. **Unwell: rest up today.** A card "Rest up today", "When you feel better" note, a "3-minute lesson: Recovery" row, a link "Back to Today".
35. **Has anything changed? (monthly prompt).** A glass sheet with three option cards: "My health, or a new injury" (re-runs the health check), "My routine, time or space" (your plan updates; your level is kept), "Nothing has changed".
36. **Make today work (sheet).** Today dimmed; a frosted glass sheet with a handle and six white option cards (short on time, swap a move, move to another day, somewhere different, split in two, feeling strong).
37. **Morning sheet.** A glass sheet with a small sun icon, two lines, a teal button and a link.
38. **Today, offline.** Today with a small grey note under the header "Offline: your plan still works" and a sync icon.

## 4. Check-in and workout

39. **Quick check-in.** "About 20 seconds"; white cards: energy (five chips from Very low to Great), sleep, body (fine, sore, something hurts, unwell), "Where, and how sore?" with a simple body picker and Mild / Moderate / Strong chips; "Go lighter today" tick; teal "See today's workout".
40. **Check-in done.** "Ready for today"; a note "Arms and elbows: very sore" with the swapped moves; a "Low on energy?" card with "Go lighter today" and "Keep the plan"; teal "Start the warm-up".
41. **Warm-up.** "Full body A · warm-up", a rounded animation card of the move, "March in place", "move 1 of 3", a big timer "0:32 of 0:45", glass Pause, link "Skip the warm-up", teal "Next".
42. **Workout, a move.** Plain mint page. "Full body A · exercise 1 of 6" with a thin teal progress bar; a 16:9 rounded card with a person doing sit to stand; "Sit to stand", "Set 2 of 2", huge "10" reps; glass chips "How to do it" and "Easier version"; teal "Done with this set"; link "Something hurts".
43. **Rest between sets.** Huge "0:38 of 0:45" in a teal ring; glass buttons "−15 s", "Skip rest", "+15 s"; "Next: Sit to stand · set 2 of 2 · 10 reps · stop 2 short of your limit"; links "Something hurts" and "End workout".
44. **Find your load (backpack).** "Exercise 3 of 6", an animation card of a backpack row, "Find your load", "Backpack row · 2 sets of 10", a card about how heavy, teal "Next set".
45. **Something hurts.** A glass sheet: "Where does it hurt?" chips (Neck, Shoulders, Chest, Back, Arms and elbows, Wrists, Hips, Knees, Ankles); glass "Skip those exercises" and a red glass "End today's workout".
46. **Rate the move.** A question and three glass chips Easy / Right / Hard.
47. **Workout done.** A small celebration illustration, a teal tick badge, "Workout done", big numbers "19 min" and "6 of 6 exercises", "+22 points", "Next session: Wednesday · Full body B", glass "Share to Community", teal "Back to Today".
48. **Quick workout builder.** "Quick workout", chips for minutes and focus, teal "Build my session".
49. **Quick session.** "10-minute full body": rows Warm-up (1 min), Sit to stand (10 reps), Wall push-up (8 reps), Glute bridge, Dead bug (6 each side), Cool-down; glass "Make a different one", teal "Start".
50. **Run.** A white card with a huge time "12:40" and "1.6 km", an amber chip "Paused", teal "Resume", red glass "End".

## 5. My plan and weekly loop

51. **My plan.** "Gentle · 3 days · up to 20 minutes", "Week 1 · step 1 of 3 · earliest step-up: week 5"; a white card with the seven days as rows (Mon Full body A Done, Tue Rest or a casual walk, Wed Full body B Today, Fri Cardio and full body); rows "Why this plan", "Make it harder", "Change my plan".
52. **Change my plan.** Option cards: "I can't do an exercise" (we swap it), "I don't have an item the plan uses", "I don't have enough time", "It's too noisy, or there's no space", "The whole plan is too hard", "Something hurts"; a link "Start my plan over instead".
53. **Make it harder.** Rows "Wall push-up → Incline push-up, hands on a table", "Sit to stand → Bodyweight squat", "Glute bridge → Single-leg glute bridge", "Dead bug → Dead bug with straight legs", each with a toggle; an amber note "Before week 4"; teal "Save my choice".
54. **What changed in your plan.** Sections Added / Swapped ("Seated march → March in place") / Kept; teal "See my plan".
55. **Start your plan over?** A glass sheet: "Your workout history is kept.", red glass "Start over", teal "Keep my plan".
56. **Your week (weekly review).** "Week 1 · Gentle"; big "3 of 3 sessions done", "1 lighter day", "40 min walking"; three option cards Too easy / Just right / Too hard; teal "Save".
57. **Your next week (week result).** "Level: Gentle, step 1: the same as this week"; three small progress rows "Too easy 0 of 2", "Just right 1 of 3", "Too hard"; a "How your plan steps up" link; "+5 points for doing your review"; teal "Done".
58. **Welcome back.** A small grey parrot with a speech card; three restart option cards; teal button.

## 6. Progress

59. **Progress, streak.** Header "Progress"; three stat tiles; a glass segmented control (Streak, Path, History, Points, Photos); the month as small day circles in 7 columns.
60. **Progress, path.** Weeks as connected nodes on a curving line, done ones teal.
61. **History.** "1 of 3 sessions this week", "37 points this week"; rows grouped by week: "Mon · Full body A · 19 min · 3 swapped (sore arms) +22", "Tue · Walk · 20 min +3", "Lesson: How your plan was built · Quiz 3 of 3 +8", "Check-ins · 2 this week +4".
62. **Points.** A huge total, rows by action, a "Full week" card with a teal tick, "How points work" link.
63. **Photos.** Album cards with three silhouette thumbnails and a tiny gold coin.
64. **Photo capture.** A dark camera view with a light body outline; a glass strip with three step dots and a glass shutter.
65. **Photo slideshow.** A large silhouette in a rounded frame, dots under it.

## 7. Library and lessons

66. **Library.** "Library"; a search box; a glass segmented control (Exercises, Lessons, Focus, Tips, Food); an "Equipment guides" card; filter chips (Body area: Chest, Equipment, Level, Space); "5 exercises for the chest"; rows with rounded thumbnails: "Wall push-up · Beginner · wall · quiet", "Incline push-up · table or counter · quiet", "Knee push-up · on the floor", "Doorway chest stretch · cool-down".
67. **Exercise.** A picture card; "Incline push-up"; chips Chest, Beginner, Table or counter, Small space, Quiet; sections About, Muscles worked, How to do it (numbered teal discs), Common mistakes, Make it easier or harder, Safety notes (red note); a row "Lesson: Push".
68. **Equipment guide (backpack).** "Backpack": sections How to load it, How heavy, Stay safe, with a rounded picture.
69. **Lessons.** "Start here · 2 of 5 done" beginner card with a progress bar; an "Up next" card "Sore muscles or pain? · About 3 minutes · quiz at the end"; module rows "1. Getting started 4 of 4", "2. Your body and safety 0 of 4", "3. How movements work · 6 lessons", "4. Goals", "5. Progress", "6. Special groups".
70. **Beginner course.** Five rows: "1. Slow and steady wins · Done", "2. Progress takes time", "3. Form before more · 3 min", "4. Sore or hurt?", "5. Rest days are training too".
71. **Lesson.** "Your body and safety · lesson 1 of 4", "Sore muscles or pain?", "About 3 minutes", a rounded illustration, reading text in a white card, a "Key points" card, teal "Take the 3-question quiz".
72. **Quiz.** "Question 2 of 3" with a teal progress bar; four answer cards, one with a teal tick and "Correct"; teal "Next question".
73. **Quiz done.** "2 of 3 right"; rows Question 1 Right, Question 2 Right, Question 3 (red ring); glass "Try question 3 again"; "Next lesson: When to stop".
74. **Focus workouts.** "How are you feeling before your session?" chips first; five cards (Core, Glutes, Legs, Arms, Upper body), each with 10 / 20 / 30 chips.
75. **Tip of the day.** A tip card with an "i".
76. **Food scanner.** A camera with a rounded scan frame; a white card of food facts.

## 8. Me

77. **Me.** Big round avatar with a teal ring, "[Name]", "Gentle · 3 days · 20 minutes", glass "Edit". Rows: Your answers (About you, Health check, Starting point, Goal, Where and when, Daily habits, each with a grey note like "Changes re-run the safety check"), Account, Reminders, History, Privacy, Community, Leaderboard, Help, "Start my plan over".
78. **Edit: where and when.** "What you have: Chair, backpack", "Quiet workouts" toggle, days and minutes chips, "Preferred time: Morning"; teal "Save and see what changed".
79. **Account.** Rows: Email "you@example.com · verified", Signed in with "Email and password", Change password, Backup email, Devices ("This phone · Laptop (Chrome)"); red glass "Sign out" and a link "Sign out on all devices".
80. **Change password.** Current and new password boxes, the rule bars, teal "Save".
81. **Reminders.** Toggle rows "Training-day reminders · Mon, Wed and Fri: follows your plan", "Rest-day walk nudge", "Sunday weekly review"; Morning / Afternoon / Evening chips; "Remind me at" time box; "Add to my calendar".
82. **Privacy.** Toggle rows "Save health answers to my account", "Help improve the app", "Show me on the leaderboard (nickname and points only)", "Leaderboard location: Nigeria"; rows "Download my data", "Delete my account".
83. **Download my data.** A card with the status "Ready within 24 hours, downloadable for 7 days" and a teal button.
84. **Delete your account?** A red-edged card, a "Type DELETE to confirm" box, link "Want a copy first? Download my data", red "Delete my account", teal "Keep my account".
85. **Change my avatar.** A 3-column grid of white tiles with avatars, one with a teal ring and tick; teal "Save".
86. **Help and FAQs.** Section titles; question rows, one opened; a red note with "Chest pain, fainting or trouble breathing right now? Call emergency services (112 in Nigeria)".

## 9. Leaderboard and community

87. **Join the leaderboard?** "For ages 18 and over for now", a nickname box, "Where do you live? (optional)", teal "Join", glass "Not now".
88. **Leaderboard.** Segmented "My group / Nigeria / Everyone"; chips This week / This month; rows with rank, initials circle, nickname, points and a small flame ("Tunde_runs 62", "Chi 55", "Bisi 41", "You (Ada) 37" highlighted with a teal ring); a "How points work" link; small grey note "Press and hold a nickname to report it."
89. **Leaderboard, Nigeria.** "Your rank in Nigeria: 212th of 3,320 · 37 points" card on top, then the rows.
90. **Join the community?** Two cards "Others see" (nickname and initials, posts, comments, reactions) and "Never shown" (age, gender, location, level, plan, points, health answers, photo); "For ages 18 and over for now"; nickname box; a tick "I agree to the community rules"; teal "Join", glass "Not now".
91. **Community feed.** Segmented "Everyone / My group"; white post cards: initials circle, nickname, time, a teal "Workout done · Full body A · 22 min · 6 of 6 exercises" card, small glass reaction chips "Well done 12", "Strong", "Keep going", "4 comments"; a floating teal "New post" button.
92. **Post with comments.** The post card, then comments as small white cards, a comment box with a teal send button; a note "Comments are off for this post." on one.
93. **New post.** Choice cards "My last workout", "My week so far", "No card, just text"; a box "Say something (optional)", "0 of 280 characters"; toggle "Allow comments"; teal "Post".
94. **Report this post.** A glass sheet with seven reason rows (Rude or bullying, Hate or harassment, Unsafe exercise or health advice, Selling or spam, Someone's private details, Sexual content, Something else), a box, teal "Send report".
95. **We removed your post.** A card with the post, "Think we got it wrong?", a box, glass "Ask us to look again", teal "OK".
96. **Community settings.** Rows Nickname, "Blocked people (1)" with an "Unblock" chip, Community rules, red link "Leave the community".

---

## Admin site (a separate Stitch project, laptop 1440 × 900)

**The admin style line** (paste with A1, attach D1 and D2 too):

> Laptop admin website, 1440 × 900, same style as the attached app: pale mint #ECF5EF background with soft teal glows, white cards with soft shadows, Bricolage Grotesque titles, Inter text, teal #0D9488 accents, teal glass buttons, glass filter chips. Left: a frosted glass side panel 248px wide with "Grove admin" at the top and the menu in groups: Insights (Overview, People, Training, Leaderboard), Content (Exercises, Media, Lessons and quizzes), Community (Feedback and safety, Community posts, Announcements, Requests), Admin (Team, Roles, Settings, System health, Audit log), a greyed "Trainers (2.0)", and at the bottom "My admin profile"; a white bubble behind the current page. Top right: "Admin · Super admin" and a glass "Sign out". Tables sit in one big white card with small grey headings and thin dividers. No purple, no dark mode.

**The admin template line** (select the A1 picture first):

> Use the selected admin screen as the exact template: same side panel, colours, fonts, cards, tables and glass buttons. Only change the main area. Make this page:

A1. **Overview.** Chips This week / This month / All time; six stat tiles (Active users 6,910 "+4% on last week", New sign-ups 640, Workouts done 9,420, Finish onboarding 78%, Back in week 2 54%, Safety alerts with an amber "needs a look" chip and "Open"); a white card with two simple teal line charts; Library and Lessons summary cards.
A2. **People.** Stat tiles (Accounts 12,480, New this week 640, Active this week 6,910, Teens without a parent's OK yet 23); a card "Sign-ups by age" as teal bars (13 to 17 14%, 18 to 34 52%, 35 to 64 28%, 65 and over 6%); a card "Where members are" (Nigeria 3,320, Ghana 250, United Kingdom 140, United States 100, Kenya). Totals only.
A3. **Training.** Stat tiles (Sessions done 9,420, Planned sessions done 71%, Sessions with a check-in 63%, Went lighter 8%, Doctor stops 37, Unwell days 210); bar cards "Plans by level" (Gentle 58%, Moderate 33%, Challenging 9%) and "Days a week" (2 days 18%, 3 days 46%, 4 days 24%, 5 days 12%); a "Weekly reviews" card.
A4. **Leaderboard.** Chips This week / This month / All time and Adults / Teens; tiles Members 4,812 (39% of active users), Shared a country 3,950, Countries 14, Open reports; tables "Leader of each country" (Country, Leader, Points), "Top 5 in Nigeria", "Top 5 worldwide"; an "Open reports (2)" card.
A5. **Exercises.** A teal "New exercise" button; small cards Most viewed (Sit to stand), Most "Something hurts" (Reverse lunge · knees, link to Feedback and safety), Missing media, Paused; a search box and Status and Group chips; a table: Name, Group, Level, Version, Status chip (Published teal, In review amber, Draft grey), Updated.
A6. **Exercise edit.** "Back to exercises"; title "Incline push-up" with a grey "Draft" chip and a glass "Preview"; a left column of tag rows as chips (Category, Group, Level, Position, Impact, Noise, Space, Balance, Family and rank; muscles Chest, Shoulders, Triceps, Core; equipment None, Wall, Chair, Table or counter, Backpack; safety flags Floor work, Head below hips, Needs support for balance); a right column "Write-up" with About, steps and safety text boxes and a media slot; bottom buttons "Save draft", "Send for review" (teal), red "Pause".
A7. **Media.** "142 files · 1.2 GB of 10 GB" with a teal bar; a teal "Upload" button; search; chips All, Images, Videos, Missing alt text (6), Not used (4); a grid of white tiles with thumbnails, file names (incline-push-up.mp4, sit-to-stand.mp4, wall-sit.jpg…), size and "used in 1 exercise"; an amber "Missing alt text" chip on one.
A8. **Lessons and quizzes.** Teal "New lesson"; tiles Lessons 25, Readers this week 3,140, Finish what they start 82%, Quizzes passed first try 67%; a table: Lesson, Module, Readers, Finished, Passed first try, Status chip.
A9. **Lesson edit.** "Back to lessons"; title "Sore muscles or pain?" with an amber "In review" chip and glass "Preview"; boxes Module, Position, Title; a big "Lesson text (Markdown)" box; three question cards (question, answers with one marked right, "Why (shown after answering)"); buttons "Save draft" and teal "Approve and publish".
A10. **Feedback and safety.** Segmented "Safety alerts (2) / Feedback (14) / Bugs (3)"; amber alert cards "Reverse lunge · knees · New" with glass "Open the exercise", red glass "Pause until checked", teal "Mark as checked"; a "Latest feedback" list with star ratings, quotes, "App 1.0.2 · phone · Lagos" and small chips "Bug?" / "Idea".
A11. **Community posts.** Segmented "Open reports (3) / Appeals (1) / Muted (2) / Removed this month (5)"; tiles Posts this week 214, Reports this week, Median time to check 6 h (target 24 hours), Members muted now, Hidden automatically; report cards with the post or comment text, "3 reports", reason, history, a "Rule it broke (shown to the person)" box, and buttons Keep (teal), Remove, Mute 7 days, Remove from the community (red).
A12. **Announcements.** A "New announcement" card: Title and Message boxes; audience chips Everyone / One state / One level / Adults only; delivery chips "In-app card only" / "Card and notification"; timing chips Now / Schedule; a live preview card "From the Grove team"; teal "Send". Below, a "Sent before" table: To, Sent, Seen.
A13. **Requests.** Segmented "Account recovery (1) / Nickname reports (2) / Data requests (4)"; a recovery card comparing what they say with "What the account shows" (each row with a teal "matches" chip), buttons teal "Approve and move to new email", glass "Ask for more", red "Reject"; a reported-nickname card with "Reset nickname", "Hide from leaderboard", "Dismiss"; a data-requests table.
A14. **Team.** "6 staff · everyone uses 2-step sign-in"; a table: Name, Role chip (Super admin, Content editor, Content reviewer, Support, Moderator, Communications, Viewer), 2-step (teal tick), Last active, actions "See what she sees", "Change roles"; an "Invite someone" card with an email box, a role chooser and teal "Send invite".
A15. **Roles.** Teal "Create a custom role"; a big table of permissions (rows) by roles (columns: Super admin, Editor, Reviewer, Moderator, Support, Comms, Viewer, Trainer 2.0) with teal ticks; a "Custom roles" card "Lagos community lead · Viewer + Communications · 1 person".
A16. **Edit role.** "Back to roles"; "Lagos community lead · Custom role · 1 person has it"; Role name and "What it's for" boxes; a list of permission toggles (See dashboards, Write and edit content, Publish content, Upload media, Send announcements, Feedback and safety inbox, Moderate community posts, See accounts, Recovery and data requests); a side card "People with this role will see" with a menu preview; teal "Save role", glass "Cancel".
A17. **Settings.** Cards: Points (a table Action, Points, Limit, glass "Edit points"); Terms and privacy notice ("Version 1 · published 7 Nov 2026"); Switches (teal toggles: State and everyone rankings, Sign in with Google, New sign-ups, Announcements by notification); Maintenance message box; App "Minimum app version" box with "Older versions are asked to update."
A18. **System health.** "Checked every minute"; status tiles with teal "OK" chips: Server (answering in 120 ms), Database (38% of storage used), Sync (0.4% failed), Email (98.7% delivered · 3 bounced), Notifications, Media storage (1.2 GB of 10 GB), Backups (last night 02:00 · restore test 1 Nov), App versions (1.0.2: 91%); a "Recent errors" table: When, Where, What, Times.
A19. **Audit log.** A search box "Search by person or item"; a table: When, Who, Action, Item.
A20. **My admin profile (super admin).** A card with name, email, "Super admin" chip, "2-step sign-in: On · authenticator app", "Signed in on: This laptop (Chrome) · since today", glass "Change password"; cards "What you can do" and "What you can't do (Remove the last super admin)"; a "Your recent actions" table.
A21. **Editor's home (content editor).** "Hello, Ngozi", "Content editor · your work this week"; four tiles Your drafts, Sent back to you, Waiting for review, Published this month; a list of recent items ("Step-up · Exercise · saved today", "Sitting less · Lesson · saved yesterday"). The side menu shows only Overview, Exercises, Media, Lessons and quizzes.
A22. **Editor's profile.** Like A20, for "Ngozi · Content editor": can do (Upload photos and videos, Send your work for review), can't do (Publish, Change settings or roles), a glass "Request more access" ("Sends a note to the super admins").
A23. **Admin sign-in.** No side panel: a centred white card on the mint page with "Grove admin", email and password boxes and a teal "Sign in"; a second state of the same card with six code boxes for 2-step sign-in.
