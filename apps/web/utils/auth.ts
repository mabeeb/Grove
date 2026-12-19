import { API_BASE_URL } from './planEngine';
import { deleteAuthRecord, readAuthRecord, writeAuthRecord } from './tokenVault';
import { tellClosedAccount } from './appeal';
import { tellPerson } from './noteToPerson';

export interface AccountUser {
  id: string;
  email: string;
  nickname: string;
  date_of_birth: string;
  verified: boolean;
  sync_allowed?: boolean;
  /** The confirmed backup email, or null; missing from older servers. */
  backup_email?: string | null;
  /** False for an account made with Google; missing from older servers. */
  has_password?: boolean;
  created_at: number;
}

export interface StoredAuthSession {
  userId: string;
  accessToken: string;
  /** Renews the 7-day access token without asking for the password; missing from older sign-ins. */
  refreshToken?: string | null;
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
  refresh_token?: string;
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
      if (detail.appeal) tellClosedAccount(detail.appeal);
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

/** Signing in stops a deletion that was waiting, so the person is told. */
async function signedIn(response: Response) {
  const body = await response.json();
  if (body?.deletion_cancelled) tellPerson("Welcome back! We've stopped the deletion. Your account and everything in it is still here.");
  return body;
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
  return signedIn(response);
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
  return signedIn(response);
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
  return signedIn(response);
}

export async function fetchCurrentAccount(accessToken: string): Promise<AccountUser> {
  const response = await authFetch(`${API_BASE_URL}/v1/auth/me`, accessToken, { method: 'GET' });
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
    refreshToken: typeof saved.refreshToken === 'string' && saved.refreshToken ? saved.refreshToken : null,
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

// ------------------------------------------------------------ staying signed in

/** "renewed": new tokens are saved. "ended": the server no longer accepts this sign-in. */
export type SessionEvent = { type: 'renewed'; session: StoredAuthSession } | { type: 'ended' };
type SessionListener = (event: SessionEvent) => void;
const sessionListeners = new Set<SessionListener>();

export function onSessionEvent(listener: SessionListener): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

function tellSession(event: SessionEvent): void {
  sessionListeners.forEach((listener) => listener(event));
}

type RenewResult = { status: 'renewed'; accessToken: string } | { status: 'ended' } | { status: 'unavailable' };
let renewing: Promise<RenewResult> | null = null;

async function renewOnce(): Promise<RenewResult> {
  const before = await getStoredAuth();
  if (!before) return { status: 'unavailable' }; // signed out meanwhile
  if (!before.refreshToken) {
    tellSession({ type: 'ended' });
    return { status: 'ended' };
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: before.refreshToken }),
    });
  } catch {
    return { status: 'unavailable' }; // offline: stay signed in and try again later
  }
  const body: AuthSessionResult | null = response.ok ? await response.json().catch(() => null) : null;
  const now = await getStoredAuth();
  if (!now) return { status: 'unavailable' }; // signed out while this was on its way: don't sign back in
  if (now.refreshToken !== before.refreshToken) {
    // Another browser tab, or a new sign-in, got there first: use its tokens.
    return { status: 'renewed', accessToken: now.accessToken };
  }
  if (response.status === 401) {
    tellSession({ type: 'ended' });
    return { status: 'ended' };
  }
  if (!body?.access_token || !body.refresh_token) return { status: 'unavailable' };
  const session: StoredAuthSession = {
    ...now,
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    user: body.user ?? now.user,
  };
  await saveStoredAuth(session);
  tellSession({ type: 'renewed', session });
  return { status: 'renewed', accessToken: session.accessToken };
}

/** One renewal at a time: each refresh token works once, so calls that fail together share it. */
function renewSession(): Promise<RenewResult> {
  if (!renewing) {
    renewing = renewOnce().finally(() => {
      renewing = null;
    });
  }
  return renewing;
}

/**
 * `fetch` for a signed-in call. When the server says the access token has ended (401), it renews it
 * and sends the call once more. Without a connection the 401 comes back and the person stays signed in;
 * only the server refusing the renewal ends the sign-in.
 */
export async function authFetch(url: string, accessToken: string, init: RequestInit = {}): Promise<Response> {
  const send = (token: string) =>
    fetch(url, { ...init, headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` } });
  const first = await send(accessToken);
  if (first.status !== 401) return first;
  const stored = await getStoredAuth();
  if (!stored) return first;
  if (stored.accessToken !== accessToken) {
    // This screen still held an older token; it may already have been renewed.
    const second = await send(stored.accessToken);
    if (second.status !== 401) return second;
  }
  const renewed = await renewSession();
  return renewed.status === 'renewed' ? send(renewed.accessToken) : first;
}

/** Sign out here: the server also cancels this device's renewal. Works offline (the phone forgets it). */
export async function endSessionOnServer(refreshToken: string | null | undefined, pushToken?: string | null): Promise<void> {
  if (!refreshToken && !pushToken) return;
  try {
    await fetch(`${API_BASE_URL}/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken, push_token: pushToken }),
    });
  } catch {
    // Offline: the tokens are deleted from this device either way.
  }
}

export async function signOutAllDevices(accessToken: string): Promise<void> {
  const response = await authFetch(`${API_BASE_URL}/v1/auth/logout-all`, accessToken, { method: 'POST' });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not sign out on all devices. Please try again.');
  }
}

// ------------------------------------------------------------ backup email and recovery

/** Being signed in isn't enough to add a backup email: the password, or a Google account's code. */
export type OwnerProof = { password: string } | { confirm_code: string };

/** A signed-in POST that answers with JSON, or throws the server's own words. */
export async function accountCall<T>(path: string, accessToken: string, body: object, problem: string): Promise<T> {
  const response = await authFetch(`${API_BASE_URL}${path}`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw await parseErrorResponse(response, problem);
  return response.json();
}

/** How many phones and browsers are signed in. */
export async function countDevices(accessToken: string): Promise<number | null> {
  const response = await authFetch(`${API_BASE_URL}/v1/auth/devices`, accessToken).catch(() => null);
  return response?.ok ? ((await response.json()).devices as unknown[]).length : null;
}

/** New tokens for the same person (after a changed password). */
export async function replaceSession(result: AuthSessionResult): Promise<void> {
  const now = await getStoredAuth();
  if (!now || now.userId !== result.user.id) return;
  const session: StoredAuthSession = { ...now, accessToken: result.access_token, refreshToken: result.refresh_token ?? null, user: result.user };
  await saveStoredAuth(session);
  tellSession({ type: 'renewed', session });
}

/** For a Google account, which has no password: sends the code that allows it to the main email. */
export async function requestBackupConfirmCode(accessToken: string): Promise<ResendCodeResult> {
  const response = await authFetch(`${API_BASE_URL}/v1/auth/backup-email/confirm-code`, accessToken, { method: 'POST' });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not send a new verification code.');
  }
  return response.json();
}

/** Without a proof it only re-sends the code to the address that was just allowed. */
export async function requestBackupEmail(
  accessToken: string,
  backupEmail: string,
  proof?: OwnerProof,
): Promise<ResendCodeResult> {
  const response = await authFetch(`${API_BASE_URL}/v1/auth/backup-email`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ backup_email: backupEmail.trim().toLowerCase(), ...proof }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not send a new verification code.');
  }
  return response.json();
}

export async function verifyBackupEmail(accessToken: string, code: string): Promise<AccountUser> {
  const response = await authFetch(`${API_BASE_URL}/v1/auth/backup-email/verify`, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: normalizeVerificationCode(code) }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'That verification code is invalid or expired.');
  }
  return (await response.json()).user as AccountUser;
}

/** The same answer for every email, like "Forgot password?": it never shows whether an account exists. */
export interface BackupRecoveryResult {
  status: 'code_sent_if_backup';
  message: string;
  dev_code?: string;
}

export async function requestBackupRecovery(accountEmail: string): Promise<BackupRecoveryResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/backup-recovery/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account_email: accountEmail.trim().toLowerCase() }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not send a reset code.');
  }
  return response.json();
}

export async function completeBackupRecovery(input: {
  accountEmail: string;
  code: string;
  newPassword: string;
  switchToBackupEmail: boolean;
}): Promise<AuthSessionResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/backup-recovery/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      account_email: input.accountEmail.trim().toLowerCase(),
      code: normalizeVerificationCode(input.code),
      new_password: input.newPassword,
      switch_to_backup_email: input.switchToBackupEmail,
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'That verification code is invalid or expired.');
  }
  return signedIn(response);
}

/** "No backup email?": a request that a person on the team checks. Returns the server's confirmation. */
export async function sendRecoveryRequest(input: {
  oldEmail: string;
  newEmail: string;
  nickname: string;
  details: string;
}): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/recovery-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      old_email: input.oldEmail.trim().toLowerCase(),
      new_email: input.newEmail.trim().toLowerCase(),
      nickname: input.nickname.trim(),
      details: input.details.trim(),
    }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not send your request. Please try again.');
  }
  return (await response.json()).message as string;
}


export type GoogleSignInResult =
  | {
      status: 'authenticated';
      access_token: string;
      refresh_token?: string;
      token_type: string;
      expires_in: number;
      user: AccountUser;
    }
  | {
      status: 'details_needed';
      email: string;
      suggested_nickname?: string;
      suggested_dob?: string | null;
      signup_token: string;
    };

export async function signInWithGoogle(idToken: string, nonce: string): Promise<GoogleSignInResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: idToken, nonce }),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Google sign-in could not be completed.');
  }
  return signedIn(response);
}

export async function completeGoogleSignUp(payload: {
  signup_token: string;
  nickname: string;
  date_of_birth: string;
  teen_consent?: RegisterTeenConsent;
}): Promise<AuthSessionResult> {
  const response = await fetch(`${API_BASE_URL}/v1/auth/google/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw await parseErrorResponse(response, 'Could not complete Google sign-up.');
  }
  return signedIn(response);
}
