from lib import *

# ===================== Onboarding =====================
phone("Under13", "Under 13", "If under 13: use with a parent", COL(
    ICONDISC("people"),
    H1("Please use the app with a parent or guardian"),
    P("This app is made for people aged 13 and over. If you're younger, ask a parent, guardian or teacher about safe ways to stay active."),
    NOTE("Entered the wrong year? Go back and change it."), gap=18),
    top=top_icon("back", "AboutYou.dc.html"),
    foot=A("Change my birth year", "AboutYou.dc.html"))

phone("Consent", "Before the health questions", "Consent before the health check", COL(
    H1("Before the health questions"),
    P("The next questions are about your health, so we can keep your plan safe."),
    BULLETS(["Saved as yes or no answers, never as details.",
             "Kept on this phone. If you make an account later, we ask before saving them to it.",
             "You can change or delete them any time in Me › Privacy."], icon="check"),
    TICK("I agree to answer health questions so the app can make my plan safe for me.", True, 15),
    CARD(ONLYIF("Only for ages 13 to 17"), P("A parent or guardian confirms by email later, when you save your plan.", 14), fill=True, pad=14, gap=6),
    gap=20),
    top=top_icon("back", "AboutYou.dc.html", step=("Step 2 of 6", 25)),
    foot=A("Continue", "HealthCheck.dc.html") + B("Read the privacy notice", "text"))

phone("Pregnancy", "About your pregnancy", "If pregnant: follow-up questions", COL(
    H1("About your pregnancy"),
    P("These help us keep every exercise safe for you and your baby.", 14, "#5C5C58"),
    FIELD("When is your baby due?", "For example, March 2027", "due"),
    RADIOS("Were you exercising before you got pregnant?", ["Regularly", "Sometimes", "No"], 1, "pb", cols=3, size=14),
    RADIOS("Has your doctor or midwife told you to be careful about anything?", ["No", "Yes", "Not sure"], 0, "pc", cols=3, size=14),
    NOTE("If yes or not sure, we'll ask you to check with them before your plan starts."),
    gap=20),
    top=top_icon("back", "HealthCheck.dc.html", step=("Step 2 of 6", 33)),
    foot=A("Next", "StartingPoint.dc.html"))

phone("AfterBirth", "After your baby's birth", "If gave birth: follow-up questions", COL(
    H1("After your baby's birth"),
    RADIOS("How long ago was the birth?", ["Under 6 weeks", "6 to 12 weeks", "3 to 6 months", "6 to 12 months"], 2, "ab", cols=2, size=14, center=False),
    RADIOS("Was it a C-section?", ["No", "Yes"], 0, "cs", cols=2, size=14),
    RADIOS("Were you exercising before the pregnancy?", ["Regularly", "Sometimes", "No"], 0, "ex", cols=3, size=14),
    RADIOS("Has a doctor or midwife said you can exercise?", ["Yes", "Not yet"], 0, "cl", cols=2, size=14),
    NOTE("Not yet: your plan waits until you're cleared. The library and lessons stay open."),
    gap=18),
    top=top_icon("back", "HealthCheck.dc.html", step=("Step 2 of 6", 33)),
    foot=A("Next", "StartingPoint.dc.html"))

phone("WaitClearance", "Waiting for your doctor's OK", "If not cleared: wait for the OK", COL(
    ICONDISC("heart"),
    H1("Let's wait for your doctor's or midwife's OK"),
    P("From your answers, it's safest to check with them before you start. Your plan is ready to build as soon as they say yes."),
    A("Browse the exercise library" + svg("chev", 18, 2), "Library.dc.html", "secondary", 56, "; justify-content: space-between; background: #F2F2F0; border: 0"),
    A("Read: Exercise in pregnancy" + svg("chev", 18, 2), "Lesson.dc.html", "secondary", 56, "; justify-content: space-between; background: #F2F2F0; border: 0"),
    gap=16),
    foot=A("I've been cleared", "StartingPoint.dc.html") + A("I made a mistake in my answers", "HealthCheck.dc.html", "text"))

# ===================== Account =====================
phone("SavePlan", "Save your plan", "Save your plan (account offer)", COL(
    ICONDISC("cloud"),
    H1("Save your plan"),
    P("Make a free account so you don't lose your plan, and so you can open it on your laptop too."),
    BULLETS(["Your plan and progress, backed up", "The same plan on your phone and laptop", "Join the weekly leaderboard, if you like"], icon="check"),
    CARD(ONLYIF("Only for ages 13 to 17"), P("A parent or guardian confirms by email before anything is saved to your account.", 14), fill=True, pad=14, gap=6),
    gap=18),
    foot=GOOGLE("Today.dc.html") + A("Use email", "CreateAccount.dc.html", "secondary", 52) + A("Not now", "Today.dc.html", "text")
    + NOTE("Not now keeps everything on this phone. We'll ask once more after your first workout.", center=True))

phone("CreateAccount", "Create your account", "Create an account with email", COL(
    H1("Create your account"),
    FIELD("Email", "you@example.com", "em", "email"),
    FIELD("Password", "At least 8 characters", "pw", "password"),
    FIELD("Nickname", "Shown on the leaderboard if you join", "nn", hint="Filled in from your answer to \"What should we call you?\""),
    TICK("I agree to the terms and the privacy notice."),
    TICK("Save my health answers to my account, so my plan works on every device. You can turn this off in Privacy."),
    gap=16),
    top=top_icon("back", "SavePlan.dc.html", "Save your plan"),
    foot=A("Create account", "VerifyEmail.dc.html") + A("Already have an account? Sign in", "SignIn.dc.html", "text"))

phone("VerifyEmail", "Check your email", "Verify the email (6-digit code)", COL(
    ICONDISC("mail"),
    H1("Check your email"),
    P("We sent a 6-digit code to you@example.com."),
    CODE(),
    NOTE("The code works for 10 minutes."),
    ROW(B("Send a new code", "text"), A("Change email", "CreateAccount.dc.html", "text")),
    PROTO("what ages 13 to 17 see next", "ParentConsent.dc.html"),
    gap=18),
    top=top_icon("back", "CreateAccount.dc.html"),
    foot=A("Verify", "Today.dc.html"))

phone("ParentConsent", "Ask a parent or guardian", "Ages 13 to 17: parent consent", COL(
    ICONDISC("people"),
    H1("Ask a parent or guardian"),
    P("Because you're under 18, a parent or guardian needs to agree before we save anything to your account."),
    FIELD("Their email", "parent@example.com", "pe", "email"),
    P("They get a short email explaining the app and what we store. One tap and you're done.", 14, "#5C5C58"),
    CARD(ONLYIF("After you send it"), P("Waiting for them to agree. Until then, the app works on this phone only.", 14),
         ROW(B("Resend", "text"), B("Use a different email", "text"), gap=0), fill=True, pad=14, gap=6),
    gap=16),
    top=top_icon("back", "VerifyEmail.dc.html"),
    foot=A("Send the email", "Today.dc.html") + A("Keep using it on this phone only", "Today.dc.html", "text")
    + NOTE("No reply in 14 days: the account is removed, and everything stays on this phone.", center=True))

phone("SignIn", "Sign in", "Sign in", COL(
    H1("Welcome back"),
    GOOGLE("Today.dc.html"),
    DIVIDER("or"),
    FIELD("Email", "you@example.com", "se", "email"),
    FIELD("Password", "Your password", "sp", "password"),
    ROW(A("Forgot password?", "ForgotPassword.dc.html", "text"), extra="; justify-content: flex-end"),
    TICK("Stay signed in on this device for 60 days", True),
    gap=16),
    top=top_icon("back", "Main.dc.html"),
    foot=A("Sign in", "Today.dc.html") + A("Can't get into your email?", "RecoverAccount.dc.html", "text"))

phone("ForgotPassword", "Reset your password", "Forgot password: send a code", COL(
    ICONDISC("key"),
    H1("Reset your password"),
    P("Enter your account email and we'll send you a 6-digit code."),
    FIELD("Email", "you@example.com", "fe", "email"),
    BANNER("Signed up with Google? Use Continue with Google instead. There's no password to reset."),
    gap=18),
    top=top_icon("back", "SignIn.dc.html", "Sign in"),
    foot=A("Send code", "ResetPassword.dc.html"))

phone("ResetPassword", "New password", "Forgot password: code and new password", COL(
    H1("Enter the code"),
    P("Sent to you@example.com"),
    CODE(),
    FIELD("New password", "At least 8 characters", "np", "password"),
    NOTE("Changing your password signs you out on your other devices."),
    ROW(B("Send a new code", "text")),
    gap=18),
    top=top_icon("back", "ForgotPassword.dc.html"),
    foot=A("Save new password", "Today.dc.html"))

phone("RecoverAccount", "Can't get into your email", "Account recovery", COL(
    H1("Can't get into your email?"),
    P("If you added a backup email, we'll send the code there."),
    A("Send a code to my backup email", "ResetPassword.dc.html", "secondary", 52),
    DIVIDER("No backup email?"),
    P("Tell us about your account. A person on our team checks it, usually within 2 working days.", 14),
    FIELD("The email on your account", "old@example.com", "ro", "email"),
    FIELD("A new email we can reach you at", "new@example.com", "rn", "email"),
    FIELD("Your nickname", "As shown in the app", "rk"),
    FIELD("When you joined, and your last workout", "For example: October, last Friday", "rw"),
    gap=14),
    top=top_icon("back", "SignIn.dc.html", "Sign in"),
    foot=A("Send request", "SignIn.dc.html") + NOTE("We'll also email your old address, so you'd know if it wasn't you.", center=True))

# ===================== Training day =====================
dim_today = ('<div style="display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-radius: 14px; background: #FFFFFF; font-size: 14px; line-height: 1.4; color: #3A3A37">'
             f'<span style="flex-shrink: 0; display: flex">{svg("clock", 20)}</span><span>Missed Wednesday? It\'s moved to Thursday, your next rest day.</span></div>')
phone_sheet("TodayPrompt", "A prompt on Today", "Today: missed session and monthly check", dim_today, COL(
    H2("Has anything changed?", 20),
    P("It's been a month. A quick check keeps your plan right for you.", 15),
    BOX(LROW("My health, or a new injury", "Re-runs the health check", "HealthCheck.dc.html"),
        LROW("My routine, time or space", "Your plan updates; your level is kept", "ProfileEdit.dc.html"),
        LROW("Nothing has changed", None, "Today.dc.html", last=True)),
    NOTE("The same card asks \"Has your baby arrived?\" when a due date comes, and \"Switch to the 65+ plans, or keep yours?\" on a 65th birthday."),
    gap=14))

phone("CheckInResult", "Today's changes", "Check-in result: changes, go lighter, advice", COL(
    H1("Ready for today"),
    P("From your check-in, here's what changed.", 15, "#5C5C58"),
    CARD(H2("Arms and elbows: very sore", 16),
         BULLETS(["Wall push-up → Wall sit", "Backpack row → Standing hip extension", "Wall angel → Sideways walk"], 14),
         NOTE("For today only. It still counts as your full session."), pad=16),
    CARD(ONLYIF("When energy is 1 or 2"), H2("Low on energy?", 16),
         P("Go lighter today: fewer sets and easier versions. It still counts fully.", 14),
         GRID(B("Go lighter today"), B("Keep the plan")), fill=True, pad=14, gap=8),
    CARD(ONLYIF("When pain has lasted about a week"),
         P("Pain for about a week, or getting worse? Please see a doctor or physiotherapist. We'll keep that area out of your workouts.", 14), dashed=True, pad=14, gap=6),
    gap=14),
    top=top_icon("close", "Today.dc.html", "Check-in done"),
    foot=A("Start the warm-up", "WarmUp.dc.html"))

phone("NoWorkoutToday", "No workout today", "Check-in: something else feels wrong", COL(
    ICONDISC("heart"),
    H1("No workout today"),
    P("You said something feels wrong. Please get medical advice before you train again."),
    BANNER("Chest pain, trouble breathing or fainting? Call 112 now."),
    P("This won't count against you. Your streak is frozen, not broken.", 14, "#5C5C58"),
    A("Browse the library" + svg("chev", 18, 2), "Library.dc.html", "secondary", 56, "; justify-content: space-between; background: #F2F2F0; border: 0"),
    gap=16),
    top=top_icon("close", "Today.dc.html"),
    foot=A("Back to Today", "Today.dc.html"))

phone("Unwell", "Rest up today", "Check-in: unwell, so rest", COL(
    ICONDISC("bed"),
    H1("Rest up today"),
    P("Rest is the right call when you're unwell. Today counts as a rest day, and your streak is frozen, not broken."),
    CARD(H2("When you feel better", 16), P("Do a check-in before your next workout, so the plan can adjust.", 14), pad=16),
    A("<span style=\"display: flex; flex-direction: column; gap: 2px; text-align: left\"><span style=\"font-size: 13px; color: #5C5C58; font-weight: 400\">A 3-minute lesson</span><span>Recovery</span></span>" + svg("chev", 18, 2),
      "Lesson.dc.html", "secondary", 64, "; justify-content: space-between; background: #F2F2F0; border: 0; padding: 8px 16px"),
    gap=16),
    top=top_icon("close", "Today.dc.html"),
    foot=A("Back to Today", "Today.dc.html"))

phone("WarmUp", "Warm-up", "Warm-up and timed moves", COL(
    MEDIA("Animation of the move", 190),
    COL(H1("March in place", 24), LABEL("Warm-up · move 1 of 3"), gap=4),
    RING("0:32", "of 0:45", 170, "32 seconds left"),
    GRID(B("Pause"), A("Skip the warm-up", "Workout.dc.html", "secondary", 48)),
    CARD(LABEL("Next"), H2("Arm swings · 0:30", 16), fill=True, pad=14, gap=4),
    NOTE("Timed moves count down on their own, like a 30-second plank. The cool-down at the end works the same way."),
    gap=14),
    top=top_icon("close", "SessionDone.dc.html", step=("Full body A · warm-up", 5)),
    foot=A("Next move", "Workout.dc.html"))

behind_workout = ('<div style="padding: 16px; border-radius: 16px; background: #B9B9B5; font-size: 14px; color: #3A3A37">Sit to stand · set 2 of 2 · 10 reps</div>')
phone_sheet("SomethingHurts", "Something hurts", "Workout: Something hurts, where?", behind_workout, COL(
    H2("Where does it hurt?", 20),
    GRID(*[OPT(a, "hurt", a == "Knees", 48, 14, True, "checkbox") for a in
           ["Neck", "Shoulders", "Chest", "Back", "Arms, elbows", "Wrists", "Hips", "Knees", "Ankles"]], cols=3, gap=8),
    P("We'll skip today's other exercises that use your knees.", 14),
    A("Skip those exercises", "Workout.dc.html"),
    A("End today's workout", "SessionDone.dc.html", "secondary", 48),
    BANNER("Sharp pain, chest pain or dizziness? Stop now and get medical help.", 13),
    gap=12))

phone("WeekResult", "Next week", "Weekly review result", COL(
    H1("Your next week"),
    CARD(LABEL("Level"), H2("Gentle, the same as this week", 17),
         P("Next week stays the same. The week after: 2 more reps or 10 more seconds on each set.", 14), pad=16, gap=6),
    CARD(ONLYIF("When sleep was poor on 4 of the last 7 check-ins"),
         P("No step-up this week: sleep affects how you recover. Want a lighter week?", 14),
         GRID(B("Lighter week"), B("Keep my plan")), fill=True, pad=14, gap=8),
    A("<span style=\"display: flex; flex-direction: column; gap: 2px; text-align: left\"><span style=\"font-size: 13px; color: #5C5C58; font-weight: 400\">Sleep and recovery tips</span><span>Lesson: Recovery</span></span>" + svg("chev", 18, 2),
      "Lesson.dc.html", "secondary", 64, "; justify-content: space-between; padding: 8px 16px"),
    NOTE("+5 points for doing your review."),
    gap=14),
    top=top_icon("close", "Today.dc.html", "Weekly review"),
    foot=A("Done", "Today.dc.html"))

# ===================== Lessons =====================
phone("Lesson", "Lesson", "Lesson page", COL(
    COL(LABEL("Your body and safety · lesson 1 of 4"), H1("Sore muscles or pain?", 24), NOTE("About 3 minutes"), gap=6),
    MEDIA("Illustration for the lesson", 150),
    P("[Lesson text from the other chat. Short paragraphs, plain words, one idea each.]"),
    P("[Second paragraph.]"),
    CARD(H2("Key points", 16), BULLETS(["[Point 1]", "[Point 2]", "[Point 3]"], 14), fill=True, pad=16, gap=8),
    NOTE("Related exercises and the next lesson show at the end."),
    gap=16),
    top=top_icon("back", "LessonsList.dc.html", "Lessons"),
    foot=A("Take the 3-question quiz", "Quiz.dc.html"))

phone("QuizResult", "Quiz result", "Quiz result", COL(
    H1("Quiz done"),
    STAT("2 of 3 right", "Sore muscles or pain?", 26),
    BOX(LROW("Question 1", "Right", None, svg("check", 18, 2)),
        LROW("Question 2", "Right", None, svg("check", 18, 2)),
        LROW("Question 3", "Why: a sharp pain that gets worse is a sign to stop, not soreness.", None, svg("x", 18, 2), last=True)),
    NOTE("+3 points for reading. Get all 3 right, even on a retry, for 5 more."),
    gap=16),
    top=top_icon("back", "LessonsList.dc.html", "Lessons"),
    foot=A("Try question 3 again", "Quiz.dc.html", "secondary", 48) + A("Next lesson: When to stop", "Lesson.dc.html"))

phone("WhatChanged", "What changed", "After an edit: what changed", COL(
    H1("What changed in your plan"),
    P("You changed where you train: indoors with room.", 15, "#5C5C58"),
    BOX(LROW("Added", "Step touch on Friday, now that you have room"),
        LROW("Swapped", "Seated march → March in place"),
        LROW("Kept", "Your level (Gentle) and your progress (step 1)", last=True)),
    NOTE("Your level only changes at the weekly review."),
    gap=16),
    top=top_icon("back", "Profile.dc.html", "Profile"),
    foot=A("See my plan", "MyPlan.dc.html") + A("Back to profile", "Profile.dc.html", "text"))

# ===================== Me =====================
phone("Account", "Account", "Me: account", COL(
    H1("Account"),
    BOX(LROW("Email", "you@example.com · verified"),
        LROW("Signed in with", "Email and password"),
        LROW("Change password", None, "ForgotPassword.dc.html"),
        LROW("Backup email", "Not set. Add one so you can always get back in", "RecoverAccount.dc.html"),
        LROW("Devices", "This phone · Laptop (Chrome)", last=True)),
    A("Sign out", "Main.dc.html", "secondary", 48),
    A("Sign out on all devices", "Main.dc.html", "text"),
    NOTE("Your plan stays safe in your account when you sign out."),
    gap=16),
    top=top_icon("back", "Profile.dc.html", "Me"))

phone("Privacy", "Privacy", "Me: privacy", COL(
    H1("Privacy"),
    CARD(H2("What we store", 16),
         BULLETS(["Your answers (health answers only if you allow it)", "Your plan, check-ins and workouts", "Your points, if you join the leaderboard"], 14),
         P("Never: health answers shown to staff, or your data sold.", 14, "#5C5C58"), pad=16, gap=8),
    BOX(SWITCH("Save health answers to my account", True, "Off: they're deleted from our server"),
        SWITCH("Show me on the leaderboard", True, "Nickname, state and points only"),
        LROW("Leaderboard location", "Lagos, Nigeria · only for state rankings", "JoinLeaderboard.dc.html", last=True)),
    A("Download my data", "Privacy.dc.html", "secondary", 48),
    NOTE("Ready within 24 hours. The link works for 7 days."),
    A("Delete my account", "DeleteAccount.dc.html", "warn", 48),
    gap=14),
    top=top_icon("back", "Profile.dc.html", "Me"))

phone("DeleteAccount", "Delete your account", "Privacy: delete account", COL(
    H1("Delete your account?"),
    P("This erases your account, plan, history and points. You have 7 days to change your mind: just sign in again."),
    FIELD("Type DELETE to confirm", "DELETE", "del"),
    A("Want a copy first? Download my data", "Privacy.dc.html", "text"),
    gap=18),
    top=top_icon("back", "Privacy.dc.html", "Privacy"),
    foot=A("Delete my account", "Main.dc.html") + A("Keep my account", "Privacy.dc.html", "secondary", 48))

phone("RemindersSettings", "Reminders", "Me: reminders", COL(
    H1("Reminders"),
    BOX(SWITCH("Training-day reminders", True, "Mon, Wed and Fri: follows your plan"),
        SWITCH("Rest-day walk nudge", False),
        SWITCH("Sunday weekly review", True, last=True)),
    RADIOS("When?", ["Morning", "Afternoon", "Evening"], 0, "rt", cols=3, size=14),
    SELECT("Remind me at", "rtime", [("06:30", "6:30"), ("07:00", "7:00"), ("07:30", "7:30"), ("08:00", "8:00")], "07:00"),
    A("Add to my calendar", "RemindersSettings.dc.html", "secondary", 48),
    NOTE("Reminders need the app installed. You can also turn them off in your phone's settings."),
    gap=16),
    top=top_icon("back", "Profile.dc.html", "Me"))

phone("History", "History", "Me: history", COL(
    H1("History"),
    GRID(STAT("1 of 3", "sessions this week"), STAT("37", "points this week")),
    LABEL("Week 1 · Gentle"),
    BOX(LROW("Mon · Full body A", "19 min · 3 swapped (sore arms)", None, "+22"),
        LROW("Tue · Walk", "20 min", None, "+3"),
        LROW("Lesson: How your plan was built", "Quiz: 3 of 3", None, "+8"),
        LROW("Check-ins", "2 this week", None, "+4", last=True)),
    NOTE("Older weeks load as you scroll. Download everything in Privacy."),
    gap=14),
    top=top_icon("back", "Profile.dc.html", "Me"))

phone("Leaderboard", "Leaderboard", "Leaderboard: my group", COL(
    H1("Leaderboard"),
    SEG([("My group", None, True), ("Lagos", "LeaderboardState.dc.html", False), ("Everyone", "LeaderboardState.dc.html", False)]),
    NOTE("Your group: 23 people · resets Monday at midnight"),
    COL(BOARD_ROW(1, "Tunde_runs", 62), BOARD_ROW(2, "Chi", 55), BOARD_ROW(3, "Bisi", 41),
        BOARD_ROW(4, "You (Ada)", 37, True), BOARD_ROW(5, "Kemi", 30), BOARD_ROW(6, "Ife", 26), gap=0),
    CARD(H2("How points work", 16),
         BULLETS(["A fully done plan is worth 60 a week, whatever your level", "Check-ins, walks, reviews and lessons add a little",
                  "Nothing for extra sessions or pushing through pain"], 14),
         NOTE("[Draft: to agree at our points talk]"), fill=True, pad=16, gap=8),
    NOTE("Press and hold a nickname to report it."),
    gap=14),
    top=top_icon("back", "Today.dc.html", "Today"))

phone("LeaderboardState", "Leaderboard: your state", "Leaderboard: my state (Everyone works the same way)", COL(
    H1("Leaderboard"),
    SEG([("My group", "Leaderboard.dc.html", False), ("Lagos", None, True), ("Everyone", None, False)]),
    ROW(CHIP("This week", True), CHIP("This month"), gap=8),
    CARD(LABEL("Your rank in Lagos"), H2("212th of 1,840 · 37 points", 17), fill=True, pad=14, gap=4),
    COL(BOARD_ROW(1, "Tunde_runs", 114), BOARD_ROW(2, "Kemi", 110), BOARD_ROW(3, "Dayo", 108),
        BOARD_ROW(4, "Funmi", 106), BOARD_ROW(5, "Chidi", 104), gap=0),
    NOTE("Top 50 shown. Everyone works the same way, across all states and countries. Ages 13 to 17 see a teens-only board."),
    gap=14),
    top=top_icon("back", "Today.dc.html", "Today"))

phone("JoinLeaderboard", "Join the leaderboard", "Leaderboard: join (opt-in, location)", COL(
    ICONDISC("trophy"),
    H1("Join the leaderboard?"),
    P("Compete in a small weekly group, in your state, and with everyone. Every week is a fresh start."),
    BULLETS(["Others see: your nickname, initials, state and points", "Never shown: your level, plan, health answers or photo",
             "Ages 13 to 17 are only ranked with other teens"], 14, icon="check"),
    FIELD("Nickname", "Ada", "jn", hint="Nicknames are checked, and anyone can report a rude one."),
    SELECT("Where do you live? (optional)", "jc", [("NG", "Nigeria"), ("GH", "Ghana"), ("GB", "United Kingdom"), ("US", "United States"), ("other", "Another country")], "NG"),
    SELECT("Your state", "js", [(s, s) for s in STATES], "Lagos"),
    NOTE("Used only for state rankings. Change or remove it any time in Privacy."),
    gap=14),
    top=top_icon("back", "Profile.dc.html", "Me"),
    foot=A("Join", "Leaderboard.dc.html") + A("Not now", "Profile.dc.html", "text"))

# ===================== Shortcuts =====================
phone("Shortcuts", "Prototype shortcuts", "Prototype only: screens the app opens on its own", COL(
    H1("Screens the app opens on its own", 22),
    NOTE("Prototype only. In the real app these appear because of an answer, a date or a check-in."),
    BOX(LROW("Under 13", None, "Under13.dc.html"), LROW("Pregnancy questions", None, "Pregnancy.dc.html"),
        LROW("After-birth questions", None, "AfterBirth.dc.html"), LROW("Wait for clearance", None, "WaitClearance.dc.html"),
        LROW("See a doctor first", None, "RedFlag.dc.html"), LROW("Parent or guardian consent", None, "ParentConsent.dc.html"),
        LROW("Monthly check and moved session", None, "TodayPrompt.dc.html"), LROW("No workout today", None, "NoWorkoutToday.dc.html"),
        LROW("Unwell: rest", None, "Unwell.dc.html"), LROW("Rest day", None, "RestDay.dc.html"),
        LROW("Sunday weekly review", None, "WeeklyReview.dc.html"), LROW("Join the leaderboard", None, "JoinLeaderboard.dc.html", last=True)),
    gap=14))
