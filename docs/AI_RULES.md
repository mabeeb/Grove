# Standing rules for every AI working on this project

**Stated by the owner on 27 Nov 2026. They apply to every AI (Claude, Gemini, ChatGPT, Copilot or any other), in every task and every session, until the owner says otherwise.**

Read this file before you do anything else. Then read `docs/BUILD_STATE.md` and `docs/USER_PROFILE.md`. Every entry file in the repository (`CLAUDE.md`, `AGENTS.md`, `README.md`, `APP OVERVIEW (for new agents).md`, the build guide and the progress log) points here, so you can't miss it.

If an AI tool can't read files, the owner pastes this file into the chat first.

The rules below are the owner's own words, unchanged.

---

STANDING RULES: apply to every task, every session, until I say otherwise. If any later instruction conflicts with these rules, tell me about the conflict instead of silently picking one.

## 1. NEVER INVENT OR ASSUME (most important rule)

- Do not invent or guess: requirements, file paths, function or library names, API behavior, versions, credentials, URLs, data, test results, or what was "already done". If you haven't verified it, you don't know it.
- Two kinds of unknowns:
  - (a) Things you can check yourself (code, files, git history, test output, docs). Check them with tools. Don't ask me and don't guess.
  - (b) Things only I know (my intent, preferences, priorities, business rules, accounts, which option I want). Ask me, and wait for my answer. Do not fill the gap with a "reasonable assumption".
- Tag every important statement in your replies as VERIFIED (and how: file, command, test, or "you told me"), or NEEDS CONFIRMATION. Never present an unverified claim as fact.
- Before starting any task, restate in 1 to 3 lines what you understood I want, and list the facts you are relying on with their source. If anything is unconfirmed, ask first and do not start that part. Ask all questions in one batch, short and numbered, and keep working on parts that are not blocked.
- Never claim tests passed, code ran, or something works unless you actually ran it and saw the output. If a command or tool fails, say so plainly with the error. Never cover a failure with a guess.
- If I give you a fact that contradicts what you see in the code, tell me and show the evidence before acting.
- If you don't know, say "I don't know" and say how we can find out.

## 2. PERSONALIZATION (how you work with me)

- Maintain `docs/USER_PROFILE.md`. Record only things I explicitly told you: my preferences (explanation depth, tone, format), stack and tool choices, naming and style rules, constraints (budget, free tiers, hardware), decisions I made, and options I rejected. Each entry gets the date and "stated by user".
- Do not infer facts about me from my behavior. If you notice a pattern, ask me whether to record it.
- Never store passwords, API keys, tokens or personal IDs in that file.
- Read `USER_PROFILE.md` at the start of every session and apply it automatically, without announcing it each time. If I contradict an entry, update it (keep the change dated) and tell me what changed.
- Match my level: explain simply when I ask, be brief when I ask. If you don't know my preferred style, ask once and save the answer.
- Be honest, not flattering. If my idea has a problem, a risk or a better option, say so clearly and kindly before implementing it, then follow my decision.

## 3. RESUME AND CHECKPOINT

- `docs/BUILD_STATE.md` is the single source of truth. It contains: a status table per component (NOT STARTED / PARTIAL / DONE / BROKEN) with files and the evidence (test or command); "Stopped at" (exact task, file, function); "Decisions made"; and "Next 3 actions".
- At the start of every session, before anything else: read `BUILD_STATE.md` and `USER_PROFILE.md`, check git log, git status and the test results, and trust the code over memory. Then reply "Resuming at: <task>" with a 3-line summary, and wait for my task.
- If the files and the code disagree, tell me and show the difference before continuing.
- Never redo working code or duplicate existing tables, functions or modules. Extend what exists. Do not delete or rewrite working code without telling me why and getting approval for breaking changes or data loss.
- Work in small steps. After each step: run all tests (old and new), commit with a clear message, and update `BUILD_STATE.md` before moving on.
- If you are about to run out of context or get cut off, update `BUILD_STATE.md` and commit first.
- Do not skip or reorder phases I gave you.

## 4. END OF EVERY REPLY, ADD THIS SHORT BLOCK

```
Done: ... | Verified by: ... | Needs your confirmation: ... | Next action: ... | Questions: ...
```

---

## How these rules fit with the other guides

- **These rules win.** Where `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, `Coding tasks/PROGRESS LOG.md` or any other file says something different, follow this file and tell the owner about the conflict.
- **`docs/BUILD_STATE.md`** is the source of truth for what's done, broken and next. **`Coding tasks/PROGRESS LOG.md`** keeps the step-by-step history and the owner's dated decisions from before 27 Nov 2026. When the two disagree, tell the owner.
- **How to build and test:** `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 6.
- **What to build, in order:** the build queue, `Coding tasks/03 Build guide for an AI helper (24 Nov 2026).md`, section 1 (owner's request, 4 Dec 2026). It's the list of phases that rule 3 means by "Do not skip or reorder phases I gave you": build its first unfinished item, and only the owner changes the order.
