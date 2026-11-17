import { getData, saveData, STORAGE_KEYS } from './storage';
import { API_BASE_URL, PLAN_CACHE_KEY } from './planEngine';

// Focus workouts: one-off sessions for one body area, built by the API with the weekly plan's
// safety rules. They never change the weekly plan, the level or the progression, and earn no points.

export const QUICK_LOG_KEY = '@workout_app_quick_log';

export type FocusWorkoutInfo = { id: string; name: string; focus_area: string; blurb: string };
export type FocusList = { available: boolean; draft: boolean; minutes: number[]; workouts: FocusWorkoutInfo[] };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function localIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export async function loadFocusList(): Promise<FocusList | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/v1/focus-workouts`);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null; // offline or the API isn't running: the library just doesn't show the section
  }
}

export async function buildFocusWorkout(workoutId: string, minutes: number) {
  const answers = await getData(STORAGE_KEYS.USER_ANSWERS);
  if (!answers) {
    return { status: 'no_answers' };
  }

  // A rest day is a day with no session in the saved weekly plan (Home equipment spec, 5.4).
  const plan = await getData(PLAN_CACHE_KEY);
  const schedule: any[] = plan?.schedule || plan?.raw?.formatted_schedule || [];
  const today = WEEKDAYS[(new Date().getDay() + 6) % 7];
  const restDay = schedule.length > 0 && !schedule.some((d: any) => d.weekday === today);

  // Areas that hurt in today's check-in are left out, as in the planned workout.
  const checkin = await getData('@workout_app_last_checkin');
  const checkinToday = checkin?.date === new Date().toISOString().split('T')[0];
  const painAreas: string[] = checkinToday && Array.isArray(checkin?.pain_areas) ? checkin.pain_areas : [];

  const response = await fetch(`${API_BASE_URL}/v1/focus-workouts/${workoutId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers, minutes, local_date: localIsoDate(), rest_day: restDay, pain_areas: painAreas }),
  });
  if (!response.ok) {
    throw new Error(`Focus workout API returned HTTP ${response.status}`);
  }
  return await response.json();
}

// Kept apart from the planned-workout log: a focus workout never counts toward the plan or points.
export async function logFocusWorkout(entry: Record<string, any>) {
  const log = (await getData(QUICK_LOG_KEY)) || [];
  const next = [...(Array.isArray(log) ? log : []), { type: 'focus', ...entry }].slice(-30);
  await saveData(QUICK_LOG_KEY, next);
}
