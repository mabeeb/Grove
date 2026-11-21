/** Daily check-in evaluator for Workout App 1.0 (TypeScript port of daily_adjustments.py).
 *  Identifies which planned items need a reviewed replacement or fallback.
 */

import { Exercise } from './libraryTools';
export type { Exercise } from './libraryTools';

export const BODY_AREAS = new Set([
  'neck', 'shoulders', 'upper_back', 'lower_back', 'chest', 'arms_elbows',
  'wrists', 'core', 'hips', 'glutes', 'thighs', 'knees', 'calves_shins', 'ankles_feet',
]);

export const BODIES = new Set(['fine', 'sore_muscles', 'pain', 'unwell', 'something_else_feels_wrong']);
export const SEVERITIES = new Set(['mild', 'moderate', 'strong']);

export interface CheckIn {
  skipped?: boolean;
  body: 'fine' | 'sore_muscles' | 'pain' | 'unwell' | 'something_else_feels_wrong';
  energy?: 1 | 2 | 3 | 4 | 5;
  go_lighter_selected?: boolean;
  areas?: string[];
  severity?: 'mild' | 'moderate' | 'strong';
  pain_duration_days?: number;
  pain_worsening?: boolean;
  during_workout?: boolean;
}

export interface PlanItem {
  id: string;
  dose: string;
}

export interface DailyAction {
  item_id: string;
  action: 'keep_as_planned' | 'replace_or_drop' | 'half_sets_once';
  affected_areas?: string[];
  replacement_requirements?: string[];
  if_no_safe_replacement?: string;
  returning_areas?: string[];
  additional_adjustment?: string;
}

export interface DailyAdjustmentResult {
  status: 'adjustment_required' | 'unchanged' | 'safety_stop' | 'rest_recommended' | 'content_not_approved' | 'invalid_input' | 'invalid_plan' | 'invalid_exercise_tags';
  plan_ready_for_display: boolean;
  actions: DailyAction[];
  offer_go_lighter: boolean;
  go_lighter_selected: boolean;
  pain_follow_up_needed: boolean;
  professional_advice: string | null;
  goal_area_note: string | null;
  carry_forward_areas: string[];
  development_only: boolean;
  limitations: string[];
  error?: string;
  message?: string;
  seek_medical_help?: boolean;
  user_confirmation_required?: boolean;
  planned_workout_failed?: boolean;
  blocked_exercise_ids?: string[];
  exercise_id?: string;
}

// ============================================================
// Helpers
// ============================================================

function loads(exercise: Exercise): [Set<string>, Record<string, 'light' | 'medium' | 'heavy'>] {
  const primary = new Set(exercise.primary || []);
  const secondary = exercise.secondary || {};
  for (const area of [...primary, ...Object.keys(secondary)]) {
    if (!BODY_AREAS.has(area)) {
      throw new Error(`exercise contains an unknown body-area tag: ${area}`);
    }
  }
  return [primary, secondary];
}

function affected(
  primary: Set<string>,
  secondary: Record<string, 'light' | 'medium' | 'heavy'>,
  areas: Set<string>,
  body: string,
  severity: string | undefined
): string[] {
  if (body === 'pain' || severity === 'strong') {
    return [...areas].filter(a => primary.has(a) || secondary[a]).sort();
  }
  if (severity === 'mild') {
    return [...areas].filter(a => primary.has(a)).sort();
  }
  // Moderate: primary + heavy helpers
  const heavyHelpers = new Set(
    Object.entries(secondary)
      .filter(([, w]) => w !== 'light' && w !== 'medium')
      .map(([a]) => a)
  );
  return [...areas].filter(a => primary.has(a) || heavyHelpers.has(a)).sort();
}

function validateCheckIn(checkin: CheckIn): string | null {
  if (typeof checkin !== 'object' || checkin === null) return 'check-in must be an object';
  if (typeof checkin.skipped !== 'boolean') return 'skipped must be a boolean';
  if (checkin.skipped) return null;

  if (!BODIES.has(checkin.body)) return 'body must be one of the supported check-in choices';

  const energy = checkin.energy;
  const isStopOrRest = checkin.body === 'something_else_feels_wrong' || checkin.body === 'unwell';
  const isMidWorkout = checkin.during_workout === true;

  if (!(isStopOrRest || isMidWorkout)) {
    // Energy required for normal check-ins
    if (energy === undefined || !Number.isInteger(energy) || energy < 1 || energy > 5) {
      return 'energy must be an integer from 1 to 5';
    }
  } else if (energy !== undefined && (!Number.isInteger(energy) || energy < 1 || energy > 5)) {
    // Energy optional for stop/rest/midworkout, but if provided must be valid
    return 'energy must be an integer from 1 to 5';
  }

  if (typeof checkin.go_lighter_selected !== 'boolean') {
    return 'go_lighter_selected must be a boolean';
  }
  if (checkin.go_lighter_selected && (energy === undefined || energy > 2)) {
    return 'go_lighter can only be selected when energy is 1 or 2';
  }

  const areas = checkin.areas || [];
  if (!Array.isArray(areas) || areas.some(a => !BODY_AREAS.has(a)) || new Set(areas).size !== areas.length) {
    return 'areas must be a unique list of supported body-area IDs';
  }
  if ((checkin.body === 'pain' || checkin.body === 'sore_muscles') && areas.length === 0) {
    return 'pain or soreness requires at least one body area';
  }
  if (checkin.body === 'sore_muscles' && !SEVERITIES.has(checkin.severity || '')) {
    return 'sore muscles requires mild, moderate, or strong severity';
  }
  if (checkin.body !== 'sore_muscles' && checkin.severity !== undefined) {
    return 'severity is only valid for sore muscles';
  }
  if (checkin.body === 'pain') {
    if (checkin.pain_duration_days !== undefined && (typeof checkin.pain_duration_days !== 'number' || checkin.pain_duration_days < 0)) {
      return 'pain_duration_days must be a non-negative number or null';
    }
    if (checkin.pain_worsening !== undefined && typeof checkin.pain_worsening !== 'boolean') {
      return 'pain_worsening must be a boolean or null';
    }
  }
  if (typeof checkin.during_workout !== 'boolean') return 'during_workout must be a boolean';
  if (checkin.during_workout && checkin.body !== 'pain') return 'during_workout events must be recorded as pain';

  return null;
}

function itemsForPlan(planItems: PlanItem[], library: Record<string, Exercise>): [PlanItem, Exercise][] {
  const result: [PlanItem, Exercise][] = [];
  for (const item of planItems) {
    if (!item.id || !library[item.id]) {
      throw new Error(`exercise id not found: ${item.id}`);
    }
    result.push([item, library[item.id]]);
  }
  return result;
}

// ============================================================
// Main evaluator
// ============================================================

export function evaluate(
  checkin: CheckIn,
  planItems: PlanItem[],
  library: Record<string, Exercise>,
  options: { returning_areas?: string[]; goal_areas?: string[]; require_approved?: boolean } = {}
): DailyAdjustmentResult {
  const { returning_areas = [], goal_areas = [], require_approved = true } = options;

  if (typeof checkin !== 'object' || checkin === null) {
    return { status: 'invalid_input', error: 'check-in must be an object', plan_ready_for_display: false, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] };
  }
  if (typeof require_approved !== 'boolean') {
    return { status: 'invalid_input', error: 'require_approved must be a boolean', plan_ready_for_display: false, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] };
  }

  // Safety stop - strongest response
  if (checkin.body === 'something_else_feels_wrong') {
    return {
      status: 'safety_stop',
      plan_ready_for_display: false,
      seek_medical_help: true,
      actions: [],
      offer_go_lighter: false,
      go_lighter_selected: false,
      pain_follow_up_needed: false,
      professional_advice: null,
      goal_area_note: null,
      carry_forward_areas: [],
      development_only: false,
      limitations: [],
    };
  }
  if (checkin.body === 'unwell') {
    return {
      status: 'rest_recommended',
      plan_ready_for_display: false,
      user_confirmation_required: true,
      planned_workout_failed: false,
      actions: [],
      offer_go_lighter: false,
      go_lighter_selected: false,
      pain_follow_up_needed: false,
      professional_advice: null,
      goal_area_note: null,
      carry_forward_areas: [],
      development_only: false,
      limitations: [],
    };
  }

  const err = validateCheckIn(checkin);
  if (err) {
    return { status: 'invalid_input', error: err, plan_ready_for_display: false, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] };
  }

  let resolved: [PlanItem, Exercise][];
  try {
    resolved = itemsForPlan(planItems, library);
  } catch (e) {
    return { status: 'invalid_plan', error: (e as Error).message, plan_ready_for_display: false, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] };
  }

  const blocked = resolved
    .filter(([, ex]) => ex.review !== 'approved')
    .map(([, ex]) => ex.id)
    .sort();

  if (checkin.skipped) {
    if (require_approved && blocked.length > 0) {
      return {
        status: 'content_not_approved',
        plan_ready_for_display: false,
        blocked_exercise_ids: blocked,
        message: 'Personalized workout content is unavailable until every exercise is professionally reviewed and approved.',
        actions: [],
        offer_go_lighter: false,
        go_lighter_selected: false,
        pain_follow_up_needed: false,
        professional_advice: null,
        goal_area_note: null,
        carry_forward_areas: [],
        development_only: false,
        limitations: [],
      };
    }
    return {
      status: 'unchanged',
      plan_ready_for_display: true,
      actions: resolved.map(([item]) => ({ item_id: item.id, action: 'keep_as_planned' as const })),
      offer_go_lighter: false,
      go_lighter_selected: false,
      pain_follow_up_needed: false,
      professional_advice: null,
      goal_area_note: null,
      carry_forward_areas: [],
      development_only: blocked.length > 0,
      limitations: [],
    };
  }

  if (require_approved && blocked.length > 0) {
    return {
      status: 'content_not_approved',
      plan_ready_for_display: false,
      blocked_exercise_ids: blocked,
      message: 'Personalized workout content is unavailable until every exercise is professionally reviewed and approved.',
      actions: [],
      offer_go_lighter: false,
      go_lighter_selected: false,
      pain_follow_up_needed: false,
      professional_advice: null,
      goal_area_note: null,
      carry_forward_areas: [],
      development_only: false,
      limitations: [],
    };
  }

  const developmentOnly = !require_approved || blocked.length > 0;
  const body = checkin.body;
  const activeAreas = new Set(body === 'pain' || body === 'sore_muscles' ? checkin.areas || [] : []);
  const severity = body === 'sore_muscles' ? checkin.severity : undefined;
  const returning = new Set(returning_areas);
  const goals = new Set(goal_areas);

  for (const a of [...returning, ...goals]) {
    if (!BODY_AREAS.has(a)) {
      return { status: 'invalid_input', error: 'returning_areas and goal_areas must use supported body-area IDs', plan_ready_for_display: false, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] };
    }
  }

  const actions: DailyAction[] = [];
  for (const [item, exercise] of resolved) {
    let primary: Set<string>, secondary: Record<string, 'light' | 'medium' | 'heavy'>;
    try {
      [primary, secondary] = loads(exercise);
    } catch (e) {
      return { status: 'invalid_exercise_tags', exercise_id: exercise.id, error: (e as Error).message, plan_ready_for_display: false, actions: [], offer_go_lighter: false, go_lighter_selected: false, pain_follow_up_needed: false, professional_advice: null, goal_area_note: null, carry_forward_areas: [], development_only: false, limitations: [] };
    }

    const aff = activeAreas.size > 0 ? affected(primary, secondary, activeAreas, body, severity) : [];

    if (aff.length > 0) {
      actions.push({
        item_id: item.id,
        action: 'replace_or_drop',
        affected_areas: aff,
        replacement_requirements: ['review=approved', 'passes_all_safety_and_user_filters'],
        if_no_safe_replacement: 'shorten_session_or_recommend_rest',
      });
    } else {
      const returningLoad = [...returning].filter(a => primary.has(a) || secondary[a]).sort();
      let action: DailyAction;
      if (returningLoad.length > 0) {
        action = { item_id: item.id, action: 'half_sets_once', returning_areas: returningLoad };
      } else {
        action = { item_id: item.id, action: 'keep_as_planned' };
      }
      if ((checkin.energy === 1 || checkin.energy === 2) && checkin.go_lighter_selected) {
        action.additional_adjustment = 'apply_configured_reviewed_go_lighter_rule';
      }
      actions.push(action);
    }
  }

  let advice: string | null = null;
  let followUp = false;
  if (body === 'pain') {
    const duration = checkin.pain_duration_days;
    const worsening = checkin.pain_worsening;
    if (worsening === true || (duration !== undefined && duration >= 7)) {
      advice = 'Advise seeing a doctor or physiotherapist; this advice alone does not force rest or change future workouts.';
    } else if (worsening === undefined || duration === undefined) {
      followUp = true;
    }
  }

  let note: string | null = null;
  if (body === 'sore_muscles' && [...goals].some(g => activeAreas.has(g))) {
    note = 'Work for the sore goal area returns when soreness fades.';
  }

  const needsReplacement = actions.some(a => a.action !== 'keep_as_planned');
  const hasAdditionalAdjustment = actions.some(a => a.additional_adjustment);

  return {
    status: needsReplacement ? 'adjustment_required' : 'unchanged',
    plan_ready_for_display: !needsReplacement && !hasAdditionalAdjustment,
    actions,
    offer_go_lighter: checkin.energy === 1 || checkin.energy === 2,
    go_lighter_selected: checkin.go_lighter_selected === true,
    pain_follow_up_needed: followUp,
    professional_advice: advice,
    goal_area_note: note,
    carry_forward_areas: checkin.during_workout ? [...activeAreas].sort() : [],
    development_only: developmentOnly,
    limitations: ['No substitute is selected here; the host app must supply a reviewed, fully filtered option or shorten/rest.'],
  };
}

// ============================================================
// Replacement picker
// ============================================================

export interface ReplacementCandidate {
  id: string;
  review: string;
  passes_all_filters: boolean;
}

export interface ReplacementResult {
  status: 'replacement' | 'no_safe_replacement' | 'invalid_input';
  exercise_id?: string;
  fallback?: string;
  error?: string;
}

export function chooseSafeReplacement(
  candidates: ReplacementCandidate[],
  excludedId?: string
): ReplacementResult {
  if (!Array.isArray(candidates)) {
    return { status: 'invalid_input', error: 'candidates must be a list' };
  }
  for (const candidate of candidates) {
    if (typeof candidate !== 'object' || candidate === null) continue;
    const cid = candidate.id;
    if (typeof cid === 'string' && cid !== excludedId && candidate.review === 'approved' && candidate.passes_all_filters === true) {
      return { status: 'replacement', exercise_id: cid };
    }
  }
  return { status: 'no_safe_replacement', fallback: 'shorten_session_or_recommend_rest' };
}