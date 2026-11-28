/** The check-in and move ratings ask the API first and use the phone's copy only when the API
 *  can't answer (owner decision, 28 Nov 2026: "API first, offline backup"). */
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockStorage = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, val: string) => { mockStorage.set(key, val); }),
    removeItem: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
}));

import { evaluateCheckIn } from '../checkinHelpers';
import { evaluate } from '../dailyAdjustments';
import { initialState, moveFeedback } from '../weeklyProgression';
import { submitMoveRatings, WorkoutPlayerMove } from '../workoutPlayer';

const parity = JSON.parse(
  readFileSync(resolve(__dirname, '../../../../Decision Model/parity/checkin_cases.json'), 'utf-8'));
const sample = parity.cases.find((c: any) => c.checkin.body === 'pain' && c.options.require_approved);

const ok = (data: unknown) => Promise.resolve({ ok: true, json: () => Promise.resolve(data) } as Response);
const fails = () => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) } as Response);

describe('check-in: API first, phone copy offline', () => {
  const args = { checkin: sample.checkin, planItems: sample.plan_items, library: parity.library };

  it('uses the API answer', async () => {
    const apiAnswer = { ...sample.expected, status: 'unchanged' };
    const fetchImpl = vi.fn(() => ok(apiAnswer));
    const out = await evaluateCheckIn({ ...args, fetchImpl: fetchImpl as any });
    expect(out.source).toBe('api');
    expect(out.result).toEqual(apiAnswer);
    const [url, init] = (fetchImpl.mock.calls[0] as unknown) as [string, RequestInit];
    expect(url).toMatch(/\/v1\/checkin\/evaluate$/);
    expect(JSON.parse(String(init.body))).toEqual({ checkin: sample.checkin, plan_items: sample.plan_items });
  });

  it('uses the phone copy when offline', async () => {
    const out = await evaluateCheckIn({ ...args, fetchImpl: (() => Promise.reject(new TypeError('offline'))) as any });
    expect(out.source).toBe('phone');
    expect(out.result).toEqual(evaluate(sample.checkin, sample.plan_items, parity.library, { require_approved: true }));
  });

  it('uses the phone copy when the server fails', async () => {
    const out = await evaluateCheckIn({ ...args, fetchImpl: fails as any });
    expect(out.source).toBe('phone');
  });
});

describe('rate a move: API first, phone copy offline', () => {
  const move = { id: 'push-up', rawDose: '3x10', totalSets: 3, secondsPerSet: null, repsLabel: '10' } as unknown as WorkoutPlayerMove;
  const answers = { date_of_birth: '1990-01-01' } as any;
  beforeEach(() => mockStorage.clear());

  it("sends the state before the rating and keeps the API's new state", async () => {
    const before = initialState('g', 1);
    const apiState = { ...before, moves: { 'push-up': { sets: 1, effort: 0 } } };
    const fetchImpl = vi.fn(() => ok({ status: 'ok', state: apiState }));
    const out = await submitMoveRatings({ moves: [move], ratings: { 'push-up': 'too_easy' }, answers, level: 'g', fetchImpl: fetchImpl as any });
    expect(out).toEqual(apiState);
    const sent = JSON.parse(String(((fetchImpl.mock.calls[0] as unknown) as [string, RequestInit])[1].body));
    expect(sent.state).toEqual(before);
  });

  it('uses the phone copy when offline', async () => {
    const out = await submitMoveRatings({
      moves: [move], ratings: { 'push-up': 'too_easy' }, answers, level: 'g',
      fetchImpl: (() => Promise.reject(new TypeError('offline'))) as any,
    });
    const expected = moveFeedback(initialState('g', 1), 'push-up', 'too_easy', '3x10');
    expect(expected.status).toBe('ok');
    expect(out).toEqual((expected as any).state);
  });
});
