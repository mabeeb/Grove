import { describe, it, expect, vi } from 'vitest';

import {
  buildProfile,
  startingLevel,
  ageOn,
  safetyGate,
  validateAnswers,
  fetchPlan,
} from '../planEngine';
import type { UserAnswers } from '../planEngine';

describe('planEngine', () => {
  const FIXTURE_TODAY = new Date('2026-11-19');

  const createValidAnswers = (overrides: Partial<UserAnswers> = {}): UserAnswers => ({
    date_of_birth: '1990-01-01',
    gender: 'female',
    pregnancy_status: 'no',
    red_flags: [],
    cleared_by_doctor: false,
    other_condition: false,
    sick_today: false,
    injury_areas: [],
    floor_ok: true,
    one_leg_ok: true,
    stairs_ok: true,
    activity: 'moderate',
    tried_before: 'never',
    start_intensity: 'moderate',
    goals: ['health'],
    where: 'anywhere',
    equipment: ['backpack'],
    quiet: false,
    days: 3,
    minutes: 30,
    ...overrides,
  });

  describe('buildProfile', () => {
    it('sets age65 for 65+', () => {
      const profile = buildProfile({ ...createValidAnswers(), date_of_birth: '1950-01-01' }, 75, FIXTURE_TODAY);
      expect(profile.age65).toBe(true);
    });

    it('sets no_floor when floor_ok is false', () => {
      const profile = buildProfile({ ...createValidAnswers(), floor_ok: false }, 30, FIXTURE_TODAY);
      expect(profile.no_floor).toBe(true);
    });

    it('sets no_one_leg when one_leg_ok is false', () => {
      const profile = buildProfile({ ...createValidAnswers(), one_leg_ok: false }, 30, FIXTURE_TODAY);
      expect(profile.no_one_leg).toBe(true);
    });

    it('sets no_one_leg for fall_last_year', () => {
      const profile = buildProfile({ ...createValidAnswers(), fall_last_year: true }, 70, FIXTURE_TODAY);
      expect(profile.no_one_leg).toBe(true);
    });

    it('sets pregnant and pregnant_after_t1 for pregnant user', () => {
      const answers = createValidAnswers({
        pregnancy_status: 'yes',
        pregnancy: { due_date: '2027-06-01', before: 'none', complication: false },
      });
      const profile = buildProfile(answers, 30, new Date('2027-01-01'));
      expect(profile.pregnant).toBe(true);
      expect(profile.pregnant_after_t1).toBe(true);
    });

    it('sets small_space for small_indoor', () => {
      const profile = buildProfile({ ...createValidAnswers(), where: 'small_indoor' }, 30, FIXTURE_TODAY);
      expect(profile.small_space).toBe(true);
    });

    it('sets no_outdoor for indoor answers', () => {
      const profile = buildProfile({ ...createValidAnswers(), where: 'indoor_room' }, 30, FIXTURE_TODAY);
      expect(profile.no_outdoor).toBe(true);
    });

    it('sets quiet', () => {
      const profile = buildProfile({ ...createValidAnswers(), quiet: true }, 30, FIXTURE_TODAY);
      expect(profile.quiet).toBe(true);
    });

    it('sets equipment', () => {
      const profile = buildProfile({ ...createValidAnswers(), equipment: ['backpack', 'wall'] }, 30, FIXTURE_TODAY);
      expect(profile.equipment).toEqual(new Set(['backpack', 'wall']));
    });

    it('sets avoid for injuries', () => {
      const profile = buildProfile({ ...createValidAnswers(), injury_areas: ['chest', 'knees'] }, 30, FIXTURE_TODAY);
      expect(profile.avoid).toEqual({ chest: 'pain', knees: 'pain' });
    });
  });

  describe('startingLevel', () => {
    it('uses the chosen intensity, not experience', () => {
      const { level, why } = startingLevel(createValidAnswers({
        tried_before: 'never',
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('m');
      expect(why.some(w => w.includes('the level you chose'))).toBe(true);
    });

    // Owner decision, 29 Nov 2026: "how active are you" isn't asked any more, and activity
    // no longer caps the level (the server stopped on 21 Nov 2026).
    it('ignores activity, and works without it', () => {
      const withLow = startingLevel(createValidAnswers({ activity: 'barely', tried_before: 'consistent', start_intensity: 'challenging' }), 30);
      const { activity: _omit, ...rest } = createValidAnswers({ tried_before: 'consistent', start_intensity: 'challenging' });
      const without = startingLevel(rest as any, 30);
      expect(withLow.level).toBe('c');
      expect(without.level).toBe('c');
    });

    it('caps at Moderate for 65+', () => {
      const { level } = startingLevel(createValidAnswers({ 
        activity: 'regular', 
        tried_before: 'consistent', 
        start_intensity: 'challenging' 
      }), 65);
      expect(level).toBe('m');
    });

    it('ignores the too_hard quit reason', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        activity: 'moderate', 
        tried_before: 'tried_and_stopped', 
        quit_reasons: ['too_hard'],
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('m');
      expect(why.some(w => w.includes('too hard'))).toBe(false);
    });

    it('ignores the too_easy quit reason', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        activity: 'moderate', 
        tried_before: 'tried_and_stopped', 
        quit_reasons: ['too_easy'],
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('m');
      expect(why.some(w => w.includes('too easy'))).toBe(false);
    });

    it('steps down for other_condition', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        activity: 'moderate', 
        tried_before: 'never', 
        other_condition: true,
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('g');
      expect(why.some(w => w.includes('ongoing condition'))).toBe(true);
    });

    it('sets Gentle for pregnant with no prior exercise', () => {
      const answers = createValidAnswers({
        pregnancy_status: 'yes',
        pregnancy: { due_date: '2027-06-01', before: 'none', complication: false },
        activity: 'moderate',
        tried_before: 'never',
        start_intensity: 'moderate',
      });
      const { level, why } = startingLevel(answers, 30);
      expect(level).toBe('g');
      expect(why.some(w => w.includes('little exercise before pregnancy'))).toBe(true);
    });

    it('keeps level for pregnant with prior exercise', () => {
      const answers = createValidAnswers({
        pregnancy_status: 'yes',
        pregnancy: { due_date: '2027-06-01', before: 'both', complication: false },
        activity: 'moderate',
        tried_before: 'consistent',
        start_intensity: 'moderate',
      });
      const { level, why } = startingLevel(answers, 30);
      expect(level).toBe('m');
      expect(why.some(w => w.includes('little exercise before pregnancy'))).toBe(false);
    });

    it('sets Gentle for red flags with clearance', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        red_flags: ['chest_pain'], 
        cleared_by_doctor: true,
        activity: 'moderate',
        tried_before: 'never',
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('g');
      expect(why.some(w => w.includes('cleared by a doctor'))).toBe(true);
    });
  });

  // The answer checks the check-in screen relies on (buildVerifiedUserProfile).
  describe('safety gates', () => {
    const gate = (answers: UserAnswers) => safetyGate(answers, ageOn(answers.date_of_birth, FIXTURE_TODAY), FIXTURE_TODAY);

    it('rejects under 13', () => {
      expect(gate(createValidAnswers({ date_of_birth: '2020-01-01' }))?.status).toBe('no_account');
    });

    it('rejects missing pregnancy_status', () => {
      expect(gate(createValidAnswers({ pregnancy_status: 'prefer_not_to_say' }))?.status).toBe('safety_answers_required');
    });

    it('rejects red flags without clearance', () => {
      expect(gate(createValidAnswers({ red_flags: ['chest_pain'], cleared_by_doctor: false }))?.status).toBe('see_doctor');
    });

    it('rejects pregnancy complication without clearance', () => {
      const answers = createValidAnswers({
        pregnancy_status: 'yes',
        pregnancy: { due_date: '2027-06-01', before: 'none', complication: true },
        cleared_by_doctor: false,
      });
      expect(gate(answers)?.status).toBe('see_doctor');
    });

    it('rejects after_birth without clearance', () => {
      const answers = createValidAnswers({
        pregnancy_status: 'no',
        after_birth: { weeks_since: 8, c_section: false, cleared: false, before: 'none' },
      });
      expect(gate(answers)?.status).toBe('wait_clearance');
    });

    it('lets valid answers through', () => {
      expect(gate(createValidAnswers())).toBeNull();
    });

    it('flags invalid answers', () => {
      const answers = createValidAnswers({ days: 7 as any });
      expect(validateAnswers(answers, ageOn(answers.date_of_birth, FIXTURE_TODAY)).invalid.length).toBeGreaterThan(0);
    });

    // Owner decision, 29 Nov 2026: activity isn't asked any more, so it isn't missing when absent,
    // but an old saved value must still be a valid one.
    it('does not require activity, and still checks an old value', () => {
      const { activity: _omit, ...rest } = createValidAnswers();
      const result = validateAnswers(rest as any, ageOn(rest.date_of_birth, FIXTURE_TODAY));
      expect(result.missing).not.toContain('activity');
      expect(result.invalid).not.toContain('activity');
      const old = createValidAnswers({ activity: 'sometimes' as any });
      expect(validateAnswers(old, ageOn(old.date_of_birth, FIXTURE_TODAY)).invalid).toContain('activity');
    });

    // Owner decision, 29 Nov 2026: "unwell right now" left sign-up; the daily check-in asks it.
    it('does not require sick_today, and still checks an old value', () => {
      const { sick_today: _omit, ...rest } = createValidAnswers();
      const result = validateAnswers(rest as any, ageOn(rest.date_of_birth, FIXTURE_TODAY));
      expect(result.missing).not.toContain('sick_today');
      expect(result.invalid).not.toContain('sick_today');
      const old = createValidAnswers({ sick_today: 'maybe' as any });
      expect(validateAnswers(old, ageOn(old.date_of_birth, FIXTURE_TODAY)).invalid).toContain('sick_today');
    });
  });

  describe('fetchPlan', () => {
    it('sends progression at the payload root, not inside answers', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'plan', level: 'c' }),
      });
      const originalFetch = global.fetch;
      global.fetch = fetchMock as any;
      const progression = {
        level: 'c',
        step: 1,
        sets: 3,
        harder: 0,
        weeks_on_step: 0,
        counts: { too_easy: 0, just_right: 0, too_hard: 0 },
      };
      try {
        await fetchPlan(createValidAnswers(), null, progression as any);
        const payload = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
        expect(payload.progression).toEqual(progression);
        expect(payload.answers.progression).toBeUndefined();
      } finally {
        global.fetch = originalFetch;
      }
    });
  });
});
