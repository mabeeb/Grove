import { describe, it, expect, vi } from 'vitest';

vi.mock('../storage', () => ({
  getData: vi.fn(async () => null),
  saveData: vi.fn(async () => {}),
  STORAGE_KEYS: { ACTIVITY: 'a', STREAKS_CACHE: 's', AVATAR: 'v', USER_ANSWERS: 'u', CURRENT_PLAN: 'p', PLAN_METADATA: 'm' },
}));

import { buildHistory, ActivityLog } from '../streaks';

const MWF = ['Mon', 'Wed', 'Fri'];
const log = (over: Partial<ActivityLog> = {}): ActivityLog => ({ start: '2026-11-16', done: [], protected: [], goalWeeks: null, ...over });

describe('buildHistory', () => {
  it('is empty before the plan has started', () => {
    expect(buildHistory(MWF, log({ start: null }), '2026-11-18')).toEqual([]);
  });

  it('lists every planned day from the start to the end of this week', () => {
    const h = buildHistory(MWF, log(), '2026-11-18'); // a Wednesday
    expect(h.map((d) => d.date)).toEqual(['2026-11-16', '2026-11-18', '2026-11-20']);
    expect(h.every((d) => d.planned && !d.done)).toBe(true);
  });

  it('marks done and protected days, and done wins over protected', () => {
    const h = buildHistory(MWF, log({ done: ['2026-11-16', '2026-11-18'], protected: ['2026-11-18', '2026-11-20'] }), '2026-11-20');
    expect(h).toEqual([
      { date: '2026-11-16', planned: true, done: true, protected: false },
      { date: '2026-11-18', planned: true, done: true, protected: false },
      { date: '2026-11-20', planned: true, done: false, protected: true },
    ]);
  });

  it('includes a workout on a rest day as an extra (not planned)', () => {
    const h = buildHistory(MWF, log({ done: ['2026-11-17'] }), '2026-11-17');
    expect(h.find((d) => d.date === '2026-11-17')).toEqual({ date: '2026-11-17', planned: false, done: true, protected: false });
  });

  it('never marks a future day as done', () => {
    const h = buildHistory(MWF, log({ done: ['2026-11-20'] }), '2026-11-18');
    expect(h.find((d) => d.date === '2026-11-20')?.done).toBe(false);
  });

  it('starts no more than a year back', () => {
    const h = buildHistory(['Mon'], log({ start: '2020-01-06' }), '2026-11-16');
    expect(h.length).toBeLessThanOrEqual(53);
    expect(h[h.length - 1].date).toBe('2026-11-16');
  });
});
