import { getData, saveData } from '../utils/storage';

const API_BASE = 'http://127.0.0.1:8000';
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
    const response = await fetch(`${API_BASE}/v1/content/bundle`);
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