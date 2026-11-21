/** Weekly progression state machine for Workout App 1.0 (TypeScript port of weekly_progression.py).
 *  Deterministic progression logic for level/step changes based on weekly reviews.
 */

export type Level = 'g' | 'm' | 'c';
export type Step = 1 | 2 | 3;
export type Rating = 'too_easy' | 'just_right' | 'too_hard';

export const LEVELS: Level[] = ['g', 'm', 'c'];
export const LEVEL_NAMES: Record<Level, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };
export const RATINGS: Rating[] = ['too_easy', 'just_right', 'too_hard'];

export interface ProgressionState {
  level: Level;
  step: Step;
  weeks_on_step: number;
  counts: Record<Rating, number>;
}

export interface DosePolicy {
  step_policy: string;
  week_policy: string;
}

export interface WeeklyReviewResult {
  status: 'ok' | 'invalid_input';
  state: ProgressionState;
  review_recorded: boolean;
  rating: Rating | null;
  completed_week: number;
  completed_week_type: 'regular' | 'easier';
  completed_week_policy: DosePolicy;
  change: 'none' | 'up' | 'down';
  change_reason: string;
  effective_next_week: boolean;
  next_week_type: 'regular' | 'easier';
  next_week_policy: DosePolicy;
  error?: string;
}

// Gentle caps (approved by trainer 17 Nov 2026)
const GENTLE_CAPS = { sets: 3, reps: 12, seconds: 30 };
const REPS_REGEX = /^(\d+)x(\d+|AMRAP)$/;
const SECONDS_REGEX = /^(\d+)x(\d+)s$/;
const MINUTES_REGEX = /^(\d+)min$/;

// ============================================================
// State management
// ============================================================

export function initialState(level: Level = 'g', step: Step = 1): ProgressionState {
  if (!LEVELS.includes(level) || ![1, 2, 3].includes(step)) {
    throw new Error('level must be g/m/c and step must be 1, 2, or 3');
  }
  return {
    level,
    step,
    weeks_on_step: 0,
    counts: { too_easy: 0, just_right: 0, too_hard: 0 },
  };
}

export function validateState(state: ProgressionState): void {
  if (!state || typeof state !== 'object') throw new Error('state must be an object');
  if (!LEVELS.includes(state.level)) throw new Error('state.level must be g, m, or c');
  if (!Number.isInteger(state.step) || ![1, 2, 3].includes(state.step)) throw new Error('state.step must be 1, 2, or 3');
  if (!Number.isInteger(state.weeks_on_step) || state.weeks_on_step < 0) throw new Error('state.weeks_on_step must be a non-negative integer');
  const counts = state.counts;
  if (!counts || typeof counts !== 'object') throw new Error('state.counts must contain non-negative integer counters');
  for (const k of RATINGS) {
    if (!Number.isInteger(counts[k]) || counts[k] < 0) throw new Error('state.counts must contain non-negative integer counters');
  }
}

// ============================================================
// Dose policies
// ============================================================

export function dosePolicy(level: Level, step: Step, easierWeek = false): DosePolicy {
  if (!LEVELS.includes(level) || ![1, 2, 3].includes(step)) {
    throw new Error('invalid progression level or step');
  }
  let policy: string;
  if (step === 1) policy = 'template_dose';
  else if (step === 2) policy = 'add_2_reps_or_10_seconds_per_set';
  else policy = 'add_1_set_to_main_exercises';
  if (easierWeek) {
    return { step_policy: policy, week_policy: 'one_set_fewer_per_exercise_minimum_1' };
  }
  return { step_policy: policy, week_policy: 'regular' };
}

// ============================================================
// Dose progression
// ============================================================

export interface ProgressedDoseOptions {
  dose: string;
  level: Level;
  step: Step;
  kind?: 'strength' | 'balance' | 'cardio';
  easier_week?: boolean;
  cap?: { sets?: number; reps?: number; seconds?: number };
}

export function progressedDose(options: ProgressedDoseOptions): string {
  const { dose, level, step, kind = 'strength', easier_week = false, cap } = options;

  if (!LEVELS.includes(level) || ![1, 2, 3].includes(step)) {
    throw new Error('invalid progression level or step');
  }

  // Cardio minutes: no step increase
  if (MINUTES_REGEX.test(dose)) return dose;

  let timed = false;
  let match = dose.match(REPS_REGEX);
  if (!match) {
    match = dose.match(SECONDS_REGEX);
    timed = true;
  }
  if (!match) throw new Error(`unrecognised dose: ${dose}`);

  let sets = parseInt(match[1], 10);
  let amount: string | number | null = match[2];

  if (amount === 'AMRAP') {
    if (level === 'g') throw new Error("Gentle doses are never 'max' (AMRAP)");
    amount = null;
  } else {
    amount = parseInt(amount as string, 10);
  }

  if (kind === 'strength') {
    if (step >= 2 && amount !== null) {
      amount = (amount as number) + (timed ? 10 : 2);
    }
    if (step === 3) sets += 1;
  }

  if (easier_week) sets = Math.max(1, sets - 1);

  if (level === 'g') {
    const caps = { ...GENTLE_CAPS, ...cap };
    sets = Math.min(sets, caps.sets);
    if (kind === 'strength' && amount !== null) {
      amount = Math.min(amount as number, timed ? caps.seconds : caps.reps);
    }
  }

  return `${sets}x${amount === null ? 'AMRAP' : amount}${timed ? 's' : ''}`;
}

// ============================================================
// Level/step transitions
// ============================================================

export function downOne(state: ProgressionState): [Level, Step] {
  const { level, step } = state;
  if (step > 1) return [level, (step - 1) as Step];
  const idx = LEVELS.indexOf(level);
  if (idx > 0) return [LEVELS[idx - 1], 1];
  return [level, step];
}

export function upOne(state: ProgressionState): [Level, Step] {
  const { level, step } = state;
  if (step < 3) return [level, (step + 1) as Step];
  const idx = LEVELS.indexOf(level);
  if (idx < LEVELS.length - 1) return [LEVELS[idx + 1], 1];
  return [level, step];
}

// ============================================================
// Weekly review
// ============================================================

export function closeWeek(
  state: ProgressionState,
  rating: Rating | null = null
): WeeklyReviewResult {
  try {
    validateState(state);
    if (rating !== null && !RATINGS.includes(rating)) {
      throw new Error('rating must be too_easy, just_right, too_hard, or null');
    }
  } catch (e) {
    return {
      status: 'invalid_input',
      error: (e as Error).message,
      state: { ...state },
      review_recorded: false,
      rating: null,
      completed_week: 0,
      completed_week_type: 'regular',
      completed_week_policy: { step_policy: 'template_dose', week_policy: 'regular' },
      change: 'none',
      change_reason: 'invalid_input',
      effective_next_week: false,
      next_week_type: 'regular',
      next_week_policy: { step_policy: 'template_dose', week_policy: 'regular' },
    };
  }

  const oldState = { ...state };
  const completedWeek = oldState.weeks_on_step + 1;
  const easierWeek = completedWeek % 4 === 0;

  const working = { ...oldState, weeks_on_step: completedWeek };
  if (rating) working.counts[rating] += 1;

  let change: 'none' | 'up' | 'down' = 'none';
  let reason = 'no_qualifying_review';
  let level = working.level;
  let step = working.step;

  // Too-hard always takes priority
  if (rating && working.counts.too_hard >= 2) {
    const [newLevel, newStep] = downOne(working);
    if (newLevel !== level || newStep !== step) {
      level = newLevel;
      step = newStep;
      change = 'down';
      reason = 'two_too_hard_reviews';
    } else {
      reason = 'minimum_reached';
      // Clear counts at minimum so future reviews aren't blocked
      working.counts = { too_easy: 0, just_right: 0, too_hard: 0 };
    }
  } else if (rating && completedWeek >= 4) {
    const upQualified = working.counts.too_easy >= 2 || working.counts.just_right >= 3;
    if (upQualified) {
      const [newLevel, newStep] = upOne(working);
      if (newLevel !== level || newStep !== step) {
        level = newLevel;
        step = newStep;
        change = 'up';
        reason = working.counts.too_easy >= 2 ? 'two_too_easy_reviews' : 'three_just_right_reviews';
      } else {
        reason = 'maximum_reached';
      }
    } else {
      reason = 'upshift_not_qualified';
    }
  } else if (rating) {
    reason = 'upshift_waits_until_after_week_4';
  }

  let updated: ProgressionState;
  if (change !== 'none') {
    updated = { level, step, weeks_on_step: 0, counts: { too_easy: 0, just_right: 0, too_hard: 0 } };
  } else {
    updated = working;
  }

  const nextWeekEasier = (updated.weeks_on_step + 1) % 4 === 0;

  return {
    status: 'ok',
    state: updated,
    review_recorded: rating !== null,
    rating,
    completed_week: completedWeek,
    completed_week_type: easierWeek ? 'easier' : 'regular',
    completed_week_policy: dosePolicy(oldState.level, oldState.step, easierWeek),
    change,
    change_reason: reason,
    effective_next_week: change !== 'none',
    next_week_type: nextWeekEasier ? 'easier' : 'regular',
    next_week_policy: dosePolicy(updated.level, updated.step, nextWeekEasier),
  };
}