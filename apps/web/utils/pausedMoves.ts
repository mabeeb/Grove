// Exercises that staff paused after a safety alert (admin, Feedback and safety). New plans never have
// them; this takes them out of a plan that was saved on the phone before, offline too.
import { selectSafeReplacement } from './checkinHelpers';
import type { Exercise as LibraryExercise } from './libraryTools';
import type { UserAnswers } from './planEngine';

export interface SessionMove { id: string; name: string; dose: string; caution: string }
type Swap = { exercise_id: string; name: string; dose: string; dose_text: string; cautions: string[] };
type Level = 'g' | 'm' | 'c';

function replacePaused<T extends { id: string; name: string; dose: string }>(
  moves: T[], paused: string[], library: Record<string, LibraryExercise>, answers: UserAnswers | null | undefined, level: Level,
  make: (swap: Swap) => T,
): { moves: T[]; notes: string[] } {
  if (!moves.some((m) => paused.includes(m.id))) return { moves, notes: [] };
  const allowed = Object.fromEntries(Object.entries(library).filter(([id]) => !paused.includes(id)));
  const out: T[] = [];
  const notes: string[] = [];
  for (const move of moves) {
    if (!paused.includes(move.id)) {
      out.push(move);
      continue;
    }
    const swap = selectSafeReplacement({
      affectedExerciseId: move.id,
      affectedExercise: library[move.id],
      originalDose: move.dose,
      affectedAreas: [],
      library: allowed,
      sessionExerciseIds: [...moves, ...out].map((m) => m.id),
      answers,
      level,
    });
    if (swap.status === 'replacement') {
      out.push(make(swap));
      notes.push(`Our team is checking ${move.name}, so today you do ${swap.name}.`);
    } else {
      notes.push(`Our team is checking ${move.name}, so it's left out today.`);
    }
  }
  return { moves: out, notes };
}

/** The workout page's moves. */
export function withoutPaused(
  moves: SessionMove[], paused: string[], library: Record<string, LibraryExercise>, answers: UserAnswers | null | undefined, level: Level,
) {
  return replacePaused(moves, paused, library, answers, level, (s) => ({ id: s.exercise_id, name: s.name, dose: s.dose_text, caution: s.cautions[0] || '' }));
}

/** The same for a day of the plan, before the check-in looks at it. */
export function dayWithoutPaused<D extends { items: { id: string; name: string; dose: string; dose_text: string; cautions: string[] }[] }>(
  day: D, paused: string[], library: Record<string, LibraryExercise>, answers: UserAnswers | null | undefined, level: Level,
): { day: D; notes: string[] } {
  const { moves, notes } = replacePaused(day.items, paused, library, answers, level, (s) => ({ id: s.exercise_id, name: s.name, dose: s.dose, dose_text: s.dose_text, cautions: s.cautions }));
  return { day: notes.length ? { ...day, items: moves } : day, notes };
}

/** Does a saved plan still have one of them? Then it's time for a fresh plan. */
export function planHasPaused(schedule: { items?: { id: string }[] }[] | null | undefined, paused: string[]): boolean {
  return paused.length > 0 && (schedule ?? []).some((day) => (day.items ?? []).some((i) => paused.includes(i.id)));
}
