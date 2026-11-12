"""Turns the grey wireframes into Fresh green (Direction A), using CSS variables so the same page
works in light (class t-light) and dark (class t-dark)."""
import json, os, re

PAL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "palettes.json"), encoding="utf-8"))["dirs"]["A"]
KEYS = ["bg", "surface", "fill", "line", "line_strong", "text", "text2", "text3", "primary", "on_primary", "primary_text",
        "primary_soft", "accent", "success", "warning", "danger"]


def _vars(p):
    return ";".join(f"--{k.replace('_', '-')}:{p[k]}" for k in KEYS)


STYLE = (f".t-light{{{_vars(PAL['light'])};--scrim:rgba(23,32,27,.55);color-scheme:light}}\n"
         f".t-dark{{{_vars(PAL['dark'])};--scrim:rgba(0,0,0,.62);color-scheme:dark}}\n"
         "a{color:var(--text)}a:hover{color:var(--primary-text)}\n"
         "input,select,textarea{background:var(--surface);color:var(--text)}\n"
         "input::placeholder,textarea::placeholder{color:var(--text3)}\n"
         "input[type=radio],input[type=checkbox]{accent-color:var(--primary)}")

GREYS = [("#3A3A37", "var(--text2)"), ("#5C5C58", "var(--text3)"), ("#8A8A86", "var(--line-strong)"), ("#8F8F8B", "var(--scrim)"),
         ("#B9B9B5", "var(--fill)"), ("#C9C9C5", "var(--line-strong)"), ("#D6D6D3", "var(--line)"), ("#E4E4E1", "var(--line)"),
         ("#F2F2F0", "var(--fill)")]


def _style(s):
    s = s.replace("border: 2px solid #1F1F1F; background: #F2F2F0", "border: 2px solid var(--primary); background: var(--primary-soft)")
    if "background: #1F1F1F" in s:
        s = s.replace("background: #1F1F1F", "background: var(--primary)").replace("color: #FFFFFF", "color: var(--on-primary)")
    s = s.replace("background: #3A3A37", "background: var(--primary)")
    if "#D6D6D3" in s and "border" in s and "background" not in s:
        s += "; background: var(--surface)"
    s = re.sub(r"(border(?:-top|-bottom|-left|-right)?(?:-color)?: [^;]*?)#1F1F1F", r"\1var(--primary)", s)
    s = s.replace("color: #1F1F1F", "color: var(--text)")
    s = s.replace("background: #FFFFFF", "background: var(--surface)")
    for a, b in GREYS:
        s = s.replace(a, b)
    return s


def _link(m):
    tag = m.group(0)
    st = re.search(r'style="([^"]*)"', tag)
    if st and not re.search(r"(^|;\s*)(color|background|border)\s*:", st.group(1)):
        return tag.replace(st.group(0), f'style="{st.group(1)}; color: var(--primary-text)"')
    return tag


def colorize(t):
    if 'class="t-light"' in t or 'class="t-dark"' in t:
        return t
    t = t.replace("&display=swap", "&amp;display=swap").replace("&amp;amp;", "&amp;")
    t = t.replace("a{color:#1F1F1F}a:hover{color:#000000}", STYLE)
    t = t.replace('stroke="#1F1F1F"', 'stroke="currentColor"')
    t = t.replace('stroke="#5C5C58"', 'stroke="currentColor" style="color: var(--text3)"')
    # points and trophy in gold
    t = re.sub(r'<svg ([^>]*?)>(<path d="M8 4h8v5a4 4 0 0 1-8 0z">)', r'<svg \1 style="color: var(--accent)">\2', t)
    # active tab or menu item
    t = re.sub(r'<a [^>]*aria-current="page"[^>]*>',
               lambda m: m.group(0).replace("color: #1F1F1F", "color: var(--primary-text)").replace("background: #F2F2F0", "background: var(--primary-soft)"), t)
    # plain text links become green
    t = re.sub(r"<a [^>]*>", _link, t)
    # the page itself: page background, and the theme class
    i = t.find("</helmet>")
    j = t.find('<div style="', i)
    k = t.find('"', j + 12)
    root = t[j + 12:k]
    root = re.sub(r"background: #(FFFFFF|F2F2F0)", "background: var(--bg)", root, count=1)
    t = t[:j] + f'<div class="t-light" style="{root}"' + t[k + 1:]
    # every other inline style
    t = re.sub(r'style="([^"]*)"', lambda m: f'style="{_style(m.group(1))}"', t)
    return t


def make_dark(t, names):
    """names: light file -> dark file, for the pages that have a dark copy."""
    t = t.replace('class="t-light"', 'class="t-dark"', 1)
    t = re.sub(r"<title>(.*?)</title>", r"<title>\1 (dark)</title>", t, count=1)
    return re.sub(r'href="([A-Za-z0-9]+\.dc\.html)"', lambda m: f'href="{names.get(m.group(1), m.group(1))}"', t)
