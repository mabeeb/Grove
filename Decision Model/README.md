# Decision Model reference modules

- The API (`apps/api/main.py`) runs these modules: `POST /v1/checkin/evaluate`, `/v1/progression/*` and `/v1/streaks`.
- `daily_adjustments.py` — evaluates check-in responses and identifies keep/replace/shorten/rest actions. It does not choose an exercise replacement.
- `weekly_progression.py` — closes a week, updates review counters, applies user-approved step transitions, and returns dose-policy descriptors.
- `streaks.py` — session and week streaks (the rules in build guide section 9).
- `model_test_report.py` and `goal_effect_report.py` — run 400 made-up people through the whole model and write `Reports/Model test report.md` and `Reports/Goal effect report.md`.
- `make_parity_cases.py` — writes `parity/checkin_cases.json` and `parity/move_feedback_cases.json`, the shared cases that keep the app's offline copies of the check-in and rate-a-move rules giving the same answers (the app's `utils/__tests__/parity.test.ts`). Run it after changing either module; `test_parity_cases.py` fails until you do.
- `test_daily_adjustments.py`, `test_weekly_progression.py`, `test_gentle_caps.py`, `test_flexibility_progression.py`, `test_streaks.py` and `test_parity_cases.py` — synthetic software conformance tests (89 tests on 28 Nov 2026). These are not clinical validation.
- `Implementation_Contract.md` — current input/output contract, user choices, release gate, and remaining blockers.

Run `../.venv314/bin/python -m unittest discover -p "test_*.py" -v` from this folder (on Windows, `..\.venv314\Scripts\python.exe`). Production calls must keep the approval gate enabled: the daily evaluator rejects any planned item whose supplied exercise record is not marked `review="approved"`. The unit tests use a small synthetic library containing both approved and draft records; the project exercise library is maintained separately in `Exercise library/exercises.json`.
