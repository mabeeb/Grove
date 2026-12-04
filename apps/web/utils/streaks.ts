// Streaks (owner decision, 23 Nov 2026). The phone keeps a small activity record: the day the
// plan started, the days a workout was finished, and the days the check-in turned into a rest day
// for health ("protected": they never break a streak). The rules run in the API
// (`Decision Model/streaks.py`, POST /v1/streaks); the last answer is kept for offline use.
import { getData, saveData, STORAGE_KEYS } from './storage';
import { API_BASE_URL, localIsoDate } from './planEngine';
import { awardStreakBonuses } from './points';

export interface ActivityLog {
  start: string | null;       // YYYY-MM-DD: the first day with a plan
  done: string[];              // days a workout was finished
  protected: string[];         // days the check-in turned into a rest day for health
  goalWeeks: number | null;    // the streak goal: 2, 4 or 8 weeks, or none
}

export interface HistoryDay { date: string; planned: boolean; done: boolean; protected: boolean }

export interface StreakResult {
  status: 'ok';
  session_streak: number;
  best_session_streak: number;
  week_streak: number;
  best_week_streak: number;
  at_risk: boolean;
  today: { planned: boolean; done: boolean; protected: boolean };
  this_week: { planned: number; done: number; protected: number; left: number };
  goal: { weeks: number; progress: number; reached: boolean } | null;
  message: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const EMPTY: ActivityLog = { start: null, done: [], protected: [], goalWeeks: null };
const HISTORY_DAYS = 365;

export async function getActivity(): Promise<ActivityLog> {
  const saved = await getData<ActivityLog>(STORAGE_KEYS.ACTIVITY).catch(() => null);
  return { ...EMPTY, ...(saved || {}) };
}

async function update(change: (log: ActivityLog) => void): Promise<ActivityLog> {
  const log = await getActivity();
  change(log);
  await saveData(STORAGE_KEYS.ACTIVITY, log);
  return log;
}

function addDay(list: string[], day: string): string[] {
  return list.includes(day) ? list : [...list, day].sort().slice(-HISTORY_DAYS * 2);
}

export function startTracking(day: string = localIsoDate()) {
  return update((log) => { if (!log.start) log.start = day; });
}

export function recordWorkoutDone(day: string = localIsoDate()) {
  return update((log) => {
    if (!log.start) log.start = day;
    log.done = addDay(log.done, day);
  });
}

export function recordProtectedDay(day: string = localIsoDate()) {
  return update((log) => {
    if (!log.start) log.start = day;
    log.protected = addDay(log.protected, day);
  });
}

export function setStreakGoal(goalWeeks: number | null) {
  return update((log) => {
    if (!log.start) log.start = localIsoDate();
    log.goalWeeks = goalWeeks;
  });
}

export function isWorkoutDoneToday(
  log: Pick<ActivityLog, 'done'> | null | undefined,
  today: string = localIsoDate()
): boolean {
  return Array.isArray(log?.done) && log.done.includes(today);
}

export function countDoneThisWeek(
  log: Pick<ActivityLog, 'done'> | null | undefined,
  today: string = localIsoDate()
): number {
  if (!Array.isArray(log?.done) || log.done.length === 0) return 0;
  const end = parseDay(today);
  const monday = new Date(end);
  monday.setDate(end.getDate() - ((end.getDay() + 6) % 7));
  const doneSet = new Set(log.done);
  let count = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = localIsoDate(d);
    if (iso <= today && doneSet.has(iso)) count++;
  }
  return count;
}

function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function weekdayOf(day: Date): string {
  return WEEKDAYS[(day.getDay() + 6) % 7];
}

/** The history the API needs: every planned day from the plan's start (at most a year back) to the
 *  end of this week, plus any day with a finished workout. `trainingDays` are the plan's weekdays
 *  (Mon..Sun). Pure: no storage, so it can be tested. */
export function buildHistory(trainingDays: string[], log: ActivityLog, today: string): HistoryDay[] {
  if (!log.start) return [];
  const end = parseDay(today);
  const endOfWeek = new Date(end);
  endOfWeek.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7)));
  const first = new Date(end);
  first.setDate(end.getDate() - (HISTORY_DAYS - 1));
  const start = parseDay(log.start) > first ? parseDay(log.start) : first;
  const planned = new Set(trainingDays);
  const done = new Set(log.done);
  const prot = new Set(log.protected);
  const out: HistoryDay[] = [];
  for (let d = new Date(start); d <= endOfWeek; d.setDate(d.getDate() + 1)) {
    const iso = localIsoDate(d);
    const isPlanned = planned.has(weekdayOf(d));
    const isDone = done.has(iso) && d <= end;
    if (isPlanned || isDone) {
      out.push({ date: iso, planned: isPlanned, done: isDone, protected: prot.has(iso) && !isDone });
    }
  }
  return out;
}

export async function fetchStreaks(trainingDays: string[], today: string = localIsoDate()): Promise<StreakResult | null> {
  const log = await getActivity();
  if (!log.start) return null;
  const history = buildHistory(trainingDays, log, today);
  try {
    const response = await fetch(`${API_BASE_URL}/v1/streaks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history, local_date: today, goal_weeks: log.goalWeeks }),
    });
    if (!response.ok) throw new Error(`streaks: ${response.status}`);
    const result = (await response.json()) as StreakResult;
    await saveData(STORAGE_KEYS.STREAKS_CACHE, result).catch(() => {});
    // Streak bonuses come from a fresh server answer only, never from the offline copy.
    if (result?.status === 'ok') await awardStreakBonuses(result, today).catch(() => []);
    return result;
  } catch {
    // Offline or the server is down: show the last streak we had.
    return getData<StreakResult>(STORAGE_KEYS.STREAKS_CACHE).catch(() => null);
  }
}