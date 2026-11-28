"""Makes an offline copy of the wireframes: plain HTML pages you can click through,
an index page with thumbnails, a print sheet for the PDF, and a list of screenshots to take."""
import os, re, json, sys, shutil, html
sys.stdout.reconfigure(encoding="utf-8")

# Paths are relative to this file, so it runs on Linux, macOS and Windows (changed 27 Nov 2026;
# they used to point at one session's temporary folders). Override with environment variables:
#   WORKOUT_APP_EXPORT_DIR  where the export goes (default: build/ui-export in the project folder,
#                           which Git ignores); the pages go in its "Workout App UI UX" subfolder
#   WORKOUT_APP_EXPORT_DATE the date shown on the index and print pages (default: today)
import datetime
_HERE = os.path.dirname(os.path.abspath(__file__))
_PROJECT = os.path.dirname(os.path.dirname(_HERE))
SRC = os.path.join(os.path.dirname(_HERE), "screens")
_EXPORT = os.environ.get("WORKOUT_APP_EXPORT_DIR") or os.path.join(_PROJECT, "build", "ui-export")
OUT = os.path.join(_EXPORT, "Workout App UI UX")
_today = datetime.date.today()
DATE = os.environ.get("WORKOUT_APP_EXPORT_DATE") or f"{_today.day} {_today:%b %Y}"

canvas = json.load(open(os.path.join(SRC, "canvas.json"), encoding="utf-8"))
boards = canvas["boards"]
notes = sorted(canvas["notes"].values(), key=lambda n: n["y"])

# group boards under the nearest section title above them
sections = []
for i, n in enumerate(notes):
    top = n["y"]
    bottom = notes[i + 1]["y"] if i + 1 < len(notes) else 10 ** 9
    items = sorted([fn for fn, b in boards.items() if top < b["y"] < bottom], key=lambda f: (boards[f]["y"], boards[f]["x"]))
    sections.append((n["text"], items))

if os.path.exists(OUT) and "--keep" not in sys.argv:
    shutil.rmtree(OUT)
os.makedirs(os.path.join(OUT, "screens"), exist_ok=True)
os.makedirs(os.path.join(OUT, "images"), exist_ok=True)

def plain(fn):
    return fn.replace(".dc.html", "")

EXTRA_HEAD = """<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html.framed body{background:#E9E9E6}
html.framed.phone body>div:first-of-type{margin:32px auto;border-radius:28px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,.18)}
.__nav{display:none}
html.framed .__nav{display:flex;position:fixed;right:16px;bottom:16px;gap:8px;z-index:99}
.__nav a{font:500 14px Inter,system-ui,sans-serif;background:#1F1F1F;color:#fff;padding:10px 14px;border-radius:999px;text-decoration:none}
</style>
<script>if(window.top===window&&!/shot/.test(location.search)){document.documentElement.classList.add('framed'%s)}</script>
"""
NAV = '<div class="__nav"><a href="#" onclick="history.back();return false">Back</a><a href="../index.html">All screens</a></div>\n'

shots = []
for fn, b in boards.items():
    t = open(os.path.join(SRC, fn), encoding="utf-8").read()
    phone = b["w"] == 390
    t = t.replace('<script src="./support.js"></script>\n', "")
    t = re.sub(r'<script type="text/x-dc"[\s\S]*?</script>\n?', "", t)
    m = re.search(r"<helmet>\n?([\s\S]*?)</helmet>\n?", t)
    helmet = m.group(1) if m else ""
    t = t.replace(m.group(0), "") if m else t
    t = t.replace("<x-dc>\n", "").replace("\n</x-dc>", "").replace("<x-dc>", "").replace("</x-dc>", "")
    t = t.replace("</head>", helmet + EXTRA_HEAD % (",'phone'" if phone else "") + "</head>")
    t = t.replace('defaultChecked="{{yes}}"', "checked")

    def fix_select(mm):
        attrs, val, rest, inner = mm.group(1), mm.group(2), mm.group(3), mm.group(4)
        inner = inner.replace(f'<option value="{val}">', f'<option value="{val}" selected>', 1)
        return f"<select {attrs}{rest}>{inner}</select>"
    t = re.sub(r'<select ([^>]*?)defaultValue="([^"]*)"([^>]*)>([\s\S]*?)</select>', fix_select, t)
    t = re.sub(r'href="([A-Za-z0-9]+)\.dc\.html"', r'href="\1.html"', t)
    t = t.replace("</body>", NAV + "</body>")
    open(os.path.join(OUT, "screens", plain(fn) + ".html"), "w", encoding="utf-8", newline="\n").write(t)
    shots.append((plain(fn), b["w"], b["h"]))

with open(os.path.join(os.path.dirname(OUT), "shots.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(f"{n}|{w}|{h}" for n, w, h in shots))

dark = lambda fn: fn.endswith("Dark.dc.html")
counts = {"phone": sum(1 for fn, b in boards.items() if b["w"] == 390 and not dark(fn))}
counts["laptop"] = sum(1 for fn in boards if fn.startswith("Laptop") and not dark(fn))
counts["admin"] = sum(1 for fn in boards if fn.startswith("Admin") and not dark(fn))
counts["dark"] = sum(1 for fn in boards if dark(fn))
counts["screens"] = counts["phone"] + counts["laptop"] + counts["admin"]

STYLE = """<style>
:root{--bg:#F6F6F4;--card:#FFFFFF;--text:#1F1F1F;--muted:#5C5C58;--line:#E4E4E1}
@media (prefers-color-scheme: dark){:root{--bg:#141414;--card:#1E1E1E;--text:#EDEDEA;--muted:#A8A8A3;--line:#2E2E2C}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:Inter,system-ui,sans-serif}
header{padding:40px 24px 8px;max-width:1280px;margin:0 auto}h1{margin:0 0 8px;font-size:32px}p{margin:0 0 8px;color:var(--muted);line-height:1.5}
nav.toc{display:flex;flex-wrap:wrap;gap:8px;padding:8px 24px 0;max-width:1280px;margin:0 auto}
nav.toc a{font-size:13px;color:var(--text);background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 12px;text-decoration:none}
section{max-width:1280px;margin:0 auto;padding:28px 24px}h2{font-size:20px;margin:0 0 14px}
.grid{display:grid;gap:16px}.grid.phone{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.grid.wide{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
a.card{display:flex;flex-direction:column;gap:8px;text-decoration:none;color:var(--text);background:var(--card);border:1px solid var(--line);border-radius:14px;padding:8px}
a.card:hover{border-color:var(--muted)}a.card img{width:100%;height:auto;border-radius:8px;background:#E4E4E1;display:block}
a.card span{font-size:13px;line-height:1.35;padding:0 4px 4px}
</style>"""

def card(fn):
    n = plain(fn)
    title = html.escape(boards[fn]["title"])
    w, h = boards[fn]["w"], boards[fn]["h"]
    return (f'<a class="card" href="screens/{n}.html"><img src="images/{n}.png" width="{w}" height="{h}" loading="lazy" alt="{title}">'
            f'<span>{title}</span></a>')

toc = "".join(f'<a href="#s{i}">{html.escape(t)}</a>' for i, (t, _) in enumerate(sections))
body = ""
for i, (t, items) in enumerate(sections):
    kind = "phone" if items and boards[items[0]]["w"] == 390 else "wide"
    body += f'<section id="s{i}"><h2>{html.escape(t)}</h2><div class="grid {kind}">' + "".join(card(f) for f in items) + "</div></section>"

index = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Workout App UI/UX</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">{STYLE}</head>
<body><header><h1>Workout App: UI/UX designs</h1>
<p>{DATE} · {counts['screens']} screens in Fresh green: {counts['phone']} phone, {counts['laptop']} laptop, {counts['admin']} admin site. Plus {counts['dark']} dark-mode versions of the main screens, and the look-and-feel boards.</p>
<p>Click any screen to open it, then click through the buttons like the real app. "Prototype only" links stand in for things the app does on its own. The same screens are in <a href="Workout App UI UX.pdf">Workout App UI UX.pdf</a> and as images in the images folder.</p></header>
<nav class="toc">{toc}</nav>{body}</body></html>
"""
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8", newline="\n").write(index)

# print sheet for the PDF (A4 landscape)
PSTYLE = """<style>
@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;color:#1F1F1F}
.cover{height:185mm;display:flex;flex-direction:column;justify-content:center;gap:6mm;break-after:page}
.cover h1{font-size:30pt;margin:0}.cover p{font-size:12pt;color:#5C5C58;margin:0;max-width:200mm;line-height:1.5}
h2{font-size:14pt;margin:0 0 4mm;break-after:avoid}section{break-before:page}
.grid{display:flex;flex-wrap:wrap;gap:5mm}figure{margin:0;break-inside:avoid;display:flex;flex-direction:column;gap:1.5mm}
figure img{display:block;border:0.3mm solid #D6D6D3;border-radius:2mm}figcaption{font-size:7.5pt;color:#3A3A37;line-height:1.3}
.phone figure{width:49mm}.phone img{width:49mm;height:106mm}.wide figure{width:132mm}.wide img{width:132mm;height:auto}
</style>"""
psec = ""
for t, items in sections:
    kind = "phone" if items and boards[items[0]]["w"] == 390 else "wide"
    figs = "".join(f'<figure><img src="images/{plain(f)}.png" alt=""><figcaption>{html.escape(boards[f]["title"])}</figcaption></figure>' for f in items)
    psec += f'<section><h2>{html.escape(t)}</h2><div class="grid {kind}">{figs}</div></section>'
toc_list = "".join(f"<li>{html.escape(t)} ({len(items)})</li>" for t, items in sections)
printhtml = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Workout App UI UX</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">{PSTYLE}</head><body>
<div class="cover"><h1>Workout App: UI/UX designs</h1>
<p>{DATE} · {counts['screens']} screens in Fresh green: {counts['phone']} phone, {counts['laptop']} laptop, {counts['admin']} admin site. Plus {counts['dark']} dark-mode versions of the main screens.</p>
<p>The first section shows the colour directions (A was chosen), then dark mode, then every screen. To click through the screens, open index.html in the same folder.</p>
<ol style="font-size:10pt;color:#3A3A37;line-height:1.6;margin:0;padding-left:6mm">{toc_list}</ol></div>{psec}</body></html>"""
open(os.path.join(os.path.dirname(OUT), "print.html"), "w", encoding="utf-8", newline="\n").write(printhtml)
print(f"exported {len(boards)} screens in {len(sections)} sections")
for t, items in sections:
    print(f"  {t}: {len(items)}")
