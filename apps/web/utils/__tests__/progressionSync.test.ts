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
  closeWeekProgression,
  ensureProgressionState,
  getClientId,
  getLastReviewedWeek,
  getLocalProgressionState,
  markReviewedWeek,
  returnAfterBreakProgression,
} from '../progressionSync';
import { initialState } from '../weeklyProgression';

const ok = (data: unknown) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(data) } as Response);

describe('progressionSync', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('creates and reuses a valid anonymous client id', async () => {
    const first = await getClientId();
    const second = await getClientId();
    expect(first).toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
  });

  it('starts and saves progression state on the phone', async () => {
    const state = initialState('g');
    const fetchImpl = vi.fn((url: string) => ok(
      url.includes('/progression/state') ? { status: 'none', state: null } : { status: 'ok', state }
    ));
    const saved = await ensureProgressionState({} as any, 'm', fetchImpl as any);
    expect(saved).toEqual(state);
    expect(await getLocalProgressionState()).toEqual(state);
    const [url, init] = (fetchImpl.mock.calls[1] as unknown) as [string, RequestInit];
    expect(url).toMatch(/\/v1\/progression\/start$/);
    expect(JSON.parse(String(init.body)).client_id).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
  });

  it('closes a week and saves the state returned by the engine', async () => {
    const before = initialState('g');
    const next = { ...before, weeks_on_step: 1 };
    const fetchImpl = vi.fn(() => ok({
      status: 'ok',
      state: next,
      change: 'none',
      change_kind: null,
      change_reason: 'no_qualifying_review',
      region_changes: {},
    }));
    const result = await closeWeekProgression({
      answers: {} as any,
      state: before,
      rating: 'too_easy',
      fetchImpl: fetchImpl as any,
    });
    expect(result.change_kind).toBeNull();
    expect(await getLocalProgressionState()).toEqual(next);
    const [url, init] = (fetchImpl.mock.calls[0] as unknown) as [string, RequestInit];
    expect(url).toMatch(/\/v1\/progression\/close-week$/);
    const body = JSON.parse(String(init.body));
    expect(body.rating).toBe('too_easy');
    expect(body.client_id).toMatch(/^[A-Za-z0-9_-]{8,128}$/);
  });

  it('sends the last workout date and saves the returned break state', async () => {
    const before = initialState('m', 3);
    const next = { ...before, sets: 2, step: 2, weeks_on_step: 0 };
    const fetchImpl = vi.fn(() => ok({
      status: 'ok',
      state: next,
      change: 'down',
      weeks_off: 2,
      steps_back: 1,
      level_changed: false,
    }));
    const result = await returnAfterBreakProgression({
      state: before,
      lastWorkoutDate: '2026-10-03',
      fetchImpl: fetchImpl as any,
    });
    expect(result.weeks_off).toBe(2);
    expect(await getLocalProgressionState()).toEqual(next);
    const [url, init] = (fetchImpl.mock.calls[0] as unknown) as [string, RequestInit];
    expect(url).toMatch(/\/v1\/progression\/return$/);
    const body = JSON.parse(String(init.body));
    expect(body.last_workout_date).toBe('2026-10-03');
    expect(body.state).toEqual(before);
  });

  it('records the reviewed week only after a successful close', async () => {
    expect(await getLastReviewedWeek()).toBeNull();
    await markReviewedWeek('2026-11-23');
    expect(await getLastReviewedWeek()).toBe('2026-11-23');
  });
});
