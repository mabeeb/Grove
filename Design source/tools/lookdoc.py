"""Writes 'Look and feel.md' for the chosen direction, with exact contrast numbers."""
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
PAL = json.load(open(os.path.join(HERE, "palettes.json"), encoding="utf-8"))
K = "A"
d = PAL["dirs"][K]
L, Dk = d["light"], d["dark"]
USE = [("bg", "Page background"), ("surface", "Cards, sheets, dialogs, the bottom bar and side menu"),
       ("fill", "Soft panels (This week, Next up), chips, the timer track"), ("line", "Dividers and card borders"),
       ("line_strong", "Borders of inputs and secondary buttons (must stay visible)"), ("text", "Main text and headings"),
       ("text2", "Secondary text, list items"), ("text3", "Hints, notes, inactive tabs, small labels"),
       ("primary", "Main buttons, progress bars, the timer ring, today's dot, selected outlines"), ("on_primary", "Text and icons on primary"),
       ("primary_text", "Links, the active tab, text that must read as \"brand\""), ("primary_soft", "Selected option background, info banners"),
       ("accent", "Points and trophy: icons and big numbers only, never small text"), ("success", "Done ticks and \"saved\" icons"),
       ("warning", "Caution text (for example \"see a doctor if this lasts a week\")"),
       ("danger", "Stops, the \"Something hurts\" icon, delete. Always with an icon and words, never colour alone")]
css_name = lambda k: "--" + k.replace("_", "-")
rows = "\n".join(f"| `{css_name(k)}` | {u} | `{L[k]}` | `{Dk[k]}` |" for k, u in USE)
res_l = {r[0]: r for r in PAL["results"][f"{K}-light"]}
res_d = {r[0]: r for r in PAL["results"][f"{K}-dark"]}
crow = "\n".join(f"| {w} | {res_l[w][3]}:1 | {res_d[w][3]}:1 | {res_l[w][4]}:1 |" for w in res_l)
vars_l = "\n".join(f"  {css_name(k)}: {L[k]};" for k, _ in USE)
vars_d = "\n".join(f"  {css_name(k)}: {Dk[k]};" for k, _ in USE)

md = f"""# Look and Feel

Workout App 1.0 · 8 Nov 2026 · **Direction A, Fresh green**, chosen 8 Nov 2026 · the colours, type and basics to code from

Green for health and growth, gold for points, red only for stops. Each meaning has its own colour, so they never get mixed up. All three options are still on the [design canvas](https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE) (top row), and on page 2 of `Workout App UI UX (8 Nov 2026).pdf`.

**Rule for your code:** use the tokens below (CSS variables) everywhere. Never type a hex colour inside a component. That's what makes dark mode, and any later colour change, a one-line edit.

## 1. Colours

| Token | Use it for | Light | Dark |
| --- | --- | --- | --- |
{rows}

## 2. Contrast (WCAG 2.2 AA)

Checked 8 Nov 2026. Every pair passes in light and dark. Body text even reaches the stricter AAA level (7:1).

| Check | Light | Dark | Needs |
| --- | --- | --- | --- |
{crow}

**If you add a colour later:**
- Small text needs at least 4.5:1 against its background.
- Large text (24px, or 19px bold) and icons or borders need at least 3:1.
- The check is the same formula as `palettes.py` in the wireframe tools, or any online "contrast checker".

## 3. Dark mode

- **Setting:** Me › Appearance: Light, Dark, or Match my phone (the default). Laptops and older phones without a system dark mode still get it.
- **Backgrounds:** deep green-tinted greys, never pure black, so text doesn't "buzz" and cards stay visible.
- **Brand colours:** primary and accent get lighter and softer in dark mode, as in the table above. Button text flips to near-black on the light green.
- **Depth:** shown with lighter surfaces, not shadows.
- **Everything else:** images and illustrations get a dark version, or sit on a `--surface` card.

## 4. Type

One font: **Inter** (free, open licence), weights 400, 500 and 600. Self-host one variable `.woff2` file (Latin subset, about 100 KB) instead of loading Google Fonts, so it works offline and costs less data. Fallback: `system-ui, sans-serif`.

| Style | Size | Weight | Line height | Used for |
| --- | --- | --- | --- | --- |
| Display | 32px | 600 | 1.2 | "Workout done", big moments |
| Title | 26px (30px laptop) | 600 | 1.25 | Page titles |
| Heading | 20px | 600 | 1.3 | Card titles |
| Subheading | 17px | 600 | 1.35 | Exercise names, "Next" |
| Body | 16px | 400 | 1.5 | Paragraphs, options |
| Body small | 15px | 400 | 1.5 | Secondary text, lists |
| Note | 13px | 400 | 1.45 | Hints, "why we ask" |
| Label | 12px | 600, uppercase, 0.04em spacing | 1.3 | "Only for ages 13 to 17" |
| Timer | 64px (72px laptop) | 600, `font-variant-numeric: tabular-nums` | 1 | Rest timer, counts |

Nothing smaller than 12px. On phones, inputs use 16px text so iPhones don't zoom in when typing.

## 5. Basics

| Thing | Rule |
| --- | --- |
| Corners | 12px inputs and chips · 14px buttons · 16 to 20px cards · 24px sheets and dialogs · 28px phone frame previews |
| Spacing | Steps of 4px: 4, 8, 12, 16, 20, 24, 32, 40 |
| Touch | Every tap target at least 44 × 44px; main buttons 52px tall |
| Buttons | Primary: `--primary` fill, `--on-primary` text. Secondary: `--surface` fill, `--line-strong` border, `--text` text. Text button: `--primary-text`, underlined |
| Selected option | 2px `--primary` border, `--primary-soft` fill |
| Focus | 2px `--primary-text` outline, 2px away from the element, on everything you can tab to |
| Icons | Rounded line icons, 1.6px stroke (2px when active), always with a text label in menus |
| Motion | 150 to 250ms, ease-out. Off when the phone asks for reduced motion. The rest timer never flashes |

## 6. For your code

```css
:root {{
  color-scheme: light dark;
{vars_l}
}}
/* "Dark" chosen in Me > Appearance */
:root[data-theme="dark"] {{
{vars_d}
}}
/* "Match my phone" (no data-theme set) and the phone is in dark mode */
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) {{
{chr(10).join("  " + l for l in vars_d.splitlines())}
  }}
}}
```

**How the Appearance setting works:**
- **Light:** set `data-theme="light"` on `<html>`.
- **Dark:** set `data-theme="dark"` on `<html>`.
- **Match my phone:** remove `data-theme`.
- **Saving it:** keep the choice in the device's storage, and apply it before the first paint, so the screen doesn't flash white.
- **Browser bar:** add `<meta name="theme-color" content="{L['bg']}" media="(prefers-color-scheme: light)">` and the dark one with `{Dk['bg']}`.

## 7. Next

1. **Colour screens:** apply Fresh green to the screens, light and dark, starting with the main flow (onboarding, Today, workout, rest, done).
2. **App name and icon:** the name is still a placeholder.
3. **Illustration style:** for the welcome screen, empty states, lessons and "Workout done". Simple, warm, with people who look like your users.
"""
out = os.path.join(HERE, "Look and feel.md")
open(out, "w", encoding="utf-8", newline="\n").write(md)
print("written", out)
