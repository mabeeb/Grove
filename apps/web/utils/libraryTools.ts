/** Exercise library filters for Workout App 1.0 (TypeScript port of library_tools.py).
 *  Used by templateTools, dailyAdjustments, and planEngine for safety filtering.
 */

export interface Exercise {
  id: string;
  name: string;
  category: 'strength' | 'cardio' | 'balance' | 'mobility';
  roles: string[];
  group: string;
  family: string | null;
  rank: number | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  primary: string[];
  secondary: Record<string, 'light' | 'medium' | 'heavy'>;
  position: string;
  floor_work: boolean;
  balance: 'low' | 'medium' | 'high';
  balance_supported: string | null;
  impact: 'low' | 'high';
  noise: 'quiet' | 'some' | 'loud';
  space: 'small' | 'room' | 'outdoor';
  equipment: string[];
  format: 'reps' | 'per_side_reps' | 'timed' | 'per_side_timed' | 'intervals';
  seated_ok: boolean;
  seated_version: string | null;
  cautions: string[];
  free_exercise_db: any;
  review: 'draft' | 'reviewed' | 'approved';
}

export interface UserProfile {
  age65?: boolean;
  no_floor?: boolean;
  no_one_leg?: boolean;
  pregnant?: boolean;
  pregnant_after_t1?: boolean;
  small_space?: boolean;
  no_outdoor?: boolean;
  quiet?: boolean;
  equipment?: Set<string> | null;
  avoid?: Record<string, 'pain' | 'moderate' | 'strong'>;
}

export type ModeResult = 'as written' | 'supported' | null;

const AREAS = [
  'neck', 'shoulders', 'upper_back', 'lower_back', 'chest', 'arms_elbows', 'wrists',
  'core', 'hips', 'glutes', 'thighs', 'knees', 'calves_shins', 'ankles_feet',
];

export const COVERAGE_AREAS = [
  'chest', 'shoulders', 'upper_back', 'lower_back', 'arms_elbows',
  'core', 'glutes', 'thighs', 'calves_shins',
];

const LABEL: Record<string, string> = {
  upper_back: 'upper back',
  lower_back: 'lower back',
  arms_elbows: 'arms and elbows',
  calves_shins: 'calves and shins',
  ankles_feet: 'ankles and feet',
};

const ENUMS = {
  category: new Set(['strength', 'cardio', 'balance', 'mobility']),
  group: new Set(['warmup', 'cardio', 'push', 'pull', 'arms', 'back', 'squat', 'lunge', 'hinge', 'calf', 'core', 'balance', 'mobility', 'hips']),
  difficulty: new Set(['beginner', 'intermediate', 'advanced']),
  position: new Set(['standing', 'seated', 'inclined', 'plank', 'kneeling', 'all_fours', 'face_down', 'on_back', 'side_lying']),
  balance: new Set(['low', 'medium', 'high']),
  impact: new Set(['low', 'high']),
  noise: new Set(['quiet', 'some', 'loud']),
  space: new Set(['small', 'room', 'outdoor']),
  format: new Set(['reps', 'per_side_reps', 'timed', 'per_side_timed', 'intervals']),
  review: new Set(['draft', 'reviewed', 'approved']),
};

const ROLES = new Set(['warmup', 'main', 'cooldown']);
const WEIGHTS = new Set(['light', 'medium', 'heavy']);
const EQUIPMENT = new Set(['wall', 'table_or_counter', 'sturdy_chair', 'stable_step', 'backpack', 'backpack_or_bottles', 'doorway']);
const FLOOR_POSITIONS = new Set(['plank', 'kneeling', 'all_fours', 'face_down', 'on_back', 'side_lying']);

// 11 Nov 2026: wall and doorway are choices on the equipment question, so like every other
// item they are used only when the person ticks them. Nothing is assumed any more.
const ALWAYS_AVAILABLE = new Set<string>();

const BALANCE_ORDER: Record<string, number> = { low: 0, medium: 1, high: 2 };

const REQUIRED_FIELDS = [
  'id', 'name', 'category', 'roles', 'group', 'family', 'rank', 'difficulty',
  'primary', 'secondary', 'position', 'floor_work', 'balance', 'balance_supported',
  'impact', 'noise', 'space', 'equipment', 'format', 'seated_ok', 'seated_version',
  'cautions', 'free_exercise_db', 'review',
];

export function label(area: string): string {
  return LABEL[area] || area;
}

/** Main filter: returns 'as written', 'supported', or null (not allowed) for a user profile. */
export function modeFor(exercise: Exercise, profile: UserProfile): ModeResult {
  // Floor work
  if (profile.no_floor && exercise.floor_work) {
    return null;
  }

  // 65+: no face-down floor work
  if (profile.age65 && exercise.position === 'face_down') {
    return null;
  }

  // 65+ or quiet: no high impact
  if ((profile.age65 || profile.quiet) && exercise.impact === 'high') {
    return null;
  }

  // Quiet: only quiet exercises
  if (profile.quiet && exercise.noise !== 'quiet') {
    return null;
  }

  // Small space
  if (profile.small_space && exercise.space !== 'small') {
    return null;
  }

  // No outdoor
  if (profile.no_outdoor && exercise.space === 'outdoor') {
    return null;
  }

  // Pregnancy: no lying on back or belly after first trimester
  if (profile.pregnant_after_t1 && (exercise.position === 'on_back' || exercise.position === 'face_down')) {
    return null;
  }

  // Pregnancy: no head-below-hips (any trimester, until reviewer approves)
  if ((profile.pregnant || profile.pregnant_after_t1) && (exercise as any).head_below_hips) {
    return null;
  }

  // Equipment filter
  const have = profile.equipment;
  if (have !== undefined && have !== null) {
    for (const item of exercise.equipment) {
      if (ALWAYS_AVAILABLE.has(item)) continue;
      if (item === 'backpack_or_bottles') {
        if (!have.has('backpack') && !have.has('bottles')) {
          return null;
        }
      } else if (!have.has(item)) {
        return null;
      }
    }
  }

  // Injury/pain avoidance
  const avoid = profile.avoid || {};
  for (const [area, level] of Object.entries(avoid)) {
    if (exercise.primary.includes(area)) {
      return null;
    }
    const weight = exercise.secondary[area];
    if (weight && (level === 'pain' || (level === 'moderate' && weight === 'heavy'))) {
      return null;
    }
  }

  // Balance support needed
  const needsSupport = profile.no_one_leg || profile.age65 || profile.pregnant_after_t1;
  if (needsSupport && exercise.balance === 'high') {
    return null;
  }
  if (needsSupport && exercise.balance === 'medium') {
    return exercise.balance_supported ? 'supported' : null;
  }

  return 'as written';
}

/** Validate exercise tags (port of library_tools.validate). */
export function validateExercise(exercise: Exercise): string[] {
  const problems: string[] = [];

  // Check required fields
  for (const field of REQUIRED_FIELDS) {
    if (!(field in exercise)) {
      problems.push(`${exercise.id || '?'}: missing field ${field}`);
    }
  }

  // Check enums
  for (const [field, allowed] of Object.entries(ENUMS)) {
    const value = (exercise as any)[field];
    if (value !== undefined && !allowed.has(value)) {
      problems.push(`${exercise.id}: ${field} '${value}' is not one of ${Array.from(allowed).join(', ')}`);
    }
  }

  // Roles
  if (!exercise.roles || exercise.roles.length === 0 || !exercise.roles.every(r => ROLES.has(r))) {
    problems.push(`${exercise.id}: roles ${JSON.stringify(exercise.roles)} must be from ${Array.from(ROLES).join(', ')}`);
  }

  // Primary areas
  if (!exercise.primary || exercise.primary.length === 0) {
    problems.push(`${exercise.id}: needs at least one primary area`);
  }
  for (const area of [...exercise.primary, ...Object.keys(exercise.secondary)]) {
    if (!AREAS.includes(area)) {
      problems.push(`${exercise.id}: unknown body area '${area}'`);
    }
  }

  // Secondary weights
  for (const [area, weight] of Object.entries(exercise.secondary)) {
    if (!WEIGHTS.has(weight)) {
      problems.push(`${exercise.id}: helper weight '${weight}' for ${area} must be light, medium or heavy`);
    }
    if (exercise.primary.includes(area)) {
      problems.push(`${exercise.id}: ${area} is both primary and secondary`);
    }
  }

  // Equipment
  for (const item of exercise.equipment) {
    if (!EQUIPMENT.has(item)) {
      problems.push(`${exercise.id}: unknown equipment '${item}'`);
    }
  }

  // Floor work matches position
  const expectedFloorWork = FLOOR_POSITIONS.has(exercise.position);
  if (exercise.floor_work !== expectedFloorWork) {
    problems.push(`${exercise.id}: floor_work ${exercise.floor_work} doesn't match position '${exercise.position}'`);
  }

  // Balance supported
  const bs = exercise.balance_supported;
  if (bs !== null) {
    if (exercise.balance === 'low') {
      problems.push(`${exercise.id}: balance_supported is set but balance is already low`);
    } else if (!BALANCE_ORDER[bs] || BALANCE_ORDER[bs] >= BALANCE_ORDER[exercise.balance]) {
      problems.push(`${exercise.id}: balance_supported '${bs}' must be lower than balance '${exercise.balance}'`);
    }
  }

  // Seated version
  // Note: seated_version validation requires access to full library - done separately

  // Family/rank
  if (exercise.family === null && exercise.rank !== null) {
    problems.push(`${exercise.id}: rank set without a family`);
  }
  if (exercise.family !== null && (!Number.isInteger(exercise.rank) || (exercise.rank ?? 0) < 1)) {
    problems.push(`${exercise.id}: family '${exercise.family}' needs a rank of 1 or more`);
  }

  // Strength exercises need 'main' role
  if (exercise.category === 'strength' && !exercise.roles.includes('main')) {
    problems.push(`${exercise.id}: strength exercises need the 'main' role`);
  }

  // Cautions
  if (!exercise.cautions || exercise.cautions.length === 0) {
    problems.push(`${exercise.id}: add at least one caution for the write-up`);
  }

  return problems;
}

/** Get all exercises allowed for a profile, with mode info. */
export function getAllowedExercises(exercises: Exercise[], profile: UserProfile): Map<string, ModeResult> {
  const allowed = new Map<string, ModeResult>();
  for (const ex of exercises) {
    const mode = modeFor(ex, profile);
    if (mode) {
      allowed.set(ex.id, mode);
    }
  }
  return allowed;
}

/** Coverage by muscle group for a profile. */
export function getCoverageByArea(exercises: Exercise[], profile: UserProfile): Record<string, string[]> {
  const allowed = getAllowedExercises(exercises, profile);
  const strength = exercises.filter(e => allowed.has(e.id) && e.category === 'strength');
  const perArea: Record<string, string[]> = {};
  for (const area of COVERAGE_AREAS) {
    perArea[area] = strength.filter(e => e.primary.includes(area)).map(e => e.id);
  }
  return perArea;
}

/** Get counts of exercise types for a profile. */
export function getExerciseTypeCounts(exercises: Exercise[], profile: UserProfile): {
  warmupOptions: number;
  cardioOptions: number;
  balanceOptions: number;
  cooldownOptions: number;
  samplePlanKept: number;
  supported: number;
  totalAllowed: number;
} {
  const allowed = getAllowedExercises(exercises, profile);
  
  const samplePlan = [
    'push-up', 'incline-push-up', 'chair-dip', 'plank', 'squat', 'reverse-lunge',
    'step-up', 'calf-raise', 'backpack-row', 'superman-hold', 'leg-raise',
    'walk-jog-intervals',
  ];

  return {
    warmupOptions: exercises.filter(e => allowed.has(e.id) && e.roles.includes('warmup')).length,
    cardioOptions: exercises.filter(e => allowed.has(e.id) && e.category === 'cardio' && e.roles.includes('main')).length,
    balanceOptions: exercises.filter(e => allowed.has(e.id) && e.category === 'balance').length,
    cooldownOptions: exercises.filter(e => allowed.has(e.id) && e.roles.includes('cooldown')).length,
    samplePlanKept: samplePlan.filter(id => allowed.has(id)).length,
    supported: Array.from(allowed.values()).filter(m => m === 'supported').length,
    totalAllowed: allowed.size,
  };
}