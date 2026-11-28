import { describe, it, expect } from 'vitest';
import {
  initialState,
  normaliseState,
  validateState,
  moveFeedback,
} from '../weeklyProgression';
import type { ProgressionState, Level } from '../weeklyProgression';

describe('weeklyProgression (21 Nov 2026 spec)', () => {
  describe('initialState & normaliseState', () => {
    it('creates default Gentle step 1 state with sets=1 and harder=0', () => {
      const state = initialState();
      expect(state).toEqual({
        level: 'g',
        step: 1,
        sets: 1,
        harder: 0,
        weeks_on_step: 0,
        counts: { too_easy: 0, just_right: 0, too_hard: 0 },
      });
    });

    it('creates Moderate step 2 state with sets=3 and harder=0', () => {
      const state = initialState('m', 2);
      expect(state.level).toBe('m');
      expect(state.step).toBe(2);
      expect(state.sets).toBe(3);
      expect(state.harder).toBe(0);
    });

    it('supports step >= 4 for Challenging level', () => {
      const state = initialState('c', 5);
      expect(state.sets).toBe(7);
      expect(state.harder).toBe(0);
    });

    it('throws on invalid level or non-positive step', () => {
      expect(() => initialState('x' as Level, 1)).toThrow('level must be g/m/c');
      expect(() => initialState('g', 0)).toThrow('step a whole number from 1');
    });

    it('backfills sets and harder for legacy pre-21-Nov records', () => {
      const legacy = {
        level: 'm',
        step: 3,
        weeks_on_step: 2,
        counts: { too_easy: 1, just_right: 1, too_hard: 0 },
      } as ProgressionState;
      const norm = normaliseState(legacy);
      expect(norm.sets).toBe(4);
      expect(norm.harder).toBe(0);
    });
  });

  describe('validateState', () => {
    it('accepts valid state with moves and regions', () => {
      const state: ProgressionState = {
        ...initialState('m', 2),
        moves: { push_up: { sets: 1, effort: -1 } },
        regions: { upper: 1, core: -1 },
      };
      expect(() => validateState(state)).not.toThrow();
    });

    it('rejects sets outside LEVEL_SETS bounds', () => {
      expect(() => validateState({ ...initialState('g', 1), sets: 4 })).toThrow(
        "state.sets must be within the level's sets"
      );
      expect(() => validateState({ ...initialState('m', 1), sets: 1 })).toThrow(
        "state.sets must be within the level's sets"
      );
      expect(() => validateState({ ...initialState('c', 1), sets: 2 })).toThrow(
        "state.sets must be within the level's sets"
      );
    });

    it('rejects out-of-range move or region adjustments', () => {
      expect(() =>
        validateState({
          ...initialState('m', 1),
          moves: { squat: { sets: 3, effort: 0 } },
        })
      ).toThrow('state.moves');
      expect(() =>
        validateState({
          ...initialState('m', 1),
          regions: { lower: 2 },
        })
      ).toThrow('state.regions');
    });
  });

  describe('moveFeedback', () => {
    it('moveFeedback adjusts sets first then effort, and suggests swap at floor', () => {
      let s = initialState('m', 1);
      let res = moveFeedback(s, 'goblet_squat', 'too_easy', '2x10');
      expect(res.change).toBe('one_more_set');
      expect(res.state.moves?.goblet_squat).toEqual({ sets: 1, effort: 0 });

      res = moveFeedback(res.state, 'goblet_squat', 'too_hard', '3x10');
      expect(res.change).toBe('one_set_fewer');
      expect(res.state.moves).toBeUndefined();

      res = moveFeedback(res.state, 'goblet_squat', 'too_hard', '2x10');
      expect(res.change).toBe('fewer_reps_or_seconds');
      res = moveFeedback(res.state, 'goblet_squat', 'too_hard', '2x8');
      expect(res.change).toBe('fewer_reps_or_seconds');
      res = moveFeedback(res.state, 'goblet_squat', 'too_hard', '2x6');
      expect(res.change).toBe('none');
      expect(res.reason).toBe('try_swapping_this_move');
    });

  });
});
