import { Platform } from 'react-native';
import { AUTH, AUTH_FONT, NATIVE, cardShadow, DATE_TINT } from '../auth/look';

export { AUTH, AUTH_FONT, NATIVE, cardShadow, DATE_TINT };

/**
 * Mint-and-teal design tokens (Coding tasks/11, sections 2.1–2.4).
 * Extends components/auth/look.ts without duplicating or altering signed-out tokens.
 */
export const UI2 = {
  ...AUTH,
  /** Warning text & surface (Coding tasks/11 section 2.1 — draft, needs owner confirmation). */
  warning: '#B45309',
  warningBg: '#FFF7E6',
  /** Streak flame icon colour only. */
  flame: '#F97316',
  /** Frosted glass surfaces (buttons, floating tab bar, chips, sheets). */
  glassBg: 'rgba(255, 255, 255, 0.72)',
  glassBorder: 'rgba(255, 255, 255, 0.95)',
  sheetBgWeb: 'rgba(255, 255, 255, 0.60)',
  sheetBgNative: 'rgba(255, 255, 255, 0.92)',
} as const;

export const UI2_LAYOUT = {
  sidePadding: 18,
  columnMaxPhone: 440,
  columnMaxLaptop: 720,
  laptopBreakpoint: 768,
  cardGap: 12,
  cardPad: 20,
  tilePad: 14,
  radiusCard: 28,
  radiusTile: 22,
  radiusBox: 16,
  radiusCode: 14,
} as const;

export function glassSurface(blur = 14): object {
  return Platform.OS === 'web'
    ? {
        backgroundColor: UI2.glassBg,
        borderColor: UI2.glassBorder,
        backdropFilter: `blur(${blur}px) saturate(160%)`,
      }
    : {
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        borderColor: UI2.glassBorder,
      };
}

export function sheetSurface(): object {
  return Platform.OS === 'web'
    ? {
        backgroundColor: UI2.sheetBgWeb,
        borderColor: UI2.glassBorder,
        backdropFilter: 'blur(22px) saturate(160%)',
      }
    : {
        backgroundColor: UI2.sheetBgNative,
        borderColor: UI2.glassBorder,
      };
}
