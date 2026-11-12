# Decision-Model Testing and Analysis — v4 candidate

**Review date:** 2026-11-08  
**Scope:** deterministic initial-plan picker, daily-adjustment reference engine, weekly-progression reference state machine, and their software tests. This is not a deployed app, clinical validation, or evidence of effectiveness.

## Bottom line

The v4 candidate adds reference implementations for daily check-in decisions and weekly progression, adds a production-mode gate that blocks personalized plans containing unapproved exercises, and adds regression tests. Its included software checks pass. It is now a stronger engineering starting point, **not** a safe/effective recommendation system or launch-ready product.

All 58 canonical exercise records remain `draft`; therefore the initial picker blocks production-mode recommendations. The command-line synthetic plan report explicitly uses development-only mode. The daily evaluator also blocks any plan containing an unapproved exercise by default. The new modules identify actions and state changes but do not replace a qualified review, a complete app integration, or a real-world outcomes study.

## What was tested

- **Exercise metadata:** 58 unique records; 58 generated write-ups join by ID; 0 structural tag problems; all records remain `draft`.
- **Templates:** 8 source designs expand to 24 plans; 0 plan issues, swap gaps, or trimming problems.
- **Initial-plan scenarios:** 9 synthetic profiles; 0 reported plan-fit/filter/time problems in development-only mode.
- **Initial-picker regression suite:** 23 tests passed, including the prior 21 methods plus tests that production mode blocks unapproved exercises and previews are labeled development-only.
- **Daily and weekly reference-engine suite:** 37 tests passed against synthetic fixtures, including soreness severity and load tags, stop/rest priorities, pain persistence messaging, returning-area behavior, low-energy choice, reviewed replacement requirements, weekly feedback counters, week-4 easier weeks, downshift timing, bounds, and reset behavior.
- **Compilation:** the new modules and picker compile successfully.
- **Lessons:** 25 drafts, 86 subtopics, 75 quizzes, 46 review flags. Structural checks do not verify every claim or answer.

**Total:** 60 software tests passed across the two Python test suites. These are deterministic synthetic software checks, not representative user testing or clinical validation.

## Changes included in v4

1. `plan_picker.py` defaults to `release_mode=True`; it returns `content_not_approved` without exposing a plan when any selected exercise is not marked `approved`. Synthetic CLI output explicitly passes development-only mode.
2. `daily_adjustments.py` encodes stop/rest priority and area-based decisions for mild/moderate/strong soreness, pain, optional low-energy adjustments, return-after-soreness, and mid-workout carry-forward. It does not invent substitutes or calculate exact changed doses. It blocks unapproved content unless a development-only test bypass is explicitly used.
3. The replacement helper accepts only caller-ordered candidate records that are marked `approved` and explicitly pass all user filters; otherwise it instructs the host app to shorten the session or recommend rest. The host still owns and must verify every filter.
4. `weekly_progression.py` implements a serializable state transition for weekly feedback. The user selected: two Too-hard reviews may downshift at the next review even during the hold; at Step 1, a downshift moves to Step 1 of the lower level. Too-hard wins over pending increases.
5. The progression module returns dose-policy descriptors, not transformed prescriptions. The interpretation that an easier week repeats every fourth week is explicitly marked for qualified review.
6. The v3 candidate is preserved unchanged alongside v4 in this handoff.

## What remains outside this candidate

- No mobile-app/backend integration, persistence, authentication, health-data sync, calendar/reminders, or device end-to-end testing.
- No exhaustive property-based coverage of every combined age/ability, injury, pregnancy, space, noise, equipment, time, coverage, fallback, and rotation interaction.
- Daily substitutions are not selected from the current library because no exercise is professionally approved. Exact transformations for “Go lighter” and half-sets on return need implementation and qualified dose review.
- Goal-focus and aerobic-ramp rules remain provisional/not implemented in the initial picker.
- Pregnancy-question routing remains unresolved; missing or declined answers must not silently become “No.”
- 65+ standard/harder opt-in remains fail-closed pending an exact, professionally approved exercise-tag allowlist and retained restrictions.
- All exercises and lessons need qualified professional review; product and legal/privacy decisions remain open.
- No real-user adherence, adverse-event, usability, subgroup fairness, symptom, or health-outcome data were supplied.

## What evidence of “effective” would require

After product rules and professional/legal gates are resolved: integrate the deterministic rules in the app; add exhaustive edge/combination/property tests; run end-to-end tests on supported devices; then define and conduct an appropriately governed, consented, professionally supervised evaluation with prespecified measures. Software conformance alone cannot establish real-world safety, clinical benefit, fairness, or effectiveness.

**Release status:** engineering reference only. Do not describe the model as clinically approved, proven safe/effective, or production-ready.
