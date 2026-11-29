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
  getLessonProgress,
  getPendingHarder,
  hasHarderGate,
  isHarderGateUnlocked,
  markLessonRead,
  recordQuizScore,
  requestHarder,
  clearPendingHarder,
} from '../lessonProgress';

describe('lessonProgress', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('requires lessons 1 and 3 for the harder gate', async () => {
    expect(isHarderGateUnlocked({ read: ['l01-how-your-plan-was-built'], quiz_scores: {} })).toBe(false);
    expect(isHarderGateUnlocked({
      read: ['l01-how-your-plan-was-built', 'l03-warm-up-and-cool-down'],
      quiz_scores: {},
    })).toBe(true);
    await markLessonRead('l01-how-your-plan-was-built');
    expect(await hasHarderGate()).toBe(false);
    await markLessonRead('l03-warm-up-and-cool-down');
    expect(await hasHarderGate()).toBe(true);
  });

  it('stores quiz scores and pending harder requests', async () => {
    await recordQuizScore('l01-how-your-plan-was-built', 3, 3);
    expect((await getLessonProgress()).quiz_scores['l01-how-your-plan-was-built'].correct).toBe(3);
    const request = await requestHarder();
    expect(request.week_key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await getPendingHarder()).toEqual(request);
    await clearPendingHarder();
    expect(await getPendingHarder()).toBeNull();
  });
});
