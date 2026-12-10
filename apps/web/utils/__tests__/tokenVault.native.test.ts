// The phone version of the sign-in store (iPhone Keychain / Android Keystore through expo-secure-store).
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { plain, vault, secure } = vi.hoisted(() => {
  const plain = new Map<string, string>();
  const vault = new Map<string, string>();
  const secure = {
    AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
    failNextSet: false,
    getItemAsync: async (key: string) => vault.get(key) ?? null,
    setItemAsync: async (key: string, value: string, _options?: unknown) => {
      if (secure.failNextSet) {
        secure.failNextSet = false;
        throw new Error('Keychain unavailable');
      }
      vault.set(key, value);
    },
    deleteItemAsync: async (key: string) => {
      vault.delete(key);
    },
  };
  return { plain, vault, secure };
});

vi.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: secure.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  getItemAsync: vi.fn((k: string) => secure.getItemAsync(k)),
  setItemAsync: vi.fn((k: string, v: string, o?: unknown) => secure.setItemAsync(k, v, o)),
  deleteItemAsync: vi.fn((k: string) => secure.deleteItemAsync(k)),
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (k: string) => plain.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      plain.set(k, v);
    }),
    removeItem: vi.fn(async (k: string) => {
      plain.delete(k);
    }),
  },
}));

import * as SecureStore from 'expo-secure-store';
import { deleteAuthRecord, readAuthRecord, writeAuthRecord } from '../tokenVault.native';

const OLD_KEY = '@workout_app_auth';
const session = { userId: 'u1', accessToken: 'jwt-secret', syncAllowed: true };

describe('tokenVault.native', () => {
  beforeEach(() => {
    plain.clear();
    vault.clear();
    secure.failNextSet = false;
    vi.clearAllMocks();
  });

  it('keeps the sign-in in the Keychain only, for this phone only', async () => {
    await writeAuthRecord(session);
    expect(await readAuthRecord()).toEqual(session);
    expect([...vault.values()].join()).toContain('jwt-secret');
    expect([...plain.values()].join()).not.toContain('jwt-secret');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'workout_app_auth',
      JSON.stringify(session),
      { keychainAccessible: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY' },
    );
  });

  it('moves a sign-in saved by an older app version out of plain storage', async () => {
    plain.set(OLD_KEY, JSON.stringify(session));
    expect(await readAuthRecord()).toEqual(session);
    expect(plain.has(OLD_KEY)).toBe(false);
    expect(JSON.parse(vault.get('workout_app_auth')!)).toEqual(session);
    expect(await readAuthRecord()).toEqual(session); // still signed in next time
  });

  it('keeps the old copy if the Keychain refuses it, and tries again next time', async () => {
    plain.set(OLD_KEY, JSON.stringify(session));
    secure.failNextSet = true;
    expect(await readAuthRecord()).toEqual(session);
    expect(plain.has(OLD_KEY)).toBe(true);
    expect(await readAuthRecord()).toEqual(session);
    expect(plain.has(OLD_KEY)).toBe(false);
  });

  it('signs out when the app was deleted and installed again', async () => {
    await writeAuthRecord(session);
    plain.clear(); // deleting the app wipes app storage; the iPhone keeps Keychain items
    expect(await readAuthRecord()).toBeNull();
    expect(vault.size).toBe(0);
  });

  it('drops a damaged entry', async () => {
    await writeAuthRecord(session);
    vault.set('workout_app_auth', '{not json');
    expect(await readAuthRecord()).toBeNull();
    expect(vault.size).toBe(0);
  });

  it('signing out removes every copy', async () => {
    await writeAuthRecord(session);
    plain.set(OLD_KEY, JSON.stringify(session));
    await deleteAuthRecord();
    expect(vault.size).toBe(0);
    expect(plain.size).toBe(0);
    expect(await readAuthRecord()).toBeNull();
  });
});
