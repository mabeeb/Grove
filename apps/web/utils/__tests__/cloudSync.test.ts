import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getData, saveData, STORAGE_KEYS } from '../storage';
import {
  startAccountSync,
  stopAccountSync,
  syncAccountOnLogin,
} from '../cloudSync';

vi.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    default: {
      getItem: vi.fn(async (k: string) => store.get(k) ?? null),
      setItem: vi.fn(async (k: string, v: string) => { store.set(k, v); }),
      removeItem: vi.fn(async (k: string) => { store.delete(k); }),
      clear: vi.fn(async () => { store.clear(); }),
    },
  };
});

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('account cloud sync', () => {
  beforeEach(async () => {
    stopAccountSync();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    stopAccountSync();
    vi.restoreAllMocks();
  });

  it('uploads local data when the account is brand new', async () => {
    await saveData(STORAGE_KEYS.USER_ANSWERS, { goal: 'strength' });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { items: {} }))
      .mockResolvedValue(jsonResponse(200, { status: 'ok', saved: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const pulled = await syncAccountOnLogin('token-1');

    expect(pulled).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('/v1/user/state');
    const putBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(putBody.items[STORAGE_KEYS.USER_ANSWERS]).toEqual({ goal: 'strength' });
  });

  it('restores the account on a new device and keeps local-only keys', async () => {
    await saveData(STORAGE_KEYS.USER_ANSWERS, { goal: 'old-device' });
    await saveData(STORAGE_KEYS.AVATAR, 'local-avatar');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(200, {
          items: {
            [STORAGE_KEYS.USER_ANSWERS]: { goal: 'from-server' },
            [STORAGE_KEYS.CURRENT_PLAN]: { level: 'g' },
          },
        })
      )
      .mockResolvedValue(jsonResponse(200, { status: 'ok', saved: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const pulled = await syncAccountOnLogin('token-2');

    expect(pulled).toBe(true);
    expect(await getData(STORAGE_KEYS.USER_ANSWERS)).toEqual({ goal: 'from-server' });
    expect(await getData(STORAGE_KEYS.CURRENT_PLAN)).toEqual({ level: 'g' });
    const putBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(putBody.items[STORAGE_KEYS.AVATAR]).toBe('local-avatar');
    expect(putBody.items[STORAGE_KEYS.USER_ANSWERS]).toBeUndefined();
  });

  it('pushes local data on app start without pulling the account', async () => {
    await saveData(STORAGE_KEYS.RUNS, [{ km: 5 }]);
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok', saved: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    await startAccountSync('token-3');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
    const putBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(putBody.items[STORAGE_KEYS.RUNS]).toEqual([{ km: 5 }]);
  });

  it('never sends a teen who did not allow syncing', async () => {
    await saveData(STORAGE_KEYS.USER_ANSWERS, {
      goal: 'strength',
      teen_consent: { given: false, sync_allowed: false },
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const pulled = await syncAccountOnLogin('token-4');
    await startAccountSync('token-4');

    expect(pulled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
