import { API_BASE_URL } from './planEngine';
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
  STORAGE_KEYS.TIPS,
  STORAGE_KEYS.PHOTO_SETTINGS,
  STORAGE_KEYS.FOOD_RECENTS,
  STORAGE_KEYS.RUNS,
];

const MAX_KEYS_PER_REQUEST = 100;
const FLUSH_DELAY_MS = 800;

let currentToken: string | null = null;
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
  if (!token || dirtyKeys.size === 0) return;
  if (await teenConsentBlocksSync()) {
    dirtyKeys.clear();
    return;
  }
  const keys = Array.from(dirtyKeys).slice(0, MAX_KEYS_PER_REQUEST);
  keys.forEach((key) => dirtyKeys.delete(key));

  const items: Record<string, unknown> = {};
  for (const key of keys) {
    try {
      const value = await getData(key);
      if (hasValue(value)) items[key] = value;
    } catch {
      // A read failure just means this key is retried on the next change.
    }
  }
  if (Object.keys(items).length === 0) return;

  try {
    await pushAccountKeys(token, items);
  } catch {
    keys.forEach((key) => dirtyKeys.add(key));
    scheduleFlush();
  }
}

function startListener() {
  if (listenerStarted) return;
  listenerStarted = true;
  onStorageWrite((key, value) => {
    if (suspended || !currentToken) return;
    if (!SYNC_KEYS.includes(key)) return;
    if (!hasValue(value)) return;
    dirtyKeys.add(key);
    scheduleFlush();
  });
}

export async function fetchAccountState(token: string): Promise<Record<string, unknown>> {
  const response = await fetch(`${API_BASE_URL}/v1/user/state`, {
    headers: { Authorization: `Bearer ${token}` },
  });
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
  const response = await fetch(`${API_BASE_URL}/v1/user/state`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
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

// Runs on every login and app start with a saved session. First-time accounts
// upload whatever is already on the device. A returning account pulls what the
// server has, so a new phone or a reinstall is restored. Keys the server is
// missing are pushed up so nothing is lost either way. Returns true when local
// data changed and the app should re-read it.
export async function syncAccountOnLogin(token: string): Promise<boolean> {
  if (await teenConsentBlocksSync()) {
    stopAccountSync();
    return false;
  }
  setCloudSyncToken(token);
  startListener();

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
      await pushAccountKeys(token, local).catch(() => undefined);
    }
    return false;
  }

  suspended = true;
  try {
    for (const key of SYNC_KEYS) {
      if (Object.prototype.hasOwnProperty.call(serverItems, key)) {
        await saveData(key, serverItems[key]);
      }
    }
  } finally {
    suspended = false;
  }

  const missing: Record<string, unknown> = {};
  for (const key of SYNC_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(serverItems, key)) {
      try {
        const value = await getData(key);
        if (hasValue(value)) missing[key] = value;
      } catch {
        // Skip unreadable keys.
      }
    }
  }
  if (Object.keys(missing).length > 0) {
    await pushAccountKeys(token, missing).catch(() => undefined);
  }

  return true;
}

// Runs on every app start that already has a saved session. It never pulls:
// the device's own data is the newest thing it knows, and pulling here could
// overwrite changes made offline. It pushes everything local once so a save
// that failed just before the app closed still reaches the account. A true
// sign-in uses syncAccountOnLogin instead, which does pull.
export async function startAccountSync(token: string): Promise<void> {
  if (await teenConsentBlocksSync()) {
    stopAccountSync();
    return;
  }
  setCloudSyncToken(token);
  startListener();
  const local = await readLocalKeys();
  if (Object.keys(local).length > 0) {
    await pushAccountKeys(token, local).catch(() => undefined);
  }
}

export function setCloudSyncToken(token: string | null): void {
  currentToken = token;
  if (!token) {
    dirtyKeys.clear();
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  }
}

export function stopAccountSync(): void {
  setCloudSyncToken(null);
}
