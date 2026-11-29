import { localIsoDate } from './planEngine';
import { ActivityLog } from './streaks';

export interface WelcomeBackPrompt {
  lastWorkoutDate: string;
  weeksOff: number;
}

function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function lastActivityDate(log: ActivityLog | null | undefined): string | null {
  const done = Array.isArray(log?.done) ? log.done.filter(Boolean).sort() : [];
  if (done.length > 0) return done[done.length - 1];
  return log?.start || null;
}

export function weeksAway(log: ActivityLog | null | undefined, todayIso: string = localIsoDate()): number {
  const last = lastActivityDate(log);
  if (!last) return 0;
  const today = parseIso(todayIso);
  const start = parseIso(last);
  return Math.max(0, Math.floor((today.getTime() - start.getTime()) / 86400000 / 7));
}

export function getWelcomeBackPrompt(params: {
  activityLog: ActivityLog | null;
  todayIso?: string;
  lastHandled?: string | null;
}): WelcomeBackPrompt | null {
  const { activityLog, todayIso = localIsoDate(), lastHandled = null } = params;
  const lastWorkoutDate = lastActivityDate(activityLog);
  if (!lastWorkoutDate || lastWorkoutDate === lastHandled) return null;
  const weeksOff = weeksAway(activityLog, todayIso);
  if (weeksOff < 2) return null;
  return { lastWorkoutDate, weeksOff };
}
