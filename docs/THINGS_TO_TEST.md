# Grove: things to test later

Open this list with tick boxes: `python3 docs/testlist.py` from the project's main folder. Every tick and note is saved in this file. (An older copy is at https://claude.ai/artifact/TiqQ67PbtE8aE2ZR1sRDP8.)

2026-12-18

Nothing here is urgent. Tick a line when it works; if it doesn’t, write what you saw next to it.

## What is left

Built so far is below, ready to test (19 December 2026). Still left:

- [ ] **New building work:** turn the lessons and tips on, news and tips by email, and the new kinds of workouts (calisthenics, walking, yoga and the others).
- [ ] **You test** everything below, and tell me what is wrong. I fix it.
- [ ] **Put Grove online:** hosting, a web address, an email sender that lasts, and the Android file people can install without the Play Store.
- [ ] **Before strangers use it:** a trainer, a doctor or midwife and a dietitian check the health words; privacy and terms pages; an outside security tester.
- [ ] **The 3 firewalls,** once the server is online.

## Before you start

There are two ways to open Grove. Stop one with Ctrl+C before you start the other.

**Practice mode:** 400 made-up people, no emails, and your real data is never opened. Use it for the admin site checks.

```
cd ~/Documents/workout-app && { echo "=== $(date) practice ==="; .venv314/bin/python -m apps.api.make_demo_data && GROVE_EMAIL_ENABLED=0 WORKOUT_APP_DB_PATH="$PWD/apps/api/data/demo.sqlite3" ./start-workout-app.sh; } 2>&1 | tee -a ~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt
```

**Real mode with your iPhone:** your own data and real emails. The phone must be on the same Wi-Fi.

```
cd ~/Documents/workout-app && ./start-workout-app.sh --lan 2>&1 | tee -a ~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt
```

The admin site is at http://localhost:8082 and the app is at http://localhost:8081. The practice command above makes a new practice database every time, so it asks you to create a practice admin again: that's normal. To go on with the same practice database and **sign in** with the practice admin you already made, use this one:

```
cd ~/Documents/workout-app && GROVE_EMAIL_ENABLED=0 WORKOUT_APP_DB_PATH="$PWD/apps/api/data/demo.sqlite3" ./start-workout-app.sh 2>&1 | tee -a ~/Downloads/workout-app-sources/BASH_OUTPUT_NOTE.txt
```

## Admin site (practice mode)

### Requests

- [ ] Overview shows “2 account recovery”, “2 reported nicknames” and “1 reported picture or bio”
- [ ] The older recovery request: press **Approve and move to new email**, then **Yes, move it**. It moves, and says the email did not go out (normal in practice mode)
- [ ] The newer request: the button says **Approve early** and the page explains why
- [ ] Nickname reports: **Hide from leaderboard**, then **Show again**
- [ ] Nickname reports: **Reset nickname** gives a name like “Member 1234”
- [ ] Audit log lists every decision you just made

### Settings

- [x] **Edit points**: change the daily check-in to 4 and save. The page says it starts next Monday and shows “now 1”
- [x] **Cancel this change** brings the old value back
- [x] Turn **New sign-ups** off, reload the app, tap Create account. It says sign-ups are closed
- [ ] Turn **Country and Everyone boards** off. In the app, the leaderboard shows only your own group
- [ ] **Message for everyone**: write one, reload the app, and it shows on top. Close it, then take it down
- [ ] **Minimum app version**: type 9.0.0. It must refuse, because that would lock everyone out
- [ ] Wait 15 minutes, then change a switch. It asks for your password first
- [ ] Turn both switches back on

### Announcements

- [ ] Write a title and a message, and press **Send**. It asks you to confirm first
- [ ] Open the app. The card is on Today, and **Got it** closes it for good
- [ ] Choose **Later** and pick a time. The page shows what time that is in Nigeria
- [ ] Pick a time that is night in Nigeria. It warns that people may be asleep
- [ ] **Cancel** the one that is waiting
- [ ] Settings: turn **Announcements by notification** off. The phone alert choice can’t be pressed any more

### Feedback and safety

- [ ] Overview shows 1 safety alert and 3 new messages
- [ ] The push-up alert says it was tapped 11 times, usually about 1 a week
- [ ] **Pause until checked** asks first, then shows Paused
- [ ] Exercises: open the push-up and approve it again. The alert goes away
- [ ] Feedback: only one message has **Reply by email**. The others don’t show an email address
- [ ] **Mark as done** clears a message

### Community posts

- [ ] Two are waiting: a slimming tea advert hidden by 3 reports, and a rude comment
- [ ] **Remove** can’t be pressed until you pick the rule it broke
- [ ] Remove the advert, and **Keep** or remove the comment. The list is empty
- [ ] Settings: turn **Community** off. It disappears from Me in the app. Turn it back on
- [ ] Settings: add a word to **Blocked words**. A post with that word is refused

### Staff sign-in

- [ ] Close the admin tab and open it again. It asks you to sign in
- [ ] Type a wrong password 5 times. It locks for 15 minutes

### System health

- [ ] Overview has a System health card. In practice mode it says to check Email, because email is off there
- [ ] Open it. Backups shows one made soon after the server started
- [ ] **Back up now** makes one more and says it was checked
- [ ] Use the app for a minute, then come back. The sync and server numbers have moved

### Data requests

- [ ] Requests, **Data requests** shows only numbers, never a name or an email

### Request alerts

Use your own laptop with the internet on, in Chrome, Edge or Firefox.

- [ ] Open My admin profile, press Turn on alerts here, and allow notifications
- [ ] Press Send a test alert: a notification appears on the laptop and an email arrives
- [ ] Close the admin window but leave the browser running, then send feedback from the app: an alert appears within a minute
- [ ] Leave it unanswered for an hour: the alert comes again
- [ ] Answer it: the red number goes away and the alerts stop
- [ ] Turn the laptop screen off (not sleep) and send feedback again: the alert still comes
- [ ] Install Grove admin from the address bar: alerts then carry its name

### The admin site’s new look

- [ ] Open every page from the menu: nothing is cut off, and the words are easy to read
- [ ] Press a few buttons: they move like water, as in the app
- [ ] Open the admin site in a phone’s browser: the menu button opens the menu, and every page fits

### Delete accounts

Use a spare account, not your own.

- [ ] Find the person by nickname, then by email address. The email stays partly hidden
- [ ] Delete is off until you choose why and type the right nickname
- [ ] After deleting, that person is signed out, can’t sign in, and is gone from the leaderboard and the community
- [ ] Undo brings the account back, and the person can sign in again
- [ ] Your own account, or anyone on the team, can’t be deleted here
- [ ] The audit log says who deleted, and why

### Appeals

Close a spare account first, on Delete accounts.

- [ ] Sign in as that person: the app says the account is closed, why, and when it is erased
- [ ] Take a selfie with the phone’s camera, write why, and send. It can be sent only once
- [ ] Staff get an alert, and see the words and the selfie on Delete accounts
- [ ] “Open the account again” lets the person back in, and nothing is lost
- [ ] “Keep it closed” is final, and the person is told when they sign in
- [ ] Someone under 18 is asked for words only, with no selfie

### Passwords

- [ ] Admin: change a switch after 15 minutes, type half a password and press **Cancel**. Do it again: the box is empty
- [ ] Admin: type a wrong password. The box is emptied and says “That password is incorrect.”
- [ ] Press the eye in every password box, in the admin site and the app: you see what you typed, and it hides again
- [ ] App: on **Sign in**, type a password, tap **Forgot password?** and go back: the box is empty
- [ ] App: on **Delete my account**, type your password, open another page and go back: the box is empty

### Dashboards

- [ ] Overview, People, Training and Leaderboard open and the numbers make sense to you
- [ ] People: search for “Wanjiru”. Email addresses are partly hidden

## Your iPhone (real mode)

### Workouts and points

- [ ] Check in, finish a whole workout, and see the points line at the end
- [ ] Rush through a workout in under half its time. It earns no points and says why
- [ ] Finish one workout with the Wi-Fi off, then turn it on. Nothing is lost or counted twice
- [ ] Progress, Points shows the right values

### Leaderboard

- [ ] Progress, Points, Leaderboard: join with a nickname and a country
- [ ] A rude nickname is refused
- [ ] My group, your country and Everyone all open
- [ ] Change your nickname, then leave the leaderboard

### Alerts outside the app

In Expo Go this works only for announcements scheduled for later, and only after you open Grove once. Sent “now”, they show as a card until Grove has its own build.

- [ ] On the iPhone: Me, Settings, turn on **News from Grove** and allow notifications
- [ ] On the laptop: Announcements, **Later**, 5 minutes from now, then schedule it
- [ ] On the iPhone: open Grove for a few seconds, then close it and lock the phone
- [ ] The alert shows on the lock screen at that time
- [ ] Turn **News from Grove** off. The next one doesn’t alert

### Your profile

- [ ] Me, **Edit my profile**: add a picture from your photos. It shows in Me and on Today
- [ ] **Take a photo** opens the camera
- [ ] Change your nickname, choose Nigeria, type “Lag” and pick Lagos, then save
- [ ] Close Grove and open it again. Everything is still there
- [ ] **Remove picture** brings your avatar back
- [ ] On the laptop: send an announcement to **One state**, Lagos. It reaches you
- [ ] Send one to another state. It doesn’t reach you

### Other people’s profiles

You need two accounts, both 18 or over and both on the leaderboard.

- [ ] Write a bio, your height and your weight in **Edit my profile**, then save
- [ ] Put a link or a phone number in the bio. It’s refused
- [ ] Open the leaderboard. If you joined earlier, it asks once whether to show your picture and bio
- [ ] Tap the other person. You see their picture and bio, and never their height, weight or state
- [ ] Turn **Show my picture and bio** off. The other account no longer sees yours
- [ ] **Report** a picture. It disappears for you
- [ ] On the admin site: Requests, **Reports**. Open the picture, then remove it. The person is told in their profile

### Pain reports and feedback

- [ ] In a workout, tap **Something hurts**, choose an area, then skip or swap the move
- [ ] On the admin site, pause an exercise that is in your plan. Close and open Grove: your plan no longer has it
- [ ] Approve that exercise again when you finish
- [ ] Me, **Tell us what you think**: send a message. It shows on the admin site

### Community

You need two accounts, both 18 or over.

- [ ] Me, **Community**: join, and agree to the rules
- [ ] Finish a workout and press **Share to Community**. The card shows the right workout
- [ ] Try to post a phone number. It’s refused
- [ ] With the other account: react, comment, and then report the post. It disappears for that account
- [ ] The first account sees a new comment in Me
- [ ] Block someone, then unblock them in Community settings
- [ ] With an account under 18: Community isn’t in Me

### Account

- [ ] Close the app fully and open it again. You’re still signed in
- [ ] Sign out on all devices signs out the laptop too

### Settings and Help

- [ ] Me, **Settings**: choose 15 seconds rest. In a workout, the rest is 15 seconds
- [ ] Turn on **Say it when a timer ends** and **Shake when a timer ends**. Both happen when the rest ends
- [ ] Choose another morning time. Reminders come at that time
- [ ] Me, **Help**: type “streak”. Only the answers about streaks stay
- [ ] **Call 112** opens the phone’s call screen. Don’t make the call

### Password, my data and deleting

Use a spare test account for the last three lines.

- [ ] Me, your email, **Change password**. The laptop is signed out, the iPhone stays signed in
- [ ] **Download my data** saves a ZIP file. Open “Read me first” in it
- [ ] Sign out, then sign in with another account. Nothing from the first person is there
- [ ] **Delete my account**, in 7 days. Sign in again: it says the deletion was stopped
- [ ] **Delete my account**, now. Signing in no longer works
- [ ] With real email on, each of these sends an email: password changed, deletion asked, account deleted

### Your avatar

Open Me, then Change my avatar. Do this on a real phone: the speed is the main thing to check.

- [ ] The mannequin shows within a few seconds, and turns smoothly when you drag it
- [ ] Two fingers zoom in and out, and a double tap shows the whole body again
- [ ] Pick a skin tone, then try every hairstyle and beard: nothing floats or cuts through the head
- [ ] Try all 12 skin tones: each one looks natural, and the picture matches the colour you picked
- [ ] Try each body shape with each top and each bottom: no skin shows through the clothes
- [ ] Signed in as an adult: a woman’s figure has 10 body shapes and 4 chest sizes, and each one looks right in a top, a dress and a skirt
- [ ] Signed in as someone under 18: only Slim, Average, Athletic, Strong and Full show, and there is no Chest choice
- [ ] Try the accessories with braids, afro, headwrap and hijab
- [ ] Press Save: the round picture on Me, Today and your profile is your avatar
- [ ] Sign in on a second phone: the same avatar is there
- [ ] Try it once on a cheaper Android phone

## Real email

Do the first line before the others. Google’s permission runs out about every 7 days, and it was due around 17 December.

- [ ] Renew the permission: `cd ~/Documents/workout-app && .venv314/bin/python apps/api/gmail_authorize.py`
- [ ] “Forgot password?” sends a code and the new password works
- [ ] Add a backup email in Account. It asks for your password and sends a code
- [ ] “Can’t get into your email?” sends a code to the backup email
- [ ] Use a spare test account: send the “No backup email?” form. Its old address gets a warning email
- [ ] Approve that request early on the admin site. Both addresses get an email
- [ ] At the new address, use “Forgot password?” and get into the same account
- [ ] Sign in: an email says there was a new sign-in. Change the password: an email says so
- [ ] Send “Can’t get into your email?”: the new address gets an email that we have the request, and staff get one too
- [ ] Leave that request unanswered: staff are reminded again, by email at most every 3 hours, until someone answers
- [ ] Delete a spare account from the admin site, then undo it: the person gets an email each time

## Wording waiting for your OK

Change any of these words here, then tell Claude to copy them into the app.

### Community rules (proposed)

**How we treat each other**

Most people here just want to get stronger and cheer others on. To keep it that way:

1. Be kind. Cheer effort, and never comment on anyone’s body or looks.
2. Say what worked for you. For pain, illness, medicine or pregnancy, tell people to see a doctor.
3. No crash diets, starving or hurting yourself.
4. Keep private things private. No phone numbers, addresses or stories about other people.
5. No selling, adverts or links.
6. Nothing hateful, sexual or threatening.

If a post breaks a rule, a person on our team removes it and tells you which rule. You can ask us to look again.

Rule 3 is new. The first line and the last paragraph follow a study of 2,190 online discussions. Showing the rules, what happens when they’re broken, and that most people agree with them made newcomers about 8 percentage points more likely to keep to the rules. About 70% more newcomers joined in ([Matias, 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6525516)). [MyFitnessPal’s rules](https://www.myfitnesspal.com/community-guidelines) also ban unsafe diets and self-harm. The rules still need a legal check before launch.

### In the app

- [ ] “Please update Grove. This version is too old to carry on. Please update the app. Everything you saved is still here.”
- [ ] “New sign-ups are closed for now. Please try again later.”
- [ ] “This board is off for now. Your group is still here.”
- [ ] “Your nickname broke our rules, so we changed it. You can pick a new one below.”
- [ ] “You’re hidden from the leaderboard for now. Only you can see your place.”
- [ ] “From the Grove team” above an announcement, and the button “Send news like this to my phone”
- [ ] Join page: “Others see: your nickname, points and streak, your country if you pick one, and the picture and bio in your profile if you add them”
- [ ] “Members can now see each other’s profile. Do you want to show the picture and bio from yours?”
- [ ] “We count this without your name, to find exercises that hurt people.”
- [ ] “Our team is checking Push-up, so today you do Knee push-up.”

### Help questions and answers

| Question | Answer |
| --- | --- |
| Something hurts. What do I do? | Stop the move. Tap Something hurts and tell us where. You can skip it, swap it or end for today, and your streak is safe. If the pain is strong or doesn’t go away, see a doctor. |
| I’m ill, pregnant or have a health problem | Ask your doctor or midwife first. Then do the health check again, so your plan fits you. Grove isn’t a doctor and can’t tell you what is wrong. |
| What do I need to start? | A little space and comfortable clothes. Your plan uses only what you told us you have, like a chair, a wall or a backpack. No equipment is fine too. |
| How do I change my days, time or equipment? | Go to Me, then Change my days, time or equipment. |
| Today doesn’t work for me | On Today, tap Make today work. You can make it shorter, swap a move, change the place, move it to another day or split it in two. |
| It is too easy or too hard | Tell us in your weekly review, and next week changes to fit. For today only, tap Make today work: Swap a move, or Feeling strong. |
| How do I do a move? | Open Library and tap the move. You see how to do it, step by step. |
| Can I change how long I rest? | Yes, from 15 to 90 seconds. You can also have Grove say it when the time is up. |
| Does it work without internet? | Yes. Your plan, workouts and check-ins work, and go up to your account when you are back online. You need internet to sign in, to make a new plan and to scan food. |
| How does my streak work? | It counts the planned workouts you finish in a row. Rest days never break it, and neither does a rest day from your check-in. Missing a planned workout starts it again from zero, but your best streak is kept. |
| Why didn’t I get points? | A workout gives points once a day, when you go to the end and it was open for at least half its planned time. Going lighter because something hurts still counts fully. |
| I have a new phone | Sign in with the same email and everything comes back. If you use two phones, sign in again on one to see what you did on the other. |
| I forgot my password | On the sign-in page, tap Forgot password? and we’ll email you a code. If you know it and want a new one, change it here. |
| The code didn’t arrive | Look in your spam folder first. Then wait a minute and tap Resend code. Only the newest code works. |
| I can’t get into my email any more | On the sign-in page, tap Forgot password?, then Can’t get into your email? We send the code to your backup email. Add one now, while you can. |
| Who can see my information? | Your health answers and photos are only for you. Our staff pages never show them. |
| How do I get a copy of my data? | Go to Me, Account, Download my data. You get one file with everything. |
| How do I delete my account? | Go to Me, Account, Delete my account. You can delete it now, or in 7 days so you can change your mind. |
| My reminders don’t come | Check they are on in Settings here. Then check that notifications for Grove are on in your phone’s own settings. |
| Someone was unkind, or a post worries me | Tap Report on the post, and a person on our team looks at it. You can also block them, and they will not know. If someone is in danger, call 112. |
| Who sees me on the leaderboard? | Nobody until you join. Then members see your nickname, country, points and streak, and your picture and bio only if you turn that on. You can leave any time. |

### Emails about account recovery

- [ ] Warning to the old address: “Someone asked us to move your Grove account to [new email]. If it wasn’t you, open Grove within 24 hours, tap ‘Forgot password?’ and set a new password with the code we send here. That shows us the account is still yours, and stops the request.”
- [ ] Approved: “Your Grove account now uses this email address. To get in, tap ‘Sign in’, then ‘Forgot password?’, and enter this address.”
- [ ] Need more: “What you told us wasn’t enough for us to be sure it’s yours. Please send the form again and add as much as you remember.”
- [ ] Rejected: “We couldn’t confirm that the account is yours, so nothing has changed. You can make a new account with this email address any time.”

