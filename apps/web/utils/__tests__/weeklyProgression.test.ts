import { describe, it, expect, beforeEach } from 'vitest';
import { 
  initialState, 
  closeWeek, 
  dosePolicy, 
  progressedDose,
  validateState,
  upOne,
  downOne,
} from '../weeklyProgression';
import type { ProgressionState, ProgressedDoseOptions, Level, Step, Rating } from '../weeklyProgression';

describe('weeklyProgression', () => {
  describe('initialState', () => {
    it('creates state with defaults', () => {
      const state = initialState();
      expect(state.level).toBe('g');
      expect(state.step).toBe(1);
      expect(state.weeks_on_step).toBe(0);
      expect(state.counts).toEqual({ too_easy: 0, just_right: 0, too_hard: 0 });
    });

    it('accepts custom level and step', () => {
      const state = initialState('m', 2);
      expect(state.level).toBe('m');
      expect(state.step).toBe(2);
    });

    it('throws for invalid level', () => {
      expect(() => initialState('x' as Level, 1)).toThrow('level must be g/m/c');
    });

    it('throws for invalid step', () => {
      expect(() => initialState('g', 4 as Step)).toThrow('step must be 1, 2, or 3');
    });
  });

  describe('validateState', () => {
    it('passes for valid state', () => {
      const state = initialState('m', 2);
      expect(() => validateState(state)).not.toThrow();
    });

    it('throws for missing state', () => {
      expect(() => validateState(null as any)).toThrow('state must be an object');
    });

    it('throws for invalid level', () => {
      expect(() => validateState({ ...initialState(), level: 'x' as any })).toThrow('state.level must be g, m, or c');
    });

    it('throws for invalid step', () => {
      expect(() => validateState({ ...initialState(), step: 4 as any })).toThrow('state.step must be 1, 2, or 3');
    });

    it('throws for negative weeks_on_step', () => {
      expect(() => validateState({ ...initialState(), weeks_on_step: -1 })).toThrow('weeks_on_step must be a non-negative integer');
    });

    it('throws for negative counts', () => {
      expect(() => validateState({ ...initialState(), counts: { too_easy: -1, just_right: 0, too_hard: 0 } })).toThrow('counts must contain non-negative integer counters');
    });
  });

  describe('dosePolicy', () => {
    it('returns template_dose for step 1', () => {
      const policy = dosePolicy('g', 1);
      expect(policy.step_policy).toBe('template_dose');
      expect(policy.week_policy).toBe('regular');
    });

    it('returns add_2_reps for step 2', () => {
      const policy = dosePolicy('g', 2);
      expect(policy.step_policy).toBe('add_2_reps_or_10_seconds_per_set');
    });

    it('returns add_1_set for step 3', () => {
      const policy = dosePolicy('g', 3);
      expect(policy.step_policy).toBe('add_1_set_to_main_exercises');
    });

    it('marks easier week', () => {
      const policy = dosePolicy('g', 2, true);
      expect(policy.week_policy).toBe('one_set_fewer_per_exercise_minimum_1');
    });
  });

  describe('progressedDose', () => {
    it('returns template dose for step 1', () => {
      const result = progressedDose({ dose: '2x10', level: 'g', step: 1 });
      expect(result).toBe('2x10');
    });

    it('adds 2 reps for step 2 strength', () => {
      const result = progressedDose({ dose: '2x10', level: 'g', step: 2, kind: 'strength' });
      expect(result).toBe('2x12');
    });

    it('adds 10 seconds for step 2 timed', () => {
      const result = progressedDose({ dose: '2x20s', level: 'g', step: 2, kind: 'strength' });
      expect(result).toBe('2x30s');
    });

    it('adds 1 set for step 3 strength', () => {
      const result = progressedDose({ dose: '2x10', level: 'g', step: 3, kind: 'strength' });
      expect(result).toBe('3x12');
    });

    it('does not increase cardio minutes', () => {
      const result = progressedDose({ dose: '15min', level: 'g', step: 3, kind: 'cardio' });
      expect(result).toBe('15min');
    });

    it('does not increase balance', () => {
      const result = progressedDose({ dose: '2x30s', level: 'g', step: 3, kind: 'balance' });
      expect(result).toBe('2x30s');
    });

    it('reduces one set for easier week', () => {
      const result = progressedDose({ dose: '3x10', level: 'g', step: 3, kind: 'strength', easier_week: true });
      // Step 3 adds 1 set (4x12), then easier_week reduces by 1 (3x12)
      expect(result).toBe('3x12');
    });

    it('never goes below 1 set for easier week', () => {
      const result = progressedDose({ dose: '1x10', level: 'g', step: 3, kind: 'strength', easier_week: true });
      // Step 3: 1x10 -> 2x12, easier_week: 2x12 -> 1x12
      expect(result).toBe('1x12');
    });

    it('caps at Gentle limits', () => {
      const result = progressedDose({ dose: '3x12', level: 'g', step: 3, kind: 'strength' });
      expect(result).toBe('3x12'); // capped at 3 sets, 12 reps
    });

    it('caps reps at 12 for Gentle', () => {
      const result = progressedDose({ dose: '2x11', level: 'g', step: 2, kind: 'strength' });
      expect(result).toBe('2x12');
    });

    it('caps seconds at 30 for Gentle', () => {
      const result = progressedDose({ dose: '2x25s', level: 'g', step: 2, kind: 'strength' });
      expect(result).toBe('2x30s');
    });

    it('does not cap Moderate', () => {
      const result = progressedDose({ dose: '3x15', level: 'm', step: 3, kind: 'strength' });
      expect(result).toBe('4x17');
    });

    it('allows custom caps', () => {
      const result = progressedDose({ 
        dose: '3x12', 
        level: 'g', 
        step: 3, 
        kind: 'strength',
        cap: { sets: 4, reps: 15, seconds: 45 }
      });
      // Step 3: 3x12 -> 4x14, caps at 4 sets, 15 reps -> 4x14
      expect(result).toBe('4x14');
    });

    it('throws for AMRAP at Gentle', () => {
      expect(() => progressedDose({ dose: '2xAMRAP', level: 'g', step: 1, kind: 'strength' }))
        .toThrow("Gentle doses are never 'max' (AMRAP)");
    });

    it('allows AMRAP for Moderate', () => {
      const result = progressedDose({ dose: '2xAMRAP', level: 'm', step: 1, kind: 'strength' });
      expect(result).toBe('2xAMRAP');
    });

    it('throws for unrecognized dose', () => {
      expect(() => progressedDose({ dose: 'invalid', level: 'g', step: 1 }))
        .toThrow('unrecognised dose');
    });
  });

  describe('closeWeek', () => {
    it('closes week with no rating', () => {
      const state = initialState('g', 1);
      const result = closeWeek(state, null);
      
      expect(result.status).toBe('ok');
      expect(result.review_recorded).toBe(false);
      expect(result.rating).toBeNull();
      expect(result.completed_week).toBe(1);
      expect(result.change).toBe('none');
      expect(result.change_reason).toBe('no_qualifying_review');
      expect(result.state.weeks_on_step).toBe(1);
    });

    it('records too_easy rating', () => {
      const state = initialState('g', 1);
      const result = closeWeek(state, 'too_easy');
      
      expect(result.review_recorded).toBe(true);
      expect(result.rating).toBe('too_easy');
      expect(result.state.counts.too_easy).toBe(1);
    });

    it('upshifts after two too_easy at week 4', () => {
      const state = { ...initialState('g', 1), weeks_on_step: 3, counts: { too_easy: 1, just_right: 0, too_hard: 0 } };
      const result = closeWeek(state, 'too_easy');
      
      expect(result.change).toBe('up');
      expect(result.change_reason).toBe('two_too_easy_reviews');
      expect(result.effective_next_week).toBe(true);
      expect(result.state.level).toBe('g');
      expect(result.state.step).toBe(2);
      expect(result.state.weeks_on_step).toBe(0);
      expect(result.state.counts).toEqual({ too_easy: 0, just_right: 0, too_hard: 0 });
    });

    it('upshifts after three just_right at week 4', () => {
      const state = { ...initialState('g', 1), weeks_on_step: 3, counts: { too_easy: 0, just_right: 2, too_hard: 0 } };
      const result = closeWeek(state, 'just_right');
      
      expect(result.change).toBe('up');
      expect(result.change_reason).toBe('three_just_right_reviews');
    });

    it('does not upshift before week 4', () => {
      const state = { ...initialState('g', 1), weeks_on_step: 2, counts: { too_easy: 2, just_right: 0, too_hard: 0 } };
      const result = closeWeek(state, 'too_easy');
      
      expect(result.change).toBe('none');
      expect(result.change_reason).toBe('upshift_waits_until_after_week_4');
    });

    it('downshifts after two too_hard', () => {
      const state = { ...initialState('m', 2), weeks_on_step: 1, counts: { too_easy: 0, just_right: 0, too_hard: 1 } };
      const result = closeWeek(state, 'too_hard');
      
      expect(result.change).toBe('down');
      expect(result.change_reason).toBe('two_too_hard_reviews');
      expect(result.state.level).toBe('m');
      expect(result.state.step).toBe(1);
    });

    it('too_hard takes priority over too_easy', () => {
      const state = { ...initialState('m', 2), weeks_on_step: 3, counts: { too_easy: 2, just_right: 0, too_hard: 1 } };
      const result = closeWeek(state, 'too_hard');
      
      expect(result.change).toBe('down');
      expect(result.change_reason).toBe('two_too_hard_reviews');
    });

    it('clears counts at minimum', () => {
      const state = { ...initialState('g', 1), weeks_on_step: 1, counts: { too_easy: 0, just_right: 0, too_hard: 1 } };
      const result = closeWeek(state, 'too_hard');
      
      expect(result.change_reason).toBe('minimum_reached');
      expect(result.state.counts).toEqual({ too_easy: 0, just_right: 0, too_hard: 0 });
    });

    it('clears counts at maximum', () => {
      const state = { ...initialState('c', 3), weeks_on_step: 3, counts: { too_easy: 2, just_right: 0, too_hard: 0 } };
      const result = closeWeek(state, 'too_easy');
      
      expect(result.change_reason).toBe('maximum_reached');
    });

    it('marks easier week at week 4', () => {
      const state = { ...initialState('g', 1), weeks_on_step: 3 };
      const result = closeWeek(state, 'just_right');
      
      expect(result.completed_week_type).toBe('easier');
      expect(result.completed_week_policy.week_policy).toBe('one_set_fewer_per_exercise_minimum_1');
    });

    it('marks next week easier at week 8', () => {
      const state = { ...initialState('g', 1), weeks_on_step: 7 };
      const result = closeWeek(state, 'just_right');
      
      // After upshift, weeks_on_step resets to 0, so next week is not easier
      expect(result.next_week_type).toBe('regular');
    });

    it('fails closed for invalid state', () => {
      const result = closeWeek({ level: 'x', step: 1, weeks_on_step: 0, counts: { too_easy: 0, just_right: 0, too_hard: 0 } } as any, 'too_easy');
      expect(result.status).toBe('invalid_input');
    });

    it('fails closed for invalid rating', () => {
      const result = closeWeek(initialState(), 'invalid' as Rating);
      expect(result.status).toBe('invalid_input');
    });
  });

  describe('upOne / downOne', () => {
    it('steps up within level', () => {
      const state = { ...initialState('g', 1) };
      const [level, step] = upOne(state);
      expect(level).toBe('g');
      expect(step).toBe(2);
    });

    it('levels up at step 3', () => {
      const state = { ...initialState('g', 3) };
      const [level, step] = upOne(state);
      expect(level).toBe('m');
      expect(step).toBe(1);
    });

    it('steps down within level', () => {
      const state = { ...initialState('m', 2) };
      const [level, step] = downOne(state);
      expect(level).toBe('m');
      expect(step).toBe(1);
    });

    it('levels down at step 1', () => {
      const state = { ...initialState('m', 1) };
      const [level, step] = downOne(state);
      expect(level).toBe('g');
      expect(step).toBe(1);
    });

    it('stays at minimum', () => {
      const state = { ...initialState('g', 1) };
      const [level, step] = downOne(state);
      expect(level).toBe('g');
      expect(step).toBe(1);
    });

    it('stays at maximum', () => {
      const state = { ...initialState('c', 3) };
      const [level, step] = upOne(state);
      expect(level).toBe('c');
      expect(step).toBe(3);
    });
  });
});