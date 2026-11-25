# Workout App · UI 2.0 prototype screens, round 3

Round 1 and 2 by Gemini; round 3 corrections made by Claude on 24 Nov 2026, following "99 Corrections round 2". Open any `Area-*.html` file in a browser: the bar at the top switches the screen, the viewport (phone 390×844, laptop 1440×900, top bar 860×900) and the state (default, teen, offline, empty, loading, error; admin also has a role switcher).

**Checked:** every screen in every viewport and state draws, with no console errors. That's about 2,470 renders in total.

## 1. Screens (116)

| File | Area | Screens |
| --- | --- | --- |
| `Area-A-App-Shell-and-Navigation.html` | App shell and navigation | A1–A5 |
| `Area-B-Welcome-Sign-In.html` | Accounts | B1 Save your plan · B2 Create account with email · B3 Verify email · B4 Sign in (Google or email) · B5 Forgot and reset password · B6 Recover account · B7 Start my plan over |
| `Area-C-Onboarding-Health-Check.html` | Sign-up additions | C1 Before the health questions · C2 Pregnancy and after-birth follow-ups · C3 Waiting for the doctor's or midwife's OK · C4 Equipment (V1 kit) · C5 Body picture for pain · C6 Quick strength check · C7 Making your plan · C8 Reminders with a preview |
| `Area-D-Today-One-Day-Changes.html` | Today: one-day changes | D1–D10 |
| `Area-E-Workout-Player.html` | Workout player | E1 Warm-up · E2 Exercise player · E3 Rest timer · E4 Pause and leave · E5 Something hurts · E6 Find your load · E7 Cool-down · E8 Rate each move · E9 Workout complete |
| `Area-F-Weekly-Loop.html` | Weekly loop | F1–F6 |
| `Area-G-Progress-Streaks-Badges-Leaderboard.html` | Progress | G1–G10 |
| `Area-H-Library-and-Lessons.html` | Library additions | H1 Lessons list · H2 Beginner course · H3 Lesson reader · H4 Quiz and result · H5 Workout style preview · H6 Equipment pages · H7 Exercise detail additions |
| `Area-I-Recovery-Check.html` | Injury recovery check | I1–I6 |
| `Area-J-Community.html` | Community (adults) | J1–J8 |
| `Area-K-Me-Tab.html` | Me tab | K1–K11 |
| `Area-L-Teens.html` | Teens (13 to 17) | L1–L6 |
| `Area-M-Trainer-Profiles.html` | Trainer profiles | M1 (the owner's questions only) |
| `Area-N-Admin-Site.html` | Admin site | N1–N22 |

## 2. What changed in round 3

- **C Sign-up additions:** the redesign of the existing sign-up was replaced by the 8 missing screens from the brief. Gone with it: the wrong workout styles, goals, minutes and levels, and the emergency line on past red flags. Gemini's equipment screen (C4) is kept as it was.
- **B Accounts:** rebuilt as B1 to B7 with Continue with Google, Save your plan, Recover account and Start my plan over. Wording follows the original designs, and account creation no longer asks the date of birth again.
- **E Workout player:**
  - renumbered to the brief, with the invented pre-session pain check removed and "Rate each move" (E8) added;
  - pausing no longer claims a streak rule;
  - cues and doses are labelled "example".
- **D Today:**
  - **Short on time:** a slider instead of 10/15 chips.
  - **Welcome back:** uses the real break rules and doesn't ask how long someone was away.
  - **Move a session:** no longer claims sets are eased.
  - **Examples:** swap names and small details are labelled "example".
- **F and G, levels:** Steps 1 to 3 and Gentle, Moderate, Challenging everywhere (no Step 4, no "Strong").
- **G Progress:**
  - **Points:** made-up values replaced with "add a little".
  - **Leaderboard:** groups of up to 30, with My group, Country and Global tabs.
  - **Progress card:** shows sessions, not partial points.
- **H Library:** renumbered to the brief; style previews added for the 6 coming styles; "offline packs" removed; 74 exercises; lesson titles and text labelled "example".
- **Small fixes:**
  - "Change my plan" minutes are 10/20/30/45;
  - "Help improve" just says "Off unless you turn it on";
  - the example community post no longer shares knee details;
  - the teen Today screen no longer points out what's hidden;
  - the weekly review no longer says "Sunday evening";
  - the admin count is 74, and the admin level summary is corrected;
  - the "Update the app" card no longer mentions offline packs.

## 3. Still needs sign-off

- **Trainer:** form cues and doses, the backpack and equipment instructions, the strength-check thresholds, the recovery-check test move, and "Make it harder" ladders.
- **Doctor and legal:** the health intro, the pregnancy and after-birth questions, the clearance wait, and the R1 to R5 wording.
- **Legal:** teen consent, community rules, terms and privacy versions, and data retention.

## 4. Open questions for the owner

1. How does an early finish count for the streak?
2. When does the weekly review open?
3. What are the point values for check-ins, reviews, lessons, quizzes and the daily sign-in? Total stays at 117 at most.
4. Password rules for email accounts.
5. Teen weight-loss goals: hide, disallow or allow with limits?
6. What happens when a teen turns 18?
7. Trainer profiles: what they show, who sees them, how trainers are verified, and whether they're version 1 or 2.0.
8. Recovery check: show a target response time or not? (2 days was proposed.)
9. Badges: the final list, and which unlock outfits.
10. Leaderboard: in Progress or in Me?
