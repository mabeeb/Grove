import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn() } }));

import { countryName, findCountries, initials, ordinal, QUICK_COUNTRIES } from '../leaderboard';

describe('leaderboard words', () => {
  it('writes ranks', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111, 212, 3320].map(ordinal)).toEqual([
      '1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '103rd', '111th', '212th', '3,320th',
    ]);
  });

  it('makes initials', () => {
    expect(['Tunde_runs', 'Chi', 'ada b c', 'Ẹ̀bùn', '李小龙', "O'Neil"].map(initials)).toEqual(['TR', 'C', 'AB', 'Ẹ', '李', 'O']);
  });

  it('finds countries with or without accents', () => {
    expect(findCountries('cote')[0].code).toBe('CI');
    expect(findCountries('nig').map((c) => c.code)).toEqual(['NE', 'NG']);
    expect(findCountries('africa').map((c) => c.code)).toContain('ZA');
    expect(findCountries('  ')).toEqual([]);
    expect(QUICK_COUNTRIES.map(countryName)).toEqual(['Nigeria', 'Ghana', 'United Kingdom', 'United States']);
  });
});
