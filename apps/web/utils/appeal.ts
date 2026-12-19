// An account Grove closed (server: apps/api/appeals.py). Signing in to it answers with a short-lived key that
// opens the appeal and nothing else. It is kept in memory only.
import { API_BASE_URL } from './planEngine';

export type ClosedReason = 'under_13' | 'rules' | 'fake';
export interface ClosedAccount {
  token: string;
  reason: ClosedReason;
  /** When everything is erased, in seconds. */
  delete_at: number;
  /** Adults send a selfie. Grove doesn't collect pictures of children's faces. */
  selfie: boolean;
  status: 'open' | 'refused' | null;
}

export const APPEAL_LEAST = 10;
export const APPEAL_MOST = 500;

let listener: ((closed: ClosedAccount) => void) | null = null;

/** The signed-out pages listen, so any way of signing in leads to the appeal page. */
export function onClosedAccount(next: (closed: ClosedAccount) => void): () => void {
  listener = next;
  return () => { if (listener === next) listener = null; };
}

const REASONS: ClosedReason[] = ['under_13', 'rules', 'fake'];

/** Passes on what the server said about a closed account, if it makes sense. */
export function readClosedAccount(raw: unknown): ClosedAccount | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.token !== 'string' || !REASONS.includes(r.reason as ClosedReason) || typeof r.delete_at !== 'number') return null;
  return { token: r.token, reason: r.reason as ClosedReason, delete_at: r.delete_at, selfie: r.selfie !== false, status: r.status === 'open' || r.status === 'refused' ? r.status : null };
}

export function tellClosedAccount(raw: unknown): void {
  const closed = readClosedAccount(raw);
  if (closed) listener?.(closed);
}

export async function sendAppeal(closed: ClosedAccount, text: string, selfie: string | null): Promise<ClosedAccount> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/v1/appeal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${closed.token}` },
      body: JSON.stringify({ text: text.trim(), selfie: closed.selfie ? selfie : null }),
    });
  } catch {
    throw new Error("We couldn't send it. Check your internet and try again.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.detail?.message === 'string' ? body.detail.message : response.status === 429 ? 'Too many tries. Please wait a while and try again.' : "We couldn't send it. Please try again.");
  return { ...closed, status: 'open' };
}
