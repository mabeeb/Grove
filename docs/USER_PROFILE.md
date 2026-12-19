# User profile

How the owner wants AI helpers to work (`docs/AI_RULES.md`, rule 2).

**What goes in here:** only what the owner has said directly, with the date and "stated by user". Nothing guessed from how they behave. No passwords, API keys, tokens or personal IDs.

**Changing an entry:** if the owner says something different later, don't delete the old entry. Strike it through, add the new one with its date, and tell the owner what changed.

**Decisions from before 27 Nov 2026** (vibe coding in VS Code on Windows, the app's look, packages, and so on) are recorded in `Coding tasks/PROGRESS LOG.md` and build guide section 9 by earlier AI helpers. They weren't told to this file's author directly, so they aren't copied here. Ask the owner before you move any of them in.

## How to work with me

| Date | Entry | Source |
| --- | --- | --- |
| 27 Nov 2026 | Follow the standing rules in `docs/AI_RULES.md` in every task and every session. If a later instruction conflicts with them, tell me about the conflict instead of quietly picking one. | stated by user |
| 27 Nov 2026 | The rules apply to every AI that works on the project, not only one tool. They must be hard to miss, so AIs don't drift off them later. | stated by user |
| 27 Nov 2026 | Tag important statements VERIFIED (with how) or NEEDS CONFIRMATION. End every reply with the Done / Verified by / Needs your confirmation / Next action / Questions block. | stated by user |
| 28 Nov 2026 | Prefers detailed explanations. (Recorded by another AI session on the laptop, commit `bae5e38`, copied here on 28 Nov.) | stated by user |
| 28 Nov 2026 | Uses a touchscreen without a mouse, so save long command output to a text file instead of asking me to select text. (Same source.) | stated by user |
| 27 Nov 2026 | Ask everything only I know in one short, numbered batch, and keep working on the parts that aren't blocked. | stated by user |
| 27 Nov 2026 | Be honest, not flattering: name the problem or the better option before doing it, then follow my decision. | stated by user |

## Project and repository

| Date | Entry | Source |
| --- | --- | --- |
| 27 Nov 2026 | Work on branch `dev`, and open pull requests into `dev`. | stated by user |
| 27 Nov 2026 | Keep the GitHub docs up to date, especially the build doc (`Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`): thoroughly detailed, with correct file paths. | stated by user |
| 27 Nov 2026 | Remove files that aren't needed. | stated by user |
| 27 Nov 2026 | Moved from Windows to Linux. Fix the paths and commands in the docs and code for Linux. | stated by user |
| 27 Nov 2026 | Approved deleting `Plan templates/qa-results.json` and the one-off design scripts (`update_9nov.py`, `update_9nov_b.py`, `update_11nov.py`, `pages_9nov.py`, `pages_community.py`). | stated by user |
| 28 Nov 2026 | Approved deleting the Windows launcher (`Start-WorkoutApp.ps1`), the full planning chat, the Gemini UI brief and its paste files, and the 7 Nov audit. | stated by user |
| 28 Nov 2026 | Remove old and duplicate code, outdated files and notes about issues already fixed: "remove the old and let work with the new; apply that to all aspects". | stated by user |
| 28 Nov 2026 | The check-in uses the API first, with the phone's copy only as an offline backup (chosen on a decision card). | stated by user |
| 28 Nov 2026 | Approved deleting the 6 old v4 review reports in `Decision Model/Reports/` and `apps/web/LICENSE`. | stated by user |
| 27 Nov 2026 | No rules note in every file; the entry files and main docs are enough. | stated by user |
| ~~27 Nov 2026~~ | ~~The project is in my Downloads folder on Linux.~~ Replaced by the 28 Nov entry. | stated by user |
| 28 Nov 2026 | The project is at `~/Documents/workout-app` (screenshot of the Files app). | stated by user |
| 28 Nov 2026 | Ubuntu desktop on an HP EliteBook 830 G6. (Recorded by another AI session, commit `bae5e38`.) | stated by user |
| 27 Nov 2026 | Add an option for an extra workout when a workout is finished early. | stated by user |
| 27 Nov 2026 | Merge everything once it's ready. | stated by user |
| 27 Nov 2026 | When I don't know where work stopped, check the code and tests yourself instead of asking me. | stated by user |
| 28 Nov 2026 | New features (camera coach, run tracking, streak points, food scanner, progress photos, daily tips) wait until build guide Tasks 5 and 6 are done. | stated by user |
| 28 Nov 2026 | The AI coach is for V2. It's a virtual coach (form guidance, pointers, corrections, motivation), cheaper than a real one, not a "gym equipment" feature. | stated by user |
| 28 Nov 2026 | Streaks add points. No fixed weekly points cap; points harder to get, and other tasks give fewer points, so farming doesn't pay and points stay fair. Replaces "Points don't change" (23 Nov). Numbers not approved yet. | stated by user |
| 28 Nov 2026 | Add the food scanner, to teach users about diet for discipline. Replaces "food scanner: not in V1" (23 Nov). | stated by user |
| 28 Nov 2026 | Add a daily encouragement pop-up and a daily pop-up urging users to check in and work out for their streak. | stated by user |
| 28 Nov 2026 | Add the progress photo every 3 weeks, in the safe version (adults only, off by default, ~~on the phone only~~). Replaces "no body photos anywhere" (23 Nov) for this feature. | stated by user |
| 30 Nov 2026 | Progress photos change: saved on the user's account on the server ("server only, to save app space"), so a new phone still shows them. Only their account can access them; no super admin. Replaces the "on the phone only" part of 28 Nov. Not built yet: accounts and server storage are still to be built. | stated by user |
| 30 Nov 2026 | Each photo album has three photos: front, left side and right side; the app guides the user. Refuse to save an album until all three sides are taken. Remove the "Skip this time" button. Reuse the Ayo coin for the album and watermark; improve its engraving/design only if the result is better than before, and don't update it if it's worse. | stated by user |
| 30 Nov 2026 | Gallery interactions: tap an album for a slideshow, press and hold a photo to make it stand out, tap a photo for full size (hover is web-only). The watermark must be burned permanently into the saved image. Build the phone-only UI now and add server upload when the server/accounts task is built. | stated by user |
| 30 Nov 2026 | Confirmed the progress-photo interval as 21 days and approved adding `react-native-view-shot` for the burned-in watermark. A third "yes" was given, but the item it refers to is unclear and needs confirmation. | stated by user |
| 28 Nov 2026 | Daily tips should be automated, different every day and really helpful. | stated by user |
| 28 Nov 2026 | Keep heart rate from the camera in the plan as a draft, to be decided. | stated by user |
| 28 Nov 2026 | Uses an iPhone with Expo Go. | stated by user |
| 28 Nov 2026 | Approved the new points table (streak bonuses, no fixed weekly cap, lower values for other actions, no sign-in point). | stated by user |
| 28 Nov 2026 | All six new features are in V1: streak points, daily tips, daily pop-ups, progress photos, food scanner, run tracking. The AI coach stays V2. | stated by user |
| 28 Nov 2026 | There's no UI for the new features: write a detailed UI description so Gemini can design the screens, then use it to work on the app. | stated by user |
| 28 Nov 2026 | Daily tips: an extensive, large enough tip library, approved by AI. | stated by user |
| 28 Nov 2026 | Daily pop-ups: both phone notifications and in-app pop-ups, always in the morning by 8:00 am, in every time zone (local time). | stated by user |
| 28 Nov 2026 | A chef will review the food scanner content. | stated by user |
| 28 Nov 2026 | Didn't know what barcode scanning or an Apple Developer account is; both explained, neither decided yet. | stated by user |
| 28 Nov 2026 | Food scanner: barcodes first; meal photos later (decision card). | stated by user |
| 28 Nov 2026 | Will generate the daily tip text with an AI and verify it; wants a detailed prompt for it. The trainer spot-checks the pregnancy, after-birth, 65+, injury and food tips. | stated by user |
| 28 Nov 2026 | A dietitian also checks the food content (with the chef). | stated by user |
| 28 Nov 2026 | Morning reminders are fixed at 8:00 local time. | stated by user |
| 28 Nov 2026 | Show a streak flame next to each nickname on the leaderboard. | stated by user |
| 28 Nov 2026 | Run tracking must work while the app is minimised or the screen is off, and notice when the user stops so the timer stops too. | stated by user |
| 28 Nov 2026 | Can't pay for the Apple Developer account yet. | stated by user |
| 28 Nov 2026 | V1 run tracking on iPhone: app open with the screen kept awake, with auto-pause; screen-off tracking once there's an Apple account (decision card). | stated by user |
| 29 Nov 2026 | The commit is press and hold on Ayo, not a tap. Keep the commit animations I added, and make the commit page look better. | stated by user |
| 29 Nov 2026 | Approved fixing the CORS block on the weekly-loop calls (an API change). | stated by user |
| 29 Nov 2026 | Reviewers said sign-up has too many questions. Reduce the health questions and some others; every question must be direct and get the real information the plan needs (example: someone with a fever may have "only" mild malaria). | stated by user |
| 29 Nov 2026 | Keep the workout style question in sign-up: the other styles are planned. | stated by user |
| 29 Nov 2026 | Remove the avatar step, the "mostly sitting" question and the "how active are you" question from sign-up. | stated by user |
| 29 Nov 2026 | Remove "When do you prefer to train?" from sign-up (after the difference from session length was explained). | stated by user |
| 29 Nov 2026 | Use the draft health wording (warning-signs checklist, clearer condition question, fever and malaria in the daily check-in instead of "unwell today" at sign-up). | stated by user |
| 29 Nov 2026 | Take "malaria" out of the check-in's rest answer, after the doctor's note that having malaria doesn't by itself mean rest. | stated by user |
| 29 Nov 2026 | A fever or feeling ill today still means rest. Malaria treatment is not asked under the long-term condition question. Focus workouts ask about illness before they start. | stated by user |
| 29 Nov 2026 | The commit page: a short "Your plan has been created" note that disappears, then Ayo with "Hold to commit" near the bottom; a light, exquisite look: pale green board with a flower design, a faint green glow on Ayo that beats like a heart, Ayo light like a logo and blending in; colours light, not bold. | stated by user |
| 29 Nov 2026 | Then: think of Ayo as engraved on a coin with a faint glow, the engraving light green but dark enough to show clearly; the flowers like flowers falling off an orchid tree. | stated by user |
| 29 Nov 2026 | After the commit, the held coin fades away slowly. Every page with a light background gets the commit page's background design. The app is no longer a scaffold. | stated by user |
| 29 Nov 2026 | Keep the coin as the app icon. Make the coin better, with Ayo designed to be very good, almost surreal. | stated by user |
| 29 Nov 2026 | Use the new detailed Ayo everywhere, with his beak and eyes still moving. | stated by user |
| 29 Nov 2026 | A reviewer commented on the UI. Owner's words: "a reviewer said to make the ui general be more friendly that a little ki wuld i think it looks nice but reiviwer is another perspective". The owner likes the current look. | stated by user |
| 29 Nov 2026 | Remove the new screens another AI added and restore the pages as they were. Using the built screens, drop screens or features that aren't needed, and put what's really needed inside the app's existing screens instead of deleting it. | stated by user |
| 29 Nov 2026 | I've made changes to the built UI: don't change anything unless it makes it better. | stated by user |
| 29 Nov 2026 | The beginner course is lessons 1 to 5. | stated by user |
| 29 Nov 2026 | Install the package for real phone notifications. Every function in the app should work live, in real time. | stated by user |
| 29 Nov 2026 | Claude decides when the reminders opt-in is built. | stated by user |
| 29 Nov 2026 | Update the docs so the re-planned UI is easy to follow. | stated by user |
| 29 Nov 2026 | Remove whatever else isn't needed; no need to keep backup copies ("no need to save recovery"). | stated by user |
| 4 Dec 2026 | Points: no weekly cap, and points harder to get, "since there are a lot of ways to get points now" (same as the 28 Nov table). | stated by user |
| 4 Dec 2026 | Approved adding `react-native-svg` so icons show on the iPhone ("Yes, add it"). | stated by user |
| 4 Dec 2026 | "Sync everything": health answers and check-ins sync to the account with no separate health-data tick (same as told to OpenCode on 2 Dec). Told of the NDPA risk. ~~The lawyer checks it before launch~~ (Claude's addition, removed: see the next entry). | stated by user |
| 4 Dec 2026 | Add a carved font for the welcome screens' writing ("Yes, add them"), with the wood grain drawn in code, not a picture ("make it a coding not picture sorry"). | stated by user |
| 4 Dec 2026 | The sign-in form uses the tighter layout, to sit near 70% ("Tighter, near 70%"): hints inside the boxes, and "Sign up?" on the Google button's line. | stated by user |
| 4 Dec 2026 | The welcome drawing's flowers are in soft coloured pencil; the rest stays grey ("Colour on flowers"). | stated by user |
| 4 Dec 2026 | The sign-in form moves up on phones so everything under it fits ("Yes, move it up"). | stated by user |
| 4 Dec 2026 | Wants UI specs described vividly and in full detail, so an AI can build the screen directly from the description ("vividly describe everything for the UI so it can just do the screen directly"). | stated by user |
| ~~4 Dec 2026~~ | ~~The welcome drawings are made with an image generator, and the owner approves each picture ("Image generator").~~ Replaced the same day: see the next entry. | stated by user |
| 4 Dec 2026 | Sign-up, the code step and the password reset get the same pencil-and-wood look as the welcome screens, now ("Same look now"). | stated by user |
| ~~4 Dec 2026~~ | ~~Everything on the welcome screens is drawn in code, and lifelike: "Code them too, everything to be lifelike".~~ Replaced on 9 Dec 2026 by the generated pictures (see 9 Dec). | stated by user |
| 4 Dec 2026 | "I'm building for production, it's no more a scaffold": plan for the real store apps, not just Expo Go testing. | stated by user |
| 4 Dec 2026 | Pointed out that Google sign-in is free and it's Apple that needs paying; asked Claude to search online ("no its apple that needs that google allows free sign in ... search online"). | stated by user |
| 4 Dec 2026 | Build "Forgot password?" and "Sign in with Google" now, as part of the welcome task ("Build them now"). | stated by user |
| 4 Dec 2026 | The sign-in page has a "Sign in" button that does the sign-in ("if you press the sign in button it does the work"). | stated by user |
| 4 Dec 2026 | The welcome page fades slowly into the sign-in page ("Yes, slow fade"). | stated by user |
| 4 Dec 2026 | On the sign-in page (the back view of the tree), the tree stays on the left ("Keep it on the left"). | stated by user |
| 4 Dec 2026 | The coin beside "Grove" on the welcome screen stays in colour, not pencil ("Keep it in colour"). | stated by user |
| 4 Dec 2026 | The Grove logo on the welcome screen settles in the bottom right corner ("Bottom right"). | stated by user |
| 4 Dec 2026 | The welcome screen shows "Grove" beside the coin, and the mascot is renamed **Fola** (was the working name "Ayo"): "it'd be grove and change the mascot name to fola". | stated by user |
| 4 Dec 2026 | Designed the welcome and sign-in screens (an old dying orchid tree in a dying garden, birds and falling leaves for ever, the name bouncing beside the Ayo coin, sign-in boxes rising from the shadows; all pencil drawing, writing like engraving on fifty-year-old wood). Wanted it written as a spec, not drawn, and made the first task of the build. Full words: `Coding tasks/05 Welcome and sign-in screens (4 Dec 2026).md`. | stated by user |
| 4 Dec 2026 | Keep "sync everything" with no separate tick, and "no need for lawyer check" on it. | stated by user |
| 4 Dec 2026 | Approved removing the unused `user_id` field from check-in sync ("Yes, remove it") after a plain explanation (the letter and the sign-in stamp). | stated by user |
| 4 Dec 2026 | Database: "SQLite for now"; PostgreSQL (chosen 11 Nov) comes before launch, with the hosting. Asked for a plain explanation first ("I don't understand the Postgre or SQLite"). | stated by user |
| 4 Dec 2026 | Wants every AI to build in the order of the build doc: "add it to the build doc and rebuild the doc in a way to ask it to prioritise building according to the doc build". Wants the super admin, the admin site with a leaderboard overview, account, settings and FAQs in that plan. | stated by user |
| 4 Dec 2026 | Asked for a full review: restore the build checkpoint, check the whole code, fix the build checks, build the screens that weren't added, and improve the app. | stated by user |
| 9 Dec 2026 | Finish one task, then stop and let me test it before going on to the next: "once you finish one task let me test before going to the next". | stated by user |
| 9 Dec 2026 | "Sign in with Google" is carved like "Forgot password?" ("the sign in with google should be written same way forgot password is written"), after being told Google's branding guidelines ask for Google's own button. | stated by user |
| 9 Dec 2026 | The welcome preview needs the leaves falling off the tree, the birds and the "Sign in" heartbeat; chosen on a question card: "Leaves falling" (not the tree drawing itself in, not the swaying), plus "Grove pop and bounce", "Slow fade A to B" and "Form rising from shadows". | stated by user |
| 9 Dec 2026 | Birds live on the tree "like home": they perch, fly away naturally after a while, and some come back later; Claude decides the timings. Screen A: two birds "just chilling" on the top branch, then three more where Claude decides, some eating. Screen B: four birds, one on the "entrance door frame" (the garden gate). | stated by user |
| 9 Dec 2026 | Falling leaves start "at random position", in runs such as 3 within a second, then 1, then 2, and fall "naturally like a leaf falling of a tree". | stated by user |
| 9 Dec 2026 | No bird in the flower bed on the welcome screen (marked on an iPhone screenshot: "the place i marked there shouldnt be a bird there"). Birds and leaves must not flicker ("glitching"), especially on the sign-in screen. | stated by user |
| 9 Dec 2026 | After the flicker fix: "the leaves are still glitching". | stated by user |
| 9 Dec 2026 | Only leaves that are on the tree may fall, never leaves that "appear from thin air". | stated by user |
| 9 Dec 2026 | A fallen leaf's place on the tree slowly grows a new leaf, so leaves keep falling: "it should slowly grow back". | stated by user |
| 9 Dec 2026 | Remove the preview buttons from the welcome screens ("remove all the preview button screen b and co button"). | stated by user |
| 9 Dec 2026 | A password reset signs the account out on every other phone or browser ("yes sign them out"). | stated by user |
| 9 Dec 2026 | Wants "Sign in with Google" to use the Google setup the app already has (the one that emails the sign-up codes). Told it's the Gmail API, which only sends email, and that Google sign-in needs a "Web" client ID in the same Google project. | stated by user |
| 9 Dec 2026 | Approved the draft wording of welcome spec section 11.15 (sign-up's "Sign in?", the six code boxes, the password reset's words, Google's "A few details first" and "Continue"). | stated by user |
| 9 Dec 2026 | The carved font is Cinzel Bold ("4 yes"). | stated by user |
| 9 Dec 2026 | The welcome screens use the generated pictures; update the spec, which said everything is drawn in code ("5 update"). Replaces "Code them too, everything to be lifelike" (4 Dec) for the drawings; the carved writing stays code. | stated by user |
| 9 Dec 2026 | Delete the unused `CarvedWood.tsx` and `StepZeroPreview.tsx` ("6 yes"). | stated by user |
| 9 Dec 2026 | Remove the `masked-view` package too ("delete that too"). | stated by user |
| 9 Dec 2026 | Security comes first: "I don't want my data or app or files or password being compromised", so every part must be built securely, and the AI must know how it keeps things safe. | stated by user |
| 9 Dec 2026 | The GitHub repository is private ("yes"). | stated by user |
| 9 Dec 2026 | Approved adding `expo-secure-store`, so the sign-in token is kept in the iPhone's Keychain ("yes"). | stated by user |
| 9 Dec 2026 | Do the security fixes (own secret key, Keychain token, a per-account limit on wrong passwords) before step 4b ("yes"). | stated by user |
| 9 Dec 2026 | The wrong-sign-in message is "Email or password is incorrect." ("yes"). | stated by user |
| 10 Dec 2026 | After testing the security pass: "yes it works i couldnt confirm two thou". Claude read the "yes" as OK for "Too many sign-in attempts. Please wait 15 minutes and try again."; the second message ("Too many tries. Please wait a minute and try again.") wasn't seen. | stated by user |
| 10 Dec 2026 | Password rule: "password is 8 or more and there should be a alphabet, number and any sign like - . | addition as the password combination", and no 72-character limit ("72 characters? no"). | stated by user |
| 10 Dec 2026 | Keep the pale paper mist behind the sign-up form ("it works and keep the paper mist"). | stated by user |
| 10 Dec 2026 | "delete the old code" (the old plain sign-up, sign-in and code screens in `AccountScreen.tsx`), and make "Forgot password?", "Sign in with Google" and the code sender work ("make forget password sign in with google and the code sender work back"). | stated by user |
| 10 Dec 2026 | ~~The code emails are sent with a Gmail App Password for the sender account (plan B, "lets go"), because Google Cloud wouldn't let the project leave "Testing" (Publish app greyed out).~~ Replaced the same day (next entry). | stated by user |
| 10 Dec 2026 | Wants a plan another AI (Gemini) can follow without guessing: done tasks updated, pending tasks with direct instructions "down to the admin", and a last task rebuilding every screen (done and yet to be done) in the welcome look, with colours and everything it needs, plus a separate document of image prompts per screen; "if there are better ways tell me". | stated by user |
| 10 Dec 2026 | Most screens' background: the garden entrance (the gate/"door") showing, the tree out of view, leaves still falling from a few branches stretching across the top ("that's how most backgrounds should be"); after the first Stitch pictures: "doesn't look nice". | stated by user |
| 10 Dec 2026 | No Gmail App Password: "I think I remember saying this method is prone to hacking"; "first remove the unnecessary files that was created". The sender keeps Google's send-only permission (`gmail_authorize.py`, re-run about every 7 days while the project is in "Testing"). | stated by user |
| 10 Dec 2026 | Design, after Stitch rounds on the Today screen: "the color combo doesn't sit right" (a lavender sky with dark brown plaques); "it can get better ... search for more inspiration"; "the font too big or not structured well"; then accepted the result: "is manageable for now, now update for the remaining screens down to the admin side, everything". | stated by user |
| 11 Dec 2026 | A friend said the garden UI "doesn't give workout vibes". Wants the Fola bird to look like "the good bird in the Grove coin". Asked for a full app description to give another AI for a new UI, plus a separate document comparing the two UIs. Prefers the existing screens: "I'd choose the existing screens though, they look better than the garden". | stated by user |
| 11 Dec 2026 | Keep the existing screens; drop the forest look too; wants new welcome and sign-up pages with new colours and a glass effect; the bird is "just a mascot" ("seriously considering trashing it"); asked whether the name Grove fits a workout app. Rejected the volt and sunrise colours ("the colors naaa"); chose "NUMBER 5", light peach. | stated by user |
| 11 Dec 2026 | Picked the colours in the colour picker: background #ECF5EF, accent #0D9488 ("THIS FIRST"). Wants buttons with "glass effect that feels like touching water when you tap it", but glass only as a design detail: "don't make the water glass the app whole identity, it's to be used as design ... buttons, pop[-ups], small small things". Then: "rebuild the sign in welcome sign up forget password everything then link to questionnaire so sign up or sign in first always". | stated by user |
| 11 Dec 2026 | Approved the new signed-out pages ("yes"). Wants Gemini to rebuild the rest of the app in the new look to save tokens, with a build doc and picture prompts to see every screen first. | stated by user |
| 11 Dec 2026 | "first delete all the old ui screens and prompts and codes and check the code". | stated by user |
| 11 Dec 2026 | Order of work: build the new-look pieces first, then finish the remaining tasks with them, then restyle the old screens ("1 yes"). Delete old docs only "if the function is needed and implemented in the new ui". | stated by user |
| 11 Dec 2026 | Health answers are stored on the account and synced ("they stay on the account ... I've synced that in the new version"). Delete the old UI and "route everything to the new ui". Wants a picture prompt for every screen, admin included ("where's the rest of the screens"). | stated by user |
| 18 Dec 2026 | Adding a backup email must ask for the password first (Google accounts: a code sent to the main email). Hide the "No backup email?" request form until staff can see the requests (admin Requests, item 8). ("1 yes 2 yes") | stated by user |
| 18 Dec 2026 | No web domain for Grove yet; Resend is OK as the email service when the time comes. The leaderboard goes in Progress. A plan that starts midweek can still earn the full-week bonus in its short first week. ("1 no 2 ok lets move on first 3 okay 4 yes") | stated by user |
| 18 Dec 2026 | Admin pages hide any number about fewer than 10 people ("yes"). Wants more restricted nicknames on the leaderboard. Nickname reports can wait for staff pages until item 8 ("ok"). Wants one command at the end that commits everything. | stated by user |
| 18 Dec 2026 | Build item 8 next (admin Requests, settings, community) and keep restyling the old screens for last. ("b") | stated by user |
| 18 Dec 2026 | Keep building item 8 and test later: wants one doc listing the things to test. Account recovery waits 1 day, but the Super admin or an admin given access can approve sooner. The five switches are OK "for now", explained in detail. The community rules are OK; research better wording. The Super admin, or an admin the Super admin gives access, checks reported posts. | stated by user |
| 18 Dec 2026 | Announcements must show outside the app, like a normal notification; build that first. Safety alerts: at 5 "Something hurts" taps in a week and at least 3 times the usual; a person decides whether to pause the exercise. ("1 yes 2 let them decide") | stated by user |
| 18 Dec 2026 | Add a profile in Me: people can update it and upload a picture, and put their state there. Wants the usual profile details, based on research into other apps. (This replaces "the avatar is never a photo" for the profile.) | stated by user |
| 18 Dec 2026 | Anyone with an account can upload a picture. Add height, weight and a bio to the profile. People can see other people's profiles. | stated by user |
| 18 Dec 2026 | Asked for teens' profiles and pictures to be visible to everyone. Not built: Claude refused for child safety and offered a teens-only leaderboard with avatars; no answer yet. | stated by user |
| 19 Dec 2026 | No teens-only leaderboard. Asked again for teens' profile pictures to be shown to everyone, this time as a line in the plan. Not planned and not built: Claude refused again for child safety. | stated by user |
| 19 Dec 2026 | Plans to put the app online, so everyone's phone syncs to one server all the time. Asked what a backup is for. | stated by user |
| 19 Dec 2026 | Wants to test only when the building is done: it has dragged on too long. Wants all code reviewed for ways to hack it, and then three levels of firewall planned for after everything is secured. | stated by user |
| 19 Dec 2026 | Wants the Help questions researched, and useful settings chosen for him. Wants no draft labels in the app. | stated by user |
| 19 Dec 2026 | The 6 community rules are OK. Item 11 (restyle) before item 10. | stated by user |
| 19 Dec 2026 | Doesn't like the avatar. Wants a full-body one that starts as a mannequin and can be turned, in profile customization, with face, chin, hairstyle, body physique, clothes and accessories, better textures, and the profile picture as a vivid version of it. | stated by user |
| 19 Dec 2026 | The avatar's face, beard, hair, clothes and textures must all look like the real thing, not a cartoon. | stated by user |
| 19 Dec 2026 | Wants many more clothes for the avatar. | stated by user |
| 19 Dec 2026 | Never wants to see "localhost says". Every alert must look like a normal notification. Staff must be alerted when a request comes in, again and again until it's solved, by email and through the app, ringing even with the laptop screen off. | stated by user |
| 19 Dec 2026 | Couldn't find the progress photos section. | stated by user |
| 19 Dec 2026 | Progress photos must always be on: no switch or on and off button, that only complicates it. | stated by user |
| 19 Dec 2026 | Wants more body types for a woman's avatar: slim, shapely, busty and so on. | stated by user |
| 19 Dec 2026 | The body shape names and the staff alert words are OK. Wants more than 5 skin tones. Wants the build plan and the to-do list kept up to date. | stated by user |
| 19 Dec 2026 | Admins must be able to delete a person's account, in a section of its own. | stated by user |
| 19 Dec 2026 | Emails for both staff and users, and repeated alerts for staff while a request isn't resolved. | stated by user |
| 19 Dec 2026 | Someone whose account is restricted can appeal on an appeal page, with a selfie and a short reason. Not once the account is really gone. | stated by user |
| 19 Dec 2026 | Wants a free way to give Android users the app online, without the Play Store. | stated by user |
| 19 Dec 2026 | The words of the Delete accounts page, the appeal page and the new emails are OK. | stated by user |
| 19 Dec 2026 | Wants news and tips by email too, for people who say yes. Put it in the build. | stated by user |
| 19 Dec 2026 | Now is the time for the new kinds of workouts (yoga, calisthenics and all). Gemini will work on them. | stated by user |
| 19 Dec 2026 | Will decide Grove's Android name himself when he starts on it. Don't ask before. | stated by user |
| 19 Dec 2026 | Password boxes must start empty every time, never show what was typed before, and have a tap to see the password, everywhere. | stated by user |
| 19 Dec 2026 | The log and the test list with ticks are mandatory for every AI, in every project (`docs/LOG_AND_TEST_RULES.md`). | stated by user |

## Still to ask

- Preferred tone (explanation depth is answered above). Not asked yet.


### Standing Terminal & Log Rule
- **Environment:** The owner runs commands directly in Ubuntu bash in `~/Documents/workout-app`.
- **Full output log (`~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt`):** Every bash command given by an AI helper must append its full output (with a timestamp header) to `~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt` so the owner can paste or upload full files and command logs without terminal truncation.
