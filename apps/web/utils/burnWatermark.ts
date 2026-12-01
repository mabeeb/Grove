import type { PhotoDraft } from './photos';
import type { BurnInput } from './watermarkTypes';

export async function burnWatermark(input: BurnInput): Promise<PhotoDraft> {
  const view = input.ref.current;
  if (!view || typeof view.capture !== 'function') throw new Error('capture view not ready');
  const uri = await view.capture();
  return { uri };
}
