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
  /** False when the server couldn't email the code (10 Dec 2026); missing from older servers. */
  email_sent?: boolean;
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
  email_sent?: boolean;
}

/** The same answer for every email, so nobody can tell whether an account exists (spec 5.1). */
export interface ForgotPasswordResult {
  status: 'code_sent_if_account';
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

// The password rule for new passwords (owner, 10 Dec 2026): at least 8 characters, with at least one
// letter, one number and one symbol "like - . |" (anything that isn't a letter, a number or a space).
// There's no maximum. The server checks the same way (accounts.py, password_meets_rule). Signing in
// doesn't check it, so passwords made before the rule still work.
export const PASSWORD_RULE_MESSAGE =
  'Password must be at least 8 characters, with a letter, a number and a symbol (like - . |).';

export function passwordMeetsRule(password: string): boolean {
  const pw = password || '';
  return (
    [...pw].length >= PASSWORD_MIN_LENGTH &&
    /\p{L}/u.test(pw) &&
    /\p{Nd}/u.test(pw) &&
    /[^\p{L}\p{Nd}\s]/u.test(pw)
  );
}

export function validatePassword(password: string): string | null {
  // Draft wording (10 Dec 2026), the same as the server's; waiting for the owner's OK.
  return passwordMeetsRule(password) ? null : PASSWORD_RULE_MESSAGE;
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

/** "Forgot password?": asks the server to email a 6-digit reset code (if the email has an account). */
export async function requestPasswordReset(email: string): Promise<ForgotPasswordResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not send a reset code.');
  }
  return response.json();
}

/**
 * Sets a new password with the reset code. The server signs the account out on every other phone
 * and browser, and signs in here (the answer is a normal sign-in).
 */
export async function resetPassword(email: string, code: string, newPassword: string): Promise<AuthSessionResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      code: normalizeVerificationCode(code),
      new_password: newPassword,
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'That verification code is invalid or expired.');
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
