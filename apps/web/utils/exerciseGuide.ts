// How to do a move, step by step: the owner's text in `Written content/exercise_content.json`, made into
// data/exerciseGuides.json by `Written content/make_exercise_guides.py`. Some moves have none yet.
import guides from '../data/exerciseGuides.json';

export interface ExerciseGuide { about: string; steps: string[]; breathing: string; easier: string; safety: string; mistakes: string[][] }

export const exerciseGuide = (id: string): ExerciseGuide | null => (guides as Record<string, ExerciseGuide>)[id] ?? null;
