// Colour tokens from `Look and feel.md` (Direction A, Fresh green, chosen 8 Nov 2026).
// Use these everywhere instead of typing a colour into a component.
// Dark values are kept for when the whole app gets dark mode; until the other screens are
// restyled, useTokens() always returns the light set, so screens don't mix light and dark.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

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
};

export function useTokens(): Tokens {
  return light;
}

export const type = {
  display: { fontSize: 32, fontWeight: '600' as const, lineHeight: 38 },
  title: { fontSize: 26, fontWeight: '600' as const, lineHeight: 32 },
  heading: { fontSize: 20, fontWeight: '600' as const, lineHeight: 26 },
  subheading: { fontSize: 17, fontWeight: '600' as const, lineHeight: 23 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  bodySmall: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  note: { fontSize: 13, fontWeight: '400' as const, lineHeight: 19 },
  label: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16, letterSpacing: 0.5, textTransform: 'uppercase' as const },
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
