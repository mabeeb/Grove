/** Levels, ratings and per-move feedback for Workout App 1.0.
 * The weekly review (close week, steps, breaks) runs on the API (`/v1/progression/*`,
 * `Decision Model/weekly_progression.py`). `moveFeedback` is the phone's offline copy of
 * `weekly_progression.move_feedback`, used only when the API can't be reached.
 */

export type Level = 'g' | 'm' | 'c';
export type Step = number;
export type Rating = 'too_easy' | 'just_right' | 'too_hard';
export type Region = 'upper' | 'lower' | 'core';

export const LEVELS: Level[] = ['g', 'm', 'c'];
export const LEVEL_NAMES: Record<Level, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };
export const RATINGS: Rating[] = ['too_easy', 'just_right', 'too_hard'];
export const REGIONS: Region[] = ['upper', 'lower', 'core'];

// Sets per exercise, by level (owner decision, 21 Nov 2026)
export const LEVEL_SETS: Record<Level, [number, number | null]> = {
  g: [1, 3],
  m: [2, 6],
  c: [3, null],
};

export const MOVE_SETS_RANGE: [number, number] = [-5, 2];
export const MOVE_EFFORT_RANGE: [number, number] = [-2, 3];
export const REGION_OFFSET_MAX = 1;

export interface MoveAdjustment {
  sets: number;
  effort: number;
}

export interface ProgressionState {
  level: Level;
  step: number;
  sets?: number;
  harder?: number;
  weeks_on_step: number;
  counts: Record<Rating, number>;
  moves?: Record<string, MoveAdjustment>;
  regions?: Partial<Record<Region, number>>;
}

export interface NormalisedProgressionState extends ProgressionState {
  sets: number;
  harder: number;
}

export interface FeedbackResult {
  status: 'ok' | 'invalid_input';
  state: ProgressionState;
  change: string;
  reason?: string;
  error?: string;
}

const REPS_REGEX = /^(\d+)x(\d+|AMRAP)$/;
const SECONDS_REGEX = /^(\d+)x(\d+)s$/;
const MINUTES_REGEX = /^(\d+)min$/;

function cloneState<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function isStrictInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value);
}

// ============================================================
// State management
// ============================================================

export function initialState(level: Level = 'g', step: number = 1): NormalisedProgressionState {
  if (!LEVELS.includes(level) || !isStrictInt(step) || step < 1) {
    throw new Error('level must be g/m/c and step a whole number from 1');
  }
  return {
    level,
    step,
    sets: LEVEL_SETS[level][0] + step - 1,
    harder: 0,
    weeks_on_step: 0,
    counts: { too_easy: 0, just_right: 0, too_hard: 0 },
  };
}

export function normaliseState(state: ProgressionState): NormalisedProgressionState {
  const s = cloneState(state) as NormalisedProgressionState;
  if (s && typeof s === 'object' && LEVELS.includes(s.level) && isStrictInt(s.step)) {
    if (s.sets === undefined) {
      s.sets = LEVEL_SETS[s.level][0] + s.step - 1;
    }
    if (s.harder === undefined) {
      s.harder = 0;
    }
  }
  return s;
}

export function validateState(state: ProgressionState): void {
  if (!state || typeof state !== 'object') {
    throw new Error('state must be an object');
  }
  if (!LEVELS.includes(state.level)) {
    throw new Error('state.level must be g, m, or c');
  }
  if (!isStrictInt(state.step) || state.step < 1) {
    throw new Error('state.step must be a whole number from 1');
  }
  const [lo, hi] = LEVEL_SETS[state.level];
  if (!isStrictInt(state.sets) || state.sets < lo || (hi !== null && state.sets > hi)) {
    throw new Error("state.sets must be within the level's sets");
  }
  if (!isStrictInt(state.harder) || state.harder < 0) {
    throw new Error('state.harder must be a non-negative integer');
  }
  if (!isStrictInt(state.weeks_on_step) || state.weeks_on_step < 0) {
    throw new Error('state.weeks_on_step must be a non-negative integer');
  }
  const counts = state.counts;
  if (!counts || typeof counts !== 'object') {
    throw new Error('state.counts must contain non-negative integer counters');
  }
  for (const k of RATINGS) {
    if (!isStrictInt(counts[k]) || counts[k] < 0) {
      throw new Error('state.counts must contain non-negative integer counters');
    }
  }
  const moves = state.moves ?? {};
  if (typeof moves !== 'object' || Array.isArray(moves)) {
    throw new Error('state.moves must be an object');
  }
  for (const [moveId, adj] of Object.entries(moves)) {
    if (!moveId || !adj || typeof adj !== 'object' || Array.isArray(adj)) {
      throw new Error('state.moves must map exercise ids to {sets, effort} adjustments in range');
    }
    const keys = Object.keys(adj);
    if (keys.some((k) => k !== 'sets' && k !== 'effort')) {
      throw new Error('state.moves must map exercise ids to {sets, effort} adjustments in range');
    }
    const setsAdj = adj.sets ?? 0;
    const effortAdj = adj.effort ?? 0;
    if (
      !isStrictInt(setsAdj) ||
      !isStrictInt(effortAdj) ||
      setsAdj < MOVE_SETS_RANGE[0] ||
      setsAdj > MOVE_SETS_RANGE[1] ||
      effortAdj < MOVE_EFFORT_RANGE[0] ||
      effortAdj > MOVE_EFFORT_RANGE[1]
    ) {
      throw new Error('state.moves must map exercise ids to {sets, effort} adjustments in range');
    }
  }
  const regions = state.regions ?? {};
  if (typeof regions !== 'object' || Array.isArray(regions)) {
    throw new Error('state.regions must map upper, lower or core to a whole-number offset of at most 1');
  }
  for (const [reg, val] of Object.entries(regions)) {
    if (!REGIONS.includes(reg as Region) || !isStrictInt(val) || val < -10 || val > REGION_OFFSET_MAX) {
      throw new Error('state.regions must map upper, lower or core to a whole-number offset of at most 1');
    }
  }
}

// ============================================================
// Per-move, per-region & return-after-break flexibility (21 Nov 2026)
// ============================================================

function parseDose(dose: string): [number, number | null, boolean] {
  let m = dose.match(REPS_REGEX);
  if (m) {
    return [parseInt(m[1], 10), m[2] === 'AMRAP' ? null : parseInt(m[2], 10), false];
  }
  m = dose.match(SECONDS_REGEX);
  if (m) {
    return [parseInt(m[1], 10), parseInt(m[2], 10), true];
  }
  throw new Error(`unrecognised dose: ${dose}`);
}

export function moveFeedback(
  state: ProgressionState,
  exerciseId: string,
  rating: Rating,
  currentDose: string
): FeedbackResult {
  let normalised: NormalisedProgressionState;
  let nSets: number;
  let amount: number | null;
  try {
    normalised = normaliseState(state);
    validateState({
      ...normalised,
      weeks_on_step: normalised.weeks_on_step ?? 0,
      counts: normalised.counts ?? { too_easy: 0, just_right: 0, too_hard: 0 },
    });
    if (typeof exerciseId !== 'string' || !exerciseId) {
      throw new Error('exercise_id must be a non-empty string');
    }
    if (!RATINGS.includes(rating)) {
      throw new Error('rating must be too_easy, just_right or too_hard');
    }
    if (typeof currentDose !== 'string') {
      throw new Error('current_dose must be a dose such as 3x10');
    }
    if (MINUTES_REGEX.test(currentDose)) {
      return {
        status: 'ok',
        state: normalised,
        change: 'none',
        reason: 'cardio_minutes_follow_the_plan',
      };
    }
    [nSets, amount] = parseDose(currentDose);
  } catch (e) {
    return {
      status: 'invalid_input',
      error: (e as Error).message,
      state: cloneState(state),
      change: 'none',
    };
  }

  const [lo, hi] = LEVEL_SETS[normalised.level];
  if (!normalised.moves) {
    normalised.moves = {};
  }
  const existing = normalised.moves[exerciseId];
  const adj: MoveAdjustment = existing ? { ...existing } : { sets: 0, effort: 0 };

  let change = 'none';
  let reason = 'just_right';

  if (rating === 'too_easy') {
    if ((hi === null || nSets < hi) && adj.sets < MOVE_SETS_RANGE[1]) {
      adj.sets += 1;
      change = 'one_more_set';
      reason = 'too_easy';
    } else if (amount !== null && adj.effort < MOVE_EFFORT_RANGE[1]) {
      adj.effort += 1;
      change = 'more_reps_or_seconds';
      reason = 'too_easy';
    } else {
      reason = 'most_this_move_can_grow_for_now';
    }
  } else if (rating === 'too_hard') {
    if (nSets > lo && adj.sets > MOVE_SETS_RANGE[0]) {
      adj.sets -= 1;
      change = 'one_set_fewer';
      reason = 'too_hard';
    } else if (amount !== null && adj.effort > MOVE_EFFORT_RANGE[0]) {
      adj.effort -= 1;
      change = 'fewer_reps_or_seconds';
      reason = 'too_hard';
    } else {
      reason = 'try_swapping_this_move';
    }
  }

  if (adj.sets !== 0 || adj.effort !== 0) {
    normalised.moves[exerciseId] = adj;
  } else {
    delete normalised.moves[exerciseId];
  }
  if (Object.keys(normalised.moves).length === 0) {
    delete normalised.moves;
  }

  return { status: 'ok', state: normalised, change, reason };
}
