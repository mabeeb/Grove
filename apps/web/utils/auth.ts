import { API_BASE_URL } from './planEngine';
import { getData, removeData, saveData, STORAGE_KEYS } from './storage';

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

export function validatePassword(password: string): string | null {
  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  return null;
}

export function normalizeVerificationCode(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, 6);
}

async function parseErrorResponse(response: Response, fallbackMessage: string): Promise<AuthApiError> {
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
    throw await parseErrorResponse(response, 'Email or password is incorrect, or your email is not verified yet.');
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

export async function getStoredAuth(): Promise<StoredAuthSession | null> {
  const saved = await getData<StoredAuthSession>(STORAGE_KEYS.AUTH).catch(() => null);
  if (!saved || typeof saved.accessToken !== 'string' || !saved.accessToken) return null;
  return {
    userId: saved.userId,
    accessToken: saved.accessToken,
    syncAllowed: saved.syncAllowed !== false,
    user: saved.user ?? null,
  };
}

export async function saveStoredAuth(session: StoredAuthSession): Promise<void> {
  await saveData(STORAGE_KEYS.AUTH, session);
}

export async function clearStoredAuth(): Promise<void> {
  await removeData(STORAGE_KEYS.AUTH);
}
