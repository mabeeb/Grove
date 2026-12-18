// What else must happen on this phone when someone signs out. Kept apart from UserContext, so the
// account code doesn't need the notifications package.
type Task = () => Promise<string | null>;
let task: Task | null = null;

/** utils/news.ts: stop the alerts here and return this phone's push address. */
export function whenSigningOut(next: Task) {
  task = next;
}

export async function tellSigningOut(): Promise<string | null> {
  return task ? task().catch(() => null) : null;
}
