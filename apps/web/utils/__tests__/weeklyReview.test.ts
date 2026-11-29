import { describe, expect, it } from 'vitest';
import { getWeeklyReviewPrompt } from '../weeklyReview';

const schedule = [{ weekday: 'Mon' }, { weekday: 'Wed' }, { weekday: 'Fri' }];

describe('weekly review trigger', () => {
  it('opens after the last planned session is done', () => {
    const prompt = getWeeklyReviewPrompt({
      schedule,
      activityLog: { start: '2026-11-23', done: ['2026-11-23', '2026-11-27'], protected: [], goalWeeks: null },
      todayIso: '2026-11-27',
    });
    expect(prompt).toEqual({ weekKey: '2026-11-23', reason: 'last_session_done' });
  });

  it('waits until the last planned session has been done', () => {
    const prompt = getWeeklyReviewPrompt({
      schedule,
      activityLog: { start: '2026-11-23', done: ['2026-11-23'], protected: [], goalWeeks: null },
      todayIso: '2026-11-25',
    });
    expect(prompt).toBeNull();
  });

  it('falls back on the next app open after the week ended', () => {
    const prompt = getWeeklyReviewPrompt({
      schedule,
      activityLog: { start: '2026-11-23', done: [], protected: [], goalWeeks: null },
      todayIso: '2026-11-30',
    });
    expect(prompt).toEqual({ weekKey: '2026-11-23', reason: 'week_ended' });
  });

  it('does not repeat a reviewed week', () => {
    const prompt = getWeeklyReviewPrompt({
      schedule,
      activityLog: { start: '2026-11-23', done: [], protected: [], goalWeeks: null },
      todayIso: '2026-11-30',
      lastReviewedWeek: '2026-11-23',
    });
    expect(prompt).toBeNull();
  });
});
