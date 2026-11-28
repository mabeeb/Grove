import {
  API_BASE_URL,
  CheckIn,
  DailyAdjustmentResult,
  DailyPlanItem,
  evaluate,
  FormattedScheduleDay,
  PlanResult,
  UserAnswers,
  UserProfile,
  buildVerifiedUserProfile,
  localIsoDate,
} from './planEngine';
import { Exercise } from '../data/exercisesData';
import { Exercise as LibraryExercise, modeFor, validateExercise } from './libraryTools';
import { LEVELS, THEME_GROUPS, doseText } from './templateTools';
import { applyOverrideToSchedule, TodayOverride } from './todaySession';

/** Today's check-in: asks the API first (POST /v1/checkin/evaluate, the Python rules) and uses the
 *  phone's copy (`evaluate` in dailyAdjustments.ts) only when the API can't answer, so the check-in
 *  and its safety stops still work offline (owner decision, 28 Nov 2026). The copy is kept matching
 *  the Python rules by `utils/__tests__/parity.test.ts`. */
export async function evaluateCheckIn(params: {
  checkin: CheckIn;
  planItems: DailyPlanItem[];
  library: Record<string, LibraryExercise>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{ result: DailyAdjustmentResult; source: 'api' | 'phone' }> {
  const { checkin, planItems, library, fetchImpl = fetch, timeoutMs = 5000 } = params;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const response = await fetchImpl(`${API_BASE_URL}/v1/checkin/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkin, plan_items: planItems }),
      signal: controller?.signal,
    });
    if (response.ok) {
      const data = await response.json();
      if (data && typeof data.status === 'string') {
        return { result: data as DailyAdjustmentResult, source: 'api' };
      }
    }
  } catch {
    // Offline, timed out or the server failed: use the phone's copy below.
  } finally {
    if (timer) clearTimeout(timer);
  }
  return { result: evaluate(checkin, planItems, library, { require_approved: true }), source: 'phone' };
}

export type BodyChoice = 'fine' | 'sore' | 'pain' | 'unwell';
export type EnergyChoice = 1 | 2 | 3 | 4 | 5;
export type SoreSeverity = 'mild' | 'moderate' | 'strong';

export interface EvaluatedCheckinWorkout {
  date: string;
  weekday: string;
  sessionTitle: string;
  sessionMinutes: number;
  goLighter: boolean;
  droppedIds: string[];
  droppedNames: string[];
  replacedItems: Array<{ fromId: string; fromName: string; toId: string; toName: string }>;
  halfSetsItemIds: string[];
  items: Array<{
    id: string;
    name: string;
    dose: string;
    dose_text: string;
    cautions: string[];
  }>;
  advice: string | null;
  goalAreaNote: string | null;
  todayNotes?: string[];
  splitPart?: 1 | 2;
}

export type SafeReplacementSelection =
  | {
      status: 'replacement';
      exercise_id: string;
      name: string;
      dose: string;
      dose_text: string;
      cautions: string[];
      supported: boolean;
    }
  | { status: 'drop'; reason: string }
  | { status: 'rest' | 'blocked'; reason: string };

export interface AdjustmentModalSummary {
  replacements: Array<{ fromId: string; fromName: string; toId: string; toName: string }>;
  dropped: string[];
  goLighter: boolean;
  guidance: string | null;
  goalAreaNote: string | null;
  canContinue: boolean;
}

const DIFFICULTY_ORDER: Record<string, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

const REPS_RE = /^(\d+)x(\d+|AMRAP)$/;
const TIMED_RE = /^(\d+)x(\d+)s$/;
const MINS_RE = /^(\d+)min$/;
const AMRAP_REPS_BY_LEVEL: Record<'g' | 'm' | 'c', number> = { g: 8, m: 12, c: 15 };

function isDoseValidForExercise(ex: LibraryExercise, dose: string): boolean {
  if (ex.category === 'cardio' || ex.format === 'intervals') {
    return MINS_RE.test(dose);
  }
  if (ex.format === 'reps' || ex.format === 'per_side_reps') {
    return REPS_RE.test(dose);
  }
  if (ex.format === 'timed' || ex.format === 'per_side_timed') {
    return TIMED_RE.test(dose);
  }
  return false;
}

function resolveCompatibleDose(
  originalEx: Partial<LibraryExercise>,
  originalDose: string,
  candidateEx: LibraryExercise,
  level: 'g' | 'm' | 'c',
  age?: number
): string | null {
  if (!originalDose || typeof originalDose !== 'string') return null;

  if (originalEx.category === 'balance' || candidateEx.category === 'balance') {
    if (originalEx.category && originalEx.category !== candidateEx.category) return null;
  }

  let candidateDose: string | null = null;

  if (isDoseValidForExercise(candidateEx, originalDose)) {
    candidateDose = originalDose;
  } else if (MINS_RE.test(originalDose)) {
    if (candidateEx.category === 'cardio' || candidateEx.format === 'intervals') {
      candidateDose = originalDose;
    } else {
      return null;
    }
  } else {
    if (
      candidateEx.category === 'cardio' &&
      !['reps', 'per_side_reps', 'timed', 'per_side_timed'].includes(candidateEx.format)
    ) {
      return null;
    }
    const rawSets = parseInt(originalDose.split('x')[0], 10);
    if (!Number.isInteger(rawSets) || rawSets < 1) return null;
    const adjustedSets = level === 'g' && rawSets > 3 ? 3 : rawSets;

    if (candidateEx.format === 'reps' || candidateEx.format === 'per_side_reps') {
      if (REPS_RE.test(originalDose)) {
        let reps = originalDose.match(REPS_RE)![2];
        if (level === 'g') {
          if (reps === 'AMRAP') reps = '8';
          else if (parseInt(reps, 10) > 12) reps = '12';
        }
        candidateDose = `${adjustedSets}x${reps}`;
      } else if (TIMED_RE.test(originalDose)) {
        const defaultReps = { g: '8', m: '10', c: '12' }[level];
        candidateDose = `${adjustedSets}x${defaultReps}`;
      }
    } else if (candidateEx.format === 'timed' || candidateEx.format === 'per_side_timed') {
      if (TIMED_RE.test(originalDose)) {
        let secs = parseInt(originalDose.match(TIMED_RE)![2], 10);
        if (level === 'g' && secs > 30) secs = 30;
        candidateDose = `${adjustedSets}x${secs}s`;
      } else if (REPS_RE.test(originalDose)) {
        const defaultSecs = { g: '20s', m: '30s', c: '30s' }[level];
        candidateDose = `${adjustedSets}x${defaultSecs}`;
      }
    }
  }

  if (!candidateDose) return null;

  // Teen safety rule: replace AMRAP with fixed level-capped reps
  if (typeof age === 'number' && age < 18 && REPS_RE.test(candidateDose) && candidateDose.includes('AMRAP')) {
    candidateDose = candidateDose.replace('AMRAP', String(AMRAP_REPS_BY_LEVEL[level]));
  }

  return isDoseValidForExercise(candidateEx, candidateDose) ? candidateDose : null;
}

export function selectSafeReplacement(params: {
  affectedExerciseId: string;
  affectedExercise?: Partial<LibraryExercise> | Exercise | null;
  originalDose?: string;
  affectedAreas: string[];
  checkinBody?: CheckIn['body'];
  severity?: SoreSeverity;
  library: Record<string, LibraryExercise>;
  sessionExerciseIds: Iterable<string>;
  answers?: UserAnswers | null;
  profile?: UserProfile | null;
  level?: 'g' | 'm' | 'c';
  sessionTheme?: string;
  today?: Date;
}): SafeReplacementSelection {
  const {
    affectedExerciseId,
    affectedAreas,
    checkinBody = 'pain',
    severity,
    library,
    sessionExerciseIds,
    answers,
    profile: explicitProfile,
    level: requestedLevel,
    sessionTheme,
    today = new Date(),
  } = params;

  if (checkinBody === 'unwell') {
    return { status: 'rest', reason: 'Rest is recommended when you feel unwell.' };
  }
  if (checkinBody === 'something_else_feels_wrong') {
    return { status: 'blocked', reason: 'Stop exercising and seek medical advice.' };
  }

  if (!library || typeof library !== 'object' || Object.keys(library).length === 0) {
    return {
      status: 'blocked',
      reason: 'Approved exercise library is unavailable to verify a safe replacement.',
    };
  }

  let verifiedProfile: UserProfile;
  let age: number | undefined;
  let effectiveLevel: 'g' | 'm' | 'c' = requestedLevel || 'g';

  if (answers) {
    const vp = buildVerifiedUserProfile(answers, today);
    if (!vp.ok) {
      return { status: vp.status, reason: vp.reason };
    }
    verifiedProfile = vp.profile;
    age = vp.age;
    if (requestedLevel) {
      effectiveLevel =
        LEVELS.indexOf(requestedLevel) < LEVELS.indexOf(vp.derivedLevel)
          ? requestedLevel
          : vp.derivedLevel;
    } else {
      effectiveLevel = vp.derivedLevel;
    }
    if (age >= 65 && effectiveLevel === 'c') {
      effectiveLevel = 'm';
    }
  } else if (explicitProfile && typeof explicitProfile === 'object') {
    if (explicitProfile.pregnant && explicitProfile.pregnant_after_t1 === undefined) {
      return {
        status: 'blocked',
        reason: 'Pregnancy trimester and clearance details are required to verify safe replacements.',
      };
    }
    verifiedProfile = explicitProfile;
    if (verifiedProfile.age65 && effectiveLevel === 'c') {
      effectiveLevel = 'm';
    }
  } else {
    return {
      status: 'blocked',
      reason: 'User safety profile is unavailable; cannot verify safe exercise replacements.',
    };
  }

  const affectedEx = (params.affectedExercise || library[affectedExerciseId]) as Partial<LibraryExercise> | undefined;
  if (!affectedEx || !affectedEx.category) {
    return {
      status: 'drop',
      reason: 'Affected exercise metadata is incomplete; dropping instead of guessing a replacement.',
    };
  }

  const mergedAvoid: Record<string, 'pain' | 'moderate' | 'strong'> = {
    ...(verifiedProfile.avoid || {}),
  };
  const avoidLevel: 'pain' | 'moderate' =
    checkinBody === 'pain' || severity === 'strong' ? 'pain' : 'moderate';
  for (const area of affectedAreas || []) {
    if (mergedAvoid[area] !== 'pain') {
      mergedAvoid[area] = avoidLevel;
    }
  }

  const isAge65Plus = Boolean(verifiedProfile.age65 || (age !== undefined && age >= 65));
  const evaluationProfile: UserProfile = {
    ...verifiedProfile,
    age65: isAge65Plus,
    no_floor: isAge65Plus ? true : Boolean(verifiedProfile.no_floor),
    avoid: mergedAvoid,
  };

  const sessionSet = new Set(sessionExerciseIds);
  sessionSet.add(affectedExerciseId);

  const origDiffRank =
    affectedEx.difficulty && affectedEx.difficulty in DIFFICULTY_ORDER
      ? DIFFICULTY_ORDER[affectedEx.difficulty]
      : 0;
  const origRoles = Array.isArray(affectedEx.roles) && affectedEx.roles.length > 0 ? affectedEx.roles : ['main'];
  const origPrimary = new Set(affectedEx.primary || []);
  const themeGroups = sessionTheme ? THEME_GROUPS[sessionTheme] : undefined;
  const originalDose = params.originalDose || '3x10';

  const scoredCandidates: Array<{
    score: number;
    candidate: LibraryExercise;
    dose: string;
    dose_text: string;
    mode: 'as written' | 'supported';
  }> = [];

  for (const candidate of Object.values(library)) {
    if (!candidate || typeof candidate.id !== 'string') continue;
    if (sessionSet.has(candidate.id)) continue;

    if (candidate.review !== 'approved') continue;
    if (validateExercise(candidate).length > 0) continue;

    if (candidate.category !== affectedEx.category) continue;
    if (origRoles.includes('main') && !candidate.roles.includes('main')) continue;
    if (!candidate.roles.some((r) => origRoles.includes(r))) continue;

    const allowedMode = modeFor(candidate, evaluationProfile);
    if (!allowedMode) continue;

    const candDiffRank = DIFFICULTY_ORDER[candidate.difficulty] ?? 99;
    if (candDiffRank > origDiffRank) continue;
    if (effectiveLevel === 'g' && candidate.difficulty !== 'beginner') continue;
    if ((evaluationProfile.age65 || (age !== undefined && age >= 65)) && candidate.difficulty === 'advanced') {
      continue;
    }
    if (
      candidate.family &&
      affectedEx.family &&
      candidate.family === affectedEx.family &&
      (candidate.rank ?? 0) > (affectedEx.rank ?? 0)
    ) {
      continue;
    }

    const sharedPrimary = candidate.primary.filter((p) => origPrimary.has(p)).length;
    const sameGroup = Boolean(affectedEx.group && candidate.group === affectedEx.group);
    const fitsTheme = themeGroups ? themeGroups.has(candidate.group) : false;
    if (!sameGroup && sharedPrimary === 0 && !fitsTheme) continue;

    const compatibleDose = resolveCompatibleDose(affectedEx, originalDose, candidate, effectiveLevel, age);
    if (!compatibleDose) continue;
    const formattedDoseText = doseText(candidate, compatibleDose);
    if (!formattedDoseText) continue;

    const sameFamily = Boolean(candidate.family && affectedEx.family && candidate.family === affectedEx.family);
    const score =
      (sameGroup ? 4 : 0) +
      (fitsTheme ? 1 : 0) +
      3 * sharedPrimary +
      (sameFamily ? 2 : 0) +
      (candidate.difficulty === affectedEx.difficulty ? 1 : 0) +
      (allowedMode === 'as written' ? 0.5 : 0);

    scoredCandidates.push({
      score,
      candidate,
      dose: compatibleDose,
      dose_text: formattedDoseText,
      mode: allowedMode,
    });
  }

  if (scoredCandidates.length === 0) {
    return {
      status: 'drop',
      reason: `No safe, profile-compatible replacement was found for ${affectedEx.name || affectedExerciseId}.`,
    };
  }

  scoredCandidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.candidate.id.localeCompare(b.candidate.id);
  });

  const best = scoredCandidates[0];
  return {
    status: 'replacement',
    exercise_id: best.candidate.id,
    name: best.candidate.name,
    dose: best.dose,
    dose_text: best.dose_text,
    cautions: best.candidate.cautions || [],
    supported: best.mode === 'supported',
  };
}

export function normalizeCheckInInput(params: {
  energy: EnergyChoice;
  bodyChoice: BodyChoice;
  areas: string[];
  severity: SoreSeverity;
  goLighterSelected: boolean;
}): { ok: true; checkin: CheckIn } | { ok: false; error: string } {
  const { energy, bodyChoice, areas, severity, goLighterSelected } = params;
  const effectiveGoLighter = goLighterSelected && energy <= 2;

  if (bodyChoice === 'unwell') {
    return {
      ok: true,
      checkin: {
        skipped: false,
        body: 'unwell',
        energy,
        go_lighter_selected: false,
        areas: [],
        during_workout: false,
      },
    };
  }

  if (bodyChoice === 'pain') {
    if (areas.length === 0) {
      return { ok: false, error: 'Please select at least one body area where you feel pain.' };
    }
    return {
      ok: true,
      checkin: {
        skipped: false,
        body: 'pain',
        energy,
        go_lighter_selected: effectiveGoLighter,
        areas,
        during_workout: false,
      },
    };
  }

  if (bodyChoice === 'sore') {
    if (areas.length === 0) {
      return { ok: false, error: 'Please select at least one sore muscle area.' };
    }
    return {
      ok: true,
      checkin: {
        skipped: false,
        body: 'sore_muscles',
        energy,
        go_lighter_selected: effectiveGoLighter,
        areas,
        severity,
        during_workout: false,
      },
    };
  }

  return {
    ok: true,
    checkin: {
      skipped: false,
      body: 'fine',
      energy,
      go_lighter_selected: effectiveGoLighter,
      areas: [],
      during_workout: false,
    },
  };
}

export function applyEvaluationToSession(params: {
  session: FormattedScheduleDay;
  weekday: string;
  result: DailyAdjustmentResult;
  checkin: CheckIn;
  byId: Map<string, Exercise>;
  fullLibrary?: Record<string, LibraryExercise>;
  answers?: UserAnswers | null;
  profile?: UserProfile | null;
  level?: 'g' | 'm' | 'c';
  sessionTheme?: string;
  today?: Date;
  todayNotes?: string[];
  splitPart?: 1 | 2;
}): {
  ok: boolean;
  blockReason?: string;
  workoutPayload: EvaluatedCheckinWorkout;
} {
  const {
    session,
    weekday,
    result,
    checkin,
    byId,
    fullLibrary,
    answers,
    profile,
    level,
    sessionTheme,
    today = new Date(),
    todayNotes,
    splitPart,
  } = params;

  const actionById = new Map(result.actions.map((a) => [a.item_id, a]));

  const approvedLib: Record<string, LibraryExercise> = {};
  if (fullLibrary) {
    for (const [id, ex] of Object.entries(fullLibrary)) {
      if (ex && ex.review === 'approved') {
        approvedLib[id] = ex;
      }
    }
  }
  for (const [id, ex] of byId.entries()) {
    if (ex && ex.review === 'approved' && !approvedLib[id]) {
      approvedLib[id] = ex as unknown as LibraryExercise;
    }
  }

  const usedSessionIds = new Set<string>(session.items.map((i) => i.id));
  const droppedIds: string[] = [];
  const droppedNames: string[] = [];
  const replacedItems: Array<{ fromId: string; fromName: string; toId: string; toName: string }> = [];
  const halfSetsItemIds: string[] = [];
  const nextItems: EvaluatedCheckinWorkout['items'] = [];
  let hardBlockReason: string | undefined;

  for (const item of session.items) {
    const act = actionById.get(item.id);
    if (!act || act.action === 'keep_as_planned') {
      nextItems.push({
        id: item.id,
        name: item.name,
        dose: item.dose,
        dose_text: item.dose_text,
        cautions: item.cautions || [],
      });
      continue;
    }

    if (act.action === 'half_sets_once') {
      halfSetsItemIds.push(item.id);
      nextItems.push({
        id: item.id,
        name: item.name,
        dose: item.dose,
        dose_text: item.dose_text,
        cautions: item.cautions || [],
      });
      continue;
    }

    const affectedEx = approvedLib[item.id] || byId.get(item.id);
    const affectedAreas =
      act.affected_areas && act.affected_areas.length > 0
        ? act.affected_areas
        : checkin.areas || [];

    const replacementPick = selectSafeReplacement({
      affectedExerciseId: item.id,
      affectedExercise: affectedEx,
      originalDose: item.dose,
      affectedAreas,
      checkinBody: checkin.body,
      severity: checkin.severity,
      library: approvedLib,
      sessionExerciseIds: usedSessionIds,
      answers,
      profile,
      level,
      sessionTheme,
      today,
    });

    if (replacementPick.status === 'blocked' || replacementPick.status === 'rest') {
      hardBlockReason = replacementPick.reason;
      break;
    }

    if (replacementPick.status === 'replacement' && !usedSessionIds.has(replacementPick.exercise_id)) {
      usedSessionIds.add(replacementPick.exercise_id);
      const origName = affectedEx?.name || item.name;
      replacedItems.push({
        fromId: item.id,
        fromName: origName,
        toId: replacementPick.exercise_id,
        toName: replacementPick.name,
      });
      nextItems.push({
        id: replacementPick.exercise_id,
        name: replacementPick.name,
        dose: replacementPick.dose,
        dose_text: replacementPick.dose_text,
        cautions: replacementPick.cautions,
      });
      continue;
    }

    droppedIds.push(item.id);
    droppedNames.push(affectedEx?.name || item.name);
  }

  const goLighter = Boolean(result.go_lighter_selected && checkin.go_lighter_selected);
  const workoutPayload: EvaluatedCheckinWorkout = {
    date: localIsoDate(today),
    weekday,
    sessionTitle: `${weekday}: ${session.name}`,
    sessionMinutes: session.minutes || 20,
    goLighter,
    droppedIds,
    droppedNames,
    replacedItems,
    halfSetsItemIds,
    items: hardBlockReason ? [] : nextItems,
    advice: result.professional_advice || null,
    goalAreaNote: result.goal_area_note || null,
    todayNotes: todayNotes && todayNotes.length > 0 ? todayNotes : undefined,
    splitPart,
  };

  if (hardBlockReason) {
    return {
      ok: false,
      blockReason: hardBlockReason,
      workoutPayload,
    };
  }

  if (nextItems.length === 0) {
    return {
      ok: false,
      blockReason:
        result.professional_advice ||
        "No safe exercises remain for today's session after protecting your affected area. Consider resting or seeing a doctor/physiotherapist if pain persists.",
      workoutPayload,
    };
  }

  return { ok: true, workoutPayload };
}

export function buildAdjustmentModalSummary(
  result: DailyAdjustmentResult,
  prepared: { ok: boolean; blockReason?: string; workoutPayload: EvaluatedCheckinWorkout }
): AdjustmentModalSummary {
  const payload = prepared.workoutPayload;
  return {
    replacements: payload.replacedItems,
    dropped: payload.droppedNames,
    goLighter: payload.goLighter,
    guidance: result.professional_advice || prepared.blockReason || null,
    goalAreaNote: result.goal_area_note || null,
    canContinue: prepared.ok && payload.items.length > 0,
  };
}

export function resolveWorkoutScreenSession(params: {
  todayIso: string;
  todayWeekday: string;
  checkinSession: EvaluatedCheckinWorkout | null | undefined;
  cachedPlan: PlanResult | null | undefined;
  lastCheckin: any;
  library: Exercise[];
  todayOverride?: TodayOverride | null;
}): {
  restDay: boolean;
  sessionTitle: string;
  sessionMinutes: number;
  wentLighter: boolean;
  skippedNames: string[];
  replacedItems: Array<{ fromId: string; fromName: string; toId: string; toName: string }>;
  exercises: Array<{ id: string; name: string; dose: string; caution: string }>;
  todayNotes: string[];
  splitPart?: 1 | 2;
} {
  const { todayIso, todayWeekday, checkinSession, cachedPlan, lastCheckin, library, todayOverride } = params;

  if (
    checkinSession &&
    checkinSession.date === todayIso &&
    checkinSession.weekday === todayWeekday
  ) {
    return {
      restDay: false,
      sessionTitle: checkinSession.sessionTitle,
      sessionMinutes: checkinSession.sessionMinutes || 20,
      wentLighter: Boolean(checkinSession.goLighter),
      skippedNames: Array.isArray(checkinSession.droppedNames) ? checkinSession.droppedNames : [],
      replacedItems: Array.isArray(checkinSession.replacedItems) ? checkinSession.replacedItems : [],
      exercises: (Array.isArray(checkinSession.items) ? checkinSession.items : []).map((it) => {
        let doseDisplay = it.dose_text || it.dose || '';
        if (checkinSession.goLighter && doseDisplay) {
          doseDisplay = doseDisplay.replace(/^([2-9])\s*×/, '1 ×') + ' (lighter)';
        }
        return {
          id: it.id,
          name: it.name,
          dose: doseDisplay,
          caution: it.cautions?.[0] || '',
        };
      }),
      todayNotes: Array.isArray(checkinSession.todayNotes)
        ? checkinSession.todayNotes
        : Array.isArray(todayOverride?.result?.notes)
          ? todayOverride!.result.notes
          : [],
      splitPart: checkinSession.splitPart ?? (todayOverride?.split ? (todayOverride.selectedPart || 1) : undefined),
    };
  }

  const libMap = new Map<string, Exercise>(library.map((ex) => [ex.id, ex]));
  const alreadyEvaluatedToday =
    Boolean(lastCheckin?.evaluated_for_today) && lastCheckin?.date === todayIso;
  const painAreas: string[] =
    !alreadyEvaluatedToday && Array.isArray(lastCheckin?.pain_areas)
      ? lastCheckin.pain_areas
      : [];
  const lighter = Boolean(lastCheckin?.went_lighter);

  const baseSchedule: FormattedScheduleDay[] = cachedPlan?.schedule || cachedPlan?.raw?.formatted_schedule || [];
  const { schedule, todaySession } = applyOverrideToSchedule(baseSchedule, todayOverride, todayWeekday);

  if (schedule.length > 0 && !todaySession) {
    return {
      restDay: true,
      sessionTitle: "Today's Session",
      sessionMinutes: 20,
      wentLighter: lighter,
      skippedNames: [],
      replacedItems: [],
      exercises: [],
      todayNotes: [],
    };
  }

  if (!todaySession) {
    return {
      restDay: false,
      sessionTitle: "Today's Session",
      sessionMinutes: 20,
      wentLighter: lighter,
      skippedNames: [],
      replacedItems: [],
      exercises: [],
      todayNotes: [],
    };
  }

  const activeItems: Array<{ id: string; name: string; dose: string; caution: string }> = [];
  const skipped: string[] = [];

  for (const item of todaySession.items || []) {
    const meta = libMap.get(item.id);
    const loadedAreas = meta
      ? [...(meta.primary || []), ...Object.keys(meta.secondary || {})]
      : [];

    const hitsPain = painAreas.some((area) => loadedAreas.includes(area));
    if (hitsPain) {
      skipped.push(item.name);
      continue;
    }

    let doseDisplay = item.dose_text || '';
    if (lighter && doseDisplay) {
      doseDisplay = doseDisplay.replace(/^([2-9])\s*×/, '1 ×') + ' (lighter)';
    }

    activeItems.push({
      id: item.id,
      name: item.name,
      dose: doseDisplay,
      caution: item.cautions?.[0] || meta?.cautions?.[0] || '',
    });
  }

  return {
    restDay: false,
    sessionTitle: `${todaySession.weekday}: ${todaySession.name}`,
    sessionMinutes: todaySession.minutes || 20,
    wentLighter: lighter,
    skippedNames: skipped,
    replacedItems: [],
    exercises: activeItems,
    todayNotes: Array.isArray(todayOverride?.result?.notes) ? todayOverride!.result.notes : [],
    splitPart: todayOverride?.split ? (todayOverride.selectedPart || 1) : undefined,
  };
}
