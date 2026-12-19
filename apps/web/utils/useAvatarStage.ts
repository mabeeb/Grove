// What the phone and the web versions of the avatar stage share: load the page, keep it up to date, ask for a picture.
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { fromAvatar, toAvatar, type AvatarStageHandle, type AvatarStageProps } from './avatarTalk';

const PICTURE_WAIT_MS = 15_000;

export function useAvatarStage({ look, view, onReady, onFailed }: AvatarStageProps, ref: Ref<AvatarStageHandle>, send: (text: string) => void) {
  const [page, setPage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const waiting = useRef(new Map<number, (picture: string | null) => void>());
  const count = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    let live = true;
    import('../assets/avatar/page').then((m) => { if (live) setPage(m.AVATAR_PAGE); }).catch(() => { if (live) onFailed?.(); });
    return () => { live = false; for (const done of waiting.current.values()) done(null); waiting.current.clear(); };
  }, []);

  useEffect(() => { if (ready) { send(toAvatar({ type: 'look', look, instant: first.current })); first.current = false; } }, [ready, look]);
  useEffect(() => { if (ready) send(toAvatar({ type: 'view', view })); }, [ready, view]);

  const hear = useCallback((text: unknown) => {
    const m = fromAvatar(text);
    if (!m) return;
    if (m.type === 'ready') { first.current = true; setReady(true); onReady?.(); }
    else if (m.type === 'failed') onFailed?.();
    else { waiting.current.get(m.id)?.(m.picture); waiting.current.delete(m.id); }
  }, [onReady, onFailed]);

  useImperativeHandle(ref, () => ({
    snap: () => new Promise((resolve) => {
      if (!ready) { resolve(null); return; }
      const id = ++count.current;
      const timer = setTimeout(() => { waiting.current.delete(id); resolve(null); }, PICTURE_WAIT_MS);
      waiting.current.set(id, (picture) => { clearTimeout(timer); resolve(picture); });
      send(toAvatar({ type: 'snap', id }));
    }),
  }), [ready]);

  /** The page was thrown away (a phone short of memory): it will say "ready" again after a reload. */
  const lost = useCallback(() => { setReady(false); first.current = true; }, []);
  return { page, hear, lost };
}
