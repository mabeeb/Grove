import type { PhotoView, ProgressPhoto } from './photos';

export const REQUIRED_VIEWS: PhotoView[] = ['front', 'left', 'right'];

export interface PhotoAlbum {
  date: string;
  photos: ProgressPhoto[];
}

export function viewLabel(view: PhotoView): string {
  switch (view) {
    case 'front': return 'Front';
    case 'left': return 'Left side';
    case 'right': return 'Right side';
    case 'side': return 'Side';
  }
}

function viewOrder(view: PhotoView): number {
  switch (view) {
    case 'front': return 0;
    case 'left': return 1;
    case 'right': return 2;
    case 'side': return 3;
  }
}

export function groupPhotosByDate(photos: ProgressPhoto[]): PhotoAlbum[] {
  const byDate = new Map<string, ProgressPhoto[]>();
  for (const photo of photos) {
    const list = byDate.get(photo.date) ?? [];
    list.push(photo);
    byDate.set(photo.date, list);
  }
  return Array.from(byDate, ([date, list]) => ({
    date,
    photos: [...list].sort((a, b) => viewOrder(a.view) - viewOrder(b.view) || a.createdAt.localeCompare(b.createdAt)),
  })).sort((a, b) => b.date.localeCompare(a.date));
}

export function albumCover(album: PhotoAlbum): ProgressPhoto | null {
  return album.photos.find((photo) => photo.view === 'front') ?? album.photos[0] ?? null;
}

export function missingViews(album: PhotoAlbum): PhotoView[] {
  const saved = new Set(album.photos.map((photo) => photo.view));
  return REQUIRED_VIEWS.filter((view) => !saved.has(view));
}

export function dateLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
