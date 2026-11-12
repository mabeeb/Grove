# Audit

> Historical snapshot from 7 Nov 2026. Later decisions in `Design decisions (7 Nov 2026).md` and the updated source specs override any older wording here, including birth-year collection, teen account consent, sleep effects, progression timing, and points.

Workout App 1.0 · 7 Nov 2026 · checked: the full chat, the spec doc (Tab 1), the age rules, the design decisions, the exercise library, and the 18 plan templates

Testing found 3 real problems, and all 3 are fixed. Reading everything end to end found 12 situations the rules didn't cover. You accepted all 12 recommended rules.

## 1. Found by testing, and fixed

| Problem | What would have happened | Fix |
| --- | --- | --- |
| The "What do you have?" answer wasn't used by any filter | A user with no household items still got backpack rows and chair squats | Equipment filter added; walls and doorways are assumed in every home |
| With no household items, nothing trained the arms | No-equipment users, your core audience, got no arm work at all | 4 new no-equipment exercises: close-grip wall push-up, standing Y-T-W raise, wall sit, single-leg calf raise (library now 58) |
| Swaps could make a plan harder | A Gentle user lost the backpack press and got a pike push-up; a 65+ user got floor push-ups | Swaps are never harder than the original; Gentle swaps only to beginner moves; 65+ plans never swap to floor work |

Both checkers now pass: 0 tag problems, 0 plan issues, and 0 swap gaps across 18 plans and 13 user types in the swap test (10 in the library test), including "no items", "65+ with no chair", and "pregnant in a small quiet room".

**Expected limits, not bugs:** with a shoulder injury, every chest, arm, and upper-back exercise loads the shoulder. With a knee injury, every thigh exercise loads the knee. The app should say so plainly, for example "Upper-body work is paused while your shoulder recovers", and keep training everything else.

## 2. Rules that were missing (all 12 accepted on 7 Nov 2026)

Recorded in `Design decisions (7 Nov 2026).md`, section 11. Rule 9 is already in the library filters.

| # | Situation | What goes wrong today | Recommended rule |
| --- | --- | --- | --- |
| 1 | A missed session | Miss Monday's push day and that work is lost for the week; the coverage check fails | Move it to the next rest day. Never two sessions in one day. If the week runs out, skip it with no catch-up. |
| 2 | What a "step up" is | "A step up every 2 weeks" is undefined. Moving a whole level every 2 weeks would reach Challenging in a month. | Within a level: step 1 is the template; step 2 adds 2 reps or 10 seconds per set; step 3 adds a set to the main exercises. After that, the weekly review can move the level. Easier week (every 4th): one set fewer per exercise. |
| 3 | Pain during a workout | The check-in only happens before the session, so there's no path for pain that starts mid-workout | A "Something hurts" button on the workout screen: it asks where, skips today's remaining exercises that load that area, and carries over to tomorrow's check-in |
| 4 | Being sick on a later day | "Are you sick today?" is asked once, at sign-up | Add "I'm unwell (fever, flu)" to the check-in: suggests rest and counts as a check-in rest day |
| 5 | Red-flag users | "See a doctor first", with no way back into a plan | A "My doctor has cleared me" button, as for pregnancy complications; the plan starts at Gentle |
| 6 | Pregnancy ends | Nothing happens when the due date passes | From the due date, ask "Has your baby arrived?"; yes switches to the after-birth rules (the plan waits for clearance) |
| 7 | Turning 18 or 65 | Age bands never update, since only the age at sign-up is stored | Store the birth year. At 18 the teen limits lift on their own. At 65, ask "Switch to the 65+ plans or keep yours?"; keeping is fine while weekly reviews say just right or too easy. |
| 8 | Teens and "max" sets | "3 × max" reads as the max-effort sets the teen decision rules out | Under 18, "max" sets become fixed reps (for example 12 at Moderate) |
| 9 | Pike push-up in pregnancy | The head goes below the hips; flagged for the reviewer but not filtered | Leave it out of pregnancy plans until the reviewer approves it |
| 10 | The equipment question | "Nothing" is ambiguous: someone with a chair taps it and loses every chair exercise | A checklist instead: sturdy chair (no wheels), table or counter, step or stairs, backpack, water bottles, or "none of these" |
| 11 | Injury areas at sign-up | Part A offers knees, back, shoulders, ankles, other; "back" and "other" can't be matched to the exercise tags | Use the same 14-area body picker as the check-in |
| 12 | Health changes after sign-up | The monthly "Has anything changed?" covers sleep, work, and schedule, but not new injuries or health changes | Add new injuries and health changes to it, re-running the safety questions when needed |

## 3. Still open from earlier

- Should taking "go lighter" 3 or more times in a week count like "too hard"?
- The condition for 65+ users to opt in to harder exercises (suggested: both ability checks Yes and no fall in the last year).
- A 3-day minimum for 13 to 17, following WHO.
- Whether Nigeria's data protection law (NDPA 2023) requires a parent's consent under 18.
- Your "Plan engine rules" tab, still to be shared, which has the goal table and the aerobic ramp.

## 4. Worth adding before the build

- **One questionnaire file.** The questions are spread across the chat, the decisions file, and the age rules. Whoever builds the app needs a single list with branching and effects.
- **One plan engine file.** The same for the engine rules: template choice, level, filters, swaps, coverage check, fallback, trimming, progression.
- **Two lines in the spec doc to update when merging:** section 8 says "or the rule falls back to rest", which contradicts the fallback rule (never an empty session); section 9's "one-third cut" is now the size of "go lighter".
- **Cardio you can see.** Planned cardio is 7 to 24 minutes a week against WHO's 150. Show a suggested 10 to 20 minute walk on rest days in the plan, and log it.
- **More no-equipment arm work.** There's only one option (the close-grip wall push-up) for users with no items.
- **Users with dumbbells or bands.** The "a few real items" answer gets nothing extra yet. For now, treat dumbbells like a backpack or water bottles.

## 5. For the build phase

- Calendar events say only "workout time", so they stay correct when the plan changes.
- The rules run on the phone, so check-ins work offline; the server only handles accounts, reminders, and AI later.
- On iPhone, Safari can delete a website's saved data after 7 days without a visit unless it's installed to the home screen: offer an account backup.
- Consent screen, medical disclaimer, and privacy notice; and a named trainer or physiotherapist for the review.
