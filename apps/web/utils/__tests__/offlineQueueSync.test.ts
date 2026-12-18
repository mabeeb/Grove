import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const mockStorage = new Map<string, string>();

vi.mock('@react-native-community/netinfo', () => ({
  default: { addEventListener: vi.fn(() => vi.fn()) },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, val: string) => {
      mockStorage.set(key, val);
    }),
    removeItem: vi.fn(async (key: string) => {
      mockStorage.delete(key);
    }),
  },
}));

import {
  queueWorkout,
  getWorkoutQueue,
  getPendingCounts,
  triggerSync,
  type QueuedWorkout,
} from '../offlineQueue';
import { saveData, STORAGE_KEYS } from '../storage';

const WORKOUT_QUEUE_KEY = '@workout_app_workout_queue';
const ITEMS = [{ id: 'ex-squat', dose: '3x10', completed: true }];

function stubFetch(impl: (...args: any[]) => any) {
  const fn = vi.fn(impl);
  vi.stubGlobal('fetch', fn);
  return fn;
}

function seedToken() {
  return saveData(STORAGE_KEYS.AUTH, { userId: 'u1', accessToken: 'test-token', syncAllowed: true });
}

function seedQueue(items: QueuedWorkout[]) {
  mockStorage.set(WORKOUT_QUEUE_KEY, JSON.stringify(items));
}

function makeQueued(overrides: Partial<QueuedWorkout> & { id: string }): QueuedWorkout {
  return {
    id: overrides.id,
    planId: overrides.planId ?? 'plan-1',
    dayName: overrides.dayName ?? 'Mon',
    completedItems: overrides.completedItems ?? ITEMS,
    timestamp: overrides.timestamp ?? Date.now(),
    retryCount: overrides.retryCount ?? 0,
    status: overrides.status ?? 'synced',
  };
}

beforeEach(() => {
  mockStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('offline queue sync', () => {
  it('keeps the synced status after cleanup so pending counts drop to zero', async () => {
    await seedToken();
    const fetchMock = stubFetch(async () => ({ ok: true, json: async () => ({ status: 'synced' }) }));

    await queueWorkout('plan-1', 'Mon', ITEMS);
    await triggerSync();

    const queue = await getWorkoutQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe('synced');
    expect((await getPendingCounts()).workouts).toBe(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/v1/workouts/complete');
    expect((init as any).headers.Authorization).toBe('Bearer test-token');
  });

  it('cleans up old synced items without touching newer ones', async () => {
    await seedToken();
    stubFetch(async () => ({ ok: true, json: async () => ({ status: 'synced' }) }));
    seedQueue([
      makeQueued({ id: 'old', timestamp: Date.now() - 31 * 24 * 60 * 60 * 1000 }),
      makeQueued({ id: 'old-local', timestamp: Date.now() - 31 * 24 * 60 * 60 * 1000, status: 'local_only' }),
      makeQueued({ id: 'new' }),
    ]);

    await triggerSync();

    const queue = await getWorkoutQueue();
    expect(queue.map((item) => item.id)).toEqual(['new']);
    expect(queue[0].status).toBe('synced');
  });

  it('keeps a failed retry on the queue with an incremented retry count', async () => {
    await seedToken();
    stubFetch(async () => ({ ok: false, json: async () => ({ detail: 'server error' }) }));

    await queueWorkout('plan-1', 'Mon', ITEMS);
    await triggerSync();

    const queue = await getWorkoutQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe('failed');
    expect(queue[0].retryCount).toBe(1);
    expect((await getPendingCounts()).workouts).toBe(1);
  });

  it('drops an item that has used all its retries instead of retrying forever', async () => {
    await seedToken();
    const fetchMock = stubFetch(async () => ({ ok: true, json: async () => ({ status: 'synced' }) }));
    seedQueue([makeQueued({ id: 'dead', status: 'failed', retryCount: 5 })]);

    await triggerSync();

    expect(await getWorkoutQueue()).toHaveLength(0);
    expect((await getPendingCounts()).workouts).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps records on the phone and calls nothing when there is no account token', async () => {
    const fetchMock = stubFetch(async () => {
      throw new Error('sync should not run without a token');
    });

    await queueWorkout('plan-1', 'Mon', ITEMS);
    await triggerSync();

    const queue = await getWorkoutQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe('local_only');
    expect((await getPendingCounts()).workouts).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falls back to local-only when the server rejects the token', async () => {
    await seedToken();
    stubFetch(async () => ({ ok: false, status: 401, json: async () => ({ detail: 'Not authenticated' }) }));

    await queueWorkout('plan-1', 'Mon', ITEMS);
    await triggerSync();

    const queue = await getWorkoutQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].status).toBe('local_only');
    expect((await getPendingCounts()).workouts).toBe(0);
  });
});

describe('check-in sync', () => {
  it('sends the plan and check-in with the sign-in token, and no user id (the server reads the token)', async () => {
    await seedToken();
    mockStorage.set('@workout_app_checkin_queue', JSON.stringify([{
      id: 'c1',
      checkin: { skipped: false, body: 'fine', energy: 4, go_lighter_selected: false, areas: [], during_workout: false },
      planId: 'std-3-moderate',
      planItems: [],
      library: {},
      timestamp: Date.now(),
      retryCount: 0,
      status: 'pending',
    }]));
    const fetchMock = stubFetch(async () => ({ ok: true, json: async () => ({ status: 'synced' }) }));

    await triggerSync();

    const call = fetchMock.mock.calls.find(([url]) => String(url).includes('/v1/checkin/sync'));
    expect(call).toBeTruthy();
    const body = JSON.parse((call![1] as any).body);
    expect(Object.keys(body).sort()).toEqual(['checkin', 'client_event_id', 'local_date', 'plan_id']);
    expect(body.client_event_id).toBe('c1');
    expect(body.plan_id).toBe('std-3-moderate');
    expect(body.checkin.body).toBe('fine');
    expect((call![1] as any).headers.Authorization).toBe('Bearer test-token');
  });
});
