from lib import *

def TOOLBAR(*items):
    return ROW(*items, gap=10)

def SEARCH(ph, fid):
    return (f'<label for="{fid}" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">{ph}</label>'
            f'<input id="{fid}" type="search" placeholder="{ph}" style="flex: 1 1 260px; height: 44px; box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 10px; padding: 0 12px; font-size: 15px; font-family: inherit">')

def LINK(text, href):
    return f'<a href="{href}" style="font-weight: 500">{text}</a>'

def PAGEHEAD(title, sub=None, actions=""):
    s = NOTE(sub, 14) if sub else ""
    return ROW(COL(H1(title, 28), s, gap=4, extra="; flex: 1 1 320px"), actions, gap=12, extra="; justify-content: space-between")

def SECTION(title, *inner, href=None, gap=12):
    link = A("Open", href, "secondary", 40, "; font-size: 14px; padding: 0 14px") if href else ""
    return CARD(ROW(H2(title, 16), link, extra="; justify-content: space-between"), *inner, pad=18, gap=gap)

def CHIPS(*items):
    return ROW(*[CHIP(t, i == 0) for i, t in enumerate(items)], gap=8)

def STATUS(name, ok, detail):
    mark = svg("check", 18, 2) if ok else svg("info", 18, 2)
    word = "OK" if ok else "Check"
    return (f'<div style="display: flex; flex-direction: column; gap: 6px; padding: 14px 16px; border: {"1px solid #D6D6D3" if ok else "2px solid #1F1F1F"}; border-radius: 14px">'
            f'<span style="display: flex; align-items: center; justify-content: space-between; font-size: 15px; font-weight: 600">{name}<span style="display: flex; align-items: center; gap: 4px; font-size: 13px">{mark}{word}</span></span>'
            f'<span style="font-size: 13px; color: #5C5C58">{detail}</span></div>')

EX_NOTE = "Example numbers · this week · groups under 10 people are hidden"
PUB, REV, DRAFT, PAUSED = CHIP("Published"), CHIP("In review", True), CHIP("Draft"), CHIP("Paused", True)
EDIT = "AdminExerciseEdit.dc.html"

# ===================== Insights =====================
lap_admin("AdminOverview", "Admin overview", "Admin: overview of everything", "overview", COL(
    PAGEHEAD("Overview", EX_NOTE, CHIPS("This week", "This month", "All time")),
    GRID(KPI("6,910", "Active users", "+4% on last week"), KPI("640", "New sign-ups"), KPI("9,420", "Workouts done"),
         KPI("78%", "Finish onboarding"), KPI("54%", "Back in week 2"), KPI("2", "Safety alerts", "needs a look"), minw=150),
    GRID(SECTION("People", BULLETS(["12,480 accounts · 5,230 guests", "23 teens waiting for a parent", "4 deletion requests"], 14), href="AdminPeople.dc.html"),
         SECTION("Training", BULLETS(["71% of planned sessions done", "17% said \"too easy\" this week", "37 doctor stops"], 14), href="AdminTraining.dc.html"),
         SECTION("Leaderboard", BULLETS(["4,812 members", "Lagos has the most members (1,840)", "2 open reports"], 14), href="AdminLeaderboard.dc.html"),
         SECTION("Library", BULLETS(["58 exercises · 2 in review", "6 missing media", "Most viewed: Sit to stand"], 14), href="AdminExercises.dc.html"),
         SECTION("Lessons", BULLETS(["82% finish a lesson they start", "Hardest: When to stop, question 2 (41%)"], 14), href="AdminLessons.dc.html"),
         SECTION("Feedback and safety", BULLETS(["2 safety alerts", "14 new feedback · 3 bugs"], 14), href="AdminFeedback.dc.html"),
         SECTION("Requests", BULLETS(["1 account recovery", "2 nickname reports", "4 data requests"], 14), href="AdminRequests.dc.html"),
         SECTION("System health", BULLETS(["Everything OK", "Backup 02:00 last night"], 14), href="AdminSystem.dc.html"), minw=260, gap=14),
    gap=20))

lap_admin("AdminPeople", "Admin people", "Admin: people overview and search", "people", COL(
    PAGEHEAD("People", EX_NOTE + " · no health answers on this page"),
    GRID(KPI("12,480", "Accounts"), KPI("5,230", "Guests (no account)"), KPI("640", "New this week"), KPI("6,910", "Active this week"),
         KPI("23", "Teens waiting for a parent"), minw=150),
    TWO(SECTION("Sign-ups", CHARTBOX("Line chart: sign-ups per day, last 30 days", 140),
                BARS([("13 to 17", 14, "14%"), ("18 to 34", 52, "52%"), ("35 to 64", 28, "28%"), ("65 and over", 6, "6%")])),
        SECTION("Where members are", NOTE("From the 82% of leaderboard members who shared a state", 13),
                BARS([("Lagos", 46, "1,840"), ("FCT (Abuja)", 15, "612"), ("Rivers", 10, "388"), ("Oyo", 8, "301"), ("Kano", 6, "244")]),
                A("All 37 states and other countries", "AdminLeaderboard.dc.html", "text", extra="; justify-content: flex-start")),
        lw="1 1 380px", rw="1 1 340px", gap=18),
    SECTION("Find a person", TOOLBAR(SEARCH("Nickname or email", "ps")),
            TABLE(["Nickname", "Email", "Status", "Joined", "Staff"], [
                ["Tunde_runs", "t***@gmail.com", "Active", "14 Oct", "No"], ["Kay", "k***@gmail.com", "Recovery asked", "14 Oct", "No"],
                ["Chi", "c***@yahoo.com", "Deleting (5 days left)", "20 Oct", "No"], ["Ngozi", "n***@gmail.com", "Active", "2 Nov", LINK("Content editor", "AdminTeam.dc.html")]]),
            NOTE("Opening a person shows account details only: status, sign-in method, devices, and buttons to resend a code or suspend. To give someone staff rights, use Team.", 13)),
    gap=18))

lap_admin("AdminTraining", "Admin training", "Admin: training overview", "training", COL(
    PAGEHEAD("Training", EX_NOTE),
    GRID(KPI("9,420", "Sessions done"), KPI("71%", "Planned sessions done"), KPI("63%", "Sessions with a check-in"), KPI("8%", "Went lighter"),
         KPI("37", "Doctor stops"), KPI("210", "Unwell days"), minw=150),
    TWO(COL(SECTION("Plans by level", BARS([("Gentle", 58, "58%"), ("Moderate", 33, "33%"), ("Challenging", 9, "9%")])),
            SECTION("Days a week", BARS([("2 days", 18, "18%"), ("3 days", 46, "46%"), ("4 days", 24, "24%"), ("5 days", 12, "12%")])), gap=14),
        COL(SECTION("Weekly reviews", BARS([("Too hard", 9, "9%"), ("Just right", 74, "74%"), ("Too easy", 17, "17%")]),
                    NOTE("Level changes this week: 412 up, 96 down, 130 held for poor sleep.", 13)),
            SECTION("Most common swaps today", TABLE(["Swap", "Why", "Times"], [
                ["Wall push-up → Wall sit", "Sore arms", "1,204"], ["Reverse lunge → Sit to stand", "Sore knees", "866"],
                ["Plank → Incline plank", "Pain: wrists", "402"]])), gap=14), lw="1 1 340px", rw="1 1 420px", gap=18),
    gap=18))

lb_states = [["Lagos", "Tunde_runs", "114", "1,840"], ["FCT (Abuja)", "Amaka_A", "114", "612"], ["Rivers", "Ebi", "112", "388"],
             ["Oyo", "Seyi.fit", "110", "301"], ["Kano", "Musa", "108", "244"], ["Kaduna", "Hauwa", "106", "190"],
             ["Enugu", "Obinna", "104", "176"], ["Ogun", "Bisi", "104", "170"]]
lap_admin("AdminLeaderboard", "Admin leaderboard", "Admin: leaderboard overview (states, Nigeria, world)", "leaderboard", COL(
    PAGEHEAD("Leaderboard", "Example numbers · ties go to whoever got there first", ROW(CHIPS("This week", "This month", "All time"), CHIPS("Adults", "Teens"), gap=16)),
    GRID(KPI("4,812", "Members", "39% of active users"), KPI("3,950", "Shared a state"), KPI("14", "Countries"), KPI("2", "Open reports"), minw=150),
    TWO(SECTION("Leader of each state", TABLE(["State", "Leader", "Points", "Members"], lb_states),
                NOTE("All 36 states and the FCT. Sorted by members. Click a state to see its top 50.", 13)),
        COL(SECTION("Top 5 in Nigeria", TABLE(["#", "Nickname", "State", "Points"], [
                ["1", "Tunde_runs", "Lagos", "114"], ["2", "Amaka_A", "FCT", "114"], ["3", "Ebi", "Rivers", "112"], ["4", "Seyi.fit", "Oyo", "110"], ["5", "Kemi", "Lagos", "110"]])),
            SECTION("Top 5 worldwide", TABLE(["#", "Nickname", "Country", "Points"], [
                ["1", "Tunde_runs", "Nigeria", "114"], ["2", "Amaka_A", "Nigeria", "114"], ["3", "Kofi", "Ghana", "112"], ["4", "Ebi", "Nigeria", "112"], ["5", "Jo_uk", "United Kingdom", "110"]])),
            A("Open reports (2)", "AdminRequests.dc.html", "secondary", 44), gap=14), lw="1 1 420px", rw="1 1 360px", gap=18),
    gap=18))

# ===================== Content =====================
lap_admin("AdminExercises", "Admin exercises", "Admin: exercise library", "exercises", COL(
    PAGEHEAD("Exercises", "58 exercises · 55 published · 2 in review · 1 draft", A("New exercise", EDIT, extra="; height: 44px")),
    GRID(KPI("Sit to stand", "Most viewed"), KPI("Reverse lunge", "Most \"Something hurts\"", "knees · see Feedback and safety"),
         KPI("6", "Missing media"), KPI("0", "Paused"), minw=180),
    TOOLBAR(SEARCH("Search exercises", "as"),
            SELECT("Status", "ast", [("all", "All"), ("draft", "Draft"), ("review", "In review"), ("pub", "Published"), ("paused", "Paused"), ("ret", "Retired")], "all"),
            SELECT("Group", "agr", [("all", "All groups"), ("push", "Push"), ("pull", "Pull"), ("squat", "Squat"), ("core", "Core"), ("balance", "Balance")], "all")),
    TABLE(["Name", "Group", "Level", "Status", "Version", "Updated"], [
        [LINK("Incline push-up", EDIT), "Push", "Beginner", PUB, "v3", "5 Nov"],
        [LINK("Standing Y-T-W raise", EDIT), "Pull", "Beginner", REV, "v2", "Today"],
        [LINK("Step-up", EDIT), "Lunge", "Beginner", DRAFT, "v1", "Today"],
        [LINK("Reverse lunge", EDIT), "Lunge", "Beginner", PUB, "v2", "4 Nov"],
        [LINK("Wall sit", EDIT), "Squat", "Beginner", PUB, "v2", "6 Nov"],
        [LINK("Bird dog", EDIT), "Core", "Beginner", PUB, "v1", "2 Nov"]]),
    NOTE("Paused exercises leave sessions straight away until a reviewer checks them. Retired ones never go into new plans.", 14), gap=18))

TAGS = GRID(
    SELECT("Category", "tc", [("strength", "Strength"), ("cardio", "Cardio"), ("mobility", "Mobility"), ("balance", "Balance")], "strength"),
    SELECT("Group", "tg", [("push", "Push"), ("pull", "Pull"), ("squat", "Squat")], "push"),
    SELECT("Level", "tl", [("beginner", "Beginner"), ("intermediate", "Intermediate")], "beginner"),
    SELECT("Position", "tp", [("standing", "Standing"), ("seated", "Seated"), ("on_back", "On back"), ("face_down", "Face down"), ("hands_knees", "Hands and knees")], "standing"),
    SELECT("Impact", "ti", [("none", "None"), ("low", "Low"), ("high", "High")], "none"),
    SELECT("Noise", "tn", [("quiet", "Quiet"), ("some", "Some noise")], "quiet"),
    SELECT("Space", "ts", [("small", "Small"), ("room", "Needs room"), ("outdoor", "Outdoor")], "small"),
    SELECT("Balance", "tb", [("none", "None"), ("low", "Low"), ("medium", "Medium"), ("high", "High")], "none"),
    SELECT("Family and rank", "tf", [("push-up-2", "Push-up · rank 2"), ("push-up-1", "Push-up · rank 1")], "push-up-2"), minw=170, gap=12)

lap_admin("AdminExerciseEdit", "Admin exercise editor", "Admin: exercise editor", "exercises", COL(
    A("Back to exercises", "AdminExercises.dc.html", "text", extra="; justify-content: flex-start"),
    PAGEHEAD("Incline push-up", "incline-push-up · v4 draft (v3 is live) · English", ROW(DRAFT, A("Preview", "LaptopExercise.dc.html", "secondary", 44))),
    TWO(COL(H2("Tags"), TAGS,
            CHECKS("Muscles: main", ["Chest", "Shoulders", "Triceps", "Core"], {0}, "mm", cols=4, size=14, minh=44),
            CHECKS("Helpers (heavy)", ["Chest", "Shoulders", "Triceps", "Core"], {2}, "mh", cols=4, size=14, minh=44),
            CHECKS("Equipment", ["None", "Wall", "Chair", "Table or counter", "Backpack", "Bottles"], {3}, "me", cols=3, size=14, minh=44),
            CHECKS("Flags", ["Floor work", "Head below hips", "Needs support for balance"], set(), "mf", cols=3, size=14, minh=44), gap=16),
        COL(H2("Write-up"),
            AREA("About", "2 to 3 sentences", "wa", 3), AREA("How to do it", "One step per line", "ws", 4),
            BOX(LROW("Breathing", "Empty", EDIT), LROW("Common mistakes", "3 lines", EDIT), LROW("Easier and harder", "Linked: Wall push-up, Knee push-up", EDIT),
                LROW("Support or seated", "Empty", EDIT), LROW("Safety notes", "2 lines", EDIT), LROW("Tips", "Empty", EDIT, last=True)),
            CARD(H2("Media", 16), MEDIA("Drop an image or a short video (under 2 MB), or pick from Media", 100, 12),
                 A("Pick from the media library", "AdminMedia.dc.html", "text", extra="; justify-content: flex-start"), pad=16, gap=8), gap=14),
        lw="1 1 460px", rw="1 1 380px", gap=28),
    CARD(H2("Checks before publishing", 16),
         BULLETS(["Every tag filled in", "Family ranks in order", "No gaps for the 10 test user types (as library_tools.py check)"], 14, icon="check"),
         NOTE("Runs again when you submit."), fill=True, pad=16, gap=8),
    ROW(B("Save draft"), B("Submit for review", "primary", 48),
        NOTE("Editors can't publish their own edits. Reviewers also see Publish and Pause here.", 14), gap=12), gap=20))

def TILE(name, meta, warn=None):
    w = f'<span style="font-size: 12px; font-weight: 600">{warn}</span>' if warn else ""
    return (f'<div style="display: flex; flex-direction: column; gap: 6px; padding: 10px; border: 1px solid #D6D6D3; border-radius: 14px">'
            f'{MEDIA("", 96, 10)}<span style="font-size: 14px; font-weight: 500">{name}</span><span style="font-size: 12px; color: #5C5C58">{meta}</span>{w}</div>')

lap_admin("AdminMedia", "Admin media", "Admin: media library", "media", COL(
    PAGEHEAD("Media", "142 files · 1.2 GB of 10 GB", B("Upload", "primary", 44)),
    TOOLBAR(SEARCH("Search media", "ms"), CHIPS("All", "Images", "Videos", "Missing alt text (6)", "Not used (4)")),
    GRID(TILE("incline-push-up.mp4", "Video · 1.4 MB · used in 1 exercise"), TILE("sit-to-stand.mp4", "Video · 1.1 MB · used in 2"),
         TILE("wall-sit.jpg", "Image · 180 KB · used in 1", "Missing alt text"), TILE("lesson-soreness.png", "Image · 220 KB · used in 1 lesson"),
         TILE("bird-dog.mp4", "Video · 1.7 MB · used in 1"), TILE("old-plank.jpg", "Image · 160 KB · not used"),
         TILE("step-up.mp4", "Video · 1.9 MB · used in 1"), TILE("walk.png", "Image · 140 KB · used in 2 lessons"), minw=170, gap=12),
    NOTE("Videos: 10 to 20 seconds, no sound, under 2 MB, because data costs users money. Every image needs alt text for screen readers.", 14), gap=18))

lap_admin("AdminLessons", "Admin lessons", "Admin: lessons and quizzes overview", "lessons", COL(
    PAGEHEAD("Lessons and quizzes", EX_NOTE, A("New lesson", "AdminLessonEdit.dc.html", extra="; height: 44px")),
    GRID(KPI("25", "Lessons"), KPI("3,140", "Readers this week"), KPI("82%", "Finish what they start"), KPI("67%", "Quizzes passed first try"), minw=150),
    BANNER("When to stop, question 2: only 41% get it right first time. It may be worded confusingly.", 14),
    TABLE(["Lesson", "Module", "Readers", "Finished", "Passed first try", "Status"], [
        [LINK("How your plan was built", "AdminLessonEdit.dc.html"), "1", "2,310", "91%", "84%", PUB],
        [LINK("Sore muscles or pain?", "AdminLessonEdit.dc.html"), "2", "1,204", "86%", "72%", REV],
        [LINK("When to stop", "AdminLessonEdit.dc.html"), "2", "988", "80%", "41%", PUB],
        [LINK("Recovery", "AdminLessonEdit.dc.html"), "2", "760", "84%", "70%", PUB],
        [LINK("Training from 65", "AdminLessonEdit.dc.html"), "6", "fewer than 10", "-", "-", PUB]]),
    gap=18))

Q = lambda n, prompt, opts, right, why, open_=True: CARD(
    H2(f"Question {n}", 16), FIELD("Question", prompt, f"q{n}"),
    RADIOS("Answers (tick the right one)", opts, right, f"qa{n}", cols=1, size=14, minh=44, legend_size=14),
    FIELD("Why (shown after answering)", why, f"qw{n}"), pad=16, gap=10) if open_ else LROW(f"Question {n}", prompt, "AdminLessonEdit.dc.html")

lap_admin("AdminLessonEdit", "Admin lesson editor", "Admin: lesson and quiz editor", "lessons", COL(
    A("Back to lessons", "AdminLessons.dc.html", "text", extra="; justify-content: flex-start"),
    PAGEHEAD("Sore muscles or pain?", "Lesson L05 · module 2 · v2 in review · English", ROW(REV, A("Preview", "LaptopLesson.dc.html", "secondary", 44))),
    TWO(COL(GRID(SELECT("Module", "lm", [("2", "2. Your body and safety")], "2"), SELECT("Position", "lp", [("1", "1 of 4"), ("2", "2 of 4")], "1"), cols=2, gap=12),
            FIELD("Title", "Sore muscles or pain?", "lt"),
            AREA("Lesson text (Markdown)", "[Text from the other chat]", "lb", 10), gap=14),
        COL(Q(1, "Your arms are sore and today is leg day. What happens?",
              ["Today's workout is cancelled", "Leg day goes ahead; only exercises that use your arms change", "You train your arms anyway"], 1,
              "The check-in only changes exercises that load the sore area."),
            BOX(Q(2, "Which is soreness, not pain?", [], 0, "", False), Q(3, "When should you stop?", [], 0, "", False)), gap=14),
        lw="1 1 440px", rw="1 1 400px", gap=28),
    ROW(B("Save draft"), B("Approve and publish", "primary", 48), NOTE("Shown to reviewers only. Ngozi wrote this version.", 14), gap=12), gap=20))

# ===================== Community =====================
def ALERT(title, detail, usual):
    return CARD(ROW(H2(title, 16), CHIP("New", True), extra="; justify-content: space-between"), P(detail, 14), NOTE(usual, 13),
                ROW(A("Open the exercise", EDIT, "secondary", 44), B("Pause until checked"), B("Mark as checked", "text"), gap=8), pad=16, gap=8)

lap_admin("AdminFeedback", "Admin feedback and safety", "Admin: feedback and safety inbox", "feedback", COL(
    PAGEHEAD("Feedback and safety"),
    CHIPS("Safety alerts (2)", "Feedback (14)", "Bugs (3)"),
    TWO(COL(ALERT("Reverse lunge · knees", "\"Something hurts\" tapped 11 times this week.", "Usually 1 to 2 a week. Pausing takes it out of sessions until a reviewer checks it."),
            ALERT("Pike push-up · wrists", "\"Something hurts\" tapped 6 times this week.", "Usually about 1 a week."), gap=14),
        SECTION("Latest feedback", BOX(LROW("★★★★★ \"The rest timer is perfect\"", "App 1.0.2 · phone · Lagos"),
                                       LROW("★★☆☆☆ \"Videos use too much data\"", "App 1.0.2 · phone · Kano", right=CHIP("Bug?")),
                                       LROW("★★★★☆ \"Please add Yoruba\"", "App 1.0.1 · laptop", right=CHIP("Idea"), last=True)),
                NOTE("Replies go by email only if the person ticked \"You can reply to me\".", 13)),
        lw="1 1 420px", rw="1 1 360px", gap=18),
    gap=18))

lap_admin("AdminAnnouncements", "Admin announcements", "Admin: announcements", "announcements", COL(
    PAGEHEAD("Announcements"),
    TWO(SECTION("New announcement",
                FIELD("Title", "New: Yoruba lessons are here", "at"), AREA("Message", "Short and friendly. One idea.", "am", 3),
                RADIOS("Who gets it?", ["Everyone", "One state", "One level", "Adults only"], 1, "aa", cols=2, size=14, minh=44),
                SELECT("State", "ast2", [(s, s) for s in STATES], "Lagos"),
                RADIOS("How?", ["In-app card only", "Card and notification"], 0, "ach", cols=2, size=14, minh=44),
                RADIOS("When?", ["Now", "Schedule"], 0, "aw", cols=2, size=14, minh=44),
                ROW(B("Preview"), B("Send", "primary", 48)),
                NOTE("Notifications only reach people who allowed them. Announcements can never be aimed using health answers.", 13)),
        COL(SECTION("Preview", CARD(LABEL("From the Workout App team"), H2("New: Yoruba lessons are here", 16), P("[Message]", 14), fill=True, pad=14, gap=6)),
            SECTION("Sent before", TABLE(["Title", "To", "Sent", "Seen"], [["Welcome to week 2", "Everyone", "2 Nov", "61%"], ["Lagos meet-up walk", "Lagos", "5 Nov", "48%"]])), gap=14),
        lw="1 1 420px", rw="1 1 340px", gap=18),
    gap=18))

lap_admin("AdminRequests", "Admin requests", "Admin: recovery, reports and data requests", "requests", COL(
    PAGEHEAD("Requests"),
    CHIPS("Account recovery (1)", "Nickname reports (2)", "Data requests (4)"),
    TWO(CARD(H2("Account recovery", 17),
             BOX(LROW("Old email", "k***@gmail.com"), LROW("New email", "kay.new@example.com"), LROW("Nickname", "Kay"),
                 LROW("Says they joined", "October 2026"), LROW("Says their last workout was", "Last Friday", last=True)),
             CARD(H2("What the account shows", 15),
                  BULLETS(["Nickname matches", "Joined 14 Oct 2026: matches", "Last workout Fri 6 Nov: matches"], 14, icon="check"), fill=True, pad=14, gap=6),
             ROW(B("Approve and move to new email", "primary", 44), B("Ask for more"), B("Reject")),
             NOTE("Approving emails both addresses and signs out every device.", 13), pad=18, gap=12),
        COL(CARD(H2("Reported nickname", 17), P("\"[nickname]\" · 3 reports · reason: rude", 14),
                 ROW(B("Reset nickname"), B("Hide from leaderboard"), B("Dismiss", "text")),
                 NOTE("The person is told their nickname was reset, not who reported it.", 13), pad=18, gap=10),
            CARD(H2("Data requests", 17), NOTE("3 downloads made automatically · 1 deletion in its 7-day wait", 13),
                 NOTE("Shown so Support can answer questions. Nothing here needs a click unless something fails.", 13), pad=18, gap=8), gap=14),
        lw="1 1 440px", rw="1 1 320px", gap=24), gap=18))

# ===================== Admin =====================
staff_rows = [
    ["<strong>You</strong>", CHIP("Super admin", True), "On", "Now", ""],
    ["<em>Backup super admin</em>", "Not set yet", "", "", LINK("Add one", "AdminTeam.dc.html")],
    ["Ngozi", CHIP("Content editor"), "On", "Today", LINK("See what she sees", "AdminEditorView.dc.html")],
    ["Dr. Ade", CHIP("Content reviewer"), "On", "Yesterday", LINK("Change roles", "AdminTeam.dc.html")],
    ["Bola", CHIP("Support"), "On", "Today", LINK("Change roles", "AdminTeam.dc.html")],
    ["Sani", CHIP("Moderator"), "On", "6 Nov", LINK("Change roles", "AdminTeam.dc.html")],
    ["Kemi", CHIP("Communications") + " " + CHIP("Viewer"), "On", "5 Nov", LINK("Change roles", "AdminTeam.dc.html")]]
lap_admin("AdminTeam", "Admin team", "Admin: team (staff and their roles)", "team", COL(
    PAGEHEAD("Team", "6 staff · everyone uses 2-step sign-in"),
    BANNER("Add a backup super admin you trust, so you can never be locked out. The last super admin can't be removed.", 14),
    TWO(SECTION("Staff", TABLE(["Name", "Roles", "2-step", "Last active", ""], staff_rows),
                NOTE("\"See what she sees\" opens the admin site exactly as that person sees it, so you can check their rights.", 13)),
        SECTION("Invite someone",
                FIELD("Their email", "name@example.com", "ie", "email"),
                CHECKS("Roles", ["Admin", "Content editor", "Content reviewer", "Moderator", "Support", "Communications", "Viewer", "Lagos community lead"], {1}, "ir", cols=2, size=14, minh=44),
                NOTE("They get an email, then set a password and 2-step sign-in. Only a super admin can give Admin or Super admin.", 13),
                B("Send invite", "primary", 48)),
        lw="1 1 460px", rw="1 1 320px", gap=18),
    gap=18))

Y, N_ = svg("check", 18, 2), '<span style="color: #8A8A86">·</span>'
cols = ["Super admin", "Admin", "Editor", "Reviewer", "Moderator", "Support", "Comms", "Viewer", "Trainer (2.0)"]
def r(label, *marks):
    return [label] + [Y if m == "y" else N_ for m in marks]
perm_rows = [
    r("See dashboards", "y", "y", "n", "n", "n", "n", "n", "y", "n"),
    r("Write and edit content, upload media", "y", "y", "y", "y", "n", "n", "n", "n", "n"),
    r("Publish content", "y", "y", "n", "y", "n", "n", "n", "n", "n"),
    r("Pause an exercise", "y", "y", "n", "y", "n", "n", "n", "n", "n"),
    r("See accounts (never health answers)", "y", "y", "n", "n", "n", "y", "n", "n", "n"),
    r("Recovery and data requests", "y", "y", "n", "n", "n", "y", "n", "n", "n"),
    r("Suspend accounts", "y", "y", "n", "n", "n", "n", "n", "n", "n"),
    r("See and moderate the leaderboard", "y", "y", "n", "n", "y", "n", "n", "n", "n"),
    r("Feedback and safety inbox", "y", "y", "n", "y", "n", "y", "n", "n", "n"),
    r("Send announcements", "y", "y", "n", "n", "n", "n", "y", "n", "n"),
    r("Invite staff, grant roles (not admin)", "y", "y", "n", "n", "n", "n", "n", "n", "n"),
    r("Grant admin or super admin, create roles", "y", "n", "n", "n", "n", "n", "n", "n", "n"),
    r("Settings, switches, legal texts", "y", "n", "n", "n", "n", "n", "n", "n", "n"),
    r("System health, audit log", "y", "y", "n", "n", "n", "n", "n", "n", "n"),
    r("Assign plans to clients (2.0)", "n", "n", "n", "n", "n", "n", "n", "n", "y")]
lap_admin("AdminRoles", "Admin roles", "Admin: roles and permissions", "roles", COL(
    PAGEHEAD("Roles", "What each role can do. A person can hold several roles.", A("Create a custom role", "AdminRoleEdit.dc.html", extra="; height: 44px")),
    TABLE(["Permission"] + cols, perm_rows, 13),
    SECTION("Custom roles", BOX(LROW("Lagos community lead", "Viewer + Communications · 1 person", "AdminRoleEdit.dc.html", last=True))),
    BANNER("No role can read health answers, not even super admin.", 14), gap=18))

def PERMS(group, items):
    return CHECKS(group, [t for t, _ in items], {i for i, (_, on) in enumerate(items) if on}, "p" + group[:3].lower(), cols=2, size=14, minh=44)

lap_admin("AdminRoleEdit", "Admin role editor", "Admin: create or edit a custom role", "roles", COL(
    A("Back to roles", "AdminRoles.dc.html", "text", extra="; justify-content: flex-start"),
    PAGEHEAD("Lagos community lead", "Custom role · 1 person has it"),
    TWO(COL(FIELD("Role name", "Lagos community lead", "rn"), FIELD("What it's for", "Runs walks and news for Lagos members", "rd"),
            PERMS("Insights", [("See dashboards", True)]),
            PERMS("Content", [("Write and edit content", False), ("Publish content", False), ("Upload media", False)]),
            PERMS("Community", [("Send announcements", True), ("Feedback and safety inbox", False)]),
            PERMS("People", [("See accounts", False), ("Recovery and data requests", False)]),
            NOTE("Team and Settings permissions can only be given by a super admin. 2.0: limit a role to one state.", 13), gap=14),
        SECTION("People with this role will see", BULLETS(["Overview", "People, Training and Leaderboard dashboards", "Announcements", "My admin profile"], 14, icon="check"),
                A("Preview the menu as this role", "AdminEditorView.dc.html", "secondary", 44)), lw="1 1 440px", rw="1 1 300px", gap=18),
    ROW(B("Save role", "primary", 48), A("Cancel", "AdminRoles.dc.html", "secondary", 48), gap=10), gap=18))

pts = [["Finish a planned session", "60 ÷ days a week", "each session once"], ["Every planned session done", "10", "once a week"],
       ["Daily check-in", "2", "6 a week"], ["Walk or movement break", "3", "9 a week"], ["Weekly review", "5", "once a week"],
       ["Read a lesson", "3", "3 lessons a week"], ["Pass a quiz", "5", "first time"]]
lap_admin("AdminSettings", "Admin settings", "Admin: settings and switches", "settings", COL(
    PAGEHEAD("Settings", "Super admin only · every change is logged"),
    TWO(COL(SECTION("Points", TABLE(["Action", "Points", "Limit"], pts, 13),
                    NOTE("Draft until our points talk · version 1 · changes start next Monday", 13), B("Edit points", extra="; align-self: flex-start")),
            SECTION("Terms and privacy notice", BOX(LROW("Terms", "Version 1 · published 7 Nov 2026", "AdminSettings.dc.html"),
                                                     LROW("Privacy notice", "Version 1 · published 7 Nov 2026", "AdminSettings.dc.html", last=True)),
                    NOTE("Publishing a new version asks everyone to agree again the next time they open the app.", 13)), gap=14),
        COL(SECTION("Switches", BOX(SWITCH("Leaderboard", True), SWITCH("State and everyone rankings", True), SWITCH("Sign in with Google", True),
                                    SWITCH("New sign-ups", True), SWITCH("Announcements by notification", True), SWITCH("Maintenance message", False, last=True))),
            SECTION("App", FIELD("Minimum app version", "1.0.0", "mv", hint="Older versions are asked to update."),
                    FIELD("Maintenance message", "We're updating the app. Back soon.", "mm2")), gap=14),
        lw="1 1 420px", rw="1 1 340px", gap=18),
    gap=18))

lap_admin("AdminSystem", "Admin system health", "Admin: system health", "system", COL(
    PAGEHEAD("System health", "Checked every minute · example numbers"),
    GRID(STATUS("Server", True, "Answering in 120 ms"), STATUS("Database", True, "38% of storage used"), STATUS("Sync", True, "0.4% of syncs failed (24 h)"),
         STATUS("Email", False, "98.7% delivered · 3 bounced"), STATUS("Notifications", True, "2% of subscriptions expired"),
         STATUS("Media storage", True, "1.2 GB of 10 GB"), STATUS("Backups", True, "Last night 02:00 · restore test 1 Nov"),
         STATUS("App versions", True, "1.0.2: 91% · 1.0.1: 9%"), minw=200, gap=12),
    SECTION("Recent errors", TABLE(["When", "Where", "What", "Times"], [
        ["Today 09:41", "Sync", "Device sent an old plan version", "12"], ["Today 08:02", "Email", "Mailbox full (bounce)", "3"],
        ["Yesterday 22:15", "Push", "Subscription expired", "40"]])),
    gap=18))

lap_admin("AdminAudit", "Admin audit log", "Admin: audit log", "audit", COL(
    PAGEHEAD("Audit log", "Every staff action. Health data is never written here."),
    TOOLBAR(SEARCH("Search by person or item", "au"),
            SELECT("Action", "aa", [("all", "All actions"), ("publish", "Published"), ("role", "Role changes"), ("recovery", "Recovery"), ("mod", "Moderation"), ("settings", "Settings")], "all")),
    TABLE(["When", "Who", "Action", "Item"], [
        ["Today 10:42", "You (super admin)", "Gave the role Content editor", "Ngozi"],
        ["Today 09:15", "Dr. Ade", "Published v3", "Incline push-up"],
        ["Yesterday 18:03", "Ngozi", "Sent for review", "When to stop"],
        ["6 Nov 14:20", "Support: Bola", "Approved recovery", "Account #4812"],
        ["6 Nov 11:02", "Moderator: Sani", "Reset nickname", "Account #3390"],
        ["5 Nov 16:30", "Kemi", "Sent announcement", "Lagos meet-up walk"]]),
    gap=18))

# ===================== Profiles and the editor's view =====================
def PROFILE(name, role_chip, can, cannot, actions, who):
    email = "you@example.com" if who == "super" else "ngozi@example.com"
    return TWO(CARD(ROW(ICONDISC("me", 56), COL(H2(name, 20), NOTE(email, 13), role_chip, gap=4), gap=14),
                    BOX(LROW("2-step sign-in", "On · authenticator app"), LROW("Signed in on", "This laptop (Chrome) · since today"),
                        LROW("Change password", None, "LaptopForgotPassword.dc.html", last=True)), pad=20, gap=14),
               COL(SECTION("What you can do", BULLETS(can, 14, icon="check")),
                   SECTION("What you can't do", BULLETS(cannot, 14, icon="x"), *actions),
                   SECTION("Your recent actions", TABLE(["When", "What"], [["Today 10:42", "Gave Ngozi the role Content editor"] if who == "super" else ["Today 09:10", "Saved a draft: Step-up"],
                                                                         ["Yesterday", "Published Incline push-up v3"] if who == "super" else ["Yesterday", "Sent When to stop for review"]], 13)),
                   gap=14), lw="1 1 320px", rw="1 1 420px", gap=18)

lap_admin("AdminProfile", "Admin profile", "Admin: my admin profile (super admin)", "profile", COL(
    PAGEHEAD("My admin profile"),
    PROFILE("[Your name]", CHIP("Super admin", True),
            ["Everything on the admin site", "Give anyone any role, including admin and super admin", "Create custom roles", "Change settings and switches"],
            ["Read anyone's health answers (no one can)", "Remove the last super admin"], [], "super"),
    gap=18))

lap_admin("AdminEditorView", "Admin as a content editor", "Admin: what a content editor sees (overview)", "overview", COL(
    PAGEHEAD("Hello, Ngozi", "Content editor · your work this week"),
    GRID(KPI("2", "Your drafts"), KPI("1", "Sent back to you"), KPI("1", "Waiting for review"), KPI("5", "Published this month"), minw=150),
    TWO(SECTION("Sent back to you", BOX(LROW("Step-up", "\"Please add a support or seated version.\" · Dr. Ade", EDIT, last=True))),
        SECTION("Your drafts", BOX(LROW("Step-up", "Exercise · saved today", EDIT), LROW("Sitting less", "Lesson · saved yesterday", "AdminLessonEdit.dc.html", last=True))),
        lw="1 1 360px", rw="1 1 360px", gap=18),
    BANNER("This is how the admin site looks with only the Content editor role: just Overview, Exercises, Media, Lessons and the profile. No dashboards, people or settings.", 14),
    gap=18), who="editor")

lap_admin("AdminEditorProfile", "Admin profile for an editor", "Admin: my admin profile (content editor)", "profile", COL(
    PAGEHEAD("My admin profile"),
    PROFILE("Ngozi", CHIP("Content editor"),
            ["Write and edit exercises, lessons and quizzes", "Upload photos and videos", "Send your work for review"],
            ["Publish (a reviewer does that)", "See dashboards, people or the leaderboard", "Change settings or roles"],
            [B("Request more access", extra="; align-self: flex-start"), NOTE("Sends a note to the super admins.", 13)], "editor"),
    gap=18), who="editor")
