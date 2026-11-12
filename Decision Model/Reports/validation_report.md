# Validation report — v4 engineering candidate

## Checks run

- Exercise records: **58**, unique; generated exercise-content IDs match all **58** records.
- Exercise-library structural check: **0 tag problems**; all 58 records remain `draft`.
- Template source designs: **8**; expanded plans: **24**.
- Template validation: **0 plan issues**, **0 swap-test gaps**, **0 trimming problems**.
- Initial-plan picker: **9 synthetic profiles**, **0 reported plan-fit/filter/time problems** in development-only mode.
- Initial-picker regression suite: **23 tests passed**.
- Daily-adjustment and weekly-progression reference suite: **37 tests passed**.
- Python compilation: passed.
- Lessons: **25** drafts, **86** subtopics, **75** quiz questions; **46 review flags** remain.

## Interpretation

The included structural, selected-scenario, regression, and compilation checks passed on this candidate. They do **not** prove clinical safety, effectiveness, fairness, medical approval, or production readiness. Tests use synthetic fixtures and curated profiles.

Production mode now blocks initial personalized plans containing any exercise not marked `approved`. All supplied exercise records are still `draft`, so the current package intentionally produces no production-mode personalized plan. The command-line profile report is explicitly development-only.

Daily/weekly logic exists as reference Python, not as an integrated app flow. Daily replacement and dose changes still require a host implementation and approved content. Pregnancy routing and the 65+ opt-in remain unresolved review gates. See `Decision_Model_Testing_and_Analysis.md` and `Project/Decision Model/Implementation_Contract.md`.

**Release status: engineering candidate only; not ready for real-user recommendations.**
