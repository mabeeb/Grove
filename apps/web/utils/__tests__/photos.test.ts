import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'web' }));
const mockStorage = new Map<string, string>();

vi.mock('react-native', () => ({ Platform: platform }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, value: string) => { mockStorage.set(key, value); }),
    removeItem: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
}));

import {
  canGetPhotoReminder,
  canUseProgressPhotos,
  deleteAllProgressPhotos,
  deleteProgressPhoto,
  daysUntilNextPhoto,
  getPhotoSettings,
  getProgressPhotos,
  isPhotoDue,
  isTeen,
  nextPhotoDate,
  savePhotoSettings,
  saveProgressAlbum,
  saveProgressPhoto,
  setPhotosEnabled,
  skipPhotoToday,
  type ProgressPhoto,
} from '../photos';
import type { UserAnswers } from '../planEngine';

const adult = { date_of_birth: '1990-01-01', pregnancy_status: 'no' } as UserAnswers;
const teen = { date_of_birth: '2012-01-01', pregnancy_status: 'no' } as UserAnswers;

beforeEach(() => {
  platform.OS = 'web';
  mockStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('photo audience', () => {
  it('allows adults only', () => {
    expect(canUseProgressPhotos(adult, new Date('2026-11-30T09:00:00'))).toBe(true);
    expect(canUseProgressPhotos(teen, new Date('2026-11-30T09:00:00'))).toBe(false);
    expect(isTeen(teen, new Date('2026-11-30T09:00:00'))).toBe(true);
  });

  it('never sends the reminder in pregnancy or after birth', () => {
    const pregnancy = {
      ...adult,
      pregnancy_status: 'yes',
      pregnancy: { due_date: '2027-06-01', complication: false },
    } as UserAnswers;
    const afterBirth = { ...adult, after_birth: { cleared: true } } as UserAnswers;
    expect(canGetPhotoReminder(pregnancy)).toBe(false);
    expect(canGetPhotoReminder(afterBirth)).toBe(false);
    expect(canGetPhotoReminder(adult)).toBe(true);
    expect(canGetPhotoReminder(teen)).toBe(false);
  });
});

describe('photo settings and due date', () => {
  it('starts off and turns on with today recorded', async () => {
    expect(await getPhotoSettings()).toEqual({ enabled: false, enabledAt: null, lastSkipped: null });
    const settings = await setPhotosEnabled(true, '2026-11-30');
    expect(settings.enabled).toBe(true);
    expect(settings.enabledAt).toBe('2026-11-30');
    expect(await getPhotoSettings()).toEqual(settings);
  });

  it('is due today when turned on with no photos', async () => {
    const settings = await savePhotoSettings({ enabled: true, enabledAt: '2026-11-30', lastSkipped: null });
    expect(isPhotoDue([], settings, '2026-11-30')).toBe(true);
    expect(nextPhotoDate([], '2026-11-30')).toBe('2026-11-30');
  });

  it('waits 21 days after the latest photo', () => {
    const photos = [{ date: '2026-11-28' } as ProgressPhoto];
    expect(nextPhotoDate(photos, '2026-11-30')).toBe('2026-12-19');
    expect(daysUntilNextPhoto(photos, '2026-11-30')).toBe(19);
  });

  it('skips only today', async () => {
    await savePhotoSettings({ enabled: true, enabledAt: '2026-11-30', lastSkipped: null });
    const skipped = await skipPhotoToday('2026-11-30');
    expect(isPhotoDue([], skipped, '2026-11-30')).toBe(false);
    expect(isPhotoDue([], skipped, '2026-12-01')).toBe(true);
  });
});

describe('private photo storage', () => {
  it('saves web photos as data URLs and deletes them', async () => {
    const photo = await saveProgressPhoto({ uri: 'blob:temporary', base64: 'abc123' }, {
      view: 'front',
      today: '2026-11-30',
      now: new Date('2026-11-30T09:00:00'),
    });
    expect(photo.uri).toBe('data:image/jpeg;base64,abc123');
    expect((await getProgressPhotos())[0].id).toBe(photo.id);
    expect(await deleteProgressPhoto(photo.id)).toEqual([]);
    expect(await getProgressPhotos()).toEqual([]);
  });

  it('saves a complete album with one date and all three views', async () => {
    const drafts = {
      front: { uri: 'blob:front', base64: 'front' },
      left: { uri: 'blob:left', base64: 'left' },
      right: { uri: 'blob:right', base64: 'right' },
    };
    const saved = await saveProgressAlbum(drafts, { today: '2026-11-30', now: new Date('2026-11-30T09:00:00') });
    expect(saved.map((photo) => photo.view)).toEqual(['front', 'left', 'right']);
    expect(new Set(saved.map((photo) => photo.date)).size).toBe(1);
    expect(await getProgressPhotos()).toHaveLength(3);
  });

  it('refuses to save an incomplete album', async () => {
    const drafts = {
      front: { uri: 'blob:front', base64: 'front' },
      left: { uri: 'blob:left', base64: 'left' },
      right: { uri: '', base64: null },
    };
    await expect(saveProgressAlbum(drafts, { today: '2026-11-30' })).rejects.toThrow('all three photos are required');
    expect(await getProgressPhotos()).toEqual([]);
  });

  it('deletes all photos', async () => {
    await saveProgressPhoto({ uri: 'blob:one', base64: 'one' }, { view: 'front', today: '2026-11-30' });
    await saveProgressPhoto({ uri: 'blob:two', base64: 'two' }, { view: 'side', today: '2026-11-30' });
    expect(await getProgressPhotos()).toHaveLength(2);
    await deleteAllProgressPhotos();
    expect(await getProgressPhotos()).toEqual([]);
  });
});

describe('authenticated server photo storage (/v1/photos)', () => {
  it('uploads a 3-photo album to POST /v1/photos/album with Bearer auth and caches server IDs', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'saved',
          photos: [
            { id: 'ph_front_1', date: '2026-12-02', view: 'front', mime_type: 'image/jpeg', created_at: '2026-12-02T10:00:00Z' },
            { id: 'ph_left_1', date: '2026-12-02', view: 'left', mime_type: 'image/jpeg', created_at: '2026-12-02T10:00:00Z' },
            { id: 'ph_right_1', date: '2026-12-02', view: 'right', mime_type: 'image/jpeg', created_at: '2026-12-02T10:00:00Z' },
          ],
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const saved = await saveProgressAlbum(
      {
        front: { uri: 'blob:front', base64: 'ZmFrZV9mcm9udA==' },
        left: { uri: 'blob:left', base64: 'ZmFrZV9sZWZ0' },
        right: { uri: 'blob:right', base64: 'ZmFrZV9yaWdodA==' },
      },
      { today: '2026-12-02', accessToken: 'jwt-adult-token' }
    );

    expect(saved.map((p) => p.id)).toEqual(['ph_front_1', 'ph_left_1', 'ph_right_1']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('/v1/photos/album');
    expect((opts?.headers as Record<string, string>).Authorization).toBe('Bearer jwt-adult-token');
  });

  it('lists server photos, downloads uncached image bytes via /file, and reuses cached URIs', async () => {
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            photos: [
              { id: 'ph_srv_1', date: '2026-12-02', view: 'front', created_at: '2026-12-02T10:00:00Z' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(jpegBytes, { status: 200, headers: { 'Content-Type': 'image/jpeg' } })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            photos: [
              { id: 'ph_srv_1', date: '2026-12-02', view: 'front', created_at: '2026-12-02T10:00:00Z' },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const first = await getProgressPhotos('jwt-adult-token');
    expect(first).toHaveLength(1);
    expect(first[0].id).toBe('ph_srv_1');
    expect(first[0].uri.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Second call hits GET /v1/photos but skips /file because ph_srv_1 is already cached locally
    const second = await getProgressPhotos('jwt-adult-token');
    expect(second[0].uri).toBe(first[0].uri);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('deletes single and all photos on the server with Bearer auth', async () => {
    await saveProgressPhoto({ uri: 'blob:a', base64: 'YQ==' }, { view: 'front', today: '2026-12-02' });
    const [saved] = await getProgressPhotos();

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'deleted', id: saved.id }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'deleted', deleted_count: 1 }), { status: 200 }));

    const remaining = await deleteProgressPhoto(saved.id, 'jwt-adult-token');
    expect(remaining).toEqual([]);
    await deleteAllProgressPhotos('jwt-adult-token');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('surfaces server error details when upload is rejected', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          detail: {
            code: 'adults_only',
            message: 'Progress photos are only available for adults aged 18 and over.',
          },
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(
      saveProgressAlbum(
        {
          front: { uri: 'blob:front', base64: 'ZmFrZQ==' },
          left: { uri: 'blob:left', base64: 'ZmFrZQ==' },
          right: { uri: 'blob:right', base64: 'ZmFrZQ==' },
        },
        { today: '2026-12-02', accessToken: 'jwt-teen-token' }
      )
    ).rejects.toThrow('Progress photos are only available for adults aged 18 and over.');
  });
});
