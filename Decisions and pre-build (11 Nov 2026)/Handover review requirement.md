# Mandatory handover and ZIP-review note

For this project, every handover must include:

- The exact point where the previous work stopped, including the last open question and what the user has or has not confirmed.
- A complete inventory of every ZIP member, including nested archives, folders, data, code, tests, docs, media, rendered pages, and embedded transcript attachments.
- A file-by-file review log stating what each item contains, whether it is current or historical, what was checked, and any gap/contradiction. For data, report schema, record counts, and validation status. For code, inspect statically and distinguish review from execution. For image/PDF/video assets, inspect the pages/frames rather than only noting filenames.
- Explicit identification of duplicates, placeholders, empty files, stale copies, referenced-but-absent files, and attachments whose contents were not exported.
- The unchanged original input archives, plus a verified handover ZIP; do not silently overwrite originals.
- Test results with dates and scope. Label inherited/report-only results; do not present them as rerun if they were not rerun.
- A next-step checklist and explicit safety/legal/reviewer gates.

Do not continue feature work until the archive inventory and review requirement have been addressed. If any item cannot be inspected fully (e.g., only a screenshot or diff reference was exported), say exactly what is visible and what source is still missing; do not claim a full review of unavailable content.
