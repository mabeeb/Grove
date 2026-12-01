import { Platform } from 'react-native';
import { ageOn, localIsoDate, type UserAnswers } from './planEngine';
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

export async function getProgressPhotos(): Promise<ProgressPhoto[]> {
  const saved = await getData<ProgressPhoto[]>(STORAGE_KEYS.PHOTOS).catch(() => null);
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((photo) => photo && typeof photo.id === 'string' && typeof photo.uri === 'string' && typeof photo.date === 'string')
    .map((photo) => ({
      id: photo.id,
      uri: photo.uri,
      date: photo.date,
      view: PHOTO_VIEWS.includes(photo.view) ? photo.view : 'front',
      createdAt: photo.createdAt || photo.date,
    }))
    .sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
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

export interface AlbumDrafts {
  front: PhotoDraft;
  left: PhotoDraft;
  right: PhotoDraft;
}

export async function saveProgressAlbum(
  drafts: AlbumDrafts,
  input: { today?: string; now?: Date }
): Promise<ProgressPhoto[]> {
  if (!drafts?.front?.uri || !drafts?.left?.uri || !drafts?.right?.uri) {
    throw new Error('all three photos are required');
  }
  const now = input.now || new Date();
  const date = input.today || localIsoDate(now);
  const views: Array<'front' | 'left' | 'right'> = ['front', 'left', 'right'];
  const current = await getProgressPhotos();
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
  const current = await getProgressPhotos();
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

export async function deleteProgressPhoto(id: string): Promise<ProgressPhoto[]> {
  const current = await getProgressPhotos();
  const target = current.find((photo) => photo.id === id);
  if (target) await deletePrivateFile(target.uri);
  const next = current.filter((photo) => photo.id !== id);
  await saveData(STORAGE_KEYS.PHOTOS, next);
  return next;
}

export async function deleteAllProgressPhotos(): Promise<void> {
  const current = await getProgressPhotos();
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
