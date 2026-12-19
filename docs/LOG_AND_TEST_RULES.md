# MANDATORY: the build log and the test list

These rules are for every AI that works on any of my projects (Gemini, Claude, ChatGPT or another). They apply in every project, every chat and every step, until I say otherwise. I shouldn't have to remind you. If a project already has files that do the same job, use those and don't make second ones (section 9).

**The idea:** a chat can end, be deleted or run out of space at any moment. Everything that matters must therefore be in the project itself: what was built, why, how it was checked, what is next, and what I still have to test. Another AI must be able to carry on from the files alone.

---

## 1. What must always exist in the project

| File | What it is | Who changes it |
| --- | --- | --- |
| `docs/BUILD_LOG.md` | The build document: the plan, the status, decisions, and the log of every step | The AI, after every step |
| `docs/THINGS_TO_TEST.md` | What I have to test, with tick boxes | The AI adds lines. I tick them and write problems |
| `docs/testlist.py` | Opens the test list as a page with ✓ Works and ✗ Problem buttons (section 10) | Nobody |

If one is missing, make it before any other work, and fill it with what is really in the project, not with guesses.

## 2. At the start of every chat

1. Read `docs/BUILD_LOG.md` and `docs/THINGS_TO_TEST.md`, and look at `git log --oneline -5` and `git status -s`.
2. **Problems come first.** Every line marked `PROBLEM` in the test list is fixed before new work.
3. Compare the log with the code. If they disagree, trust the code, tell me the difference, and correct the log.
4. Answer with: "Resuming at: ...", three lines on where we are, how many tests are left and how many problems there are. Then wait.

## 3. After every step (a step isn't done until all of this is done)

1. The automatic tests ran, and you saw the result. If you can't run anything yourself, I ran your command and pasted the result.
2. `docs/BUILD_LOG.md` has a new entry, and the status table and "Next" are right.
3. `docs/THINGS_TO_TEST.md` has a line for **everything I can now see, press or receive** because of this step, and the lines that are no longer true are changed or taken out.
4. You gave me one command that commits these files **together with the code of the same step**.

Never say "I'll update the log later". Never put several steps in one late entry.

## 4. The build log: `docs/BUILD_LOG.md`

Keep exactly this order. Plain words, short lines, real dates.

```
# <Project>: build log

**What it is:** one or two sentences. **Branch:** ... **Start it:** `command` **Test it:** `command`

## Where we are
**Resume at:** the exact task, file and next action.
**Waiting for the owner:** numbered questions and words that need an OK (or "nothing").

## The plan (only the owner changes the order)
| # | Item | Status | Proof |
| 1 | ... | NOT STARTED / IN PROGRESS / BUILT / TESTED BY OWNER / BROKEN | commit, test or file |

## Next 3 actions
1. ...

## Decisions
| Date | Decision | Who decided, in their words |

## Known problems
| Since | What happens | What we know |

## Log (newest first)
### <date, time>: <what was built, in plain words>
- **Asked:** what the owner asked for, in their words.
- **Built:** what it does now, as a user sees it.
- **Files:** the important ones, new or changed.
- **Checked:** the exact tests and their numbers. **Not checked:** what nobody has tried yet.
- **Commit:** its code, or "not committed yet".
```

**Rules for it**
- Mark each important fact **VERIFIED** (and how) or **NEEDS CONFIRMATION**. Never write that something works if nobody saw it work.
- "BUILT" means made and tested by the machine. Only I can make it "TESTED BY OWNER", by ticking its lines in the test list.
- Log entries are never rewritten afterwards. If something turns out different, write a new entry. The parts above the log are always kept up to date.
- Put every decision of mine in the table, with the date and my own words. Also what I refused.
- When the log has more than about 60 entries, move the oldest, unchanged, to `docs/log/<year-month>.md` and say so at the bottom.
- **Never** in here: passwords, keys, tokens, codes, or private data of real people.

## 5. The test list: `docs/THINGS_TO_TEST.md`

```
# <Project>: things to test

Nothing here is urgent. Press Works when it works. If it doesn't, press Problem and write what you saw.

## What is left
- [ ] The big things that are still to come, in order

## Before you start
How to start the project: the command in a code block, the address to open, the practice account to use, and what is never touched.

## <Part of the project, for example Admin site>
### <Page or function>
- [ ] Do this: you should see that
```

**How to write a line**
- One thing to do and the exact result: "Turn **New sign-ups** off and reload the app: Create account says sign-ups are closed." Not: "Test settings."
- Use the words that are on the screen, in **bold**. No technical words, file names or code in a line.
- Simple first, then what can go wrong: a wrong password, an empty box, no internet, twice quickly, the phone size, going back.
- In the order in which someone would really use it, so that one line prepares the next.
- Anything that deletes, pays, sends to real people or can't be undone starts with a warning: use a spare account.
- Say it when a line needs something special (a second phone, another person, a real email).
- One line fits on two lines of a phone. Split it if it doesn't.
- Never two lines with exactly the same words.

**The three states, exactly like this, because `testlist.py` reads them**

```
- [ ] Not tested yet
- [x] Works
- [ ] Doesn't work
  - PROBLEM (19 Dec 2026): what I saw
```

**Rules for it**
- **Only I tick.** You never write `[x]`, not even when your own tests pass.
- When you have fixed a problem: take out its `PROBLEM` line, leave the box empty so I test it again, and write the problem and the fix in the build log.
- When you change something I had already ticked, make the box empty again and tell me which lines.
- Don't reword my lines or my notes. Change a line only when what it describes has changed.
- Words on the screen or in an email that need my OK get their own part, "Wording waiting for your OK", with the exact words.

## 6. How I use it

I open the list with one command, from the project's main folder:

```
python3 docs/testlist.py
```

A page opens with ✓ **Works** and ✗ **Problem** on every line. Everything is saved in `docs/THINGS_TO_TEST.md` at once. **Copy for the AI** copies my results, and I paste them in the chat. When you get such a message (it starts with "TEST RESULTS"):

1. Repeat the problems in one short list, the worst first. Danger, lost data and private data that can be seen come first, then what stops people, then looks.
2. Find the real cause in the code. Don't guess. Ask at most 3 short questions, only if you can't go on without them.
3. Fix them one by one, with an automatic test that would have caught each.
4. Update both files, and tell me exactly which lines to test again.

## 7. If you can't open my files

Then you work through me, with one bash command at a time:

- **To read:** a command that shows the files. I paste the result or upload it.
- **To change:** a command that makes the change itself. New files whole; in existing files exact replacements that stop when the text isn't found. I never edit by hand.
- The command for a step also updates `docs/BUILD_LOG.md` and `docs/THINGS_TO_TEST.md`, so the log can't be forgotten.
- Before the chat gets too long, or when I say "hand over", give me a command that brings both files up to date, and tell me what to give the next AI.

Never ask to see passwords, keys, `.env` files, private databases or tokens.

## 8. The end of every answer

```
Done: ... | Checked by: ... | Needs your OK: ... | Next: ... | To test: <number> new lines, <number> left, <number> problems | Questions: ...
```

Short and plain. I'm not a programmer, and I answer like "1 yes 2 no".

## 9. If the project already has such files

Keep them, and use them in the same way. In the project **Grove** (`~/Documents/workout-app`): the build log is `docs/BUILD_STATE.md` with the queue in `Coding tasks/06 Finish plan with direct instructions (10 Dec 2026).md`, my preferences are in `docs/USER_PROFILE.md`, and `docs/AI_RULES.md` wins over everything. Don't make a `BUILD_LOG.md` there.

## 10. Setting it up in a project (once)

Give me this command. It adds the page with the tick boxes, and empty files only where there are none yet. Put the project's folder in the first line.

```
cd ~/Documents/MY-PROJECT && mkdir -p docs && { [ -e docs/BUILD_LOG.md ] || printf '# Project: build log\n\n**What it is:** to fill in.\n\n## Where we are\n\n## The plan (only the owner changes the order)\n\n## Next 3 actions\n\n## Decisions\n\n## Known problems\n\n## Log (newest first)\n' > docs/BUILD_LOG.md; } && { [ -e docs/THINGS_TO_TEST.md ] || printf '# Project: things to test\n\n## What is left\n\n## Before you start\n\n' > docs/THINGS_TO_TEST.md; } && cat > docs/testlist.py <<'TESTLIST'
#!/usr/bin/env python3
"""Opens docs/THINGS_TO_TEST.md as a page with tick boxes. Every tick and note is saved in that file.

    python3 docs/testlist.py                     from the project's main folder
    python3 docs/testlist.py path/to/THINGS_TO_TEST.md

Needs nothing but Python 3.8. Only this computer can open the page. Stop it with Ctrl+C.
"""
import datetime, html, json, os, re, secrets, sys, threading, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

FILE = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/THINGS_TO_TEST.md").resolve()
PORT = int(os.environ.get("TESTLIST_PORT", "8090"))
KEY, LOCK = secrets.token_urlsafe(16), threading.Lock()
ITEM = re.compile(r"^(\s*)- \[([ xX])\] (.*)$")
NOTE = re.compile(r"^\s+- PROBLEM(?: \(([^)]*)\))?: ?(.*)$")


def words(text):
    out = html.escape(text, quote=False)
    out = re.sub(r"`([^`]+)`", r"<code>\1</code>", out)
    out = re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", out)
    out = re.sub(r"\[([^\]]+)\]\((https?://[^)\s\"]+)\)", r'<a href="\2" target="_blank" rel="noreferrer">\1</a>', out)
    return re.sub(r"(?<![\"=>])(https?://[^\s<)]*[^\s<).,;:])", r'<a href="\1" target="_blank" rel="noreferrer">\1</a>', out)


def read():
    lines = FILE.read_text(encoding="utf-8").split("\n")
    parts, i, code, seen = [], 0, None, {}
    while i < len(lines):
        line = lines[i]
        if line.strip().startswith("```"):
            if code is None: code = []
            else: parts.append({"kind": "code", "text": "\n".join(code)}); code = None
        elif code is not None: code.append(line)
        elif ITEM.match(line):
            _, mark, text = ITEM.match(line).groups()
            note = NOTE.match(lines[i + 1]) if i + 1 < len(lines) else None
            seen[text] = seen.get(text, 0) + 1
            parts.append({"kind": "item", "line": i, "text": text, "nth": seen[text], "html": words(text), "state": "problem" if note else "ok" if mark in "xX" else "open",
                          "note": note[2] if note else "", "when": (note[1] or "") if note else ""})
            if note: i += 1
        elif re.match(r"^#{1,6} ", line): parts.append({"kind": "head", "level": len(line) - len(line.lstrip("#")), "html": words(line.lstrip("# "))})
        elif line.strip().startswith("|"):
            if not re.match(r"^[\s|:-]+$", line): parts.append({"kind": "row", "cells": [words(c.strip()) for c in line.strip().strip("|").split("|")]})
        elif line.strip(): parts.append({"kind": "text", "html": words(re.sub(r"^\s*[-*] ", "• ", line))})
        i += 1
    return {"file": str(FILE), "parts": parts}


def save(text, nth, state, note):
    """Looks the line up again by its words, so a list that an AI changed meanwhile isn't damaged."""
    with LOCK:
        lines, count = FILE.read_text(encoding="utf-8").split("\n"), 0
        for i, line in enumerate(lines):
            found = ITEM.match(line)
            if not found or found[3] != text: continue
            count += 1
            if count != nth: continue
            if i + 1 < len(lines) and NOTE.match(lines[i + 1]): del lines[i + 1]
            lines[i] = f"{found[1]}- [{'x' if state == 'ok' else ' '}] {text}"
            if state == "problem":
                today = datetime.date.today()
                lines.insert(i + 1, f"{found[1]}  - PROBLEM ({today.day} {today:%b %Y}): {' '.join(note.split())[:1000]}")
            part = FILE.with_suffix(".part")
            part.write_text("\n".join(lines), encoding="utf-8")
            part.replace(FILE)
            return True
    return False


PAGE = r"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Things to test</title><style>
:root{--ink:#111827;--ink2:#4b5563;--line:#dbe5e0;--teal:#0b7c72;--red:#b42318;--bg:#ecf5ef}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}
main{max-width:820px;margin:0 auto;padding:20px 16px 90px}p,h1,h2,h3{overflow-wrap:anywhere}h1{font-size:30px;margin:8px 0}h2{font-size:23px;margin:34px 0 8px}h3{font-size:17px;margin:24px 0 8px}p{margin:6px 0;color:var(--ink2)}code{background:#fff;padding:1px 5px;border-radius:6px;font-size:.9em}
.bar{position:sticky;top:0;z-index:2;background:rgba(236,245,239,.95);padding:12px 0;border-bottom:1px solid var(--line);display:flex;gap:8px;flex-wrap:wrap;align-items:center}.bar b{margin-right:auto}.track{flex-basis:100%;height:8px;border-radius:9px;background:#fff;overflow:hidden}.track i{display:block;height:100%;background:var(--teal)}
button{font:600 14px system-ui;min-height:38px;padding:6px 13px;border-radius:12px;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer}button[aria-pressed=true]{border-color:var(--teal);color:var(--teal);box-shadow:0 0 0 3px rgba(13,148,136,.18)}button:focus-visible,textarea:focus-visible{outline:2px solid var(--teal);outline-offset:2px}
.item{display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center;background:#fff;border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:8px 0}.item.ok{opacity:.62}.item.ok .words{text-decoration:line-through}.item.problem{border-color:var(--red)}.item>*{min-width:0}.words{overflow-wrap:anywhere}.marks{display:flex;gap:6px}
.item.ok .yes{background:var(--teal);border-color:var(--teal);color:#fff}.item.problem .no{background:var(--red);border-color:var(--red);color:#fff}.note{grid-column:1/-1}textarea{width:100%;min-height:64px;padding:9px 11px;border-radius:12px;border:1px solid var(--line);font:inherit}.small{font-size:13px;color:var(--ink2)}
pre{background:#12211d;color:#e6fff7;padding:13px;border-radius:14px;overflow-x:auto;font-size:13px}.code{position:relative}.code button{position:absolute;right:8px;top:8px;min-height:30px;padding:2px 10px}.table{overflow-x:auto}table{border-collapse:collapse;background:#fff;border-radius:12px;margin:8px 0}td{border:1px solid var(--line);padding:8px 11px;vertical-align:top}#say{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 16px;border-radius:12px}
@media(max-width:560px){.item{grid-template-columns:minmax(0,1fr)}}</style>
<main><div class="bar"><b id="count"></b><button data-f="all">All</button><button data-f="open">Left</button><button data-f="problem">Problems</button><button id="copy">Copy for the AI</button><div class="track"><i id="fill"></i></div></div><div id="list"></div></main><div id="say" role="status" hidden></div><script>
const KEY='__KEY__',$=s=>document.querySelector(s);let data,filter='all',timer;
const say=t=>{$('#say').textContent=t;$('#say').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#say').hidden=true,2600)};
const put=async t=>{try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}};
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
async function load(){const r=await fetch('/data',{headers:{'X-Key':KEY}});data=await r.json();draw()}
async function mark(p,state,note){const r=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json','X-Key':KEY},body:JSON.stringify({text:p.text,nth:p.nth,state,note:note||''})}).catch(()=>null);if(!r||!r.ok){say(r?'The list has changed. I loaded it again.':'Not saved: the program in the terminal has stopped.');if(r)await load();return}await load();say('Saved')}
function draw(){const items=data.parts.filter(p=>p.kind=='item'),ok=items.filter(p=>p.state=='ok').length,bad=items.filter(p=>p.state=='problem').length;$('#count').textContent=`${ok} of ${items.length} work`+(bad?`, ${bad} ${bad==1?'problem':'problems'}`:'');$('#fill').style.width=(items.length?ok/items.length*100:0)+'%';
document.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f==filter));const list=$('#list');list.textContent='';let heads=[],rows=null;
for(const p of data.parts){if(p.kind!='row')rows=null;if(p.kind=='head'){heads=heads.filter(h=>h.l<p.level);heads.push({l:p.level,e:el('h'+Math.min(p.level,3),'',p.html)});if(filter=='all')list.append(heads.at(-1).e);continue}
if(p.kind!='item'){if(filter!='all')continue;if(p.kind=='code'){const d=el('div','code'),pre=el('pre');pre.textContent=p.text;const b=el('button','','Copy');b.onclick=()=>put(p.text).then(()=>say('Copied'));d.append(pre,b);list.append(d)}else if(p.kind=='row'){if(!rows){const w=el('div','table');rows=el('table');w.append(rows);list.append(w)}const tr=el('tr');p.cells.forEach(c=>tr.append(el('td','',c)));rows.append(tr)}else list.append(el('p','',p.html));continue}
if(filter!='all'&&p.state!=filter)continue;if(filter!='all')heads.forEach(h=>h.e.isConnected||list.append(h.e));
const d=el('div','item '+p.state),m=el('div','marks'),y=el('button','yes','✓ Works'),n=el('button','no','✗ Problem');y.setAttribute('aria-pressed',p.state=='ok');n.setAttribute('aria-pressed',p.state=='problem');y.onclick=()=>mark(p,p.state=='ok'?'open':'ok');
const box=(text)=>{let w=d.querySelector('.note');if(w){w.querySelector('textarea').focus();return}w=el('div','note');const t=el('textarea');t.value=text;t.setAttribute('aria-label','What did you see?');t.placeholder='What did you see? What did you expect?';const s=el('button','','Save'),c=el('button','',p.state=='problem'?'Fixed: test again':'Cancel'),r=el('div','marks');r.style.marginTop='6px';s.onclick=()=>mark(p,'problem',t.value);c.onclick=()=>p.state=='problem'?mark(p,'open'):w.remove();r.append(s,c);w.append(t,r);if(p.when)w.append(el('div','small','Written '+p.when));d.append(w);if(p.state!='problem')t.focus()};
n.onclick=()=>box(p.note);m.append(y,n);d.append(el('div','words',p.html),m);if(p.state=='problem')box(p.note);list.append(d)}
if(filter!='all'&&!list.children.length)list.append(el('p','','Nothing here.'))}
document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;draw()});
$('#copy').onclick=()=>{let h='',out=[];const count={ok:0,open:0,problem:0};for(const p of data.parts){if(p.kind=='head'){const t=el('div','',p.html);h=t.textContent}if(p.kind=='item'){count[p.state]++;if(p.state=='problem')out.push(`- [${h}] ${p.text}\n  What I saw: ${p.note||'(no note)'}`)}}put(`TEST RESULTS from docs/THINGS_TO_TEST.md\nWorks: ${count.ok}. Not tested yet: ${count.open}. Problems: ${count.problem}.\n\n`+(out.length?'Problems:\n'+out.join('\n'):'No problems.')).then(()=>say('Copied. Paste it to the AI.'))};
addEventListener('focus',()=>{if(!document.activeElement||document.activeElement.tagName!='TEXTAREA')load()});load()</script></html>"""


class Page(BaseHTTPRequestHandler):
    def answer(self, code, body, kind="application/json"):
        body = body.encode()
        self.send_response(code)
        for name, value in (("Content-Type", kind + "; charset=utf-8"), ("Content-Length", str(len(body))), ("Cache-Control", "no-store"), ("X-Frame-Options", "DENY"), ("Referrer-Policy", "no-referrer")): self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)

    def allowed(self, key=True):  # another website must not be able to read or tick this list
        return self.headers.get("Host") in (f"127.0.0.1:{PORT}", f"localhost:{PORT}") and (not key or self.headers.get("X-Key") == KEY)

    def do_GET(self):
        if self.path == "/" and self.allowed(False): self.answer(200, PAGE.replace("__KEY__", KEY), "text/html")
        elif self.path == "/data" and self.allowed(): self.answer(200, json.dumps(read()))
        else: self.answer(404, "{}")

    def do_POST(self):
        size = int(self.headers.get("Content-Length") or 0)
        if self.path != "/save" or not self.allowed() or size > 20000: return self.answer(403, "{}")
        try:
            ask = json.loads(self.rfile.read(size))
            good = ask["state"] in ("ok", "open", "problem") and save(str(ask["text"]), int(ask["nth"]), ask["state"], str(ask.get("note", "")))
        except (ValueError, KeyError, TypeError): good = False
        self.answer(200 if good else 409, "{}")

    def log_message(self, *args): pass


if __name__ == "__main__":
    if not FILE.is_file(): sys.exit(f"There is no list at {FILE}. Go to the project's folder first, or ask the AI to make docs/THINGS_TO_TEST.md.")
    address = f"http://127.0.0.1:{PORT}"
    try: server = ThreadingHTTPServer(("127.0.0.1", PORT), Page)
    except OSError: sys.exit(f"The address {address} is in use. The list may be open already; or start it with TESTLIST_PORT=8091 in front.")
    print(f"Things to test: {address}\nSaved in: {FILE}\nStop with Ctrl+C.")
    if not os.environ.get("TESTLIST_QUIET"): threading.Timer(0.5, webbrowser.open, [address]).start()
    try: server.serve_forever()
    except KeyboardInterrupt: print("\nStopped. Everything is saved.")
TESTLIST
python3 -m py_compile docs/testlist.py && rm -rf docs/__pycache__ && echo "READY. Open the list with: python3 docs/testlist.py"
```

Then fill both files from what is really in the project, show me the two in short, and start with the first thing in the plan.
