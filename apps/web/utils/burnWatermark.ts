import { captureRef } from 'react-native-view-shot';
import type { PhotoDraft } from './photos';
import type { BurnInput } from './watermarkTypes';

export async function burnWatermark(input: BurnInput): Promise<PhotoDraft> {
  const uri = await captureRef(input.ref, { format: 'jpg', quality: 0.92, result: 'tmpfile' });
  return { uri };
}
