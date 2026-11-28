/** Plan shapes and dose wording the app uses. Plans themselves are made by the API
 *  (`Plan templates/plan_picker.py` and `template_tools.py`); this file only describes them.
 */

import { Exercise } from './libraryTools';
export type { Exercise, UserProfile } from './libraryTools';

// ============================================================
// Types
// ============================================================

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

// ============================================================
// Constants
// ============================================================

export { LEVELS, LEVEL_NAMES } from './weeklyProgression';

export const THEME_GROUPS: Record<string, Set<string>> = {
  push: new Set(['push', 'arms', 'core']),
  legs: new Set(['squat', 'lunge', 'hinge', 'calf', 'hips', 'core']),
  pull_core: new Set(['pull', 'back', 'arms', 'core', 'hinge']),
};

const REPS = /^(\d+)x(\d+|AMRAP)$/;
const TIMED = /^(\d+)x(\d+)s$/;
const MINS = /^(\d+)min$/;

// ============================================================
// Helpers
// ============================================================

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
