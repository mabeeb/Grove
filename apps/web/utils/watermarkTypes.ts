import type React from 'react';
import type { PhotoDraft } from './photos';

export interface BurnInput {
  draft: PhotoDraft;
  ref: React.RefObject<React.Component | { nodeType: number } | null>;
}
