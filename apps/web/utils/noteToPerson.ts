// One short message that stays on the screen while the app moves between signed in and signed out
// (components/AppNotices.tsx draws it). It goes away when it's closed.
import { useSyncExternalStore } from 'react';

let note: string | null = null;
const listeners = new Set<() => void>();

export function tellPerson(text: string | null) {
  note = text;
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => { listeners.delete(tell); };
};

export const useNoteToPerson = () => useSyncExternalStore(subscribe, () => note, () => null);
