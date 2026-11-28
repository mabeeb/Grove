import { getData, removeData, saveData, STORAGE_KEYS } from './storage';
import { API_BASE_URL, FormattedScheduleDay, localIsoDate, UserAnswers } from './planEngine';

export interface TodayConditions {
  equipment?: string[];
  quiet?: boolean;
  where?: UserAnswers['where'];
}

export interface TodaySwap {
  from: string;
  to: string;
}

export interface MovedSession {
  from: string;
  to: string;
}

export interface TodaySessionItem {
  id: string;
  name: string;
  dose: string;
  dose_text: string;
  cautions: string[];
  region?: string;
}

export interface TodaySplitPart {
  name: string;
  minutes: number;
  items: TodaySessionItem[];
}

export interface TodayPlanResponse {
  status: 'plan';
  weekday: string;
  level: 'g' | 'm' | 'c';
  plan_id: string;
  day_name: string;
  circuit: boolean;
  chosen_minutes: number;
  minutes: number;
  items: TodaySessionItem[];
  parts: TodaySplitPart[] | null;
  changes: string[];
  feeling_strong_applied: boolean;
  today_only: true;
  development_only?: boolean;
  notes: string[];
}

export interface TodayOtherResponse {
  status: string;
  message?: string;
  weekday?: string;
  next_session?: string;
}

export type TodayApiResponse = TodayPlanResponse | TodayOtherResponse;

export interface SwapOption {
  id: string;
  name: string;
  dose: string;
  dose_text: string;
  difficulty: string;
  compared: 'same difficulty' | 'easier' | 'harder' | string;
}

export interface SwapOptionsResponse {
  status: 'ok' | string;
  weekday?: string;
  exercise_id?: string;
  current?: TodaySessionItem;
  options?: SwapOption[];
  message?: string | null;
}

export interface TodayRequestParams {
  answers: UserAnswers;
  local_date?: string;
  weekday?: string;
  progression?: Record<string, any> | null;
  easier_week?: boolean;
  moved_sessions?: MovedSession[];
  minutes?: number;
  conditions?: TodayConditions;
  swaps?: TodaySwap[];
  feeling_strong?: boolean;
  checkin?: Record<string, any> | null;
  split?: boolean;
}

export interface SwapOptionsParams {
  answers: UserAnswers;
  exercise_id: string;
  local_date?: string;
  weekday?: string;
  progression?: Record<string, any> | null;
  easier_week?: boolean;
  moved_sessions?: MovedSession[];
  conditions?: TodayConditions;
}

export interface TodayOverride {
  date: string; // YYYY-MM-DD: applies only on this date (or week for moved session)
  movedSession?: MovedSession;
  minutes?: number;
  conditions?: TodayConditions;
  swaps?: TodaySwap[];
  feelingStrong?: boolean;
  split?: boolean;
  selectedPart?: 1 | 2;
  result: TodayPlanResponse;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Same as FEELING_STRONG_MIN_ENERGY in Plan templates/today_session.py. */
export const FEELING_STRONG_MIN_ENERGY = 4;

/** What CheckinScreen saves under '@workout_app_last_checkin' (only the fields used here). */
export interface StoredCheckin {
  date?: string;
  body?: string;
  energy?: number | null;
}

export interface TodayCheckin {
  body: string;
  energy: number;
}

/**
 * Today's real check-in, as POST /v1/today expects it, or null when there is no complete
 * check-in for today. Never fills in a missing check-in or a missing energy.
 */
export function todayCheckinForApi(
  lastCheckin: StoredCheckin | null | undefined,
  todayIso: string
): TodayCheckin | null {
  if (!lastCheckin || lastCheckin.date !== todayIso) return null;
  if (typeof lastCheckin.body !== 'string' || !Number.isInteger(lastCheckin.energy)) return null;
  return { body: lastCheckin.body, energy: lastCheckin.energy as number };
}

/**
 * Why "Feeling strong" isn't offered today, or null when it is. Mirrors _feeling_strong_blocked()
 * in Plan templates/today_session.py, which still makes the final call. The app doesn't track
 * easier weeks yet, so that check stays on the server.
 */
export function feelingStrongBlockedReason(
  answers: Partial<UserAnswers>,
  checkin: TodayCheckin | null,
  shorterToday = false
): string | null {
  if (shorterToday) return "today's session is shorter than planned";
  if (
    answers.pregnancy ||
    answers.after_birth ||
    (Array.isArray(answers.red_flags) && answers.red_flags.length > 0) ||
    answers.other_condition ||
    answers.sick_today ||
    (answers.stairs_ok !== undefined && !answers.stairs_ok)
  ) {
    return "your health answers keep today's session as planned";
  }
  if (!checkin) return "do today's check-in first";
  if (checkin.body !== 'fine' || checkin.energy < FEELING_STRONG_MIN_ENERGY) {
    return "today's check-in doesn't say you feel fine with good energy";
  }
  return null;
}

function sanitizeAnswers(answers: UserAnswers): Record<string, any> {
  const body: Record<string, any> = { ...answers };
  if (typeof body.focus_area === 'string') {
    body.focus_area = body.focus_area.trim() ? [body.focus_area.trim()] : [];
  }
  return body;
}

function sanitizeConditions(conditions?: TodayConditions): TodayConditions | undefined {
  if (!conditions) return undefined;
  const out: TodayConditions = {};
  if (Array.isArray(conditions.equipment)) out.equipment = conditions.equipment;
  if (typeof conditions.quiet === 'boolean') out.quiet = conditions.quiet;
  if (conditions.where) out.where = conditions.where;
  return Object.keys(out).length > 0 ? out : undefined;
}

export async function fetchTodaySession(
  params: TodayRequestParams,
  accessToken?: string | null
): Promise<TodayApiResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const payload: Record<string, any> = {
    answers: sanitizeAnswers(params.answers),
    local_date: params.local_date || localIsoDate(),
  };
  if (params.weekday) payload.weekday = params.weekday;
  if (params.progression) payload.progression = params.progression;
  if (typeof params.easier_week === 'boolean') payload.easier_week = params.easier_week;
  if (params.moved_sessions && params.moved_sessions.length > 0) payload.moved_sessions = params.moved_sessions;
  if (typeof params.minutes === 'number') payload.minutes = params.minutes;
  const cleanConditions = sanitizeConditions(params.conditions);
  if (cleanConditions) payload.conditions = cleanConditions;
  if (params.swaps && params.swaps.length > 0) payload.swaps = params.swaps;
  if (typeof params.feeling_strong === 'boolean') payload.feeling_strong = params.feeling_strong;
  if (params.checkin) payload.checkin = params.checkin;
  if (typeof params.split === 'boolean') payload.split = params.split;

  const response = await fetch(`${API_BASE_URL}/v1/today`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Today API returned HTTP ${response.status}`);
  }
  return (await response.json()) as TodayApiResponse;
}

export async function fetchTodaySwapOptions(
  params: SwapOptionsParams,
  accessToken?: string | null
): Promise<SwapOptionsResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const payload: Record<string, any> = {
    answers: sanitizeAnswers(params.answers),
    exercise_id: params.exercise_id,
    local_date: params.local_date || localIsoDate(),
  };
  if (params.weekday) payload.weekday = params.weekday;
  if (params.progression) payload.progression = params.progression;
  if (typeof params.easier_week === 'boolean') payload.easier_week = params.easier_week;
  if (params.moved_sessions && params.moved_sessions.length > 0) payload.moved_sessions = params.moved_sessions;
  const cleanConditions = sanitizeConditions(params.conditions);
  if (cleanConditions) payload.conditions = cleanConditions;

  const response = await fetch(`${API_BASE_URL}/v1/today/swap-options`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Swap options API returned HTTP ${response.status}`);
  }
  return (await response.json()) as SwapOptionsResponse;
}

function weekMondayIso(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return localIsoDate(dt);
}

/** Returns the active today-only override if it still applies today (or later this same week when a session was moved). */
export async function getTodayOverride(todayIso: string = localIsoDate()): Promise<TodayOverride | null> {
  const saved = await getData<TodayOverride>(STORAGE_KEYS.TODAY_OVERRIDE).catch(() => null);
  if (!saved || !saved.date || !saved.result) return null;
  if (saved.date === todayIso) return saved;
  if (saved.movedSession && weekMondayIso(saved.date) === weekMondayIso(todayIso) && saved.date <= todayIso) {
    return saved;
  }
  return null;
}

export async function saveTodayOverride(override: TodayOverride): Promise<void> {
  await saveData(STORAGE_KEYS.TODAY_OVERRIDE, override);
}

export async function clearTodayOverride(): Promise<void> {
  await removeData(STORAGE_KEYS.TODAY_OVERRIDE);
}

/** Rest days from `todayWeekday` through Sunday that do not already have a planned session. */
export function availableMoveTargetDays(schedule: FormattedScheduleDay[], todayWeekday: string): string[] {
  const startIdx = WEEKDAYS.indexOf(todayWeekday);
  if (startIdx === -1) return [];
  const planned = new Set(schedule.map((d) => d.weekday));
  const out: string[] = [];
  for (let i = startIdx; i < WEEKDAYS.length; i++) {
    const wd = WEEKDAYS[i];
    if (!planned.has(wd)) out.push(wd);
  }
  return out;
}

/** Converts an active TodayPlanResponse (including split Part 1 / Part 2) into a FormattedScheduleDay. */
export function toEffectiveScheduleDay(
  result: TodayPlanResponse,
  selectedPart?: 1 | 2
): FormattedScheduleDay {
  if (result.parts && result.parts.length >= 2) {
    const partIndex = selectedPart === 2 ? 1 : 0;
    const part = result.parts[partIndex];
    return {
      weekday: result.weekday,
      name: `${result.day_name} (${part.name})`,
      circuit: result.circuit,
      minutes: part.minutes,
      items: part.items.map((item) => ({
        id: item.id,
        name: item.name,
        dose: item.dose,
        dose_text: item.dose_text,
        cautions: item.cautions || [],
      })),
    };
  }

  return {
    weekday: result.weekday,
    name: result.day_name,
    circuit: result.circuit,
    minutes: result.minutes,
    items: result.items.map((item) => ({
      id: item.id,
      name: item.name,
      dose: item.dose,
      dose_text: item.dose_text,
      cautions: item.cautions || [],
    })),
  };
}

/** Applies a today-only override to a copy of the weekly schedule without mutating the stored plan. */
export function applyOverrideToSchedule(
  baseSchedule: FormattedScheduleDay[],
  override: TodayOverride | null | undefined,
  todayWeekday: string
): {
  schedule: FormattedScheduleDay[];
  todaySession: FormattedScheduleDay | null;
  movedAwayTo: string | null;
} {
  const cloned = baseSchedule.map((d) => ({ ...d, items: [...d.items] }));

  if (!override || override.result.status !== 'plan') {
    const todaySession = cloned.find((d) => d.weekday === todayWeekday) || null;
    return { schedule: cloned, todaySession, movedAwayTo: null };
  }

  const effectiveDay = toEffectiveScheduleDay(override.result, override.selectedPart);

  if (override.movedSession) {
    const { from, to } = override.movedSession;
    const nextSchedule = cloned
      .map((d) => (d.weekday === from ? { ...effectiveDay, weekday: to } : d))
      .sort((a, b) => WEEKDAYS.indexOf(a.weekday) - WEEKDAYS.indexOf(b.weekday));
    const todaySession = nextSchedule.find((d) => d.weekday === todayWeekday) || null;
    return {
      schedule: nextSchedule,
      todaySession,
      movedAwayTo: from === todayWeekday && to !== todayWeekday ? to : null,
    };
  }

  const nextSchedule = cloned.map((d) => (d.weekday === effectiveDay.weekday ? effectiveDay : d));
  const todaySession = nextSchedule.find((d) => d.weekday === todayWeekday) || null;
  return { schedule: nextSchedule, todaySession, movedAwayTo: null };
}