import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  authFetch,
  clearStoredAuth,
  getStoredAuth,
  onSessionEvent,
  saveStoredAuth,
  type AccountUser,
  type SessionEvent,
} from '../auth';
import { unlockSyncForAdult } from '../cloudSync';
import { getData, saveData, STORAGE_KEYS } from '../storage';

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

const user: AccountUser = {
  id: 'u1', email: 'ada@example.com', nickname: 'Ada', date_of_birth: '1995-05-10', verified: true, sync_allowed: true, created_at: 1,
};
const json = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const tokenOf = (init: any) => init?.headers?.Authorization;

/** A server that accepts one access token and one refresh token, and changes both on renewal. */
function server(state = { access: 'new-0', refresh: 'r1', renewals: 0 }) {
  const mock = vi.fn(async (url: any, init: any) => {
    if (String(url).endsWith('/v1/auth/refresh')) {
      if (JSON.parse(init.body).refresh_token !== state.refresh) return json(401);
      state.renewals += 1;
      state.access = `new-${state.renewals}`;
      state.refresh = `r${state.renewals + 1}`;
      return json(200, { status: 'authenticated', access_token: state.access, refresh_token: state.refresh, user });
    }
    return tokenOf(init) === `Bearer ${state.access}` ? json(200, { ok: true }) : json(401);
  });
  vi.stubGlobal('fetch', mock);
  return { mock, state };
}

describe('staying signed in', () => {
  let events: SessionEvent[];
  let stop: () => void;

  beforeEach(async () => {
    await AsyncStorage.clear();
    await saveStoredAuth({ userId: 'u1', accessToken: 'old', refreshToken: 'r1', syncAllowed: true, user });
    events = [];
    stop = onSessionEvent((e) => events.push(e));
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
  });

  it('renews an ended access token, sends the call again and keeps the new tokens', async () => {
    const { mock } = server();
    const res = await authFetch('http://x/v1/photos', 'old', { method: 'DELETE' });
    expect(res.status).toBe(200);
    expect(mock.mock.calls.at(-1)![1]).toMatchObject({ method: 'DELETE', headers: { Authorization: 'Bearer new-1' } });
    expect(await getStoredAuth()).toMatchObject({ accessToken: 'new-1', refreshToken: 'r2' });
    expect(events.map((e) => e.type)).toEqual(['renewed']);
  });

  it('renews only once when several calls fail together', async () => {
    const { state } = server();
    const all = await Promise.all(['a', 'b', 'c'].map((p) => authFetch(`http://x/${p}`, 'old')));
    expect(all.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(state.renewals).toBe(1);
  });

  it('uses the already renewed token when a screen still holds the old one', async () => {
    const { state } = server();
    await authFetch('http://x/a', 'old');
    expect((await authFetch('http://x/b', 'old')).status).toBe(200);
    expect(state.renewals).toBe(1);
  });

  it('ends the sign-in when the server refuses the renewal', async () => {
    server({ access: 'other', refresh: 'cancelled', renewals: 0 });
    expect((await authFetch('http://x/a', 'old')).status).toBe(401);
    expect(events).toEqual([{ type: 'ended' }]);
  });

  it('ends a sign-in from before renewal existed without asking the server', async () => {
    await saveStoredAuth({ userId: 'u1', accessToken: 'old', syncAllowed: true, user });
    const { mock } = server();
    await authFetch('http://x/a', 'old');
    expect(events).toEqual([{ type: 'ended' }]);
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['offline', () => { throw new TypeError('Network request failed'); }],
    ['a server error', () => json(500)],
    ['too many tries', () => json(429)],
  ])('stays signed in when the renewal meets %s', async (_name, answer) => {
    vi.stubGlobal('fetch', vi.fn(async (url: any) => (String(url).endsWith('/refresh') ? answer() : json(401))));
    expect((await authFetch('http://x/a', 'old')).status).toBe(401);
    expect(events).toEqual([]);
    expect((await getStoredAuth())?.refreshToken).toBe('r1');
  });

  it('does not sign back in when the person signed out during the renewal', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: any) => {
      if (!String(url).endsWith('/refresh')) return json(401);
      await clearStoredAuth();
      return json(200, { access_token: 'new-1', refresh_token: 'r2', user });
    }));
    await authFetch('http://x/a', 'old');
    expect(await getStoredAuth()).toBeNull();
    expect(events).toEqual([]);
  });
});

describe('syncing after a teen turns 18', () => {
  const blocked = { date_of_birth: '1995-05-10', teen_consent: { given: false, sync_allowed: false } };
  const syncAllowed = async () => (await getData<any>(STORAGE_KEYS.USER_ANSWERS)).teen_consent.sync_allowed;

  beforeEach(async () => {
    await AsyncStorage.clear();
    await saveData(STORAGE_KEYS.USER_ANSWERS, blocked);
  });

  it('clears the old block for an adult the server allows', async () => {
    expect(await unlockSyncForAdult(user)).toBe(true);
    expect(await syncAllowed()).toBe(true);
    expect(await unlockSyncForAdult(user)).toBe(false);
  });

  it('keeps it for a teen, a server no, or another person on a shared phone', async () => {
    const teenDob = `${new Date().getFullYear() - 15}-01-01`;
    expect(await unlockSyncForAdult({ ...user, sync_allowed: false })).toBe(false);
    expect(await unlockSyncForAdult({ ...user, date_of_birth: '1990-01-01' })).toBe(false);
    await saveData(STORAGE_KEYS.USER_ANSWERS, { ...blocked, date_of_birth: teenDob });
    expect(await unlockSyncForAdult({ ...user, date_of_birth: teenDob })).toBe(false);
    expect(await syncAllowed()).toBe(false);
  });
});
