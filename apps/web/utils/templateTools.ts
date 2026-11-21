/** Plan template tools for Workout App 1.0 (TypeScript port of template_tools.py).
 *  Handles template expansion, swaps, coverage, trimming, and plan building.
 */

import { Exercise, UserProfile, modeFor, label, COVERAGE_AREAS } from './libraryTools';
export type { Exercise, UserProfile } from './libraryTools';

// ============================================================
// Types
// ============================================================

export interface TemplateDose {
  g?: [string, string, string?];
  m?: [string, string, string?];
  c?: [string, string, string?];
}

export interface Slot {
  g?: [string, string, string?];
  m?: [string, string, string?];
  c?: [string, string, string?];
  notes?: { g?: string; m?: string; c?: string };
}

export interface Session {
  name: string;
  theme: 'push' | 'legs' | 'pull_core' | 'full';
  slots: Slot[];
  warmup?: string;
  cooldown?: string;
  short?: boolean;
  target_minutes?: [number, number];
}

export interface Design {
  id: string;
  family: 'standard' | '65+';
  days: number;
  schedule: string[];
  warmup: string;
  cooldown: string;
  other_days: string;
  sessions: Session[];
  base?: string;
}

export interface Timing {
  secs_per_rep: number;
  change_over: number;
  rest_between_sets: { g: number; m: number; c: number };
  amrap_reps: { g: number; m: number; c: number };
  circuit: { change_over: number; rest_between_rounds: number };
}

export interface TemplateData {
  version: string;
  updated: string;
  note: string;
  timing: Timing;
  session_minutes: { g: [number, number]; m: [number, number]; c: [number, number] };
  warmups: Record<string, [string, string][]>;
  cooldowns: Record<string, [string, string][]>;
  designs: Design[];
  exercises?: Exercise[];
}

export interface PlanItem {
  id: string;
  dose: string;
  option: string | null;
  note: string | null;
}

export interface PlanDay {
  name: string;
  theme: string;
  items: PlanItem[];
  warmup: string;
  cooldown: string;
  short: boolean;
  target: number | null;
  circuit?: boolean;
}

export interface PlanBlock {
  items: [string, string][];
}

export interface Plan {
  id: string;
  design: Design;
  level: 'g' | 'm' | 'c';
  level_name: string;
  days: PlanDay[];
  blocks: Record<string, PlanBlock>;
}

export interface EffectiveProfile extends UserProfile {
  age65: boolean;
  no_floor: boolean;
}

export interface CoverageReport {
  coverage: Record<string, number>;
  gaps: Set<string>;
  paused: Set<string>;
  library_gaps: Set<string>;
  limited: Record<string, { cause: string; injuries: string[]; needs?: string[][] }>;
  unresolved: Set<string>;
}

export interface ApplyProfileResult {
  plan: Plan;
  swaps: [string, string, string][];
  dropped: [string, string][];
  added: [string, string][];
}

export interface TrimLog {
  sets: number;
  cardio: number;
  dropped: string[];
  shorter: number;
  circuit: boolean;
  block_swaps: [string, string, string][];
  block_dropped: [string, string][];
}

export interface TrimResult {
  plan: Plan;
  log: TrimLog;
  fits: boolean;
  longest: number;
}

// ============================================================
// Constants
// ============================================================

export const LEVELS: ['g', 'm', 'c'] = ['g', 'm', 'c'];
export const LEVEL_NAMES: Record<'g' | 'm' | 'c', string> = { g: 'Gentle', m: 'Moderate', c: 'Challenging' };
export const DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const THEME_GROUPS: Record<string, Set<string>> = {
  push: new Set(['push', 'arms', 'core']),
  legs: new Set(['squat', 'lunge', 'hinge', 'calf', 'hips', 'core']),
  pull_core: new Set(['pull', 'back', 'arms', 'core', 'hinge']),
};

export const FOCUS_TAG_MAP: Record<string, Set<string>> = {
  arms: new Set(['arms_elbows']),
  chest: new Set(['chest']),
  core: new Set(['core']),
  glutes: new Set(['glutes']),
  legs: new Set(['thighs', 'hips', 'glutes', 'calves_shins']),
  upper_body: new Set(['chest', 'shoulders', 'upper_back', 'arms_elbows']),
  no_preference: new Set(),
};

export const GOAL_WEIGHTS: Record<number, number[]> = {
  1: [1.0],
  2: [0.6, 0.4],
};

export const FOCUSED_BASE_DAYS = 2;
export const MIN_STRENGTH_PER_SESSION = 3;

export const REPAIR_DOSE = {
  reps: { g: '2x8', m: '2x10', c: '3x10' },
  timed: { g: '2x20s', m: '2x30s', c: '3x30s' },
};

export const MINUTE_CHOICES = [10, 20, 30, 45];
export const CIRCUIT_AT_OR_BELOW = 10;

const REPS = /^(\d+)x(\d+|AMRAP)$/;
const TIMED = /^(\d+)x(\d+)s$/;
const MINS = /^(\d+)min$/;
const SECS = /^(\d+)s$/;

const DIFFICULTY_ORDER = { beginner: 0, intermediate: 1, advanced: 2 };

// ============================================================
// Helpers
// ============================================================

export function doseSets(dose: string): number | null {
  return MINS.test(dose) ? null : parseInt(dose.split('x')[0], 10);
}

export function withSets(dose: string, sets: number): string {
  return `${sets}x${dose.split('x', 1)[1]}`;
}

export function doseMins(dose: string): number | null {
  const m = MINS.exec(dose);
  return m ? parseInt(m[1], 10) : null;
}

export function doseText(exercise: Exercise, dose: string): string {
  const side = exercise.format.startsWith('per_side') ? ' each side' : '';
  if (MINS.test(dose)) {
    return `${dose.match(MINS)![1]} min`;
  }
  if (REPS.test(dose)) {
    const m = dose.match(REPS)!;
    return `${m[1]} × ${m[2] === 'AMRAP' ? 'max' : m[2]}${side}`;
  }
  const m = dose.match(TIMED)!;
  return `${m[1]} × ${m[2]} s${side}`;
}

function worked(exercise: Exercise): Set<string> {
  if (exercise.category !== 'strength') return new Set();
  const primary = new Set(exercise.primary);
  const heavyHelpers = new Set(
    Object.entries(exercise.secondary)
      .filter(([, w]) => w === 'heavy')
      .map(([a]) => a)
  );
  return new Set([...primary, ...heavyHelpers]);
}

// ============================================================
// Validation
// ============================================================

export function validateTemplate(data: TemplateData, lib: Record<string, Exercise>): string[] {
  const problems: string[] = [];
  const designs: Record<string, Design> = {};
  for (const d of data.designs) designs[d.id] = d;

  // Warmups/cooldowns
  for (const [kind, role] of [['warmups', 'warmup'], ['cooldowns', 'cooldown']] as const) {
    for (const [name, items] of Object.entries(data[kind])) {
      for (const [eid, dose] of items) {
        if (!lib[eid]) {
          problems.push(`${kind} '${name}': unknown exercise '${eid}'`);
        } else if (!lib[eid].roles.includes(role)) {
          problems.push(`${kind} '${name}': ${eid} doesn't have the '${role}' role`);
        }
        if (!SECS.test(dose)) {
          problems.push(`${kind} '${name}': ${eid} needs a dose like '60s'`);
        }
      }
    }
  }

  // Designs
  for (const d of data.designs) {
    if (d.base && !designs[d.base]) {
      problems.push(`${d.id}: base '${d.base}' doesn't exist`);
      continue;
    }
    const sessions = getSessions(d, designs);
    const full = sessions.filter(s => !s.short);
    if (full.length !== d.days || d.schedule.length !== sessions.length) {
      problems.push(`${d.id}: ${d.days} training days, but ${full.length} full sessions, ${sessions.length} sessions in all and ${d.schedule.length} schedule days`);
    }
    for (const [key, table] of [['warmup', 'warmups'], ['cooldown', 'cooldowns']] as const) {
      const names = new Set<string>(
        [d[key], ...sessions.filter(s => key in s).map(s => s[key])].filter((x): x is string => !!x)
      );
      const tableData = data[table] as Record<string, [string, string][]>;
      for (const name of names) {
        if (!tableData[name]) {
          problems.push(`${d.id}: ${key} '${name}' doesn't exist`);
        }
      }
    }
    for (const s of sessions) {
      for (let n = 0; n < s.slots.length; n++) {
        const slot = s.slots[n];
        const where = `${d.id} / ${s.name} / slot ${n + 1}`;
        if (!Object.keys(slot).some(lv => LEVELS.includes(lv as any))) {
          problems.push(`${where}: no exercise at any level`);
        }
        for (const lv of LEVELS) {
          if (!slot[lv]) continue;
          const [eid, dose] = slot[lv];
          if (!lib[eid]) {
            problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): unknown exercise '${eid}'`);
            continue;
          }
          const e = lib[eid];
          if (!e.roles.includes('main')) {
            problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): ${eid} isn't a main-block exercise`);
          }
          const doseProblem = getDoseProblem(e, dose);
          if (doseProblem) {
            problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): ${eid} '${dose}': ${doseProblem}`);
          }
          if (slot[lv]!.length > 2) {
            const slotData = slot[lv]! as [string, string, string?];
            const opt = slotData[2];
            if (opt && !lib[opt]) {
              problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): unknown option '${opt}'`);
            } else if (opt && lib[opt].format !== e.format) {
              problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): option ${opt} has a different format`);
            }
          }
          const allowed = THEME_GROUPS[s.theme];
          if (allowed && !allowed.has(e.group)) {
            problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): ${eid} (${e.group}) doesn't fit a ${s.theme} day`);
          }
          if (d.family === '65+' && (e.floor_work || !modeFor(e, { age65: true }))) {
            problems.push(`${where} (${LEVEL_NAMES[lv as keyof typeof LEVEL_NAMES]}): ${eid} isn't allowed in the 65+ family`);
          }
        }
      }
    }
  }
  return problems;
}

function getDoseProblem(e: Exercise, dose: string): string | null {
  if (e.category === 'cardio' || e.format === 'intervals') {
    return MINS.test(dose) ? null : "cardio needs a dose like '15min'";
  }
  if (e.format === 'reps' || e.format === 'per_side_reps') {
    return REPS.test(dose) ? null : "reps need a dose like '3x10' or '3xAMRAP'";
  }
  return TIMED.test(dose) ? null : "timed holds need a dose like '3x30s'";
}

function getSessions(design: Design, designs: Record<string, Design>): Session[] {
  const base = design.base ? getSessions(designs[design.base], designs) : [];
  return [...base, ...design.sessions];
}

// ============================================================
// Expansion
// ============================================================

export function expandTemplates(data: TemplateData): Plan[] {
  const designs: Record<string, Design> = {};
  for (const d of data.designs) designs[d.id] = d;

  const plans: Plan[] = [];
  for (const d of data.designs) {
    for (const lv of LEVELS) {
      const lvName = LEVEL_NAMES[lv];
      const days: PlanDay[] = [];
      for (const s of getSessions(d, designs)) {
        const items: PlanItem[] = [];
        for (const slot of s.slots) {
          if (!slot[lv]) continue;
          const [eid, dose, option] = slot[lv];
          items.push({
            id: eid,
            dose,
            option: option || null,
            note: slot.notes?.[lv] || null,
          });
        }
        days.push({
          name: s.name,
          theme: s.theme,
          items,
          warmup: s.warmup || d.warmup,
          cooldown: s.cooldown || d.cooldown,
          short: s.short || false,
          target: s.target_minutes?.[0] || null,
        });
      }
      const blocks: Record<string, PlanBlock> = {};
      for (const day of days) {
        blocks[`warmup|${day.warmup}`] = { items: data.warmups[day.warmup].map(([eid, dose]) => [eid, dose]) };
        blocks[`cooldown|${day.cooldown}`] = { items: data.cooldowns[day.cooldown].map(([eid, dose]) => [eid, dose]) };
      }
      plans.push({
        id: `${d.id}-${lvName.toLowerCase()}`,
        design: d,
        level: lv,
        level_name: lvName,
        days,
        blocks,
      });
    }
  }
  return plans;
}

// ============================================================
// Timing calculations
// ============================================================

function setsAndWork(exercise: Exercise, dose: string, level: 'g' | 'm' | 'c', timing: Timing): [number, number] {
  const perSide = exercise.format.startsWith('per_side') ? 2 : 1;
  if (MINS.test(dose)) {
    return [1, parseInt(dose.match(MINS)![1], 10) * 60];
  }
  if (REPS.test(dose)) {
    const m = dose.match(REPS)!;
    const reps = m[2] === 'AMRAP' ? timing.amrap_reps[level] : parseInt(m[2], 10);
    return [parseInt(m[1], 10), reps * timing.secs_per_rep * perSide];
  }
  const m = dose.match(TIMED)!;
  return [parseInt(m[1], 10), parseInt(m[2], 10) * perSide];
}

function itemSeconds(exercise: Exercise, dose: string, level: 'g' | 'm' | 'c', timing: Timing): number {
  const [sets, work] = setsAndWork(exercise, dose, level, timing);
  return sets * work + (sets - 1) * timing.rest_between_sets[level] + timing.change_over;
}

function mainSeconds(plan: Plan, day: PlanDay, lib: Record<string, Exercise>, timing: Timing): number {
  if (day.circuit) {
    const c = timing.circuit;
    let total = 0;
    let rounds = 1;
    for (const item of day.items) {
      const [sets] = setsAndWork(lib[item.id], item.dose, plan.level, timing);
      total += sets * (setsAndWork(lib[item.id], item.dose, plan.level, timing)[1] + c.change_over);
      rounds = Math.max(rounds, sets);
    }
    return total + (rounds - 1) * c.rest_between_rounds;
  }
  return day.items.reduce((sum, item) => sum + itemSeconds(lib[item.id], item.dose, plan.level, timing), 0);
}

function blockSeconds(items: [string, string][], lib: Record<string, Exercise>, perSideCounts: boolean): number {
  let total = 0;
  for (const [eid, dose] of items) {
    let secs = parseInt(dose.match(SECS)![1], 10);
    if (perSideCounts && lib[eid].format.startsWith('per_side')) {
      secs *= 2;
    }
    total += secs;
  }
  return total;
}

export function sessionMinutes(plan: Plan, day: PlanDay, lib: Record<string, Exercise>, timing: Timing): number {
  const main = mainSeconds(plan, day, lib, timing);
  const warm = blockSeconds(plan.blocks[`warmup|${day.warmup}`].items, lib, false);
  const cool = blockSeconds(plan.blocks[`cooldown|${day.cooldown}`].items, lib, true);
  return Math.round((warm + main + cool) / 60 * 10) / 10;
}

function targetBand(data: TemplateData, plan: Plan, day: PlanDay): [number, number] {
  return day.target ? [day.target, day.target] : data.session_minutes[plan.level];
}

// ============================================================
// Goal & Focus Helpers
// ============================================================

export function resolveFocusTags(focusAreas: string[]): Set<string> {
  if (!focusAreas || focusAreas.length === 0) return new Set();
  if (focusAreas.includes('no_preference')) return new Set();
  const tags = new Set<string>();
  for (const area of focusAreas) {
    const mapped = FOCUS_TAG_MAP[area];
    if (mapped) {
      for (const tag of mapped) tags.add(tag);
    }
  }
  return tags;
}

export function isFocusMatch(exercise: Exercise, targetTags: Set<string>): boolean {
  if (targetTags.size === 0) return false;
  const heavySecondary = new Set(
    Object.entries(exercise.secondary)
      .filter(([, w]) => w === 'heavy')
      .map(([a]) => a)
  );
  const exerciseTags = new Set([...exercise.primary, ...heavySecondary]);
  for (const tag of targetTags) {
    if (exerciseTags.has(tag)) return true;
  }
  return false;
}

function singleGoalScore(exercise: Exercise, goal: string, targetTags: Set<string> | null, focusMode: string): number {
  const cat = exercise.category;
  const grp = exercise.group;
  const fmt = exercise.format;
  const roles = exercise.roles;
  const nWorked = worked(exercise).size;
  const focusHit = targetTags && focusMode !== 'general' ? isFocusMatch(exercise, targetTags) : false;

  switch (goal) {
    case 'health':
      return 3.0 + (cat === 'strength' ? 1.0 : 0.5) + 0.5 * Math.min(nWorked, 2);
    case 'strength':
      if (cat !== 'strength') return -2.5;
      const compound = ['push', 'pull', 'squat', 'hinge', 'lunge'].includes(grp) ? 2.0 : 0.5;
      return 5.0 + compound + 0.5 * nWorked;
    case 'stamina':
      if (cat === 'cardio' || fmt === 'intervals') return 8.0;
      if (['squat', 'lunge', 'hips'].includes(grp)) return 2.5;
      return 0.0;
    case 'body_fat':
      if (cat === 'cardio' || fmt === 'intervals') return 6.5;
      if (cat === 'strength') return 3.5 + 2.0 * Math.min(nWorked, 3);
      return 0.5;
    case 'stiffness':
      const isMobilityFriendly = cat === 'mobility' || roles.includes('warmup') || roles.includes('cooldown');
      const controlled = ['hinge', 'hips', 'back'].includes(grp) || fmt === 'timed' ? 3.0 : 0.0;
      return (isMobilityFriendly ? 6.0 : 0.0) + controlled;
    case 'shape_area':
      if (focusMode === 'general' || !targetTags || targetTags.size === 0) return 2.0;
      return focusHit ? 7.5 : -1.5;
    default:
      return 0.0;
  }
}

export function goalCandidateScore(
  exercise: Exercise,
  goals: string[] | null,
  targetTags: Set<string> | null,
  focusMode: string
): number {
  if (!goals || goals.length === 0) return 0.0;
  const weights = GOAL_WEIGHTS[goals.length] || [1.0];
  let total = 0.0;
  for (let i = 0; i < goals.length; i++) {
    total += weights[i] * singleGoalScore(exercise, goals[i], targetTags, focusMode);
  }
  if (focusMode === 'focused' && targetTags && targetTags.size > 0) {
    total += isFocusMatch(exercise, targetTags) ? 2.5 : -1.0;
  }
  return total;
}

// ============================================================
// Swaps
// ============================================================

function tooHard(candidate: Exercise, original: Exercise, level: 'g' | 'm' | 'c'): boolean {
  if (DIFFICULTY_ORDER[candidate.difficulty] > DIFFICULTY_ORDER[original.difficulty]) return true;
  if (level === 'g' && candidate.difficulty !== 'beginner') return true;
  return !!(
    candidate.family &&
    candidate.family === original.family &&
    (candidate.rank ?? 0) > (original.rank ?? 0)
  );
}

function findSwap(
  original: Exercise,
  profile: UserProfile,
  used: Set<string>,
  lib: Record<string, Exercise>,
  role: 'main' | 'warmup' | 'cooldown' = 'main',
  level?: 'g' | 'm' | 'c',
  goals?: string[],
  targetTags?: Set<string>,
  focusMode: string = 'general'
): Exercise | null {
  let best: { score: number; exercise: Exercise } | null = null;
  for (const candidate of Object.values(lib)) {
    if (candidate.id === original.id || used.has(candidate.id)) continue;
    if (!candidate.roles.includes(role)) continue;
    if (!modeFor(candidate, profile)) continue;
    if (level && tooHard(candidate, original, level)) continue;
    if (role === 'main' && candidate.category !== original.category) continue;

    const shared = new Set(candidate.primary).intersection(new Set(original.primary)).size;
    const sameGroup = candidate.group === original.group;
    const overlap = worked(candidate).intersection(worked(original)).size;
    if (role === 'main' && shared === 0 && !sameGroup && overlap === 0) continue;

    const sameFamily = !!(candidate.family && candidate.family === original.family);
    const gBonus = role === 'main' ? 0.4 * goalCandidateScore(candidate, goals || null, targetTags || null, focusMode) : 0;
    const score =
      4 * shared +
      3 * (sameGroup ? 1 : 0) +
      2 * overlap +
      2 * (sameFamily ? 1 : 0) +
      (candidate.difficulty === original.difficulty ? 1 : 0) +
      gBonus -
      (sameFamily ? 0.5 * Math.abs((candidate.rank ?? 0) - (original.rank ?? 0)) : 0);

    if (!best || score > best.score) {
      best = { score, exercise: candidate };
    }
  }
  return best?.exercise || null;
}

function doseCompatible(
  curEx: Exercise,
  curDose: string,
  candEx: Exercise,
  level: 'g' | 'm' | 'c',
  timing: Timing
): string | null {
  if (curEx.category === 'balance' || candEx.category === 'balance') {
    if (curEx.category !== candEx.category) return null;
  }
  if (MINS.test(curDose)) {
    if (candEx.category === 'cardio' || candEx.format === 'intervals') return curDose;
    return null;
  }
  if (candEx.category === 'cardio' && !['reps', 'per_side_reps', 'timed'].includes(candEx.format)) {
    return null;
  }
  const sets = doseSets(curDose);
  if (sets === null) return null;
  const adjustedSets = level === 'g' && sets > 3 ? 3 : sets;

  if (['reps', 'per_side_reps'].includes(candEx.format)) {
    if (REPS.test(curDose)) {
      let reps = curDose.match(REPS)![2];
      if (level === 'g') {
        if (reps === 'AMRAP') reps = '8';
        else if (parseInt(reps, 10) > 12) reps = '12';
      }
      return `${adjustedSets}x${reps}`;
    }
    const defaultReps = { g: '8', m: '10', c: '12' }[level];
    return `${adjustedSets}x${defaultReps}`;
  }
  if (candEx.format === 'timed') {
    if (TIMED.test(curDose)) {
      let secs = parseInt(curDose.match(TIMED)![2], 10);
      if (level === 'g' && secs > 30) secs = 30;
      return `${adjustedSets}x${secs}s`;
    }
    const defaultSecs = { g: '20s', m: '30s', c: '30s' }[level];
    return `${adjustedSets}x${defaultSecs}`;
  }
  return null;
}

// ============================================================
// Coverage
// ============================================================

function coverage(days: PlanDay[], lib: Record<string, Exercise>): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const area of COVERAGE_AREAS) counts[area] = 0;
  for (const day of days) {
    const areas = new Set<string>();
    for (const item of day.items) {
      for (const a of worked(lib[item.id])) areas.add(a);
    }
    for (const area of COVERAGE_AREAS) {
      if (areas.has(area)) counts[area]++;
    }
  }
  return counts;
}

function libraryGaps(profile: UserProfile, lib: Record<string, Exercise>): Set<string> {
  const gaps = new Set<string>();
  for (const area of COVERAGE_AREAS) {
    let hasAny = false;
    for (const ex of Object.values(lib)) {
      if (worked(ex).has(area) && modeFor(ex, profile)) {
        hasAny = true;
        break;
      }
    }
    if (!hasAny) gaps.add(area);
  }
  return gaps;
}

export function coverageReport(
  days: PlanDay[],
  profile: UserProfile,
  lib: Record<string, Exercise>,
  level?: 'g' | 'm' | 'c'
): CoverageReport {
  const cov = coverage(days, lib);
  const gaps = libraryGaps(profile, lib);
  const avoid = new Set(Object.keys(profile.avoid || {}));
  const paused = new Set([...gaps].filter(a => avoid.has(a)));

  const limited: CoverageReport['limited'] = {};
  if (level) {
    for (const [area, count] of Object.entries(cov)) {
      if (count >= 2 || avoid.has(area)) continue;
      const forLevel = Object.values(lib).filter(e => worked(e).has(area) && suitsLevel(e, level));
      if (forLevel.some(e => modeFor(e, profile))) continue;

      const withoutInjury: UserProfile = { ...profile };
      delete withoutInjury.avoid;
      if (avoid.size > 0 && forLevel.some(e => modeFor(e, withoutInjury))) {
        const blame: string[] = [];
        for (const h of [...avoid].sort()) {
          const withoutH: UserProfile = { ...profile, avoid: { ...profile.avoid } };
          delete withoutH.avoid![h];
          if (forLevel.some(e => modeFor(e, withoutH))) blame.push(h);
        }
        limited[area] = { cause: 'injury', injuries: blame.length > 0 ? blame : [...avoid].sort() };
      } else if (profile.equipment !== undefined && forLevel.some(e => modeFor(e, { ...profile, equipment: undefined }))) {
        const have = profile.equipment || new Set();
        const needs = [...new Set(
          forLevel
            .filter(e => modeFor(e, { ...profile, equipment: undefined }))
            .map(e => [...new Set(e.equipment.map(i => i === 'backpack_or_bottles' ? 'backpack' : i))].filter(i => !have.has(i)).sort())
        )].slice(0, 3);
        limited[area] = { cause: 'equipment', injuries: [], needs };
      } else if (!gaps.has(area)) {
        limited[area] = { cause: 'level', injuries: [] };
      }
    }
  }

  const libraryOnly = new Set([...gaps].filter(a => !paused.has(a) && !limited[a]));
  const unresolved = new Set(
    Object.entries(cov)
      .filter(([a, n]) => n < 2 && !gaps.has(a) && !limited[a])
      .map(([a]) => a)
  );

  return { coverage: cov, gaps, paused, library_gaps: libraryOnly, limited, unresolved };
}

function suitsLevel(exercise: Exercise, level: 'g' | 'm' | 'c'): boolean {
  return level !== 'g' || exercise.difficulty === 'beginner';
}

function repairCoverage(
  days: PlanDay[],
  level: 'g' | 'm' | 'c',
  profile: UserProfile,
  lib: Record<string, Exercise>,
  goals?: string[],
  targetTags?: Set<string>,
  focusMode: string = 'general'
): [string, string][] {
  const added: [string, string][] = [];
  const gaps = new Set([...libraryGaps(profile, lib), ...Object.keys(profile.avoid || {})]);

  for (const area of COVERAGE_AREAS) {
    if (gaps.has(area)) continue;
    while (coverage(days, lib)[area] < 2) {
      const options: { score: number; day: PlanDay; exercise: Exercise }[] = [];
      for (const day of days) {
        if (day.short) continue;
        if (day.items.some(i => worked(lib[i.id]).has(area))) continue;
        const present = new Set(day.items.map(i => i.id));
        const allowedGroups = THEME_GROUPS[day.theme];
        for (const cand of Object.values(lib)) {
          if (
            cand.category !== 'strength' ||
            present.has(cand.id) ||
            !worked(cand).has(area) ||
            !modeFor(cand, profile) ||
            (allowedGroups && !allowedGroups.has(cand.group)) ||
            !suitsLevel(cand, level)
          ) continue;
          const want = level === 'g' ? 'beginner' : null;
          const mainArea = cand.primary.includes(area);
          const gBonus = 0.5 * goalCandidateScore(cand, goals || null, targetTags || null, focusMode);
          const score = 10 * (mainArea ? 1 : 0) + 2 * ((cand.difficulty === want) ? 1 : 0) + gBonus - cand.primary.length - day.items.length / 10;
          options.push({ score, day, exercise: cand });
        }
      }
      if (options.length === 0) break;
      options.sort((a, b) => b.score - a.score);
      const { day, exercise } = options[0];
      const kind = ['reps', 'per_side_reps'].includes(exercise.format) ? 'reps' : 'timed';
      day.items.push({ id: exercise.id, dose: REPAIR_DOSE[kind][level], option: null, note: null });
      added.push([day.name, exercise.name]);
    }
  }
  return added;
}

function fillThinSessions(
  days: PlanDay[],
  level: 'g' | 'm' | 'c',
  profile: UserProfile,
  lib: Record<string, Exercise>,
  goals?: string[],
  targetTags?: Set<string>,
  focusMode: string = 'general'
): [string, string][] {
  const filled: [string, string][] = [];
  for (const day of days) {
    while (day.items.filter(i => lib[i.id].category === 'strength').length < MIN_STRENGTH_PER_SESSION) {
      const week = coverage(days, lib);
      const present = new Set(day.items.map(i => i.id));
      const options = Object.values(lib).filter(
        e =>
          e.category === 'strength' &&
          !present.has(e.id) &&
          modeFor(e, profile) &&
          suitsLevel(e, level)
      );
      if (options.length === 0) break;
      options.sort((a, b) => {
        const scoreA = -goalCandidateScore(a, goals || null, targetTags || null, focusMode);
        const scoreB = -goalCandidateScore(b, goals || null, targetTags || null, focusMode);
        if (scoreA !== scoreB) return scoreA - scoreB;
        const minA = Math.min(...a.primary.map(p => week[p] || 9));
        const minB = Math.min(...b.primary.map(p => week[p] || 9));
        if (minA !== minB) return minA - minB;
        return (a.difficulty !== (level === 'g' ? 'beginner' : a.difficulty) ? 1 : 0) -
               (b.difficulty !== (level === 'g' ? 'beginner' : b.difficulty) ? 1 : 0);
      });
      const cand = options[0];
      const kind = ['reps', 'per_side_reps'].includes(cand.format) ? 'reps' : 'timed';
      day.items.push({ id: cand.id, dose: REPAIR_DOSE[kind][level], option: null, note: null });
      filled.push([day.name, cand.name]);
    }
  }
  return filled;
}

// ============================================================
// Apply Profile (main entry point)
// ============================================================

function effectiveProfile(plan: Plan, profile: UserProfile): EffectiveProfile {
  if (plan.design.family === '65+') {
    return { ...profile, age65: true, no_floor: true };
  }
  return { ...profile, age65: false, no_floor: false };
}

function filterBlock(
  role: 'warmup' | 'cooldown',
  block: [string, string][],
  profile: UserProfile,
  lib: Record<string, Exercise>
): { block: [string, string][]; swaps: [string, string, string][]; dropped: [string, string][] } {
  const used = new Set(block.map(([eid]) => eid));
  const out: [string, string][] = [];
  const swaps: [string, string, string][] = [];
  const dropped: [string, string][] = [];
  const labelStr = role === 'warmup' ? 'Warm-up' : 'Cool-down';

  for (const [eid, dose] of block) {
    if (modeFor(lib[eid], profile)) {
      out.push([eid, dose]);
      continue;
    }
    const cand = findSwap(lib[eid], profile, used, lib, role);
    if (cand) {
      used.add(cand.id);
      out.push([cand.id, dose]);
      swaps.push([labelStr, lib[eid].name, cand.name]);
    } else {
      dropped.push([labelStr, lib[eid].name]);
    }
  }
  return { block: out, swaps, dropped };
}

export function applyProfile(
  plan: Plan,
  profile: UserProfile,
  lib: Record<string, Exercise>,
  goals?: string[],
  targetTags?: Set<string>,
  focusMode: string = 'general'
): ApplyProfileResult {
  const planCopy = JSON.parse(JSON.stringify(plan)) as Plan;
  const eff = effectiveProfile(planCopy, profile);
  const swaps: [string, string, string][] = [];
  const dropped: [string, string][] = [];
  const days: PlanDay[] = [];

  for (const day of planCopy.days) {
    const used = new Set(day.items.map(i => i.id));
    const items: PlanItem[] = [];
    for (const item of day.items) {
      const ex = lib[item.id];
      if (modeFor(ex, eff)) {
        items.push(item);
        continue;
      }
      const cand = findSwap(ex, eff, used, lib, 'main', planCopy.level, goals, targetTags, focusMode);
      if (cand) {
        used.add(cand.id);
        const newDose = doseCompatible(ex, item.dose, cand, planCopy.level, { 
          secs_per_rep: 3, change_over: 30, 
          rest_between_sets: { g: 45, m: 60, c: 75 },
          amrap_reps: { g: 8, m: 12, c: 15 },
          circuit: { change_over: 15, rest_between_rounds: 30 }
        });
        items.push({ id: cand.id, dose: newDose || item.dose, option: null, note: item.note });
        swaps.push([day.name, ex.name, cand.name]);
      } else {
        dropped.push([day.name, ex.name]);
      }
    }
    days.push({ ...day, items });
  }

  const blocks: Record<string, PlanBlock> = {};
  const allSwaps: [string, string, string][] = [];
  const allDropped: [string, string][] = [];

  for (const [key, block] of Object.entries(planCopy.blocks)) {
    const [role, name] = key.split('|') as ['warmup' | 'cooldown', string];
    const result = filterBlock(role, block.items, eff, lib);
    blocks[key] = { items: result.block };
    allSwaps.push(...result.swaps);
    allDropped.push(...result.dropped);
  }

  const addedRepair = repairCoverage(days, planCopy.level, eff, lib, goals, targetTags, focusMode);
  const addedFill = fillThinSessions(days, planCopy.level, eff, lib, goals, targetTags, focusMode).map(
    ([d, n]) => [d, `${n} (fallback)`] as [string, string]
  );

  return {
    plan: { ...planCopy, days, blocks },
    swaps: [...swaps, ...allSwaps],
    dropped: [...dropped, ...allDropped],
    added: [...addedRepair, ...addedFill],
  };
}

// ============================================================
// Trimming
// ============================================================

function trimStep(
  q: Plan,
  day: PlanDay,
  lib: Record<string, Exercise>,
  baseCov: Record<string, number>,
  log: TrimLog,
  targetTags?: Set<string>,
  focusMode: string = 'general'
): boolean {
  const items = day.items;
  const held = items.filter(i => ['strength', 'balance'].includes(lib[i.id].category));
  const cardio = items.filter(i => doseMins(i.dose) !== null);

  // 1. Sets above 2, down to 2
  const big = held.filter(i => (doseSets(i.dose) ?? 0) > 2);
  if (big.length > 0) {
    const i = big.reduce((max, cur) => (doseSets(cur.dose) ?? 0) > (doseSets(max.dose) ?? 0) ? cur : max);
    i.dose = withSets(i.dose, (doseSets(i.dose) ?? 0) - 1);
    log.sets++;
    return true;
  }

  // 2. Cardio, down to half (at least 5 min)
  for (const i of cardio) {
    const mins = doseMins(i.dose) ?? 0;
    const origMin = (i as any).orig_min ?? 0;
    if (mins > Math.max(5, Math.floor(origMin / 2))) {
      i.dose = `${mins - 1}min`;
      log.cardio++;
      return true;
    }
  }

  // 3. Sets, down to 1
  const two = held.filter(i => doseSets(i.dose) === 2);
  if (two.length > 0) {
    two[0].dose = withSets(two[0].dose, 1);
    log.sets++;
    return true;
  }

  // 4. An exercise the coverage check doesn't need (cut from END of session first)
  const strength = items.filter(i => lib[i.id].category === 'strength');
  if (strength.length > 2) {
    const minDays = focusMode === 'focused' ? FOCUSED_BASE_DAYS : 2;
    for (let idx = items.length - 1; idx >= 0; idx--) {
      const i = items[idx];
      if (lib[i.id].category !== 'strength') continue;
      items.splice(idx, 1);
      const cov = coverage(q.days, lib);
      items.splice(idx, 0, i);
      let ok = true;
      for (const a of Object.keys(cov)) {
        if (cov[a] < Math.min(minDays, baseCov[a] || 0)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        items.splice(idx, 1);
        log.dropped.push(`${lib[i.id].name} (${day.name})`);
        return true;
      }
    }
  }

  // 5. Cardio, down to 3 min
  for (const i of cardio) {
    const mins = doseMins(i.dose) ?? 0;
    if (mins > 3) {
      i.dose = `${mins - 1}min`;
      log.cardio++;
      return true;
    }
  }

  // 6. Shorter sets (2 fewer reps or 5s off hold, never below 6 reps / 15s)
  for (const i of items) {
    if (REPS.test(i.dose)) {
      const m = i.dose.match(REPS)!;
      if (m[2] !== 'AMRAP' && parseInt(m[2], 10) > 6) {
        const sets = parseInt(m[1], 10);
        i.dose = `${sets}x${Math.max(6, parseInt(m[2], 10) - 2)}`;
        log.shorter += sets;
        return true;
      }
    } else if (TIMED.test(i.dose)) {
      const m = i.dose.match(TIMED)!;
      if (parseInt(m[2], 10) > 15) {
        const sets = parseInt(m[1], 10);
        i.dose = `${sets}x${Math.max(15, parseInt(m[2], 10) - 5)}s`;
        log.shorter += sets;
        return true;
      }
    }
  }

  return false;
}

export function trimPlan(
  plan: Plan,
  minutes: number,
  data: TemplateData,
  lib: Record<string, Exercise>,
  timing: Timing,
  profile?: UserProfile,
  targetTags?: Set<string>,
  focusMode: string = 'general'
): TrimResult {
  const q = JSON.parse(JSON.stringify(plan)) as Plan;
  const log: TrimLog = {
    sets: 0,
    cardio: 0,
    dropped: [],
    shorter: 0,
    circuit: minutes <= CIRCUIT_AT_OR_BELOW,
    block_swaps: [],
    block_dropped: [],
  };

  for (const day of q.days) {
    for (const item of day.items) {
      (item as any).orig_min = doseMins(item.dose) ?? 0;
    }
    if (log.circuit) {
      day.warmup = 'short';
      day.cooldown = 'short';
      day.circuit = true;
    }
  }

  if (log.circuit && profile) {
    for (const [role, table] of [['warmup', 'warmups'], ['cooldown', 'cooldowns']] as const) {
      let block = data[table].short.map(([eid, dose]) => [eid, dose] as [string, string]);
      const result = filterBlock(role, block, profile, lib);
      log.block_swaps.push(...result.swaps);
      log.block_dropped.push(...result.dropped);
      q.blocks[`${role}|short`] = { items: result.block };
    }
  }

  const baseCov = coverage(q.days, lib);
  for (const day of q.days) {
    while (sessionMinutes(q, day, lib, timing) > minutes) {
      if (!trimStep(q, day, lib, baseCov, log, targetTags, focusMode)) break;
    }
  }

  const longest = Math.max(...q.days.map(d => sessionMinutes(q, d, lib, timing)));
  return { plan: q, log, fits: longest <= minutes, longest };
}