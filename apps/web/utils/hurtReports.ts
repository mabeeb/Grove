// "Something hurts" taps, counted for each exercise so staff notice one that hurts many people. The
// server keeps them without the person (apps/api/safety.py). Offline taps wait here, up to 14 days.
import { authFetch, getStoredAuth } from './auth';
import { API_BASE_URL } from './planEngine';
import { getData, saveData } from './storage';

interface Tap { exercise_id: string; area: string; strong: boolean; at: number }
const KEY = '@workout_app_hurt_taps';
const KEEP_SECONDS = 14 * 86400;

let queue: Promise<unknown> = Promise.resolve();
function inTurn(task: () => Promise<void>): Promise<void> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function send(): Promise<void> {
  const waiting = (await getData<Tap[]>(KEY).catch(() => null)) ?? [];
  const token = (await getStoredAuth().catch(() => null))?.accessToken;
  if (!waiting.length || !token) return;
  const left: Tap[] = [];
  for (const tap of waiting) {
    if (Date.now() / 1000 - tap.at > KEEP_SECONDS) continue;
    const res = await authFetch(`${API_BASE_URL}/v1/safety/hurt`, token, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(tap),
    }).catch(() => null);
    // Offline or the server is busy: keep it. A tap the server refuses will never be accepted.
    if (!res || res.status >= 500 || res.status === 429 || res.status === 401) left.push(tap);
  }
  await saveData(KEY, left);
}

export function reportHurt(exerciseId: string, area: string, strong: boolean): Promise<void> {
  return inTurn(async () => {
    const waiting = (await getData<Tap[]>(KEY).catch(() => null)) ?? [];
    await saveData(KEY, [...waiting, { exercise_id: exerciseId, area, strong, at: Math.floor(Date.now() / 1000) }].slice(-50));
    await send();
  });
}

/** When the app opens: whatever couldn't be sent before. */
export const sendWaitingHurtReports = () => inTurn(send);
