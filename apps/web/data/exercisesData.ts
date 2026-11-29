import { getData, saveData } from '../utils/storage';
import { API_BASE_URL } from '../utils/planEngine';
const BUNDLE_CACHE_KEY = '@workout_app_content_bundle';

export interface Exercise {
  id: string;
  name: string;
  category: string;
  group: string;
  difficulty: string;
  primary: string[];
  secondary: Record<string, string>;
  position: string;
  floor_work: boolean;
  equipment: string[];
  format: string;
  seated_ok: boolean;
  seated_version: string | null;
  cautions: string[];
  review: string;
  // Formatted UI helpers
  primaryArea: string;
  level: string;
}

export interface LessonSubtopic {
  title: string;
  text: string;
}

export interface LessonOption {
  id: string;
  text: string;
}

export interface LessonQuizQuestion {
  question: string;
  options: LessonOption[];
  answer_id: string;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  module: string;
  exercise_ids: string[];
  subtopics: LessonSubtopic[];
  quiz: LessonQuizQuestion[];
}

export interface LessonsData {
  schema_version: string;
  title: string;
  updated: string;
  lesson_count: number;
  quiz_question_count: number;
  status: string;
  quiz_format: Record<string, unknown>;
  lessons: Lesson[];
}

const AREA_LABELS: Record<string, string> = {
  chest: 'Chest',
  shoulders: 'Shoulders',
  upper_back: 'Upper Back',
  lower_back: 'Lower Back',
  arms_elbows: 'Arms',
  wrists: 'Wrists',
  core: 'Core',
  hips: 'Hips',
  glutes: 'Glutes',
  thighs: 'Thighs',
  knees: 'Knees',
  calves_shins: 'Calves & Shins',
  ankles_feet: 'Ankles & Feet',
};

export function formatAreaList(areas: string[]): string {
  if (!areas || areas.length === 0) return 'Full Body';
  return areas.map((a) => AREA_LABELS[a] || a.replace(/_/g, ' ')).join(' & ');
}

function normalizeExercise(raw: any): Exercise {
  const capDifficulty = raw.difficulty
    ? raw.difficulty.charAt(0).toUpperCase() + raw.difficulty.slice(1)
    : 'Beginner';

  return {
    ...raw,
    primaryArea: formatAreaList(raw.primary || []),
    level: capDifficulty,
  };
}

export async function loadExerciseLibrary(): Promise<Exercise[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/v1/content/bundle`);
    if (response.ok) {
      const bundle = await response.json();
      if (Array.isArray(bundle.exercises) && bundle.exercises.length > 0) {
        await saveData(BUNDLE_CACHE_KEY, bundle);
        return bundle.exercises.map(normalizeExercise);
      }
    }
  } catch (err) {
    // Offline or server unreachable; fall back to cached bundle
  }

  const cached = await getData(BUNDLE_CACHE_KEY);
  if (cached && Array.isArray(cached.exercises)) {
    return cached.exercises.map(normalizeExercise);
  }

  return [];
}
export async function loadLessons(): Promise<LessonsData | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/v1/content/bundle`);
    if (response.ok) {
      const bundle = await response.json();
      if (bundle?.lessons && Array.isArray(bundle.lessons.lessons)) {
        await saveData(BUNDLE_CACHE_KEY, bundle);
        return bundle.lessons as LessonsData;
      }
    }
  } catch (err) {
    void err;
  }

  const cached = await getData(BUNDLE_CACHE_KEY);
  if (cached?.lessons && Array.isArray(cached.lessons.lessons)) {
    return cached.lessons as LessonsData;
  }
  return null;
}

export function buildApprovedLibraryMap(exercises: Exercise[]): Record<string, Exercise> {
  const map: Record<string, Exercise> = {};
  for (const ex of exercises) {
    if (ex && typeof ex.id === 'string' && ex.review === 'approved') {
      map[ex.id] = ex;
    }
  }
  return map;
}

export function validateSessionLibrary(
  sessionItems: Array<{ id: string; dose: string }>,
  exercises: Exercise[]
): { ok: true; libraryMap: Record<string, Exercise>; byId: Map<string, Exercise> } | { ok: false; error: string } {
  if (!Array.isArray(exercises) || exercises.length === 0) {
    return {
      ok: false,
      error: 'Exercise library is unavailable offline. Connect once to cache your approved exercises before checking in.',
    };
  }

  const byId = new Map<string, Exercise>();
  const libraryMap: Record<string, Exercise> = {};
  for (const ex of exercises) {
    if (ex && typeof ex.id === 'string') {
      byId.set(ex.id, ex);
      if (ex.review === 'approved') {
        libraryMap[ex.id] = ex;
      }
    }
  }

  const unapprovedIds: string[] = [];
  const missingIds: string[] = [];

  for (const item of sessionItems) {
    const found = byId.get(item.id);
    if (!found) {
      missingIds.push(item.id);
    } else if (found.review !== 'approved') {
      unapprovedIds.push(item.id);
    }
  }

  if (missingIds.length > 0) {
    return {
      ok: false,
      error: `Cannot verify today's workout: missing exercise data for ${missingIds.join(', ')}.`,
    };
  }
  if (unapprovedIds.length > 0) {
    return {
      ok: false,
      error: `Workout blocked: unapproved exercise content (${unapprovedIds.join(', ')}).`,
    };
  }

  return { ok: true, libraryMap, byId };
}
