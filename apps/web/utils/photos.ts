import { Platform } from 'react-native';
import { authFetch } from './auth';
import { ageOn, API_BASE_URL, localIsoDate, type UserAnswers } from './planEngine';
import { whenForgetting } from './signingOut';
import { getData, removeData, saveData, STORAGE_KEYS } from './storage';

export type PhotoView = 'front' | 'left' | 'right' | 'side';

const PHOTO_VIEWS: PhotoView[] = ['front', 'left', 'right', 'side'];

export interface ProgressPhoto {
  id: string;
  uri: string;
  date: string;
  view: PhotoView;
  createdAt: string;
}

export interface PhotoSettings {
  enabled: boolean;
  enabledAt: string | null;
  lastSkipped: string | null;
}

export interface PhotoDraft {
  uri: string;
  base64?: string | null;
}

export const PHOTO_INTERVAL_DAYS = 21;
export const DEFAULT_PHOTO_SETTINGS: PhotoSettings = {
  enabled: false,
  enabledAt: null,
  lastSkipped: null,
};

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += BASE64_CHARS[b0 >> 2];
    out += BASE64_CHARS[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? BASE64_CHARS[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? BASE64_CHARS[b2 & 63] : '=';
  }
  return out;
}

function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(value: string, days: number): string {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + days);
  return localIsoDate(date);
}

export function isTeen(answers: UserAnswers | null | undefined, now: Date = new Date()): boolean {
  if (!answers?.date_of_birth) return false;
  try {
    return ageOn(answers.date_of_birth, now) < 18;
  } catch {
    return false;
  }
}

export function canUseProgressPhotos(answers: UserAnswers | null | undefined, now: Date = new Date()): boolean {
  if (!answers?.date_of_birth) return false;
  try {
    return ageOn(answers.date_of_birth, now) >= 18;
  } catch {
    return false;
  }
}

export function canGetPhotoReminder(answers: UserAnswers | null | undefined, now: Date = new Date()): boolean {
  if (!canUseProgressPhotos(answers, now)) return false;
  if (answers?.pregnancy_status === 'yes' && answers.pregnancy) return false;
  if (answers?.after_birth?.cleared) return false;
  return true;
}

export async function getPhotoSettings(): Promise<PhotoSettings> {
  const saved = await getData<Partial<PhotoSettings>>(STORAGE_KEYS.PHOTO_SETTINGS).catch(() => null);
  if (!saved || typeof saved !== 'object') return { ...DEFAULT_PHOTO_SETTINGS };
  return {
    enabled: saved.enabled === true,
    enabledAt: typeof saved.enabledAt === 'string' ? saved.enabledAt : null,
    lastSkipped: typeof saved.lastSkipped === 'string' ? saved.lastSkipped : null,
  };
}

export async function savePhotoSettings(settings: PhotoSettings): Promise<PhotoSettings> {
  const next: PhotoSettings = {
    enabled: settings.enabled === true,
    enabledAt: settings.enabled ? settings.enabledAt : null,
    lastSkipped: settings.lastSkipped || null,
  };
  await saveData(STORAGE_KEYS.PHOTO_SETTINGS, next);
  return next;
}

export async function setPhotosEnabled(enabled: boolean, today: string = localIsoDate()): Promise<PhotoSettings> {
  const current = await getPhotoSettings();
  return savePhotoSettings({
    ...current,
    enabled,
    enabledAt: enabled ? (current.enabledAt || today) : null,
  });
}

export async function skipPhotoToday(today: string = localIsoDate()): Promise<PhotoSettings> {
  const current = await getPhotoSettings();
  return savePhotoSettings({ ...current, lastSkipped: today });
}

function sortPhotos(photos: ProgressPhoto[]): ProgressPhoto[] {
  return [...photos].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}

async function getCachedLocalPhotos(): Promise<ProgressPhoto[]> {
  const saved = await getData<ProgressPhoto[]>(STORAGE_KEYS.PHOTOS).catch(() => null);
  if (!Array.isArray(saved)) return [];
  return sortPhotos(
    saved
      .filter((photo) => photo && typeof photo.id === 'string' && typeof photo.uri === 'string' && typeof photo.date === 'string')
      .map((photo) => ({
        id: photo.id,
        uri: photo.uri,
        date: photo.date,
        view: PHOTO_VIEWS.includes(photo.view) ? photo.view : 'front',
        createdAt: photo.createdAt || photo.date,
      }))
  );
}

async function persistServerPhotoBytes(bytes: Uint8Array, mimeType: string, id: string): Promise<string> {
  if (Platform.OS === 'web') {
    const safeMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    return `data:${safeMime};base64,${bytesToBase64(bytes)}`;
  }
  const { Directory, File, Paths } = await import('expo-file-system');
  const directory = new Directory(Paths.document, 'progress-photos');
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  const extension = mimeType === 'image/png' ? 'png' : 'jpg';
  const file = new File(directory, `${id}.${extension}`);
  if (file.exists) file.delete();
  file.write(bytes);
  return file.uri;
}

async function fetchServerPhotoUri(photoId: string, accessToken: string): Promise<string> {
  const res = await authFetch(`${API_BASE_URL}/v1/photos/${encodeURIComponent(photoId)}/file`, accessToken, {
    method: 'GET',
  });
  if (!res.ok) {
    throw new Error(`Could not load photo (${res.status}).`);
  }
  const mimeType = res.headers.get('content-type') || 'image/jpeg';
  const buffer = await res.arrayBuffer();
  return persistServerPhotoBytes(new Uint8Array(buffer), mimeType, photoId);
}

interface ServerPhotoRecord {
  id: string;
  date: string;
  view: string;
  mime_type?: string;
  created_at?: string;
}

export async function getProgressPhotos(accessToken?: string | null): Promise<ProgressPhoto[]> {
  const localCached = await getCachedLocalPhotos();
  if (!accessToken) {
    return localCached;
  }

  try {
    const res = await authFetch(`${API_BASE_URL}/v1/photos`, accessToken, {
      method: 'GET',
    });
    if (!res.ok) {
      return localCached;
    }
    const body = await res.json();
    const serverItems: ServerPhotoRecord[] = Array.isArray(body?.photos) ? body.photos : [];
    const cachedById = new Map(localCached.map((p) => [p.id, p]));
    const resolved: ProgressPhoto[] = [];

    for (const item of serverItems) {
      if (!item || typeof item.id !== 'string' || typeof item.date !== 'string') continue;
      const existing = cachedById.get(item.id);
      let uri = existing?.uri || '';
      if (!uri) {
        uri = await fetchServerPhotoUri(item.id, accessToken);
      }
      resolved.push({
        id: item.id,
        uri,
        date: item.date,
        view: PHOTO_VIEWS.includes(item.view as PhotoView) ? (item.view as PhotoView) : 'front',
        createdAt: item.created_at || item.date,
      });
    }

    const sorted = sortPhotos(resolved);
    await saveData(STORAGE_KEYS.PHOTOS, sorted);
    return sorted;
  } catch {
    return localCached;
  }
}

async function persistDraft(draft: PhotoDraft, id: string): Promise<string> {
  if (Platform.OS === 'web') {
    return draft.base64 ? `data:image/jpeg;base64,${draft.base64}` : draft.uri;
  }
  const { Directory, File, Paths } = await import('expo-file-system');
  const directory = new Directory(Paths.document, 'progress-photos');
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  const match = draft.uri.split('?')[0].match(/\.([a-zA-Z0-9]+)$/);
  const extension = match?.[1]?.toLowerCase() === 'png' ? 'png' : 'jpg';
  const file = new File(directory, `${id}.${extension}`);
  if (file.exists) file.delete();
  await new File(draft.uri).copy(file);
  return file.uri;
}

async function extractDraftBase64(draft: PhotoDraft): Promise<string> {
  if (draft.base64 && draft.base64.trim()) {
    return draft.base64.trim();
  }
  if (draft.uri.startsWith('data:')) {
    const comma = draft.uri.indexOf(',');
    if (comma !== -1) return draft.uri.slice(comma + 1).trim();
  }
  if (Platform.OS !== 'web') {
    const { File } = await import('expo-file-system');
    return await new File(draft.uri).base64();
  }
  const res = await fetch(draft.uri);
  const buffer = await res.arrayBuffer();
  return bytesToBase64(new Uint8Array(buffer));
}

async function extractApiErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    const detail = body?.detail;
    if (detail && typeof detail === 'object' && typeof detail.message === 'string') {
      return detail.message;
    }
    if (typeof detail === 'string' && detail.trim()) {
      return detail.trim();
    }
  } catch {
    // Ignore non-JSON bodies
  }
  return fallback;
}

export interface AlbumDrafts {
  front: PhotoDraft;
  left: PhotoDraft;
  right: PhotoDraft;
}

export async function saveProgressAlbum(
  drafts: AlbumDrafts,
  input: { today?: string; now?: Date; accessToken?: string | null }
): Promise<ProgressPhoto[]> {
  if (!drafts?.front?.uri || !drafts?.left?.uri || !drafts?.right?.uri) {
    throw new Error('all three photos are required');
  }
  const now = input.now || new Date();
  const date = input.today || localIsoDate(now);
  const views: Array<'front' | 'left' | 'right'> = ['front', 'left', 'right'];
  const current = await getCachedLocalPhotos();

  if (input.accessToken) {
    const photosPayload: Record<string, string> = {};
    for (const view of views) {
      photosPayload[view] = await extractDraftBase64(drafts[view]);
    }
    const response = await authFetch(`${API_BASE_URL}/v1/photos/album`, input.accessToken, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, photos: photosPayload }),
    });
    if (!response.ok) {
      throw new Error(await extractApiErrorMessage(response, 'Could not save your album to your account.'));
    }
    const body = await response.json();
    const serverRecords: ServerPhotoRecord[] = Array.isArray(body?.photos) ? body.photos : [];
    const saved: ProgressPhoto[] = [];
    for (const view of views) {
      const rec = serverRecords.find((r) => r.view === view);
      const id = rec?.id || `photo-${now.getTime()}-${view}-${Math.random().toString(36).slice(2, 8)}`;
      const uri = await persistDraft(drafts[view], id);
      saved.push({
        id,
        uri,
        date: rec?.date || date,
        view,
        createdAt: rec?.created_at || now.toISOString(),
      });
    }
    await saveData(STORAGE_KEYS.PHOTOS, sortPhotos([...saved, ...current]));
    return saved;
  }

  const saved: ProgressPhoto[] = [];
  for (const view of views) {
    const id = `photo-${now.getTime()}-${view}-${Math.random().toString(36).slice(2, 8)}`;
    const uri = await persistDraft(drafts[view], id);
    saved.push({ id, uri, date, view, createdAt: now.toISOString() });
  }
  await saveData(STORAGE_KEYS.PHOTOS, [...saved, ...current]);
  return saved;
}

export async function saveProgressPhoto(
  draft: PhotoDraft,
  input: { view: PhotoView; today?: string; now?: Date }
): Promise<ProgressPhoto> {
  const now = input.now || new Date();
  const date = input.today || localIsoDate(now);
  const id = `photo-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
  const uri = await persistDraft(draft, id);
  const photo: ProgressPhoto = {
    id,
    uri,
    date,
    view: input.view,
    createdAt: now.toISOString(),
  };
  const current = await getCachedLocalPhotos();
  await saveData(STORAGE_KEYS.PHOTOS, [photo, ...current]);
  return photo;
}

async function deletePrivateFile(uri: string): Promise<void> {
  if (Platform.OS === 'web' || uri.startsWith('data:')) return;
  try {
    const { File } = await import('expo-file-system');
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    return;
  }
}

export async function deleteProgressPhoto(id: string, accessToken?: string | null): Promise<ProgressPhoto[]> {
  if (accessToken) {
    const res = await authFetch(`${API_BASE_URL}/v1/photos/${encodeURIComponent(id)}`, accessToken, {
      method: 'DELETE',
    });
    if (!res.ok && res.status !== 404) {
      throw new Error(await extractApiErrorMessage(res, 'Could not delete this photo from your account.'));
    }
  }
  const current = await getCachedLocalPhotos();
  const target = current.find((photo) => photo.id === id);
  if (target) await deletePrivateFile(target.uri);
  const next = current.filter((photo) => photo.id !== id);
  await saveData(STORAGE_KEYS.PHOTOS, next);
  return next;
}

export async function deleteAllProgressPhotos(accessToken?: string | null): Promise<void> {
  if (accessToken) {
    const res = await authFetch(`${API_BASE_URL}/v1/photos`, accessToken, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error(await extractApiErrorMessage(res, 'Could not delete your photos from your account.'));
    }
  }
  const current = await getCachedLocalPhotos();
  for (const photo of current) await deletePrivateFile(photo.uri);
  await removeData(STORAGE_KEYS.PHOTOS);
}

export function nextPhotoDate(photos: ProgressPhoto[], today: string = localIsoDate()): string {
  if (photos.length === 0) return today;
  return addDays(photos[0].date, PHOTO_INTERVAL_DAYS);
}

export function isPhotoDue(
  photos: ProgressPhoto[],
  settings: PhotoSettings,
  today: string = localIsoDate()
): boolean {
  if (!settings.enabled) return false;
  if (settings.lastSkipped === today) return false;
  return nextPhotoDate(photos, today) <= today;
}

export function daysUntilNextPhoto(photos: ProgressPhoto[], today: string = localIsoDate()): number {
  if (photos.length === 0) return 0;
  const next = parseIsoDate(nextPhotoDate(photos, today));
  const from = parseIsoDate(today);
  return Math.max(0, Math.round((next.getTime() - from.getTime()) / (24 * 60 * 60 * 1000)));
}

// Signing out removes the picture files from this phone too. Photos saved to the account come back.
whenForgetting(async () => {
  if (Platform.OS === 'web') return;
  const { Directory, Paths } = await import('expo-file-system');
  const folder = new Directory(Paths.document, 'progress-photos');
  if (folder.exists) folder.delete();
});
