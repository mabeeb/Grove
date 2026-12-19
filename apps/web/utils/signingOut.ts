// What else must happen on this phone when someone signs out. Kept apart from UserContext, so the
// account code doesn't need the notifications package.
type Task = () => Promise<string | null>;
let task: Task | null = null;

/** utils/news.ts: stop the alerts here and return this phone's push address. */
export function whenSigningOut(next: Task) {
  task = next;
}

// What this phone alone knows about the person (reminders, photo files). Also run when someone else
// signs in on a phone that wasn't signed out properly.
const forgetters = new Set<() => Promise<unknown>>();
export function whenForgetting(forget: () => Promise<unknown>) {
  forgetters.add(forget);
}

export async function forgetPerson(): Promise<void> {
  await Promise.all([...forgetters].map((forget) => forget().catch(() => null)));
}

export async function tellSigningOut(): Promise<string | null> {
  return task ? task().catch(() => null) : null;
}
