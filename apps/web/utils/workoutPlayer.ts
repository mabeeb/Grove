import { Exercise } from '../data/exercisesData';
import { selectSafeReplacement, SoreSeverity } from './checkinHelpers';
import { Exercise as LibraryExercise } from './libraryTools';
import { API_BASE_URL, UserAnswers } from './planEngine';
import { getClientId } from './progressionSync';
import { getData, saveData, STORAGE_KEYS } from './storage';
import {
  initialState,
  Level,
  moveFeedback,
  ProgressionState,
  Rating,
} from './weeklyProgression';

export type PlayerStepScreen =
  | 'E1' // Warm-up
  | 'E2' // Active move & set
  | 'E3' // Rest timer between sets / moves
  | 'E4' // Paused
  | 'E5' // Something hurts
  | 'E6' // Find your load (Backpack)
  | 'E7' // Cool-down
  | 'E8' // Rate each move
  | 'E9'; // Workout complete / ended

export type SessionOutcome = 'completed' | 'ended_early' | 'protected_stop';
export type StreakAction = 'done' | 'protect' | 'none';

export const PROGRESSION_STATE_KEY = STORAGE_KEYS.PROGRESSION_STATE;
export const WARMUP_SECONDS = 120;
export const COOLDOWN_SECONDS = 120;
export const DEFAULT_REST_SECONDS = 30;

export const HURT_AREAS: ReadonlyArray<{ label: string; areaId: string }> = [
  { label: 'Knee', areaId: 'knees' },
  { label: 'Lower back', areaId: 'lower_back' },
  { label: 'Shoulder', areaId: 'shoulders' },
  { label: 'Ankle', areaId: 'ankles_feet' },
  { label: 'Wrist', areaId: 'wrists' },
  { label: 'Hip', areaId: 'hips' },
];

export interface WorkoutPlayerMove {
  id: string;
  name: string;
  dose: string;
  rawDose?: string;
  caution: string;
  equipment: string[];
  totalSets: number;
  secondsPerSet: number | null;
  repsLabel: string | null;
}

export interface WorkoutPlayerState {
  screen: PlayerStepScreen;
  moves: WorkoutPlayerMove[];
  moveIndex: number;
  currentSet: number;
  completedMoveIds: string[];
  swappedCount: number;
  skippedCount: number;
  statusBanner: string | null;
  outcome: SessionOutcome | null;
  strongPainTriggered: boolean;
  ratings: Record<string, Rating>;
}

export interface ParsedDoseInfo {
  totalSets: number;
  secondsPerSet: number | null;
  repsLabel: string | null;
}

/** Parses display or canonical doses ("2 × 8 reps", "2x20s", "5min") into sets and timer/rep targets. */
export function parseMoveDose(doseDisplay: string, rawDose?: string): ParsedDoseInfo {
  const src = (rawDose || doseDisplay || '').trim();

  const minMatch = src.match(/^(\d+)\s*min\b/i);
  if (minMatch) {
    const mins = Math.max(1, parseInt(minMatch[1], 10));
    return { totalSets: 1, secondsPerSet: mins * 60, repsLabel: null };
  }

  const timedMatch = src.match(/^(\d+)\s*[x×]\s*(\d+)\s*s\b/i);
  if (timedMatch) {
    return {
      totalSets: Math.max(1, parseInt(timedMatch[1], 10)),
      secondsPerSet: Math.max(5, parseInt(timedMatch[2], 10)),
      repsLabel: null,
    };
  }

  const repsMatch = src.match(/^(\d+)\s*[x×]\s*(\d+|AMRAP)\b/i);
  if (repsMatch) {
    const amount = repsMatch[2].toUpperCase();
    return {
      totalSets: Math.max(1, parseInt(repsMatch[1], 10)),
      secondsPerSet: null,
      repsLabel: amount === 'AMRAP' ? 'AMRAP' : `${amount} reps`,
    };
  }

  return {
    totalSets: 1,
    secondsPerSet: null,
    repsLabel: doseDisplay || '1 set',
  };
}

export function buildPlayerMoves(
  items: ReadonlyArray<{ id: string; name: string; dose: string; rawDose?: string; caution?: string }>,
  library: ReadonlyArray<Exercise>
): WorkoutPlayerMove[] {
  const libMap = new Map<string, Exercise>(library.map((ex) => [ex.id, ex]));
  return items.map((item) => {
    const meta = libMap.get(item.id);
    const parsed = parseMoveDose(item.dose, item.rawDose);
    // Cues come from the exercise library's cautions only.
    const caution = item.caution || meta?.cautions?.[0] || '';
    return {
      id: item.id,
      name: item.name,
      dose: item.dose,
      rawDose: item.rawDose,
      caution,
      equipment: Array.isArray(meta?.equipment) ? meta!.equipment : [],
      totalSets: parsed.totalSets,
      secondsPerSet: parsed.secondsPerSet,
      repsLabel: parsed.repsLabel,
    };
  });
}

export function createInitialPlayerState(moves: WorkoutPlayerMove[]): WorkoutPlayerState {
  return {
    screen: 'E1',
    moves: [...moves],
    moveIndex: 0,
    currentSet: 1,
    completedMoveIds: [],
    swappedCount: 0,
    skippedCount: 0,
    statusBanner: null,
    outcome: null,
    strongPainTriggered: false,
    ratings: {},
  };
}

export function startMainWorkout(state: WorkoutPlayerState): WorkoutPlayerState {
  if (state.moves.length === 0) {
    return { ...state, screen: 'E7', statusBanner: null };
  }
  return {
    ...state,
    screen: 'E2',
    moveIndex: 0,
    currentSet: 1,
    statusBanner: null,
  };
}

/** Advances after finishing one set on E2: goes to Rest (E3) if more sets/moves remain, else Cool-down (E7). */
export function completeCurrentSet(state: WorkoutPlayerState): WorkoutPlayerState {
  const move = state.moves[state.moveIndex];
  if (!move) {
    return { ...state, screen: 'E7', statusBanner: null };
  }

  if (state.currentSet < move.totalSets) {
    return {
      ...state,
      screen: 'E3',
      currentSet: state.currentSet + 1,
      statusBanner: null,
    };
  }

  const completedMoveIds = state.completedMoveIds.includes(move.id)
    ? state.completedMoveIds
    : [...state.completedMoveIds, move.id];

  if (state.moveIndex + 1 < state.moves.length) {
    return {
      ...state,
      screen: 'E3',
      moveIndex: state.moveIndex + 1,
      currentSet: 1,
      completedMoveIds,
      statusBanner: null,
    };
  }

  return {
    ...state,
    screen: 'E7',
    completedMoveIds,
    statusBanner: null,
  };
}

export function startNextSetFromRest(state: WorkoutPlayerState): WorkoutPlayerState {
  return {
    ...state,
    screen: 'E2',
    statusBanner: null,
  };
}

export function pauseWorkout(state: WorkoutPlayerState): WorkoutPlayerState {
  return { ...state, screen: 'E4' };
}

export function resumeWorkout(state: WorkoutPlayerState): WorkoutPlayerState {
  return { ...state, screen: 'E2' };
}

/** Option A (owner decision): ending early without pain leaves today open (streakAction = 'none'). */
export function endWorkoutEarly(state: WorkoutPlayerState): {
  state: WorkoutPlayerState;
  streakAction: StreakAction;
} {
  return {
    state: {
      ...state,
      screen: 'E9',
      outcome: 'ended_early',
      statusBanner: null,
    },
    streakAction: 'none',
  };
}

/**
 * Whether the workout-complete screen offers an extra workout (owner request, 27 Nov 2026:
 * "add an option for extra workout if they finished early").
 *
 * Offered after a completed session or one ended early without pain. Never offered when:
 * - the session stopped for safety (protected stop), or any pain was reported (a "Something hurts"
 *   skip or swap counts), so the app never pushes more training after pain;
 * - the check-in chose "Go lighter today";
 * - Part 2 of a split session is still to come today.
 *
 * An extra workout is a one-off focus workout: it never changes the plan, the level or progression,
 * earns no points, and neither adds to nor breaks the streak (build guide section 9).
 */
export function canOfferExtraWorkout(params: {
  state: Pick<WorkoutPlayerState, 'outcome' | 'strongPainTriggered' | 'skippedCount' | 'swappedCount'>;
  wentLighter: boolean;
  splitPartPending: boolean;
}): boolean {
  const { state, wentLighter, splitPartPending } = params;
  if (state.outcome !== 'completed' && state.outcome !== 'ended_early') return false;
  if (state.strongPainTriggered || state.skippedCount > 0 || state.swappedCount > 0) return false;
  if (wentLighter || splitPartPending) return false;
  return true;
}

export function applyPainChoice(params: {
  state: WorkoutPlayerState;
  areaId: string;
  severity: SoreSeverity;
  action: 'skip' | 'swap' | 'end';
  libraryMap: Record<string, LibraryExercise>;
  answers?: UserAnswers | null;
  level?: Level;
}): { state: WorkoutPlayerState; streakAction: StreakAction } {
  const { state, areaId, severity, action, libraryMap, answers, level = 'g' } = params;

  if (severity === 'strong' || action === 'end') {
    return {
      state: {
        ...state,
        screen: 'E9',
        outcome: 'protected_stop',
        strongPainTriggered: severity === 'strong',
        statusBanner: null,
      },
      streakAction: 'protect',
    };
  }

  const currentMove = state.moves[state.moveIndex];
  if (!currentMove) {
    return {
      state: { ...state, screen: 'E7', statusBanner: null },
      streakAction: 'none',
    };
  }

  if (action === 'swap') {
    const replacement = selectSafeReplacement({
      affectedExerciseId: currentMove.id,
      affectedExercise: libraryMap[currentMove.id],
      originalDose: currentMove.rawDose || currentMove.dose,
      affectedAreas: [areaId],
      checkinBody: 'pain',
      severity,
      library: libraryMap,
      sessionExerciseIds: state.moves.map((m) => m.id),
      answers,
      level,
    });

    if (replacement.status === 'replacement') {
      const meta = libraryMap[replacement.exercise_id];
      const parsed = parseMoveDose(replacement.dose_text, replacement.dose);
      const swappedMove: WorkoutPlayerMove = {
        id: replacement.exercise_id,
        name: replacement.name,
        dose: replacement.dose_text,
        rawDose: replacement.dose,
        caution: replacement.cautions?.[0] || meta?.cautions?.[0] || '',
        equipment: Array.isArray(meta?.equipment) ? meta.equipment : [],
        totalSets: parsed.totalSets,
        secondsPerSet: parsed.secondsPerSet,
        repsLabel: parsed.repsLabel,
      };
      const nextMoves = [...state.moves];
      nextMoves[state.moveIndex] = swappedMove;
      return {
        state: {
          ...state,
          screen: 'E2',
          moves: nextMoves,
          currentSet: 1,
          swappedCount: state.swappedCount + 1,
          statusBanner: `Swapped ${currentMove.name} for ${swappedMove.name}.`,
        },
        streakAction: 'none',
      };
    }
  }

  // Either action === 'skip' or no safe replacement was available -> drop the move safely.
  const nextMoves = state.moves.filter((_, idx) => idx !== state.moveIndex);
  const banner =
    action === 'swap'
      ? `No safer swap fit today, so ${currentMove.name} was skipped.`
      : `Skipped ${currentMove.name}.`;

  if (nextMoves.length === 0 || state.moveIndex >= nextMoves.length) {
    return {
      state: {
        ...state,
        screen: 'E7',
        moves: nextMoves,
        moveIndex: Math.max(0, nextMoves.length - 1),
        currentSet: 1,
        skippedCount: state.skippedCount + 1,
        statusBanner: banner,
      },
      streakAction: 'none',
    };
  }

  return {
    state: {
      ...state,
      screen: 'E2',
      moves: nextMoves,
      currentSet: 1,
      skippedCount: state.skippedCount + 1,
      statusBanner: banner,
    },
    streakAction: 'none',
  };
}

export function proceedFromCooldown(state: WorkoutPlayerState): WorkoutPlayerState {
  if (state.moves.length === 0) {
    return { ...state, screen: 'E9', outcome: 'completed', statusBanner: null };
  }
  return { ...state, screen: 'E8', statusBanner: null };
}

export function setMoveRating(
  state: WorkoutPlayerState,
  exerciseId: string,
  rating: Rating
): WorkoutPlayerState {
  return {
    ...state,
    ratings: { ...state.ratings, [exerciseId]: rating },
  };
}

export function finishSessionToComplete(state: WorkoutPlayerState): {
  state: WorkoutPlayerState;
  streakAction: StreakAction;
} {
  return {
    state: {
      ...state,
      screen: 'E9',
      outcome: 'completed',
      statusBanner: null,
    },
    streakAction: 'done',
  };
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Rates each move: asks the API first (POST /v1/progression/move-feedback) and uses the phone's
 *  copy of the rule (`moveFeedback`) only when the API can't answer (owner decision, 28 Nov 2026). */
export async function submitMoveRatings(params: {
  moves: ReadonlyArray<WorkoutPlayerMove>;
  ratings: Record<string, Rating>;
  answers?: UserAnswers | null;
  level?: Level;
  localDate?: string;
  fetchImpl?: typeof fetch;
}): Promise<ProgressionState> {
  const { moves, ratings, answers, level = 'g', localDate, fetchImpl = fetch } = params;
  const saved = await getData<ProgressionState>(PROGRESSION_STATE_KEY).catch(() => null);
  const clientId = await getClientId().catch(() => null);
  let current: ProgressionState = saved && saved.level ? saved : initialState(level, 1);

  for (const move of moves) {
    const rating = ratings[move.id];
    if (!rating) continue;
    const doseForFeedback = move.rawDose || normalizeToCanonicalDose(move);
    if (!doseForFeedback) continue;

    const fromApi = answers
      ? await postMoveFeedback(fetchImpl, { answers, state: current, exercise_id: move.id, rating, local_date: localDate, client_id: clientId })
      : null;
    if (fromApi) {
      current = fromApi;
      continue;
    }
    const updated = moveFeedback(current, move.id, rating, doseForFeedback);
    if (updated.status === 'ok') {
      current = updated.state;
    }
  }

  await saveData(PROGRESSION_STATE_KEY, current).catch(() => {});
  return current;
}

async function postMoveFeedback(fetchImpl: typeof fetch, body: Record<string, unknown>): Promise<ProgressionState | null> {
  try {
    const response = await fetchImpl(`${API_BASE_URL}/v1/progression/move-feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data && data.status === 'ok' && data.state && data.state.level ? (data.state as ProgressionState) : null;
  } catch {
    return null;
  }
}

function normalizeToCanonicalDose(move: WorkoutPlayerMove): string | null {
  if (move.secondsPerSet !== null) {
    return `${move.totalSets}x${move.secondsPerSet}s`;
  }
  const repNum = move.repsLabel?.match(/^(\d+)/)?.[1];
  if (repNum) {
    return `${move.totalSets}x${repNum}`;
  }
  return null;
}