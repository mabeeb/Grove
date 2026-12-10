import { API_BASE_URL } from './planEngine';
import { deleteAuthRecord, readAuthRecord, writeAuthRecord } from './tokenVault';

export interface AccountUser {
  id: string;
  email: string;
  nickname: string;
  date_of_birth: string;
  verified: boolean;
  sync_allowed?: boolean;
  created_at: number;
}

export interface StoredAuthSession {
  userId: string;
  accessToken: string;
  syncAllowed: boolean;
  user?: AccountUser | null;
}

export interface RegisterTeenConsent {
  given: boolean;
  guardian_name?: string;
  guardian_email?: string;
  consent_date?: string;
  sync_allowed: boolean;
}

export interface RegisterAccountInput {
  email: string;
  password: string;
  nickname: string;
  date_of_birth: string;
  teen_consent?: RegisterTeenConsent | null;
}

export interface RegisterAccountResult {
  status: 'verification_required';
  user: AccountUser;
  dev_code?: string;
}

export interface AuthSessionResult {
  status: 'authenticated';
  access_token: string;
  token_type: string;
  expires_in: number;
  user: AccountUser;
}

export interface ResendCodeResult {
  status: 'code_sent';
  dev_code?: string;
}

export class AuthApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number = 400) {
    super(message);
    this.name = 'AuthApiError';
    this.code = code;
    this.status = status;
  }
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const PASSWORD_MIN_LENGTH = 8;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test((email || '').trim().toLowerCase());
}

// The server keeps passwords with bcrypt, which reads only the first 72 bytes (accounts.py,
// PASSWORD_MAX_BYTES). Most letters are 1 byte; letters outside plain English take 2 to 4.
export const PASSWORD_MAX_BYTES = 72;

export function utf8Length(text: string): number {
  let bytes = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    bytes += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
  }
  return bytes;
}

export function validatePassword(password: string): string | null {
  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (utf8Length(password) > PASSWORD_MAX_BYTES) {
    // Draft wording (10 Dec 2026), the same as the server's; waiting for the owner's OK.
    return 'Password must be 72 characters or fewer.';
  }
  return null;
}

export function normalizeVerificationCode(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, 6);
}

// The server's own per-device limit (slowapi) answers 429 without a message of ours.
const TOO_MANY_TRIES_MESSAGE = 'Too many tries. Please wait a minute and try again.';

async function parseErrorResponse(response: Response, fallbackMessage: string): Promise<AuthApiError> {
  if (response.status === 429) fallbackMessage = TOO_MANY_TRIES_MESSAGE;
  try {
    const body = await response.json();
    const detail = body?.detail;
    if (detail && typeof detail === 'object') {
      const code = typeof detail.code === 'string' ? detail.code : `http_${response.status}`;
      const message = typeof detail.message === 'string' ? detail.message : fallbackMessage;
      return new AuthApiError(code, message, response.status);
    }
    if (typeof detail === 'string' && detail.trim()) {
      return new AuthApiError(`http_${response.status}`, detail.trim(), response.status);
    }
  } catch {
    // Ignore non-JSON bodies
  }
  return new AuthApiError(`http_${response.status}`, fallbackMessage, response.status);
}

export async function registerAccount(input: RegisterAccountInput): Promise<RegisterAccountResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      nickname: input.nickname.trim(),
      date_of_birth: input.date_of_birth,
      ...(input.teen_consent ? { teen_consent: input.teen_consent } : {}),
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not create your account. Please check your details and try again.');
  }
  return response.json();
}

export async function verifyAccountEmail(email: string, code: string): Promise<AuthSessionResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/verify-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      code: normalizeVerificationCode(code),
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'That verification code is invalid or expired.');
  }
  return response.json();
}

export async function resendVerificationCode(email: string): Promise<ResendCodeResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/resend-code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not send a new verification code.');
  }
  return response.json();
}

export async function loginAccount(email: string, password: string): Promise<AuthSessionResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Email or password is incorrect.');
  }
  return response.json();
}

export async function fetchCurrentAccount(accessToken: string): Promise<AccountUser> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Your session has expired. Please sign in again.');
  }
  const body = await response.json();
  return body.user as AccountUser;
}

// The sign-in lives in the phone's Keychain (tokenVault.native.ts) or the browser's storage
// (tokenVault.ts). Everything that needs the token reads it through getStoredAuth.
export async function getStoredAuth(): Promise<StoredAuthSession | null> {
  const saved = await readAuthRecord<StoredAuthSession>().catch(() => null);
  if (!saved || typeof saved.accessToken !== 'string' || !saved.accessToken) return null;
  return {
    userId: saved.userId,
    accessToken: saved.accessToken,
    syncAllowed: saved.syncAllowed !== false,
    user: saved.user ?? null,
  };
}

export async function saveStoredAuth(session: StoredAuthSession): Promise<void> {
  await writeAuthRecord(session);
}

export async function clearStoredAuth(): Promise<void> {
  await deleteAuthRecord();
}
