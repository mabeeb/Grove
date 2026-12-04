import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getData, saveData, STORAGE_KEYS } from '../storage';
import {
  clearLocalSyncState,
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
      multiRemove: vi.fn(async (keys: string[]) => {
        for (const k of keys) store.delete(k);
      }),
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
    await clearLocalSyncState();
    await AsyncStorage.clear();
  });

  afterEach(async () => {
    await clearLocalSyncState();
    vi.restoreAllMocks();
  });

  it('uploads local data when the account is brand new', async () => {
    await saveData(STORAGE_KEYS.USER_ANSWERS, { goal: 'strength' });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { items: {} }))
      .mockResolvedValue(jsonResponse(200, { status: 'ok', saved: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const pulled = await syncAccountOnLogin('token-1', 'user-1');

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

    const pulled = await syncAccountOnLogin('token-2', 'user-2');

    expect(pulled).toBe(true);
    expect(await getData(STORAGE_KEYS.USER_ANSWERS)).toEqual({ goal: 'from-server' });
    expect(await getData(STORAGE_KEYS.CURRENT_PLAN)).toEqual({ level: 'g' });
    const putBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(putBody.items[STORAGE_KEYS.AVATAR]).toBe('local-avatar');
    expect(putBody.items[STORAGE_KEYS.USER_ANSWERS]).toBeUndefined();
  });

  it('pushes dirty local data on app start without pulling or uploading clean keys', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { status: 'ok', saved: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    // Cold start with no dirty keys skips redundant upload
    await startAccountSync('token-3', 'user-3');
    expect(fetchMock).not.toHaveBeenCalled();

    // Simulate an offline write after session was established, then restart
    stopAccountSync();
    await saveData(STORAGE_KEYS.RUNS, [{ km: 5 }]);
    await new Promise((r) => setTimeout(r, 10));

    await startAccountSync('token-3', 'user-3');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
    const putBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(putBody.items).toEqual({ [STORAGE_KEYS.RUNS]: [{ km: 5 }] });
  });

  it('never sends a teen who did not allow syncing', async () => {
    await saveData(STORAGE_KEYS.USER_ANSWERS, {
      goal: 'strength',
      teen_consent: { given: false, sync_allowed: false },
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const pulled = await syncAccountOnLogin('token-4', 'user-4');
    await startAccountSync('token-4', 'user-4');

    expect(pulled).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('wipes previous user data on sign-out and across account switches', async () => {
    // User A signs in and has sensitive health answers locally
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { items: {} })));
    await syncAccountOnLogin('token-a', 'user-a');
    await saveData(STORAGE_KEYS.USER_ANSWERS, { conditions: ['asthma'], goal: 'strength' });

    // User A signs out -> all SYNC_KEYS are wiped
    await clearLocalSyncState();
    expect(await getData(STORAGE_KEYS.USER_ANSWERS)).toBeNull();

    // User B signs up on the same device -> nothing from User A is uploaded
    const fetchB = vi.fn().mockResolvedValueOnce(jsonResponse(200, { items: {} }));
    vi.stubGlobal('fetch', fetchB);
    await syncAccountOnLogin('token-b', 'user-b');
    expect(fetchB).toHaveBeenCalledTimes(1); // Only GET /v1/user/state, no PUT leak

    // Simulate User B hitting 401 without explicit sign-out, then User C logging in
    await saveData(STORAGE_KEYS.USER_ANSWERS, { goal: 'user-b-private' });
    stopAccountSync();
    const fetchC = vi.fn().mockResolvedValueOnce(jsonResponse(200, { items: {} }));
    vi.stubGlobal('fetch', fetchC);
    await syncAccountOnLogin('token-c', 'user-c');

    expect(await getData(STORAGE_KEYS.USER_ANSWERS)).toBeNull();
    expect(fetchC).toHaveBeenCalledTimes(1);
  });

  it('preserves offline dirty keys across 401 session expiry and re-login', async () => {
    // User logs in initially
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { items: {} })));
    await syncAccountOnLogin('token-old', 'user-5');

    // Session expires (401 -> stopAccountSync), user logs a run offline
    stopAccountSync();
    await saveData(STORAGE_KEYS.RUNS, [{ km: 8, offline: true }]);
    await new Promise((r) => setTimeout(r, 10));

    // User re-logs in: server has older RUNS and newer TIPS
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(200, {
          items: {
            [STORAGE_KEYS.RUNS]: [{ km: 3, stale: true }],
            [STORAGE_KEYS.TIPS]: ['hydrate'],
          },
        })
      )
      .mockResolvedValueOnce(jsonResponse(200, { status: 'ok', saved: 1 }));
    vi.stubGlobal('fetch', fetchMock);

    const pulled = await syncAccountOnLogin('token-new', 'user-5');

    expect(pulled).toBe(true);
    // Offline RUNS was NOT overwritten by stale server RUNS
    expect(await getData(STORAGE_KEYS.RUNS)).toEqual([{ km: 8, offline: true }]);
    // Clean server TIPS was applied
    expect(await getData(STORAGE_KEYS.TIPS)).toEqual(['hydrate']);
    // Dirty offline RUNS was pushed to the server
    const putBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(putBody.items).toEqual({
      [STORAGE_KEYS.RUNS]: [{ km: 8, offline: true }],
    });
  });
});
