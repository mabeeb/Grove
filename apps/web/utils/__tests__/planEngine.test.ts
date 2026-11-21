import { describe, it, expect, beforeEach, vi } from 'vitest';

// Use vi.hoisted to set up mocks BEFORE module imports
const { mockFetch, mockLibraryTools, mockTemplateTools, mockDailyAdjustments, mockWeeklyProgression } = vi.hoisted(() => {
  const mockFetch = vi.fn();
  const mockLibraryTools = {
    modeFor: vi.fn(() => 'as written'),
    getAllowedExercises: vi.fn(() => new Map()),
    getCoverageByArea: vi.fn(() => ({})),
    label: vi.fn((area: string) => area.replace('_', ' ')),
    COVERAGE_AREAS: ['chest', 'shoulders', 'upper_back', 'lower_back', 'arms_elbows', 'core', 'glutes', 'thighs', 'calves_shins'],
  };
  const mockTemplateTools = {
    expandTemplates: vi.fn(() => []),
    applyProfile: vi.fn(() => ({ plan: { days: [], blocks: {} }, swaps: [], dropped: [], added: [] })),
    trimPlan: vi.fn(() => ({ plan: { days: [], blocks: {} }, log: { sets: 0, cardio: 0, dropped: [], shorter: 0, circuit: false, block_swaps: [], block_dropped: [] }, fits: true, longest: 10 })),
    coverageReport: vi.fn(() => ({ coverage: {}, gaps: new Set(), paused: new Set(), library_gaps: new Set(), limited: {}, unresolved: new Set() })),
    goalCandidateScore: vi.fn(() => 0),
    resolveFocusTags: vi.fn(() => new Set()),
    isFocusMatch: vi.fn(() => false),
    doseText: vi.fn((ex: any, dose: string) => dose),
    sessionMinutes: vi.fn(() => 20),
    LEVELS: ['g', 'm', 'c'],
    LEVEL_NAMES: { g: 'Gentle', m: 'Moderate', c: 'Challenging' },
    DAY_ORDER: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  };
  const mockDailyAdjustments = {
    evaluate: vi.fn(() => ({ status: 'unchanged', plan_ready_for_display: true, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] })),
  };
  const mockWeeklyProgression = {
    closeWeek: vi.fn(() => ({ status: 'ok', state: { level: 'g', step: 1, weeks_on_step: 0, counts: { too_easy: 0, just_right: 0, too_hard: 0 } }, review_recorded: false, rating: null, completed_week: 1, completed_week_type: 'regular', completed_week_policy: { step_policy: 'template_dose', week_policy: 'regular' }, change: 'none', change_reason: '', effective_next_week: false, next_week_type: 'regular', next_week_policy: { step_policy: 'template_dose', week_policy: 'regular' } })),
    progressedDose: vi.fn((opts: any) => opts.dose),
  };
  return { mockFetch, mockLibraryTools, mockTemplateTools, mockDailyAdjustments, mockWeeklyProgression };
});

// Set up global fetch mock
global.fetch = mockFetch;

// Mock the modules using the hoisted mocks
vi.mock('../libraryTools', () => mockLibraryTools);
vi.mock('../templateTools', () => mockTemplateTools);
vi.mock('../dailyAdjustments', () => mockDailyAdjustments);
vi.mock('../weeklyProgression', () => mockWeeklyProgression);

// Import after mocks are set up
import { 
  generatePlan, 
  evaluateCheckIn, 
  progressWeek, 
  applyDoseProgression,
  buildProfile,
  startingLevel,
  formatSchedule,
} from '../planEngine';
import type { UserAnswers, PlanResult, CheckIn, ProgressionState } from '../planEngine';

describe('planEngine', () => {
  const FIXTURE_TODAY = new Date('2026-11-19');

  beforeEach(() => {
    mockFetch.mockResolvedValue({
      json: () => Promise.resolve({
        version: 'test',
        updated: '2026-11-19',
        timing: {
          secs_per_rep: 3,
          change_over: 30,
          rest_between_sets: { g: 45, m: 60, c: 75 },
          amrap_reps: { g: 8, m: 12, c: 15 },
          circuit: { change_over: 15, rest_between_rounds: 30 },
        },
        session_minutes: { g: [10, 20], m: [20, 30], c: [30, 45] },
        warmups: { standard: [], short: [] },
        cooldowns: { standard: [], short: [] },
        designs: [],
        exercises: [],
      }),
    });
    // Clear all mocks
    vi.clearAllMocks();
  });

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
    it('picks lowest of activity, experience, intensity', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        activity: 'barely', 
        tried_before: 'never', 
        start_intensity: 'moderate' 
      }), 30);
      expect(level).toBe('g');
      expect(why.some(w => w.includes('activity level'))).toBe(true);
    });

    it('caps at Moderate for 65+', () => {
      const { level } = startingLevel(createValidAnswers({ 
        activity: 'regular', 
        tried_before: 'consistent', 
        start_intensity: 'challenging' 
      }), 65);
      expect(level).toBe('m');
    });

    it('steps down for too_hard quit reason', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        activity: 'moderate', 
        tried_before: 'tried_and_stopped', 
        quit_reasons: ['too_hard'],
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('g');
      expect(why.some(w => w.includes('too hard'))).toBe(true);
    });

    it('steps up for too_easy quit reason', () => {
      const { level, why } = startingLevel(createValidAnswers({ 
        activity: 'moderate', 
        tried_before: 'tried_and_stopped', 
        quit_reasons: ['too_easy'],
        start_intensity: 'moderate'
      }), 30);
      expect(level).toBe('c');
      expect(why.some(w => w.includes('too easy'))).toBe(true);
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
      expect(why.some(w => w.includes('active before pregnancy'))).toBe(true);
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

  describe('formatSchedule', () => {
    it('sorts days by weekday order', () => {
      const plan = {
        design: { schedule: ['Thu', 'Mon', 'Sat'] },
        days: [
          { name: 'Day 1', items: [], warmup: 'standard', cooldown: 'standard', short: false, circuit: false },
          { name: 'Day 2', items: [], warmup: 'standard', cooldown: 'standard', short: false, circuit: false },
          { name: 'Day 3', items: [], warmup: 'standard', cooldown: 'standard', short: false, circuit: false },
        ],
        blocks: {},
        level: 'm',
      };
      const library = {};
      const timing = { secs_per_rep: 3, change_over: 30, rest_between_sets: { g: 45, m: 60, c: 75 }, amrap_reps: { g: 8, m: 12, c: 15 }, circuit: { change_over: 15, rest_between_rounds: 30 } };
      
      const schedule = formatSchedule(plan as any, library, timing);
      
      expect(schedule.map(d => d.weekday)).toEqual(['Mon', 'Thu', 'Sat']);
    });
  });

  describe('generatePlan - safety gates', () => {
    it('rejects under 13', async () => {
      const answers = createValidAnswers({ date_of_birth: '2020-01-01' });
      const result = await generatePlan(answers, FIXTURE_TODAY);
      expect(result.status).toBe('no_account');
    });

    it('rejects missing pregnancy_status', async () => {
      const answers = createValidAnswers({ pregnancy_status: 'prefer_not_to_say' });
      const result = await generatePlan(answers, FIXTURE_TODAY);
      expect(result.status).toBe('safety_answers_required');
    });

    it('rejects red flags without clearance', async () => {
      const answers = createValidAnswers({ red_flags: ['chest_pain'], cleared_by_doctor: false });
      const result = await generatePlan(answers, FIXTURE_TODAY);
      expect(result.status).toBe('see_doctor');
    });

    it('rejects pregnancy complication without clearance', async () => {
      const answers = createValidAnswers({ 
        pregnancy_status: 'yes',
        pregnancy: { due_date: '2027-06-01', before: 'none', complication: true },
        cleared_by_doctor: false,
      });
      const result = await generatePlan(answers, FIXTURE_TODAY);
      expect(result.status).toBe('see_doctor');
    });

    it('rejects after_birth without clearance', async () => {
      const answers = createValidAnswers({ 
        pregnancy_status: 'no',
        after_birth: { weeks_since: 8, c_section: false, cleared: false, before: 'none' },
      });
      const result = await generatePlan(answers, FIXTURE_TODAY);
      expect(result.status).toBe('wait_clearance');
    });

    it('rejects invalid answers', async () => {
      const answers = createValidAnswers({ days: 7 as any });
      const result = await generatePlan(answers, FIXTURE_TODAY);
      expect(result.status).toBe('invalid_answers');
    });
  });

  describe('evaluateCheckIn', () => {
    it('delegates to dailyAdjustments.evaluate', async () => {
      const { evaluate } = await import('../dailyAdjustments');
      const checkin: CheckIn = { skipped: false, body: 'fine', energy: 3, go_lighter_selected: false, areas: [], during_workout: false };
      const planItems = [{ id: 'push-up', dose: '3x10' }];
      const library = {};
      
      const result = evaluateCheckIn(checkin, planItems, library);
      
      expect(evaluate).toHaveBeenCalledWith(checkin, planItems, library, undefined);
      expect(result.status).toBe('unchanged');
    });
  });

  describe('progressWeek', () => {
    it('delegates to weeklyProgression.closeWeek', async () => {
      const { closeWeek } = await import('../weeklyProgression');
      const state: ProgressionState = { level: 'g', step: 1, weeks_on_step: 0, counts: { too_easy: 0, just_right: 0, too_hard: 0 } };
      
      const result = progressWeek(state, 'too_easy');
      
      expect(closeWeek).toHaveBeenCalledWith(state, 'too_easy');
      expect(result.status).toBe('ok');
    });
  });

  describe('applyDoseProgression', () => {
    it('delegates to weeklyProgression.progressedDose', async () => {
      const { progressedDose } = await import('../weeklyProgression');
      
      const result = applyDoseProgression({ dose: '3x10', level: 'g', step: 2, kind: 'strength' });
      
      expect(progressedDose).toHaveBeenCalledWith({ dose: '3x10', level: 'g', step: 2, kind: 'strength', easier_week: false, cap: undefined });
      expect(result).toBe('3x10');
    });
  });
});