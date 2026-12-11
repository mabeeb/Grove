// Colour tokens, first from `Look and feel.md` (Direction A, Fresh green, 8 Nov 2026; deleted 11 Dec 2026).
// Being replaced screen by screen by the mint and teal look: `Coding tasks/11 Screen rebuild ...` and `components/auth/look.ts`.
// Use these everywhere instead of typing a colour into a component.
// Dark values are kept for when the whole app gets dark mode; until the other screens are
// restyled, useTokens() always returns the light set, so screens don't mix light and dark.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export const light = {
  bg: '#F7F8F6',
  surface: '#FFFFFF',
  fill: '#EEF2EF',
  line: '#E1E6E2',
  lineStrong: '#7F8B84',
  text: '#17201B',
  text2: '#45514A',
  text3: '#58645D',
  primary: '#1E6B4A',
  onPrimary: '#FFFFFF',
  primaryText: '#1E6B4A',
  primarySoft: '#E2F1E8',
  accent: '#B7791F',
  success: '#1E7A45',
  warning: '#8A5A00',
  danger: '#B3261E',
  // The guide (Ayo, an African grey parrot) and the avatar
  feather: '#9AA4A7',
  featherDark: '#737E82',
  featherLight: '#C9D0D2',
  face: '#EEF1F1',
  beak: '#2A2D2E',
  tail: '#C8312A',
  eye: '#FFFFFF',
  pupil: '#1B1D1E',
  // The streak flame (an icon, not text)
  flame: '#E8590C',
  flameCore: '#F2C25B',
  // UI 2.0 (approved 23 Nov 2026, see the "Workout App" design system): the forest ground with
  // the adire pattern, and the colours that only appear on it.
  forest: '#0E3B2C',
  forestDot: 'rgba(111, 211, 160, 0.18)',
  forestWeave: 'rgba(255, 255, 255, 0.035)',
  forestGlass: 'rgba(255, 255, 255, 0.1)',
  onForest: '#FFFFFF',
  onForestMuted: 'rgba(255, 255, 255, 0.78)',
  mint: '#6FD3A0',
  onMint: '#06291C',
  gold: '#F2C25B',
  onGold: '#4A3208',
  // Notes: a soft ground and the ink that reads on it
  accentSoft: '#F4EBDB',
  accentInk: '#6E4A0E',
  warningSoft: '#FFF6E5',
  dangerSoft: '#FBE9E7',
  dangerInk: '#5C1712',
  info: '#1F4A78',
  infoSoft: '#E1EAF5',
  flameSoft: '#FFF1E8',
  flameInk: '#8A3306',
  // Avatar
  hair: '#221B17',
  smile: '#5A2E22',
  smileLight: '#F3D3C4',
};

export type Tokens = typeof light;

export const dark: Tokens = {
  bg: '#0F1412',
  surface: '#171E1A',
  fill: '#1F2823',
  line: '#2B352F',
  lineStrong: '#76837C',
  text: '#E7EEEA',
  text2: '#B7C3BC',
  text3: '#9AA79F',
  primary: '#6FD3A0',
  onPrimary: '#08150F',
  primaryText: '#7FDAAC',
  primarySoft: '#1D3529',
  accent: '#F2C25B',
  success: '#6FD39A',
  warning: '#F0B65A',
  danger: '#F28B82',
  feather: '#A9B2B5',
  featherDark: '#848E92',
  featherLight: '#D3D9DA',
  face: '#F2F4F4',
  beak: '#1A1C1D',
  tail: '#E0574F',
  eye: '#FFFFFF',
  pupil: '#1B1D1E',
  flame: '#FF7A3D',
  flameCore: '#F2C25B',
  // UI 2.0 dark values are proposals: dark mode is not designed screen by screen yet.
  forest: '#154A37',
  forestDot: 'rgba(111, 211, 160, 0.18)',
  forestWeave: 'rgba(255, 255, 255, 0.035)',
  forestGlass: 'rgba(255, 255, 255, 0.1)',
  onForest: '#FFFFFF',
  onForestMuted: 'rgba(255, 255, 255, 0.78)',
  mint: '#6FD3A0',
  onMint: '#06291C',
  gold: '#F2C25B',
  onGold: '#4A3208',
  accentSoft: '#33290F',
  accentInk: '#F2C25B',
  warningSoft: '#332A12',
  dangerSoft: '#3A1A17',
  dangerInk: '#F6B4AE',
  info: '#A9C7EC',
  infoSoft: '#1B2A3B',
  flameSoft: '#3A2114',
  flameInk: '#FFB38A',
  hair: '#221B17',
  smile: '#5A2E22',
  smileLight: '#F3D3C4',
};

export function useTokens(): Tokens {
  return light;
}

// Fonts (UI 2.0): Bricolage Grotesque for big type, Inter for the rest. On the web they load from
// Google Fonts (see utils/fonts.ts) until the .woff2 files are self-hosted; phones use the system
// font until the files are bundled.
export const fonts = {
  display: Platform.OS === 'web' ? '"Bricolage Grotesque", Inter, system-ui, sans-serif' : undefined,
  sans: Platform.OS === 'web' ? 'Inter, system-ui, sans-serif' : undefined,
};

export const radius = { xs: 6, sm: 12, md: 16, lg: 20, xl: 28, pill: 999 };
export const space = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s10: 40 };

export const type = {
  timer: { fontFamily: fonts.display, fontSize: 72, fontWeight: '700' as const, lineHeight: 76, letterSpacing: -1.4, fontVariant: ['tabular-nums' as const] },
  hero: { fontFamily: fonts.display, fontSize: 36, fontWeight: '700' as const, lineHeight: 40, letterSpacing: -0.4 },
  display: { fontFamily: fonts.display, fontSize: 32, fontWeight: '700' as const, lineHeight: 38, letterSpacing: -0.3 },
  title: { fontFamily: fonts.display, fontSize: 28, fontWeight: '700' as const, lineHeight: 32, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700' as const, lineHeight: 26 },
  subheading: { fontFamily: fonts.sans, fontSize: 17, fontWeight: '600' as const, lineHeight: 23 },
  body: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  bodySmall: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  note: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
  label: { fontFamily: fonts.sans, fontSize: 12, fontWeight: '600' as const, lineHeight: 16, letterSpacing: 0.7, textTransform: 'uppercase' as const },
};

// True when the phone (or browser) asks for less motion. The guide then stays still.
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => { if (active) setReduce(!!v); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v: boolean) => setReduce(!!v));
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);
  return reduce;
}
