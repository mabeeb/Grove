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
