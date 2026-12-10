import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AuthApiError,
  clearStoredAuth,
  fetchCurrentAccount,
  getStoredAuth,
  isValidEmail,
  loginAccount,
  normalizeVerificationCode,
  registerAccount,
  resendVerificationCode,
  saveStoredAuth,
  validatePassword,
  verifyAccountEmail,
} from '../auth';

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

describe('auth helpers', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('validates email, password and 6-digit codes', () => {
    expect(isValidEmail('ada@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(validatePassword('short')).toContain('8');
    expect(validatePassword('Strong-Pass123')).toBeNull();
    expect(validatePassword('StrongPass123')).toContain('a symbol');
    expect(normalizeVerificationCode('12-34 5678')).toBe('123456');
  });

  it('registers, verifies, resends and signs in against /v1/auth/*', async () => {
    const sampleUser = {
      id: 'user_abc123',
      email: 'ada@example.com',
      nickname: 'Ada',
      date_of_birth: '1996-03-15',
      verified: false,
      created_at: 1733130000,
    };

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(200, { status: 'verification_required', user: sampleUser, dev_code: '654321' }))
      .mockResolvedValueOnce(jsonResponse(200, { status: 'code_sent', dev_code: '112233' }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          status: 'authenticated',
          access_token: 'jwt-token-1',
          token_type: 'bearer',
          expires_in: 604800,
          user: { ...sampleUser, verified: true },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse(200, {
          status: 'authenticated',
          access_token: 'jwt-token-2',
          token_type: 'bearer',
          expires_in: 604800,
          user: { ...sampleUser, verified: true },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { user: { ...sampleUser, verified: true } }));

    const reg = await registerAccount({
      email: 'ADA@example.com ',
      password: 'StrongPass123',
      nickname: 'Ada',
      date_of_birth: '1996-03-15',
    });
    expect(reg.status).toBe('verification_required');
    expect(reg.dev_code).toBe('654321');

    const resent = await resendVerificationCode('ada@example.com');
    expect(resent.dev_code).toBe('112233');

    const verified = await verifyAccountEmail('ada@example.com', '11 22 33');
    expect(verified.access_token).toBe('jwt-token-1');
    expect(verified.user.verified).toBe(true);

    const logged = await loginAccount('ada@example.com', 'StrongPass123');
    expect(logged.access_token).toBe('jwt-token-2');

    const me = await fetchCurrentAccount('jwt-token-2');
    expect(me.id).toBe('user_abc123');
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('surfaces structured API error codes and messages', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse(403, {
        detail: {
          code: 'too_young',
          message: "This app is for ages 13 and over. We can't make an account for anyone under 13.",
        },
      }),
    );

    await expect(
      registerAccount({
        email: 'kid@example.com',
        password: 'StrongPass123',
        nickname: 'Kid',
        date_of_birth: '2018-01-01',
      }),
    ).rejects.toMatchObject({
      code: 'too_young',
      status: 403,
    });
  });

  it('gives clear sign-in messages for wrong details and too many tries', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('', { status: 401 }))
      .mockResolvedValueOnce(
        jsonResponse(429, {
          detail: {
            code: 'too_many_attempts',
            message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
          },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(429, { error: 'Rate limit exceeded: 15 per 1 minute' }));

    await expect(loginAccount('ada@example.com', 'Wrong')).rejects.toMatchObject({
      code: 'http_401',
      message: 'Email or password is incorrect.',
    });
    await expect(loginAccount('ada@example.com', 'Wrong')).rejects.toMatchObject({
      code: 'too_many_attempts',
      status: 429,
      message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
    });
    await expect(loginAccount('ada@example.com', 'Wrong')).rejects.toMatchObject({
      code: 'http_429',
      message: 'Too many tries. Please wait a minute and try again.',
    });
  });

  it('persists and clears stored auth sessions', async () => {
    expect(await getStoredAuth()).toBeNull();
    await saveStoredAuth({
      userId: 'u1',
      accessToken: 'tok1',
      syncAllowed: true,
      user: {
        id: 'u1',
        email: 'ada@example.com',
        nickname: 'Ada',
        date_of_birth: '1996-03-15',
        verified: true,
        created_at: 1733130000,
      },
    });
    const loaded = await getStoredAuth();
    expect(loaded?.userId).toBe('u1');
    expect(loaded?.user?.email).toBe('ada@example.com');

    await clearStoredAuth();
    expect(await getStoredAuth()).toBeNull();
  });

  it('sends teen_consent on registration and preserves sync_allowed', async () => {
    const teenUser = {
      id: 'user_teen1',
      email: 'teen@example.com',
      nickname: 'Timi',
      date_of_birth: '2011-06-15',
      verified: false,
      sync_allowed: false,
      created_at: 1733130000,
    };
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(200, { status: 'verification_required', user: teenUser, dev_code: '223344' }));

    const res = await registerAccount({
      email: 'teen@example.com',
      password: 'StrongPass123',
      nickname: 'Timi',
      date_of_birth: '2011-06-15',
      teen_consent: { given: false, sync_allowed: false },
    });
    expect(res.user.sync_allowed).toBe(false);
    const sentBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sentBody.teen_consent).toEqual({ given: false, sync_allowed: false });
  });
});
