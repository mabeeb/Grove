import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockStorage = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, value: string) => { mockStorage.set(key, value); }),
    removeItem: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
}));

import {
  applyAward,
  awardCheckin,
  awardLessonRead,
  awardReview,
  awardSession,
  awardStreakBonuses,
  getPointsLedger,
  isQuizPass,
  nextBonusStepWeek,
  POINTS,
  pointsWeekKey,
  PointsLedger,
  pruneLedger,
  sessionEarnings,
  sessionPoints,
  summariseWeek,
  totalPoints,
  weekBonusFor,
  weekStreakBonus,
} from '../points';
import { markLessonRead, recordQuizScore } from '../lessonProgress';

const EMPTY: PointsLedger = { events: [], carried: 0 };

// Wednesday 3 Dec 2025, midday UTC (13:00 WAT): the points week starts Monday 1 Dec.
const WED = new Date(Date.UTC(2025, 11, 3, 12, 0, 0));

/** Every approved action at its weekly limit, for a week with `days` planned sessions. */
function perfectWeek(days: number, sessionStreakBefore: number, weekStreak: number, now = WED): number {
  let ledger = EMPTY;
  const add = (id: string, kind: any, points: number, weekLimit?: number) => {
    ledger = applyAward(ledger, { id, kind, points, weekLimit }, now).ledger;
  };
  for (let i = 0; i < days; i++) {
    add(`session:${i}`, 'session', sessionPoints(days), days);
    if (sessionStreakBefore + i + 1 >= 3) add(`session_streak:${i}`, 'session_streak', POINTS.sessionStreakBonus);
  }
  add('week_streak:w', 'week_streak', weekStreakBonus(weekStreak));
  for (let i = 0; i < 7; i++) add(`checkin:${i}`, 'checkin', POINTS.checkin);
  for (let i = 0; i < 7; i++) add(`walk:${i}`, 'walk', POINTS.walk);
  add('review:w', 'review', POINTS.review);
  for (let i = 0; i < 5; i++) add(`lesson:${i}`, 'lesson', POINTS.lesson);
  for (let i = 0; i < 5; i++) add(`quiz:${i}`, 'quiz', POINTS.quiz);
  return summariseWeek(ledger, pointsWeekKey(now)).total;
}

describe('points rules (approved table, 28 Nov 2026)', () => {
  it('splits 60 session points over the planned days', () => {
    expect([1, 2, 3, 4, 5].map((days) => sessionPoints(days))).toEqual([60, 30, 20, 15, 12]);
  });

  it('grows the week streak bonus by 1 every 4 weeks, with no top limit', () => {
    expect(weekStreakBonus(0)).toBe(0);
    expect([1, 3, 4, 7, 8, 11, 52].map(weekStreakBonus)).toEqual([5, 5, 6, 6, 7, 7, 18]);
    expect(nextBonusStepWeek(0)).toBe(4);
    expect(nextBonusStepWeek(5)).toBe(8);
  });

  it('gives the brief totals: 96 for a perfect first 3-day week, 98 with a running streak, 111 after a year', () => {
    expect(perfectWeek(3, 0, 1)).toBe(96);
    expect(perfectWeek(3, 5, 1)).toBe(98);
    expect(perfectWeek(3, 200, 52)).toBe(111);
  });

  it('counts each award once and stops at the weekly limit', () => {
    let ledger = EMPTY;
    ledger = applyAward(ledger, { id: 'checkin:a', kind: 'checkin', points: 1 }, WED).ledger;
    expect(applyAward(ledger, { id: 'checkin:a', kind: 'checkin', points: 1 }, WED).added).toBeNull();
    for (let i = 0; i < 10; i++) ledger = applyAward(ledger, { id: `checkin:${i}`, kind: 'checkin', points: 1 }, WED).ledger;
    expect(summariseWeek(ledger, pointsWeekKey(WED)).byKind.checkin).toEqual({ points: 6, count: 6 });
    // A new points week starts a fresh limit.
    const nextWeek = new Date(WED.getTime() + 7 * 86400000);
    expect(applyAward(ledger, { id: 'checkin:next', kind: 'checkin', points: 1 }, nextWeek).added).not.toBeNull();
  });

  it('starts the points week on Monday 00:00 Nigeria time', () => {
    // Sunday 30 Nov 2025 23:30 UTC is already Monday 00:30 in Lagos.
    expect(pointsWeekKey(new Date(Date.UTC(2025, 10, 30, 23, 30)))).toBe('2025-12-01');
    // Sunday 30 Nov 2025 22:30 UTC is still Sunday 23:30 in Lagos.
    expect(pointsWeekKey(new Date(Date.UTC(2025, 10, 30, 22, 30)))).toBe('2025-11-24');
    expect(pointsWeekKey(WED)).toBe('2025-12-01');
  });

  it('treats a quiz as passed only when every answer is right', () => {
    expect(isQuizPass(3, 3)).toBe(true);
    expect(isQuizPass(2, 3)).toBe(false);
    expect(isQuizPass(0, 0)).toBe(false);
  });

  it('prunes old day-by-day events but keeps totals and lesson and quiz awards', () => {
    const old = new Date(Date.UTC(2024, 0, 10, 12));
    let ledger = applyAward(EMPTY, { id: 'checkin:old', kind: 'checkin', points: 1 }, old).ledger;
    ledger = applyAward(ledger, { id: 'lesson:l01', kind: 'lesson', points: 2 }, old).ledger;
    const pruned = pruneLedger(ledger, WED);
    expect(pruned.events.map((e) => e.id)).toEqual(['lesson:l01']);
    expect(totalPoints(pruned)).toBe(3);
  });
});

describe('points ledger on the phone', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('awards a planned session once a day and at most the plan days a week', async () => {
    expect((await awardSession('2025-12-01', 2, WED))?.points).toBe(30);
    expect(await awardSession('2025-12-01', 2, WED)).toBeNull();
    expect((await awardSession('2025-12-02', 2, WED))?.points).toBe(30);
    expect(await awardSession('2025-12-03', 2, WED)).toBeNull();
    expect(summariseWeek(await getPointsLedger(), pointsWeekKey(WED)).total).toBe(60);
  });

  it('keeps every award when several arrive at once', async () => {
    await Promise.all([
      awardCheckin('2025-12-01', WED),
      awardCheckin('2025-12-02', WED),
      awardReview('2025-12-01', WED),
      awardLessonRead('l02', WED),
    ]);
    expect(summariseWeek(await getPointsLedger(), pointsWeekKey(WED)).total).toBe(1 + 1 + 3 + 2);
  });

  it('adds the streak bonuses from a fresh streak answer', async () => {
    const today = '2025-12-03';
    // No session today: no session streak bonus, even with a long streak.
    expect(await awardStreakBonuses(
      { session_streak: 5, week_streak: 0, today: { done: true }, this_week: { planned: 3, done: 2 } }, today, WED,
    )).toEqual([]);
    await awardSession(today, 3, WED);
    const added = await awardStreakBonuses(
      { session_streak: 3, week_streak: 4, today: { done: true }, this_week: { planned: 3, done: 3 } }, today, WED,
    );
    expect(added.map((e) => [e.kind, e.points])).toEqual([['session_streak', 1], ['week_streak', 6]]);
    // Asking again adds nothing.
    expect(await awardStreakBonuses(
      { session_streak: 3, week_streak: 4, today: { done: true }, this_week: { planned: 3, done: 3 } }, today, WED,
    )).toEqual([]);
    const ledger = await getPointsLedger();
    expect(sessionEarnings(ledger, today)).toEqual({ session: 20, streak: 1, week: 6 });
    expect(weekBonusFor(ledger, '2025-12-01')).toEqual({ points: 6, streak: 4 });
  });

  it('gives no week bonus while the week still has sessions to do', async () => {
    const added = await awardStreakBonuses(
      { session_streak: 1, week_streak: 2, today: { done: true }, this_week: { planned: 3, done: 2 } }, '2025-12-03', WED,
    );
    expect(added).toEqual([]);
  });

  it('pays for the first read of a lesson and the first all-correct quiz only', async () => {
    await markLessonRead('l02-breathing');
    await markLessonRead('l02-breathing');
    await recordQuizScore('l02-breathing', 2, 3);
    await recordQuizScore('l02-breathing', 3, 3);
    await recordQuizScore('l02-breathing', 3, 3);
    const ledger = await getPointsLedger();
    expect(ledger.events.map((e) => [e.id, e.points])).toEqual([
      ['lesson:l02-breathing', 2],
      ['quiz:l02-breathing', 3],
    ]);
  });
});
