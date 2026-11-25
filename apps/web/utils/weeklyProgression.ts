/** Deterministic weekly progression state machine for Workout App 1.0.
 * TypeScript port of Decision Model/weekly_progression.py (21 Nov 2026 rules).
 */

export type Level = 'g' | 'm' | 'c';
export type Step = number;
export type Rating = 'too_easy' | 'just_right' | 'too_hard';
export type Region = 'upper' | 'lower' | 'core';
export type UpChangeKind = 'more_sets' | 'next_level' | 'harder';

export const LEVELS: Level[] = ['g', 'm', 'c'];
export const LEVEL_NAMES: Record<Level, string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };
export const RATINGS: Rating[] = ['too_easy', 'just_right', 'too_hard'];
export const REGIONS: Region[] = ['upper', 'lower', 'core'];

// Gentle guardrails (11 Nov 2026), trainer review reported complete 21 Nov 2026
export const GENTLE_CAPS = { sets: 3, reps: 12, seconds: 30 };

// Sets per exercise, by level (owner decision, 21 Nov 2026)
export const LEVEL_SETS: Record<Level, [number, number | null]> = {
  g: [1, 3],
  m: [2, 6],
  c: [3, null],
};

export const EASIER_WEEK_MIN_REPS = 6;
export const EASIER_WEEK_MIN_SECONDS = 15;
export const HARDER_MAX_REPS = 20;
export const HARDER_MAX_SECONDS = 60;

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

export interface DosePolicy {
  step_policy: string;
  sets_target: number;
  harder_steps: number;
  sets_per_exercise: { minimum: number; maximum: number | null };
  week_policy: string;
}

export interface WeeklyReviewOptions {
  max_sets?: number | null;
  next_level_max_sets?: number | null;
  max_level?: Level;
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
  change_kind: UpChangeKind | null;
  change_reason: string;
  effective_next_week: boolean;
  next_week_type: 'regular' | 'easier';
  next_week_policy: DosePolicy;
  error?: string;
}

export interface FeedbackResult {
  status: 'ok' | 'invalid_input';
  state: ProgressionState;
  change: string;
  reason?: string;
  error?: string;
}

export interface AfterBreakResult {
  status: 'ok' | 'invalid_input';
  state: ProgressionState;
  change: 'none' | 'down';
  weeks_off?: number;
  steps_back?: number | null;
  level_changed?: boolean;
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
// Dose policies
// ============================================================

export function dosePolicy(
  level: Level,
  step: number,
  easierWeek = false,
  sets?: number,
  harder = 0
): DosePolicy {
  if (!LEVELS.includes(level) || !isStrictInt(step) || step < 1) {
    throw new Error('invalid progression level or step');
  }
  const [lo, hi] = LEVEL_SETS[level];
  const resolvedSets = sets === undefined ? lo + step - 1 : sets;
  let policy: string;
  if (harder) {
    policy = 'harder_moves_more_reps_or_seconds';
  } else if (resolvedSets > lo) {
    policy = 'more_sets_on_main_exercises';
  } else {
    policy = 'template_dose';
  }
  return {
    step_policy: policy,
    sets_target: resolvedSets,
    harder_steps: harder,
    sets_per_exercise: { minimum: lo, maximum: hi },
    week_policy: easierWeek ? 'one_set_fewer_per_exercise_never_below_level_minimum' : 'regular',
  };
}

// ============================================================
// Dose progression
// ============================================================

export interface ProgressedDoseOptions {
  dose: string;
  level: Level;
  step: number;
  kind?: 'strength' | 'balance' | 'cardio';
  easier_week?: boolean;
  cap?: { sets?: number; reps?: number; seconds?: number };
  sets?: number;
  harder?: number;
}

export function progressedDose(options: ProgressedDoseOptions): string {
  const {
    dose,
    level,
    step,
    kind = 'strength',
    easier_week = false,
    cap,
    sets,
    harder = 0,
  } = options;

  if (!LEVELS.includes(level) || !isStrictInt(step) || step < 1) {
    throw new Error('invalid progression level or step');
  }
  if (!isStrictInt(harder) || harder < 0) {
    throw new Error('harder must be a non-negative integer');
  }

  if (MINUTES_REGEX.test(dose)) return dose;

  let timed = false;
  let match = dose.match(REPS_REGEX);
  if (!match) {
    match = dose.match(SECONDS_REGEX);
    timed = true;
  }
  if (!match) throw new Error(`unrecognised dose: ${dose}`);

  let nSets = parseInt(match[1], 10);
  let amount: string | number | null = match[2];

  if (amount === 'AMRAP') {
    if (level === 'g') throw new Error("Gentle doses are never 'max' (AMRAP)");
    amount = null;
  } else {
    amount = parseInt(amount as string, 10);
  }

  const [lo, hi] = LEVEL_SETS[level];
  const target = sets === undefined ? lo + step - 1 : sets;
  nSets = Math.max(nSets, lo);

  if (kind === 'strength') {
    nSets = Math.max(nSets, target);
    if (harder && amount !== null) {
      const limit = timed ? HARDER_MAX_SECONDS : HARDER_MAX_REPS;
      const grown = (amount as number) + harder * (timed ? 10 : 2);
      amount = Math.max(amount as number, Math.min(grown, limit));
    }
  }

  if (hi !== null) {
    nSets = Math.min(nSets, hi);
  }

  if (easier_week) {
    if (nSets - 1 >= lo) {
      nSets -= 1;
    } else if (amount !== null && level !== 'g') {
      const floor = timed ? EASIER_WEEK_MIN_SECONDS : EASIER_WEEK_MIN_REPS;
      amount = Math.max(floor, (amount as number) - (timed ? 10 : 2));
    }
  }

  if (level === 'g') {
    const caps = { ...GENTLE_CAPS };
    if (cap) {
      if (cap.sets !== undefined) caps.sets = Math.min(caps.sets, cap.sets);
      if (cap.reps !== undefined) caps.reps = Math.min(caps.reps, cap.reps);
      if (cap.seconds !== undefined) caps.seconds = Math.min(caps.seconds, cap.seconds);
    }
    nSets = Math.min(nSets, caps.sets);
    if (kind === 'strength' && amount !== null) {
      amount = Math.min(amount as number, timed ? caps.seconds : caps.reps);
    }
  }

  return `${nSets}x${amount === null ? 'AMRAP' : amount}${timed ? 's' : ''}`;
}

// ============================================================
// Level/step transitions
// ============================================================

export function downOne(state: ProgressionState): [Level, number, number, number] {
  const s = normaliseState(state);
  const { level, step, sets, harder } = s;
  if (harder > 0) {
    return [level, Math.max(1, step - 1), sets, harder - 1];
  }
  if (sets > LEVEL_SETS[level][0]) {
    return [level, Math.max(1, step - 1), sets - 1, 0];
  }
  const idx = LEVELS.indexOf(level);
  if (idx > 0) {
    const lower = LEVELS[idx - 1];
    return [lower, 1, LEVEL_SETS[lower][0], 0];
  }
  return [level, step, sets, harder];
}

export function upOne(
  state: ProgressionState,
  options: WeeklyReviewOptions = {}
): [Level, number, number, number, UpChangeKind] {
  const s = normaliseState(state);
  const { level, step, sets, harder } = s;
  const { max_sets = null, next_level_max_sets = null, max_level = 'c' } = options;

  const hi = LEVEL_SETS[level][1];
  const caps = [hi, max_sets].filter((c): c is number => c !== null && c !== undefined);
  if (caps.length === 0 || sets + 1 <= Math.min(...caps)) {
    return [level, step + 1, sets + 1, harder, 'more_sets'];
  }

  const idx = LEVELS.indexOf(level);
  if (idx < LEVELS.length - 1 && idx < LEVELS.indexOf(max_level)) {
    const nxt = LEVELS[idx + 1];
    const [loN, hiN] = LEVEL_SETS[nxt];
    if (next_level_max_sets === null || next_level_max_sets === undefined || next_level_max_sets >= loN) {
      let newSets = Math.max(loN, sets + 1);
      for (const c of [hiN, next_level_max_sets]) {
        if (c !== null && c !== undefined) {
          newSets = Math.min(newSets, c);
        }
      }
      return [nxt, 1, Math.max(loN, newSets), 0, 'next_level'];
    }
  }

  return [level, step + 1, sets, harder + 1, 'harder'];
}

export function carryAdjustments(oldState: ProgressionState, newState: ProgressionState): void {
  if (oldState.level === newState.level) {
    if (oldState.moves && Object.keys(oldState.moves).length > 0) {
      newState.moves = cloneState(oldState.moves);
    }
    if (oldState.regions && Object.keys(oldState.regions).length > 0) {
      newState.regions = cloneState(oldState.regions);
    }
  }
}

// ============================================================
// Weekly review
// ============================================================

export function closeWeek(
  state: ProgressionState,
  rating: Rating | null = null,
  options: WeeklyReviewOptions = {}
): WeeklyReviewResult {
  const { max_sets = null, next_level_max_sets = null, max_level = 'c' } = options;
  let normalised: NormalisedProgressionState;

  try {
    normalised = normaliseState(state);
    validateState(normalised);
    if (rating !== null && !RATINGS.includes(rating)) {
      throw new Error('rating must be too_easy, just_right, too_hard, or null');
    }
    if (!LEVELS.includes(max_level)) {
      throw new Error('max_level must be g, m, or c');
    }
    for (const [name, val] of [
      ['max_sets', max_sets],
      ['next_level_max_sets', next_level_max_sets],
    ] as const) {
      if (val !== null && val !== undefined && (!isStrictInt(val) || val < 0)) {
        throw new Error(`${name} must be a non-negative integer or null`);
      }
    }
  } catch (e) {
    return {
      status: 'invalid_input',
      error: (e as Error).message,
      state: cloneState(state),
      review_recorded: false,
      rating: null,
      completed_week: 0,
      completed_week_type: 'regular',
      completed_week_policy: dosePolicy('g', 1, false),
      change: 'none',
      change_kind: null,
      change_reason: 'invalid_input',
      effective_next_week: false,
      next_week_type: 'regular',
      next_week_policy: dosePolicy('g', 1, false),
    };
  }

  const oldState = cloneState(normalised);
  const completedWeek = oldState.weeks_on_step + 1;
  const easierWeek = completedWeek % 4 === 0;

  const working = cloneState(oldState);
  working.weeks_on_step = completedWeek;
  if (rating !== null) {
    working.counts[rating] += 1;
  }

  let change: 'none' | 'up' | 'down' = 'none';
  let reason = 'no_qualifying_review';
  let kind: UpChangeKind | null = null;
  let nextTuple: [Level, number, number, number] = [
    working.level,
    working.step,
    working.sets,
    working.harder,
  ];

  if (rating !== null && working.counts.too_hard >= 2) {
    const down = downOne(working);
    if (
      down[0] !== nextTuple[0] ||
      down[1] !== nextTuple[1] ||
      down[2] !== nextTuple[2] ||
      down[3] !== nextTuple[3]
    ) {
      nextTuple = down;
      change = 'down';
      reason = 'two_too_hard_reviews';
    } else {
      reason = 'minimum_reached';
      working.counts = { too_easy: 0, just_right: 0, too_hard: 0 };
    }
  } else if (rating !== null && completedWeek >= 4) {
    const upQualified = working.counts.too_easy >= 2 || working.counts.just_right >= 3;
    if (upQualified) {
      const [uLevel, uStep, uSets, uHarder, uKind] = upOne(working, {
        max_sets,
        next_level_max_sets,
        max_level,
      });
      nextTuple = [uLevel, uStep, uSets, uHarder];
      kind = uKind;
      change = 'up';
      reason = working.counts.too_easy >= 2 ? 'two_too_easy_reviews' : 'three_just_right_reviews';
    } else {
      reason = 'upshift_not_qualified';
    }
  } else if (rating !== null) {
    reason = 'upshift_waits_until_after_week_4';
  }

  let updated: ProgressionState;
  if (change !== 'none') {
    const [level, step, sets, harder] = nextTuple;
    updated = {
      level,
      step,
      sets,
      harder,
      weeks_on_step: 0,
      counts: { too_easy: 0, just_right: 0, too_hard: 0 },
    };
    carryAdjustments(working, updated);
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
    completed_week_policy: dosePolicy(
      oldState.level,
      oldState.step,
      easierWeek,
      oldState.sets,
      oldState.harder
    ),
    change,
    change_kind: kind,
    change_reason: reason,
    effective_next_week: change !== 'none',
    next_week_type: nextWeekEasier ? 'easier' : 'regular',
    next_week_policy: dosePolicy(
      updated.level,
      updated.step,
      nextWeekEasier,
      updated.sets,
      updated.harder
    ),
  };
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

export function adjustedDose(
  dose: string,
  level: Level,
  setsDelta = 0,
  effortDelta = 0
): string {
  if (!LEVELS.includes(level)) {
    throw new Error('level must be g, m or c');
  }
  if (!isStrictInt(setsDelta) || !isStrictInt(effortDelta)) {
    throw new Error('adjustments must be whole numbers');
  }
  if (MINUTES_REGEX.test(dose)) {
    return dose;
  }
  let [nSets, amount, timed] = parseDose(dose);
  const [lo, hi] = LEVEL_SETS[level];
  nSets = Math.max(lo, nSets + setsDelta);
  if (hi !== null) {
    nSets = Math.min(nSets, hi);
  }
  if (amount !== null && effortDelta !== 0) {
    const step = timed ? 10 : 2;
    if (effortDelta > 0) {
      let limit = timed ? HARDER_MAX_SECONDS : HARDER_MAX_REPS;
      if (level === 'g') {
        limit = Math.min(limit, timed ? GENTLE_CAPS.seconds : GENTLE_CAPS.reps);
      }
      amount = Math.max(amount, Math.min(amount + effortDelta * step, limit));
    } else {
      const floor = timed ? EASIER_WEEK_MIN_SECONDS : EASIER_WEEK_MIN_REPS;
      amount = Math.min(amount, Math.max(amount + effortDelta * step, floor));
    }
  }
  return `${nSets}x${amount === null ? 'AMRAP' : amount}${timed ? 's' : ''}`;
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

export function regionFeedback(
  state: ProgressionState,
  region: Region,
  rating: Rating
): FeedbackResult {
  let normalised: NormalisedProgressionState;
  try {
    normalised = normaliseState(state);
    validateState({
      ...normalised,
      weeks_on_step: normalised.weeks_on_step ?? 0,
      counts: normalised.counts ?? { too_easy: 0, just_right: 0, too_hard: 0 },
    });
    if (!REGIONS.includes(region)) {
      throw new Error('region must be upper, lower or core');
    }
    if (!RATINGS.includes(rating)) {
      throw new Error('rating must be too_easy, just_right or too_hard');
    }
  } catch (e) {
    return {
      status: 'invalid_input',
      error: (e as Error).message,
      state: cloneState(state),
      change: 'none',
    };
  }

  const [lo, hi] = LEVEL_SETS[normalised.level];
  if (!normalised.regions) {
    normalised.regions = {};
  }
  let offset = normalised.regions[region] ?? 0;
  let change = 'none';

  if (
    rating === 'too_easy' &&
    offset < REGION_OFFSET_MAX &&
    (hi === null || normalised.sets + offset + 1 <= hi)
  ) {
    offset += 1;
    change = 'one_more_set';
  } else if (rating === 'too_hard' && normalised.sets + offset - 1 >= lo) {
    offset -= 1;
    change = 'one_set_fewer';
  }

  if (offset !== 0) {
    normalised.regions[region] = offset;
  } else {
    delete normalised.regions[region];
  }
  if (Object.keys(normalised.regions).length === 0) {
    delete normalised.regions;
  }

  const reason =
    change !== 'none' ? rating : rating !== 'just_right' ? 'level_limit' : 'just_right';

  return { status: 'ok', state: normalised, change, reason };
}

export function afterBreak(state: ProgressionState, weeksOff: number): AfterBreakResult {
  let normalised: NormalisedProgressionState;
  try {
    normalised = normaliseState(state);
    validateState(normalised);
    if (!isStrictInt(weeksOff) || weeksOff < 0) {
      throw new Error('weeks_off must be a whole number of weeks, 0 or more');
    }
  } catch (e) {
    return {
      status: 'invalid_input',
      error: (e as Error).message,
      state: cloneState(state),
      change: 'none',
    };
  }

  const oldState = cloneState(normalised);
  if (weeksOff < 2) {
    return {
      status: 'ok',
      state: oldState,
      change: 'none',
      weeks_off: weeksOff,
      steps_back: 0,
    };
  }

  if (weeksOff >= 8) {
    const idx = LEVELS.indexOf(oldState.level);
    const newState = initialState(LEVELS[Math.max(0, idx - 1)]);
    carryAdjustments(oldState, newState);
    return {
      status: 'ok',
      state: newState,
      change: 'down',
      weeks_off: weeksOff,
      steps_back: null,
      level_changed: newState.level !== oldState.level,
    };
  }

  const stepsBack = weeksOff < 4 ? 1 : 2;
  const s = cloneState(oldState);
  const lo = LEVEL_SETS[s.level][0];
  for (let i = 0; i < stepsBack; i += 1) {
    if (s.harder > 0) {
      s.harder -= 1;
    } else if (s.sets > lo) {
      s.sets -= 1;
    } else {
      break;
    }
    s.step = Math.max(1, s.step - 1);
  }
  s.weeks_on_step = 0;
  s.counts = { too_easy: 0, just_right: 0, too_hard: 0 };
  const changed = s.sets !== oldState.sets || s.harder !== oldState.harder;

  return {
    status: 'ok',
    state: s,
    change: changed ? 'down' : 'none',
    weeks_off: weeksOff,
    steps_back: stepsBack,
    level_changed: false,
  };
}
