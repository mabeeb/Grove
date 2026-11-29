import { API_BASE_URL, localIsoDate, UserAnswers } from './planEngine';
import { getData, saveData, STORAGE_KEYS } from './storage';
import { initialState, Level, ProgressionState, Rating } from './weeklyProgression';

export interface ReturnAfterBreakResult {
  status: 'ok';
  state: ProgressionState;
  change: 'none' | 'down';
  weeks_off: number;
  steps_back?: number | null;
  level_changed?: boolean;
}

export interface CloseWeekResult {
  status: 'ok';
  state: ProgressionState;
  review_recorded: boolean;
  rating: Rating | null;
  completed_week: number;
  completed_week_type: 'regular' | 'easier';
  change: 'none' | 'up' | 'down';
  change_kind: 'more_sets' | 'next_level' | 'harder' | null;
  change_reason: string;
  effective_next_week: boolean;
  next_week_type: 'regular' | 'easier';
  region_changes: Record<string, string>;
  limits?: Record<string, number | string | null>;
  next_week_policy?: Record<string, unknown>;
}

function makeClientId(): string {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function getClientId(): Promise<string> {
  const saved = await getData<string>(STORAGE_KEYS.PROGRESSION_CLIENT_ID).catch(() => null);
  if (typeof saved === 'string' && saved.trim()) return saved.trim();
  const created = makeClientId();
  await saveData(STORAGE_KEYS.PROGRESSION_CLIENT_ID, created).catch(() => {});
  return created;
}

export async function getLocalProgressionState(): Promise<ProgressionState | null> {
  const saved = await getData<ProgressionState>(STORAGE_KEYS.PROGRESSION_STATE).catch(() => null);
  return saved && typeof saved.level === 'string' ? saved : null;
}

export async function saveLocalProgressionState(state: ProgressionState): Promise<void> {
  await saveData(STORAGE_KEYS.PROGRESSION_STATE, state).catch(() => {});
}

export async function fetchServerProgressionState(
  clientId: string,
  fetchImpl: typeof fetch = fetch
): Promise<ProgressionState | null> {
  try {
    const response = await fetchImpl(`${API_BASE_URL}/v1/progression/state?client_id=${encodeURIComponent(clientId)}`, {
      headers: { 'X-Client-Id': clientId },
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.status === 'ok' && data?.state?.level ? (data.state as ProgressionState) : null;
  } catch {
    return null;
  }
}

export async function getProgressionState(fetchImpl: typeof fetch = fetch): Promise<ProgressionState | null> {
  const local = await getLocalProgressionState();
  if (local) return local;
  const clientId = await getClientId();
  const server = await fetchServerProgressionState(clientId, fetchImpl);
  if (server) await saveLocalProgressionState(server);
  return server;
}

export async function ensureProgressionState(
  answers: UserAnswers,
  level: Level = 'g',
  fetchImpl: typeof fetch = fetch
): Promise<ProgressionState> {
  const existing = await getProgressionState(fetchImpl);
  if (existing) return existing;
  const clientId = await getClientId();
  try {
    const response = await fetchImpl(`${API_BASE_URL}/v1/progression/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId },
      body: JSON.stringify({ answers, local_date: localIsoDate(), client_id: clientId }),
    });
    if (response.ok) {
      const data = await response.json();
      if (data?.status === 'ok' && data?.state?.level) {
        const state = data.state as ProgressionState;
        await saveLocalProgressionState(state);
        return state;
      }
    }
  } catch {
    return fallBackToLocalState(level);
  }
  return fallBackToLocalState(level);
}

async function fallBackToLocalState(level: Level): Promise<ProgressionState> {
  const state = initialState(level, 1);
  await saveLocalProgressionState(state);
  return state;
}

export async function closeWeekProgression(params: {
  answers: UserAnswers;
  state: ProgressionState;
  rating: Rating | null;
  region_ratings?: Partial<Record<'upper' | 'lower' | 'core', Rating>>;
  fetchImpl?: typeof fetch;
}): Promise<CloseWeekResult> {
  const { answers, state, rating, region_ratings = {}, fetchImpl = fetch } = params;
  const clientId = await getClientId();
  const response = await fetchImpl(`${API_BASE_URL}/v1/progression/close-week`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId },
    body: JSON.stringify({
      answers,
      state,
      rating,
      region_ratings,
      local_date: localIsoDate(),
      client_id: clientId,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.status !== 'ok' || !data?.state?.level) {
    throw new Error(data?.detail || data?.error || `Weekly review failed (HTTP ${response.status})`);
  }
  const result = data as CloseWeekResult;
  await saveLocalProgressionState(result.state);
  return result;
}

export async function returnAfterBreakProgression(params: {
  state: ProgressionState;
  lastWorkoutDate: string;
  fetchImpl?: typeof fetch;
}): Promise<ReturnAfterBreakResult> {
  const { state, lastWorkoutDate, fetchImpl = fetch } = params;
  const clientId = await getClientId();
  const response = await fetchImpl(`${API_BASE_URL}/v1/progression/return`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client-Id': clientId },
    body: JSON.stringify({
      state,
      last_workout_date: lastWorkoutDate,
      local_date: localIsoDate(),
      client_id: clientId,
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.status !== 'ok' || !data?.state?.level) {
    throw new Error(data?.detail || data?.error || `Welcome back failed (HTTP ${response.status})`);
  }
  const result = data as ReturnAfterBreakResult;
  await saveLocalProgressionState(result.state);
  return result;
}

export async function getLastReviewedWeek(): Promise<string | null> {
  return getData<string>(STORAGE_KEYS.LAST_REVIEWED_WEEK).catch(() => null);
}

export async function markReviewedWeek(weekKey: string): Promise<void> {
  await saveData(STORAGE_KEYS.LAST_REVIEWED_WEEK, weekKey).catch(() => {});
}

export async function getLastReturnHandled(): Promise<string | null> {
  return getData<string>(STORAGE_KEYS.LAST_RETURN_HANDLED).catch(() => null);
}

export async function markReturnHandled(lastWorkoutDate: string): Promise<void> {
  await saveData(STORAGE_KEYS.LAST_RETURN_HANDLED, lastWorkoutDate).catch(() => {});
}
