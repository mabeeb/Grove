# Decision Model reference modules

- `daily_adjustments.py` — evaluates check-in responses and identifies keep/replace/shorten/rest actions. It does not choose an exercise replacement.
- `weekly_progression.py` — closes a week, updates review counters, applies user-approved step transitions, and returns dose-policy descriptors.
- `test_daily_adjustments.py` and `test_weekly_progression.py` — synthetic software conformance tests. These are not clinical validation.
- `Implementation_Contract.md` — current input/output contract, user choices, release gate, and remaining blockers.

Run `python -m unittest discover -p 'test_*.py' -v` from this folder. Production use must keep the approval gate enabled. The sample library has no approved exercises yet, so the daily engine blocks its current content by default.
