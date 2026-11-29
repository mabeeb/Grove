import { localIsoDate } from './planEngine';
import { ActivityLog } from './streaks';

export interface WeeklyReviewPrompt {
  weekKey: string;
  reason: 'last_session_done' | 'week_ended';
}

type ScheduleDay = { weekday?: string };

function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function mondayOf(date: Date): Date {
  const out = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  out.setDate(out.getDate() - ((out.getDay() + 6) % 7));
  return out;
}

function addDays(date: Date, days: number): Date {
  const out = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  out.setDate(out.getDate() + days);
  return out;
}

export function weekKeyForDate(iso: string): string {
  return localIsoDate(mondayOf(parseIso(iso)));
}

function plannedDatesForWeek(schedule: ScheduleDay[], monday: Date): string[] {
  const weekdays = new Set(schedule.map((day) => day?.weekday).filter(Boolean));
  const dates: string[] = [];
  for (let offset = 0; offset < 7; offset++) {
    const date = addDays(monday, offset);
    const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][(date.getDay() + 6) % 7];
    if (weekdays.has(weekday)) dates.push(localIsoDate(date));
  }
  return dates;
}

export function getWeeklyReviewPrompt(params: {
  schedule: ScheduleDay[];
  activityLog: ActivityLog | null;
  todayIso?: string;
  lastReviewedWeek?: string | null;
}): WeeklyReviewPrompt | null {
  const { schedule, activityLog, todayIso = localIsoDate(), lastReviewedWeek = null } = params;
  if (!Array.isArray(schedule) || schedule.length === 0) return null;
  const today = parseIso(todayIso);
  const currentMonday = mondayOf(today);
  const startMonday = activityLog?.start ? mondayOf(parseIso(activityLog.start)) : currentMonday;
  const done = new Set(Array.isArray(activityLog?.done) ? activityLog.done : []);

  for (let cursor = startMonday; cursor <= currentMonday; cursor = addDays(cursor, 7)) {
    const weekKey = localIsoDate(cursor);
    if (lastReviewedWeek && weekKey <= lastReviewedWeek) continue;
    const planned = plannedDatesForWeek(schedule, cursor);
    if (planned.length === 0) continue;
    const weekEnd = addDays(cursor, 6);
    if (weekEnd < today) {
      return { weekKey, reason: 'week_ended' };
    }
    const lastPlanned = planned[planned.length - 1];
    if (lastPlanned <= todayIso && done.has(lastPlanned)) {
      return { weekKey, reason: 'last_session_done' };
    }
  }
  return null;
}
