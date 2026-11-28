# Handover Process

> **Every AI: read `docs/AI_RULES.md` first** (the owner's standing rules; they win over this file), then `docs/BUILD_STATE.md` (the single source of truth for status) and `docs/USER_PROFILE.md`.

Workout App · how to continue in a new chat, and how to make the next handover · updated 9 Nov 2026 (v6), 11 Nov 2026 (your review requirement, and the 11 Nov merge), and 12 Nov 2026 (GitHub)

A handover packs the project so a new chat, or a new person, can pick up exactly where the last one stopped. v5 (8 Nov) came from your other chat; v6 (9 Nov) came from the Claude desktop app. Keep the same steps and names each time so nothing gets lost.

**Since 12 Nov 2026 the project is on GitHub**, in a private repository: https://github.com/mabeeb/workout-app
- It's now the main way to share the project: give a chat the link instead of uploading files.
- Git saves every version, so nothing is lost between chats.
- Zip handovers are still useful as archives, and for chats that can't reach GitHub.
- **Not in GitHub:**
  - the screens zip and PDF: rebuild them with `"Design source/tools/refresh_download.sh"` (Linux) when needed;
  - `.venv314` and `node_modules`: recreate them with `./start-workout-app.sh`, or by hand (build guide section 6.0).
- **Removed 14 Nov 2026:** the old "Older versions" folders and handover zips. Git's history (from 12 Nov) keeps every version from now on.

## Part 1: Continue in a new chat

### Option 0: GitHub (recommended since 12 Nov 2026)

1. **Claude desktop app:** open the Code tab with the project folder (on Linux since 27 Nov 2026; until then `C:\Users\HP\Downloads\Workout App\Workout App Project` on Windows). It's already a Git repository linked to GitHub. Ask the chat to run `git pull` first, so it starts from the newest version.
2. **Gemini or another AI:**
   - The repository is private, so the AI needs access first. Use its option to import code from GitHub and connect your GitHub account once.
   - Then give it the link, and the opening message below.
   - If it can't connect, paste `docs/AI_RULES.md`, `docs/BUILD_STATE.md` and `README.md` into the chat instead.
3. **Ending a session:** save everything to GitHub (`git add -A`, `git commit -m "what changed"`, `git push`), so the next chat sees it.
4. **Checking code another AI helped with:** push it (best on a branch, with a pull request), then ask Claude to review the latest commits or the pull request against `Plan engine.md` and the tests.

### Option A: Claude desktop app, Code tab, without GitHub

1. Open the Code tab and choose the project folder as the working folder (on Linux it's in `~/Downloads` since 27 Nov 2026; on the old Windows computer it was `C:\Users\HP\Downloads\Workout App`). The chat can then read and change the files directly, so nothing needs uploading.
2. Paste the opening message below.
3. Give it the design canvas link if the work touches screens: https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE

### Option B: a chat that needs uploads (claude.ai or another assistant)

1. Upload the newest handoff zip, for example `Workout-App-Handoff-2026-11-09-v6.zip`.
2. If the zip is too big:
   - upload `README_HANDOFF.md`, `Conversation_Transcript.txt` and `Docs/Work log`;
   - then the `Workout App Project` folder zipped on its own (without the `Sources` PDFs, `venv` and `node_modules`);
   - then anything else the task needs.
3. Paste the opening message below.
4. Online links (the canvas) may not open in other chats. The screens are also in `Design source/screens/` as HTML, and an offline copy can be rebuilt with `"Design source/tools/refresh_download.sh"`.

### Opening message (copy and paste)

> This is my workout app project (GitHub: https://github.com/mabeeb/workout-app). Read `docs/AI_RULES.md` first and follow it, then `docs/BUILD_STATE.md`, `docs/USER_PROFILE.md`, `APP OVERVIEW (for new agents).md`, `README.md` and `Start here.md`. I build it by vibe coding: you give me the code one small step at a time (the file path, the complete file, and how to test it), and I paste it into VS Code. You also design, check, and keep the documents up to date. Don't change project files or the design canvas without telling me what you'll change first. The newest decisions are in `Decisions and pre-build (11 Nov 2026)/` and at the top of `Design decisions (7 Nov 2026).md`; the open questions are in `Start here.md`. When you've read them, tell me where we stopped and what you'd do next.

For a zip handover instead of GitHub, change the first sentence to: "Read `README_HANDOFF.md` first, then the work log in `Docs/`, then `Workout App Project/Start here.md`."

### What the new chat should check first

- **The newest version:** `git pull`, then `git log --oneline -5`. This shows what changed last.
- **The tests:** the 167 tests in `Plan templates`, the 89 in `Decision Model`, the 6 API tests and the 175 app tests pass (28 Nov 2026), and `Decision Model/model_test_report.py` gives the known results. The commands: build guide section 6.2. Known problems: `docs/BUILD_STATE.md`.
- **Open questions:** `Start here.md` still lists what's open. Anything decided since should be marked decided, with the date.
- **The design canvas:** the last version published on 12 Nov was 81 (Wall and Doorway pre-ticked). If the canvas is newer, someone changed it, so read it before publishing over it.

## Part 2: Make the next handover

Do these in order. Name the package `Workout-App-Handoff-YYYY-MM-DD-vN` (next: v7).

**With GitHub (since 12 Nov 2026):**
1. Commit and push everything first.
2. Mark the handover with a tag, so it can always be found:
   ```
   git tag handover-v7
   git push --tags
   ```
3. Put the GitHub link and the tag name in `README_HANDOFF.md`.

The zip is still made as below: it holds what GitHub doesn't, such as the screens download, the transcript and the downloaded canvas.

**Required in every handover (your rule from 11 Nov 2026):**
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

**With GitHub, this is simpler:** every chat, and every AI, starts with `git pull` and ends with `git push`. If two of them changed the same file, Git says so instead of one silently overwriting the other.

### Rules

- **Never edit an old handoff.** Make a new version and keep the old zip inside it.
- **Old versions live in Git:** commit before and after a merge, so the history holds every replaced file; no `Older versions` folders are needed.
- **Health data:** the made-up test people aren't real. Never put real users' answers in a handover.
- **Status line:** every README says what's not approved yet. Until the trainer review, that means everything that gives health or exercise advice.
- **GitHub:**
  - Never commit passwords, keys or `.env` files (`.gitignore` blocks the usual ones).
  - Never force-push to `main`.
  - Keep the repository private unless you decide otherwise.
