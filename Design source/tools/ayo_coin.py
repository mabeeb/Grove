"""Ayo's coin: the commit screen's coin and the app's icons (owner's design, 29 Nov 2026).

Ayo, the African grey parrot, engraved in light green on a pale coin: a milled rim, a raised lip, a
beaded ring, and Ayo perched on an orchid branch in raised relief, lit from the top left. Everything
is drawn here as SVG and rendered to PNG with headless Chrome (the same Chrome the screens download
uses), so no picture is drawn by hand and the art can be changed by editing this file.

Run from the project folder:
    python3 "Design source/tools/ayo_coin.py"            # writes the PNGs into apps/web/assets/
    python3 "Design source/tools/ayo_coin.py" --out DIR  # writes them somewhere else to look first
Needs: google-chrome (or chromium) and Pillow (python3 -m pip install pillow) for resizing.
"""
import argparse
import math
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSETS = os.path.join(ROOT, "apps", "web", "assets")

# Colours: the coin's light greens and the board behind the icon.
BOARD = "#EFF7F2"
LINE = "#4F8E6E"       # the engraving's line: light green, dark enough to read on the coin
LINE_SOFT = "#7FB297"  # finer detail lines
RELIEF = "#DCEDE3"     # Ayo's raised body
RELIEF_WING = "#CDE4D6"
RELIEF_DEEP = "#B7D7C4"
FACE_PATCH = "#F6FBF8"  # the African grey's bare white face
BEAK = "#78AD90"
BRANCH = "#C4DECF"
PETAL = "#F7FBF8"


def ring_of(n, r, make):
    """n copies of an element placed evenly round a circle of radius r (centre 512, 512)."""
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n
        out.append(make(512 + r * math.sin(a), 512 - r * math.cos(a), math.degrees(a)))
    return "\n".join(out)


def coin_svg(mode):
    """mode: 'coin' (the coin alone, see-through outside it), 'icon' (on the board, with a glow) or 'mono'
    (white lines only, for Android's single-colour icon)."""
    mono = mode == "mono"
    style = ""
    if mono:
        # Android tints this one itself: white lines, no fills, no shading.
        style = """<style>
          .fill, .rim, .field, .lip, .shade, .bead, .reed, .hatch, .scale { fill: none !important; }
          .ln, .rimline, .bead, .fine { stroke: #FFFFFF !important; fill: none !important; }
          .reed, .hatch, .scale, .shade, .glow, .lip { display: none; }
          .solid { fill: #FFFFFF !important; stroke: none !important; }
          /* Shrunk to an icon, thin lines vanish: every line is thicker here, and every outline white. */
          .fill { stroke: #FFFFFF !important; stroke-width: 6px !important; }
          .ln, .rimline { stroke-width: 9px !important; }
          .fine { stroke-width: 5px !important; }
          .bead { stroke-width: 4px !important; }
        </style>"""
    bg = f'<rect width="1024" height="1024" fill="{BOARD}"/>' if mode == "icon" else ""
    glow = ""
    if mode == "icon":
        glow = "\n".join(
            f'<circle class="glow" cx="512" cy="512" r="{r}" fill="#6FD3A0" opacity="0.07"/>'
            for r in (500, 488, 476, 466))

    reeds = ring_of(220, 471, lambda x, y, d: (
        f'<rect class="reed" x="{x - 1.3:.1f}" y="{y - 9:.1f}" width="2.6" height="18" rx="1.3" '
        f'transform="rotate({d:.2f} {x:.1f} {y:.1f})" fill="#A9C9B7" opacity="0.55"/>'))
    beads = ring_of(84, 404, lambda x, y, d: (
        f'<circle class="bead" cx="{x:.1f}" cy="{y:.1f}" r="5.2" fill="url(#beadG)" stroke="{LINE_SOFT}" stroke-width="0.8"/>'))

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
{style}
<defs>
  <radialGradient id="rimG" cx="38%" cy="32%" r="78%">
    <stop offset="0" stop-color="#F8FCF9"/><stop offset="0.55" stop-color="#DDEBE3"/><stop offset="1" stop-color="#B4CFC0"/>
  </radialGradient>
  <linearGradient id="lipG" x1="0.15" y1="0.1" x2="0.85" y2="0.95">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.5" stop-color="#D3E6DA"/><stop offset="1" stop-color="#9EC1AD"/>
  </linearGradient>
  <radialGradient id="fieldG" cx="40%" cy="36%" r="72%">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.55" stop-color="#F2F8F4"/><stop offset="1" stop-color="#E0ECE5"/>
  </radialGradient>
  <radialGradient id="beadG" cx="35%" cy="30%" r="70%">
    <stop offset="0" stop-color="#F3F9F5"/><stop offset="1" stop-color="#A8CBB7"/>
  </radialGradient>
  <linearGradient id="bodyG" x1="0.2" y1="0" x2="0.8" y2="1">
    <stop offset="0" stop-color="#E8F3EC"/><stop offset="1" stop-color="{RELIEF}"/>
  </linearGradient>
  <linearGradient id="wingG" x1="0.1" y1="0" x2="0.6" y2="1">
    <stop offset="0" stop-color="{RELIEF_WING}"/><stop offset="1" stop-color="{RELIEF_DEEP}"/>
  </linearGradient>
  <!-- the feather scales: overlapping rows of small arcs, as on a struck coin -->
  <pattern id="scales" width="20" height="14" patternUnits="userSpaceOnUse">
    <path class="scale" d="M0 14 Q10 1 20 14 M-10 7 Q0 -6 10 7 M10 7 Q20 -6 30 7" fill="none" stroke="{LINE_SOFT}" stroke-width="1.1" opacity="0.75"/>
  </pattern>
  <pattern id="scalesSmall" width="13" height="9" patternUnits="userSpaceOnUse">
    <path class="scale" d="M0 9 Q6.5 1 13 9 M-6.5 4.5 Q0 -3.5 6.5 4.5 M6.5 4.5 Q13 -3.5 19.5 4.5" fill="none" stroke="{LINE_SOFT}" stroke-width="0.9" opacity="0.75"/>
  </pattern>
  <pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
    <path class="hatch" d="M0 0 V8" stroke="{LINE}" stroke-width="1.4" opacity="0.45"/>
  </pattern>
  <pattern id="bark" width="26" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-4)">
    <path class="hatch" d="M0 4 Q6 1 13 4 T26 4" fill="none" stroke="{LINE_SOFT}" stroke-width="1" opacity="0.6"/>
  </pattern>
  <linearGradient id="featherG" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#D3E8DB"/><stop offset="1" stop-color="#AFD1BE"/>
  </linearGradient>
  <linearGradient id="covertG" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#D8EBDF"/><stop offset="1" stop-color="#BCDAC8"/>
  </linearGradient>
  <pattern id="scalesLarge" width="28" height="19" patternUnits="userSpaceOnUse">
    <path class="scale" d="M0 19 Q14 1 28 19 M-14 9.5 Q0 -8.5 14 9.5 M14 9.5 Q28 -8.5 42 9.5" fill="none" stroke="{LINE_SOFT}" stroke-width="1.2" opacity="0.75"/>
  </pattern>
  <radialGradient id="rayFade" cx="50%" cy="50%" r="50%">
    <stop offset="0.15" stop-color="#000"/><stop offset="0.6" stop-color="#fff"/><stop offset="1" stop-color="#fff"/>
  </radialGradient>
  <mask id="rayMask"><circle cx="512" cy="512" r="388" fill="url(#rayFade)"/></mask>
  <clipPath id="wingClip"><path d="{WING}"/></clipPath>
  <clipPath id="bodyClip"><path d="{BODY}"/></clipPath>
  <clipPath id="headClip"><path d="{HEAD}"/></clipPath>
  <clipPath id="bandClip"><path d="{BAND}"/></clipPath>
  <clipPath id="branchClip"><path d="{BRANCH_PATH}"/></clipPath>
  <!-- the relief: light from the top left catching the raised edges, and a soft shadow below them -->
  <filter id="relief" x="-15%" y="-15%" width="130%" height="130%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="b"/>
    <feSpecularLighting in="b" surfaceScale="5" specularConstant="0.75" specularExponent="16" lighting-color="#FFFFFF" result="s">
      <feDistantLight azimuth="225" elevation="42"/>
    </feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="sIn"/>
    <feOffset in="SourceAlpha" dx="3" dy="5" result="o"/>
    <feGaussianBlur in="o" stdDeviation="4" result="ob"/>
    <feFlood flood-color="#3F7A5C" flood-opacity="0.28"/>
    <feComposite in2="ob" operator="in" result="shadow"/>
    <feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/><feMergeNode in="sIn"/></feMerge>
  </filter>
  <filter id="soft" x="-5%" y="-5%" width="110%" height="110%">
    <feOffset in="SourceAlpha" dx="0" dy="10" result="o"/><feGaussianBlur in="o" stdDeviation="14" result="b"/>
    <feFlood flood-color="#0E3B2C" flood-opacity="0.16"/><feComposite in2="b" operator="in" result="sh"/>
    <feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>
{bg}
{glow}
<g transform="{'translate(512 512) scale(0.84) translate(-512 -512)' if mode == 'icon' else ''}">
<g filter="{'' if mono else 'url(#soft)'}">
  <circle class="rim" cx="512" cy="512" r="482" fill="url(#rimG)"/>
  <circle class="rimline" cx="512" cy="512" r="482" fill="none" stroke="{LINE}" stroke-width="{4 if mono else 1.2}" opacity="{1 if mono else 0.35}"/>
</g>
{reeds}
<circle class="lip" cx="512" cy="512" r="448" fill="none" stroke="url(#lipG)" stroke-width="14"/>
<circle class="field" cx="512" cy="512" r="440" fill="url(#fieldG)"/>
<circle class="fine" cx="512" cy="512" r="440" fill="none" stroke="{LINE_SOFT}" stroke-width="{3 if mono else 1.2}" opacity="0.8"/>
{beads}
<circle class="fine" cx="512" cy="512" r="388" fill="none" stroke="{LINE_SOFT}" stroke-width="{3 if mono else 1.4}" opacity="0.8"/>
<g class="shade" mask="url(#rayMask)" opacity="0.5">{rays()}</g>

<g filter="{'' if mono else 'url(#relief)'}">
  {orchids()}
  <!-- the branch -->
  <path class="fill" d="{BRANCH_PATH}" fill="{BRANCH}"/>
  <rect class="hatch" x="200" y="690" width="640" height="120" fill="url(#bark)" clip-path="url(#branchClip)"/>
  <path class="ln" d="{BRANCH_PATH}" fill="none" stroke="{LINE}" stroke-width="2.2" stroke-linejoin="round"/>

  <!-- the tail, hanging below the branch -->
  <path class="fill" d="{TAIL}" fill="url(#wingG)"/>
  <path class="ln" d="{TAIL}" fill="none" stroke="{LINE}" stroke-width="2.2" stroke-linejoin="round"/>
  <path class="ln fine" d="{TAIL_LINES}" fill="none" stroke="{LINE_SOFT}" stroke-width="1.5" stroke-linecap="round"/>

  <!-- the body, with fine feather scales -->
  <path class="fill" d="{BODY}" fill="url(#bodyG)"/>
  <rect class="scale" x="400" y="360" width="340" height="140" fill="url(#scales)" clip-path="url(#bodyClip)"/>
  <rect class="scale" x="400" y="500" width="340" height="290" fill="url(#scalesLarge)" clip-path="url(#bodyClip)"/>
  <path class="ln fine" d="M 700 470 C 716 540 716 620 690 690" fill="none" stroke="#FFFFFF" stroke-width="5" opacity="0.55" stroke-linecap="round"/>
  <path class="ln" d="{BODY}" fill="none" stroke="{LINE}" stroke-width="2.4" stroke-linejoin="round"/>

  <!-- the folded wing: coverts in rows, then the long flight feathers -->
  <path class="fill" d="{WING}" fill="url(#wingG)"/>
  {wing_feathers()}
  <path class="ln" d="{WING}" fill="none" stroke="{LINE}" stroke-width="2.4" stroke-linejoin="round"/>

  <!-- the feet, gripping the branch -->
  {feet()}

  <!-- the head: small scales, the bare white face, the eye, the hooked beak -->
  <path class="fill" d="{HEAD}" fill="url(#bodyG)"/>
  <rect class="scale" x="470" y="230" width="230" height="200" fill="url(#scalesSmall)" clip-path="url(#headClip)"/>
  <path class="ln" d="{HEAD}" fill="none" stroke="{LINE}" stroke-width="2.4" stroke-linejoin="round"/>
  <path class="fill" d="{FACE}" fill="{FACE_PATCH}"/>
  <path class="ln fine" d="{FACE}" fill="none" stroke="{LINE_SOFT}" stroke-width="1.6"/>
  {cheek_strokes()}
  {face_dots()}
  <circle class="fill" cx="634" cy="318" r="15" fill="#FFFFFF"/>
  <circle class="ln" cx="634" cy="318" r="15" fill="none" stroke="{LINE}" stroke-width="2.4"/>
  <circle class="solid" cx="637" cy="318" r="8.5" fill="{LINE}"/>
  <circle class="fill" cx="640" cy="314" r="2.8" fill="#FFFFFF"/>
  <path class="fill" d="{BEAK_UPPER}" fill="{BEAK}"/>
  <path class="ln" d="{BEAK_UPPER}" fill="none" stroke="{LINE}" stroke-width="2.4" stroke-linejoin="round"/>
  <path class="ln fine" d="M690 298 C 708 312 716 336 712 362" fill="none" stroke="#E9F4EE" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
  <ellipse class="solid" cx="678" cy="302" rx="3.6" ry="2.6" fill="{LINE}" opacity="0.85"/>
  <path class="fill" d="{BEAK_LOWER}" fill="{RELIEF_DEEP}"/>
  <path class="ln" d="{BEAK_LOWER}" fill="none" stroke="{LINE}" stroke-width="2.2" stroke-linejoin="round"/>
  <path class="ln fine" d="M664 300 C 670 312 670 326 666 338" fill="none" stroke="{LINE}" stroke-width="1.6"/>

  <!-- Ayo's headband, knotted at the back -->
  <path class="fill" d="{KNOT}" fill="{RELIEF_DEEP}"/>
  <path class="ln" d="{KNOT}" fill="none" stroke="{LINE}" stroke-width="2" stroke-linejoin="round"/>
  <path class="fill" d="{BAND}" fill="#A9D1BB"/>
  <rect class="hatch" x="480" y="240" width="200" height="110" fill="url(#weave)" clip-path="url(#bandClip)"/>
  <path class="ln" d="{BAND}" fill="none" stroke="{LINE}" stroke-width="2.2" stroke-linejoin="round"/>
</g>
</g>
</svg>"""


# ---- Ayo's shapes (a 1024 x 1024 canvas, the coin centred, Ayo facing right) -------------------------
# Proportions of an African grey: a big round head, a stocky body, a short square tail.
HEAD = ("M 598 226 C 654 226 696 262 702 310 C 706 348 690 382 664 402 C 642 418 612 426 586 424 "
        "C 544 420 506 396 492 358 C 478 318 494 272 528 248 C 548 233 572 226 598 226 Z")
FACE = ("M 612 290 C 630 274 662 276 680 296 C 692 312 692 336 680 350 C 668 364 642 368 622 358 "
        "C 602 346 594 324 598 308 C 600 300 604 294 612 290 Z")
BEAK_UPPER = ("M 668 290 C 700 278 738 300 744 342 C 748 372 736 400 718 416 C 711 422 704 419 707 410 "
              "C 714 388 712 362 698 346 C 688 336 676 334 666 336 C 662 320 662 302 668 290 Z")
BEAK_LOWER = "M 668 338 C 686 340 702 354 704 372 C 704 386 694 394 683 391 C 671 386 662 372 660 356 Z"
BAND = ("M 500 302 C 540 266 604 246 674 258 C 683 260 688 268 686 277 L 681 292 "
        "C 614 278 558 292 510 328 C 501 321 497 311 500 302 Z")
KNOT = ("M 506 300 C 494 296 482 304 482 316 C 482 328 494 334 506 330 C 514 326 516 306 506 300 Z "
        "M 486 306 C 468 300 448 304 432 316 C 446 316 458 318 470 324 C 462 332 456 344 452 356 "
        "C 466 346 478 334 488 322 Z M 486 322 C 476 340 470 362 472 386 C 482 370 492 352 500 334 Z")
BODY = ("M 520 380 C 470 422 432 500 430 592 C 428 676 470 744 544 760 C 600 772 656 752 684 706 "
        "C 712 660 718 594 708 530 C 698 468 676 422 642 398 C 610 378 560 366 520 380 Z")
WING = ("M 506 404 C 566 410 612 456 620 528 C 628 604 598 668 548 728 C 516 766 488 806 470 846 "
        "C 458 824 452 790 452 748 C 452 664 458 566 472 494 C 480 454 490 420 506 404 Z")
TAIL = ("M 496 748 C 520 770 532 812 530 852 C 529 868 524 880 516 888 C 506 874 494 862 480 850 "
        "C 462 834 454 804 460 776 C 466 756 480 744 496 748 Z")
TAIL_LINES = "M 488 762 C 500 800 508 836 510 878 M 474 774 C 480 806 488 834 496 860 M 502 756 C 516 790 522 826 522 862"
BRANCH_PATH = ("M 214 794 C 300 772 400 774 500 772 C 600 770 700 750 790 714 C 812 706 828 702 842 706 "
               "C 848 716 842 726 828 732 C 740 768 640 794 540 802 C 430 810 320 810 222 816 "
               "C 204 816 198 800 214 794 Z")


def wing_feathers():
    """Tiers of rounded coverts at the top of the wing, then long, filled flight feathers fanning down,
    each with its own edge and shaft, laid back to front so they overlap like real feathers."""
    parts = ['<g clip-path="url(#wingClip)">']
    # flight feathers (primaries and secondaries), drawn first so the coverts sit over their roots
    for i in range(8):
        bx, by = 488 + i * 15, 560 + i * 10          # root, under the coverts
        tx, ty = 462 + i * 9, 852 - i * 26           # tip, fanning back and down
        dx, dy = tx - bx, ty - by
        ln_ = math.hypot(dx, dy)
        nx, ny = -dy / ln_, dx / ln_                 # across the feather
        w = 15
        mx, my = bx + dx * 0.55, by + dy * 0.55
        d = (f"M {bx:.0f} {by:.0f} Q {mx + nx * w:.0f} {my + ny * w:.0f} {tx:.0f} {ty:.0f} "
             f"Q {mx - nx * w * 0.6:.0f} {my - ny * w * 0.6:.0f} {bx:.0f} {by:.0f} Z")
        parts.append(f'<path class="fill" d="{d}" fill="url(#featherG)" stroke="{LINE}" stroke-width="1.6" stroke-linejoin="round"/>')
        parts.append(f'<path class="ln fine" d="M {bx:.0f} {by:.0f} Q {mx + nx * 3:.0f} {my + ny * 3:.0f} {tx:.0f} {ty:.0f}" '
                     f'fill="none" stroke="{LINE_SOFT}" stroke-width="1" opacity="0.9"/>')
        for k in range(1, 6):                        # barbs: short strokes off the shaft
            t = k / 6
            px, py = bx + dx * t, by + dy * t
            parts.append(f'<path class="ln fine" d="M {px:.0f} {py:.0f} l {nx * 8 + dx / ln_ * 6:.1f} {ny * 8 + dy / ln_ * 6:.1f}" '
                         f'stroke="{LINE_SOFT}" stroke-width="0.8" opacity="0.6"/>')
    # coverts: four tiers of rounded tips, the lowest drawn first
    for row in range(3, -1, -1):
        size = 24 + row * 3
        x0 = 462 + (row % 2) * size / 2
        for i in range(8):
            x = x0 + i * size
            y = 448 + row * 32 + ((x - 540) / 70) ** 2 * 6   # rows arch down at both ends of the shoulder
            h = size * 0.95
            d = f"M {x:.1f} {y:.1f} q 0 {h * 0.85:.1f} {size / 2:.1f} {h:.1f} q {size / 2:.1f} {-h * 0.15:.1f} {size / 2:.1f} {-h:.1f} Z"
            parts.append(f'<path class="fill" d="{d}" fill="url(#covertG)" stroke="{LINE}" stroke-width="1.3" stroke-linejoin="round"/>')
            parts.append(f'<path class="ln fine" d="M {x + size / 2:.1f} {y + 4:.1f} v {h * 0.7:.1f}" stroke="{LINE_SOFT}" stroke-width="0.8" opacity="0.7"/>')
    parts.append("</g>")
    return "\n  ".join(parts)


def feet():
    """Two zygodactyl feet (two toes forward, two back), the toes wrapping round the branch, with the
    fine scale rings of a parrot's foot."""
    parts = []
    for fx, fy in ((560, 772), (624, 766)):
        toes = [
            (f"M {fx} {fy - 22} C {fx + 8} {fy - 10} {fx + 16} {fy - 4} {fx + 24} {fy + 2} "
             f"C {fx + 32} {fy + 8} {fx + 32} {fy + 20} {fx + 25} {fy + 27}"),
            (f"M {fx} {fy - 22} C {fx + 4} {fy - 8} {fx + 8} {fy + 2} {fx + 12} {fy + 10} "
             f"C {fx + 16} {fy + 18} {fx + 14} {fy + 26} {fx + 8} {fy + 31}"),
            (f"M {fx} {fy - 22} C {fx - 6} {fy - 10} {fx - 14} {fy - 2} {fx - 21} {fy + 5} "
             f"C {fx - 28} {fy + 12} {fx - 27} {fy + 22} {fx - 20} {fy + 28}"),
        ]
        for d in toes:
            parts.append(f'<path class="fill" d="{d}" fill="none" stroke="{LINE}" stroke-width="13" stroke-linecap="round"/>')
            parts.append(f'<path class="fill" d="{d}" fill="none" stroke="{BEAK}" stroke-width="10" stroke-linecap="round"/>')
            parts.append(f'<path class="ln fine" d="{d}" fill="none" stroke="#E4F1E9" stroke-width="10" stroke-linecap="round" '
                         f'stroke-dasharray="1.2 4.5" opacity="0.8"/>')
    return "\n  ".join(parts)


def rays():
    """Faint sunburst rays on the coin's face, as on a commemorative coin."""
    out = []
    for i in range(160):
        a = 2 * math.pi * i / 160
        x1, y1 = 512 + 40 * math.sin(a), 512 - 40 * math.cos(a)
        x2, y2 = 512 + 386 * math.sin(a), 512 - 386 * math.cos(a)
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#BCD7C7" stroke-width="{1.4 if i % 2 else 0.8}"/>')
    return "".join(out)


def cheek_strokes():
    """Fine feather strokes where the bare face patch meets the feathered cheek, pointing back and out."""
    out = []
    cx, cy = 640, 320
    for i in range(26):
        a = math.radians(110 + i * 6.5)          # round the back and lower edge of the patch
        r0 = 48 + 4 * math.sin(i)
        x1, y1 = cx + r0 * math.cos(a), cy + r0 * math.sin(a) * 0.85
        x2, y2 = cx + (r0 + 9) * math.cos(a), cy + (r0 + 9) * math.sin(a) * 0.85
        out.append(f'<path class="ln fine" d="M {x1:.1f} {y1:.1f} L {x2:.1f} {y2:.1f}" stroke="{LINE_SOFT}" stroke-width="1" '
                   f'stroke-linecap="round" opacity="0.75"/>')
    return "".join(out)


def face_dots():
    """The bare face's fine stipple, as an engraver would show soft skin."""
    dots = []
    for i, (x, y) in enumerate([(612, 300), (620, 340), (650, 352), (668, 336), (604, 322), (660, 298), (640, 296),
                                (630, 350), (676, 318), (614, 312)]):
        dots.append(f'<circle class="fill" cx="{x}" cy="{y}" r="1.3" fill="{LINE_SOFT}" opacity="0.7"/>')
    return "\n  ".join(dots)


def orchids():
    """Two orchid blossoms and a bud at the branch's right end, in the same relief."""
    def blossom(cx, cy, s, rot):
        out = [f'<g transform="translate({cx} {cy}) rotate({rot}) scale({s})">']
        for a, (w, h, r) in zip((0, 125, 235, 68, 292), [(13, 26, 22), (13, 25, 22), (13, 25, 22), (19, 22, 18), (19, 22, 18)]):
            out.append(f'<ellipse class="fill" cx="0" cy="{-r}" rx="{w / 2}" ry="{h / 2}" transform="rotate({a})" fill="{PETAL}" '
                       f'stroke="{LINE_SOFT}" stroke-width="1.4"/>')
        out.append(f'<ellipse class="fill" cx="0" cy="9" rx="7" ry="6" fill="{RELIEF_DEEP}" stroke="{LINE_SOFT}" stroke-width="1.2"/>')
        out.append(f'<circle class="solid" cx="0" cy="0" r="2.6" fill="{LINE_SOFT}"/>')
        out.append("</g>")
        return "\n".join(out)
    leaves = [
        f'<path class="fill" d="M 300 782 C 282 760 262 754 236 758 C 256 776 276 786 300 786 Z" fill="{BRANCH}" stroke="{LINE}" stroke-width="1.6"/>',
        f'<path class="ln fine" d="M 298 784 C 280 772 262 764 242 760" fill="none" stroke="{LINE_SOFT}" stroke-width="1"/>',
        f'<path class="fill" d="M 330 790 C 330 816 318 836 298 848 C 300 824 310 804 330 790 Z" fill="{BRANCH}" stroke="{LINE}" stroke-width="1.6"/>',
        f'<path class="ln fine" d="M 328 794 C 320 812 312 828 302 842" fill="none" stroke="{LINE_SOFT}" stroke-width="1"/>',
    ]
    return "\n  ".join(leaves + [
        blossom(262, 760, 0.8, -24),
        blossom(296, 822, 0.7, 30),
        blossom(792, 676, 1.0, 12),
        blossom(744, 702, 0.85, -18),
        f'<ellipse class="fill" cx="826" cy="690" rx="8" ry="12" transform="rotate(40 826 690)" fill="{PETAL}" stroke="{LINE_SOFT}" stroke-width="1.4"/>',
    ])


def build(mode):
    return coin_svg(mode)


def render(svg_text, size, out_png):
    chrome = shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chromium-browser")
    if not chrome:
        sys.exit("STOPPED: google-chrome or chromium is needed to render the PNGs.")
    with tempfile.TemporaryDirectory() as tmp:
        html = os.path.join(tmp, "coin.html")
        with open(html, "w", encoding="utf-8") as f:
            f.write("<!doctype html><html><head><meta charset='utf-8'><style>html,body{margin:0;background:transparent}"
                    f"svg{{display:block;width:{size}px;height:{size}px}}</style></head><body>{svg_text}</body></html>")
        subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                        "--default-background-color=00000000", f"--window-size={size},{size}",
                        f"--screenshot={out_png}", "file://" + html],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--out", default=ASSETS, help="folder for the PNGs (default: apps/web/assets)")
    args = ap.parse_args()
    from PIL import Image  # only needed here

    os.makedirs(args.out, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        raw = {}
        for mode in ("coin", "icon", "mono"):
            raw[mode] = os.path.join(tmp, f"{mode}.png")
            if args.out != ASSETS:  # a look-first run also keeps the SVGs
                with open(os.path.join(args.out, f"ayo-coin-{mode}.svg"), "w", encoding="utf-8") as f:
                    f.write(build(mode))
            render(build(mode), 1024, raw[mode])
        coin = Image.open(raw["coin"]).convert("RGBA")
        icon = Image.open(raw["icon"]).convert("RGB")
        mono = Image.open(raw["mono"]).convert("RGBA")

        def fit(img, size, scale):
            """The image shrunk to `scale` of a transparent `size` square, centred."""
            inner = img.resize((round(size * scale), round(size * scale)), Image.LANCZOS)
            canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
            canvas.paste(inner, ((size - inner.width) // 2, (size - inner.height) // 2), inner)
            return canvas

        coin.resize((600, 600), Image.LANCZOS).save(os.path.join(args.out, "ayo-coin.png"), optimize=True)
        icon.save(os.path.join(args.out, "icon.png"), optimize=True)
        fit(coin, 512, 0.62).save(os.path.join(args.out, "android-icon-foreground.png"), optimize=True)
        Image.new("RGBA", (512, 512), (0xEF, 0xF7, 0xF2, 255)).save(os.path.join(args.out, "android-icon-background.png"), optimize=True)
        fit(mono, 432, 0.66).save(os.path.join(args.out, "android-icon-monochrome.png"), optimize=True)
        fit(coin, 1024, 0.6).save(os.path.join(args.out, "splash-icon.png"), optimize=True)
        coin.resize((48, 48), Image.LANCZOS).save(os.path.join(args.out, "favicon.png"), optimize=True)
    print("Wrote ayo-coin.png, icon.png, android-icon-*.png, splash-icon.png and favicon.png to", args.out)


if __name__ == "__main__":
    main()
