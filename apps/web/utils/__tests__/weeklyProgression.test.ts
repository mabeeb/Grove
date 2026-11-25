import { describe, it, expect } from 'vitest';
import {
  initialState,
  normaliseState,
  validateState,
  closeWeek,
  dosePolicy,
  progressedDose,
  upOne,
  downOne,
  adjustedDose,
  moveFeedback,
  regionFeedback,
  afterBreak,
  LEVEL_SETS,
} from '../weeklyProgression';
import type { ProgressionState, Level, Rating } from '../weeklyProgression';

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

  describe('dosePolicy', () => {
    it('returns template_dose when sets equals level minimum and harder is 0', () => {
      expect(dosePolicy('g', 1)).toEqual({
        step_policy: 'template_dose',
        sets_target: 1,
        harder_steps: 0,
        sets_per_exercise: { minimum: 1, maximum: 3 },
        week_policy: 'regular',
      });
    });

    it('returns more_sets_on_main_exercises when sets > level minimum', () => {
      const policy = dosePolicy('m', 3, false, 4, 0);
      expect(policy.step_policy).toBe('more_sets_on_main_exercises');
      expect(policy.sets_target).toBe(4);
    });

    it('returns harder_moves_more_reps_or_seconds when harder > 0', () => {
      const policy = dosePolicy('g', 4, true, 3, 1);
      expect(policy.step_policy).toBe('harder_moves_more_reps_or_seconds');
      expect(policy.harder_steps).toBe(1);
      expect(policy.week_policy).toBe('one_set_fewer_per_exercise_never_below_level_minimum');
    });
  });

  describe('progressedDose', () => {
    it('keeps template dose at step 1', () => {
      expect(progressedDose({ dose: '2x10', level: 'g', step: 1 })).toBe('2x10');
    });

    it('increases sets via target sets on main strength exercises', () => {
      expect(progressedDose({ dose: '2x10', level: 'm', step: 3, sets: 4, kind: 'strength' })).toBe(
        '4x10'
      );
    });

    it('adds +2 reps or +10s per harder step up to HARDER_MAX_REPS/SECONDS', () => {
      expect(
        progressedDose({ dose: '3x10', level: 'm', step: 6, sets: 6, harder: 2, kind: 'strength' })
      ).toBe('6x14');
      expect(
        progressedDose({ dose: '3x20s', level: 'm', step: 6, sets: 6, harder: 2, kind: 'strength' })
      ).toBe('6x40s');
      expect(
        progressedDose({ dose: '3x18', level: 'c', step: 5, sets: 6, harder: 3, kind: 'strength' })
      ).toBe('6x20');
      expect(
        progressedDose({ dose: '3x50s', level: 'c', step: 5, sets: 6, harder: 3, kind: 'strength' })
      ).toBe('6x60s');
    });

    it('respects LEVEL_SETS minimums and maximums', () => {
      expect(progressedDose({ dose: '1x10', level: 'm', step: 1, kind: 'strength' })).toBe('2x10');
      expect(progressedDose({ dose: '4x10', level: 'g', step: 3, sets: 3, kind: 'strength' })).toBe(
        '3x10'
      );
      expect(progressedDose({ dose: '7x10', level: 'm', step: 5, sets: 6, kind: 'strength' })).toBe(
        '6x10'
      );
    });

    it('handles easier_week without dropping below LEVEL_SETS minimum', () => {
      expect(
        progressedDose({ dose: '3x10', level: 'm', step: 2, sets: 3, kind: 'strength', easier_week: true })
      ).toBe('2x10');
      expect(
        progressedDose({ dose: '2x10', level: 'm', step: 1, sets: 2, kind: 'strength', easier_week: true })
      ).toBe('2x8');
      expect(
        progressedDose({ dose: '2x20s', level: 'm', step: 1, sets: 2, kind: 'strength', easier_week: true })
      ).toBe('2x15s');
      expect(
        progressedDose({ dose: '1x10', level: 'g', step: 1, sets: 1, kind: 'strength', easier_week: true })
      ).toBe('1x10');
    });

    it('enforces Gentle caps and allows custom lower trainer cap', () => {
      expect(
        progressedDose({
          dose: '3x12',
          level: 'g',
          step: 3,
          sets: 3,
          harder: 1,
          kind: 'strength',
          cap: { sets: 2, reps: 8 },
        })
      ).toBe('2x8');
    });

    it('does not escalate cardio minutes or balance holds', () => {
      expect(progressedDose({ dose: '15min', level: 'c', step: 4, sets: 6, harder: 2, kind: 'cardio' })).toBe(
        '15min'
      );
      expect(progressedDose({ dose: '2x30s', level: 'g', step: 3, sets: 3, harder: 1, kind: 'balance' })).toBe(
        '2x30s'
      );
    });

    it('rejects AMRAP at Gentle and accepts AMRAP at Moderate/Challenging', () => {
      expect(() => progressedDose({ dose: '2xAMRAP', level: 'g', step: 1 })).toThrow(
        "Gentle doses are never 'max' (AMRAP)"
      );
      expect(progressedDose({ dose: '2xAMRAP', level: 'm', step: 1 })).toBe('2xAMRAP');
    });
  });

  describe('upOne & downOne', () => {
    it('adds +1 set while below level max and max_sets', () => {
      expect(upOne(initialState('g', 1))).toEqual(['g', 2, 2, 0, 'more_sets']);
      expect(upOne(initialState('g', 2))).toEqual(['g', 3, 3, 0, 'more_sets']);
    });

    it('moves to next level and carries sets on when capped by level max or max_sets', () => {
      expect(upOne(initialState('g', 3))).toEqual(['m', 1, 4, 0, 'next_level']);
      expect(upOne({ ...initialState('m', 5), sets: 6 })).toEqual(['c', 1, 7, 0, 'next_level']);
      expect(upOne({ ...initialState('g', 2), sets: 2 }, { max_sets: 2, next_level_max_sets: 2 })).toEqual([
        'm',
        1,
        2,
        0,
        'next_level',
      ]);
    });

    it('uses harder step when at max_level or next level does not fit time', () => {
      expect(upOne({ ...initialState('g', 2), sets: 2 }, { max_sets: 2, max_level: 'g' })).toEqual([
        'g',
        3,
        2,
        1,
        'harder',
      ]);
      expect(upOne({ ...initialState('c', 1), sets: 3 }, { max_sets: 3 })).toEqual([
        'c',
        2,
        3,
        1,
        'harder',
      ]);
    });

    it('downOne undoes harder first, then sets, then drops a level to Step 1', () => {
      expect(downOne({ ...initialState('c', 3), sets: 4, harder: 1 })).toEqual(['c', 2, 4, 0]);
      expect(downOne({ ...initialState('c', 2), sets: 4, harder: 0 })).toEqual(['c', 1, 3, 0]);
      expect(downOne({ ...initialState('c', 1), sets: 3, harder: 0 })).toEqual(['m', 1, 2, 0]);
      expect(downOne(initialState('g', 1))).toEqual(['g', 1, 1, 0]);
    });
  });

  describe('closeWeek', () => {
    it('upshifts at week 4 with change_kind and carries per-move/region adjustments on same level', () => {
      const state: ProgressionState = {
        ...initialState('g', 1),
        weeks_on_step: 3,
        counts: { too_easy: 1, just_right: 0, too_hard: 0 },
        moves: { wall_push_up: { sets: 1, effort: 0 } },
        regions: { upper: 1 },
      };
      const result = closeWeek(state, 'too_easy');
      expect(result.change).toBe('up');
      expect(result.change_kind).toBe('more_sets');
      expect(result.state.sets).toBe(2);
      expect(result.state.moves).toEqual({ wall_push_up: { sets: 1, effort: 0 } });
      expect(result.state.regions).toEqual({ upper: 1 });
    });

    it('clears per-move/region adjustments when changing level', () => {
      const state: ProgressionState = {
        ...initialState('g', 3),
        weeks_on_step: 3,
        counts: { too_easy: 1, just_right: 0, too_hard: 0 },
        moves: { wall_push_up: { sets: 1, effort: 0 } },
      };
      const result = closeWeek(state, 'too_easy');
      expect(result.change).toBe('up');
      expect(result.change_kind).toBe('next_level');
      expect(result.state.level).toBe('m');
      expect(result.state.sets).toBe(4);
      expect(result.state.moves).toBeUndefined();
    });

    it('downshifts immediately upon 2 too_hard reviews and clears counts at Gentle minimum', () => {
      const mState: ProgressionState = {
        ...initialState('m', 2),
        weeks_on_step: 1,
        counts: { too_easy: 0, just_right: 0, too_hard: 1 },
      };
      const downRes = closeWeek(mState, 'too_hard');
      expect(downRes.change).toBe('down');
      expect(downRes.state.sets).toBe(2);
      expect(downRes.state.step).toBe(1);

      const gMinState: ProgressionState = {
        ...initialState('g', 1),
        weeks_on_step: 1,
        counts: { too_easy: 0, just_right: 0, too_hard: 1 },
      };
      const minRes = closeWeek(gMinState, 'too_hard');
      expect(minRes.change).toBe('none');
      expect(minRes.change_reason).toBe('minimum_reached');
      expect(minRes.state.counts).toEqual({ too_easy: 0, just_right: 0, too_hard: 0 });
    });
  });

  describe('adjustedDose, moveFeedback, regionFeedback & afterBreak', () => {
    it('adjustedDose applies per-move/region sets and effort deltas within bounds', () => {
      expect(adjustedDose('2x10', 'm', 1, 2)).toBe('3x14');
      expect(adjustedDose('2x10', 'm', -2, -3)).toBe('2x6');
      expect(adjustedDose('2x10', 'g', 5, 5)).toBe('3x12');
      expect(adjustedDose('15min', 'm', 1, 1)).toBe('15min');
    });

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

    it('regionFeedback adjusts region set offset within level bounds', () => {
      const s = initialState('m', 1);
      const r1 = regionFeedback(s, 'upper', 'too_easy');
      expect(r1.change).toBe('one_more_set');
      expect(r1.state.regions).toEqual({ upper: 1 });

      const r2 = regionFeedback(r1.state, 'upper', 'too_easy');
      expect(r2.change).toBe('none');
      expect(r2.reason).toBe('level_limit');

      const r3 = regionFeedback(r1.state, 'upper', 'too_hard');
      expect(r3.change).toBe('one_set_fewer');
      expect(r3.state.regions).toBeUndefined();
    });

    it('afterBreak handles <2w, 2-3w, 4-7w, and >=8w breaks', () => {
      const s: ProgressionState = {
        ...initialState('m', 4),
        sets: 4,
        harder: 1,
        weeks_on_step: 2,
        counts: { too_easy: 1, just_right: 1, too_hard: 0 },
      };

      expect(afterBreak(s, 1).change).toBe('none');

      const b2 = afterBreak(s, 2);
      expect(b2.change).toBe('down');
      expect(b2.steps_back).toBe(1);
      expect(b2.state.harder).toBe(0);
      expect(b2.state.sets).toBe(4);
      expect(b2.state.weeks_on_step).toBe(0);

      const b5 = afterBreak(s, 5);
      expect(b5.change).toBe('down');
      expect(b5.steps_back).toBe(2);
      expect(b5.state.harder).toBe(0);
      expect(b5.state.sets).toBe(3);

      const b8 = afterBreak(s, 8);
      expect(b8.change).toBe('down');
      expect(b8.level_changed).toBe(true);
      expect(b8.state.level).toBe('g');
      expect(b8.state.sets).toBe(LEVEL_SETS.g[0]);
    });
  });
});
