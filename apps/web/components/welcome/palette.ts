export const WELCOME_PAPER = {
  base: '#F2ECE1',
  vignette: '#DDD4C3',
  grain: '#CFC5B2',
} as const;

export const GRAPHITE = {
  g900: '#2A2826',
  g700: '#4A4642',
  g500: '#77726B',
  g300: '#A9A39A',
  g150: '#D3CDC2',
} as const;

export const WOOD = {
  face: '#8C8173',
  grain: '#6E6457',
  groove: '#3B332B',
  highlight: '#C9BFB1',
} as const;

export const FLOWER_PENCIL = {
  orchidPink: '#C79AA4',
  orchidViolet: '#A89BB8',
  orchidLip: '#B57B8A',
  softYellow: '#D4BE8A',
} as const;

/**
 * Carved-letter tones from the welcome reference design
 * (`apps/web/assets/welcome/index.html`, classes `.cv`, `.cv.mo` and `.cv.lt`).
 * `stripes` are the three bands of its repeating grain (0–2, 2–3 and 3–7 points);
 * `highlight` is the light edge 1 point down-right, `groove` the deep cut 1 point up-left.
 */
export const CARVED_TONES = {
  dark: { stripes: ['#6B6154', '#4C4338', '#5E5447'], highlight: '#E2D9CB', groove: '#241D17' },
  light: { stripes: ['#D8CEBE', '#B5AA98', '#C6BBA9'], highlight: '#F3ECE0', groove: '#1A1511' },
  moss: { stripes: ['#C9D3AE', '#98AA80', '#B3C096'], highlight: '#DFE7C9', groove: '#0E1A13' },
} as const;

export type CarvedTone = keyof typeof CARVED_TONES;

/** The deckled paper tags (reference `.tag` and `.tx`). */
export const PAPER_TAG = {
  paper: '#EFE6D5',
  edge: '#6C6255',
  stitch: '#9B8F7E',
  ink: '#27382C',
  dash: '#4B5B45',
} as const;

/** Inside of the pencil-drawn fields (reference `.fld:before` and `.w input`). */
export const PENCIL_FIELD = {
  paper: 'rgba(238, 243, 230, 0.92)',
  text: '#2A2826',
  hint: '#77726B',
} as const;
