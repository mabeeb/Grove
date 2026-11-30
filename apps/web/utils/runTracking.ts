import { localIsoDate } from './planEngine';
import { getData, saveData, STORAGE_KEYS } from './storage';

export type RunMode = 'walk' | 'jog';
export type RunKind = 'walk' | 'intervals';

export interface RunInterval {
  mode: RunMode;
  seconds: number;
}

export interface RunPlan {
  kind: RunKind;
  title: string;
  note: string;
  totalSeconds: number;
  intervals: RunInterval[];
}

export interface RunCue {
  at: number;
  text: string;
}

export interface RunPoint {
  latitude: number;
  longitude: number;
}

export interface RunSummary {
  id: string;
  date: string;
  title: string;
  seconds: number;
  meters: number;
  intervalsDone: number;
  rating: 'too_easy' | 'just_right' | 'too_hard' | null;
  route: RunPoint[];
}

export interface AutoPauseState {
  slowSince: number | null;
  autoPaused: boolean;
}

export const AUTO_PAUSE_SPEED_MPS = 0.35;
export const AUTO_PAUSE_WAIT_MS = 10000;

function cap(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export function parseRunMinutes(doseText: string | null | undefined, fallbackMinutes: number): number {
  const text = String(doseText || '');
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(?:min|minute)/i);
  const minutes = match ? Number(match[1].replace(',', '.')) : fallbackMinutes;
  return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : Math.max(1, Math.round(fallbackMinutes));
}

function intervalPattern(level: string | null | undefined): RunInterval[] {
  if (level === 'c') return [{ mode: 'jog', seconds: 120 }, { mode: 'walk', seconds: 60 }];
  return [{ mode: 'jog', seconds: 60 }, { mode: 'walk', seconds: 120 }];
}

function fillIntervals(totalSeconds: number, pattern: RunInterval[]): RunInterval[] {
  if (totalSeconds <= 0) return [];
  const out: RunInterval[] = [];
  let left = totalSeconds;
  let index = 0;
  while (left > 0) {
    const block = pattern[index % pattern.length];
    const seconds = Math.min(block.seconds, left);
    if (seconds >= 15) out.push({ mode: block.mode, seconds });
    else if (out.length > 0) out[out.length - 1] = { ...out[out.length - 1], seconds: out[out.length - 1].seconds + seconds };
    else out.push({ mode: block.mode, seconds });
    left -= seconds;
    index += 1;
  }
  return out;
}

export function makeRunPlan(input: {
  itemId?: string | null;
  itemName?: string | null;
  doseText?: string | null;
  planLevel?: string | null;
  fallbackMinutes?: number;
}): RunPlan {
  const name = input.itemName || 'Walk';
  const id = input.itemId || '';
  const intervalsKind = /walk[- ]?jog/i.test(id) || /walk[- ]?jog|interval/i.test(name);
  const minutes = parseRunMinutes(input.doseText, input.fallbackMinutes ?? 20);
  const totalSeconds = minutes * 60;
  if (!intervalsKind) {
    return {
      kind: 'walk',
      title: name,
      note: `${minutes} min walk`,
      totalSeconds,
      intervals: [{ mode: 'walk', seconds: totalSeconds }],
    };
  }
  const intervals = fillIntervals(totalSeconds, intervalPattern(input.planLevel));
  const firstJog = intervals.find((item) => item.mode === 'jog')?.seconds ?? 60;
  const firstWalk = intervals.find((item) => item.mode === 'walk')?.seconds ?? 120;
  return {
    kind: 'intervals',
    title: name,
    note: `${Math.round(firstJog / 60)} min jog, ${Math.round(firstWalk / 60)} min walk`,
    totalSeconds,
    intervals,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatPace(seconds: number, meters: number): string {
  if (!Number.isFinite(meters) || meters < 20 || seconds <= 0) return '--';
  const perKm = seconds / (meters / 1000);
  return `${formatDuration(perKm)} /km`;
}

export function haversineMeters(a: RunPoint, b: RunPoint): number {
  const radius = 6371000;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const value = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * radius * Math.asin(Math.min(1, Math.sqrt(value)));
}

export function routeDistanceMeters(points: RunPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) total += haversineMeters(points[index - 1], points[index]);
  return total;
}

function spokenAmount(seconds: number): string {
  if (seconds % 60 === 0) {
    const minutes = seconds / 60;
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  return `${Math.round(seconds)} seconds`;
}

function spokenInterval(interval: RunInterval): string {
  return `${cap(interval.mode)} for ${spokenAmount(interval.seconds)}`;
}

export function cuesForPlan(plan: RunPlan): RunCue[] {
  const cues: RunCue[] = [];
  let at = 0;
  plan.intervals.forEach((interval, index) => {
    const last = index === plan.intervals.length - 1;
    cues.push({ at, text: `${last ? 'Last interval. ' : ''}${spokenInterval(interval)}` });
    at += interval.seconds;
  });
  const halfway = Math.floor(plan.totalSeconds / 2);
  if (halfway > 0) cues.push({ at: halfway, text: 'Halfway. Slow down so you can still talk.' });
  if (plan.totalSeconds > 0) cues.push({ at: plan.totalSeconds, text: 'Done. Walk slowly to cool down.' });
  const merged: RunCue[] = [];
  for (const cue of cues.sort((a, b) => a.at - b.at)) {
    const previous = merged[merged.length - 1];
    if (previous && previous.at === cue.at) previous.text = `${previous.text} ${cue.text}`;
    else merged.push({ ...cue });
  }
  return merged;
}

export function currentInterval(plan: RunPlan, elapsedSeconds: number): {
  interval: RunInterval;
  index: number;
  remaining: number;
  next: RunInterval | null;
} | null {
  if (!plan.intervals.length) return null;
  let at = 0;
  for (let index = 0; index < plan.intervals.length; index += 1) {
    const interval = plan.intervals[index];
    if (elapsedSeconds < at + interval.seconds) {
      return {
        interval,
        index,
        remaining: Math.max(0, at + interval.seconds - elapsedSeconds),
        next: plan.intervals[index + 1] || null,
      };
    }
    at += interval.seconds;
  }
  const lastIndex = plan.intervals.length - 1;
  return {
    interval: plan.intervals[lastIndex],
    index: lastIndex,
    remaining: 0,
    next: null,
  };
}

export function intervalsCompleted(plan: RunPlan, elapsedSeconds: number): number {
  let at = 0;
  let done = 0;
  for (const interval of plan.intervals) {
    at += interval.seconds;
    if (elapsedSeconds >= at) done += 1;
  }
  return done;
}

export function autoPauseUpdate(
  state: AutoPauseState,
  input: { nowMs: number; speedMps: number | null; running: boolean }
): { state: AutoPauseState; change: 'paused' | 'resumed' | null } {
  if (!input.running) return { state, change: null };
  if (input.speedMps === null || !Number.isFinite(input.speedMps)) return { state, change: null };
  if (input.speedMps < AUTO_PAUSE_SPEED_MPS) {
    if (state.autoPaused) return { state, change: null };
    if (state.slowSince === null) return { state: { ...state, slowSince: input.nowMs }, change: null };
    if (input.nowMs - state.slowSince >= AUTO_PAUSE_WAIT_MS) {
      return { state: { slowSince: state.slowSince, autoPaused: true }, change: 'paused' };
    }
    return { state, change: null };
  }
  if (state.autoPaused) {
    return { state: { slowSince: null, autoPaused: false }, change: 'resumed' };
  }
  return { state: { slowSince: null, autoPaused: false }, change: null };
}

export async function saveRunSummary(
  input: Omit<RunSummary, 'id' | 'date' | 'route'> & { route?: RunPoint[]; now?: Date }
): Promise<RunSummary> {
  const now = input.now || new Date();
  const route = (input.route || []).slice(-800);
  const summary: RunSummary = {
    id: `run-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    date: localIsoDate(now),
    title: input.title,
    seconds: input.seconds,
    meters: input.meters,
    intervalsDone: input.intervalsDone,
    rating: input.rating,
    route,
  };
  const current = await getData<RunSummary[]>(STORAGE_KEYS.RUNS).catch(() => null);
  await saveData(STORAGE_KEYS.RUNS, [summary, ...(Array.isArray(current) ? current : [])].slice(0, 40));
  return summary;
}

export async function getRunSummaries(): Promise<RunSummary[]> {
  const saved = await getData<RunSummary[]>(STORAGE_KEYS.RUNS).catch(() => null);
  return Array.isArray(saved) ? saved : [];
}
