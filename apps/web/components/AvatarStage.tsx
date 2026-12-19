// The live avatar on the web: its own closed page inside the app. Drag it to turn it.
import React, { forwardRef, useCallback, useEffect, useRef } from 'react';
import type { AvatarStageHandle, AvatarStageProps } from '../utils/avatarTalk';
import { useAvatarStage } from '../utils/useAvatarStage';

export const AvatarStage = forwardRef<AvatarStageHandle, AvatarStageProps>(function AvatarStage(props, ref) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const send = useCallback((text: string) => frame.current?.contentWindow?.postMessage(text, '*'), []);
  const { page, hear } = useAvatarStage(props, ref, send);

  useEffect(() => {
    const listen = (e: MessageEvent) => { if (frame.current && e.source === frame.current.contentWindow) hear(e.data); };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [hear]);

  if (!page) return null;
  // allow-scripts alone: the page can't reach the app's storage, sign-in or address.
  return React.createElement('iframe', { ref: frame, srcDoc: page, sandbox: 'allow-scripts', title: 'Your avatar', style: { border: 0, width: '100%', height: '100%', display: 'block' } });
});
