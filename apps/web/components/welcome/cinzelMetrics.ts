/**
 * Advance widths of the bundled Cinzel fonts (apps/web/assets/fonts), in 1/1000 em,
 * for the printable ASCII characters 32 to 126. Read from the font files with fontTools
 * on 9 Dec 2026, so carved SVG words can be sized exactly without measuring on screen.
 * Kerning is ignored (it changes a word by under 2%).
 */
export type CinzelWeight = 'bold' | 'semibold';

const ADVANCES: Record<CinzelWeight, readonly number[]> = {
  bold: [250, 269, 363, 575, 558, 740, 807, 200, 423, 423, 388, 481, 231, 380, 222, 426, 653, 393, 617, 563, 619, 554, 630, 545, 603, 630, 222, 231, 493, 481, 481, 462, 990, 717, 674, 780, 828, 632, 596, 836, 862, 387, 385, 757, 617, 953, 865, 879, 656, 883, 747, 578, 667, 821, 728, 971, 729, 702, 661, 417, 426, 417, 553, 500, 537, 644, 604, 683, 748, 564, 535, 730, 751, 352, 341, 673, 549, 863, 779, 777, 586, 767, 658, 515, 599, 705, 637, 870, 650, 636, 607, 380, 257, 380, 494],
  semibold: [250, 230, 315, 536, 469, 684, 646, 170, 338, 338, 386, 481, 185, 380, 179, 406, 596, 344, 553, 503, 583, 498, 560, 502, 552, 560, 179, 185, 481, 481, 481, 413, 977, 712, 586, 760, 807, 577, 541, 798, 813, 338, 324, 657, 562, 931, 841, 838, 577, 837, 677, 475, 618, 785, 740, 982, 662, 661, 651, 332, 406, 332, 523, 500, 439, 663, 570, 705, 760, 546, 523, 742, 746, 336, 309, 624, 536, 878, 779, 774, 553, 777, 627, 462, 578, 700, 663, 899, 626, 640, 608, 337, 245, 337, 493],
};

/** Line height the browser uses for Cinzel ("normal"): (ascender 976 + descender 372) / 1000. */
export const CINZEL_LINE_HEIGHT = 1.348;
/** Distance from the top of the line box to the baseline, in em. */
export const CINZEL_ASCENT = 0.976;

/** Width of `text` in points at `fontSize`, with `letterSpacing` points added after every character. */
export function measureCinzel(
  text: string,
  fontSize: number,
  letterSpacing = 0,
  weight: CinzelWeight = 'bold',
): number {
  const table = ADVANCES[weight];
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 32;
    units += code >= 32 && code <= 126 ? table[code - 32] : 700;
  }
  return (units / 1000) * fontSize + letterSpacing * [...text].length;
}
