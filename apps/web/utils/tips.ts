import tipLibrary from '../data/tips.json';
import { ageOn, localIsoDate, type PlanResult, type UserAnswers } from './planEngine';
import { getData, saveData, STORAGE_KEYS } from './storage';

export type TipAudience = 'everyone' | 'adult' | 'teen' | 'pregnancy' | 'after_birth' | 'age_65_plus';
export type TipTopic = 'form' | 'recovery' | 'sleep' | 'water' | 'food' | 'mindset' | 'safety' | 'movement' | 'habit' | 'heat';
export type TipLevel = 'gentle' | 'moderate' | 'challenging';
export type TipDayType = 'any' | 'workout' | 'rest';
export type TipCheckIn = 'any' | 'poor_sleep' | 'low_energy' | 'sore';
export type TipGoal = 'health' | 'strength' | 'shape_area' | 'stamina' | 'body_fat' | 'stiffness';
export type TipPainArea = 'neck' | 'shoulders' | 'upper_back' | 'lower_back' | 'chest' | 'arms_elbows' | 'wrists' | 'core' | 'hips' | 'glutes' | 'thighs' | 'knees' | 'calves_shins' | 'ankles_feet';
export type TipSpotCheck = 'trainer' | 'dietitian';

export interface Tip {
  id: string;
  title: string;
  text: string;
  topic: TipTopic;
  audience: TipAudience;
  not_for: TipAudience[];
  levels: TipLevel[];
  day_type: TipDayType;
  check_in: TipCheckIn;
  goal: TipGoal | null;
  pain_area: TipPainArea | null;
  lesson_id: string | null;
  spot_check: TipSpotCheck | null;
  status: 'draft';
}

export interface TipLibrary {
  batch: number;
  tips: Tip[];
}

export interface TipHistory {
  shown: Record<string, string>;
}

export interface TipContext {
  audience: TipAudience;
  level: TipLevel;
  goal: TipGoal | null;
  painAreas: string[];
  dayType: TipDayType;
  checkIn: TipCheckIn;
}

export interface TipCheckinState {
  sleep?: string;
  energy?: number | null;
  body?: string;
  pain_areas?: string[];
  sore_areas?: string[];
}

export const TOPIC_ICONS: Record<TipTopic, string> = {
  form: 'check',
  recovery: 'heart',
  sleep: 'clock',
  water: 'info',
  food: 'heart',
  mindset: 'star',
  safety: 'shield',
  movement: 'play',
  habit: 'calendar',
  heat: 'info',
};

const EMPTY_HISTORY: TipHistory = { shown: {} };

const TOPICS: TipTopic[] = ['form', 'recovery', 'sleep', 'water', 'food', 'mindset', 'safety', 'movement', 'habit', 'heat'];
const AUDIENCES: TipAudience[] = ['everyone', 'adult', 'teen', 'pregnancy', 'after_birth', 'age_65_plus'];
const LEVELS: TipLevel[] = ['gentle', 'moderate', 'challenging'];
const DAY_TYPES: TipDayType[] = ['any', 'workout', 'rest'];
const CHECK_INS: TipCheckIn[] = ['any', 'poor_sleep', 'low_energy', 'sore'];
const GOALS: TipGoal[] = ['health', 'strength', 'shape_area', 'stamina', 'body_fat', 'stiffness'];
const PAIN_AREAS: TipPainArea[] = ['neck', 'shoulders', 'upper_back', 'lower_back', 'chest', 'arms_elbows', 'wrists', 'core', 'hips', 'glutes', 'thighs', 'knees', 'calves_shins', 'ankles_feet'];
const LESSON_IDS = [
  'l01-how-your-plan-was-built', 'l02-how-hard-should-it-feel', 'l03-warm-up-and-cool-down',
  'l04-training-at-home', 'l05-sore-muscles-or-pain', 'l06-when-to-stop', 'l07-recovery',
  'l08-sitting-less', 'l09-push', 'l10-pull', 'l11-squat-and-lunge', 'l12-the-hip-hinge',
  'l13-your-core', 'l14-balance', 'l15-all-round-healthy-body', 'l16-training-one-area',
  'l17-building-stamina', 'l18-losing-body-fat', 'l19-loosening-up-stiffness',
  'l20-how-your-level-changes', 'l21-coming-back', 'l22-training-as-a-teenager',
  'l23-training-from-65', 'l24-exercise-in-pregnancy', 'l25-after-birth',
];

export function getTipLibrary(): TipLibrary {
  return tipLibrary as TipLibrary;
}

export function validateTipLibrary(library: TipLibrary): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  library.tips.forEach((tip, index) => {
    const label = `tips[${index}]`;
    if (!/^t\d{4}$/.test(tip.id)) errors.push(`${label}.id is not t plus 4 digits`);
    if (ids.has(tip.id)) errors.push(`${label}.id repeats ${tip.id}`);
    ids.add(tip.id);
    if (!tip.title || tip.title.length > 40) errors.push(`${label}.title length`);
    if (!tip.text || tip.text.length > 280) errors.push(`${label}.text length`);
    const sentences = tip.text.split(/[.!?]+/).filter((part) => part.trim().length > 0).length;
    if (sentences < 1 || sentences > 3) errors.push(`${label}.text sentence count`);
    if (!TOPICS.includes(tip.topic)) errors.push(`${label}.topic`);
    if (!AUDIENCES.includes(tip.audience)) errors.push(`${label}.audience`);
    if (tip.not_for.some((item) => !AUDIENCES.includes(item))) errors.push(`${label}.not_for`);
    if (!tip.levels.length || tip.levels.some((item) => !LEVELS.includes(item))) errors.push(`${label}.levels`);
    if (!DAY_TYPES.includes(tip.day_type)) errors.push(`${label}.day_type`);
    if (!CHECK_INS.includes(tip.check_in)) errors.push(`${label}.check_in`);
    if (tip.goal !== null && !GOALS.includes(tip.goal)) errors.push(`${label}.goal`);
    if (tip.pain_area !== null && !PAIN_AREAS.includes(tip.pain_area)) errors.push(`${label}.pain_area`);
    if (tip.lesson_id !== null && !LESSON_IDS.includes(tip.lesson_id)) errors.push(`${label}.lesson_id`);
    if (tip.spot_check !== null && !['trainer', 'dietitian'].includes(tip.spot_check)) errors.push(`${label}.spot_check`);
    if (tip.status !== 'draft') errors.push(`${label}.status`);
    if (['pregnancy', 'after_birth', 'age_65_plus'].includes(tip.audience) && tip.spot_check !== 'trainer') {
      errors.push(`${label}.spot_check must be trainer`);
    }
  });
  return errors;
}

function levelFromAnswers(answers: UserAnswers): TipLevel {
  if (answers.start_intensity === 'very_gentle') return 'gentle';
  if (answers.start_intensity === 'moderate') return 'moderate';
  if (answers.start_intensity === 'challenging') return 'challenging';
  return 'gentle';
}

function levelFromPlan(plan: PlanResult | null, answers: UserAnswers): TipLevel {
  const level = plan?.level;
  if (level === 'g') return 'gentle';
  if (level === 'm') return 'moderate';
  if (level === 'c') return 'challenging';
  return levelFromAnswers(answers);
}

function audienceFromAnswers(answers: UserAnswers, now: Date): TipAudience {
  if (answers.after_birth?.cleared) return 'after_birth';
  if (answers.pregnancy_status === 'yes' && answers.pregnancy) return 'pregnancy';
  const age = answers.date_of_birth ? ageOn(answers.date_of_birth, now) : 30;
  if (age >= 65) return 'age_65_plus';
  if (age < 18) return 'teen';
  return 'adult';
}

function checkInFromState(answers: UserAnswers, lastCheckIn: TipCheckinState | null): TipCheckIn {
  const painAreas = [...(answers.injury_areas || []), ...(lastCheckIn?.pain_areas || []), ...(lastCheckIn?.sore_areas || [])];
  if (lastCheckIn?.body === 'sore' || painAreas.length > 0) return 'sore';
  if (lastCheckIn?.sleep === 'poor' || answers.sleep_quality === 'poor') return 'poor_sleep';
  if (typeof lastCheckIn?.energy === 'number' && lastCheckIn.energy <= 2) return 'low_energy';
  return 'any';
}

export function buildTipContext({
  answers,
  plan,
  workout,
  lastCheckIn,
  now = new Date(),
}: {
  answers: UserAnswers;
  plan: PlanResult | null;
  workout: boolean;
  lastCheckIn?: TipCheckinState | null;
  now?: Date;
}): TipContext {
  const goal = answers.goals?.[0] as TipGoal | undefined;
  return {
    audience: audienceFromAnswers(answers, now),
    level: levelFromPlan(plan, answers),
    goal: goal && GOALS.includes(goal) ? goal : null,
    painAreas: [...(answers.injury_areas || []), ...(lastCheckIn?.pain_areas || []), ...(lastCheckIn?.sore_areas || [])],
    dayType: workout ? 'workout' : 'rest',
    checkIn: checkInFromState(answers, lastCheckIn || null),
  };
}

function isTipSafeForAudience(tip: Tip, context: TipContext): boolean {
  if (tip.audience !== 'everyone' && tip.audience !== context.audience) return false;
  if (tip.not_for.includes(context.audience)) return false;
  if (!tip.levels.includes(context.level)) return false;
  if (context.audience === 'teen') {
    if (tip.goal === 'body_fat') return false;
    const words = `${tip.title} ${tip.text}`.toLowerCase();
    if (/weight|calorie|eat less|slim|fat loss|lose fat/.test(words)) return false;
  }
  return true;
}

export function isTipEligible(tip: Tip, context: TipContext): boolean {
  if (!isTipSafeForAudience(tip, context)) return false;
  if (tip.day_type !== 'any' && tip.day_type !== context.dayType) return false;
  if (tip.check_in !== 'any' && tip.check_in !== context.checkIn) return false;
  if (tip.goal !== null && tip.goal !== context.goal) return false;
  if (tip.pain_area !== null && !context.painAreas.includes(tip.pain_area)) return false;
  return true;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function withinLastYear(shownDate: string, now: Date): boolean {
  const date = new Date(`${shownDate}T00:00:00`);
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 365);
  return date >= cutoff && date <= now;
}

export function getTipForToday(
  context: TipContext,
  now: Date = new Date(),
  history: TipHistory = EMPTY_HISTORY,
  library: TipLibrary = getTipLibrary(),
): Tip | null {
  const dateKey = localIsoDate(now);
  const shownToday = library.tips.find((tip) => tip.id === history.shown[dateKey]);
  if (shownToday && isTipEligible(shownToday, context)) return shownToday;
  const strict = library.tips.filter((tip) => isTipEligible(tip, context));
  const eligible = strict.length > 0
    ? strict
    : library.tips.filter((tip) => isTipSafeForAudience(tip, context));
  if (eligible.length === 0) return null;
  const recentIds = new Set(
    Object.entries(history.shown)
      .filter(([date]) => date < dateKey && withinLastYear(date, now))
      .map(([, id]) => id),
  );
  const fresh = eligible.filter((tip) => !recentIds.has(tip.id));
  const pool = fresh.length > 0 ? fresh : eligible;
  const key = [
    dateKey,
    context.audience,
    context.level,
    context.goal || '',
    context.dayType,
    context.checkIn,
    context.painAreas.join(','),
  ].join('|');
  return pool[hashString(key) % pool.length];
}

export async function getTipHistory(): Promise<TipHistory> {
  const stored = await getData<Partial<TipHistory>>(STORAGE_KEYS.TIPS).catch(() => null);
  return {
    shown: stored?.shown || {},
  };
}

async function saveTipHistory(history: TipHistory): Promise<void> {
  await saveData(STORAGE_KEYS.TIPS, history).catch(() => undefined);
}

export async function markTipShown(date: string, tipId: string): Promise<TipHistory> {
  const history = await getTipHistory();
  if (!history.shown[date]) {
    history.shown[date] = tipId;
    await saveTipHistory(history);
  }
  return history;
}
