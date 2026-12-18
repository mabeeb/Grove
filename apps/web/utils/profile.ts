// Me > Your profile: picture, nickname, bio, where someone lives, height and weight. It's all on the server;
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
  bio: string | null;
  /** Only ever for the person: no staff page or other member gets these two. */
  height_cm: number | null;
  weight_kg: number | null;
  /** Other members may see the picture and bio. */
  shown: boolean;
  /** A moderator took it away. */
  photo_removed: boolean;
  bio_removed: boolean;
  /** Bio, height, weight and being seen are for 18 and over. */
  adult: boolean;
  /** False for a teen whose guardian hasn't agreed: only the nickname can be saved. */
  can_save: boolean;
}

export type ProfileForm = Pick<Profile, 'nickname' | 'country' | 'state' | 'bio' | 'height_cm' | 'weight_kg' | 'shown'>;

/** "70,5 kg" is 70.5; null when empty, NaN when it isn't a number. */
export function readNumber(text: string): number | null {
  const clean = text.replace(',', '.').replace(/\s*(kg|cm)\s*$/i, '').trim();
  return clean === '' ? null : /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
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

/** A picture as something <Image> can show, or null when it can't be fetched. */
export async function fetchPicture(path: string, token: string): Promise<string | null> {
  const bytes = await call(path, token, { method: 'GET' }).then((r) => r.arrayBuffer()).catch(() => null);
  return bytes ? `data:image/jpeg;base64,${bytesToBase64(new Uint8Array(bytes))}` : null;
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
    picture = await fetchPicture('/v1/profile/photo', token);
  }
  current = { owner, profile, picture };
  tell();
  return profile;
}

export const loadProfile = async (owner: string, token: string) =>
  keep(owner, token, await (await call('/v1/profile', token, { method: 'GET' })).json());
export const saveProfile = async (owner: string, token: string, body: ProfileForm) =>
  keep(owner, token, await (await call('/v1/profile', token, { method: 'PUT', body })).json());
export const savePicture = async (owner: string, token: string, image: string) =>
  keep(owner, token, await (await call('/v1/profile/photo', token, { method: 'PUT', body: { image } })).json());
export const removePicture = async (owner: string, token: string) =>
  keep(owner, token, await (await call('/v1/profile/photo', token, { method: 'DELETE' })).json());

/** The answer to the leaderboard's one-time question. */
export const showToMembers = (token: string, shown: boolean) => call('/v1/profile/shown', token, { method: 'PUT', body: { shown } });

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
