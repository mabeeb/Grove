import { describe, expect, it } from 'vitest';
import { getWelcomeBackPrompt, lastActivityDate, weeksAway } from '../returnAfterBreak';

const activity = (done: string[]) => ({ start: done[0] || null, done, protected: [], goalWeeks: null });

describe('welcome back after a break', () => {
  it('uses the last completed workout as the date away', () => {
    expect(lastActivityDate(activity(['2026-10-01', '2026-10-03']))).toBe('2026-10-03');
    expect(weeksAway(activity(['2026-10-03']), '2026-10-17')).toBe(2);
  });

  it('opens after 2, 4 and 8 weeks away', () => {
    for (const [last, expected] of [
      ['2026-10-03', 2],
      ['2026-09-19', 4],
      ['2026-08-22', 8],
    ] as const) {
      expect(getWelcomeBackPrompt({
        activityLog: activity([last]),
        todayIso: '2026-10-17',
      })).toEqual({ lastWorkoutDate: last, weeksOff: expected });
    }
  });

  it('does not open under 2 weeks or for the same break twice', () => {
    expect(getWelcomeBackPrompt({
      activityLog: activity(['2026-10-10']),
      todayIso: '2026-10-17',
    })).toBeNull();
    expect(getWelcomeBackPrompt({
      activityLog: activity(['2026-10-03']),
      todayIso: '2026-10-17',
      lastHandled: '2026-10-03',
    })).toBeNull();
  });
});
