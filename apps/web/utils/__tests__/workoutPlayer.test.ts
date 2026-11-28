import { describe, expect, it } from 'vitest';
import { Exercise } from '../../data/exercisesData';
import { Exercise as LibraryExercise } from '../libraryTools';
import { UserAnswers } from '../planEngine';
import {
  applyPainChoice,
  buildPlayerMoves,
  canOfferExtraWorkout,
  completeCurrentSet,
  createInitialPlayerState,
  endWorkoutEarly,
  finishSessionToComplete,
  formatClock,
  parseMoveDose,
  proceedFromCooldown,
  setMoveRating,
  startMainWorkout,
  startNextSetFromRest,
} from '../workoutPlayer';

const LIBRARY_FIXTURES: Record<string, LibraryExercise> = {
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
  'chair-squat': {
    id: 'chair-squat',
    name: 'Chair-assisted squat',
    category: 'strength',
    roles: ['main'],
    group: 'squat',
    family: 'squat',
    rank: 1,
    difficulty: 'beginner',
    primary: ['thighs', 'glutes'],
    secondary: { knees: 'medium' },
    position: 'standing',
    floor_work: false,
    balance: 'low',
    balance_supported: 'sturdy_chair',
    impact: 'low',
    noise: 'quiet',
    space: 'small',
    equipment: ['sturdy_chair'],
    format: 'reps',
    seated_ok: false,
    seated_version: null,
    cautions: ['Sit back gently toward the chair'],
    free_exercise_db: null,
    review: 'approved',
  },
  'glute-bridge': {
    id: 'glute-bridge',
    name: 'Glute bridge',
    category: 'strength',
    roles: ['main'],
    group: 'hinge',
    family: 'bridge',
    rank: 1,
    difficulty: 'beginner',
    primary: ['glutes'],
    secondary: { thighs: 'medium', lower_back: 'light', core: 'light' },
    position: 'on_back',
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
    cautions: ['Press through heels without arching lower back'],
    free_exercise_db: null,
    review: 'approved',
  },
};

const EXERCISE_LIST: Exercise[] = Object.values(LIBRARY_FIXTURES).map((ex) => ({
  ...(ex as any),
  primaryArea: ex.primary.join(' & '),
  level: 'Beginner',
}));

const TEST_ANSWERS: UserAnswers = {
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
  activity: 'light',
  tried_before: 'on_and_off',
  quit_reasons: [],
  start_intensity: 'very_gentle',
  goals: ['health'],
  focus_mode: 'general',
  focus_area: [],
  where: 'indoor_room',
  equipment: ['sturdy_chair', 'wall'],
  quiet: false,
  days: 3,
  minutes: 20,
  mostly_sitting: false,
  sleep_hours: '6-8',
  sleep_quality: 'ok',
};

describe('workoutPlayer', () => {
  it('parses reps, timed holds, and cardio minutes accurately', () => {
    expect(parseMoveDose('2 × 8 reps', '2x8')).toEqual({
      totalSets: 2,
      secondsPerSet: null,
      repsLabel: '8 reps',
    });
    expect(parseMoveDose('3 × 20s', '3x20s')).toEqual({
      totalSets: 3,
      secondsPerSet: 20,
      repsLabel: null,
    });
    expect(parseMoveDose('5 min', '5min')).toEqual({
      totalSets: 1,
      secondsPerSet: 300,
      repsLabel: null,
    });
  });

  it('walks through E1 warm-up -> E2 sets -> E3 rest -> E7 cool-down -> E8 rating -> E9 complete', () => {
    const moves = buildPlayerMoves(
      [
        { id: 'wall-push-up', name: 'Wall push-up', dose: '2 × 8 reps', rawDose: '2x8' },
        { id: 'glute-bridge', name: 'Glute bridge', dose: '1 × 10 reps', rawDose: '1x10' },
      ],
      EXERCISE_LIST
    );

    let s = createInitialPlayerState(moves);
    expect(s.screen).toBe('E1');

    s = startMainWorkout(s);
    expect(s.screen).toBe('E2');
    expect(s.moveIndex).toBe(0);
    expect(s.currentSet).toBe(1);

    // Finish set 1 of move 1 -> Rest E3, queued for set 2
    s = completeCurrentSet(s);
    expect(s.screen).toBe('E3');
    expect(s.moveIndex).toBe(0);
    expect(s.currentSet).toBe(2);

    s = startNextSetFromRest(s);
    expect(s.screen).toBe('E2');

    // Finish set 2 of move 1 -> Rest E3, queued for move 2 set 1
    s = completeCurrentSet(s);
    expect(s.screen).toBe('E3');
    expect(s.moveIndex).toBe(1);
    expect(s.currentSet).toBe(1);
    expect(s.completedMoveIds).toEqual(['wall-push-up']);

    s = startNextSetFromRest(s);
    // Finish single set of move 2 -> Cool-down E7
    s = completeCurrentSet(s);
    expect(s.screen).toBe('E7');
    expect(s.completedMoveIds).toEqual(['wall-push-up', 'glute-bridge']);

    // Cool-down -> Move rating E8 -> Complete E9
    s = proceedFromCooldown(s);
    expect(s.screen).toBe('E8');
    s = setMoveRating(s, 'wall-push-up', 'too_easy');
    const done = finishSessionToComplete(s);
    expect(done.state.screen).toBe('E9');
    expect(done.state.outcome).toBe('completed');
    expect(done.streakAction).toBe('done');
  });

  it('enforces Option A on early finish (no pain): leaves today open without marking done', () => {
    const moves = buildPlayerMoves(
      [{ id: 'wall-push-up', name: 'Wall push-up', dose: '2 × 8 reps', rawDose: '2x8' }],
      EXERCISE_LIST
    );
    const s = startMainWorkout(createInitialPlayerState(moves));
    const early = endWorkoutEarly(s);
    expect(early.state.screen).toBe('E9');
    expect(early.state.outcome).toBe('ended_early');
    expect(early.streakAction).toBe('none');
  });

  it('handles Something hurts: strong pain stops and protects streak; mild pain swaps to a knee-safe move', () => {
    const moves = buildPlayerMoves(
      [
        { id: 'chair-squat', name: 'Chair-assisted squat', dose: '2 × 8 reps', rawDose: '2x8' },
        { id: 'wall-push-up', name: 'Wall push-up', dose: '2 × 8 reps', rawDose: '2x8' },
      ],
      EXERCISE_LIST
    );

    const activeState = startMainWorkout(createInitialPlayerState(moves));

    // 1. Strong pain immediately ends and protects streak
    const strongStop = applyPainChoice({
      state: activeState,
      areaId: 'knees',
      severity: 'strong',
      action: 'skip',
      libraryMap: LIBRARY_FIXTURES,
      answers: TEST_ANSWERS,
      level: 'g',
    });
    expect(strongStop.state.screen).toBe('E9');
    expect(strongStop.state.outcome).toBe('protected_stop');
    expect(strongStop.state.strongPainTriggered).toBe(true);
    expect(strongStop.streakAction).toBe('protect');

    // 2. Mild knee pain swaps Chair-assisted squat for Glute bridge (spares knees)
    const swapped = applyPainChoice({
      state: activeState,
      areaId: 'knees',
      severity: 'mild',
      action: 'swap',
      libraryMap: LIBRARY_FIXTURES,
      answers: TEST_ANSWERS,
      level: 'g',
    });
    expect(swapped.state.screen).toBe('E2');
    expect(swapped.state.moves[0].id).toBe('glute-bridge');
    expect(swapped.state.swappedCount).toBe(1);
    expect(swapped.state.skippedCount).toBe(0);
    expect(swapped.streakAction).toBe('none');
  });

  it('formats countdown clocks cleanly', () => {
    expect(formatClock(120)).toBe('02:00');
    expect(formatClock(24)).toBe('00:24');
    expect(formatClock(0)).toBe('00:00');
  });
});
describe('canOfferExtraWorkout (extra workout after finishing, 27 Nov 2026)', () => {
  const base = { outcome: 'completed' as const, strongPainTriggered: false, skippedCount: 0, swappedCount: 0 };
  const ok = { wentLighter: false, splitPartPending: false };

  it('offers it after a completed session', () => {
    expect(canOfferExtraWorkout({ state: base, ...ok })).toBe(true);
  });

  it('offers it after ending early without pain', () => {
    expect(canOfferExtraWorkout({ state: { ...base, outcome: 'ended_early' }, ...ok })).toBe(true);
  });

  it('never offers it after a protected (safety) stop or before the session ends', () => {
    expect(canOfferExtraWorkout({ state: { ...base, outcome: 'protected_stop' }, ...ok })).toBe(false);
    expect(canOfferExtraWorkout({ state: { ...base, outcome: null }, ...ok })).toBe(false);
  });

  it('never offers it when pain was reported during the session', () => {
    expect(canOfferExtraWorkout({ state: { ...base, strongPainTriggered: true }, ...ok })).toBe(false);
    expect(canOfferExtraWorkout({ state: { ...base, skippedCount: 1 }, ...ok })).toBe(false);
    expect(canOfferExtraWorkout({ state: { ...base, swappedCount: 1 }, ...ok })).toBe(false);
  });

  it('never offers it on a "Go lighter today" day or before Part 2 of a split session', () => {
    expect(canOfferExtraWorkout({ state: base, wentLighter: true, splitPartPending: false })).toBe(false);
    expect(canOfferExtraWorkout({ state: base, wentLighter: false, splitPartPending: true })).toBe(false);
  });

  it('is false after a real ended-early run where pain was skipped', () => {
    const s = endWorkoutEarly({ ...createInitialPlayerState([]), skippedCount: 1 }).state;
    expect(canOfferExtraWorkout({ state: s, ...ok })).toBe(false);
  });
});
