import { Image } from 'react-native';
import type { PhotoDraft } from './photos';
import type { BurnInput } from './watermarkTypes';

function resolveAssetUri(source: unknown): string | null {
  if (!source) return null;
  if (typeof source === 'string') return source;
  if (typeof source === 'object') {
    const obj = source as { uri?: unknown; default?: unknown };
    if (typeof obj.uri === 'string') return obj.uri;
    if (typeof obj.default === 'string') return obj.default;
    if (obj.default && typeof obj.default === 'object' && typeof (obj.default as { uri?: unknown }).uri === 'string') {
      return (obj.default as { uri: string }).uri;
    }
  }
  const resolver = (Image as unknown as { resolveAssetSource?: (src: unknown) => { uri?: string } | undefined }).resolveAssetSource;
  return typeof resolver === 'function' ? (resolver(source)?.uri ?? null) : null;
}


const COIN_ART = require('../assets/ayo-coin.png');

export async function burnWatermark(input: BurnInput): Promise<PhotoDraft> {
  const photo = new window.Image();
  photo.src = input.draft.uri;
  await photo.decode();

  const canvas = document.createElement('canvas');
  canvas.width = photo.naturalWidth;
  canvas.height = photo.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas unavailable');
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);

  const coinSource = resolveAssetUri(COIN_ART);
  if (!coinSource) throw new Error('coin artwork unavailable');
  const coin = new window.Image();
  coin.src = coinSource;
  await coin.decode();
  const size = Math.round(Math.min(canvas.width, canvas.height) * 0.14);
  const margin = Math.round(size * 0.35);
  context.globalAlpha = 0.28;
  context.fillStyle = '#0E3B2C';
  context.beginPath();
  context.arc(margin + size / 2, canvas.height - margin - size / 2, size * 0.62, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.88;
  context.drawImage(coin, margin, canvas.height - margin - size, size, size);

  const uri = canvas.toDataURL('image/jpeg', 0.9);
  const comma = uri.indexOf(',');
  return { uri, base64: comma >= 0 ? uri.slice(comma + 1) || null : null };
}
