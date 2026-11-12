# Flowcharts

Workout App 1.0 · updated 9 Nov 2026 · how people move through the app · drawn from `Questionnaire.md`, `Plan engine.md`, and the updated check-in spec

Twelve flows.
- **Charts 1–12:** current flows. The latest decisions in `Design decisions (7 Nov 2026).md` and `Backend and database.md` supersede any older source wording.
- **9 Nov 2026 merge:** the 8 Nov corrections are in. Details the shorter 8 Nov charts had dropped are back: reminder setup (chart 2), session contents and pain that lasts a week (chart 4), email codes, forgotten passwords and account recovery (chart 9), delete confirmation (chart 10), and the server checks and boards (chart 11). Chart 5 now follows `Decision Model/weekly_progression.py`.
- **Chart 11:** points rules are agreed; server enforcement is required.
- **[OPEN, 9 Nov review]** marks a question still waiting on you; the full list is in `Start here.md`.

Red boxes are stops: no workout, with the library and lessons still open.

The charts are written in Mermaid, which GitHub and most code editors draw automatically. Edit them like text.

## 1. App map (agreed 7 Nov 2026)

```mermaid
flowchart TD
    open(["Open the app"]) --> first{"First time on<br/>this device?"}
    first -->|Yes| welcome{"Welcome screen"}
    welcome -->|"Get started"| onboard["Onboarding (chart 2)"]
    welcome -->|"I already have an account"| signin["Sign in (chart 9)"]
    first -->|No| hasplan{"Has a plan?"}
    onboard --> save["Save your plan?<br/>(chart 9)"] --> hasplan
    signin --> hasplan
    hasplan -->|"No: red flag or waiting for clearance"| wait["Waiting screen:<br/>library and lessons open,<br/>unlock button"]:::stop
    hasplan -->|Yes| tabs
    subgraph tabs ["Bottom tabs (side menu on a laptop)"]
        t1["Today<br/>check-in, today's session,<br/>rest-day walk, points card"]
        t2["My plan<br/>the week, why this plan,<br/>make it harder"]
        t3["Library<br/>search and exercise pages"]
        t4["Lessons<br/>modules, lessons, quizzes"]
        t5["Me<br/>profile, account, leaderboard,<br/>reminders, history, privacy"]
    end
    t5 -.->|"Staff only, on a laptop"| admin["Admin site (chart 12)"]
    classDef stop fill:#fde2e2,stroke:#c0392b,color:#000
```

## 2. Onboarding

```mermaid
flowchart TD
    start(["Start"]) --> s1["About you: full date of birth and gender"]
    s1 --> age{"Age band?"}
    age -->|"Under 13"| stopage["No account or personalized plan"]:::stop
    age -->|"13 to 17"| teen["Teen rules; 2 to 5 days allowed"] --> terms
    age -->|"18 or older"| terms["Terms and privacy information"]
    terms --> safety["Complete required safety questions"]
    safety --> answered{"All required safety answers provided?"}
    answered -->|No| noPlan["No personalized plan; Library and Lessons stay open"]:::stop
    answered -->|Yes| sync{"Optional health-answer server sync?"}
    sync -->|No| local["Use answers locally; non-health account sync remains available"] --> red
    sync -->|Yes| consent["Record separate health-sync consent"] --> red
    red{"Any red flag?"}
    red -->|Yes| doctor["No plan; see a doctor first"]:::stop
    doctor -->|"Doctor clears user"| gentle["Unlock at Gentle"] --> pregRoute
    red -->|No| pregRoute{"Gender route?"}
    pregRoute -->|Male| old
    pregRoute -->|"Female or Prefer not to say"| pq{"Pregnant or gave birth in last 12 months?"}
    pq -->|No| old
    pq -->|"Prefer not to say, or no answer"| locked["Plan stays locked;<br/>library and lessons open"]:::stop
    pq -->|Pregnant| pf["Due date/weeks, exercise history, complication"] --> comp{"Complication or exercise restriction?"}
    comp -->|Yes| med["Wait for clinician clearance"]:::stop
    comp -->|No| old
    pq -->|"Gave birth"| bf["Weeks since birth, C-section (context), clearance, history"] --> clear{"Cleared to exercise?"}
    clear -->|No| wait["Plan waits for clearance"]:::stop
    clear -->|Yes| old
    old{"Age 65+?"} -->|Yes| fall["Ask about fall in last year"] --> build
    old -->|No| build["Starting point, goal, place/time, habits"]
    build --> disclaimer["Medical disclaimer"] --> pick[["Build plan with safety filters"]]
    pick --> mot{"Lost motivation selected?"}
    mot -->|Yes| firstWhy["Show Why this plan first"] --> rem{"Offer reminders?"}
    mot -->|No| showPlan["Show plan; Why this plan is available"] --> rem
    rem -->|Yes| install["Add to home screen steps,<br/>then ask notification permission"] --> granted{"Permission granted?"}
    granted -->|Yes| cal["Reminders on;<br/>add to calendar option"] --> today["Today"]
    granted -->|No| today
    rem -->|"Not now"| today
    classDef stop fill:#fde2e2,stroke:#c0392b,color:#000
```

After birth, the same clearance gate applies whether or not the user had a C-section. The C-section answer adds no separate automatic exercise restriction until a qualified reviewer defines one.

**Decided 11 Nov 2026:** "Prefer not to say", or no answer, to the pregnancy question keeps the plan locked, with the library and lessons open. A declined answer is never a confirmed No. Teens (13 to 17) also tick a parent or guardian consent box before their account data syncs (chart 9).

## 3. Plan picker

```mermaid
flowchart TD
    answers(["Questionnaire answers"]) --> gate{"Safety gate"}
    gate -->|"Red flag, complication, not cleared,<br/>or due date passed"| noplan["No plan yet:<br/>show the right message"]:::stop
    gate -->|Clear| fam{"65 or older?"}
    fam -->|Yes| opt{"Explicitly requests standard/harder exercise options?"}
    opt -->|No| f65["65+ supported family"] --> days
    opt -->|Yes| pass{"Floor-transfer Yes, one-leg stand Yes,<br/>and no fall in last year?"}
    pass -->|No or unanswered| f65
    pass -->|Yes| f65opt["Allow eligible standard/harder options;<br/>keep all filters and balance; no level change"] --> days
    fam -->|No| fstd["Standard family"] --> days
    days["Days = the user's answer, 2 to 5"] --> level["Starting level: the lowest of activity,<br/>stairs, experience, chosen intensity"]
    level --> adjust["Adjust: pregnancy history, clearance,<br/>too hard or too easy, ongoing condition"]
    adjust --> tpl["Pick 1 of 24 templates"]
    tpl --> filt["Safety filters: age, ability, pregnancy,<br/>injuries, space, noise, equipment"]
    filt --> swap["Swap removed exercises<br/>(never harder)"]
    swap --> boring{"Boring quit reason selected?"}
    boring -->|Yes| rotate["Rotate equivalent reviewed moves;<br/>preserve coverage, time, equipment, dose, level"] --> cov{"Every muscle group<br/>on 2 or more days?"}
    boring -->|No| cov
    cov -->|No| add["Coverage check adds an exercise<br/>on a day that fits"] --> cov
    cov -->|"Yes, or paused by an injury"| thin{"A session with fewer<br/>than 3 exercises?"}
    thin -->|Yes| fb["Fallback tops it up<br/>from other areas"] --> teen
    thin -->|No| teen{"Under 18?"}
    teen -->|Yes| reps["'Max' sets become fixed reps"] --> time
    teen -->|No| time{"Longest session over<br/>the user's minutes?"}
    time -->|Yes| trim["Trim in the agreed order<br/>(10 minutes = circuit)"] --> notes
    time -->|No| notes["Add notes: reminders, paused areas,<br/>sleep, pregnancy, 65+, equipment reassurance"]
    notes --> week(["The week's plan"])
    classDef stop fill:#fde2e2,stroke:#c0392b,color:#000
```

**Equipment answer (V1, 11 Nov 2026):** separate checkboxes cover sturdy chair, wall, table/counter, doorway, step/stairs and backpack. “None of these” is exclusive, and there are no bottles, dumbbells or bands in V1. Only checked equipment is eligible for plan selection.

**65+ opt-in:** the branch is drawn as specified, but it stays switched off. Until a reviewer names exactly which exercise tags it may unlock, the picker keeps everyone 65+ in the 65+ family (`Age and ability rules (spec addition).md`).

## 4. A training day

```mermaid
flowchart TD
    open(["Reminder, or open today's workout"]) --> day{"Training day?"}
    day -->|No| rest["Rest day: optional walk,<br/>movement breaks if mostly sitting"]
    day -->|Yes| ci{"Do today’s check-in?"}
    ci -->|Skip| plan["Today's planned session unchanged"]
    ci -->|Yes| energy["Energy 1–5"] --> sleep["Sleep: optional personal tracking only; no plan effect"] --> body{"Body status?"}
    body -->|Fine| eligible["Keep planned exercises"]
    body -->|Unwell| unwell["Suggest rest; log as check-in rest day"]
    body -->|"Something else feels wrong"| stop["Stop; no workout; advise medical help"]:::stop
    body -->|Sore| soreWhere["Select sore area(s)"] --> severity{"Soreness severity?"}
    severity -->|Mild| mild["Replace only exercises where area is a main mover"]
    severity -->|Moderate| moderate["Also replace exercises where area is a heavy helper"]
    severity -->|Strong| allSore["Treat like pain: replace every exercise loading area"]
    body -->|Pain| painWhere["Select painful area(s)"] --> allPain["Replace every exercise loading area"]
    allPain --> persist{"Pain for about a week,<br/>or getting worse?"}
    persist -->|Yes| advice["Advice to see a doctor or physiotherapist;<br/>never forces rest by itself"] --> filter
    persist -->|No| filter
    mild --> filter["Apply only to moves that load flagged area; check warm-up/cardio too"]
    moderate --> filter
    allSore --> filter
    filter --> safe{"Reviewed safe replacement available?"}
    safe -->|Yes| swapped["Use safe alternative; unaffected exercises stay as planned"]
    safe -->|No| short["Shorten with safe remaining moves; if unsuitable, recommend rest"]
    eligible --> low
    swapped --> low
    short --> low
    low{"Energy 1 or 2?"}
    low -->|Yes| lighter{"Choose 'Go lighter today'?"}
    lighter -->|Yes| light["Fewer sets/easier versions today; not a Too-hard rating; no progression effect"] --> session
    lighter -->|No| session
    low -->|No| session["Session: warm-up, exercises with effort cues<br/>and timer, cool-down"]
    plan --> session
    session --> hurt{"'Something hurts' during workout?"}
    hurt -->|Yes| stopArea["Ask area; skip remaining moves loading it"] --> done
    hurt -->|No| done["Finish or end early: log completion"]
    done --> carry(["Feeds the next check-in<br/>(including any 'Something hurts' area)<br/>and the weekly review"])
    classDef stop fill:#fde2e2,stroke:#c0392b,color:#000
```

## 5. Weekly review and progression

```mermaid
flowchart TD
    endweek(["Weekly review: Too easy, Just right, or Too hard"]) --> answered{"Answered this week?"}
    answered -->|No| nochange["No new count; no change this week"]
    answered -->|Yes| count["Add 1 to that answer's count<br/>for the current step"]
    count --> hard{"2 or more Too hard?"}
    hard -->|Yes| floor{"Already Gentle Step 1?"}
    floor -->|No| down["Down one step from next week, even during the hold<br/>(Step 1 goes to Step 1 of the level below)"] --> reset["New step: reset all counts;<br/>week 1 of the new step"]
    floor -->|Yes| gentle["Stay at the minimum;<br/>offer a shorter or easier session"]
    gentle -.- bug["[OPEN, 9 Nov review] the code keeps the counts here,<br/>so the user can never move up again; clear them"]
    hard -->|No| wk{"Which week on this step just ended?"}
    wk -->|"Week 1, 2 or 3"| hold["Hold the step; keep counting"]
    wk -->|"Week 4 or later"| ready{"2 Too easy, or 3 Just right?"}
    ready -->|No| hold
    ready -->|Yes| max{"Already Challenging Step 3?"}
    max -->|Yes| cap["Stay at the top; no unreviewed<br/>time, days or difficulty"]
    max -->|No| up["Up one step from next week (week 5 at the earliest)<br/>(Step 3 goes to Step 1 of the next level)"] --> reset
    sched["Every step: weeks 1 to 3 regular; week 4 easier:<br/>one set fewer (never below 1), no increase"]
    harder(["'Make it harder'<br/>(week 4 on, lessons 1 and 3 read)"]) --> rule["Saved as a pending request;<br/>it becomes the next allowed step-up, never stacked"]
    rule -.-> up
    rules["Just right never changes the plan by itself and doesn't erase other counts.<br/>'Go lighter today' is not a Too hard rating.<br/>Sleep never changes progression. The daily check-in never changes the level."]
```

Step 1 is the template; Step 2 adds 2 reps or 10 seconds per set; Step 3 adds a set to the main exercises (`Plan engine.md`, section 7).

## 6. Life changes

```mermaid
flowchart TD
    subgraph missed ["Missed session"]
        m1["A session is missed"] --> m2{"A rest day left this week?"}
        m2 -->|Yes| m3["Move it to the next rest day<br/>(never two in one day)"]
        m2 -->|No| m4["Skip it: no catch-up"]
    end
    subgraph monthly ["Monthly check"]
        h1["'Has anything changed?'"] --> h2{"What changed?"}
        h2 -->|"Health or a new injury"| h3["Re-run the health check"] --> h4["Rebuild the plan"]
        h2 -->|"Habits or schedule"| h4
        h2 -->|Nothing| h5["No change"]
    end
    subgraph pregnancy ["Pregnancy"]
        p1["Due date reached"] --> p2{"'Has your baby arrived?'"}
        p2 -->|Yes| p3["After-birth rules:<br/>plan waits for clearance"]
        p2 -->|"Not yet"| p4["Ask again later"]
        p3 --> p5["12 months after birth: after-birth filters end;<br/>an uncleared plan still waits until clearance is recorded"]
    end
    subgraph birthdays ["Birthdays"]
        a1["Turns 18"] --> a2["Teen limits lift"]
        a3["Turns 65"] --> a4{"'Switch to the 65+ plans<br/>or keep yours?'"}
        a4 -->|Switch| a5["65+ family"]
        a4 -->|Keep| a6["Keep while reviews say<br/>just right or too easy"]
    end
```

## 7. Library and lessons (agreed 7 Nov 2026)

```mermaid
flowchart TD
    lib(["Library tab"]) --> search["Search, or filter by body area,<br/>equipment, level, space"]
    search --> page["Exercise page: about, muscles, how to do it,<br/>breathing, mistakes, easier and harder,<br/>support or seated, safety, tips"]
    page --> related["Related lesson"]
    les(["Lessons tab"]) --> mods["6 modules"] --> lesson["Lesson"] --> quiz["3-question quiz"]
    related --> lesson
    quiz --> score{"All correct?"}
    score -->|Yes| next["Next lesson"]
    score -->|No| why["See why for each answer,<br/>option to retry"]
```

## 8. Profile: view and edit (agreed 7 Nov 2026)

```mermaid
flowchart TD
    me(["Me tab"]) --> prof["Profile: name, photo, private date of birth, plan summary, goals"]
    prof --> edit{"Edit which part?"}
    edit -->|"Name or photo"| save["Save; no plan change"]
    edit -->|"Date of birth or gender"| age["Re-check exact age band and pregnancy routing"] --> rebuild
    edit -->|"Health/safety answers"| local["Re-run safety filters locally"] --> flags{"New stop or restriction?"}
    flags -->|Yes| pause["Pause or adjust personalized plan; Library/Lessons remain open"]:::stop
    flags -->|No| rebuild["Rebuild if needed; preserve level and progression"]
    edit -->|"Goal, place, time, or plan-changing habit"| rebuild
    edit -->|Sleep| history["Update personal sleep history only; no routine/progression change"]
    edit -->|"Starting point answers"| keep["Save; current level stays"]
    prof --> over(["Start my plan over"]) --> confirm{"Confirm? Progress resets"}
    confirm -->|Yes| fresh["Rebuild from all answers, level included"]
    confirm -->|No| prof
    rebuild --> show["Show what changed"]
    fresh --> show
    classDef stop fill:#fde2e2,stroke:#c0392b,color:#000
```

Why the level is protected: after the first week the weekly review owns the level. If editing "How active are you?" rebuilt the level, it would undo weeks of progress. "Start my plan over" is the deliberate way to do that, and it asks for confirmation.

## 9. Accounts: save, sign in, and get back in (added 8 Nov 2026)

```mermaid
flowchart TD
    ready(["Your plan is ready"]) --> save{"Save your plan?"}
    save -->|"Not now"| guest["Guest: saved on this device only.<br/>Asked once more after the first workout"]
    save -->|"Continue with Google"| age
    save -->|"Use email"| form["Email, password, nickname,<br/>terms and privacy ticks"] --> code["6-digit code sent to the email"] --> verify{"Code right?"}
    verify -->|"No (5 tries)"| code
    verify -->|Yes| age{"Under 13?"}
    age -->|Yes| stop["No account; no personalized plan"]:::stop
    age -->|No| teen{"13 to 17?"}
    teen -->|Yes| tick["Parent or guardian consent checkbox<br/>before anything syncs (legal review pending)"] --> sync
    teen -->|No| sync{"Health-answer sync on?<br/>(separate, optional)"}
    sync -->|Yes| upload["Upload the guest data: answers, plan,<br/>logs, and health answers"] --> today(["Today"])
    sync -->|No| limited["Upload non-health data only;<br/>health answers stay on this device"] --> today
    signin(["Sign in"]) --> how{"How?"}
    how -->|Google| today
    how -->|"Email and password"| ok{"Right?"}
    ok -->|Yes| today
    ok -->|"Forgot password"| fp["Enter email → 6-digit code"] --> np["New password; other devices<br/>signed out"] --> today
    ok -->|"Can't get into my email"| backup{"Backup email set?"}
    backup -->|Yes| fp
    backup -->|No| req["Recovery request:<br/>old email, new email, nickname,<br/>when you joined, last workout"] --> support["Support checks by hand<br/>(chart 12)"]
    classDef stop fill:#fde2e2,stroke:#c0392b,color:#000
```

**Teens (13 to 17), decided 11 Nov 2026:** a parent or guardian consent checkbox before account data syncs, with the wording version and time recorded. Legal review of the NDPA must confirm a checkbox is enough. The earlier email-to-parent branch is kept in `Older versions (before 9 Nov merge)/Flowcharts.md`.

## 10. Privacy: consent, download, and delete (added 8 Nov 2026)

```mermaid
flowchart TD
    priv(["Me → Privacy"]) --> what["What we store, and why"]
    priv --> cons{"Change a consent?"}
    cons -->|"Health sync off"| delh["Synced health answers deleted from the server;<br/>safety filters keep working on this device;<br/>non-health sync continues"]
    cons -->|"Health sync on"| sync["Health answers sync only<br/>with explicit consent"]
    cons -->|"Leaderboard off"| leave["Leave the leaderboard;<br/>points are kept privately"]
    priv --> history["See my own history"]
    admin["Admin dashboards"] --> aggregate["Totals only;<br/>no named health details"]
    priv --> dl["Download my data"] --> file["File ready within 24 hours,<br/>downloadable for 7 days"]
    priv --> del["Delete my account"] --> sure{"Type DELETE to confirm"}
    sure -->|No| priv
    sure -->|Yes| grace["7 days to change your mind:<br/>signing in cancels it"] --> gone["Personal data erased;<br/>backups age out within 35 days"]
```

## 11. Points and the leaderboard (agreed 8 Nov 2026)

```mermaid
flowchart TD
    act(["Something done in the app"]) --> kind{"What was it?"}
    kind -->|"Planned session finished<br/>(lighter or swapped counts)"| workout["60 ÷ planned days each<br/>(60 for a completed week); no completion bonus"]
    kind -->|"Daily check-in"| checkin["2; up to 6 a week = 12"]
    kind -->|"Walk or movement break"| move["3; up to 3 a week = 9"]
    kind -->|"Weekly review"| review["5, once a week"]
    kind -->|"Lesson read"| lesson["3 for the first completion;<br/>up to 3 lessons a week = 9"]
    kind -->|"Quiz passed"| quiz["5 for the first pass of each quiz;<br/>up to 3 earning passes a week = 15;<br/>retries unlimited"]
    kind -->|"First app open today"| signin["1; up to 7 a week = 7<br/>(added 9 Nov 2026)"]
    kind -->|"Extra session, Make it harder,<br/>extra reps, pushing through pain"| none["No points"]
    signin --> check
    workout --> check{"Server checks: open for half the<br/>planned time, one session a day,<br/>first time only, weekly limits"}
    checkin --> check
    move --> check
    review --> check
    lesson --> check
    quiz --> check
    check -->|Fail| none
    check -->|Pass| ledger["Points saved:<br/>at most 117 a week under current rules"]
    ledger --> joined{"On the leaderboard?"}
    joined -->|No| private["Points shown only to you"]
    joined -->|Yes| loc["Optional: my country<br/>(picked by me; no GPS)"]
    loc --> boards{"Which board?<br/>(18 and over for now)"}
    boards -->|Default| group["My group: up to 30 who joined<br/>around the same time"]
    boards --> world["Everyone: top 50<br/>plus my rank"]
    boards --> country["My country: top 50<br/>plus my rank"]
    boards -.- reset["All boards reset Monday 00:00<br/>Nigeria time (WAT)"]
    group --> report["Report a nickname → moderator"]
    country --> report
    world --> report
    ledger --> adminlb["Admin: leader of every country,<br/>top 10 in the world,<br/>week, month, all time; no health data"]
```

## 12. Admin site: roles and publishing (added 8 Nov 2026)

```mermaid
flowchart TD
    invite(["Super admin or admin invites<br/>by email, picks roles"]) --> setup["Staff member sets a password<br/>and 2-step sign-in"]
    setup --> staff(["Staff sign in on a laptop:<br/>password + authenticator code"])
    staff --> menu["Menu built from their permissions:<br/>only pages they can use appear"]
    menu --> prof["My admin profile:<br/>details, roles, what I can do"]
    prof -.->|"Request more access"| supers["Note to the super admins"]
    menu --> perm{"Which rights?"}
    perm -->|"Viewer"| insights["Overview and section dashboards<br/>(totals only, groups under 10 hidden)"]
    perm -->|"Content editor"| draft["Write or edit an exercise,<br/>lesson or quiz; upload media"] --> submit["Submit for review"]
    submit --> rev{"Reviewer (not the editor)<br/>approves?"}
    rev -->|"Changes needed"| draft
    rev -->|Approve| checks{"Library checks pass?<br/>(as library_tools.py check)"}
    checks -->|No| draft
    checks -->|Yes| pub["Published: new content version;<br/>apps download the change"]
    perm -->|Moderator| reports["Reports: hide or reset a nickname"]
    perm -->|Support| recov["Recovery requests: verify,<br/>move the account to the new email,<br/>notify the old email"]
    perm -->|"Support"| inbox["Feedback and safety inbox"]
    inbox -->|"Safety alert on an exercise"| pause["Reviewer pauses it<br/>until checked"]
    perm -->|"Communications"| ann["Announcement to everyone,<br/>a state, a level, or adults"]
    perm -->|Admin| roles["Grant or remove roles<br/>(not admin or super admin); suspend accounts"]
    perm -->|"Super admin"| owner["Everything: custom roles, granting admin,<br/>settings, a backup super admin"]
    draft --> log[("Audit log: every staff action")]
    pub --> log
    reports --> log
    recov --> log
    roles --> log
    owner --> log
    pause --> log
    ann --> log
```

## Settled before the UI design (7 Nov 2026)

1. **Tabs:** Today, My plan, Library, Lessons, Me.
2. **Library filters:** body area, equipment, level, and space.
3. **Quiz retry:** show why each answer is right, and let them try again.
4. **Profile:** in the Me tab; users can view and edit their details and every questionnaire answer (chart 8). It replaces the separate "My habits" page.
5. **Accounts and backend (8 Nov 2026):** try first, save later; Google or email and password; your own backend with an admin site (charts 9 to 12, `Backend and database.md`).
