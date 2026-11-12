# Handover Process

Workout App · how to continue in a new chat, and how to make the next handover · updated 9 Nov 2026 (v6), and 11 Nov 2026 (your review requirement, and the 11 Nov merge)

A handover packs the project so a new chat, or a new person, can pick up exactly where the last one stopped. v5 (8 Nov) came from your other chat; v6 (9 Nov) came from the Claude desktop app. Keep the same steps and names each time so nothing gets lost.

## Part 1: Continue in a new chat

### Option A: Claude desktop app, Code tab (recommended)

1. Open the Code tab and choose the folder `C:\Users\HP\Downloads\Workout App` as the working folder. The chat can then read and change the files directly, so nothing needs uploading.
2. Paste the opening message below.
3. Give it the design canvas link if the work touches screens: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE

### Option B: a chat that needs uploads (claude.ai or another assistant)

1. Upload the newest handoff zip, for example `Workout-App-Handoff-2026-11-09-v6.zip`.
2. If the zip is too big:
   - upload `README_HANDOFF.md`, `Conversation_Transcript.txt` and `Docs/Work log`;
   - then the `Workout App Project` folder zipped on its own (without `Older versions`, `Sources` PDFs and the UI/UX zip);
   - then anything else the task needs.
3. Paste the opening message below.
4. Online links (the canvas) may not open in other chats. The downloaded copy is in `Online documents/`, and the screens are also in the UI/UX zip and PDF.

### Opening message (copy and paste)

> This is my workout app project. Read `README_HANDOFF.md` first, then `Docs/Work log 7-9 Nov 2026.md`, then `Workout App Project/Start here.md`. I write all the code myself; your job is to design, guide, check, and keep the documents up to date. Don't change project files or the design canvas without telling me what you'll change first. The newest rules are in `Home equipment and new features (9 Nov 2026).md`; the open questions are in `Start here.md`. When you've read them, tell me where we stopped and what you'd do next.

### What the new chat should check first

- The 60 unit tests and `Decision Model/model_test_report.py` still pass, or give the known results: 3 open bugs.
- `Start here.md` "Open questions" still lists what's open. Anything decided since should be marked decided, with the date.
- The design canvas version: the last one published on 9 Nov was 76. If the canvas is newer, someone changed it, so read it before publishing over it.

## Part 2: Make the next handover

Do these in order. Name the package `Workout-App-Handoff-YYYY-MM-DD-vN` (next: v7).

**Required in every handover (your rule from 11 Nov 2026; see `Decisions and pre-build (11 Nov 2026)/Handover review requirement.md`):**
- **Where it stopped:** exactly where work stopped, including the last open question and what you have or haven't confirmed.
- **A file-by-file review of every zip member:** nested zips, data, code, tests, documents, images and rendered pages included. For each item: what it is, whether it's current or historical, what was checked, and any gap or contradiction.
  - **Data:** give the schema, record counts and validation status.
  - **Code:** say whether it was only read or also run.
  - **Images and PDFs:** look at the pages, not just the file names.
- **Problem files called out:** duplicates, placeholders, empty files, stale copies, and files that are referenced but missing.
- **Originals unchanged:** keep the original input zips as they were, and add a verified handover zip; never silently overwrite.
- **Test results:** give dates and scope. Mark inherited results "not rerun".
- **Next steps:** a checklist, with the safety, legal and reviewer gates.
- **Order of work:** finish the review before starting new feature work. If something can't be inspected fully, say exactly what was visible and what's missing.

| # | Step | How | Check |
| --- | --- | --- | --- |
| 1 | Run every check | The test commands in `README_HANDOFF.md`, plus `python model_test_report.py` | Note the results; any new failure goes in the README |
| 2 | Export the conversation | Desktop app: session menu › Export (or ask the chat to export it). Other chats: copy or download the conversation | Turn it into a readable `Conversation_Transcript.txt`: your messages and the replies, without tool output |
| 3 | List what changed | Compare the project with the last handoff's copy, file by file (checksums) | Write `Docs/vN change log.md`: added, changed, removed, and why |
| 3b | Review every incoming zip | For each zip received since the last handover (for example from another chat), list and review every member | Write `Docs/File-by-file review.md` as the rule above says; keep the original zips in `Original inputs/` |
| 4 | Download the online documents | The design canvas (and any other online document for the app) | Compare with the local `Design source/screens`: same file count and sizes, or byte-for-byte |
| 5 | Save the test data | `Decision Model/Reports/Model test data/` plus the report | Copy into `Test data/` |
| 6 | Write the documents | `README_HANDOFF.md` (start here, what's new, results, next steps, layout), `Docs/Work log`, the change log, the test analysis | Word copies in `Docs/` for sharing |
| 7 | Update the project's own guides | `Start here.md`, this file, and the "updated" dates | Open questions current; decided items marked |
| 8 | Pack it | Folder layout below; the previous handoff zip goes in `Previous handoffs/` unchanged | Open the zip and count the files |

### Folder layout (keep it the same every time)

```
Workout-App-Handoff-YYYY-MM-DD-vN/
  README_HANDOFF.md
  HANDOVER PROCESS.md
  Conversation_Transcript.txt
  Docs/                 work log, change log, model test analysis (.md and .docx)
  Test data/            the model test data, report and script
  Workout App Project/  the whole project as it is now
  Online documents/     the design canvas, downloaded, with its link
  Previous handoffs/    the last handoff zip, unchanged
  Original inputs/      zips received from elsewhere since the last handover, unchanged
```

**Two lines of work:** your other chat and this desktop app both made handovers (v5 and "11 Nov v2" from the other chat; v6 from here). Before starting work in either place, bring in the other side's newest handover first, so neither works from an old copy. The 11 Nov one never saw v6, and had to be merged by hand.

### Rules

- **Never edit an old handoff.** Make a new version and keep the old zip inside it.
- **Keep the old files:** the project's `Older versions` folder holds files that a merge replaced.
- **Health data:** the made-up test people aren't real. Never put real users' answers in a handover.
- **Status line:** every README says what's not approved yet. Until the trainer review, that means everything that gives health or exercise advice.
