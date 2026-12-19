// The mint and teal look (owner, 11 Dec 2026; `Coding tasks/11 Screen rebuild ...`). The same colours as
// `components/auth/look.ts`, under the names the older screens use. Use these, never a typed-in colour.
// Light only: dark mode isn't designed.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export const light = {
  bg: '#ECF5EF',
  surface: '#FFFFFF',
  fill: '#F2F8F6',
  line: 'rgba(17, 24, 39, 0.10)',
  lineStrong: '#7F8B84',
  text: '#111827',
  text2: 'rgba(17, 24, 39, 0.72)',
  text3: 'rgba(17, 24, 39, 0.66)',
  primary: '#0D9488',
  onPrimary: '#FFFFFF',
  primaryText: '#0B7C72',
  primarySoft: '#E3F3F0',
  success: '#0B7C72',
  warning: '#B45309',
  warningSoft: '#FFF7E6',
  warningInk: '#8A3F06',
  danger: '#B42318',
  dangerSoft: '#FEF3F2',
  dangerInk: '#7A271A',
  infoSoft: 'rgba(13, 148, 136, 0.08)',
  // Behind a sheet
  shade: 'rgba(17, 24, 39, 0.38)',
  shadow: '#145A46',
  // Words and buttons over the camera or a photo
  onPhoto: '#FFFFFF',
  onPhotoMuted: 'rgba(255, 255, 255, 0.82)',
  photoGlass: 'rgba(17, 24, 39, 0.45)',
  photoGround: '#0F1B18',
  // The streak flame (an icon, not text)
  flame: '#F97316',
  flameCore: '#FDBA74',
  flameSoft: '#FFF1E8',
  flameInk: '#8A3306',
  // Avatar
  eye: '#FFFFFF',
  pupil: '#1B1D1E',
  hair: '#221B17',
  smile: '#5A2E22',
  smileLight: '#F3D3C4',
};

export type Tokens = typeof light;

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

export const radius = { xs: 6, sm: 12, md: 16, lg: 22, xl: 28, pill: 999 };
export const space = { s1: 4, s2: 8, s3: 12, s4: 16, s5: 20, s6: 24, s8: 32, s10: 40 };

export const type = {
  timer: { fontFamily: fonts.display, fontSize: 72, fontWeight: '700' as const, lineHeight: 76, letterSpacing: -2, fontVariant: ['tabular-nums' as const] },
  hero: { fontFamily: fonts.display, fontSize: 34, fontWeight: '700' as const, lineHeight: 37, letterSpacing: -1 },
  display: { fontFamily: fonts.display, fontSize: 38, fontWeight: '700' as const, lineHeight: 42, letterSpacing: -1.2 },
  title: { fontFamily: fonts.display, fontSize: 28, fontWeight: '700' as const, lineHeight: 32, letterSpacing: -0.8 },
  heading: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700' as const, lineHeight: 26, letterSpacing: -0.3 },
  subheading: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  body: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '400' as const, lineHeight: 23 },
  bodySmall: { fontFamily: fonts.sans, fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
  note: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  label: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '600' as const, lineHeight: 18 },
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
