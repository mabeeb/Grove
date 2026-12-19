import AsyncStorage from '@react-native-async-storage/async-storage';
import { authFetch, getStoredAuth, onSessionEvent, type AccountUser } from './auth';
import { ageOn, API_BASE_URL } from './planEngine';
import { forgetPerson } from './signingOut';
import { getData, onStorageWrite, saveData, STORAGE_KEYS } from './storage';

// Everything personal that should follow the account instead of the device.
// AUTH (the token itself) and PROGRESSION_CLIENT_ID (a per-install id) stay
// local. PHOTOS stay on the server through the existing owner-only photo
// store, so only the photo settings travel here. MORNING_SHEET_SHOWN and
// STREAKS_CACHE are per-device/derived and are rebuilt locally.
export const SYNC_KEYS: string[] = [
  STORAGE_KEYS.USER_ANSWERS,
  STORAGE_KEYS.CURRENT_PLAN,
  STORAGE_KEYS.PLAN_METADATA,
  STORAGE_KEYS.AVATAR,
  STORAGE_KEYS.ACTIVITY,
  STORAGE_KEYS.TODAY_OVERRIDE,
  STORAGE_KEYS.PROGRESSION_STATE,
  STORAGE_KEYS.LAST_REVIEWED_WEEK,
  STORAGE_KEYS.LAST_RETURN_HANDLED,
  STORAGE_KEYS.LESSON_PROGRESS,
  STORAGE_KEYS.PENDING_HARDER,
  STORAGE_KEYS.REMINDERS,
  STORAGE_KEYS.SETTINGS,
  STORAGE_KEYS.TIPS,
  STORAGE_KEYS.PHOTO_SETTINGS,
  STORAGE_KEYS.FOOD_RECENTS,
  STORAGE_KEYS.RUNS,
  STORAGE_KEYS.POINTS,
];

// Only on this phone, and still the person's: the next person on a shared phone must not find the last
// check-in, the photos, or have someone else's waiting workouts sent to their account (19 Dec 2026).
const THIS_PHONE_KEYS: string[] = [
  STORAGE_KEYS.PHOTOS,
  STORAGE_KEYS.STREAKS_CACHE,
  STORAGE_KEYS.MORNING_SHEET_SHOWN,
  '@workout_app_last_checkin',
  '@workout_app_last_log',
  '@workout_app_checkin_session',
  '@workout_app_checkin_queue',
  '@workout_app_workout_queue',
  '@workout_app_quick_log',
];

const DIRTY_KEYS_STORAGE_KEY = '@workout_app_dirty_keys';
const SYNC_OWNER_STORAGE_KEY = '@workout_app_sync_owner';
const MAX_KEYS_PER_REQUEST = 100;
const FLUSH_DELAY_MS = 800;

let currentToken: string | null = null;
let currentOwnerId: string | null = null;
let dirtyKeys = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let suspended = false;
let listenerStarted = false;

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush();
  }, FLUSH_DELAY_MS);
}

function hasValue(value: unknown): boolean {
  return value !== null && value !== undefined;
}

async function removeStorageKeys(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  if (typeof AsyncStorage.multiRemove === 'function') {
    await AsyncStorage.multiRemove(keys);
  } else {
    await Promise.all(keys.map((key) => AsyncStorage.removeItem(key)));
  }
}

async function loadPersistedDirtyKeys(): Promise<Set<string>> {
  const combined = new Set<string>(dirtyKeys);
  try {
    const raw = await AsyncStorage.getItem(DIRTY_KEYS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const key of parsed) {
          if (typeof key === 'string' && SYNC_KEYS.includes(key)) {
            combined.add(key);
          }
        }
      }
    }
  } catch {
    // Ignore malformed dirty-key cache; in-memory keys still flush.
  }
  return combined;
}

async function savePersistedDirtyKeys(keys: Set<string>): Promise<void> {
  try {
    if (keys.size === 0) {
      await AsyncStorage.removeItem(DIRTY_KEYS_STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(DIRTY_KEYS_STORAGE_KEY, JSON.stringify(Array.from(keys)));
    }
  } catch {
    // Best-effort persistence; in-memory tracking remains active.
  }
}

async function hasActiveSessionOwner(): Promise<boolean> {
  if (currentToken || currentOwnerId) return true;
  try {
    const storedOwner = await AsyncStorage.getItem(SYNC_OWNER_STORAGE_KEY);
    if (storedOwner) {
      currentOwnerId = storedOwner;
      return true;
    }
    return Boolean(await getStoredAuth());
  } catch {
    return false;
  }
}

// Under-18s can use the app without allowing their data on the server. That
// answer lives in USER_ANSWERS.teen_consent.sync_allowed, so every upload
// checks it again before sending anything.
async function teenConsentBlocksSync(): Promise<boolean> {
  try {
    const answers = await getData<any>(STORAGE_KEYS.USER_ANSWERS);
    return Boolean(answers?.teen_consent && answers.teen_consent.sync_allowed === false);
  } catch {
    return false;
  }
}

async function flush(): Promise<void> {
  const token = currentToken;
  const combined = await loadPersistedDirtyKeys();
  combined.forEach((key) => dirtyKeys.add(key));

  if (!token || dirtyKeys.size === 0) return;
  if (await teenConsentBlocksSync()) {
    dirtyKeys.clear();
    await savePersistedDirtyKeys(dirtyKeys);
    return;
  }

  const keys = Array.from(dirtyKeys).slice(0, MAX_KEYS_PER_REQUEST);
  const items: Record<string, unknown> = {};
  for (const key of keys) {
    try {
      const value = await getData(key);
      if (hasValue(value)) items[key] = value;
    } catch {
      // A read failure just means this key is retried on the next change.
    }
  }

  if (Object.keys(items).length === 0) {
    keys.forEach((key) => dirtyKeys.delete(key));
    await savePersistedDirtyKeys(dirtyKeys);
    return;
  }

  try {
    await pushAccountKeys(token, items);
    keys.forEach((key) => dirtyKeys.delete(key));
    await savePersistedDirtyKeys(dirtyKeys);
  } catch {
    keys.forEach((key) => dirtyKeys.add(key));
    await savePersistedDirtyKeys(dirtyKeys);
    scheduleFlush();
  }
}

/** Sends what's waiting now, without the short delay (before opening the leaderboard). */
export async function syncNow(): Promise<void> {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  await flush();
}

function startListener() {
  if (listenerStarted) return;
  listenerStarted = true;
  onStorageWrite((key, value) => {
    if (suspended) return;
    if (!SYNC_KEYS.includes(key)) return;
    void (async () => {
      if (!(await hasActiveSessionOwner())) return;
      if (!hasValue(value)) {
        dirtyKeys.delete(key);
        await savePersistedDirtyKeys(dirtyKeys);
        return;
      }
      dirtyKeys.add(key);
      await savePersistedDirtyKeys(dirtyKeys);
      if (currentToken) scheduleFlush();
    })();
  });
}

startListener();

// Renewed tokens: keep syncing with the new one. It never starts a sync that was off.
onSessionEvent((event) => {
  if (event.type === 'renewed' && currentToken) currentToken = event.session.accessToken;
});

// Owner, 17 Dec 2026: syncing unlocks by itself when a teen turns 18. The server does its side; this
// clears the old "not allowed" on the phone, which would otherwise keep blocking every upload. Only
// for adults by date of birth (a teen's or guardian's "no" always stands), and only when the answers on
// this phone have the account's own date of birth, so one person's answers never go to another's
// account on a shared phone. True when it changed.
export async function unlockSyncForAdult(user: AccountUser | null | undefined): Promise<boolean> {
  if (!user?.sync_allowed) return false;
  if (ageOn(user.date_of_birth, new Date()) < 18 || !(await teenConsentBlocksSync())) return false;
  const answers = await getData<any>(STORAGE_KEYS.USER_ANSWERS);
  if (answers?.date_of_birth !== user.date_of_birth) return false;
  await saveData(STORAGE_KEYS.USER_ANSWERS, {
    ...answers,
    teen_consent: { ...answers.teen_consent, sync_allowed: true },
  });
  return true;
}

export async function fetchAccountState(token: string): Promise<Record<string, unknown>> {
  const response = await authFetch(`${API_BASE_URL}/v1/user/state`, token);
  if (!response.ok) {
    throw new Error(`Could not load your account data (HTTP ${response.status})`);
  }
  const data = await response.json();
  return data?.items && typeof data.items === 'object' ? data.items : {};
}

export async function pushAccountKeys(
  token: string,
  items: Record<string, unknown>
): Promise<void> {
  if (Object.keys(items).length === 0) return;
  const response = await authFetch(`${API_BASE_URL}/v1/user/state`, token, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!response.ok) {
    throw new Error(`Could not save your account data (HTTP ${response.status})`);
  }
}

async function readLocalKeys(): Promise<Record<string, unknown>> {
  const items: Record<string, unknown> = {};
  for (const key of SYNC_KEYS) {
    try {
      const value = await getData(key);
      if (hasValue(value)) items[key] = value;
    } catch {
      // Ignore an unreadable local key; the others still sync.
    }
  }
  return items;
}

async function ensureSyncOwner(userId?: string): Promise<void> {
  if (!userId) return;
  let previousOwner = currentOwnerId;
  if (!previousOwner) {
    try {
      previousOwner = await AsyncStorage.getItem(SYNC_OWNER_STORAGE_KEY);
    } catch {
      previousOwner = null;
    }
  }
  if (previousOwner && previousOwner !== userId) {
    await clearLocalSyncState();
  }
  currentOwnerId = userId;
  try {
    await AsyncStorage.setItem(SYNC_OWNER_STORAGE_KEY, userId);
  } catch {
    // Ignore storage error; in-memory owner is still set.
  }
}

// Runs on every login. If a different account previously used this device
// without signing out cleanly, local SYNC_KEYS are wiped first so nothing
// leaks across accounts. For the same returning account, keys modified
// offline (recorded in @workout_app_dirty_keys) are preserved and pushed up
// instead of overwritten by older server state.
export async function syncAccountOnLogin(token: string, userId?: string): Promise<boolean> {
  await ensureSyncOwner(userId);
  if (await teenConsentBlocksSync()) {
    stopAccountSync();
    return false;
  }
  setCloudSyncToken(token);
  startListener();

  const persistedDirty = await loadPersistedDirtyKeys();

  let serverItems: Record<string, unknown>;
  try {
    serverItems = await fetchAccountState(token);
  } catch {
    // Offline, or the server is down: keep working locally and try again later.
    return false;
  }

  if (Object.keys(serverItems).length === 0) {
    const local = await readLocalKeys();
    if (Object.keys(local).length > 0) {
      try {
        await pushAccountKeys(token, local);
        dirtyKeys.clear();
        await savePersistedDirtyKeys(dirtyKeys);
      } catch {
        Object.keys(local).forEach((key) => dirtyKeys.add(key));
        await savePersistedDirtyKeys(dirtyKeys);
        scheduleFlush();
      }
    }
    return false;
  }

  let appliedFromServer = false;
  suspended = true;
  try {
    for (const key of SYNC_KEYS) {
      if (persistedDirty.has(key)) continue;
      if (Object.prototype.hasOwnProperty.call(serverItems, key)) {
        await saveData(key, serverItems[key]);
        appliedFromServer = true;
      }
    }
  } finally {
    suspended = false;
  }

  const toPush: Record<string, unknown> = {};
  for (const key of SYNC_KEYS) {
    if (persistedDirty.has(key) || !Object.prototype.hasOwnProperty.call(serverItems, key)) {
      try {
        const value = await getData(key);
        if (hasValue(value)) toPush[key] = value;
      } catch {
        // Skip unreadable keys.
      }
    }
  }
  if (Object.keys(toPush).length > 0) {
    try {
      await pushAccountKeys(token, toPush);
      Object.keys(toPush).forEach((key) => dirtyKeys.delete(key));
      await savePersistedDirtyKeys(dirtyKeys);
    } catch {
      Object.keys(toPush).forEach((key) => dirtyKeys.add(key));
      await savePersistedDirtyKeys(dirtyKeys);
      scheduleFlush();
    }
  }

  return appliedFromServer;
}

// Runs on every app start that already has a saved session. It never pulls:
// the device's own data is the newest thing it knows, and pulling here could
// overwrite changes made offline. It flushes only keys marked dirty so a save
// that failed before the app closed still reaches the account without
// re-uploading unchanged keys on every cold start.
export async function startAccountSync(token: string, userId?: string): Promise<void> {
  await ensureSyncOwner(userId);
  if (await teenConsentBlocksSync()) {
    stopAccountSync();
    return;
  }
  setCloudSyncToken(token);
  startListener();

  const persistedDirty = await loadPersistedDirtyKeys();
  if (persistedDirty.size === 0) return;

  const items: Record<string, unknown> = {};
  for (const key of persistedDirty) {
    try {
      const value = await getData(key);
      if (hasValue(value)) items[key] = value;
    } catch {
      // Skip unreadable keys.
    }
  }
  if (Object.keys(items).length === 0) {
    dirtyKeys.clear();
    await savePersistedDirtyKeys(dirtyKeys);
    return;
  }

  try {
    await pushAccountKeys(token, items);
    Object.keys(items).forEach((key) => dirtyKeys.delete(key));
    await savePersistedDirtyKeys(dirtyKeys);
  } catch {
    Object.keys(items).forEach((key) => dirtyKeys.add(key));
    await savePersistedDirtyKeys(dirtyKeys);
    scheduleFlush();
  }
}

export function setCloudSyncToken(token: string | null): void {
  currentToken = token;
  if (!token) {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  }
}

export function stopAccountSync(): void {
  setCloudSyncToken(null);
}

// Clears everything about the person, dirty-key flags, and owner tracking on
// explicit sign-out so the next user on the device starts from a clean slate.
export async function clearLocalSyncState(): Promise<void> {
  stopAccountSync();
  dirtyKeys.clear();
  currentOwnerId = null;
  suspended = true;
  try {
    await removeStorageKeys([...SYNC_KEYS, ...THIS_PHONE_KEYS, DIRTY_KEYS_STORAGE_KEY, SYNC_OWNER_STORAGE_KEY]);
  } finally {
    suspended = false;
  }
  await forgetPerson();
}
