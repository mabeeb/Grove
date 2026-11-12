"""Three colour directions, light and dark, with WCAG contrast checks."""
import sys, json
sys.stdout.reconfigure(encoding="utf-8")

DIRS = {
    "A": {"name": "Fresh green", "mood": "Growth and health. Calm, steady, outdoors.",
          "light": dict(bg="#F7F8F6", surface="#FFFFFF", fill="#EEF2EF", line="#E1E6E2", line_strong="#7F8B84", text="#17201B", text2="#45514A", text3="#58645D",
                        primary="#1E6B4A", on_primary="#FFFFFF", primary_text="#1E6B4A", primary_soft="#E2F1E8", accent="#B7791F", success="#1E7A45", warning="#8A5A00", danger="#B3261E"),
          "dark": dict(bg="#0F1412", surface="#171E1A", fill="#1F2823", line="#2B352F", line_strong="#76837C", text="#E7EEEA", text2="#B7C3BC", text3="#9AA79F",
                       primary="#6FD3A0", on_primary="#08150F", primary_text="#7FDAAC", primary_soft="#1D3529", accent="#F2C25B", success="#6FD39A", warning="#F0B65A", danger="#F28B82")},
    "B": {"name": "Calm teal and coral", "mood": "Cool and calm, with a warm coral for wins and points.",
          "light": dict(bg="#F6F8F9", surface="#FFFFFF", fill="#EDF3F4", line="#DFE7EA", line_strong="#7B8B92", text="#14212A", text2="#43525C", text3="#56656E",
                        primary="#0E6A75", on_primary="#FFFFFF", primary_text="#0E6A75", primary_soft="#DDF0F2", accent="#C4553C", success="#1E7A45", warning="#8A5A00", danger="#B3261E"),
          "dark": dict(bg="#0E1416", surface="#162024", fill="#1D2A2F", line="#29373D", line_strong="#73848B", text="#E5EEF1", text2="#B5C4CA", text3="#98A8AE",
                       primary="#62C8D3", on_primary="#061417", primary_text="#74D0DA", primary_soft="#173840", accent="#F2907A", success="#6FD39A", warning="#F0B65A", danger="#F28B82")},
    "C": {"name": "Warm sunrise", "mood": "Warm and encouraging, like early-morning light.",
          "light": dict(bg="#FBF8F4", surface="#FFFFFF", fill="#F6EFE7", line="#EBE1D6", line_strong="#8F8173", text="#241A13", text2="#574A40", text3="#66584D",
                        primary="#A9441C", on_primary="#FFFFFF", primary_text="#A9441C", primary_soft="#FBE6DA", accent="#2E7D6B", success="#1E7A45", warning="#8A5A00", danger="#9F1B1B"),
          "dark": dict(bg="#15110E", surface="#1F1915", fill="#29211B", line="#372D25", line_strong="#84766A", text="#F3EBE4", text2="#C9BBAF", text3="#AC9E92",
                       primary="#F0915F", on_primary="#1E0E06", primary_text="#F4A178", primary_soft="#3D2519", accent="#6CC4AE", success="#6FD39A", warning="#F0B65A", danger="#FF8A80")},
}

def lum(h):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def cr(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)

# (foreground, background, minimum, what it is)
CHECKS = [("text", "bg", 7, "body text"), ("text", "surface", 7, "body text on cards"), ("text", "fill", 4.5, "text on soft fill"),
          ("text2", "surface", 4.5, "secondary text"), ("text2", "fill", 4.5, "secondary text on fill"), ("text3", "surface", 4.5, "hints and notes"),
          ("text3", "bg", 4.5, "notes on page"), ("on_primary", "primary", 4.5, "button text"), ("primary_text", "surface", 4.5, "links"),
          ("primary_text", "bg", 4.5, "links on page"), ("text", "primary_soft", 4.5, "selected option text"), ("line_strong", "surface", 3, "input borders"),
          ("primary", "surface", 3, "selected outline"), ("danger", "surface", 4.5, "stop and warning text"), ("success", "surface", 3, "success icons"),
          ("warning", "surface", 4.5, "warning text"), ("accent", "surface", 3, "points and trophy icons")]

results, fails = {}, []
for k, d in DIRS.items():
    for mode in ("light", "dark"):
        p = d[mode]
        rows = []
        for fg, bg, mn, what in CHECKS:
            r = cr(p[fg], p[bg])
            rows.append([what, fg, bg, round(r, 2), mn, r >= mn])
            if r < mn:
                fails.append(f"{k} {mode}: {fg} on {bg} = {r:.2f} (needs {mn})")
        results[f"{k}-{mode}"] = rows
print("FAILS:", fails or "none")
for key, rows in results.items():
    worst = min(rows, key=lambda r: r[3] / r[4])
    print(f"{key}: lowest margin {worst[1]} on {worst[2]} = {worst[3]} (min {worst[4]})")
json.dump({"dirs": DIRS, "results": results}, open(__file__.replace("palettes.py", "palettes.json"), "w", encoding="utf-8"), indent=1)
