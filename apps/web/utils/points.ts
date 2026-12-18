// Points (04 UI map, Batch D). The owner's approved table, 28 Nov 2026 (`Backend and database.md`
// section 8), confirmed again on 4 Dec 2026 ("removing the mark cap and making
// it harder to get points"): there is NO fixed weekly maximum, every action keeps its own limit, and
// only the week streak bonus grows. A perfect first week with 3 planned days is 96 points; after a
// year of full weeks it is 111 (both checked in points.test.ts).
//
// The phone keeps a small ledger. Every award has an id, so it is counted once ("first read",
// "first pass", one session a day), and weekly limits are counted per points week: Monday 00:00
// to Sunday in Nigeria time (WAT), the leaderboard week (`Backend and database.md` section 8).
// The ledger is synced to the account like every other key (utils/cloudSync.ts). For the leaderboard
// the server works every award out again (`Decision Model/points.py`, `apps/api/leaderboard.py`);
// pointsParity.test.ts checks that both sides give the same answers.
import { localIsoDate } from './planEngine';
import { getData, saveData, STORAGE_KEYS } from './storage';
import { weekKeyForDate } from './weeklyReview';

// 'walk' (a rest-day walk or movement break) is in the approved table, but nothing in the app can
// log one yet, so nothing awards it and the Points tab doesn't offer it (04 map, Batch D item 2).
export type PointsKind = 'session' | 'session_streak' | 'week_streak' | 'checkin' | 'walk' | 'review' | 'lesson' | 'quiz';

export interface PointsEvent {
  id: string;
  kind: PointsKind;
  points: number;
  week: string; // the points week (Monday, WAT) it counts toward
  date: string; // the local day it was earned
  streak?: number; // week streak bonus only: the week streak it was given for
  // For the server's own check (18 Dec 2026); missing from older entries.
  at?: number; // when it was earned, in ms
  days?: number; // sessions only: the plan's days a week
  open?: number; // sessions only: how long it was open, in seconds
  planned?: number; // sessions only: how long it was planned to take, in seconds
  rating?: string; // weekly reviews only: the answer and what it changed, for the staff totals
  change?: string;
}

export interface PointsLedger {
  events: PointsEvent[];
  carried: number; // points from old events that were pruned, so the all-time total stays right
}

export interface Award {
  id: string;
  kind: PointsKind;
  points: number;
  weekLimit?: number; // overrides the usual limit (planned sessions: the plan's days)
  weekPoints?: number; // the most this kind can earn in a week, whatever the count
  streak?: number;
  days?: number;
  time?: SessionTime;
  review?: { rating: string; change: string };
}

/** How long a session was open and how long it was planned to take, in seconds. */
export interface SessionTime {
  open: number;
  planned: number;
}

/** Approved values (owner, 28 Nov 2026). Opening the app, extra workouts, "Make it harder",
 *  pushing through pain, food scans, photos, runs, reminders and tips earn nothing. */
export const POINTS = {
  sessionWeek: 60, // shared by the planned sessions of a week
  sessionStreakBonus: 1,
  checkin: 1,
  walk: 2,
  review: 3,
  lesson: 2,
  quiz: 3,
} as const;

/** The session streak needs to be at least this long (including today's session) for the +1. */
export const SESSION_STREAK_MIN = 3;

/** Limits that never change; check-ins, lessons and quizzes have theirs in PointsRules. */
const WEEKLY_LIMITS: Partial<Record<PointsKind, number>> = { walk: 3, review: 1, week_streak: 1 };

/** The values the Super admin can change (admin, Settings), each from a Monday. The same keys as
 *  RULES in `Decision Model/points.py`. */
export interface PointsRules {
  session_week: number;
  checkin: number;
  checkin_limit: number;
  review: number;
  lesson: number;
  lesson_limit: number;
  quiz: number;
  quiz_limit: number;
}

export const DEFAULT_RULES: PointsRules = {
  session_week: POINTS.sessionWeek,
  checkin: POINTS.checkin,
  checkin_limit: 6,
  review: POINTS.review,
  lesson: POINTS.lesson,
  lesson_limit: 3,
  quiz: POINTS.quiz,
  quiz_limit: 3,
};

let versions: { from: string; rules: PointsRules }[] = [];
/** utils/appConfig.ts sets these from the server; until then the approved values count. */
export function setPointsVersions(next: { from: string; rules: PointsRules }[]) {
  versions = [...next].sort((a, b) => (a.from < b.from ? -1 : 1));
}

/** The values of a points week (its Monday): the latest ones that have started. */
export function rulesFor(week: string = pointsWeekKey()): PointsRules {
  const started = versions.filter((v) => v.from <= week).pop();
  return started ? { ...DEFAULT_RULES, ...started.rules } : DEFAULT_RULES;
}

/** How many times a week a kind earns points, if it has a limit. */
export function weeklyLimit(kind: PointsKind, rules: PointsRules = rulesFor()): number | undefined {
  if (kind === 'checkin') return rules.checkin_limit;
  if (kind === 'lesson') return rules.lesson_limit;
  if (kind === 'quiz') return rules.quiz_limit;
  return WEEKLY_LIMITS[kind];
}

const KEEP_DAYS = 400;
const EMPTY: PointsLedger = { events: [], carried: 0 };

/** Points for one planned session: 60 a week split over the planned days (1 = 60, 2 = 30, 3 = 20,
 *  4 = 15, 5 = 12). The engine plans 2 to 5 days; anything else is clamped. */
export function sessionPoints(days: number, rules: PointsRules = rulesFor()): number {
  const d = Math.min(5, Math.max(1, Math.round(Number(days) || 1)));
  return Math.floor(rules.session_week / d);
}

/** Week streak bonus: 5, plus 1 for every 4 weeks of the current week streak. No top limit. */
export function weekStreakBonus(weekStreak: number): number {
  if (!Number.isFinite(weekStreak) || weekStreak < 1) return 0;
  return 5 + Math.floor(weekStreak / 4);
}

/** The first week streak that earns the next step up of the bonus (5 -> 6 at week 4, 7 at week 8). */
export function nextBonusStepWeek(weekStreak: number): number {
  return (Math.floor(Math.max(0, weekStreak) / 4) + 1) * 4;
}

/** The points week: the Monday (YYYY-MM-DD) of the Monday-to-Sunday week in Nigeria time.
 *  WAT is UTC+1 all year (no daylight saving), so no time zone library is needed. */
export function pointsWeekKey(now: Date = new Date()): string {
  const wat = new Date(now.getTime() + 60 * 60 * 1000);
  const offset = (wat.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(wat.getUTCFullYear(), wat.getUTCMonth(), wat.getUTCDate() - offset));
  return monday.toISOString().slice(0, 10);
}

function normalise(saved: Partial<PointsLedger> | null | undefined): PointsLedger {
  return {
    events: Array.isArray(saved?.events) ? saved!.events.filter((e) => e && typeof e.id === 'string') : [],
    carried: typeof saved?.carried === 'number' && Number.isFinite(saved.carried) ? saved.carried : 0,
  };
}

/** Pure: add an award if it hasn't been given before and its weekly limit isn't reached. */
export function applyAward(
  ledger: PointsLedger,
  award: Award,
  now: Date = new Date()
): { ledger: PointsLedger; added: PointsEvent | null } {
  if (!(award.points > 0)) return { ledger, added: null };
  if (ledger.events.some((e) => e.id === award.id)) return { ledger, added: null };
  const week = pointsWeekKey(now);
  const limit = award.weekLimit ?? weeklyLimit(award.kind, rulesFor(week));
  const same = ledger.events.filter((e) => e.kind === award.kind && e.week === week);
  if (typeof limit === 'number' && same.length >= limit) return { ledger, added: null };
  let points = award.points;
  if (typeof award.weekPoints === 'number') {
    points = Math.min(points, award.weekPoints - same.reduce((sum, e) => sum + e.points, 0));
    if (points <= 0) return { ledger, added: null };
  }
  const added: PointsEvent = { id: award.id, kind: award.kind, points, week, date: localIsoDate(now), at: now.getTime() };
  if (typeof award.streak === 'number') added.streak = award.streak;
  if (typeof award.days === 'number') added.days = award.days;
  if (award.time) Object.assign(added, award.time);
  if (award.review) Object.assign(added, award.review);
  return { ledger: { ...ledger, events: [...ledger.events, added] }, added };
}

/** Pure: drop day-by-day events older than about 13 months (their points move to `carried`).
 *  Lesson and quiz awards are kept for ever: they make "first read" and "first pass" work. */
export function pruneLedger(ledger: PointsLedger, now: Date = new Date()): PointsLedger {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - KEEP_DAYS);
  const cutoffIso = localIsoDate(cutoff);
  let carried = ledger.carried;
  const events = ledger.events.filter((e) => {
    const keep = e.kind === 'lesson' || e.kind === 'quiz' || e.date >= cutoffIso;
    if (!keep) carried += e.points;
    return keep;
  });
  return { events, carried };
}

export interface WeekSummary {
  week: string;
  total: number;
  byKind: Record<PointsKind, { points: number; count: number }>;
}

export function summariseWeek(ledger: PointsLedger, week: string = pointsWeekKey()): WeekSummary {
  const byKind = {
    session: { points: 0, count: 0 },
    session_streak: { points: 0, count: 0 },
    week_streak: { points: 0, count: 0 },
    checkin: { points: 0, count: 0 },
    walk: { points: 0, count: 0 },
    review: { points: 0, count: 0 },
    lesson: { points: 0, count: 0 },
    quiz: { points: 0, count: 0 },
  } as WeekSummary['byKind'];
  let total = 0;
  for (const e of ledger.events) {
    if (e.week !== week || !byKind[e.kind]) continue;
    byKind[e.kind].points += e.points;
    byKind[e.kind].count += 1;
    total += e.points;
  }
  return { week, total, byKind };
}

export function totalPoints(ledger: PointsLedger): number {
  return ledger.events.reduce((sum, e) => sum + e.points, ledger.carried);
}

/** What a finished planned session earned on `date`, for the "Workout complete" line. */
export function sessionEarnings(ledger: PointsLedger, date: string) {
  const find = (id: string) => ledger.events.find((e) => e.id === id)?.points ?? 0;
  const weekBonus = ledger.events.find((e) => e.kind === 'week_streak' && e.date === date)?.points ?? 0;
  return { session: find(`session:${date}`), streak: find(`session_streak:${date}`), week: weekBonus };
}

// --- Storage -----------------------------------------------------------------------------------

// Awards can arrive together (the streak refresh and the workout finishing), so they run one at a
// time: each reads the ledger after the previous one saved it.
let queue: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

export async function getPointsLedger(): Promise<PointsLedger> {
  const saved = await getData<PointsLedger>(STORAGE_KEYS.POINTS).catch(() => null);
  return normalise(saved ?? EMPTY);
}

export function awardPoints(award: Award, now: Date = new Date()): Promise<PointsEvent | null> {
  return oneAtATime(async () => {
    const ledger = await getPointsLedger();
    const { ledger: next, added } = applyAward(ledger, award, now);
    if (added) await saveData(STORAGE_KEYS.POINTS, pruneLedger(next, now));
    return added;
  });
}

/** A session counts only if it was open for at least half its planned time (agreed 8 Nov 2026). */
export function openLongEnough(time: SessionTime): boolean {
  return time.open * 2 >= time.planned;
}

/** The planned time a session is held to. Health comes first: going lighter, or leaving out or
 *  stopping a move because of pain, is always fine and counts fully, so then it's 0. */
export function plannedSeconds(minutes: number, easedForHealth: boolean): number {
  return easedForHealth ? 0 : Math.max(0, Math.round(minutes * 60));
}

/** A planned session, or null when it wasn't open long enough. At most the plan's number of days in
 *  a week, and never more than 60 together, even if the plan's days change midweek. */
export function sessionAward(date: string, planDays: number, time?: SessionTime, rules: PointsRules = rulesFor()): Award | null {
  if (time && !openLongEnough(time)) return null;
  const days = Math.min(5, Math.max(1, Math.round(Number(planDays) || 1)));
  return {
    id: `session:${date}`, kind: 'session', points: sessionPoints(days, rules), weekLimit: days, weekPoints: rules.session_week, days, time,
  };
}

/** A planned session finished (lighter and safe-swapped versions count fully). Once a day. */
export async function awardSession(date: string, planDays: number, now: Date = new Date(), time?: SessionTime) {
  const award = sessionAward(date, planDays, time, rulesFor(pointsWeekKey(now)));
  return award ? awardPoints(award, now) : null;
}

/** A daily check-in was finished (a rest or safety answer counts too: it's still a check-in). */
export function awardCheckin(date: string, now: Date = new Date()) {
  return awardPoints({ id: `checkin:${date}`, kind: 'checkin', points: rulesFor(pointsWeekKey(now)).checkin }, now);
}

export function awardReview(weekKey: string, now: Date = new Date(), review?: { rating: string; change: string }) {
  return awardPoints({ id: `review:${weekKey}`, kind: 'review', points: rulesFor(pointsWeekKey(now)).review, review }, now);
}

export function awardLessonRead(lessonId: string, now: Date = new Date()) {
  return awardPoints({ id: `lesson:${lessonId}`, kind: 'lesson', points: rulesFor(pointsWeekKey(now)).lesson }, now);
}

/** A quiz counts as passed when every answer is right (`Flowcharts.md` section 7, "All correct?"). */
export function isQuizPass(correct: number, total: number): boolean {
  return total > 0 && correct >= total;
}

export function awardQuizPass(lessonId: string, now: Date = new Date()) {
  return awardPoints({ id: `quiz:${lessonId}`, kind: 'quiz', points: rulesFor(pointsWeekKey(now)).quiz }, now);
}

/** The streak bonuses, from a fresh streak answer from the server (`Decision Model/streaks.py`):
 *  +1 for today's planned session once the session streak is 3 or more, and the week streak bonus
 *  once the week's planned sessions are all done (protected health days don't count against it). */
export async function awardStreakBonuses(
  result: {
    session_streak: number;
    week_streak: number;
    today: { done: boolean };
    this_week: { planned: number; done: number };
  },
  today: string = localIsoDate(),
  now: Date = new Date()
): Promise<PointsEvent[]> {
  const added: PointsEvent[] = [];
  const ledger = await getPointsLedger();
  const sessionToday = ledger.events.some((e) => e.id === `session:${today}`);
  if (sessionToday && result.today?.done && result.session_streak >= SESSION_STREAK_MIN) {
    const event = await awardPoints(
      { id: `session_streak:${today}`, kind: 'session_streak', points: POINTS.sessionStreakBonus },
      now
    );
    if (event) added.push(event);
  }
  const week = result.this_week;
  if (week && week.planned > 0 && week.done >= week.planned && result.week_streak >= 1) {
    const event = await awardPoints(
      {
        id: `week_streak:${weekKeyForDate(today)}`,
        kind: 'week_streak',
        points: weekStreakBonus(result.week_streak),
        streak: result.week_streak,
      },
      now
    );
    if (event) added.push(event);
  }
  return added;
}

/** The week streak bonus given for the plan week starting `weekKey` (Monday, local), if any. */
export function weekBonusFor(ledger: PointsLedger, weekKey: string): { points: number; streak: number } | null {
  const event = ledger.events.find((e) => e.id === `week_streak:${weekKey}`);
  return event ? { points: event.points, streak: event.streak ?? 0 } : null;
}
