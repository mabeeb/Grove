/** The app's link to the plan engine.
 *  Plans come from the API (`POST /v1/plan/pick`, which runs `Plan templates/plan_picker.py`).
 *  This file holds the plan types, `fetchPlan`, today's-session helpers, and the answer checks the
 *  check-in screen uses (`buildVerifiedUserProfile`).
 */

import { STORAGE_KEYS } from './storage';
import { Exercise, UserProfile } from './libraryTools';
import { Plan, LEVELS, LEVEL_NAMES } from './templateTools';
import { evaluate, CheckIn, PlanItem as DailyPlanItem, DailyAdjustmentResult } from './dailyAdjustments';
import { ProgressionState } from './weeklyProgression';

// Re-export types for consumers
export type {
  CheckIn,
  DailyAdjustmentResult,
  DailyPlanItem,
  ProgressionState,
  Exercise,
  UserProfile,
  PlanMetadata,
};

// Re-export functions
export { evaluate };

// ============================================================
// Types
// ============================================================

export interface UserAnswers {
  nickname?: string;
  date_of_birth: string;
  gender: 'male' | 'female' | 'prefer_not';
  pregnancy_status: 'yes' | 'no' | 'prefer_not_to_say' | 'unknown' | 'declined';
  pregnancy?: {
    due_date: string;
    before?: string | null;
    complication: boolean;
  } | null;
  after_birth?: {
    weeks_since?: number;
    c_section?: boolean;
    cleared: boolean;
    before?: string | null;
  } | null;
  red_flags: string[];
  cleared_by_doctor: boolean;
  other_condition: boolean;
  /** Not asked at sign-up since 29 Nov 2026 (the daily check-in asks it); older saved answers may have it. */
  sick_today?: boolean;
  injury_areas: string[];
  floor_ok: boolean;
  one_leg_ok: boolean;
  stairs_ok: boolean;
  fall_last_year?: boolean;
  /** Not asked since 29 Nov 2026; older saved answers may still have it. Not used for the level. */
  activity?: 'barely' | 'light' | 'moderate' | 'regular';
  tried_before: 'never' | 'tried_and_stopped' | 'on_and_off' | 'consistent';
  quit_reasons?: string[];
  start_intensity: 'very_gentle' | 'moderate' | 'challenging';
  goals: string[];
  focus_area?: string[];
  focus_mode?: 'general' | 'balanced' | 'focused';
  where: 'small_indoor' | 'indoor_room' | 'outside' | 'anywhere';
  equipment: string[];
  quiet: boolean;
  days: 2 | 3 | 4 | 5;
  minutes: 10 | 20 | 30 | 45;
  preferred_time?: 'morning' | 'afternoon' | 'evening';
  mostly_sitting?: boolean;
  sleep_hours?: '<6' | '6-8' | '>8';
  sleep_quality?: 'poor' | 'ok' | 'good';
}
 
interface PlanMetadata {
  version: string;
  answersHash: string;
  timestamp: number;
}

export interface PlanResult {
  status: 'plan' | 'no_account' | 'see_doctor' | 'wait_clearance' | 'ask_birth' | 
          'safety_answers_required' | 'incomplete_answers' | 'invalid_answers' | 
          'content_not_approved' | 'focus_unavailable' | 'time_fit_review_required' | 
          'coverage_review_required' | 'safety_review_required';
  message?: string;
  age?: number;
  plan_id?: string;
  level?: 'g' | 'm' | 'c';
  level_name?: string;
  family?: string;
  days?: number;
  minutes?: number;
  focus_mode?: string;
  focus_area?: string[];
  focus_share?: number | null;
  goal_variant?: string | null;
  goals?: string[];
  why?: string[];
  profile?: UserProfile;
  q?: Plan;
  schedule?: FormattedScheduleDay[];
  notes?: string[];
  reasons?: string[];
  alternatives?: Array<{ label: string; focus_mode?: string; focus_area?: string[] }>;
  swaps?: [string, string, string][];
  dropped?: [string, string][];
  added?: [string, string][];
  trim?: any;
  disallowed?: string[];
  short?: string[];
  paused?: string[];
  limited?: any;
  development_only?: boolean;
  groups?: number;
  raw?: any;
  missing?: string[];
  invalid?: string[];
  blocked_exercise_ids?: string[];
  longest?: number;
  coverage?: any;
}

export interface FormattedScheduleDay {
  weekday: string;
  name: string;
  circuit: boolean;
  minutes: number;
  items: Array<{
    id: string;
    name: string;
    dose: string;
    dose_text: string;
    cautions: string[];
  }>;
}

// ============================================================
// Constants
// ============================================================

const ACTIVITY_MAP: Record<string, 'g' | 'm' | 'c'> = {
  barely: 'g', light: 'g', moderate: 'm', regular: 'c',
};

const EXPERIENCE_MAP: Record<string, 'g' | 'm' | 'c'> = {
  never: 'g', tried_and_stopped: 'm', on_and_off: 'm', consistent: 'c',
};

const INTENSITY_MAP: Record<string, 'g' | 'm' | 'c'> = {
  very_gentle: 'g', moderate: 'm', challenging: 'c',
};

const ACTIVE_BEFORE_PREGNANCY = new Set(['regular_cardio', 'regular_strength', 'both']);
const RED_FLAGS = new Set(['chest_pain', 'dizziness', 'heart_or_bp', 'doctor_limits']);
const BODY_AREAS = new Set([
  'neck', 'shoulders', 'upper_back', 'lower_back', 'chest', 'arms_elbows', 'wrists',
  'core', 'hips', 'glutes', 'thighs', 'knees', 'calves_shins', 'ankles_feet',
]);

const VALID_FOCUS_AREAS = new Set(['arms', 'chest', 'core', 'glutes', 'legs', 'upper_body', 'no_preference']);
const VALID_FOCUS_MODES = new Set(['general', 'balanced', 'focused']);

// ============================================================
// Helpers
// ============================================================

function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function ageOn(birthDate: string, today: Date): number {
  const birth = parseISODate(birthDate);
  if (birth > today) throw new Error('date_of_birth cannot be in the future');
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function weeksPregnant(dueDate: string, today: Date): number {
  const due = parseISODate(dueDate);
  const diff = due.getTime() - today.getTime();
  return 40 - diff / (7 * 24 * 60 * 60 * 1000);
}

function stepLevel(level: 'g' | 'm' | 'c', by: number): 'g' | 'm' | 'c' {
  const idx = LEVELS.indexOf(level);
  return LEVELS[Math.max(0, Math.min(2, idx + by))];
}

function buildProfile(answers: UserAnswers, age: number, today: Date): UserProfile {
  const profile: UserProfile = {};
  if (age >= 65) profile.age65 = true;
  if (!answers.floor_ok) profile.no_floor = true;
  if (!answers.one_leg_ok || answers.fall_last_year) profile.no_one_leg = true;
  if (answers.pregnancy) {
    profile.pregnant = true;
    if (weeksPregnant(answers.pregnancy.due_date, today) >= 14) profile.pregnant_after_t1 = true;
  }
  if (answers.where === 'small_indoor') profile.small_space = true;
  if (answers.where === 'small_indoor' || answers.where === 'indoor_room' || 
      (answers.quit_reasons || []).includes('embarrassed')) {
    profile.no_outdoor = true;
  }
  if (answers.quiet || (answers.quit_reasons || []).includes('embarrassed')) profile.quiet = true;
  
  const have = new Set(answers.equipment);
  profile.equipment = have;
  if (answers.injury_areas.length > 0) {
    profile.avoid = {};
    for (const area of answers.injury_areas) profile.avoid[area] = 'pain';
  }
  return profile;
}

function startingLevel(answers: UserAnswers, age: number): { level: 'g' | 'm' | 'c'; why: string[] } {
  // Activity level isn't a cap any more: the server stopped using it on 21 Nov 2026 (plan_picker.py
  // starting_level), and it isn't asked since 29 Nov 2026.
  const caps: [string, 'g' | 'm' | 'c'][] = [
    ['experience', EXPERIENCE_MAP[answers.tried_before]],
    ['chosen starting intensity', INTENSITY_MAP[answers.start_intensity]],
  ];
  if (!answers.stairs_ok) caps.push(['stairs check', 'g']);
  if (age >= 65) caps.push(['age 65+ (Moderate at most)', 'm']);

  let level: 'g' | 'm' | 'c' = 'c';
  for (const [, v] of caps) {
    if (LEVELS.indexOf(v) < LEVELS.indexOf(level)) level = v;
  }
  const why = [`starts at ${LEVEL_NAMES[level]}: set by ${caps.filter(([, v]) => v === level).map(([n]) => n).join(', ')}`];

  const preg = answers.pregnancy || answers.after_birth;
  if (preg) {
    if (ACTIVE_BEFORE_PREGNANCY.has(preg.before || '')) {
      why.push('active before pregnancy, so she keeps her usual level');
    } else {
      level = 'g';
      why.push('little exercise before pregnancy, so Gentle and build up');
    }
  }
  if (answers.red_flags.length > 0 && answers.cleared_by_doctor) {
    level = 'g';
    why.push('cleared by a doctor after a red flag, so Gentle');
  }
  if ((answers.quit_reasons || []).includes('too_hard')) {
    level = stepLevel(level, -1);
    why.push('quit before because it was too hard: one level lower');
  }
  if ((answers.quit_reasons || []).includes('too_easy')) {
    const next = stepLevel(level, 1);
    if (age >= 65 && next === 'c') {
      why.push('quit before because it was too easy: Challenging is not enabled for age 65+');
    } else {
      level = next;
      why.push('quit before because it was too easy: one level higher');
    }
  }
  if (answers.other_condition) {
    level = stepLevel(level, -1);
    why.push('ongoing condition or medication: one level gentler');
  }
  if (age >= 65 && LEVELS.indexOf(level) > LEVELS.indexOf('m')) {
    level = 'm';
    why.push('age 65+ cap: Moderate at most after all adjustments');
  }
  return { level, why };
}

// ============================================================
// Safety Gates
// ============================================================

interface SafetyGateResult {
  status: 'no_account' | 'see_doctor' | 'wait_clearance' | 'ask_birth' | 'safety_answers_required';
  message: string;
  age: number;
}

function safetyGate(answers: UserAnswers, age: number, today: Date): SafetyGateResult | null {
  if (age < 13) {
    return {
      status: 'no_account',
      message: 'This app is for ages 13 and over. We can\'t make an account or a personal plan for anyone under 13. Entered the wrong date? Go back and change it.',
      age,
    };
  }

  const pregStatus = answers.pregnancy_status;
  if (!pregStatus || pregStatus === 'unknown' || pregStatus === 'declined' || pregStatus === 'prefer_not_to_say') {
    return {
      status: 'safety_answers_required',
      message: 'Please answer the pregnancy question before we create a personalized plan. If you are unsure or prefer not to answer, we will keep your plan locked and show the library and lessons.',
      age,
    };
  }
  if (pregStatus !== 'yes' && pregStatus !== 'no') {
    return {
      status: 'safety_answers_required',
      message: 'The pregnancy answer is not recognised. Please choose Yes or No before we create a personalized plan.',
      age,
    };
  }

  if (pregStatus === 'yes' && !answers.pregnancy) {
    return {
      status: 'safety_answers_required',
      message: 'Please complete the pregnancy follow-up questions before we create a personalized plan.',
      age,
    };
  }

  if (answers.red_flags.length > 0 && !answers.cleared_by_doctor) {
    return {
      status: 'see_doctor',
      message: 'Please see a doctor before starting. The library and lessons stay open, and the plan unlocks when you tap "My doctor has cleared me".',
      age,
    };
  }

  if (pregStatus === 'yes' && answers.pregnancy) {
    // Parse due date first
    let due: Date;
    try {
      due = parseISODate(answers.pregnancy.due_date);
    } catch {
      return { status: 'safety_answers_required', message: 'Invalid due date format.', age };
    }

    if (typeof answers.pregnancy.complication !== 'boolean') {
      return {
        status: 'safety_answers_required',
        message: 'Please answer the pregnancy complication question with Yes or No.',
        age,
      };
    }
    if (answers.pregnancy.before !== null && answers.pregnancy.before !== undefined && typeof answers.pregnancy.before !== 'string') {
      return {
        status: 'safety_answers_required',
        message: 'Please review the pregnancy exercise-history answer.',
        age,
      };
    }

    if (due <= today) {
      return {
        status: 'ask_birth',
        message: 'Your due date has passed. Has your baby arrived? (Yes switches to the after-birth rules.)',
        age,
      };
    }
    if (answers.pregnancy.complication && !answers.cleared_by_doctor) {
      return {
        status: 'see_doctor',
        message: 'Please talk to your doctor or midwife first. The library and lessons stay open, and the plan unlocks when you confirm they\'ve cleared you.',
        age,
      };
    }
  } else if (answers.pregnancy) {
    return { status: 'safety_answers_required', message: 'The pregnancy answers conflict. Please review them before we create a personalized plan.', age };
  }

  if (answers.after_birth) {
    if (typeof answers.after_birth.cleared !== 'boolean') {
      return { status: 'safety_answers_required', message: 'Please complete the after-birth follow-up questions before we create a personalized plan.', age };
    }
    if (answers.after_birth.before !== null && answers.after_birth.before !== undefined && typeof answers.after_birth.before !== 'string') {
      return { status: 'safety_answers_required', message: 'Please review the after-birth exercise-history answer.', age };
    }
    if (!answers.after_birth.cleared) {
      return {
        status: 'wait_clearance',
        message: 'Your plan starts once a doctor or midwife clears you, usually at the postnatal check. The library and lessons stay open.',
        age,
      };
    }
  }

  return null;
}

// ============================================================
// Validation
// ============================================================

function validateAnswers(answers: UserAnswers, age: number): { missing: string[]; invalid: string[] } {
  const missing: string[] = [];
  const invalid: string[] = [];

  const isWord = (v: any, allowed: Set<string>) => typeof v === 'string' && allowed.has(v);
  const isListOf = (v: any, allowed: Set<string>) => Array.isArray(v) && v.every((x: any) => typeof x === 'string' && allowed.has(x));
  const isBool = (v: any) => typeof v === 'boolean';
  const isCount = (allowed: Set<number>) => (v: any) => Number.isInteger(v) && allowed.has(v);

  const require = (name: string, ok: (v: any) => boolean) => {
    const v = (answers as any)[name];
    if (v === undefined || v === null) missing.push(name);
    else if (!ok(v)) invalid.push(name);
  };

  const ifPresent = (name: string, ok: (v: any) => boolean) => {
    const v = (answers as any)[name];
    if (v !== undefined && v !== null && !ok(v)) invalid.push(name);
  };

  require('gender', v => isWord(v, new Set(['male', 'female', 'prefer_not'])));
  require('red_flags', v => isListOf(v, RED_FLAGS));
  for (const name of ['cleared_by_doctor', 'other_condition', 'floor_ok', 'one_leg_ok', 'stairs_ok', 'quiet']) {
    require(name, isBool);
  }
  // Not asked at sign-up since 29 Nov 2026 (owner decision); an older saved value must still be a yes/no.
  ifPresent('sick_today', isBool);
  require('injury_areas', v => isListOf(v, BODY_AREAS));
  // Not asked since 29 Nov 2026 (owner decision); a value saved before then must still be valid.
  ifPresent('activity', v => isWord(v, new Set(Object.keys(ACTIVITY_MAP))));
  require('tried_before', v => isWord(v, new Set(Object.keys(EXPERIENCE_MAP))));
  require('start_intensity', v => isWord(v, new Set(Object.keys(INTENSITY_MAP))));
  require('goals', v => isListOf(v, new Set(['health', 'strength', 'shape_area', 'stamina', 'body_fat', 'stiffness'])) && v.length >= 1 && v.length <= 2 && new Set(v).size === v.length);
  require('where', v => isWord(v, new Set(['small_indoor', 'indoor_room', 'outside', 'anywhere'])));
  require('equipment', v => isListOf(v, new Set(['sturdy_chair', 'wall', 'table_or_counter', 'doorway', 'stable_step', 'backpack', 'none'])) && !(v.includes('none') && v.length > 1));
  require('days', isCount(new Set([2, 3, 4, 5])));
  require('minutes', isCount(new Set([10, 20, 30, 45])));

  if (age >= 65) require('fall_last_year', isBool);
  if (['tried_and_stopped', 'on_and_off'].includes(answers.tried_before)) {
    require('quit_reasons', v => isListOf(v, new Set(['too_hard', 'sore_or_hurt', 'boring', 'no_time', 'no_equipment', 'embarrassed', 'lost_motivation', 'too_easy'])));
  } else {
    ifPresent('quit_reasons', v => isListOf(v, new Set(['too_hard', 'sore_or_hurt', 'boring', 'no_time', 'no_equipment', 'embarrassed', 'lost_motivation', 'too_easy'])));
  }

  if (answers.goals.includes('shape_area')) {
    const fa = answers.focus_area || [];
    if (!answers.focus_area) missing.push('focus_area');
    else if (!Array.isArray(fa) || fa.length === 0 || !fa.every((a: any) => VALID_FOCUS_AREAS.has(a)) || (fa.includes('no_preference') && fa.length > 1)) {
      invalid.push('focus_area');
    }
    const fm = answers.focus_mode || 'balanced';
    if (fm && !VALID_FOCUS_MODES.has(fm)) invalid.push('focus_mode');
  }

  ifPresent('sleep_hours', v => isWord(v, new Set(['<6', '6-8', '>8'])));
  ifPresent('sleep_quality', v => isWord(v, new Set(['poor', 'ok', 'good'])));
  ifPresent('preferred_time', v => isWord(v, new Set(['morning', 'afternoon', 'evening'])));
  ifPresent('mostly_sitting', isBool);

  return { missing: missing.sort(), invalid: invalid.sort() };
}

export { buildProfile, startingLevel, ageOn };

// ============================================================
// Cache keys
// ============================================================

// One key for the saved plan: UserContext saves it here, and the Workout screen and focus
// workouts read it. (They used two different keys, so the Workout screen found no plan.)
export const PLAN_CACHE_KEY = STORAGE_KEYS.CURRENT_PLAN;
// Use 127.0.0.1 to match FastAPI binding; allow override via EXPO_PUBLIC_API_URL
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

function localIsoDate(today: Date = new Date()): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

const WEEKDAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function localWeekdayName(today: Date = new Date()): string {
  return WEEKDAY_ORDER[(today.getDay() + 6) % 7];
}

export function selectTodaySession(
  plan: PlanResult | null | undefined,
  today: Date = new Date()
): { status: 'session'; session: FormattedScheduleDay; weekday: string } | { status: 'rest_day'; weekday: string } | { status: 'no_session'; reason: string } {
  if (!plan || typeof plan !== 'object') {
    return { status: 'no_session', reason: 'No active workout plan found.' };
  }
  const schedule: FormattedScheduleDay[] = Array.isArray(plan.schedule)
    ? plan.schedule
    : Array.isArray(plan.raw?.formatted_schedule)
      ? plan.raw.formatted_schedule
      : [];

  if (schedule.length === 0) {
    return { status: 'no_session', reason: "Today's scheduled session is unavailable in your saved plan." };
  }

  const weekday = localWeekdayName(today);
  const found = schedule.find((d) => d && d.weekday === weekday);
  if (!found) {
    return { status: 'rest_day', weekday };
  }
  if (!Array.isArray(found.items) || found.items.length === 0) {
    return { status: 'no_session', reason: `Scheduled session for ${weekday} has no exercises.` };
  }
  return { status: 'session', session: found, weekday };
}

export function toEvaluatorPlanItems(session: Pick<FormattedScheduleDay, 'items'>): DailyPlanItem[] {
  return session.items.map((item) => ({
    id: item.id,
    dose: item.dose,
  }));
}

export async function fetchPlan(
  answers: UserAnswers,
  accessToken?: string | null,
  progression?: ProgressionState | null
): Promise<PlanResult> {
  const body: Record<string, any> = { ...answers };
  if (typeof body.focus_area === 'string') {
    body.focus_area = body.focus_area.trim() ? [body.focus_area.trim()] : [];
  }
  if (progression && typeof progression === 'object') body.progression = progression;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetch(`${API_BASE_URL}/v1/plan/pick`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ answers: body, local_date: localIsoDate() }),
  });
  if (!response.ok) {
    throw new Error(`Plan API returned HTTP ${response.status}`);
  }
  const data = await response.json();
  const level = data.level as 'g' | 'm' | 'c' | undefined;
  return {
    ...data,
    level_name: level ? LEVEL_NAMES[level] : undefined,
    // The family badge is about age, not difficulty ("Standard" read like a level).
    family: typeof data.plan_id === 'string' && data.plan_id.startsWith('older') ? 'Ages 65+' : 'Ages 13–64',
    days: answers.days,
    minutes: data.minutes ?? answers.minutes,
    schedule: data.formatted_schedule || [],
    message:
      data.status === 'incomplete_answers'
        ? "Some questions aren't answered yet, so we can't make your personal plan. " +
          'The exercise library stays open. Tap "Update Questionnaire Answers" to finish them.'
        : data.message,
    raw: data,
  };
}
export type VerifiedProfileResult =
  | { ok: true; profile: UserProfile; age: number; derivedLevel: 'g' | 'm' | 'c' }
  | { ok: false; status: 'rest' | 'blocked'; reason: string };

export function buildVerifiedUserProfile(
  answers: UserAnswers | null | undefined,
  today: Date = new Date()
): VerifiedProfileResult {
  if (!answers || typeof answers !== 'object') {
    return {
      ok: false,
      status: 'blocked',
      reason: 'Complete your safety questionnaire before we can verify safe exercise replacements.',
    };
  }
  if (typeof answers.date_of_birth !== 'string' || !answers.date_of_birth.trim()) {
    return {
      ok: false,
      status: 'blocked',
      reason: 'Date of birth is required to verify age-based safety rules.',
    };
  }

  let age: number;
  try {
    age = ageOn(answers.date_of_birth, today);
  } catch (e) {
    return {
      ok: false,
      status: 'blocked',
      reason: (e as Error).message || 'Invalid date of birth.',
    };
  }

  const gate = safetyGate(answers, age, today);
  if (gate) {
    return {
      ok: false,
      status: gate.status === 'wait_clearance' ? 'blocked' : 'blocked',
      reason: gate.message,
    };
  }

  if (age >= 65 && typeof answers.fall_last_year !== 'boolean') {
    return {
      ok: false,
      status: 'blocked',
      reason: 'Please complete the 65+ balance and fall-history safety question before continuing.',
    };
  }

  if (answers.sick_today === true) {
    return {
      ok: false,
      status: 'rest',
      reason: 'You reported feeling sick today. Rest until you recover before starting a workout.',
    };
  }

  const { missing, invalid } = validateAnswers(answers, age);
  if (missing.length > 0 || invalid.length > 0) {
    return {
      ok: false,
      status: 'blocked',
      reason: 'Please complete all required questionnaire safety answers before starting.',
    };
  }

  const profile = buildProfile(answers, age, today);
  const { level } = startingLevel(answers, age);
  return { ok: true, profile, age, derivedLevel: level };
}

export { safetyGate, validateAnswers, localIsoDate };
