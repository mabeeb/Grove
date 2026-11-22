import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const mockStorage = new Map<string, string>();

vi.mock('react-native', () => ({
  AppState: { addEventListener: vi.fn() },
  Platform: { OS: 'web' },
}));

vi.mock('@react-native-community/netinfo', () => ({
  default: { addEventListener: vi.fn(() => vi.fn()) },
}));

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, val: string) => {
      mockStorage.set(key, val);
    }),
    removeItem: vi.fn(async (key: string) => {
      mockStorage.delete(key);
    }),
  },
}));

import {
  selectTodaySession,
  toEvaluatorPlanItems,
  evaluate,
  PlanResult,
  UserAnswers,
} from '../planEngine';
import { loadExerciseLibrary, validateSessionLibrary, Exercise } from '../../data/exercisesData';
import { Exercise as LibraryExercise } from '../libraryTools';
import {
  normalizeCheckInInput,
  applyEvaluationToSession,
  selectSafeReplacement,
  buildAdjustmentModalSummary,
  resolveWorkoutScreenSession,
} from '../checkinHelpers';
import { queueCheckIn, getCheckInQueue } from '../offlineQueue';
import * as storageMod from '../storage';

const makeLibraryEx = (overrides: Partial<LibraryExercise> & { id: string; name: string }): LibraryExercise => ({
  id: overrides.id,
  name: overrides.name,
  category: overrides.category ?? 'strength',
  roles: overrides.roles ?? ['main'],
  group: overrides.group ?? 'push',
  family: overrides.family ?? null,
  rank: overrides.rank ?? null,
  difficulty: overrides.difficulty ?? 'beginner',
  primary: overrides.primary ?? ['chest'],
  secondary: overrides.secondary ?? {},
  position: overrides.position ?? 'standing',
  floor_work: overrides.floor_work ?? false,
  balance: overrides.balance ?? 'low',
  balance_supported: overrides.balance_supported ?? null,
  impact: overrides.impact ?? 'low',
  noise: overrides.noise ?? 'quiet',
  space: overrides.space ?? 'small',
  equipment: overrides.equipment ?? [],
  format: overrides.format ?? 'reps',
  seated_ok: overrides.seated_ok ?? false,
  seated_version: overrides.seated_version ?? null,
  cautions: overrides.cautions ?? ['Keep core braced and move with control'],
  free_exercise_db: overrides.free_exercise_db ?? null,
  review: overrides.review ?? 'approved',
});

const toUiEx = (ex: LibraryExercise): Exercise => ({
  ...(ex as unknown as Exercise),
  primaryArea: ex.primary.join(' & '),
  level: ex.difficulty.charAt(0).toUpperCase() + ex.difficulty.slice(1),
});

const baseAnswers = (overrides: Partial<UserAnswers> = {}): UserAnswers => ({
  date_of_birth: '1992-05-10',
  gender: 'female',
  pregnancy_status: 'no',
  pregnancy: null,
  after_birth: null,
  red_flags: [],
  cleared_by_doctor: false,
  other_condition: false,
  sick_today: false,
  injury_areas: [],
  floor_ok: true,
  one_leg_ok: true,
  stairs_ok: true,
  fall_last_year: false,
  activity: 'moderate',
  tried_before: 'consistent',
  start_intensity: 'moderate',
  goals: ['strength'],
  where: 'indoor_room',
  equipment: ['wall', 'sturdy_chair'],
  quiet: false,
  days: 3,
  minutes: 20,
  ...overrides,
});

const samplePlan: PlanResult = {
  status: 'plan',
  plan_id: 'std-3-moderate',
  level: 'm',
  schedule: [
    {
      weekday: 'Mon',
      name: 'Push Day',
      circuit: false,
      minutes: 20,
      items: [
        { id: 'ex-push', name: 'Push-up', dose: '3x10', dose_text: '3 × 10', cautions: ['Keep body straight'] },
        { id: 'ex-row', name: 'Wall Row', dose: '3x10', dose_text: '3 × 10', cautions: ['Squeeze shoulder blades'] },
      ],
    },
    {
      weekday: 'Wed',
      name: 'Legs Day',
      circuit: false,
      minutes: 20,
      items: [
        { id: 'ex-squat', name: 'Squat', dose: '3x12', dose_text: '3 × 12', cautions: ['Knees track toes'] },
      ],
    },
  ],
};

describe('Offline daily check-in flow & safe replacement', () => {
  beforeEach(() => {
    mockStorage.clear();
    vi.restoreAllMocks();
  });

  it('selects only the current scheduled session and maps { id, dose }', () => {
    const monday = new Date('2026-11-23T10:00:00Z');
    const sel = selectTodaySession(samplePlan, monday);
    expect(sel.status).toBe('session');
    if (sel.status === 'session') {
      expect(sel.session.weekday).toBe('Mon');
      expect(toEvaluatorPlanItems(sel.session)).toEqual([
        { id: 'ex-push', dose: '3x10' },
        { id: 'ex-row', dose: '3x10' },
      ]);
    }
  });

  it('normalizes soreness to sore_muscles with area and severity', () => {
    const norm = normalizeCheckInInput({
      energy: 3,
      bodyChoice: 'sore',
      areas: ['chest'],
      severity: 'mild',
      goLighterSelected: false,
    });
    expect(norm.ok).toBe(true);
    if (norm.ok) {
      expect(norm.checkin.body).toBe('sore_muscles');
      expect(norm.checkin.areas).toEqual(['chest']);
      expect(norm.checkin.severity).toBe('mild');
      expect(norm.checkin.go_lighter_selected).toBe(false);
    }
  });

  it('falls back to cached exercise bundle when offline', async () => {
    const exPush = toUiEx(makeLibraryEx({ id: 'ex-push', name: 'Push-up', primary: ['chest'] }));
    const exRow = toUiEx(makeLibraryEx({ id: 'ex-row', name: 'Wall Row', group: 'pull', primary: ['upper_back'] }));
    const cachedBundle = { version: '1', exercises: [exPush, exRow] };
    global.fetch = vi.fn().mockRejectedValue(new Error('Network down'));
    vi.spyOn(storageMod, 'getData').mockResolvedValue(cachedBundle);

    const exs = await loadExerciseLibrary();
    expect(exs).toHaveLength(2);
    const check = validateSessionLibrary([{ id: 'ex-push', dose: '3x10' }], exs);
    expect(check.ok).toBe(true);
  });

  it('blocks when library cache is missing or exercise ID is missing', async () => {
    vi.spyOn(storageMod, 'getData').mockResolvedValue(null);
    global.fetch = vi.fn().mockRejectedValue(new Error('Offline'));

    const emptyExs = await loadExerciseLibrary();
    const noCacheCheck = validateSessionLibrary([{ id: 'ex-push', dose: '3x10' }], emptyExs);
    expect(noCacheCheck.ok).toBe(false);

    const missingIdCheck = validateSessionLibrary(
      [{ id: 'missing-id', dose: '3x10' }],
      [toUiEx(makeLibraryEx({ id: 'ex-push', name: 'Push-up', primary: ['chest'] }))]
    );
    expect(missingIdCheck.ok).toBe(false);
  });

  it('replaces an affected chest exercise with a same-category, approved, profile-compatible exercise that does not load chest', () => {
    const exPush = makeLibraryEx({
      id: 'ex-push',
      name: 'Push-up',
      category: 'strength',
      group: 'push',
      roles: ['main'],
      primary: ['chest'],
      secondary: { shoulders: 'medium', arms_elbows: 'medium' },
      difficulty: 'beginner',
    });
    const exShoulderPress = makeLibraryEx({
      id: 'ex-shoulder-press',
      name: 'Standing Wall Press',
      category: 'strength',
      group: 'push',
      roles: ['main'],
      primary: ['shoulders'],
      secondary: { arms_elbows: 'light' },
      difficulty: 'beginner',
    });
    const exRow = makeLibraryEx({
      id: 'ex-row',
      name: 'Wall Row',
      category: 'strength',
      group: 'pull',
      roles: ['main'],
      primary: ['upper_back'],
      difficulty: 'beginner',
    });

    const lib = {
      'ex-push': exPush,
      'ex-shoulder-press': exShoulderPress,
      'ex-row': exRow,
    };

    const pick = selectSafeReplacement({
      affectedExerciseId: 'ex-push',
      affectedExercise: exPush,
      originalDose: '3x10',
      affectedAreas: ['chest'],
      checkinBody: 'pain',
      library: lib,
      sessionExerciseIds: ['ex-push', 'ex-row'],
      answers: baseAnswers(),
      level: 'm',
    });

    expect(pick.status).toBe('replacement');
    if (pick.status === 'replacement') {
      expect(pick.exercise_id).toBe('ex-shoulder-press');
      expect(pick.name).toBe('Standing Wall Press');
      expect(pick.dose).toBe('3x10');
    }

    const checkin = {
      skipped: false,
      body: 'pain' as const,
      energy: 3 as const,
      go_lighter_selected: false,
      areas: ['chest'],
      during_workout: false,
    };
    const evalRes = evaluate(checkin, [{ id: 'ex-push', dose: '3x10' }, { id: 'ex-row', dose: '3x10' }], lib, {
      require_approved: true,
    });
    const applied = applyEvaluationToSession({
      session: samplePlan.schedule![0],
      weekday: 'Mon',
      result: evalRes,
      checkin,
      byId: new Map([
        ['ex-push', toUiEx(exPush)],
        ['ex-shoulder-press', toUiEx(exShoulderPress)],
        ['ex-row', toUiEx(exRow)],
      ]),
      answers: baseAnswers(),
      level: 'm',
    });

    expect(applied.ok).toBe(true);
    expect(applied.workoutPayload.items.map((i) => i.id)).toEqual(['ex-shoulder-press', 'ex-row']);
    expect(applied.workoutPayload.replacedItems).toEqual([
      {
        fromId: 'ex-push',
        fromName: 'Push-up',
        toId: 'ex-shoulder-press',
        toName: 'Standing Wall Press',
      },
    ]);
    expect(applied.workoutPayload.droppedIds).toEqual([]);
  });

  it('never chooses an unapproved replacement even when role and muscle group match', () => {
    const exPush = makeLibraryEx({ id: 'ex-push', name: 'Push-up', group: 'push', primary: ['chest'] });
    const draftAlt = makeLibraryEx({
      id: 'ex-draft-press',
      name: 'Draft Press',
      group: 'push',
      primary: ['shoulders'],
      review: 'draft',
    });
    const reviewedAlt = makeLibraryEx({
      id: 'ex-reviewed-press',
      name: 'Reviewed Press',
      group: 'push',
      primary: ['shoulders'],
      review: 'reviewed',
    });

    const pick = selectSafeReplacement({
      affectedExerciseId: 'ex-push',
      affectedExercise: exPush,
      originalDose: '3x10',
      affectedAreas: ['chest'],
      checkinBody: 'pain',
      library: { 'ex-push': exPush, 'ex-draft-press': draftAlt, 'ex-reviewed-press': reviewedAlt },
      sessionExerciseIds: ['ex-push'],
      answers: baseAnswers(),
      level: 'm',
    });

    expect(pick.status).toBe('drop');
  });

  it('never chooses an exercise with missing or invalid tags', () => {
    const exPush = makeLibraryEx({ id: 'ex-push', name: 'Push-up', group: 'push', primary: ['chest'] });
    const invalidTagsAlt = makeLibraryEx({
      id: 'ex-bad-tags',
      name: 'Bad Tags Press',
      group: 'push',
      primary: ['shoulders'],
      position: 'on_back',
      floor_work: false,
      cautions: [],
    });

    const pick = selectSafeReplacement({
      affectedExerciseId: 'ex-push',
      affectedExercise: exPush,
      originalDose: '3x10',
      affectedAreas: ['chest'],
      checkinBody: 'pain',
      library: { 'ex-push': exPush, 'ex-bad-tags': invalidTagsAlt },
      sessionExerciseIds: ['ex-push'],
      answers: baseAnswers(),
      level: 'm',
    });

    expect(pick.status).toBe('drop');
  });

  it('never chooses a replacement already in the current session or duplicate', () => {
    const exPush = makeLibraryEx({ id: 'ex-push', name: 'Push-up', group: 'push', primary: ['chest'] });
    const exAlreadyInSession = makeLibraryEx({
      id: 'ex-in-session',
      name: 'Already Present Press',
      group: 'push',
      primary: ['shoulders'],
    });

    const pick = selectSafeReplacement({
      affectedExerciseId: 'ex-push',
      affectedExercise: exPush,
      originalDose: '3x10',
      affectedAreas: ['chest'],
      checkinBody: 'pain',
      library: { 'ex-push': exPush, 'ex-in-session': exAlreadyInSession },
      sessionExerciseIds: ['ex-push', 'ex-in-session'],
      answers: baseAnswers(),
      level: 'm',
    });

    expect(pick.status).toBe('drop');
  });

  it('enforces pregnancy, floor ability, 65+, space, noise, equipment, and difficulty filters', () => {
    const exAffected = makeLibraryEx({
      id: 'ex-affected',
      name: 'Affected Move',
      group: 'push',
      primary: ['chest'],
      difficulty: 'beginner',
    });

    const candSupine = makeLibraryEx({
      id: 'cand-supine',
      name: 'Supine Press',
      group: 'push',
      primary: ['shoulders'],
      position: 'on_back',
      floor_work: true,
    });
    const candFloor = makeLibraryEx({
      id: 'cand-floor',
      name: 'Kneeling Press',
      group: 'push',
      primary: ['shoulders'],
      position: 'kneeling',
      floor_work: true,
    });
    const candHighImpact = makeLibraryEx({
      id: 'cand-impact',
      name: 'Plyo Wall Tap',
      group: 'push',
      primary: ['shoulders'],
      impact: 'high',
      noise: 'loud',
      space: 'room',
    });
    const candRoomSpace = makeLibraryEx({
      id: 'cand-room',
      name: 'Wide Room Press',
      group: 'push',
      primary: ['shoulders'],
      space: 'room',
    });
    const candNoisy = makeLibraryEx({
      id: 'cand-noisy',
      name: 'Loud Clap Press',
      group: 'push',
      primary: ['shoulders'],
      noise: 'some',
    });
    const candNeedsDoorway = makeLibraryEx({
      id: 'cand-doorway',
      name: 'Doorway Press',
      group: 'push',
      primary: ['shoulders'],
      equipment: ['doorway'],
    });
    const candHarder = makeLibraryEx({
      id: 'cand-harder',
      name: 'Advanced Press',
      group: 'push',
      primary: ['shoulders'],
      difficulty: 'intermediate',
    });

    const allCandidates = {
      'ex-affected': exAffected,
      'cand-supine': candSupine,
      'cand-floor': candFloor,
      'cand-impact': candHighImpact,
      'cand-room': candRoomSpace,
      'cand-noisy': candNoisy,
      'cand-doorway': candNeedsDoorway,
      'cand-harder': candHarder,
    };

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-supine': candSupine },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({
          pregnancy_status: 'yes',
          pregnancy: { due_date: '2027-02-15', before: 'regular_strength', complication: false },
        }),
        level: 'g',
      }).status
    ).toBe('drop');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: allCandidates,
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ pregnancy_status: 'prefer_not_to_say' }),
        level: 'm',
      }).status
    ).toBe('blocked');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-floor': candFloor },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ floor_ok: false }),
        level: 'm',
      }).status
    ).toBe('drop');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-floor': candFloor, 'cand-impact': candHighImpact },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ date_of_birth: '1955-03-01', fall_last_year: false }),
        level: 'm',
      }).status
    ).toBe('drop');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: allCandidates,
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ date_of_birth: '1955-03-01', fall_last_year: undefined }),
        level: 'm',
      }).status
    ).toBe('blocked');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-room': candRoomSpace },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ where: 'small_indoor' }),
        level: 'm',
      }).status
    ).toBe('drop');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-noisy': candNoisy },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ quiet: true }),
        level: 'm',
      }).status
    ).toBe('drop');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-doorway': candNeedsDoorway },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers({ equipment: ['wall'] }),
        level: 'm',
      }).status
    ).toBe('drop');

    expect(
      selectSafeReplacement({
        affectedExerciseId: 'ex-affected',
        affectedExercise: exAffected,
        originalDose: '3x10',
        affectedAreas: ['chest'],
        checkinBody: 'pain',
        library: { 'ex-affected': exAffected, 'cand-harder': candHarder },
        sessionExerciseIds: ['ex-affected'],
        answers: baseAnswers(),
        level: 'm',
      }).status
    ).toBe('drop');
  });

  it('drops affected exercise when no replacement passes every filter, and blocks with rest advice if all exercises are dropped', () => {
    const exPush = makeLibraryEx({ id: 'ex-push', name: 'Push-up', group: 'push', primary: ['chest'] });
    const exRow = makeLibraryEx({ id: 'ex-row', name: 'Wall Row', group: 'pull', primary: ['upper_back'] });
    const byId = new Map<string, Exercise>([
      ['ex-push', toUiEx(exPush)],
      ['ex-row', toUiEx(exRow)],
    ]);

    const checkinChest = {
      skipped: false,
      body: 'pain' as const,
      energy: 2 as const,
      go_lighter_selected: true,
      areas: ['chest'],
      during_workout: false,
    };
    const evalPartial = evaluate(
      checkinChest,
      [{ id: 'ex-push', dose: '3x10' }, { id: 'ex-row', dose: '3x10' }],
      { 'ex-push': exPush, 'ex-row': exRow },
      { require_approved: true }
    );
    const partialApplied = applyEvaluationToSession({
      session: samplePlan.schedule![0],
      weekday: 'Mon',
      result: evalPartial,
      checkin: checkinChest,
      byId,
      answers: baseAnswers(),
      level: 'm',
    });

    expect(partialApplied.ok).toBe(true);
    expect(partialApplied.workoutPayload.items.map((i) => i.id)).toEqual(['ex-row']);
    expect(partialApplied.workoutPayload.droppedIds).toEqual(['ex-push']);
    expect(partialApplied.workoutPayload.goLighter).toBe(true);

    const modalPartial = buildAdjustmentModalSummary(evalPartial, partialApplied);
    expect(modalPartial.replacements).toEqual([]);
    expect(modalPartial.dropped).toEqual(['Push-up']);
    expect(modalPartial.goLighter).toBe(true);
    expect(modalPartial.canContinue).toBe(true);

    const checkinBoth = {
      skipped: false,
      body: 'pain' as const,
      energy: 3 as const,
      go_lighter_selected: false,
      areas: ['chest', 'upper_back'],
      during_workout: false,
    };
    const evalAllDropped = evaluate(
      checkinBoth,
      [{ id: 'ex-push', dose: '3x10' }, { id: 'ex-row', dose: '3x10' }],
      { 'ex-push': exPush, 'ex-row': exRow },
      { require_approved: true }
    );
    const allDroppedApplied = applyEvaluationToSession({
      session: samplePlan.schedule![0],
      weekday: 'Mon',
      result: evalAllDropped,
      checkin: checkinBoth,
      byId,
      answers: baseAnswers(),
      level: 'm',
    });

    expect(allDroppedApplied.ok).toBe(false);
    expect(allDroppedApplied.blockReason).toBeTruthy();

    const modalBlocked = buildAdjustmentModalSummary(evalAllDropped, allDroppedApplied);
    expect(modalBlocked.replacements).toEqual([]);
    expect(modalBlocked.canContinue).toBe(false);
    expect(modalBlocked.guidance).toBeTruthy();
  });

  it('queues adjusted workout + profile options consistently and WorkoutScreen consumes adjusted session without undoing it', async () => {
    const exPush = makeLibraryEx({ id: 'ex-push', name: 'Push-up', group: 'push', primary: ['chest'] });
    const exShoulderPress = makeLibraryEx({
      id: 'ex-shoulder-press',
      name: 'Standing Wall Press',
      group: 'push',
      primary: ['shoulders'],
    });
    const exRow = makeLibraryEx({ id: 'ex-row', name: 'Wall Row', group: 'pull', primary: ['upper_back'] });

    const lib = {
      'ex-push': exPush,
      'ex-shoulder-press': exShoulderPress,
      'ex-row': exRow,
    };
    const sessionItems = [
      { id: 'ex-push', dose: '3x10' },
      { id: 'ex-row', dose: '3x10' },
    ];
    const checkin = {
      skipped: false,
      body: 'pain' as const,
      energy: 3 as const,
      go_lighter_selected: false,
      areas: ['chest'],
      during_workout: false,
    };
    const evalRes = evaluate(checkin, sessionItems, lib, { require_approved: true });
    const applied = applyEvaluationToSession({
      session: samplePlan.schedule![0],
      weekday: 'Mon',
      result: evalRes,
      checkin,
      byId: new Map([
        ['ex-push', toUiEx(exPush)],
        ['ex-shoulder-press', toUiEx(exShoulderPress)],
        ['ex-row', toUiEx(exRow)],
      ]),
      answers: baseAnswers(),
      level: 'm',
    });

    expect(applied.ok).toBe(true);

    await queueCheckIn(
      checkin,
      'std-3-moderate',
      sessionItems,
      lib,
      { require_approved: true, level: 'm' },
      applied.workoutPayload
    );
    const q = await getCheckInQueue();
    expect(q).toHaveLength(1);
    expect(q[0].planId).toBe('std-3-moderate');
    expect(q[0].planItems).toEqual(sessionItems);
    expect(q[0].checkin).toEqual(checkin);
    expect(q[0].adjustedWorkout).toEqual(applied.workoutPayload);

    const unapprovedLib = {
      ...lib,
      'ex-shoulder-press': { ...exShoulderPress, review: 'draft' as const },
    };
    await expect(
      queueCheckIn(
        checkin,
        'std-3-moderate',
        sessionItems,
        unapprovedLib,
        { require_approved: true, level: 'm' },
        applied.workoutPayload
      )
    ).rejects.toThrow();

    const todayIso = applied.workoutPayload.date;
    const todayWeekday = applied.workoutPayload.weekday;
    const resolvedWorkout = resolveWorkoutScreenSession({
      todayIso,
      todayWeekday,
      checkinSession: applied.workoutPayload,
      cachedPlan: samplePlan,
      lastCheckin: {
        date: todayIso,
        pain_areas: ['chest', 'shoulders'],
        went_lighter: false,
        evaluated_for_today: true,
      },
      library: [toUiEx(exPush), toUiEx(exShoulderPress), toUiEx(exRow)],
    });

    expect(resolvedWorkout.restDay).toBe(false);
    expect(resolvedWorkout.exercises.map((e) => e.id)).toEqual(['ex-shoulder-press', 'ex-row']);
    expect(resolvedWorkout.exercises.some((e) => e.id === 'ex-push')).toBe(false);
  });

  it('verifies compatibility with real Exercise library/exercises.json entries', () => {
    const libPath = path.resolve(__dirname, '../../../../Exercise library/exercises.json');
    if (!fs.existsSync(libPath)) return;
    const raw = JSON.parse(fs.readFileSync(libPath, 'utf-8'));
    const list: LibraryExercise[] = Array.isArray(raw) ? raw : raw.exercises || [];
    const approvedMap: Record<string, LibraryExercise> = {};
    for (const ex of list) {
      if (ex.review === 'approved') approvedMap[ex.id] = ex;
    }

    const pushUp = approvedMap['push-up'];
    expect(pushUp).toBeDefined();
    if (!pushUp) return;

    const pick = selectSafeReplacement({
      affectedExerciseId: pushUp.id,
      affectedExercise: pushUp,
      originalDose: '3x10',
      affectedAreas: ['chest'],
      checkinBody: 'pain',
      library: approvedMap,
      sessionExerciseIds: [pushUp.id],
      answers: baseAnswers({ equipment: ['wall', 'sturdy_chair', 'doorway', 'table_or_counter'] }),
      level: 'm',
    });

    expect(['replacement', 'drop']).toContain(pick.status);
    if (pick.status === 'replacement') {
      const chosen = approvedMap[pick.exercise_id];
      expect(chosen.review).toBe('approved');
      expect(chosen.category).toBe(pushUp.category);
      expect(chosen.primary).not.toContain('chest');
      expect(chosen.secondary['chest']).toBeUndefined();
    }
  });
});
