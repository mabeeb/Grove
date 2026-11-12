# Look and Feel

Workout App 1.0 · 8 Nov 2026 · **Direction A, Fresh green**, chosen 8 Nov 2026 · the colours, type and basics to code from

Green for health and growth, gold for points, red only for stops. Each meaning has its own colour, so they never get mixed up. All three options are still on the [design canvas](https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE) (top row), and on page 2 of `Workout App UI UX (12 Nov 2026).pdf`.

**Rule for your code:** use the tokens below (CSS variables) everywhere. Never type a hex colour inside a component. That's what makes dark mode, and any later colour change, a one-line edit.

## 1. Colours

| Token | Use it for | Light | Dark |
| --- | --- | --- | --- |
| `--bg` | Page background | `#F7F8F6` | `#0F1412` |
| `--surface` | Cards, sheets, dialogs, the bottom bar and side menu | `#FFFFFF` | `#171E1A` |
| `--fill` | Soft panels (This week, Next up), chips, the timer track | `#EEF2EF` | `#1F2823` |
| `--line` | Dividers and card borders | `#E1E6E2` | `#2B352F` |
| `--line-strong` | Borders of inputs and secondary buttons (must stay visible) | `#7F8B84` | `#76837C` |
| `--text` | Main text and headings | `#17201B` | `#E7EEEA` |
| `--text2` | Secondary text, list items | `#45514A` | `#B7C3BC` |
| `--text3` | Hints, notes, inactive tabs, small labels | `#58645D` | `#9AA79F` |
| `--primary` | Main buttons, progress bars, the timer ring, today's dot, selected outlines | `#1E6B4A` | `#6FD3A0` |
| `--on-primary` | Text and icons on primary | `#FFFFFF` | `#08150F` |
| `--primary-text` | Links, the active tab, text that must read as "brand" | `#1E6B4A` | `#7FDAAC` |
| `--primary-soft` | Selected option background, info banners | `#E2F1E8` | `#1D3529` |
| `--accent` | Points and trophy: icons and big numbers only, never small text | `#B7791F` | `#F2C25B` |
| `--success` | Done ticks and "saved" icons | `#1E7A45` | `#6FD39A` |
| `--warning` | Caution text (for example "see a doctor if this lasts a week") | `#8A5A00` | `#F0B65A` |
| `--danger` | Stops, the "Something hurts" icon, delete. Always with an icon and words, never colour alone | `#B3261E` | `#F28B82` |

## 2. Contrast (WCAG 2.2 AA)

Checked 8 Nov 2026. Every pair passes in light and dark. Body text even reaches the stricter AAA level (7:1).

| Check | Light | Dark | Needs |
| --- | --- | --- | --- |
| body text | 15.66:1 | 15.78:1 | 7:1 |
| body text on cards | 16.68:1 | 14.4:1 | 7:1 |
| text on soft fill | 14.76:1 | 12.85:1 | 4.5:1 |
| secondary text | 8.3:1 | 9.33:1 | 4.5:1 |
| secondary text on fill | 7.35:1 | 8.33:1 | 4.5:1 |
| hints and notes | 6.18:1 | 6.79:1 | 4.5:1 |
| notes on page | 5.8:1 | 7.44:1 | 4.5:1 |
| button text | 6.45:1 | 10.23:1 | 4.5:1 |
| links | 6.45:1 | 10.13:1 | 4.5:1 |
| links on page | 6.05:1 | 11.09:1 | 4.5:1 |
| selected option text | 14.28:1 | 11.18:1 | 4.5:1 |
| input borders | 3.54:1 | 4.29:1 | 3:1 |
| selected outline | 6.45:1 | 9.3:1 | 3:1 |
| stop and warning text | 6.54:1 | 7.11:1 | 4.5:1 |
| success icons | 5.35:1 | 9.26:1 | 3:1 |
| warning text | 5.93:1 | 9.33:1 | 4.5:1 |
| points and trophy icons | 3.64:1 | 10.22:1 | 3:1 |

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
:root {
  color-scheme: light dark;
  --bg: #F7F8F6;
  --surface: #FFFFFF;
  --fill: #EEF2EF;
  --line: #E1E6E2;
  --line-strong: #7F8B84;
  --text: #17201B;
  --text2: #45514A;
  --text3: #58645D;
  --primary: #1E6B4A;
  --on-primary: #FFFFFF;
  --primary-text: #1E6B4A;
  --primary-soft: #E2F1E8;
  --accent: #B7791F;
  --success: #1E7A45;
  --warning: #8A5A00;
  --danger: #B3261E;
}
/* "Dark" chosen in Me > Appearance */
:root[data-theme="dark"] {
  --bg: #0F1412;
  --surface: #171E1A;
  --fill: #1F2823;
  --line: #2B352F;
  --line-strong: #76837C;
  --text: #E7EEEA;
  --text2: #B7C3BC;
  --text3: #9AA79F;
  --primary: #6FD3A0;
  --on-primary: #08150F;
  --primary-text: #7FDAAC;
  --primary-soft: #1D3529;
  --accent: #F2C25B;
  --success: #6FD39A;
  --warning: #F0B65A;
  --danger: #F28B82;
}
/* "Match my phone" (no data-theme set) and the phone is in dark mode */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0F1412;
    --surface: #171E1A;
    --fill: #1F2823;
    --line: #2B352F;
    --line-strong: #76837C;
    --text: #E7EEEA;
    --text2: #B7C3BC;
    --text3: #9AA79F;
    --primary: #6FD3A0;
    --on-primary: #08150F;
    --primary-text: #7FDAAC;
    --primary-soft: #1D3529;
    --accent: #F2C25B;
    --success: #6FD39A;
    --warning: #F0B65A;
    --danger: #F28B82;
  }
}
```

**How the Appearance setting works:**
- **Light:** set `data-theme="light"` on `<html>`.
- **Dark:** set `data-theme="dark"` on `<html>`.
- **Match my phone:** remove `data-theme`.
- **Saving it:** keep the choice in the device's storage, and apply it before the first paint, so the screen doesn't flash white.
- **Browser bar:** add `<meta name="theme-color" content="#F7F8F6" media="(prefers-color-scheme: light)">` and the dark one with `#0F1412`.

## 7. The coloured screens (done 8 Nov 2026)

All 136 screens on the [design canvas](https://claude.ai/artifact/BkirfqvbbQT1Uc3ANU76CE) now use these tokens. 21 main screens also have a dark version, in the "Dark mode" row near the top: 15 phone, 5 laptop, and the admin overview.

How each grey from the wireframes became a token, which is the same mapping your components should follow:

| Was (grey wireframe) | Now |
| --- | --- |
| Black button with white text | `--primary` with `--on-primary` |
| Selected option (thick black border, grey fill) | 2px `--primary` border, `--primary-soft` fill |
| Active tab or menu item | `--primary-text`, with a `--primary-soft` background in the laptop menu |
| Plain text links | `--primary-text` |
| Main text · secondary text · hints | `--text` · `--text2` · `--text3` |
| Card borders and dividers | `--line` (cards get a `--surface` fill on the `--bg` page) |
| Input, option and secondary button borders | `--line-strong` |
| Grey panels and chips | `--fill` |
| Progress bars and the timer ring | `--primary` on a `--line` track |
| Trophy and points | `--accent` |
| Dimmed background behind dialogs and sheets | `--scrim` |

## 8. Next

1. **App name and icon:** the name is still a placeholder.
2. **Illustration style:** for the welcome screen, empty states, lessons and "Workout done". Simple, warm, with people who look like your users.
3. **Danger colour on stop screens:** the "see a doctor" and "no workout today" screens still use neutral greens. A quiet `--danger` tint on their icon could make them stand out, if a reviewer agrees.
