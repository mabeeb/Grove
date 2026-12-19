// What the Super admin sets on the admin site (Settings): points values, switches, the oldest version
// that still works and a message for everyone. GET /v1/app/config, no sign-in needed. The last answer
// is kept on the phone, so it works offline; until there is one, the approved values count.
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import appJson from '../app.json';
import { API_BASE_URL } from './planEngine';
import { PointsRules, setPointsVersions } from './points';
import { getData, saveData } from './storage';

export interface AppConfig {
  signups: boolean;
  rankings: boolean;
  community: boolean;
  min_version: string;
  message: string;
  points: { from: string; rules: PointsRules }[];
  /** Exercises staff paused for safety: never in a session (utils/pausedMoves.ts). */
  paused_exercises: string[];
}

export const APP_VERSION: string = appJson.expo.version;
const CACHE_KEY = '@workout_app_config'; // this phone only: cloudSync never sends it
const FRESH_MS = 10 * 60 * 1000;
export const DEFAULT_CONFIG: AppConfig = { signups: true, rankings: true, community: false, min_version: '', message: '', points: [], paused_exercises: [] };

let current: AppConfig = DEFAULT_CONFIG;
let fetchedAt = 0;
const listeners = new Set<() => void>();

/** Only what we know how to use: a half-broken answer never breaks the app. */
export function readConfig(raw: any): AppConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_CONFIG;
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    signups: raw.signups !== false,
    rankings: raw.rankings !== false,
    community: raw.community === true,
    min_version: text(raw.min_version),
    message: text(raw.message),
    paused_exercises: Array.isArray(raw.paused_exercises) ? raw.paused_exercises.filter((id: unknown) => typeof id === 'string') : [],
    points: Array.isArray(raw.points) ? raw.points.filter((v: any) => typeof v?.from === 'string' && v.rules && typeof v.rules === 'object') : [],
  };
}

/** Is `version` older than `min`? Compares numbers, so 1.10.0 is newer than 1.9.0. */
export function isOlder(version: string, min: string): boolean {
  if (!/^\d+(\.\d+)*$/.test(min)) return false;
  const a = version.split('.').map(Number);
  const b = min.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
  }
  return false;
}

function use(raw: any) {
  current = readConfig(raw);
  setPointsVersions(current.points);
  listeners.forEach((tell) => tell());
}

export async function refreshAppConfig(now: number = Date.now()): Promise<void> {
  if (!fetchedAt) {
    const saved = await getData(CACHE_KEY).catch(() => null);
    if (saved && !fetchedAt) use(saved);
  }
  if (fetchedAt && now - fetchedAt < FRESH_MS) return;
  try {
    const res = await fetch(`${API_BASE_URL}/v1/app/config?v=${APP_VERSION}`);
    if (!res.ok) return;
    const raw = await res.json();
    fetchedAt = now;
    use(raw);
    await saveData(CACHE_KEY, raw);
  } catch {
    // Offline: what's saved still counts.
  }
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => { listeners.delete(tell); };
};

/** For code that isn't a component; waits for what's saved on the phone. */
export async function pausedExercises(): Promise<string[]> {
  await refreshAppConfig();
  return current.paused_exercises;
}

export function useAppConfig(): AppConfig {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

/** Once, at the top of the app: looks at the start and whenever the app is opened again. */
export function useAppConfigUpdates() {
  useEffect(() => {
    void refreshAppConfig();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void refreshAppConfig(); });
    return () => sub.remove();
  }, []);
}
