# Literature and Decision-Model Review

## Bottom line

The supplied learning outline is represented by 25 lesson drafts, 86 subtopics, and 75 quiz questions. Their structure passes checks, but this is not the final literature set, a full factual/pedagogical review, or clinical approval. The deterministic initial-plan picker has been corrected and passes its current structural/scenario/regression tests. Those results do not establish real-world effectiveness or safety.

See `Decision_Model_Testing_and_Analysis.md` for the test design, exact results, fixes, and remaining model limitations. `decision_model_evidence.json` contains the reproducible evidence record.

## Literature and learning content

### Included or cited

- WHO 2020 physical-activity and sedentary-behaviour guideline book and journal article.
- ACOG's public pregnancy-exercise FAQ and NHS strength-exercise page, referenced in draft lessons.
- PAR-Q+ (Jan 2023) as a reference PDF only; this is not permission for in-app reproduction or digital integration.
- Free Exercise DB records for exercise-name cross-checking only.

The lesson JSON contains 25 lessons, 86 subtopics (69–97 words), 75 quiz items (3 choices, one keyed answer, explanation), and 46 review flags. Twelve lessons cite a URL; the lesson metadata uses three distinct URLs. Structural validation does not verify every health claim, quiz answer, reading level, or the completeness of the source trail.

### Still needed before launch

1. **ACOG Committee Opinion 804** — absent from the supplied source folder. Review the official guidance and have a pregnancy clinician approve the app's warning-sign list, stop flow, and language. The public FAQ is not a substitute for this requested review. [Official ACOG page](https://www.acog.org/clinical/guidance/committee-opinion/2020/04/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period)
2. **UNC Otago Exercise Program manual** — absent. Review the 65+ balance/strength exercise choices, support options, and progression with a qualified older-adult exercise professional. [Manual PDF](https://www.med.unc.edu/aging/cgwep/wp-content/uploads/sites/865/2024/04/Otago-Guide-for-PT_April-2024-update.pdf)
3. **Nigeria Data Protection Act 2023 and jurisdiction-specific legal review** — absent. Review teen accounts, full date-of-birth collection, health-data processing, consent, and server sync with local counsel. [Official Act PDF](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf)
4. **Exercise-specific review:** all 58 canonical exercise records remain `draft`. The bundled name cross-check found 17 matches (11 exact, 6 similar) and 41 unmatched entries. A name match does not validate movement technique, cueing, dose, replacement suitability, or contraindications. Review each item with a qualified trainer/physiotherapist.
5. **PAR-Q+ permission:** obtain written authorization before digital integration, reproduction, or modification; otherwise use a separately reviewed screening flow. [Current terms](https://eparmedx.com/about/terms-and-conditions/)
6. **WHO licence:** the guideline book is CC BY-NC-SA 3.0 IGO. Preserve attribution and confirm commercial adaptation/embedding is permitted for the intended use. [WHO publication](https://www.who.int/publications/i/item/9789240015128)

No extra lesson module is clearly required by the supplied outline at this stage. Product/UI copy still needs review for “Why this plan,” no-plan/clearance and stop messages, privacy/health-sync consent, reminder permissions, and progression results. These are product content and review tasks, not necessarily new lessons.

## Decision model status

The picker is a deterministic initial-plan selector, not an AI model. The current candidate passes the 58-record library check, 24-plan validation, 9 synthetic picker scenarios, and 21 decision-model regression test methods. The regression tests and evidence record are described in `Decision_Model_Testing_and_Analysis.md`.

The v4 candidate fixes known initial-picker issues, adds a production release gate for unapproved exercises, and includes reference Python modules for daily check-in decisions and weekly progression. These modules pass synthetic conformance tests but are not integrated into the mobile app; exact dose transformations and substitute selection remain application work. Remaining gates include professional definition of the 65+ exercise-tag allowlist and pregnancy-question routing. No real-user outcome data were supplied; effectiveness, fairness, and clinical safety remain unestablished. See `Decision_Model_Testing_and_Analysis.md` and `Project/Decision Model/Implementation_Contract.md` for current scope.

## Source gaps

The supplied folder includes WHO, PAR-Q+, and the Free Exercise DB. The named ACOG Committee Opinion 804, UNC Otago manual, and Nigeria Data Protection Act are not included. `Sources.md` records licensing and scope notes. All external sources are background or review inputs, not approval of app-specific eligibility, dose, screening, or substitution rules.
