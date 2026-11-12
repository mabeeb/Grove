from lib import *

def BACKLINK(text, href):
    return f'<a href="{href}" style="align-self: flex-start; font-size: 15px; color: #3A3A37">{text}</a>'

def PANEL(text, href, sub=None):
    inner = text if not sub else f'<span style="display: flex; flex-direction: column; gap: 2px; text-align: left"><span style="font-size: 13px; color: #5C5C58; font-weight: 400">{sub}</span><span>{text}</span></span>'
    return A(inner + svg("chev", 18, 2), href, "secondary", 56, "; justify-content: space-between; background: #F2F2F0; border: 0; padding: 8px 16px")

def NAVBTNS(back, nxt, label="Next"):
    return ROW(A("Back", back, "secondary", 52, "; padding: 0 24px; font-size: 16px"), A(label, nxt, "primary", 52, "; flex-grow: 1"), gap=12, extra="; flex-wrap: nowrap")

LEFT = "align-self: flex-start"

# ===================== Onboarding =====================
lap_center("LaptopUnder13", "Under 13 on a laptop", "Laptop: if under 13", COL(
    ICONDISC("people"), H1("Please use the app with a parent or guardian", 30),
    P("This app is made for people aged 13 and over. If you're younger, ask a parent, guardian or teacher about safe ways to stay active.", 17),
    NOTE("Entered the wrong year? Go back and change it.", 14),
    A("Change my birth year", "LaptopOnboarding.dc.html", extra="; align-self: flex-start"), gap=20), maxw=620)

lap_onb("LaptopConsent", "Consent on a laptop", "Laptop: consent before the health check",
        "Health answers decide which exercises are safe for you, so we ask before the questions start.",
        "Saved only as yes or no, never as details.", "Step 2 of 6", 25, COL(
    H1("Before the health questions", 30),
    P("The next questions are about your health, so we can keep your plan safe.", 16),
    BULLETS(["Saved as yes or no answers, never as details.", "Kept on this device. If you make an account later, we ask before saving them to it.",
             "You can change or delete them any time in Me › Privacy."], icon="check"),
    TICK("I agree to answer health questions so the app can make my plan safe for me.", True, 15),
    CARD(ONLYIF("Only for ages 13 to 17"), P("A parent or guardian confirms by email later, when you save your plan.", 14), fill=True, pad=14, gap=6),
    NAVBTNS("LaptopOnboarding.dc.html", "LaptopHealthCheck.dc.html", "Continue"), gap=20))

lap_onb("LaptopPregnancy", "Pregnancy questions on a laptop", "Laptop: if pregnant, follow-up questions",
        "Pregnancy changes which positions and moves are safe as the weeks go on.",
        "Your due date lets the plan change with you, and lets us ask about your baby when the date comes.", "Step 2 of 6", 33, COL(
    H1("About your pregnancy", 30),
    FIELD("When is your baby due?", "For example, March 2027", "ldue"),
    RADIOS("Were you exercising before you got pregnant?", ["Regularly", "Sometimes", "No"], 1, "lpb", cols=3),
    RADIOS("Has your doctor or midwife told you to be careful about anything?", ["No", "Yes", "Not sure"], 0, "lpc", cols=3),
    NOTE("If yes or not sure, we'll ask you to check with them before your plan starts.", 14),
    NAVBTNS("LaptopHealthCheck.dc.html", "LaptopStartingPoint.dc.html"), gap=20))

lap_onb("LaptopAfterBirth", "After-birth questions on a laptop", "Laptop: if gave birth, follow-up questions",
        "Recovery after birth takes time, and a C-section needs extra care.",
        "If you're not cleared yet, your plan waits. The library and lessons stay open.", "Step 2 of 6", 33, COL(
    H1("After your baby's birth", 30),
    RADIOS("How long ago was the birth?", ["Under 6 weeks", "6 to 12 weeks", "3 to 6 months", "6 to 12 months"], 2, "lab", cols=4, size=14),
    GRID(RADIOS("Was it a C-section?", ["No", "Yes"], 0, "lcs", cols=2), RADIOS("Cleared to exercise?", ["Yes", "Not yet"], 0, "lcl", cols=2), cols=2, gap=20),
    RADIOS("Were you exercising before the pregnancy?", ["Regularly", "Sometimes", "No"], 0, "lex", cols=3),
    NAVBTNS("LaptopHealthCheck.dc.html", "LaptopStartingPoint.dc.html"), gap=20))

lap_center("LaptopWaitClearance", "Waiting for clearance on a laptop", "Laptop: if not cleared, wait for the OK", COL(
    ICONDISC("heart"), H1("Let's wait for your doctor's or midwife's OK", 30),
    P("From your answers, it's safest to check with them before you start. Your plan is ready to build as soon as they say yes.", 17),
    GRID(PANEL("Browse the exercise library", "LaptopLibrary.dc.html"), PANEL("Read: Exercise in pregnancy", "LaptopLesson.dc.html"), minw=220, gap=12),
    ROW(A("I've been cleared", "LaptopStartingPoint.dc.html"), A("I made a mistake in my answers", "LaptopHealthCheck.dc.html", "text"), gap=16), gap=20), maxw=640)

# ===================== Account =====================
lap_center("LaptopSavePlan", "Save your plan on a laptop", "Laptop: save your plan (account offer)", COL(
    ICONDISC("cloud"), H1("Save your plan", 30),
    P("Make a free account so you don't lose your plan, and so you can open it on your phone too.", 17),
    BULLETS(["Your plan and progress, backed up", "The same plan on your phone and laptop", "Join the weekly leaderboard, if you like"], icon="check"),
    CARD(ONLYIF("Only for ages 13 to 17"), P("A parent or guardian confirms by email before anything is saved to your account.", 14), fill=True, pad=14, gap=6),
    GRID(GOOGLE("LaptopToday.dc.html"), A("Use email", "LaptopCreateAccount.dc.html", "secondary", 52), minw=200),
    A("Not now", "LaptopToday.dc.html", "text", extra="; align-self: flex-start"),
    NOTE("Not now keeps everything on this device. We'll ask once more after your first workout.", 14), gap=18), maxw=620)

lap_center("LaptopCreateAccount", "Create an account on a laptop", "Laptop: create an account with email", COL(
    BACKLINK("Back", "LaptopSavePlan.dc.html"), H1("Create your account", 30),
    FIELD("Email", "you@example.com", "lem", "email"),
    GRID(FIELD("Password", "At least 8 characters", "lpw", "password"), FIELD("Nickname", "Shown on the leaderboard", "lnn"), minw=200, gap=14),
    TICK("I agree to the terms and the privacy notice."),
    TICK("Save my health answers to my account, so my plan works on every device. You can turn this off in Privacy."),
    A("Create account", "LaptopVerifyEmail.dc.html"),
    A("Already have an account? Sign in", "LaptopSignIn.dc.html", "text", extra="; align-self: flex-start"), gap=16), maxw=600)

lap_center("LaptopVerifyEmail", "Verify email on a laptop", "Laptop: verify the email (6-digit code)", COL(
    ICONDISC("mail"), H1("Check your email", 30), P("We sent a 6-digit code to you@example.com.", 16),
    CODE(size=52), NOTE("The code works for 10 minutes.", 14),
    A("Verify", "LaptopToday.dc.html"),
    ROW(B("Send a new code", "text"), A("Change email", "LaptopCreateAccount.dc.html", "text"), gap=8),
    PROTO("what ages 13 to 17 see next", "LaptopParentConsent.dc.html"), gap=18), maxw=520)

lap_center("LaptopParentConsent", "Parent consent on a laptop", "Laptop: ages 13 to 17, parent consent", COL(
    ICONDISC("people"), H1("Ask a parent or guardian", 30),
    P("Because you're under 18, a parent or guardian needs to agree before we save anything to your account.", 16),
    FIELD("Their email", "parent@example.com", "lpe", "email"),
    P("They get a short email explaining the app and what we store. One tap and you're done.", 14, "#5C5C58"),
    CARD(ONLYIF("After you send it"), P("Waiting for them to agree. Until then, the app works on this device only.", 14),
         ROW(B("Resend", "text"), B("Use a different email", "text"), gap=0), fill=True, pad=14, gap=6),
    ROW(A("Send the email", "LaptopToday.dc.html"), A("Keep using it on this device only", "LaptopToday.dc.html", "text"), gap=16),
    NOTE("No reply in 14 days: the account is removed, and everything stays on this device.", 14), gap=16), maxw=600)

lap_center("LaptopSignIn", "Sign in on a laptop", "Laptop: sign in", COL(
    BACKLINK("Back", "LaptopOnboarding.dc.html"), H1("Welcome back", 30), GOOGLE("LaptopToday.dc.html"), DIVIDER("or"),
    FIELD("Email", "you@example.com", "lse", "email"), FIELD("Password", "Your password", "lsp", "password"),
    ROW(TICK("Stay signed in on this device for 60 days", True), A("Forgot password?", "LaptopForgotPassword.dc.html", "text"), extra="; justify-content: space-between"),
    A("Sign in", "LaptopToday.dc.html"),
    ROW(A("Can't get into your email?", "LaptopRecoverAccount.dc.html", "text"), A("New here? Get started", "LaptopOnboarding.dc.html", "text"), extra="; justify-content: space-between"), gap=16), maxw=520)

lap_center("LaptopForgotPassword", "Forgot password on a laptop", "Laptop: forgot password, send a code", COL(
    BACKLINK("Back to sign in", "LaptopSignIn.dc.html"), ICONDISC("key"), H1("Reset your password", 30),
    P("Enter your account email and we'll send you a 6-digit code.", 16), FIELD("Email", "you@example.com", "lfe", "email"),
    BANNER("Signed up with Google? Use Continue with Google instead. There's no password to reset."),
    A("Send code", "LaptopResetPassword.dc.html"), gap=18), maxw=520)

lap_center("LaptopResetPassword", "New password on a laptop", "Laptop: forgot password, code and new password", COL(
    BACKLINK("Back", "LaptopForgotPassword.dc.html"), H1("Enter the code", 30), P("Sent to you@example.com", 16), CODE(size=52),
    FIELD("New password", "At least 8 characters", "lnp", "password"),
    NOTE("Changing your password signs you out on your other devices.", 14),
    A("Save new password", "LaptopToday.dc.html"), B("Send a new code", "text", extra="; align-self: flex-start"), gap=18), maxw=520)

lap_center("LaptopRecoverAccount", "Account recovery on a laptop", "Laptop: account recovery", COL(
    BACKLINK("Back to sign in", "LaptopSignIn.dc.html"), H1("Can't get into your email?", 30),
    TWO(COL(H2("Have a backup email?"), P("We'll send the code there instead.", 15),
            A("Send a code to my backup email", "LaptopResetPassword.dc.html", "secondary", 52),
            NOTE("You can add a backup email any time in Me › Account.", 14), gap=12),
        COL(H2("No backup email?"), P("Tell us about your account. A person on our team checks it, usually within 2 working days.", 14),
            FIELD("The email on your account", "old@example.com", "lro", "email"), FIELD("A new email we can reach you at", "new@example.com", "lrn", "email"),
            GRID(FIELD("Your nickname", "As in the app", "lrk"), FIELD("When you joined", "For example, October", "lrj"), cols=2, gap=12),
            FIELD("Your last workout", "For example, last Friday", "lrw"),
            A("Send request", "LaptopSignIn.dc.html"),
            NOTE("We'll also email your old address, so you'd know if it wasn't you."), gap=12), lw="1 1 240px", rw="1 1 340px", gap=32),
    gap=18), maxw=820)

# ===================== Training day =====================
toast = ('<div style="width: 100%; max-width: 520px; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-radius: 14px; background: #FFFFFF; font-size: 15px; color: #3A3A37">'
         f'<span style="flex-shrink: 0; display: flex">{svg("clock", 20)}</span><span>Missed Wednesday? It\'s moved to Thursday, your next rest day.</span></div>')
lap_dialog("LaptopTodayPrompt", "A prompt on Today, laptop", "Laptop: missed session and monthly check", toast, COL(
    H2("Has anything changed?", 22), P("It's been a month. A quick check keeps your plan right for you.", 16),
    BOX(LROW("My health, or a new injury", "Re-runs the health check", "LaptopHealthCheck.dc.html"),
        LROW("My routine, time or space", "Your plan updates; your level is kept", "LaptopProfileEdit.dc.html"),
        LROW("Nothing has changed", None, "LaptopToday.dc.html", last=True)),
    NOTE("The same card asks \"Has your baby arrived?\" when a due date comes, and \"Switch to the 65+ plans, or keep yours?\" on a 65th birthday.", 14), gap=14))

lap_focus("LaptopCheckInResult", "Check-in result on a laptop", "Laptop: check-in result", lap_top("LaptopToday.dc.html"), COL(
    COL(H1("Ready for today", 32), P("From your check-in, here's what changed.", 16, "#5C5C58"), gap=6),
    TWO(COL(CARD(H2("Arms and elbows: very sore", 17),
                 BULLETS(["Wall push-up → Wall sit", "Backpack row → Standing hip extension", "Wall angel → Sideways walk"], 15),
                 NOTE("For today only. It still counts as your full session.", 14), pad=20),
            CARD(ONLYIF("When energy is 1 or 2"), H2("Low on energy?", 17), P("Go lighter today: fewer sets and easier versions. It still counts fully.", 15),
                 ROW(B("Go lighter today"), B("Keep the plan")), fill=True, pad=18, gap=10), gap=18),
        COL(CARD(ONLYIF("When pain has lasted about a week"),
                 P("Pain for about a week, or getting worse? Please see a doctor or physiotherapist. We'll keep that area out of your workouts.", 15), dashed=True, pad=18, gap=8),
            CARD(H2("Today: Full body A", 16), NOTE("Warm-up · 6 exercises · cool-down · about 19 min", 14), fill=True, pad=18, gap=6), gap=18)),
    gap=24), foot=A("Start the warm-up", "LaptopWarmUp.dc.html", extra="; padding: 0 40px"), right=LABEL("Check-in done"))

lap_center("LaptopNoWorkoutToday", "No workout today on a laptop", "Laptop: check-in, something else feels wrong", COL(
    ICONDISC("heart"), H1("No workout today", 30),
    P("You said something feels wrong. Please get medical advice before you train again.", 17),
    BANNER("Chest pain, trouble breathing or fainting? Call 112 now.", 15),
    P("This won't count against you. Your streak is frozen, not broken.", 15, "#5C5C58"),
    ROW(A("Back to Today", "LaptopToday.dc.html"), A("Browse the library", "LaptopLibrary.dc.html", "secondary", 52), gap=12), gap=18), maxw=620)

lap_center("LaptopUnwell", "Unwell on a laptop", "Laptop: check-in, unwell so rest", COL(
    ICONDISC("bed"), H1("Rest up today", 30),
    P("Rest is the right call when you're unwell. Today counts as a rest day, and your streak is frozen, not broken.", 17),
    CARD(H2("When you feel better", 16), P("Do a check-in before your next workout, so the plan can adjust.", 15), pad=18),
    PANEL("Recovery", "LaptopLesson.dc.html", "A 3-minute lesson"),
    A("Back to Today", "LaptopToday.dc.html", extra="; align-self: flex-start"), gap=18), maxw=620)

lap_focus("LaptopWarmUp", "Warm-up on a laptop", "Laptop: warm-up and timed moves", lap_top("LaptopSessionDone.dc.html", "End workout"),
    TWO(COL(MEDIA("Animation of the move", 380, 22), gap=12),
        COL(COL(LABEL("Warm-up · move 1 of 3"), H1("March in place", 32), gap=4),
            RING("0:32", "of 0:45", 220, "32 seconds left"),
            GRID(B("Pause"), A("Skip the warm-up", "LaptopWorkout.dc.html", "secondary", 48)),
            A("Next move", "LaptopWorkout.dc.html", extra="; height: 56px"),
            CARD(LABEL("Next"), H2("Arm swings · 0:30", 17), fill=True, pad=16, gap=4),
            NOTE("Timed moves count down on their own, like a 30-second plank. The cool-down at the end works the same way.", 14), gap=16),
        lw="1 1 440px", rw="1 1 360px"),
    right=LABEL("Full body A · warm-up"), maxw=1120)

lap_dialog("LaptopSomethingHurts", "Something hurts on a laptop", "Laptop: workout, something hurts",
    '<div style="font-size: 15px; color: #FFFFFF">Workout · Sit to stand · set 2 of 2</div>', COL(
    H2("Where does it hurt?", 22),
    GRID(*[OPT(a, "lhurt", a == "Knees", 48, 14, True, "checkbox") for a in
           ["Neck", "Shoulders", "Chest", "Back", "Arms, elbows", "Wrists", "Hips", "Knees", "Ankles"]], cols=3, gap=8),
    P("We'll skip today's other exercises that use your knees.", 15),
    ROW(A("Skip those exercises", "LaptopWorkout.dc.html", extra="; flex-grow: 1"), A("End today's workout", "LaptopSessionDone.dc.html", "secondary", 52), gap=12),
    BANNER("Sharp pain, chest pain or dizziness? Stop now and get medical help.", 14), gap=14), maxw=560)

lap_focus("LaptopWeekResult", "Next week on a laptop", "Laptop: weekly review result", lap_top("LaptopToday.dc.html"), COL(
    H1("Your next week", 32),
    TWO(COL(CARD(LABEL("Level"), H2("Gentle, the same as this week", 19),
                 P("Next week stays the same. The week after: 2 more reps or 10 more seconds on each set.", 15), pad=20, gap=8),
            NOTE("+5 points for doing your review.", 14), gap=14),
        COL(CARD(ONLYIF("When sleep was poor on 4 of the last 7 check-ins"),
                 P("No step-up this week: sleep affects how you recover. Want a lighter week?", 15),
                 ROW(B("Lighter week"), B("Keep my plan")), fill=True, pad=18, gap=10),
            PANEL("Lesson: Recovery", "LaptopLesson.dc.html", "Sleep and recovery tips"), gap=14)),
    gap=24), foot=A("Done", "LaptopToday.dc.html", extra="; padding: 0 40px"), right=LABEL("Weekly review"))

# ===================== Lessons =====================
outline = COL(LABEL("2. Your body and safety"),
              BOX(LROW("Sore muscles or pain?", "Reading now"), LROW("When to stop", None, "LaptopLesson.dc.html"),
                  LROW("Recovery", None, "LaptopLesson.dc.html"), LROW("Sitting less", None, "LaptopLesson.dc.html", last=True)), gap=10)
lap_nav("LaptopLesson", "Lesson on a laptop", "Laptop: lesson page", "lessons", COL(
    BACKLINK("Back to lessons", "LaptopLessons.dc.html"),
    TWO(COL(COL(LABEL("Your body and safety · lesson 1 of 4"), H1("Sore muscles or pain?", 30), NOTE("About 3 minutes", 14), gap=6),
            MEDIA("Illustration for the lesson", 260),
            P("[Lesson text from the other chat. Short paragraphs, plain words, one idea each.]", 16),
            P("[Second paragraph.]", 16),
            CARD(H2("Key points", 17), BULLETS(["[Point 1]", "[Point 2]", "[Point 3]"]), fill=True, pad=20, gap=10),
            A("Take the 3-question quiz", "LaptopQuiz.dc.html", extra="; align-self: flex-start; padding: 0 32px"), gap=18),
        COL(outline, NOTE("Related exercises: Calf raise, Sit to stand", 14), gap=16), lw="1 1 520px", rw="1 1 260px"), gap=20))

lap_nav("LaptopQuizResult", "Quiz result on a laptop", "Laptop: quiz result", "lessons", COL(
    BACKLINK("Back to lessons", "LaptopLessons.dc.html"), H1("Quiz done", 30),
    TWO(COL(STAT("2 of 3 right", "Sore muscles or pain?", 28),
            BOX(LROW("Question 1", "Right", None, svg("check", 18, 2)), LROW("Question 2", "Right", None, svg("check", 18, 2)),
                LROW("Question 3", "Why: a sharp pain that gets worse is a sign to stop, not soreness.", None, svg("x", 18, 2), last=True)), gap=16),
        COL(NOTE("+3 points for reading. Get all 3 right, even on a retry, for 5 more.", 14),
            A("Next lesson: When to stop", "LaptopLesson.dc.html"), A("Try question 3 again", "LaptopQuiz.dc.html", "secondary", 48), gap=12),
        lw="1 1 460px", rw="1 1 280px"), gap=20))

# ===================== Me =====================
lap_nav("LaptopWhatChanged", "What changed on a laptop", "Laptop: after an edit, what changed", "me", COL(
    BACKLINK("Back to profile", "LaptopProfile.dc.html"), H1("What changed in your plan", 30),
    P("You changed where you train: indoors with room.", 16, "#5C5C58"),
    TWO(BOX(LROW("Added", "Step touch on Friday, now that you have room"), LROW("Swapped", "Seated march → March in place"),
            LROW("Kept", "Your level (Gentle) and your progress (step 1)", last=True)),
        COL(NOTE("Your level only changes at the weekly review.", 14), A("See my plan", "LaptopPlan.dc.html"),
            A("Back to profile", "LaptopProfile.dc.html", "secondary", 48), gap=12), lw="1 1 460px", rw="1 1 260px"), gap=20))

lap_nav("LaptopAccount", "Account on a laptop", "Laptop: Me, account", "me", COL(
    BACKLINK("Back to profile", "LaptopProfile.dc.html"), H1("Account", 30),
    TWO(BOX(LROW("Email", "you@example.com · verified"), LROW("Signed in with", "Email and password"),
            LROW("Change password", None, "LaptopForgotPassword.dc.html"),
            LROW("Backup email", "Not set. Add one so you can always get back in", "LaptopRecoverAccount.dc.html"),
            LROW("Devices", "This laptop (Chrome) · Phone", last=True)),
        COL(A("Sign out", "LaptopOnboarding.dc.html", "secondary", 48), A("Sign out on all devices", "LaptopOnboarding.dc.html", "text", extra="; justify-content: flex-start"),
            NOTE("Your plan stays safe in your account when you sign out.", 14),
            CARD(ONLYIF("Staff only"), A("Open the admin site", "AdminOverview.dc.html", "secondary", 48), NOTE("Needs your authenticator code."), fill=True, pad=16, gap=8), gap=12),
        lw="1 1 460px", rw="1 1 280px"), gap=20))

lap_nav("LaptopPrivacy", "Privacy on a laptop", "Laptop: Me, privacy", "me", COL(
    BACKLINK("Back to profile", "LaptopProfile.dc.html"), H1("Privacy", 30),
    TWO(COL(CARD(H2("What we store", 17),
                 BULLETS(["Your answers (health answers only if you allow it)", "Your plan, check-ins and workouts", "Your points, if you join the leaderboard"]),
                 P("Never: health answers shown to staff, or your data sold.", 14, "#5C5C58"), pad=20, gap=10),
            BOX(SWITCH("Save health answers to my account", True, "Off: they're deleted from our server"),
                SWITCH("Show me on the leaderboard", True, "Nickname, state and points only"),
                LROW("Leaderboard location", "Lagos, Nigeria · only for state rankings", "LaptopJoinLeaderboard.dc.html", last=True)), gap=18),
        COL(CARD(H2("Download my data", 16), NOTE("Ready within 24 hours. The link works for 7 days.", 14), B("Request download", extra="; align-self: flex-start"), pad=18, gap=8),
            CARD(H2("Delete my account", 16), NOTE("7 days to change your mind, then everything is erased.", 14),
                 A("Delete my account", "LaptopDeleteAccount.dc.html", "warn", 48, "; align-self: flex-start"), pad=18, gap=8), gap=16),
        lw="1 1 440px", rw="1 1 300px"), gap=20))

lap_dialog("LaptopDeleteAccount", "Delete account on a laptop", "Laptop: privacy, delete account", "", COL(
    H1("Delete your account?", 24),
    P("This erases your account, plan, history and points. You have 7 days to change your mind: just sign in again.", 16),
    FIELD("Type DELETE to confirm", "DELETE", "ldel"),
    A("Want a copy first? Download my data", "LaptopPrivacy.dc.html", "text", extra="; justify-content: flex-start"),
    ROW(A("Keep my account", "LaptopPrivacy.dc.html", "secondary", 48), A("Delete my account", "LaptopOnboarding.dc.html", "primary", 48), gap=12, extra="; justify-content: flex-end"),
    gap=16), maxw=520)

lap_nav("LaptopRemindersSettings", "Reminders on a laptop", "Laptop: Me, reminders", "me", COL(
    BACKLINK("Back to profile", "LaptopProfile.dc.html"), H1("Reminders", 30),
    TWO(BOX(SWITCH("Training-day reminders", True, "Mon, Wed and Fri: follows your plan"), SWITCH("Rest-day walk nudge", False),
            SWITCH("Sunday weekly review", True, last=True)),
        COL(RADIOS("When?", ["Morning", "Afternoon", "Evening"], 0, "lrt", cols=3, size=14),
            SELECT("Remind me at", "lrtime", [("06:30", "6:30"), ("07:00", "7:00"), ("07:30", "7:30"), ("08:00", "8:00")], "07:00"),
            B("Add to my calendar", extra="; align-self: flex-start"),
            NOTE("Laptop reminders need the app installed (Install app, in the menu).", 14), gap=14), lw="1 1 400px", rw="1 1 320px"), gap=20))

lap_nav("LaptopHistory", "History on a laptop", "Laptop: Me, history", "me", COL(
    BACKLINK("Back to profile", "LaptopProfile.dc.html"), H1("History", 30),
    GRID(STAT("1 of 3", "sessions this week"), STAT("37", "points this week"), STAT("2", "check-ins"), STAT("1", "lesson and quiz"), minw=160),
    TABLE(["Day", "What", "Details", "Points"], [
        ["Mon", "Full body A", "19 min · 3 swapped (sore arms)", "+22"], ["Tue", "Walk", "20 min", "+3"],
        ["Tue", "Lesson: How your plan was built", "Quiz 3 of 3", "+8"], ["Mon, Tue", "Check-ins", "2", "+4"]]),
    NOTE("Older weeks load as you scroll. Download everything in Privacy.", 14), gap=20))

lap_nav("LaptopLeaderboardState", "State leaderboard on a laptop", "Laptop: leaderboard, my state (Everyone works the same way)", "me", COL(
    BACKLINK("Back to Today", "LaptopToday.dc.html"),
    ROW(H1("Leaderboard", 30), ROW(CHIP("This week", True), CHIP("This month"), gap=8), extra="; justify-content: space-between"),
    COL(SEG([("My group", "LaptopLeaderboard.dc.html", False), ("Lagos", None, True), ("Everyone", None, False)], 15), extra="; max-width: 520px"),
    TWO(COL(BOARD_ROW(1, "Tunde_runs", 114), BOARD_ROW(2, "Kemi", 110), BOARD_ROW(3, "Dayo", 108), BOARD_ROW(4, "Funmi", 106),
            BOARD_ROW(5, "Chidi", 104), BOARD_ROW(6, "Lola", 102), gap=0),
        COL(CARD(LABEL("Your rank in Lagos"), H2("212th of 1,840 · 37 points", 19), fill=True, pad=18, gap=6),
            NOTE("Top 50 shown. Everyone works the same way, across all states and countries. Ages 13 to 17 see a teens-only board.", 14), gap=14),
        lw="1 1 420px", rw="1 1 300px"), gap=18))

lap_nav("LaptopLeaderboard", "Leaderboard on a laptop", "Laptop: leaderboard, my group", "me", COL(
    BACKLINK("Back to Today", "LaptopToday.dc.html"),
    H1("Leaderboard", 30),
    COL(SEG([("My group", None, True), ("Lagos", "LaptopLeaderboardState.dc.html", False), ("Everyone", "LaptopLeaderboardState.dc.html", False)], 15), extra="; max-width: 520px"),
    NOTE("Your group: 23 people · resets Monday at midnight", 14),
    TWO(COL(BOARD_ROW(1, "Tunde_runs", 62), BOARD_ROW(2, "Chi", 55), BOARD_ROW(3, "Bisi", 41), BOARD_ROW(4, "You (Ada)", 37, True),
            BOARD_ROW(5, "Kemi", 30), BOARD_ROW(6, "Ife", 26), BOARD_ROW(7, "Musa", 22), gap=0),
        COL(CARD(H2("How points work", 17),
                 BULLETS(["A fully done plan is worth 60 a week, whatever your level", "Check-ins, walks, reviews and lessons add a little",
                          "Nothing for extra sessions or pushing through pain"]), NOTE("[Draft: to agree at our points talk]"), fill=True, pad=20, gap=10),
            NOTE("Right-click a nickname to report it.", 14), A("Leave the leaderboard", "LaptopPrivacy.dc.html", "text", extra="; justify-content: flex-start"), gap=14),
        lw="1 1 420px", rw="1 1 300px"), gap=18))

lap_nav("LaptopJoinLeaderboard", "Join the leaderboard on a laptop", "Laptop: leaderboard, join (opt-in)", "me", COL(
    BACKLINK("Back to profile", "LaptopProfile.dc.html"),
    TWO(COL(ICONDISC("trophy"), H1("Join the leaderboard?", 30),
            P("Compete in a small weekly group, in your state, and with everyone. Every week is a fresh start.", 16),
            BULLETS(["Others see: your nickname, initials, state and points", "Never shown: your level, plan, health answers or photo",
                     "Ages 13 to 17 are only ranked with other teens"], icon="check"), gap=16),
        COL(FIELD("Nickname", "Ada", "ljn", hint="Nicknames are checked, and anyone can report a rude one."),
            GRID(SELECT("Where do you live? (optional)", "ljc", [("NG", "Nigeria"), ("GH", "Ghana"), ("GB", "United Kingdom"), ("US", "United States"), ("other", "Another country")], "NG"),
                 SELECT("Your state", "ljs", [(s, s) for s in STATES], "Lagos"), cols=2, gap=12),
            NOTE("Used only for state rankings. Change or remove it any time in Privacy.", 14),
            A("Join", "LaptopLeaderboard.dc.html"), A("Not now", "LaptopProfile.dc.html", "text"), NOTE("Needs an account.", 14), gap=14),
        lw="1 1 440px", rw="1 1 300px"), gap=20))

lap_nav("LaptopShortcuts", "Laptop prototype shortcuts", "Prototype only: laptop pages the app opens on its own", None, COL(
    H1("Pages the app opens on its own", 28),
    NOTE("Prototype only. In the real app these appear because of an answer, a date or a check-in.", 14),
    GRID(*[PROTO(t, h) for t, h in [("under 13", "LaptopUnder13.dc.html"), ("pregnancy questions", "LaptopPregnancy.dc.html"),
                                     ("after-birth questions", "LaptopAfterBirth.dc.html"), ("wait for clearance", "LaptopWaitClearance.dc.html"),
                                     ("see a doctor first", "LaptopRedFlag.dc.html"), ("parent or guardian consent", "LaptopParentConsent.dc.html"),
                                     ("monthly check and moved session", "LaptopTodayPrompt.dc.html"), ("no workout today", "LaptopNoWorkoutToday.dc.html"),
                                     ("unwell, rest", "LaptopUnwell.dc.html"), ("rest day", "LaptopRestDay.dc.html"),
                                     ("Sunday weekly review", "LaptopWeeklyReview.dc.html"), ("join the leaderboard", "LaptopJoinLeaderboard.dc.html"),
                                     ("admin site", "AdminOverview.dc.html")]], minw=260, gap=12), gap=18))
