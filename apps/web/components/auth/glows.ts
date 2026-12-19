// The two soft glows behind every page.
import type { GlowSpot } from './Glow';

export const GLOW_LEFT_TOP: GlowSpot[] = [
  { x: 0, y: 60, r: 260, opacity: 0.42 },
  { x: 1, y: 640, r: 260, opacity: 0.38 },
];
export const GLOW_RIGHT_TOP: GlowSpot[] = [
  { x: 1, y: 40, r: 260, opacity: 0.42 },
  { x: 0, y: 700, r: 240, opacity: 0.34 },
];
