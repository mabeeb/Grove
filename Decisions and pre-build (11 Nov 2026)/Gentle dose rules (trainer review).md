# Workout App — Gentle Dose Rules

**Status:** The project owner reports that the trainer reviewed these working V1 product rules on 21 Nov 2026. This is not independent verification or a clinically validated prescription; implementation checks and real-world validation remain open.
**Purpose:** prevent a “Gentle” workout from becoming high-volume or max-effort through plan generation or progression.

## Research notes

- ACSM’s 2026 summary for healthy adults recommends starting simply, building gradually, choosing a routine that fits the person’s comfort and goals, and notes that training to momentary muscular failure does not consistently improve results for the average healthy adult. Its 2–3-set strength example applies to healthy adults and is not proof that every beginner, exercise, or special population should do three sets. [^https://www.acsm.org/wp-content/uploads/2026/03/Resistance-Training-Position-Stand-infographic.pdf]
- An earlier ACSM position stand gives 8–12 repetition maximum (RM) as a novice strength-training recommendation for healthy adults. “RM” means the load is a maximum for that number of reps; it should **not** be copied as a Gentle fixed-rep target. It also says prescriptions depend on goals, capacity, and training status. [^https://pubmed.ncbi.nlm.nih.gov/19204579/]
- These general adult sources do not set a universal Gentle rep or isometric-hold-time ceiling for every exercise and population. Exercise-specific limits should therefore be reviewed and entered by the trainer, not inferred by the app.

## Working V1 product rule (trainer review reported complete)

### A. Gentle exercise dose

1. **Maximum 3 working sets per exercise.** One or two sets may be the prescribed dose; three is an upper cap, not the default. Apply the lower of this product cap and the trainer-approved cap for that exercise.
2. Use a **fixed, stated number of repetitions or seconds**. Gentle must never use AMRAP (“as many reps as possible”), maximum-repetition tests, or sets prescribed to failure.
3. **Starting range for adult, general-population exercises:** 6–10 controlled repetitions per set, or 10–20 seconds per hold. Hard ceilings: 12 repetitions per set and 30 seconds per hold. These numbers are app guardrails, not universal research limits; exercise-specific limits still need to be implemented and checked in the content data.
4. The exercise record must state its movement type, approved population tags, Gentle starting dose, per-set rep/time cap, set cap, progression increment, supported/easier alternative (if any), and stop/caution copy. Cardio and balance movements need their own type-specific dose fields rather than being forced into a strength-rep range.
5. If the user cannot complete the stated dose with controlled form, the app must not ask them to push through. Offer only a trainer-approved easier version, a reduced dose within its approved range, or end/skip the item. A reported pain or safety concern takes the existing immediate safety path; it does not wait for the weekly review.

### B. Progression guardrails

- Step 1 uses the trainer-approved starting dose.
- At Step 2, the existing proposed increment (+2 repetitions or +10 seconds per set) may be applied only if it remains within that exercise’s approved Gentle cap.
- At Step 3, the existing +1-set change may be applied only if it remains within both the exercise-specific cap and the **3-set Gentle maximum**.
- Do not increase both the movement difficulty and the dose in the same transition. Do not exceed the Gentle cap just because the user selected “too easy.” The existing weekly progression thresholds decide whether a level/step transition is eligible.
- At the Gentle cap, hold that exercise’s dose. A later level change can use only an explicitly reviewed Moderate version; do not invent one automatically.

### C. Population gates

- The general-adult draft values above must not automatically apply to under-13 users, pregnancy/postpartum, older or frail adults, or users with relevant restrictions.
- Under 13: the app is not available; block onboarding and account creation. Do not generate a youth plan. This supersedes the earlier youth-equipment note in this draft.
- Ages 13–17: the current product flow requires a parent/guardian consent checkbox before account data sync. Legal review must confirm whether this is sufficient and whether additional verification is needed.
- Pregnancy/postpartum and older-adult equipment/exercise options must be explicitly approved and tagged by the qualified reviewer. If there is no compatible approved item, do not use an unreviewed substitute; show the safe fallback or no-compatible-plan state.

### D. Rest-day behavior (product owner confirmed)

- Offer full rest or optional very light walking/mobility only.
- Do not schedule strength sets, running, or jogging intervals as rest-day activity.
- If the user reports pain or feeling unwell, stop suggesting activity and route through the app’s reviewed safety flow.
- Optional recovery movement must not be required to complete the plan or used to pressure the user with progression rewards.

## Trainer review checklist

1. Is the **3-set maximum** acceptable as a Gentle-wide ceiling, with lower exercise-specific caps where needed?
2. Are **6–10 reps initially / 12 reps maximum** suitable for any adult exercises, or should different movement families use different limits?
3. Are **10–20 second holds initially / 30 seconds maximum** suitable for any adult exercises, or should each hold have a lower limit?
4. Which exercises require fewer sets/reps/seconds or must be excluded from Gentle?
5. Which variants and dose limits are approved for youth, pregnancy/postpartum, older/frail adults, and relevant conditions? Please provide explicit allowlists rather than a general “use caution.”
6. Confirm when to stop, regress, skip, or refer out, and review all user-facing warning language.

## Implementation acceptance checks

- No generated Gentle exercise exceeds 3 sets or its exercise-specific approved cap.
- No Gentle dose is AMRAP, a max test, or to failure.
- Step 2 and Step 3 increments are clamped to the trainer-approved per-exercise ceiling; no wraparound or silent jump to Moderate.
- User “too hard” feedback never increases dose; the existing cumulative weekly “too hard” downshift rule remains separate from immediate pain/safety handling.
- Every population-specific exercise is filtered before plan generation; if no approved option remains, the app returns the designed safe fallback/no-plan state.
- Rest-day suggestions contain no programmed strength or jogging intervals; rest remains optional and does not block the user’s plan.

[^https://www.acsm.org/wp-content/uploads/2026/03/Resistance-Training-Position-Stand-infographic.pdf]
[^https://pubmed.ncbi.nlm.nih.gov/19204579/]
