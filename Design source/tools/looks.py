"""Look and feel boards: three colour directions (light and dark) and a type and parts board."""
import json, os
from lib import save, svg

PAL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "palettes.json"), encoding="utf-8"))
F = "font-family: Inter, system-ui, sans-serif"


def mock_today(p):
    dot = lambda st: f'<span style="width: 28px; height: 28px; border-radius: 14px; box-sizing: border-box; {st}"></span>'
    days = [("Mon", f"background: {p['primary']}"), ("Tue", f"background: {p['line']}"), ("Wed", f"border: 2px solid {p['primary']}"),
            ("Thu", f"background: {p['line']}"), ("Fri", f"border: 2px dashed {p['line_strong']}"), ("Sat", f"background: {p['line']}"), ("Sun", f"background: {p['line']}")]
    week = "".join(f'<div style="display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: 12px; color: {p["text3"]}">{dot(s)}{d}</div>' for d, s in days)
    tabs = [("today", "Today", True), ("plan", "My plan", False), ("library", "Library", False), ("lessons", "Lessons", False), ("me", "Me", False)]
    nav = "".join(f'<span style="display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 60px; font-size: 12px; '
                  f'{"font-weight: 600; color: " + p["primary_text"] if on else "color: " + p["text3"]}">{svg(k, 24, 2 if on else 1.6)}{t}</span>' for k, t, on in tabs)
    li = "".join(f'<li>{t}</li>' for t in ["Sit to stand · 2 × 10", "Wall push-up · 2 × 8", "Backpack row · 2 × 10", "Dead bug · 2 × 6 each side"])
    return (f'<div style="width: 390px; height: 844px; box-sizing: border-box; {F}; background: {p["bg"]}; color: {p["text"]}; display: flex; flex-direction: column; border-radius: 28px; overflow: hidden; box-shadow: 0 6px 24px rgba(0,0,0,.14)">'
            f'<div style="flex-grow: 1; display: flex; flex-direction: column; gap: 16px; padding: 28px 20px 16px">'
            f'<div><div style="font-size: 26px; font-weight: 600">Good morning, Ada</div><div style="font-size: 15px; color: {p["text2"]}; margin-top: 4px">Wednesday · week 1</div></div>'
            f'<div style="display: flex; flex-direction: column; gap: 14px; padding: 18px; border-radius: 20px; background: {p["surface"]}; border: 1px solid {p["line"]}">'
            f'<div style="display: flex; justify-content: space-between; align-items: baseline"><span style="font-size: 20px; font-weight: 600">Full body B</span><span style="font-size: 14px; color: {p["text3"]}">about 19 min</span></div>'
            f'<ol style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 15px; color: {p["text2"]}">{li}</ol>'
            f'<div style="display: flex; align-items: center; justify-content: center; height: 52px; border-radius: 14px; background: {p["primary"]}; color: {p["on_primary"]}; font-size: 16px; font-weight: 600">Start with a quick check-in</div>'
            f'<div style="text-align: center; font-size: 15px; font-weight: 500; color: {p["primary_text"]}; text-decoration: underline">Skip check-in and start</div></div>'
            f'<div style="display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 16px; background: {p["fill"]}">'
            f'<div style="font-size: 15px; font-weight: 500">This week</div><div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">{week}</div></div>'
            f'<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">'
            f'<div style="display: flex; gap: 10px; align-items: center; padding: 12px 14px; border-radius: 16px; background: {p["surface"]}; border: 1px solid {p["line"]}; font-size: 13px; color: {p["text2"]}">'
            f'<span style="color: {p["primary_text"]}; display: flex">{svg("walk", 22)}</span>Walk 2 minutes after long sitting</div>'
            f'<div style="display: flex; gap: 10px; align-items: center; padding: 12px 14px; border-radius: 16px; background: {p["surface"]}; border: 1px solid {p["line"]}">'
            f'<span style="color: {p["accent"]}; display: flex">{svg("trophy", 22)}</span><span style="display: flex; flex-direction: column"><span style="font-size: 12px; color: {p["text3"]}">This week</span>'
            f'<span style="font-size: 14px; font-weight: 600">42 points · 3rd</span></span></div></div>'
            f'<div style="display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 12px; background: {p["primary_soft"]}; font-size: 14px; line-height: 1.4">'
            f'<span style="color: {p["primary_text"]}; display: flex; flex-shrink: 0">{svg("info", 18)}</span>Your arms were sore on Monday. Today\'s plan is back to normal.</div></div>'
            f'<div style="display: flex; justify-content: space-around; align-items: center; height: 76px; padding-bottom: 8px; box-sizing: border-box; background: {p["surface"]}; border-top: 1px solid {p["line"]}">{nav}</div></div>')


def mock_rest(p):
    btn2 = (f'display: flex; align-items: center; justify-content: center; min-height: 52px; border-radius: 14px; background: {p["surface"]}; '
            f'border: 1px solid {p["line_strong"]}; color: {p["text"]}; font-size: 16px; font-weight: 500')
    return (f'<div style="width: 390px; height: 844px; box-sizing: border-box; {F}; background: {p["bg"]}; color: {p["text"]}; display: flex; flex-direction: column; border-radius: 28px; overflow: hidden; box-shadow: 0 6px 24px rgba(0,0,0,.14)">'
            f'<div style="padding: 20px 20px 8px; display: flex; flex-direction: column; gap: 6px"><div style="font-size: 13px; color: {p["text3"]}">Full body B · exercise 2 of 6</div>'
            f'<div style="height: 6px; border-radius: 3px; background: {p["line"]}"><div style="width: 22%; height: 6px; border-radius: 3px; background: {p["primary"]}"></div></div></div>'
            f'<div style="flex-grow: 1; display: flex; flex-direction: column; align-items: center; gap: 22px; padding: 28px 24px 16px">'
            f'<div style="font-size: 15px; font-weight: 500; color: {p["text2"]}">Rest</div>'
            f'<div style="width: 230px; height: 230px; border-radius: 115px; background: conic-gradient({p["primary"]} 0 84%, {p["line"]} 84% 100%); display: flex; align-items: center; justify-content: center">'
            f'<div style="width: 206px; height: 206px; border-radius: 103px; background: {p["bg"]}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px">'
            f'<span style="font-size: 60px; font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums">0:38</span><span style="font-size: 13px; color: {p["text3"]}">of 0:45</span></div></div>'
            f'<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; width: 100%">'
            f'<div style="{btn2}">−15 s</div><div style="display: flex; align-items: center; justify-content: center; min-height: 52px; border-radius: 14px; background: {p["primary"]}; color: {p["on_primary"]}; font-size: 16px; font-weight: 600">Skip rest</div><div style="{btn2}">+15 s</div></div>'
            f'<div style="font-size: 15px; font-weight: 500; color: {p["primary_text"]}; text-decoration: underline">Pause</div>'
            f'<div style="width: 100%; box-sizing: border-box; display: flex; flex-direction: column; gap: 4px; padding: 16px; border-radius: 16px; background: {p["fill"]}">'
            f'<span style="font-size: 13px; color: {p["text3"]}">Next</span><span style="font-size: 17px; font-weight: 600">Wall push-up · set 2 of 2</span><span style="font-size: 15px; color: {p["text2"]}">8 reps · stop 2 short of your limit</span></div></div>'
            f'<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 24px 28px; border-top: 1px solid {p["line"]}">'
            f'<div style="display: flex; align-items: center; justify-content: center; gap: 8px; height: 48px; border-radius: 14px; border: 1px solid {p["line_strong"]}; background: {p["surface"]}; font-size: 15px; font-weight: 500">'
            f'<span style="color: {p["danger"]}; display: flex">{svg("heart", 18)}</span>Something hurts</div>'
            f'<div style="text-align: center; font-size: 15px; font-weight: 500; color: {p["text2"]}">End workout</div></div></div>')


SWATCH_KEYS = [("bg", "Page"), ("surface", "Card"), ("fill", "Soft fill"), ("text", "Text"), ("text2", "Text 2"), ("primary", "Primary"),
               ("primary_soft", "Selected"), ("accent", "Points"), ("danger", "Stop")]


def swatches(p, label):
    cells = "".join(f'<div style="display: flex; flex-direction: column; gap: 4px; width: 78px"><span style="height: 44px; border-radius: 10px; background: {p[k]}; border: 1px solid rgba(0,0,0,.12)"></span>'
                    f'<span style="font-size: 12px; font-weight: 600">{n}</span><span style="font-size: 11px; color: #5C5C58; font-variant-numeric: tabular-nums">{p[k]}</span></div>' for k, n in SWATCH_KEYS)
    return f'<div style="display: flex; flex-direction: column; gap: 8px"><div style="font-size: 14px; font-weight: 600">{label}</div><div style="display: flex; gap: 10px">{cells}</div></div>'


def look(key):
    d = PAL["dirs"][key]
    nchecks = len(PAL["results"][f"{key}-light"])
    worst = min(PAL["results"][f"{key}-light"] + PAL["results"][f"{key}-dark"], key=lambda r: r[3] / r[4])
    cap = lambda t: f'<div style="font-size: 15px; font-weight: 600; color: #3A3A37">{t}</div>'
    phones = "".join(f'<div style="display: flex; flex-direction: column; gap: 10px">{cap(c)}{m}</div>' for c, m in [
        ("Light · Today", mock_today(d["light"])), ("Light · rest timer", mock_rest(d["light"])),
        ("Dark · Today", mock_today(d["dark"])), ("Dark · rest timer", mock_rest(d["dark"]))])
    html = (f'<div style="width: 1760px; height: 1260px; box-sizing: border-box; padding: 40px; {F}; background: #F4F4F2; color: #1F1F1F; display: flex; flex-direction: column; gap: 24px">'
            f'<div style="display: flex; justify-content: space-between; align-items: flex-end; gap: 24px">'
            f'<div><div style="font-size: 14px; font-weight: 600; color: #5C5C58">Direction {key}'
            + (f'<span style="margin-left: 10px; padding: 3px 10px; border-radius: 10px; background: {d["light"]["primary"]}; color: #FFFFFF; font-size: 13px">Chosen 8 Nov 2026</span>' if key == "A" else "")
            + f'</div><div style="font-size: 36px; font-weight: 600">{d["name"]}</div>'
            f'<div style="font-size: 17px; color: #3A3A37; margin-top: 4px">{d["mood"]}</div></div>'
            f'<div style="font-size: 14px; color: #3A3A37; text-align: right; line-height: 1.5">All {nchecks} contrast checks pass WCAG AA, in light and dark.<br>Closest: {worst[0]} at {worst[3]}:1 (needs {worst[4]}:1).</div></div>'
            f'<div style="display: flex; gap: 48px">{swatches(d["light"], "Light")}{swatches(d["dark"], "Dark")}</div>'
            f'<div style="display: flex; gap: 40px">{phones}</div></div>')
    save(f"Look{key}", f"Direction {key}: {d['name']}", f"Direction {key}: {d['name']} (light and dark)", html, 1760, 1260)


for k in ("A", "B", "C"):
    look(k)

# ---------- type and parts ----------
SCALE = [("Display", 32, 600, "Workout done"), ("Title", 26, 600, "Good morning, Ada"), ("Heading", 20, 600, "Full body A"),
         ("Subheading", 17, 600, "Sit to stand · set 2 of 2"), ("Body", 16, 400, "Stop 2 reps before you couldn't do another one."),
         ("Body small", 15, 400, "Your plan updates; your level is kept."), ("Note", 13, 400, "Answers save as you go."),
         ("Label", 12, 600, "ONLY FOR AGES 13 TO 17"), ("Timer", 64, 600, "0:38")]
rows = "".join(f'<div style="display: flex; align-items: baseline; gap: 24px; padding: 10px 0; border-bottom: 1px solid #E4E4E1">'
               f'<span style="width: 150px; flex-shrink: 0; font-size: 13px; color: #5C5C58">{n} · {s}px · {w}</span>'
               f'<span style="font-size: {s}px; font-weight: {w}; line-height: 1.3{"; letter-spacing: 0.04em" if n == "Label" else ""}{"; font-variant-numeric: tabular-nums" if n == "Timer" else ""}">{t}</span></div>' for n, s, w, t in SCALE)
rules = [("Font", "Inter only, weights 400, 500 and 600. Self-hosted as one small variable file, so it works offline and costs little data. Falls back to the phone's own font."),
         ("Sizes", "Body text is 16px on phones (15px for secondary text). Nothing smaller than 12px. Numbers in timers use even-width digits so they don't jump."),
         ("Line height", "1.5 for paragraphs, 1.25 for headings."),
         ("Corners", "12px inputs and chips · 14px buttons · 16 to 20px cards · 24px sheets and dialogs."),
         ("Spacing", "Steps of 4px: 4, 8, 12, 16, 20, 24, 32, 40."),
         ("Touch", "Every tap target at least 44 × 44px; main buttons 52px tall."),
         ("Icons", "Rounded line icons, 1.6 to 2px stroke, always with a text label in menus."),
         ("Motion", "Short and gentle (150 to 250ms). Turned off when the phone asks for reduced motion. The rest timer never flashes."),
         ("Dark mode", "Light, Dark, or Match my phone (default), in Me › Appearance. Dark uses deep tinted greys, never pure black, and softer brand colours.")]
rhtml = "".join(f'<div style="display: flex; gap: 16px; padding: 10px 0; border-bottom: 1px solid #E4E4E1; font-size: 14px; line-height: 1.5">'
                f'<span style="width: 110px; flex-shrink: 0; font-weight: 600">{a}</span><span style="color: #3A3A37">{b}</span></div>' for a, b in rules)
type_html = (f'<div style="width: 1500px; height: 1260px; box-sizing: border-box; padding: 40px; {F}; background: #FFFFFF; color: #1F1F1F; display: flex; flex-direction: column; gap: 24px">'
             f'<div><div style="font-size: 14px; font-weight: 600; color: #5C5C58">All directions</div><div style="font-size: 36px; font-weight: 600">Type and the basics</div>'
             f'<div style="font-size: 17px; color: #3A3A37; margin-top: 4px">These stay the same whichever colours you pick.</div></div>'
             f'<div style="display: flex; gap: 48px"><div style="flex: 1 1 0; display: flex; flex-direction: column">{rows}</div>'
             f'<div style="flex: 1 1 0; display: flex; flex-direction: column">{rhtml}</div></div></div>')
save("LookType", "Type and basics", "Type and the basics (all directions)", type_html, 1500, 1260)
