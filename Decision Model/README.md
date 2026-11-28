# Decision Model reference modules

- `daily_adjustments.py` — evaluates check-in responses and identifies keep/replace/shorten/rest actions. It does not choose an exercise replacement.
- `weekly_progression.py` — closes a week, updates review counters, applies user-approved step transitions, and returns dose-policy descriptors.
- `streaks.py` — session and week streaks (the rules in build guide section 9).
- `model_test_report.py` and `goal_effect_report.py` — run 400 made-up people through the whole model and write `Reports/Model test report.md` and `Reports/Goal effect report.md`.
- `test_daily_adjustments.py`, `test_weekly_progression.py`, `test_gentle_caps.py`, `test_flexibility_progression.py` and `test_streaks.py` — synthetic software conformance tests (88 tests on 27 Nov 2026). These are not clinical validation.
- `Implementation_Contract.md` — current input/output contract, user choices, release gate, and remaining blockers.

Run `..\.venv314\Scripts\python.exe -m unittest discover -p "test_*.py" -v` from this folder (on macOS or Linux, `python3 -m unittest discover -p "test_*.py" -v`). Production calls must keep the approval gate enabled: the daily evaluator rejects any planned item whose supplied exercise record is not marked `review="approved"`. The unit tests use a small synthetic library containing both approved and draft records; the project exercise library is maintained separately in `Exercise library/exercises.json`.
