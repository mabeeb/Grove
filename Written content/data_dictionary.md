# Data dictionary and import notes

## Canonical app data

- `exercises.json` is copied from the supplied Exercise library folder without schema changes (58 records, version `0.1-draft`). It contains tags and filter inputs used by the app. `review` remains `draft` for every exercise.
- `templates.json` is copied from the supplied Plan templates folder without schema changes (8 design definitions expanded by the supplied tool into 24 family × day-count × level plans).
- `exercise_content.json` contains the generated learner-facing text, keyed by the same stable exercise IDs. It is deliberately separate from app metadata so the app team can map it to their content model without mixing schemas.
- `exercise_library_review.csv` is a review export of the canonical exercise tags; JSON-valued fields are serialized as JSON strings.
- `lessons.json` contains 25 lesson records with stable lesson IDs, module, linked exercise IDs, subtopic text, quiz choices, correct-answer IDs, explanations, source URLs, and review flags. `Lessons.md` is the readable rendering.

## Exercise tag fields

| Field | Purpose |
|---|---|
| `id`, `name` | Stable content key and display name. Preserve IDs; copy headings are linked by ID. |
| `category`, `roles`, `group`, `family`, `rank`, `difficulty` | App placement, day themes, substitutions, and progression. |
| `primary`, `secondary` | Body-area load tags used by coverage and check-in logic; secondary values include load level. |
| `position`, `floor_work`, `balance`, `balance_supported` | Position, floor access, and balance filters. |
| `impact`, `noise`, `space`, `equipment` | Environment and equipment filters. |
| `format`, `seated_ok`, `seated_version` | Dose display and supported/seated options. |
| `cautions`, `free_exercise_db`, `review` | Content review points, external comparison reference, and release state. |

For the full intended meanings and filtering behavior, see `Project/Exercise library/Library fields.md` and the source scripts. The canonical schema in the supplied JSON and scripts is authoritative if this summary differs.

## Lesson fields

Each `lessons.json` record has `id`, `title`, `module`, `exercise_ids`, `subtopics` (title and text), `quiz` (question, three labeled options, answer ID, explanation), `source_urls`, `review_flags`, and `review_status`. Preserve the `[CHECK]` review flags; do not silently delete unresolved safety or implementation questions.

## Plan template fields

`templates.json` stores timing, session-length targets, warm-ups, cool-downs, and 8 base designs; inherited designs expand to the complete 24-plan set. Dose strings live inside each plan slot. Use `template_tools.py` and `plan_picker.py` rather than inventing or normalizing a new plan schema.

## Import order

1. Import `exercises.json` preserving IDs and all draft/review fields.
2. Map `exercise_content.json.records[*].id` to the exercise record; do not overwrite canonical tags with write-up metadata.
3. Import `templates.json` only into a compatible plan engine after confirming its expected schema and version.
4. Keep source files, validation reports, and license notes available to reviewers. Do not interpret a passing structural test as clinical approval.
