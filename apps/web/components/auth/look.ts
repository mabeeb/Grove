import { Platform } from 'react-native';
import { fonts } from '../../theme';

/**
 * The signed-out pages' look (owner, 11 Dec 2026): a pale mint page with soft teal glows, solid white
 * cards, big bold titles, and glass only as a detail on buttons and pop-ups ("don't make the water
 * glass the app's whole identity, it's to be used as design"). Colours picked by the owner in the
 * colour picker: background #ECF5EF, accent #0D9488.
 */
export const AUTH = {
  bg: '#ECF5EF',
  accent: '#0D9488',
  accentLight: '#14B8A6',
  accentDark: '#0B7C72',
  ink: '#111827',
  ink2: 'rgba(17, 24, 39, 0.66)',
  ink3: 'rgba(17, 24, 39, 0.45)',
  field: '#F7FAF9',
  line: 'rgba(17, 24, 39, 0.10)',
  card: '#FFFFFF',
  chip: '#F2F8F6',
  danger: '#B42318',
  dangerBg: '#FEF3F2',
  infoBg: 'rgba(13, 148, 136, 0.08)',
  ring: 'rgba(13, 148, 136, 0.18)',
} as const;

export const AUTH_FONT = { display: fonts.display, sans: fonts.sans };

export const NATIVE = Platform.OS !== 'web';

/** The white cards' soft shadow. */
export const cardShadow: object =
  Platform.OS === 'web'
    ? { boxShadow: '0 1px 2px rgba(17,24,39,0.04), 0 14px 34px rgba(20,90,70,0.10)' }
    : { shadowColor: '#145A46', shadowOpacity: 0.1, shadowRadius: 17, shadowOffset: { width: 0, height: 10 }, elevation: 3 };

/** The colours the shared date picker uses on these pages. */
export const DATE_TINT = {
  primary: AUTH.accent,
  onPrimary: '#FFFFFF',
  lineStrong: 'rgba(17, 24, 39, 0.14)',
  surface: AUTH.field,
  text: AUTH.ink,
  text2: AUTH.ink2,
  text3: AUTH.ink3,
};
