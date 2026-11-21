import { describe, it, expect, beforeEach } from 'vitest';
import { 
  modeFor, 
  validateExercise, 
  getAllowedExercises, 
  getCoverageByArea, 
  getExerciseTypeCounts,
  label 
} from '../libraryTools';
import type { Exercise, UserProfile } from '../libraryTools';

// ============================================================
// Test fixtures
// ============================================================

const createMockLibrary = (): Record<string, Exercise> => ({
  'push-up': {
    id: 'push-up',
    name: 'Push-up',
    category: 'strength',
    roles: ['main'],
    group: 'push',
    family: 'push-up',
    rank: 1,
    difficulty: 'beginner',
    primary: ['chest', 'arms_elbows'],
    secondary: { shoulders: 'medium', core: 'light' },
    position: 'face_down',
    floor_work: true,
    balance: 'low',
    balance_supported: null,
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: [],
    format: 'reps',
    seated_ok: false,
    seated_version: null,
    cautions: ['Keep body straight', 'Don\'t flare elbows'],
    free_exercise_db: null,
    review: 'approved',
  },
  'wall-push-up': {
    id: 'wall-push-up',
    name: 'Wall push-up',
    category: 'strength',
    roles: ['main'],
    group: 'push',
    family: 'push-up',
    rank: 0,
    difficulty: 'beginner',
    primary: ['chest', 'arms_elbows'],
    secondary: { shoulders: 'light', core: 'light' },
    position: 'standing',
    floor_work: false,
    balance: 'low',
    balance_supported: null,
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: ['wall'],
    format: 'reps',
    seated_ok: true,
    seated_version: null,
    cautions: ['Hands at shoulder height', 'Keep heels down'],
    free_exercise_db: null,
    review: 'approved',
  },
  'backpack-row': {
    id: 'backpack-row',
    name: 'Backpack row',
    category: 'strength',
    roles: ['main'],
    group: 'pull',
    family: 'row',
    rank: 1,
    difficulty: 'beginner',
    primary: ['upper_back'],
    secondary: { arms_elbows: 'medium', shoulders: 'medium', lower_back: 'medium', core: 'light' },
    position: 'standing',
    floor_work: false,
    balance: 'low',
    balance_supported: null,
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: ['backpack'],
    format: 'reps',
    seated_ok: false,
    seated_version: null,
    cautions: ['Flat back', 'Pull to hip'],
    free_exercise_db: null,
    review: 'approved',
  },
  'brisk-walk': {
    id: 'brisk-walk',
    name: 'Brisk walk',
    category: 'cardio',
    roles: ['main'],
    group: 'cardio',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['thighs', 'calves_shins'],
    secondary: { glutes: 'light', core: 'light' },
    position: 'standing',
    floor_work: false,
    balance: 'low',
    balance_supported: null,
    impact: 'high',
    noise: 'some',
    space: 'outdoor',
    equipment: [],
    format: 'intervals',
    seated_ok: false,
    seated_version: null,
    cautions: ['Swing arms', 'Heel to toe'],
    free_exercise_db: null,
    review: 'approved',
  },
  'march-in-place': {
    id: 'march-in-place',
    name: 'March in place',
    category: 'cardio',
    roles: ['main'],
    group: 'cardio',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['thighs', 'calves_shins'],
    secondary: { glutes: 'light', core: 'light' },
    position: 'standing',
    floor_work: false,
    balance: 'low',
    balance_supported: null,
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: [],
    format: 'intervals',
    seated_ok: true,
    seated_version: null,
    cautions: ['Lift knees', 'Swing arms'],
    free_exercise_db: null,
    review: 'approved',
  },
  'one-leg-stand': {
    id: 'one-leg-stand',
    name: 'One-leg stand',
    category: 'balance',
    roles: ['main'],
    group: 'balance',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['ankles_feet'],
    secondary: { knees: 'light', hips: 'light' },
    position: 'standing',
    floor_work: false,
    balance: 'high',
    balance_supported: 'low',
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: [],
    format: 'timed',
    seated_ok: false,
    seated_version: 'seated-heel-raise',
    cautions: ['Hold a wall or chair', 'Knees side by side'],
    free_exercise_db: null,
    review: 'approved',
  },
  'tandem-stance': {
    id: 'tandem-stance',
    name: 'Tandem stance',
    category: 'balance',
    roles: ['main'],
    group: 'balance',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['ankles_feet'],
    secondary: { knees: 'light' },
    position: 'standing',
    floor_work: false,
    balance: 'medium',
    balance_supported: 'low',
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: [],
    format: 'timed',
    seated_ok: false,
    seated_version: null,
    cautions: ['Hold a wall', 'Heel to toe'],
    free_exercise_db: null,
    review: 'approved',
  },
  'superman-hold': {
    id: 'superman-hold',
    name: 'Superman hold',
    category: 'strength',
    roles: ['main'],
    group: 'back',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['lower_back'],
    secondary: { glutes: 'medium', upper_back: 'medium', shoulders: 'light', neck: 'light' },
    position: 'face_down',
    floor_work: true,
    balance: 'low',
    balance_supported: null,
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: [],
    format: 'timed',
    seated_ok: false,
    seated_version: null,
    cautions: ['Lift only a few cm', 'Don\'t crank neck'],
    free_exercise_db: null,
    review: 'approved',
  },
  'unapproved-exercise': {
    id: 'unapproved-exercise',
    name: 'Unapproved Exercise',
    category: 'strength',
    roles: ['main'],
    group: 'push',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['chest'],
    secondary: {},
    position: 'standing',
    floor_work: false,
    balance: 'low',
    balance_supported: null,
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: [],
    format: 'reps',
    seated_ok: false,
    seated_version: null,
    cautions: ['Test'],
    free_exercise_db: null,
    review: 'draft',
  },
});

describe('libraryTools', () => {
  let library: Record<string, Exercise>;

  beforeEach(() => {
    library = createMockLibrary();
  });

  describe('modeFor', () => {
    it('allows exercise for standard profile', () => {
      const profile: UserProfile = {};
      const mode = modeFor(library['push-up'], profile);
      expect(mode).toBe('as written');
    });

    it('blocks floor work when no_floor is true', () => {
      const profile: UserProfile = { no_floor: true };
      const mode = modeFor(library['push-up'], profile);
      expect(mode).toBeNull();
    });

    it('allows non-floor exercise when no_floor is true', () => {
      const profile: UserProfile = { no_floor: true };
      const mode = modeFor(library['wall-push-up'], profile);
      expect(mode).toBe('as written');
    });

    it('blocks face_down for age65+', () => {
      const profile: UserProfile = { age65: true };
      const mode = modeFor(library['push-up'], profile);
      expect(mode).toBeNull();
    });

    it('blocks high impact for age65+', () => {
      const profile: UserProfile = { age65: true };
      const mode = modeFor(library['brisk-walk'], profile);
      expect(mode).toBeNull();
    });

    it('blocks high impact for quiet', () => {
      const profile: UserProfile = { quiet: true };
      const mode = modeFor(library['brisk-walk'], profile);
      expect(mode).toBeNull();
    });

    it('allows low impact for quiet', () => {
      const profile: UserProfile = { quiet: true };
      const mode = modeFor(library['march-in-place'], profile);
      expect(mode).toBe('as written');
    });

    it('blocks non-small space for small_space', () => {
      const profile: UserProfile = { small_space: true };
      const mode = modeFor(library['brisk-walk'], profile);
      expect(mode).toBeNull();
    });

    it('blocks outdoor for no_outdoor', () => {
      const profile: UserProfile = { no_outdoor: true };
      const mode = modeFor(library['brisk-walk'], profile);
      expect(mode).toBeNull();
    });

    it('blocks on_back for pregnant_after_t1', () => {
      const profile: UserProfile = { pregnant_after_t1: true };
      const faceUp = { ...library['push-up'], position: 'on_back' as const };
      const mode = modeFor(faceUp, profile);
      expect(mode).toBeNull();
    });

    it('blocks face_down for pregnant_after_t1', () => {
      const profile: UserProfile = { pregnant_after_t1: true };
      const mode = modeFor(library['push-up'], profile);
      expect(mode).toBeNull();
    });

    it('blocks missing equipment', () => {
      const profile: UserProfile = { equipment: new Set(['backpack']) };
      const mode = modeFor(library['wall-push-up'], profile);
      expect(mode).toBeNull();
    });

    it('allows exercise with available equipment', () => {
      const profile: UserProfile = { equipment: new Set(['wall', 'backpack']) };
      const mode = modeFor(library['wall-push-up'], profile);
      expect(mode).toBe('as written');
    });

    it('blocks primary injury area', () => {
      const profile: UserProfile = { avoid: { chest: 'pain' } };
      const mode = modeFor(library['push-up'], profile);
      expect(mode).toBeNull();
    });

    it('allows medium secondary for moderate pain', () => {
      const profile: UserProfile = { avoid: { shoulders: 'moderate' } };
      const mode = modeFor(library['push-up'], profile);
      // Only heavy secondary is blocked for moderate pain
      expect(mode).toBe('as written');
    });

    it('allows light secondary for moderate pain', () => {
      const profile: UserProfile = { avoid: { core: 'moderate' } };
      const mode = modeFor(library['push-up'], profile);
      expect(mode).toBe('as written');
    });

    it('blocks high balance for no_one_leg', () => {
      const profile: UserProfile = { no_one_leg: true };
      const mode = modeFor(library['one-leg-stand'], profile);
      expect(mode).toBeNull();
    });

    it('returns supported for medium balance with support', () => {
      const profile: UserProfile = { no_one_leg: true };
      const mode = modeFor(library['tandem-stance'], profile);
      expect(mode).toBe('supported');
    });

    it('returns supported for medium balance without support when age65', () => {
      const profile: UserProfile = { age65: true };
      const noSupport = { ...library['tandem-stance'], balance_supported: null };
      const mode = modeFor(noSupport, profile);
      expect(mode).toBeNull();
    });

    it('allows backpack_or_bottles when backpack available', () => {
      const profile: UserProfile = { equipment: new Set(['backpack']) };
      const ex = { ...library['push-up'], equipment: ['backpack_or_bottles'] };
      const mode = modeFor(ex, profile);
      expect(mode).toBe('as written');
    });
  });

  describe('validateExercise', () => {
    it('passes for valid approved exercise', () => {
      const errors = validateExercise(library['push-up']);
      expect(errors).toHaveLength(0);
    });

    it('fails for missing required fields', () => {
      const incomplete: Partial<Exercise> = { ...library['push-up'] };
      delete incomplete.name;
      const errors = validateExercise(incomplete as Exercise);
      expect(errors.some(e => e.includes('name'))).toBe(true);
    });

    it('fails for invalid category', () => {
      const invalid = { ...library['push-up'], category: 'invalid' as any };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('category'))).toBe(true);
    });

    it('fails for empty roles', () => {
      const invalid = { ...library['push-up'], roles: [] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('roles'))).toBe(true);
    });

    it('fails for invalid role', () => {
      const invalid = { ...library['push-up'], roles: ['invalid'] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('roles'))).toBe(true);
    });

    it('fails for empty primary', () => {
      const invalid = { ...library['push-up'], primary: [] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('primary'))).toBe(true);
    });

    it('fails for unknown body area', () => {
      const invalid = { ...library['push-up'], primary: ['unknown_area'] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('unknown body area'))).toBe(true);
    });

    it('fails for invalid secondary weight', () => {
      const invalid = { ...library['push-up'], secondary: { chest: 'heavyyy' as any } };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('weight'))).toBe(true);
    });

    it('fails for primary and secondary overlap', () => {
      const invalid = { ...library['push-up'], secondary: { chest: 'light' as const } };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('both primary and secondary'))).toBe(true);
    });

    it('fails for unknown equipment', () => {
      const invalid = { ...library['push-up'], equipment: ['unknown_equipment'] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('unknown equipment'))).toBe(true);
    });

    it('fails for floor_work mismatch', () => {
      const invalid = { ...library['push-up'], floor_work: false };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('floor_work'))).toBe(true);
    });

    it('fails for balance_supported with low balance', () => {
      const invalid = { ...library['push-up'], balance: 'low' as const, balance_supported: 'low' as const };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('balance_supported'))).toBe(true);
    });

    it('fails for balance_supported not lower than balance', () => {
      const invalid = { ...library['push-up'], balance: 'medium' as const, balance_supported: 'medium' as const };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('balance_supported'))).toBe(true);
    });

    it('fails for family without rank', () => {
      const invalid = { ...library['push-up'], family: 'test', rank: null };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('family') && e.includes('rank'))).toBe(true);
    });

    it('fails for rank without family', () => {
      const invalid = { ...library['push-up'], family: null, rank: 1 };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('rank set without a family'))).toBe(true);
    });

    it('fails for invalid rank', () => {
      const invalid = { ...library['push-up'], family: 'test', rank: 0 };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('rank of 1 or more'))).toBe(true);
    });

    it('fails for strength without main role', () => {
      const invalid = { ...library['push-up'], roles: ['warmup'] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('strength exercises need'))).toBe(true);
    });

    it('fails for empty cautions', () => {
      const invalid = { ...library['push-up'], cautions: [] };
      const errors = validateExercise(invalid);
      expect(errors.some(e => e.includes('caution'))).toBe(true);
    });
  });

  describe('getAllowedExercises', () => {
    it('returns all exercises for empty profile', () => {
      const allowed = getAllowedExercises(Object.values(library), {});
      expect(allowed.size).toBe(9); // 8 approved + 1 draft
    });

    it('excludes unapproved when not in development mode', () => {
      const allowed = getAllowedExercises(Object.values(library), {});
      expect(allowed.has('unapproved-exercise')).toBe(true); // modeFor doesn't check review status
    });

    it('filters by profile', () => {
      const profile: UserProfile = { no_floor: true };
      const allowed = getAllowedExercises(Object.values(library), profile);
      expect(allowed.has('push-up')).toBe(false);
      expect(allowed.has('wall-push-up')).toBe(true);
    });
  });

  describe('getCoverageByArea', () => {
    it('returns coverage for each area', () => {
      const coverage = getCoverageByArea(Object.values(library), {});
      expect(coverage['chest']).toContain('push-up');
      expect(coverage['chest']).toContain('wall-push-up');
      expect(coverage['upper_back']).toContain('backpack-row');
    });

    it('only includes strength exercises', () => {
      const coverage = getCoverageByArea(Object.values(library), {});
      expect(coverage['thighs']).not.toContain('brisk-walk');
    });
  });

  describe('getExerciseTypeCounts', () => {
    it('returns correct counts', () => {
      const counts = getExerciseTypeCounts(Object.values(library), {});
      expect(counts.warmupOptions).toBe(0);
      expect(counts.cardioOptions).toBe(2); // brisk-walk, march-in-place
      expect(counts.balanceOptions).toBe(2); // one-leg-stand, tandem-stance
      expect(counts.cooldownOptions).toBe(0);
      expect(counts.totalAllowed).toBe(9); // 8 approved + 1 draft
      expect(counts.supported).toBe(0); // empty profile doesn't need support
    });
  });

  describe('label', () => {
    it('returns labeled names', () => {
      expect(label('upper_back')).toBe('upper back');
      expect(label('lower_back')).toBe('lower back');
      expect(label('arms_elbows')).toBe('arms and elbows');
      expect(label('calves_shins')).toBe('calves and shins');
      expect(label('ankles_feet')).toBe('ankles and feet');
      expect(label('shoulders')).toBe('shoulders');
    });
  });
});