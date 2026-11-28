"""Shared parts for the wireframe pages. Every page is plain HTML with inline styles,
matching the existing wireframes (Inter, greys, 44px+ touch targets)."""
import os

# Where write_all() saves generated pages. It used to point at one session's temporary folder
# (changed 27 Nov 2026). The default is build/design-out in the project folder (ignored by Git), so
# a generator never overwrites the real screens by accident: compare its output with
# "Design source/screens" before copying anything across. Override with WORKOUT_APP_DESIGN_OUT.
D = os.environ.get("WORKOUT_APP_DESIGN_OUT") or os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "build", "design-out")
PAGES = {}   # file name -> (html, board title)
DC = 'defaultChecked="{{yes}}"'

HEAD = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>{t}</title>\n'
        '<script src="./support.js"></script>\n</head>\n<body>\n<x-dc>\n<helmet>\n'
        '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet">\n'
        '<style>\nbody{{margin:0}}\na{{color:#1F1F1F}}a:hover{{color:#000000}}\n</style>\n</helmet>\n')
TAIL = ('\n</x-dc>\n<script type="text/x-dc" data-dc-script data-props=\'{{"$preview":{{"width":{w},"height":{h}}}}}\'>\n'
        'class Component extends DCLogic {{\nrenderVals() {{\nreturn {{ yes: true }};\n}}\n}}\n</script>\n</body>\n</html>\n')


SIZES = {}  # file name -> (w, h)


def save(name, title, board, body, w, h):
    PAGES[name + ".dc.html"] = (HEAD.format(t=title) + body + TAIL.format(w=w, h=h), board)
    SIZES[name + ".dc.html"] = (w, h)


def write_all():
    os.makedirs(D, exist_ok=True)
    for fn, (html, _) in PAGES.items():
        with open(os.path.join(D, fn), "w", encoding="utf-8", newline="\n") as f:
            f.write(html)


ICON = {
    "close": '<path d="M6 6l12 12M18 6L6 18"></path>',
    "back": '<path d="M15 5l-7 7 7 7"></path>',
    "chev": '<path d="M9 6l6 6-6 6"></path>',
    "check": '<path d="M5 12l5 5 9-10"></path>',
    "x": '<path d="M7 7l10 10M17 7L7 17"></path>',
    "info": '<circle cx="12" cy="12" r="9"></circle><path d="M12 8v5M12 16h.01"></path>',
    "heart": '<path d="M12 21s-7-4.5-9-9.5C1.6 7.8 4 4 7.5 4c2 0 3.4 1 4.5 2.5C13.1 5 14.5 4 16.5 4 20 4 22.4 7.8 21 11.5c-2 5-9 9.5-9 9.5z"></path>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="2"></rect><path d="M3 7l9 6 9-6"></path>',
    "lock": '<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>',
    "cloud": '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"></path>',
    "trophy": '<path d="M8 4h8v5a4 4 0 0 1-8 0z"></path><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"></path>',
    "shield": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>',
    "bed": '<path d="M3 18v-8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"></path><circle cx="7" cy="11" r="1.5"></circle>',
    "people": '<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"></path><circle cx="17" cy="9" r="2.5"></circle><path d="M17 14c2.5 0 4 1.5 4.5 4"></path>',
    "walk": '<circle cx="13" cy="4" r="2"></circle><path d="M8 21l3-6 3 3v3M11 15l1-5 4 3 3-1M12 10l-4 1-2 3"></path>',
    "today": '<rect x="4" y="5" width="16" height="15" rx="3"></rect><path d="M4 10h16M9 3v4M15 3v4"></path>',
    "plan": '<path d="M9 6h11M9 12h11M9 18h11"></path><circle cx="5" cy="6" r="1"></circle><circle cx="5" cy="12" r="1"></circle><circle cx="5" cy="18" r="1"></circle>',
    "library": '<rect x="4" y="4" width="6" height="16" rx="1.5"></rect><rect x="12" y="4" width="8" height="16" rx="1.5"></rect>',
    "lessons": '<path d="M2 9l10-5 10 5-10 5z"></path><path d="M6 11v5c3 2 9 2 12 0v-5"></path>',
    "me": '<circle cx="12" cy="8" r="4"></circle><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"></path>',
    "install": '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>',
    "list": '<path d="M4 6h16M4 12h16M4 18h10"></path>',
    "key": '<circle cx="8" cy="15" r="4"></circle><path d="M11 12l9-9M16 7l3 3"></path>',
    "flag": '<path d="M5 21V4M5 4h11l-2 4 2 4H5"></path>',
    "clock": '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>',
    "image": '<rect x="3" y="5" width="18" height="14" rx="2"></rect><circle cx="9" cy="10" r="2"></circle><path d="M21 16l-5-5-8 8"></path>',
    "megaphone": '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"></path><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"></path>',
    "sliders": '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"></path><circle cx="16" cy="6" r="2"></circle><circle cx="10" cy="12" r="2"></circle><circle cx="18" cy="18" r="2"></circle>',
    "pulse": '<path d="M3 12h4l2-5 4 10 2-5h6"></path>',
    "inbox": '<path d="M4 13l2-8h12l2 8v6H4z"></path><path d="M4 13h5l1 2h4l1-2h5"></path>',
    "chat": '<path d="M4 5h16v11H10l-5 4v-4H4z"></path>',
    "more": '<circle cx="5" cy="12" r="1.2"></circle><circle cx="12" cy="12" r="1.2"></circle><circle cx="19" cy="12" r="1.2"></circle>',
}

STATES = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo",
          "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
          "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"]


def SEG(items, size=14):
    """Tabs: items are (label, href or None, selected)."""
    out = '<div role="tablist" style="display: flex; gap: 4px; padding: 4px; border-radius: 12px; background: #F2F2F0">'
    for label, href, sel in items:
        st = (f"flex: 1 1 0; display: flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 10px; border-radius: 9px; font-size: {size}px; "
              + ("background: #FFFFFF; font-weight: 600; color: #1F1F1F" if sel else "font-weight: 500; color: #3A3A37"))
        aria = ' role="tab" aria-selected="true"' if sel else ' role="tab" aria-selected="false"'
        if href:
            out += f'<a href="{href}"{aria} style="{st}; text-decoration: none">{label}</a>'
        else:
            out += f'<button type="button"{aria} style="{st}; border: 0; background: {"#FFFFFF" if sel else "transparent"}; font-family: inherit">{label}</button>'
    return out + "</div>"


def BARS(rows, size=14):
    """rows: (label, percent, value text)."""
    out = '<div style="display: flex; flex-direction: column; gap: 10px">'
    for label, pct, val in rows:
        out += (f'<div style="display: flex; flex-direction: column; gap: 4px"><div style="display: flex; justify-content: space-between; font-size: {size}px">'
                f'<span>{label}</span><span style="color: #5C5C58">{val}</span></div>'
                f'<div style="height: 8px; border-radius: 4px; background: #E4E4E1"><div style="width: {pct}%; height: 8px; border-radius: 4px; background: #3A3A37"></div></div></div>')
    return out + "</div>"


def CHARTBOX(text, h=150):
    return (f'<div style="height: {h}px; border-radius: 12px; border: 1px dashed #C9C9C5; display: flex; align-items: center; justify-content: center; '
            f'text-align: center; padding: 12px; box-sizing: border-box; font-size: 13px; color: #5C5C58">{text}</div>')


def KPI(big, small, note=None):
    n = f'<span style="font-size: 12px; color: #5C5C58">{note}</span>' if note else ""
    return (f'<div style="display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border: 1px solid #D6D6D3; border-radius: 14px">'
            f'<span style="font-size: 13px; color: #5C5C58">{small}</span><span style="font-size: 24px; font-weight: 600">{big}</span>{n}</div>')


def svg(name, size=20, sw=1.8):
    return (f'<svg aria-hidden="true" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{ICON[name]}</svg>')


# ---------- small parts ----------
def A(text, href, kind="primary", h=52, extra=""):
    if kind == "primary":
        s = f"display: flex; align-items: center; justify-content: center; height: {h}px; padding: 0 24px; border-radius: 14px; background: #1F1F1F; color: #FFFFFF; font-size: 16px; font-weight: 600; text-decoration: none"
    elif kind == "secondary":
        s = f"display: flex; align-items: center; justify-content: center; gap: 10px; min-height: {h}px; padding: 0 20px; box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 14px; font-size: 15px; font-weight: 500; text-decoration: none"
    elif kind == "warn":
        s = f"display: flex; align-items: center; justify-content: center; min-height: {h}px; padding: 0 20px; box-sizing: border-box; border: 1px solid #8A8A86; border-radius: 14px; font-size: 15px; font-weight: 500; text-decoration: none"
    else:  # text link
        s = "display: flex; align-items: center; justify-content: center; min-height: 44px; font-size: 15px; font-weight: 500"
    return f'<a href="{href}" style="{s}{extra}">{text}</a>'


def B(text, kind="secondary", h=48, extra=""):
    if kind == "primary":
        s = f"height: {h}px; padding: 0 24px; border: 0; border-radius: 14px; background: #1F1F1F; color: #FFFFFF; font-size: 16px; font-weight: 600"
    elif kind == "text":
        s = "min-height: 44px; padding: 0 12px; border: 0; background: transparent; color: #1F1F1F; font-size: 15px; font-weight: 500; text-decoration: underline"
    else:
        s = f"min-height: {h}px; padding: 0 18px; border: 1px solid #C9C9C5; border-radius: 12px; background: #FFFFFF; color: #1F1F1F; font-size: 15px; font-weight: 500"
    return f'<button type="button" style="{s}; font-family: inherit{extra}">{text}</button>'


def GOOGLE(href, h=52):
    g = '<span aria-hidden="true" style="width: 24px; height: 24px; border-radius: 12px; border: 1px solid #C9C9C5; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600">G</span>'
    return A(g + "Continue with Google", href, "secondary", h)


def PROTO(text, href):
    return (f'<a href="{href}" style="display: flex; align-items: center; justify-content: center; text-align: center; min-height: 44px; '
            f'padding: 6px 12px; box-sizing: border-box; border: 1px dashed #C9C9C5; border-radius: 12px; font-size: 13px; color: #5C5C58; text-decoration: none">Prototype only: {text}</a>')


def H1(t, size=26):
    return f'<h1 style="margin: 0; font-size: {size}px; line-height: 1.25; font-weight: 600">{t}</h1>'


def H2(t, size=18):
    return f'<h2 style="margin: 0; font-size: {size}px; font-weight: 600">{t}</h2>'


def P(t, size=15, color="#3A3A37"):
    return f'<p style="margin: 0; font-size: {size}px; line-height: 1.5; color: {color}">{t}</p>'


def NOTE(t, size=13, center=False):
    c = "; text-align: center" if center else ""
    return f'<div style="font-size: {size}px; line-height: 1.45; color: #5C5C58{c}">{t}</div>'


def LABEL(t):
    return f'<div style="font-size: 13px; color: #5C5C58">{t}</div>'


def BANNER(t, size=14):
    return (f'<div style="display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 12px; background: #F2F2F0; font-size: {size}px; line-height: 1.45; color: #3A3A37">'
            f'<span style="flex-shrink: 0; display: flex; margin-top: 1px">{svg("info", 18)}</span><span>{t}</span></div>')


def ONLYIF(t):
    """Marks a part that only some people see."""
    return f'<div style="font-size: 12px; font-weight: 500; color: #5C5C58; text-transform: uppercase; letter-spacing: 0.04em">{t}</div>'


def CARD(*inner, gap=10, pad=16, fill=False, dashed=False, radius=16, extra=""):
    if fill:
        b = "background: #F2F2F0"
    elif dashed:
        b = "border: 1px dashed #C9C9C5"
    else:
        b = "border: 1px solid #D6D6D3"
    return f'<div style="display: flex; flex-direction: column; gap: {gap}px; padding: {pad}px; border-radius: {radius}px; {b}{extra}">' + "".join(inner) + "</div>"


def COL(*items, gap=12, extra=""):
    return f'<div style="display: flex; flex-direction: column; gap: {gap}px{extra}">' + "".join(items) + "</div>"


def ROW(*items, gap=10, extra=""):
    return f'<div style="display: flex; flex-wrap: wrap; align-items: center; gap: {gap}px{extra}">' + "".join(items) + "</div>"


def GRID(*items, cols=2, gap=10, minw=None):
    t = f"repeat(auto-fit, minmax({minw}px, 1fr))" if minw else f"repeat({cols}, minmax(0, 1fr))"
    return f'<div style="display: grid; grid-template-columns: {t}; gap: {gap}px">' + "".join(items) + "</div>"


def ICONDISC(name, size=64):
    return (f'<div style="width: {size}px; height: {size}px; border-radius: {size // 2}px; background: #F2F2F0; flex-shrink: 0; '
            f'display: flex; align-items: center; justify-content: center">{svg(name, size // 2 - 2)}</div>')


def MEDIA(text, h=200, radius=20):
    return (f'<div style="height: {h}px; border-radius: {radius}px; background: #E4E4E1; display: flex; align-items: center; justify-content: center; '
            f'text-align: center; padding: 16px; box-sizing: border-box; font-size: 14px; color: #5C5C58; flex-shrink: 0">{text}</div>')


def BULLETS(items, size=15, color="#3A3A37", gap=8, icon=None):
    if icon:
        lis = "".join(f'<li style="display: flex; gap: 10px; align-items: flex-start"><span style="flex-shrink: 0; display: flex; margin-top: 2px">{svg(icon, 18, 2)}</span><span>{i}</span></li>' for i in items)
        return f'<ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: {gap}px; font-size: {size}px; line-height: 1.45; color: {color}">{lis}</ul>'
    lis = "".join(f"<li>{i}</li>" for i in items)
    return f'<ul style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: {gap}px; font-size: {size}px; line-height: 1.45; color: {color}">{lis}</ul>'


def FIELD(label, ph, fid, kind="text", hint=None, opt=False):
    o = ' <span style="font-weight: 400; color: #5C5C58">(optional)</span>' if opt else ""
    hh = NOTE(hint) if hint else ""
    return (f'<div style="display: flex; flex-direction: column; gap: 8px"><label for="{fid}" style="font-size: 15px; font-weight: 500">{label}{o}</label>'
            f'<input id="{fid}" type="{kind}" placeholder="{ph}" style="height: 52px; box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 12px; padding: 0 14px; font-size: 16px; font-family: inherit">{hh}</div>')


def AREA(label, ph, fid, rows=4):
    return (f'<div style="display: flex; flex-direction: column; gap: 8px"><label for="{fid}" style="font-size: 15px; font-weight: 500">{label}</label>'
            f'<textarea id="{fid}" rows="{rows}" placeholder="{ph}" style="box-sizing: border-box; border: 1px solid #C9C9C5; border-radius: 12px; padding: 12px 14px; font-size: 15px; line-height: 1.5; font-family: inherit; resize: vertical"></textarea></div>')


def SELECT(label, fid, options, value):
    opts = "".join(f'<option value="{v}">{t}</option>' for v, t in options)
    return (f'<div style="display: flex; flex-direction: column; gap: 8px"><label for="{fid}" style="font-size: 14px; font-weight: 500">{label}</label>'
            f'<select id="{fid}" defaultValue="{value}" style="height: 44px; padding: 0 10px; border: 1px solid #C9C9C5; border-radius: 10px; background: #FFFFFF; font-size: 15px; font-family: inherit; color: #1F1F1F">{opts}</select></div>')


def OPT(text, name, sel=False, minh=52, size=15, center=False, kind="radio", sub=None):
    st = "border: 2px solid #1F1F1F; background: #F2F2F0" if sel else "border: 1px solid #C9C9C5"
    j = "justify-content: center; " if center else ""
    chk = f" {DC}" if sel else ""
    inner = f"<span>{text}</span>" if not sub else f'<span style="display: flex; flex-direction: column; gap: 2px"><span>{text}</span><span style="font-size: 13px; color: #5C5C58">{sub}</span></span>'
    return (f'<label style="display: flex; align-items: center; {j}gap: 10px; min-height: {minh}px; padding: 8px 14px; box-sizing: border-box; {st}; border-radius: 12px; font-size: {size}px; line-height: 1.35">'
            f'<input type="{kind}" name="{name}"{chk}> {inner}</label>')


def RADIOS(legend, opts, sel, name, cols=1, size=15, minh=52, center=None, legend_size=15):
    if center is None:
        center = cols >= 3
    items = "".join(OPT(o, name, i == sel, minh, size, center) for i, o in enumerate(opts))
    lay = f"display: grid; grid-template-columns: repeat({cols}, minmax(0, 1fr)); gap: 10px" if cols > 1 else "display: flex; flex-direction: column; gap: 10px"
    return (f'<fieldset style="border: 0; margin: 0; padding: 0"><legend style="font-size: {legend_size}px; font-weight: 500; line-height: 1.4; padding: 0; margin-bottom: 10px">{legend}</legend>'
            f'<div style="{lay}">{items}</div></fieldset>')


def CHECKS(legend, opts, checked, name, cols=2, size=15, minh=48):
    items = "".join(OPT(o, name, i in checked, minh, size, False, "checkbox") for i, o in enumerate(opts))
    return (f'<fieldset style="border: 0; margin: 0; padding: 0"><legend style="font-size: 15px; font-weight: 500; padding: 0; margin-bottom: 10px">{legend}</legend>'
            f'<div style="display: grid; grid-template-columns: repeat({cols}, minmax(0, 1fr)); gap: 10px">{items}</div></fieldset>')


def TICK(text, checked=True, size=14):
    c = f" {DC}" if checked else ""
    return (f'<label style="display: flex; align-items: flex-start; gap: 10px; min-height: 44px; font-size: {size}px; line-height: 1.45; color: #3A3A37">'
            f'<input type="checkbox"{c} style="width: 20px; height: 20px; margin: 1px 0 0; flex-shrink: 0"><span>{text}</span></label>')


def SWITCH(text, on=True, sub=None, last=False):
    c = f" {DC}" if on else ""
    b = "" if last else "border-bottom: 1px solid #E4E4E1; "
    s = f'<span style="font-size: 13px; color: #5C5C58">{sub}</span>' if sub else ""
    return (f'<label style="display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 60px; padding: 8px 16px; box-sizing: border-box; {b}font-size: 15px">'
            f'<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-weight: 500">{text}</span>{s}</span>'
            f'<input type="checkbox" role="switch"{c} style="width: 22px; height: 22px; flex-shrink: 0"></label>')


def BOX(*rows):
    return '<div style="display: flex; flex-direction: column; border: 1px solid #D6D6D3; border-radius: 16px; overflow: hidden">' + "".join(rows) + "</div>"


def LROW(title, sub=None, href=None, right=None, last=False):
    b = "" if last else "border-bottom: 1px solid #E4E4E1; "
    s = f'<span style="font-size: 13px; color: #5C5C58">{sub}</span>' if sub else ""
    r = f'<span style="font-size: 14px; color: #5C5C58; text-align: right">{right}</span>' if right else ""
    ch = svg("chev", 18, 2) if href else ""
    inner = (f'<span style="flex-grow: 1; display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 500">{title}</span>{s}</span>{r}{ch}')
    st = f"display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 16px; box-sizing: border-box; {b}color: #1F1F1F; text-decoration: none"
    if href:
        return f'<a href="{href}" style="{st}">{inner}</a>'
    return f'<div style="{st}">{inner}</div>'


def CODE(n=6, filled=3, size=48):
    cells = ""
    for i in range(n):
        d = str([4, 7, 1, 0, 0, 0][i]) if i < filled else ""
        bd = "2px solid #1F1F1F" if i == filled else "1px solid #C9C9C5"
        cells += f'<span style="width: {size}px; height: {size + 8}px; box-sizing: border-box; border: {bd}; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 600">{d}</span>'
    return (f'<div role="group" aria-label="6-digit code" style="display: flex; gap: 8px">{cells}</div>')


def STAT(big, small, size=22):
    return (f'<div style="display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border-radius: 14px; background: #F2F2F0">'
            f'<span style="font-size: {size}px; font-weight: 600">{big}</span><span style="font-size: 13px; color: #5C5C58">{small}</span></div>')


def CHIP(text, strong=False):
    b = "border: 1px solid #1F1F1F; background: #FFFFFF" if strong else "background: #F2F2F0"
    return f'<span style="display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 12px; {b}; font-size: 13px; white-space: nowrap">{text}</span>'


def DIVIDER(text=None):
    if not text:
        return '<div style="height: 1px; background: #E4E4E1"></div>'
    return (f'<div style="display: flex; align-items: center; gap: 12px; font-size: 13px; color: #5C5C58"><span style="flex-grow: 1; height: 1px; background: #E4E4E1"></span>'
            f'{text}<span style="flex-grow: 1; height: 1px; background: #E4E4E1"></span></div>')


def RING(big, small, size=200, label="timer"):
    return (f'<div role="timer" aria-label="{label}" style="width: {size}px; height: {size}px; border-radius: {size // 2}px; border: 10px solid #E4E4E1; '
            f'box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; align-self: center">'
            f'<span style="font-size: {size // 4}px; font-weight: 600; line-height: 1">{big}</span><span style="font-size: 13px; color: #5C5C58">{small}</span></div>')


def TABLE(headers, rows, size=14):
    th = "".join(f'<th scope="col" style="text-align: left; padding: 10px 12px; border-bottom: 1px solid #D6D6D3; font-size: 13px; font-weight: 600; color: #5C5C58; white-space: nowrap">{h}</th>' for h in headers)
    trs = ""
    for r in rows:
        trs += "<tr>" + "".join(f'<td style="padding: 12px; border-bottom: 1px solid #E4E4E1; vertical-align: middle">{c}</td>' for c in r) + "</tr>"
    return f'<div style="overflow-x: auto"><table style="width: 100%; border-collapse: collapse; font-size: {size}px"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table></div>'


def BOARD_ROW(rank, name, pts, you=False, teen=False):
    st = "border: 2px solid #1F1F1F; background: #F2F2F0" if you else "border-bottom: 1px solid #E4E4E1"
    ini = "".join(w[0] for w in name.replace("_", " ").split()[:2]).upper()
    return (f'<div style="display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 6px 12px; box-sizing: border-box; border-radius: {12 if you else 0}px; {st}">'
            f'<span style="width: 24px; font-size: 15px; font-weight: 600; color: #5C5C58">{rank}</span>'
            f'<span aria-hidden="true" style="width: 34px; height: 34px; border-radius: 17px; background: #E4E4E1; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600">{ini}</span>'
            f'<span style="flex-grow: 1; font-size: 15px; font-weight: {600 if you else 400}">{name}</span><span style="font-size: 15px; font-weight: 600">{pts}</span></div>')


# ---------- phone shell ----------
TABS = [("today", "Today.dc.html", "Today"), ("plan", "MyPlan.dc.html", "My plan"), ("library", "Library.dc.html", "Library"),
        ("lessons", "LessonsList.dc.html", "Lessons"), ("me", "Profile.dc.html", "Me")]


def phone_tabs(active):
    out = '<nav aria-label="Main" style="display: flex; justify-content: space-around; align-items: center; height: 76px; padding-bottom: 8px; box-sizing: border-box; border-top: 1px solid #D6D6D3; background: #FFFFFF; flex-shrink: 0">'
    for key, href, label in TABS:
        on = key == active
        cur = ' aria-current="page"' if on else ""
        st = ("font-weight: 600; color: #1F1F1F" if on else "color: #5C5C58")
        out += (f'<a href="{href}"{cur} style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-width: 60px; min-height: 48px; font-size: 12px; text-decoration: none; {st}">'
                f'{svg(key, 24, 2 if on else 1.6)}{label}</a>')
    return out + "</nav>"


def top_icon(kind, href, label=None, step=None):
    aria = {"close": "Close", "back": "Back"}[kind]
    extra = ""
    if step:
        n, pct = step
        extra = (f'<div style="flex-grow: 1; display: flex; flex-direction: column; gap: 6px"><div style="font-size: 13px; color: #5C5C58">{n}</div>'
                 f'<div style="height: 6px; border-radius: 3px; background: #E4E4E1"><div style="width: {pct}%; height: 6px; border-radius: 3px; background: #1F1F1F"></div></div></div>')
    elif label:
        extra = f'<span style="font-size: 15px; color: #5C5C58">{label}</span>'
    return (f'<div style="display: flex; align-items: center; gap: 12px; padding: 16px 20px 8px; flex-shrink: 0">'
            f'<a href="{href}" aria-label="{aria}" style="display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 12px; color: #1F1F1F; flex-shrink: 0">{svg(kind, 22)}</a>{extra}</div>')


def phone(name, title, board, body, top=None, foot=None, tab=None, gap=18, bg="#FFFFFF"):
    pad = "28px 20px 16px" if (tab and not top) else ("8px 24px 16px" if top else "32px 24px 16px")
    t = top or ""
    f = (f'<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 24px 28px; border-top: 1px solid #E4E4E1; flex-shrink: 0">{foot}</div>' if foot else "")
    nav = phone_tabs(tab) if tab else ""
    html = (f'<div style="width: 390px; height: 844px; box-sizing: border-box; font-family: Inter, system-ui, sans-serif; background: {bg}; color: #1F1F1F; display: flex; flex-direction: column">'
            f'{t}<div style="flex-grow: 1; min-height: 0; display: flex; flex-direction: column; gap: {gap}px; padding: {pad}; overflow-y: auto">{body}</div>{f}{nav}</div>')
    save(name, title, board, html, 390, 844)


def phone_sheet(name, title, board, behind, sheet):
    """A bottom sheet over a dimmed screen."""
    html = ('<div style="width: 390px; height: 844px; box-sizing: border-box; font-family: Inter, system-ui, sans-serif; background: #8F8F8B; color: #1F1F1F; display: flex; flex-direction: column; justify-content: flex-end">'
            f'<div style="flex-grow: 1; display: flex; flex-direction: column; justify-content: flex-end; gap: 12px; padding: 24px 16px">{behind}</div>'
            f'<div role="dialog" aria-modal="true" style="display: flex; flex-direction: column; gap: 16px; padding: 12px 24px 32px; border-radius: 24px 24px 0 0; background: #FFFFFF">'
            '<div aria-hidden="true" style="width: 40px; height: 5px; border-radius: 3px; background: #D6D6D3; align-self: center"></div>'
            f'{sheet}</div></div>')
    save(name, title, board, html, 390, 844)


# ---------- laptop shells ----------
NAV = [("today", "LaptopToday.dc.html", "Today"), ("plan", "LaptopPlan.dc.html", "My plan"), ("library", "LaptopLibrary.dc.html", "Library"),
       ("lessons", "LaptopLessons.dc.html", "Lessons"), ("me", "LaptopProfile.dc.html", "Me")]
WRAP = "width: 100%; min-height: 860px; box-sizing: border-box; font-family: Inter, system-ui, sans-serif; background: #FFFFFF; color: #1F1F1F"


def side_nav(active):
    out = ('<nav aria-label="Main" style="flex: 1 1 200px; max-width: 250px; box-sizing: border-box; padding: 28px 16px; border-right: 1px solid #E4E4E1; display: flex; flex-direction: column; gap: 4px">'
           '<div style="font-size: 16px; font-weight: 600; padding: 0 12px 20px">Workout App</div>')
    for key, href, label in NAV:
        on = key == active
        cur = ' aria-current="page"' if on else ""
        st = "background: #F2F2F0; font-size: 15px; font-weight: 600; text-decoration: none; color: #1F1F1F" if on else "font-size: 15px; text-decoration: none; color: #3A3A37"
        out += (f'<a href="{href}"{cur} style="display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border-radius: 10px; {st}">'
                f'{svg(key, 20, 2 if on else 1.6)}{label}</a>')
    out += ('<div style="flex-grow: 1"></div>'
            '<a href="LaptopReminders.dc.html" style="display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 12px; border: 1px dashed #C9C9C5; border-radius: 10px; font-size: 14px; text-decoration: none; color: #3A3A37">'
            f'{svg("install", 20, 1.6)}Install app</a></nav>')
    return out


def lap_nav(name, title, board, active, main, gap=24, maxw=1040):
    html = (f'<div style="{WRAP}; display: flex; flex-wrap: wrap">{side_nav(active)}'
            '<main style="flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 36px clamp(20px, 4vw, 48px)">'
            f'<div style="max-width: {maxw}px; margin: 0 auto; display: flex; flex-direction: column; gap: {gap}px">{main}</div></main></div>')
    save(name, title, board, html, 1280, 860)


def lap_top(href, text="Close", icon="close"):
    return (f'<a href="{href}" style="display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px 0 4px; border-radius: 12px; font-size: 15px; '
            f'text-decoration: none; color: #1F1F1F; flex-shrink: 0">{svg(icon, 22)}{text}</a>')


def lap_focus(name, title, board, left, body, foot=None, right="", maxw=1040):
    f = (f'<div style="padding: 16px clamp(20px, 4vw, 48px); border-top: 1px solid #E4E4E1; display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 12px">{foot}</div>' if foot else "")
    html = (f'<div style="{WRAP}; display: flex; flex-direction: column">'
            f'<div style="display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 20px clamp(20px, 4vw, 48px); border-bottom: 1px solid #E4E4E1">{left}{right}</div>'
            '<div style="flex-grow: 1; box-sizing: border-box; padding: 36px clamp(20px, 4vw, 48px)">'
            f'<div style="max-width: {maxw}px; margin: 0 auto; display: flex; flex-direction: column; gap: 28px">{body}</div></div>{f}</div>')
    save(name, title, board, html, 1280, 860)


def lap_center(name, title, board, inner, maxw=560, bg="#F2F2F0", gap=20):
    html = (f'<div style="{WRAP}; background: {bg}; display: flex; align-items: center; justify-content: center; padding: 40px 24px">'
            f'<div style="width: 100%; max-width: {maxw}px; box-sizing: border-box; display: flex; flex-direction: column; gap: {gap}px; padding: 40px; border-radius: 24px; background: #FFFFFF">{inner}</div></div>')
    save(name, title, board, html, 1280, 860)


def lap_dialog(name, title, board, behind, inner, maxw=520):
    """A dialog over a dimmed laptop page. 'behind' is a faint hint of the page."""
    html = (f'<div style="{WRAP}; background: #8F8F8B; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 40px 24px">'
            f'{behind}<div role="dialog" aria-modal="true" style="width: 100%; max-width: {maxw}px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; padding: 32px; border-radius: 22px; background: #FFFFFF">{inner}</div></div>')
    save(name, title, board, html, 1280, 860)


def lap_onb(name, title, board, why, why2, step, pct, body):
    html = (f'<div style="{WRAP}; display: flex; flex-wrap: wrap">'
            '<aside style="flex: 1 1 360px; min-width: 0; box-sizing: border-box; padding: 40px; background: #F2F2F0; display: flex; flex-direction: column; gap: 16px">'
            '<div style="font-size: 16px; font-weight: 600; color: #5C5C58">Workout App</div><div style="flex-grow: 1"></div>'
            '<h2 style="margin: 0; font-size: 22px; font-weight: 600">Why we ask</h2>'
            f'<p style="margin: 0; font-size: 16px; line-height: 1.55; color: #3A3A37; max-width: 420px">{why}</p>'
            f'<p style="margin: 0; font-size: 15px; line-height: 1.5; color: #5C5C58; max-width: 420px">{why2}</p>'
            '<div style="font-size: 14px; color: #5C5C58">Answers save as you go. You can stop and come back.</div></aside>'
            '<div style="flex: 1 1 520px; min-width: 0; box-sizing: border-box; padding: 40px clamp(24px, 6vw, 96px); display: flex; flex-direction: column; justify-content: center">'
            '<div style="width: 100%; max-width: 600px; display: flex; flex-direction: column; gap: 22px">'
            f'<div style="display: flex; flex-direction: column; gap: 8px"><div style="font-size: 14px; color: #5C5C58">{step}</div>'
            f'<div style="height: 6px; border-radius: 3px; background: #E4E4E1"><div style="width: {pct}%; height: 6px; border-radius: 3px; background: #1F1F1F"></div></div></div>'
            f'{body}</div></div></div>')
    save(name, title, board, html, 1280, 860)


def TWO(left, right, lw="1 1 420px", rw="1 1 380px", gap=36):
    return (f'<div style="display: flex; flex-wrap: wrap; gap: {gap}px; align-items: flex-start">'
            f'<div style="flex: {lw}; min-width: 0; display: flex; flex-direction: column; gap: 18px">{left}</div>'
            f'<div style="flex: {rw}; min-width: 0; display: flex; flex-direction: column; gap: 18px">{right}</div></div>')


ADMIN_GROUPS = [
    ("Insights", [("overview", "AdminOverview.dc.html", "Overview", "today"), ("people", "AdminPeople.dc.html", "People", "people"),
                  ("training", "AdminTraining.dc.html", "Training", "plan"), ("leaderboard", "AdminLeaderboard.dc.html", "Leaderboard", "trophy")]),
    ("Content", [("exercises", "AdminExercises.dc.html", "Exercises", "library"), ("media", "AdminMedia.dc.html", "Media", "image"),
                 ("lessons", "AdminLessons.dc.html", "Lessons and quizzes", "lessons")]),
    ("Community", [("feedback", "AdminFeedback.dc.html", "Feedback and safety", "inbox"), ("community", "AdminCommunity.dc.html", "Community posts", "chat"),
                   ("announcements", "AdminAnnouncements.dc.html", "Announcements", "megaphone"),
                   ("requests", "AdminRequests.dc.html", "Requests", "flag")]),
    ("Admin", [("team", "AdminTeam.dc.html", "Team", "people"), ("roles", "AdminRoles.dc.html", "Roles", "key"),
               ("settings", "AdminSettings.dc.html", "Settings", "sliders"), ("system", "AdminSystem.dc.html", "System health", "pulse"),
               ("audit", "AdminAudit.dc.html", "Audit log", "list")]),
]
# What a content editor's menu shows: only the pages their permissions allow.
EDITOR_NAV = {"overview": "AdminEditorView.dc.html", "exercises": None, "media": None, "lessons": None}


def lap_admin(name, title, board, active, main, who="super"):
    editor = who == "editor"
    label = "Content editor" if editor else "Super admin"
    nav = ('<nav aria-label="Admin" style="flex: 1 1 210px; max-width: 250px; box-sizing: border-box; padding: 24px 14px; border-right: 1px solid #E4E4E1; background: #F2F2F0; display: flex; flex-direction: column; gap: 2px">'
           f'<div style="display: flex; flex-direction: column; gap: 2px; padding: 0 12px 14px"><span style="font-size: 16px; font-weight: 600">Workout App</span><span style="font-size: 13px; color: #5C5C58">Admin · {label}</span></div>')
    for group, items in ADMIN_GROUPS:
        shown = [(k, (EDITOR_NAV.get(k) or h) if editor else h, l, ic) for k, h, l, ic in items if (not editor or k in EDITOR_NAV)]
        if not shown:
            continue
        nav += f'<div style="padding: 12px 12px 4px; font-size: 12px; font-weight: 600; color: #5C5C58; text-transform: uppercase; letter-spacing: 0.04em">{group}</div>'
        for key, href, lab, ic in shown:
            on = key == active
            cur = ' aria-current="page"' if on else ""
            st = "background: #FFFFFF; font-weight: 600; color: #1F1F1F" if on else "color: #3A3A37"
            nav += (f'<a href="{href}"{cur} style="display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 12px; border-radius: 10px; font-size: 14px; text-decoration: none; {st}">'
                    f'{svg(ic, 18, 2 if on else 1.6)}{lab}</a>')
    if not editor:
        nav += ('<div title="Coming in version 2.0" style="display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 12px; font-size: 14px; color: #8A8A86">'
                f'{svg("people", 18, 1.6)}Trainers (2.0)</div>')
    prof = "AdminEditorProfile.dc.html" if editor else "AdminProfile.dc.html"
    on = active == "profile"
    pst = "background: #FFFFFF; font-weight: 600; color: #1F1F1F" if on else "color: #3A3A37"
    nav += ('<div style="flex-grow: 1; min-height: 16px"></div>'
            f'<a href="{prof}"{" aria-current=\"page\"" if on else ""} style="display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 12px; border-radius: 10px; font-size: 14px; text-decoration: none; {pst}">{svg("me", 18, 1.6)}My admin profile</a>'
            f'<a href="LaptopToday.dc.html" style="display: flex; align-items: center; gap: 12px; min-height: 40px; padding: 0 12px; border-radius: 10px; font-size: 14px; text-decoration: none; color: #3A3A37">{svg("back", 18, 1.6)}Back to the app</a></nav>')
    html = (f'<div style="{WRAP}; display: flex; flex-wrap: wrap">{nav}'
            '<main style="flex: 999 1 560px; min-width: 0; box-sizing: border-box; padding: 32px clamp(20px, 3vw, 40px)">'
            f'<div style="max-width: 1120px; margin: 0 auto; display: flex; flex-direction: column; gap: 22px">{main}</div></main></div>')
    save(name, title, board, html, 1280, 860)
