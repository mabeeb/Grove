"""Ayo in colour, in moving parts (owner's request, 29 Nov 2026: the detailed Ayo everywhere, with his beak and
eyes still moving).

The same bird as the coin (`ayo_coin.py`: the same outlines), in an African grey's own colours: grey
feathers with pale scalloped edges, a darker wing, a red tail, the bare white face, a black hooked beak,
and his green headband knotted at the back. He is drawn as seven layers on one 1000 x 1000 frame, so they
line up exactly when stacked, and the app moves them (apps/web/components/Guide.tsx):

    base   tail, body, legs and feet (still)       wing   lifts on "cheer" (turns round the shoulder)
    head   head, face, band, upper beak (nods)      jaw    the lower beak (opens when talking)
    eye    the eye (blinks)                         pupil  looks up when thinking
    brow   shows when caring or serious

Run from the project folder:
    python3 "Design source/tools/ayo_parts.py"            # writes apps/web/assets/ayo/*.png
    python3 "Design source/tools/ayo_parts.py" --out DIR  # somewhere else, with a preview of all the parts
Needs: google-chrome (or chromium) and Pillow.
"""
import argparse
import math
import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ayo_coin  # noqa: E402  (the shared outlines and the renderer)

ROOT = ayo_coin.ROOT
OUT = os.path.join(ROOT, "apps", "web", "assets", "ayo")
PX = 720  # each part's PNG is PX x PX (sharp up to about 240 points on a 3x phone)

# The coin's outlines are drawn in its 1024 frame; this places them in Ayo's 1000 frame (big head at the top,
# feet near the bottom). The app's pivots below are in the 1000 frame.
FRAME = "translate(-383.5 -329) scale(1.5)"


def to_frame(x, y):
    return 1.5 * x - 383.5, 1.5 * y - 329


PIVOTS = {
    "neck": to_frame(585, 400),   # the head nods and tilts round here
    "hinge": to_frame(666, 346),  # the lower beak opens round here
    "eye": to_frame(634, 318),    # the eye blinks round its middle
    "shoulder": to_frame(522, 420),  # the wing lifts round here
}

# Colours (an African grey, with Ayo's green band from the app's theme)
OUTLINE = "#4A5357"
GREY_LIGHT = "#C9D0D2"
EDGE = "#DDE2E3"        # the pale edge of each grey feather
BAND = "#1E6B4A"
BAND_LIGHT = "#2F8A62"
FACE = "#F3F5F5"
BEAK = "#2A2D2E"
TAIL = "#C8312A"
TAIL_DARK = "#97231E"
FOOT = "#565E61"
IRIS = "#F4F1E4"        # an African grey's pale iris

DEFS = f"""<defs>
  <linearGradient id="bodyG" x1="0.25" y1="0" x2="0.75" y2="1">
    <stop offset="0" stop-color="#B2BABD"/><stop offset="0.55" stop-color="#9AA4A7"/><stop offset="1" stop-color="#7E888C"/>
  </linearGradient>
  <linearGradient id="headG" x1="0.2" y1="0" x2="0.8" y2="1">
    <stop offset="0" stop-color="#B9C1C4"/><stop offset="1" stop-color="#8E989B"/>
  </linearGradient>
  <linearGradient id="wingG" x1="0.1" y1="0" x2="0.6" y2="1">
    <stop offset="0" stop-color="#8A9498"/><stop offset="1" stop-color="#666F73"/>
  </linearGradient>
  <linearGradient id="featherG" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#6E787C"/><stop offset="1" stop-color="#4E575B"/>
  </linearGradient>
  <linearGradient id="covertG" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#959FA2"/><stop offset="1" stop-color="#7A8488"/>
  </linearGradient>
  <linearGradient id="tailG" x1="0" y1="0" x2="0.3" y2="1">
    <stop offset="0" stop-color="{TAIL}"/><stop offset="1" stop-color="{TAIL_DARK}"/>
  </linearGradient>
  <linearGradient id="bandG" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{BAND_LIGHT}"/><stop offset="1" stop-color="{BAND}"/>
  </linearGradient>
  <linearGradient id="beakG" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4A4F51"/><stop offset="1" stop-color="{BEAK}"/>
  </linearGradient>
  <radialGradient id="faceG" cx="45%" cy="40%" r="65%">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E3E8E8"/>
  </radialGradient>
  <pattern id="scales" width="20" height="14" patternUnits="userSpaceOnUse">
    <path d="M0 14 Q10 1 20 14 M-10 7 Q0 -6 10 7 M10 7 Q20 -6 30 7" fill="none" stroke="{EDGE}" stroke-width="1.6" opacity="0.42"/>
  </pattern>
  <pattern id="scalesLarge" width="28" height="19" patternUnits="userSpaceOnUse">
    <path d="M0 19 Q14 1 28 19 M-14 9.5 Q0 -8.5 14 9.5 M14 9.5 Q28 -8.5 42 9.5" fill="none" stroke="{EDGE}" stroke-width="1.8" opacity="0.42"/>
  </pattern>
  <pattern id="scalesSmall" width="13" height="9" patternUnits="userSpaceOnUse">
    <path d="M0 9 Q6.5 1 13 9 M-6.5 4.5 Q0 -3.5 6.5 4.5 M6.5 4.5 Q13 -3.5 19.5 4.5" fill="none" stroke="{EDGE}" stroke-width="1.2" opacity="0.5"/>
  </pattern>
  <pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
    <path d="M0 0 V8" stroke="#145238" stroke-width="1.6" opacity="0.5"/>
  </pattern>
  <clipPath id="bodyClip"><path d="{ayo_coin.BODY}"/></clipPath>
  <clipPath id="headClip"><path d="{ayo_coin.HEAD}"/></clipPath>
  <clipPath id="wingClip"><path d="{ayo_coin.WING}"/></clipPath>
  <clipPath id="bandClip"><path d="{ayo_coin.BAND}"/></clipPath>
  <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/>
    <feSpecularLighting in="b" surfaceScale="3" specularConstant="0.45" specularExponent="14" lighting-color="#FFFFFF" result="s">
      <feDistantLight azimuth="225" elevation="45"/>
    </feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="sIn"/>
    <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="sIn"/></feMerge>
  </filter>
</defs>"""


def svg(inner):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000">{DEFS}'
            f'<g transform="{FRAME}" filter="url(#soft)">{inner}</g></svg>')


def outline(d, w=2.2):
    return f'<path d="{d}" fill="none" stroke="{OUTLINE}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>'


# ---- the parts -------------------------------------------------------------------------------------------
def base():
    tail = (f'<path d="{ayo_coin.TAIL}" fill="url(#tailG)"/>'
            f'<path d="{ayo_coin.TAIL_LINES}" fill="none" stroke="{TAIL_DARK}" stroke-width="2" stroke-linecap="round" opacity="0.8"/>'
            + outline(ayo_coin.TAIL))
    feet = []
    for fx, fy in ((560, 806), (622, 800)):        # standing: two toes forward, one back
        feet.append(f'<path d="M {fx} {fy - 44} L {fx} {fy - 6}" stroke="{FOOT}" stroke-width="12" stroke-linecap="round"/>')
        for d in (f"M {fx} {fy - 6} C {fx + 12} {fy - 6} {fx + 24} {fy - 2} {fx + 32} {fy + 4}",
                  f"M {fx} {fy - 6} C {fx + 10} {fy} {fx + 18} {fy + 8} {fx + 22} {fy + 14}",
                  f"M {fx} {fy - 6} C {fx - 10} {fy - 4} {fx - 20} {fy} {fx - 26} {fy + 6}"):
            feet.append(f'<path d="{d}" fill="none" stroke="{OUTLINE}" stroke-width="12" stroke-linecap="round"/>')
            feet.append(f'<path d="{d}" fill="none" stroke="{FOOT}" stroke-width="9" stroke-linecap="round"/>')
            feet.append(f'<path d="{d}" fill="none" stroke="#7D8689" stroke-width="9" stroke-linecap="round" stroke-dasharray="1.2 4.5"/>')
    body = (f'<path d="{ayo_coin.BODY}" fill="url(#bodyG)"/>'
            f'<rect x="400" y="360" width="340" height="140" fill="url(#scales)" clip-path="url(#bodyClip)"/>'
            f'<rect x="400" y="500" width="340" height="290" fill="url(#scalesLarge)" clip-path="url(#bodyClip)"/>'
            f'<path d="M 700 470 C 716 540 716 620 690 690" fill="none" stroke="#FFFFFF" stroke-width="6" opacity="0.35" stroke-linecap="round"/>'
            + outline(ayo_coin.BODY, 2.4))
    return tail + "".join(feet) + body


def wing():
    parts = [f'<path d="{ayo_coin.WING}" fill="url(#wingG)"/>', '<g clip-path="url(#wingClip)">']
    for i in range(8):                               # long flight feathers, back to front
        bx, by = 488 + i * 15, 560 + i * 10
        tx, ty = 462 + i * 9, 852 - i * 26
        dx, dy = tx - bx, ty - by
        ln = math.hypot(dx, dy)
        nx, ny = -dy / ln, dx / ln
        mx, my = bx + dx * 0.55, by + dy * 0.55
        d = (f"M {bx:.0f} {by:.0f} Q {mx + nx * 15:.0f} {my + ny * 15:.0f} {tx:.0f} {ty:.0f} "
             f"Q {mx - nx * 9:.0f} {my - ny * 9:.0f} {bx:.0f} {by:.0f} Z")
        parts.append(f'<path d="{d}" fill="url(#featherG)" stroke="{OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>')
        parts.append(f'<path d="M {bx:.0f} {by:.0f} Q {mx + nx * 3:.0f} {my + ny * 3:.0f} {tx:.0f} {ty:.0f}" fill="none" stroke="#8E989C" stroke-width="1.2"/>')
        parts.append(f'<path d="M {mx + nx * 12:.0f} {my + ny * 12:.0f} Q {tx + nx * 4:.0f} {ty - 30:.0f} {tx:.0f} {ty:.0f}" fill="none" stroke="#A3ACAF" stroke-width="2" opacity="0.6"/>')
    for row in range(3, -1, -1):                     # coverts: tiers of rounded tips with pale edges
        size = 24 + row * 3
        x0 = 462 + (row % 2) * size / 2
        for i in range(8):
            x = x0 + i * size
            y = 448 + row * 32 + ((x - 540) / 70) ** 2 * 6
            h = size * 0.95
            d = f"M {x:.1f} {y:.1f} q 0 {h * 0.85:.1f} {size / 2:.1f} {h:.1f} q {size / 2:.1f} {-h * 0.15:.1f} {size / 2:.1f} {-h:.1f} Z"
            parts.append(f'<path d="{d}" fill="url(#covertG)" stroke="{OUTLINE}" stroke-width="1.3" stroke-linejoin="round"/>')
            parts.append(f'<path d="M {x + 2:.1f} {y + h * 0.6:.1f} q {size / 2 - 2:.1f} {h * 0.45:.1f} {size - 4:.1f} 0" fill="none" stroke="{EDGE}" stroke-width="1.6" opacity="0.8"/>')
    parts.append("</g>")
    parts.append(outline(ayo_coin.WING, 2.4))
    return "".join(parts)


def head():
    knot = f'<path d="{ayo_coin.KNOT}" fill="url(#bandG)"/>' + outline(ayo_coin.KNOT, 2)
    shape = (f'<path d="{ayo_coin.HEAD}" fill="url(#headG)"/>'
             f'<rect x="470" y="230" width="240" height="200" fill="url(#scalesSmall)" clip-path="url(#headClip)"/>'
             + outline(ayo_coin.HEAD, 2.4))
    face = f'<path d="{ayo_coin.FACE}" fill="url(#faceG)"/>'
    wrinkles = "".join(
        f'<path d="M {x} {y} q 6 -3 12 0" fill="none" stroke="#C9D0D0" stroke-width="1.2" opacity="0.8"/>'
        for x, y in ((606, 304), (612, 336), (650, 352), (668, 338), (660, 296), (622, 352)))
    cheek = []
    cx, cy = 640, 320
    for i in range(26):                              # feathers meeting the bare face
        a = math.radians(110 + i * 6.5)
        r0 = 48 + 4 * math.sin(i)
        x1, y1 = cx + r0 * math.cos(a), cy + r0 * math.sin(a) * 0.85
        x2, y2 = cx + (r0 + 10) * math.cos(a), cy + (r0 + 10) * math.sin(a) * 0.85
        cheek.append(f'<path d="M {x1:.1f} {y1:.1f} L {x2:.1f} {y2:.1f}" stroke="#7F898C" stroke-width="1.3" stroke-linecap="round" opacity="0.7"/>')
    eye_ring = f'<circle cx="634" cy="318" r="21" fill="#E6EAEA" stroke="#C3CACA" stroke-width="1.2"/>'
    beak = (f'<path d="{ayo_coin.BEAK_UPPER}" fill="url(#beakG)"/>'
            f'<path d="M690 298 C 708 312 716 336 712 362" fill="none" stroke="#8A9093" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>'
            f'<path d="M 664 300 C 670 312 670 326 666 338" fill="none" stroke="#5A5F61" stroke-width="2"/>'
            f'<ellipse cx="678" cy="302" rx="3.6" ry="2.6" fill="#0F1112"/>'
            + outline(ayo_coin.BEAK_UPPER, 2))
    band = (f'<path d="{ayo_coin.BAND}" fill="url(#bandG)"/>'
            f'<rect x="480" y="240" width="210" height="110" fill="url(#weave)" clip-path="url(#bandClip)"/>'
            f'<path d="M 512 300 C 556 274 608 262 668 268" fill="none" stroke="#5FB389" stroke-width="2.5" opacity="0.6" stroke-linecap="round"/>'
            + outline(ayo_coin.BAND, 2.2))
    return knot + shape + face + wrinkles + "".join(cheek) + f'<path d="{ayo_coin.FACE}" fill="none" stroke="#C3CACA" stroke-width="1.4"/>' + eye_ring + beak + band


def jaw():
    return (f'<path d="{ayo_coin.BEAK_LOWER}" fill="url(#beakG)"/>'
            f'<path d="M 670 352 C 680 356 688 364 690 374" fill="none" stroke="#6A6F71" stroke-width="2" opacity="0.8"/>'
            + outline(ayo_coin.BEAK_LOWER, 2))


def eye():
    return (f'<circle cx="634" cy="318" r="15" fill="{IRIS}"/>'
            f'<circle cx="634" cy="318" r="15" fill="none" stroke="{OUTLINE}" stroke-width="2.2"/>')


def pupil():
    return ('<circle cx="637" cy="318" r="8.5" fill="#141617"/>'
            '<circle cx="640" cy="314" r="2.8" fill="#FFFFFF"/>')


def brow():
    return f'<path d="M 617 297 C 627 290 642 289 653 294" fill="none" stroke="{OUTLINE}" stroke-width="4.5" stroke-linecap="round"/>'


PARTS = {"base": base, "wing": wing, "head": head, "jaw": jaw, "eye": eye, "pupil": pupil, "brow": brow}


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=OUT, help="folder for the PNGs (default: apps/web/assets/ayo)")
    args = ap.parse_args()
    from PIL import Image

    os.makedirs(args.out, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        layers = []
        for name, draw in PARTS.items():
            raw = os.path.join(tmp, f"{name}.png")
            ayo_coin.render(svg(draw()), 1000, raw)
            img = Image.open(raw).convert("RGBA").resize((PX, PX), Image.LANCZOS)
            img.save(os.path.join(args.out, f"{name}.png"), optimize=True)
            layers.append((name, img))
        if args.out != OUT:  # a look-first run also gets every part stacked, as the app shows him
            stack = Image.new("RGBA", (PX, PX), (239, 247, 242, 255))
            for name in ("base", "wing", "jaw", "head", "eye", "pupil"):
                stack.alpha_composite(dict(layers)[name])
            stack.save(os.path.join(args.out, "preview.png"))
    print("Wrote", ", ".join(f"{n}.png" for n in PARTS), "to", args.out)
    print("Pivots (1000 frame):", {k: (round(x, 1), round(y, 1)) for k, (x, y) in PIVOTS.items()})


if __name__ == "__main__":
    main()
