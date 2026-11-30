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
  buildTipContext,
  getTipForToday,
  getTipHistory,
  getTipLibrary,
  isTipEligible,
  markTipShown,
  validateTipLibrary,
  type TipContext,
  type TipHistory,
} from '../tips';
import { STORAGE_KEYS } from '../storage';
import type { PlanResult, UserAnswers } from '../planEngine';

const library = getTipLibrary();

const baseContext: TipContext = {
  audience: 'adult',
  level: 'moderate',
  goal: null,
  painAreas: [],
  dayType: 'workout',
  checkIn: 'any',
};

const answers = {
  date_of_birth: '1994-06-01',
  pregnancy_status: 'no',
  injury_areas: [],
  start_intensity: 'moderate',
  goals: ['strength'],
  sleep_quality: 'ok',
} as unknown as UserAnswers;

describe('tips example content', () => {
  it('matches the approved schema', () => {
    expect(validateTipLibrary(library)).toEqual([]);
  });

  it('labels every entry as example', () => {
    expect(library.tips.every((tip) => tip.title.startsWith('Example:'))).toBe(true);
    expect(library.tips.every((tip) => tip.text.includes('Example copy for layout testing:'))).toBe(true);
  });

  it('requires trainer review on special audiences', () => {
    const special = library.tips.filter((tip) => ['pregnancy', 'after_birth', 'age_65_plus'].includes(tip.audience));
    expect(special.length).toBeGreaterThan(0);
    expect(special.every((tip) => tip.spot_check === 'trainer')).toBe(true);
  });
});

describe('tip selection', () => {
  it('picks one stable tip for the same day and context', () => {
    const now = new Date('2026-11-29T09:00:00');
    const first = getTipForToday(baseContext, now);
    const second = getTipForToday(baseContext, now);
    expect(first).not.toBeNull();
    expect(second?.id).toBe(first?.id);
  });

  it('does not repeat a tip shown in the last year', () => {
    const now = new Date('2026-11-29T09:00:00');
    const history: TipHistory = { shown: { '2026-11-28': 't0001' } };
    expect(getTipForToday(baseContext, now, history)?.id).not.toBe('t0001');
  });

  it('excludes body-fat and weight wording for teens', () => {
    const context: TipContext = { ...baseContext, audience: 'teen', goal: 'body_fat' };
    const tip = getTipForToday(context, new Date('2026-11-29T09:00:00'));
    const adultBodyFat = library.tips.find((item) => item.id === 't0010')!;
    expect(isTipEligible(adultBodyFat, context)).toBe(false);
    expect(tip?.goal).not.toBe('body_fat');
    expect(`${tip?.title} ${tip?.text}`.toLowerCase()).not.toMatch(/weight|calorie|eat less|slim|fat loss|lose fat/);
  });

  it('respects not_for exclusions', () => {
    const pregnancy: TipContext = { ...baseContext, audience: 'pregnancy', level: 'gentle' };
    const excluded = library.tips.find((tip) => tip.not_for.includes('pregnancy'))!;
    expect(isTipEligible(excluded, pregnancy)).toBe(false);
  });

  it('matches day type, check-in, level, goal and pain area', () => {
    const workout = buildTipContext({
      answers,
      plan: { status: 'plan', level: 'c' } as PlanResult,
      workout: true,
      lastCheckIn: null,
      now: new Date('2026-11-29T09:00:00'),
    });
    expect(workout).toEqual({
      audience: 'adult',
      level: 'challenging',
      goal: 'strength',
      painAreas: [],
      dayType: 'workout',
      checkIn: 'any',
    });

    const sore = buildTipContext({
      answers,
      plan: null,
      workout: false,
      lastCheckIn: { body: 'sore', pain_areas: ['knees'] },
      now: new Date('2026-11-29T09:00:00'),
    });
    expect(sore.checkIn).toBe('sore');
    expect(sore.painAreas).toContain('knees');
  });

  it('uses age and pregnancy answers for audience', () => {
    const teen = buildTipContext({
      answers: { ...answers, date_of_birth: '2012-06-01' } as UserAnswers,
      plan: null,
      workout: false,
      now: new Date('2026-11-29T09:00:00'),
    });
    expect(teen.audience).toBe('teen');

    const older = buildTipContext({
      answers: { ...answers, date_of_birth: '1955-06-01' } as UserAnswers,
      plan: null,
      workout: false,
      now: new Date('2026-11-29T09:00:00'),
    });
    expect(older.audience).toBe('age_65_plus');

    const pregnant = buildTipContext({
      answers: { ...answers, pregnancy_status: 'yes', pregnancy: { due_date: '2027-06-01', complication: false } } as UserAnswers,
      plan: null,
      workout: false,
      now: new Date('2026-11-29T09:00:00'),
    });
    expect(pregnant.audience).toBe('pregnancy');
  });
});

describe('tip history', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('stores the shown day once', async () => {
    const first = await markTipShown('2026-11-29', 't0001');
    expect(first.shown['2026-11-29']).toBe('t0001');
    const second = await markTipShown('2026-11-29', 't0006');
    expect(second.shown['2026-11-29']).toBe('t0001');
  });

  it('uses the tips storage key', async () => {
    await markTipShown('2026-11-29', 't0001');
    expect(mockStorage.has(STORAGE_KEYS.TIPS)).toBe(true);
  });
});
