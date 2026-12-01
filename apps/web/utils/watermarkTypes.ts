import type React from 'react';
import type { ViewShotRef } from 'react-native-view-shot';
import type { PhotoDraft } from './photos';

export interface BurnInput {
  draft: PhotoDraft;
  ref: React.RefObject<ViewShotRef | null>;
}
