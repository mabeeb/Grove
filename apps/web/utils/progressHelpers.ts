import { localIsoDate } from './planEngine';
import { ActivityLog } from './streaks';
import { Level } from './weeklyProgression';

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const FULL_DAY: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const GOAL_OPTIONS: { label: string; weeks: number | null }[] = [
  { label: 'Off', weeks: null },
  { label: '2 weeks', weeks: 2 },
  { label: '4 weeks', weeks: 4 },
  { label: '8 weeks', weeks: 8 },
];

export const LEVEL_ROADMAP: {
  level: Level;
  title: string;
  stepsRange: string;
  setsSummary: string;
  detail: string;
}[] = [
  {
    level: 'g',
    title: 'Gentle',
    stepsRange: 'Steps 1 – 3',
    setsSummary: '1 to 3 sets per exercise',
    detail: 'Calm, joint-friendly pace with clear caps (up to 12 reps or 30s).',
  },
  {
    level: 'm',
    title: 'Moderate',
    stepsRange: 'Steps 1 – 6',
    setsSummary: '2 to 6 sets per exercise',
    detail: 'Builds steady strength and stamina one set at a time after 4-week holds.',
  },
  {
    level: 'c',
    title: 'Challenging',
    stepsRange: 'Steps 1 – 3+',
    setsSummary: '3+ sets · harder moves',
    detail: 'Higher volume and harder move variations once Moderate is complete.',
  },
];

export interface CalendarCell {
  key: string;
  dayNumber: number | null;
  iso: string | null;
  weekday: string | null;
}

export interface HistoryEntry {
  iso: string;
  kind: 'done' | 'protected';
  dateLabel: string;
  sessionTitle: string;
  subtitle: string;
}

export interface HistoryWeekGroup {
  weekStartIso: string;
  weekLabel: string;
  entries: HistoryEntry[];
}

export function parseLocalIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatReadableDate(iso: string): string {
  const d = parseLocalIso(iso);
  const weekday = FULL_DAY[WEEKDAYS[(d.getDay() + 6) % 7]];
  return `${weekday}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)}`;
}

export function weekStartIsoOf(iso: string): string {
  const d = parseLocalIso(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localIsoDate(d);
}

export function formatWeekHeading(weekStartIso: string, todayIso: string): string {
  const currentWeekStart = weekStartIsoOf(todayIso);
  if (weekStartIso === currentWeekStart) return 'This week';
  const d = parseLocalIso(weekStartIso);
  return `Week of ${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)}`;
}

/** Builds a Monday-first month grid with leading and trailing blank cells so every row has 7 slots. */
export function buildMonthRows(year: number, month: number): CalendarCell[][] {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalSlots = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalSlots; i++) {
    const dayNumber = i - startOffset + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      cells.push({ key: `blank-${i}`, dayNumber: null, iso: null, weekday: null });
    } else {
      const date = new Date(year, month, dayNumber);
      const iso = localIsoDate(date);
      const weekday = WEEKDAYS[(date.getDay() + 6) % 7];
      cells.push({ key: iso, dayNumber, iso, weekday });
    }
  }

  const rows: CalendarCell[][] = [];
  for (let r = 0; r < cells.length; r += 7) {
    rows.push(cells.slice(r, r + 7));
  }
  return rows;
}

/** Groups completed workouts and protected health rest days into Monday-start weeks (newest first). */
export function groupHistoryByWeek(
  log: Pick<ActivityLog, 'done' | 'protected'> | null,
  schedule: ReadonlyArray<{ weekday: string; name: string; minutes: number }>,
  levelName: string,
  currentStep: number,
  todayIso: string
): HistoryWeekGroup[] {
  if (!log) return [];
  const byDate = new Map<string, 'done' | 'protected'>();
  for (const iso of log.protected) byDate.set(iso, 'protected');
  for (const iso of log.done) byDate.set(iso, 'done');

  const sortedDates = Array.from(byDate.keys()).sort((a, b) => (a < b ? 1 : -1));
  const groupsMap = new Map<string, HistoryEntry[]>();

  for (const iso of sortedDates) {
    const kind = byDate.get(iso)!;
    const d = parseLocalIso(iso);
    const shortWeekday = WEEKDAYS[(d.getDay() + 6) % 7];
    const planned = schedule.find((s) => s.weekday === shortWeekday);

    const entry: HistoryEntry =
      kind === 'done'
        ? {
            iso,
            kind: 'done',
            dateLabel: formatReadableDate(iso),
            sessionTitle: planned ? planned.name : 'Workout completed',
            subtitle: planned
              ? `${Math.round(planned.minutes)} min · ${levelName} Step ${currentStep}`
              : `${levelName} Step ${currentStep}`,
          }
        : {
            iso,
            kind: 'protected',
            dateLabel: formatReadableDate(iso),
            sessionTitle: 'Protected rest day',
            subtitle: 'Rest day for your health · streak kept safe',
          };

    const wk = weekStartIsoOf(iso);
    const list = groupsMap.get(wk) ?? [];
    list.push(entry);
    groupsMap.set(wk, list);
  }

  return Array.from(groupsMap.entries()).map(([weekStartIso, entries]) => ({
    weekStartIso,
    weekLabel: formatWeekHeading(weekStartIso, todayIso),
    entries,
  }));
}