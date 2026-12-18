// Me > Your profile: nickname, where someone lives and a picture. Everything is kept on the server;
// the picture stays in memory here, so signing out leaves nothing of it on the phone.
import { useEffect, useState, useSyncExternalStore } from 'react';
import STATES from '../data/nigeriaStates.json';
import { authFetch, AuthApiError } from './auth';
import { plain } from './leaderboard';
import { bytesToBase64 } from './photos';
import { API_BASE_URL } from './planEngine';

export interface Profile {
  nickname: string;
  date_of_birth: string;
  joined: number;
  country: string | null;
  state: string | null;
  /** Changes with every new picture; null without one. */
  photo: number | null;
  can_have_photo: boolean;
  can_save_place: boolean;
}

export const NIGERIA = 'NG';

/** States with a word starting with what was typed ("ib" finds Akwa Ibom). */
export function findStates(text: string, limit = 6): string[] {
  const wanted = plain(text);
  if (!wanted) return [];
  const starts = STATES.filter((s) => plain(s).startsWith(wanted));
  return [...starts, ...STATES.filter((s) => !starts.includes(s) && plain(s).replace('(', ' ').includes(` ${wanted}`))].slice(0, limit);
}

async function call(path: string, token: string, init: { method: string; body?: object }): Promise<any> {
  const res = await authFetch(`${API_BASE_URL}${path}`, token, {
    method: init.method,
    headers: { 'Content-Type': 'application/json' },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  }).catch(() => { throw new Error("Can't reach Grove right now. Please check your connection and try again."); });
  if (!res.ok) {
    const detail = (await res.json().catch(() => null))?.detail;
    throw new AuthApiError(detail?.code || 'error', detail?.message || 'That did not work. Please try again.', res.status);
  }
  return res;
}

// --- one copy for Today, Me and the profile page
let current: { owner: string; profile: Profile; picture: string | null } | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

async function keep(owner: string, token: string, profile: Profile): Promise<Profile> {
  const before = current?.owner === owner ? current : null;
  let picture = profile.photo !== null && before?.profile.photo === profile.photo ? before.picture : null;
  if (profile.photo !== null && !picture) {
    const bytes = await call('/v1/profile/photo', token, { method: 'GET' }).then((r) => r.arrayBuffer()).catch(() => null);
    picture = bytes ? `data:image/jpeg;base64,${bytesToBase64(new Uint8Array(bytes))}` : null;
  }
  current = { owner, profile, picture };
  tell();
  return profile;
}

export const loadProfile = async (owner: string, token: string) =>
  keep(owner, token, await (await call('/v1/profile', token, { method: 'GET' })).json());
export const saveProfile = async (owner: string, token: string, body: Pick<Profile, 'nickname' | 'country' | 'state'>) =>
  keep(owner, token, await (await call('/v1/profile', token, { method: 'PUT', body })).json());
export const savePicture = async (owner: string, token: string, image: string) =>
  keep(owner, token, await (await call('/v1/profile/photo', token, { method: 'PUT', body: { image } })).json());
export const removePicture = async (owner: string, token: string) =>
  keep(owner, token, await (await call('/v1/profile/photo', token, { method: 'DELETE' })).json());

/** The signed-in person's own profile. Someone else's, from before signing out, is never shown. */
export function useProfile(owner: string | null | undefined, token: string | null | undefined) {
  const saved = useSyncExternalStore(subscribe, () => current, () => current);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!owner || !token) {
      current = null; // signed out
      return;
    }
    let active = true;
    setError(null);
    loadProfile(owner, token).catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [owner, token, tries]);
  const mine = owner && saved?.owner === owner ? saved : null;
  return { profile: mine?.profile ?? null, picture: mine?.picture ?? null, error, tryAgain: () => setTries((n) => n + 1) };
}
