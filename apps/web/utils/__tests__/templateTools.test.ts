import { describe, it, expect, beforeEach } from 'vitest';
import {
  doseText,
} from '../templateTools';
import type { Exercise } from '../templateTools';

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
    cautions: ['Keep body straight'],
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
    cautions: ['Hands at shoulder height'],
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
    cautions: ['Flat back'],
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
    cautions: ['Swing arms'],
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
    cautions: ['Lift knees'],
    free_exercise_db: null,
    review: 'approved',
  },
  'arm-circle': {
    id: 'arm-circle',
    name: 'Arm circle',
    category: 'mobility',
    roles: ['warmup'],
    group: 'arms',
    family: null,
    rank: null,
    difficulty: 'beginner',
    primary: ['shoulders'],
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
    seated_ok: true,
    seated_version: null,
    cautions: ['Small circles'],
    free_exercise_db: null,
    review: 'approved',
  },
  'chest-stretch': {
    id: 'chest-stretch',
    name: 'Chest stretch',
    category: 'mobility',
    roles: ['cooldown'],
    group: 'mobility',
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
    format: 'timed',
    seated_ok: true,
    seated_version: null,
    cautions: ['Don\'t force'],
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
});

describe('templateTools', () => {
  let library: Record<string, Exercise>;

  beforeEach(() => {
    library = createMockLibrary();
  });

  describe('doseText', () => {
    it('formats reps correctly', () => {
      const ex = library['push-up'];
      expect(doseText(ex, '3x10')).toBe('3 × 10');
      expect(doseText(ex, '3xAMRAP')).toBe('3 × max');
    });

    it('formats timed correctly', () => {
      const ex = library['superman-hold'];
      expect(doseText(ex, '3x30s')).toBe('3 × 30 s');
    });

    it('formats per_side correctly', () => {
      const perSideEx = { ...library['push-up'], format: 'per_side_reps' as const };
      expect(doseText(perSideEx, '2x10')).toBe('2 × 10 each side');
    });

    it('formats minutes correctly', () => {
      const ex = library['brisk-walk'];
      expect(doseText(ex, '15min')).toBe('15 min');
    });
  });
});