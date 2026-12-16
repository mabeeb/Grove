import { describe, expect, it } from 'vitest';
import {
  UI2,
  UI2_LAYOUT,
  clampProgress,
  resolveSegmentIndex,
  resolveTabIndex,
  describeWeekDay,
  interpolateCount,
  DEFAULT_TAB_ROUTES,
} from '../index';

describe('ui2 tokens and layout constants', () => {
  it('matches the owner-approved mint and teal palette', () => {
    expect(UI2.bg).toBe('#ECF5EF');
    expect(UI2.accent).toBe('#0D9488');
    expect(UI2.accentLight).toBe('#14B8A6');
    expect(UI2.accentDark).toBe('#0B7C72');
    expect(UI2.card).toBe('#FFFFFF');
    expect(UI2.field).toBe('#F7FAF9');
    expect(UI2.chip).toBe('#F2F8F6');
    expect(UI2.danger).toBe('#B42318');
    expect(UI2.flame).toBe('#F97316');
  });

  it('keeps standard column and spacing dimensions', () => {
    expect(UI2_LAYOUT.sidePadding).toBe(18);
    expect(UI2_LAYOUT.columnMaxPhone).toBe(440);
    expect(UI2_LAYOUT.columnMaxLaptop).toBe(720);
    expect(UI2_LAYOUT.cardGap).toBe(12);
    expect(UI2_LAYOUT.cardPad).toBe(20);
    expect(UI2_LAYOUT.tilePad).toBe(14);
  });
});

describe('ProgressBar clampProgress', () => {
  it('clamps below 0, above max, and invalid numbers safely', () => {
    expect(clampProgress(-5, 10)).toBe(0);
    expect(clampProgress(0, 5)).toBe(0);
    expect(clampProgress(3, 5)).toBeCloseTo(0.6);
    expect(clampProgress(9, 5)).toBe(1);
    expect(clampProgress(2, 0)).toBe(0);
    expect(clampProgress(Number.NaN, 5)).toBe(0);
  });
});

describe('Segmented resolveSegmentIndex', () => {
  const tabs = [
    { value: 'streak', label: 'Streak' },
    { value: 'path', label: 'Path' },
    { value: 'history', label: 'History' },
  ] as const;

  it('finds matching segment index and falls back to 0 when unknown', () => {
    expect(resolveSegmentIndex(tabs, 'streak')).toBe(0);
    expect(resolveSegmentIndex(tabs, 'path')).toBe(1);
    expect(resolveSegmentIndex(tabs, 'history')).toBe(2);
    expect(resolveSegmentIndex(tabs, 'unknown' as 'streak')).toBe(0);
  });
});

describe('GlassTabBar resolveTabIndex', () => {
  it('clamps out-of-range indices and keeps the 4 main tabs', () => {
    expect(DEFAULT_TAB_ROUTES.map((r) => r.name)).toEqual([
      'Today',
      'Progress',
      'Library',
      'Me',
    ]);
    expect(resolveTabIndex(DEFAULT_TAB_ROUTES, 2)).toBe(2);
    expect(resolveTabIndex(DEFAULT_TAB_ROUTES, -1)).toBe(0);
    expect(resolveTabIndex(DEFAULT_TAB_ROUTES, 99)).toBe(3);
    expect(resolveTabIndex([], 3)).toBe(0);
  });
});

describe('WeekStrip describeWeekDay', () => {
  it('produces clear screen-reader labels for all four day states', () => {
    expect(describeWeekDay({ key: 'mon', letter: 'M', name: 'Monday', state: 'done' })).toBe(
      'Monday: Done',
    );
    expect(describeWeekDay({ key: 'tue', letter: 'T', name: 'Tuesday', state: 'today' })).toBe(
      'Tuesday: Today',
    );
    expect(describeWeekDay({ key: 'wed', letter: 'W', name: 'Wednesday', state: 'rest' })).toBe(
      'Wednesday: Rest day',
    );
    expect(describeWeekDay({ key: 'thu', letter: 'T', name: 'Thursday', state: 'planned' })).toBe(
      'Thursday: Planned',
    );
  });
});

describe('BigNumber interpolateCount', () => {
  it('interpolates monotonically from start to end and clamps bounds', () => {
    expect(interpolateCount(0, 100, -0.5)).toBe(0);
    expect(interpolateCount(0, 100, 0)).toBe(0);
    const mid = interpolateCount(0, 100, 0.5);
    expect(mid).toBeGreaterThan(50);
    expect(mid).toBeLessThan(100);
    expect(interpolateCount(0, 100, 1)).toBe(100);
    expect(interpolateCount(0, 100, 1.5)).toBe(100);
  });
});
