# Decision Model reference modules

- `daily_adjustments.py` — evaluates check-in responses and identifies keep/replace/shorten/rest actions. It does not choose an exercise replacement.
- `weekly_progression.py` — closes a week, updates review counters, applies user-approved step transitions, and returns dose-policy descriptors.
- `test_daily_adjustments.py` and `test_weekly_progression.py` — synthetic software conformance tests. These are not clinical validation.
- `Implementation_Contract.md` — current input/output contract, user choices, release gate, and remaining blockers.

Run `python -m unittest discover -p 'test_*.py' -v` from this folder. Production calls must keep the approval gate enabled: the daily evaluator rejects any planned item whose supplied exercise record is not marked `review="approved"`. The unit tests use a small synthetic library containing both approved and draft records; the project exercise library is maintained separately in `Exercise library/exercises.json`.
