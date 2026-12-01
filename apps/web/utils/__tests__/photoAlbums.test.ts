import { describe, expect, it } from 'vitest';
import { albumCover, dateLabel, groupPhotosByDate, missingViews, viewLabel } from '../photoAlbums';
import type { ProgressPhoto } from '../photos';

const photo = (id: string, date: string, view: ProgressPhoto['view']): ProgressPhoto => ({
  id, uri: `data:image/jpeg;base64,${id}`, date, view, createdAt: `${date}T09:00:00.000Z`,
});

describe('photo albums', () => {
  it('groups photos into one album per day, newest first', () => {
    const albums = groupPhotosByDate([
      photo('a', '2026-11-01', 'front'),
      photo('b', '2026-11-21', 'right'),
      photo('c', '2026-11-21', 'front'),
      photo('d', '2026-11-21', 'left'),
    ]);
    expect(albums.map((album) => album.date)).toEqual(['2026-11-21', '2026-11-01']);
    expect(albums[0].photos.map((item) => item.view)).toEqual(['front', 'left', 'right']);
  });

  it('uses the front photo as the cover and falls back to the first photo', () => {
    const withFront = groupPhotosByDate([photo('a', '2026-11-21', 'right'), photo('b', '2026-11-21', 'front')])[0];
    expect(albumCover(withFront)?.view).toBe('front');
    const noFront = groupPhotosByDate([photo('a', '2026-11-21', 'right')])[0];
    expect(albumCover(noFront)?.view).toBe('right');
  });

  it('reports the missing compulsory views', () => {
    const album = groupPhotosByDate([photo('a', '2026-11-21', 'front'), photo('b', '2026-11-21', 'side')])[0];
    expect(missingViews(album)).toEqual(['left', 'right']);
    expect(viewLabel('left')).toBe('Left side');
    expect(viewLabel('right')).toBe('Right side');
    expect(viewLabel('side')).toBe('Side');
  });

  it('labels dates in the same style as the rest of the app', () => {
    expect(dateLabel('2026-11-30')).toBe('30 Nov 2026');
  });
});
