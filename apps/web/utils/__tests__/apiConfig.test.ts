import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const mockStorage = new Map<string, string>();

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, val: string) => {
      mockStorage.set(key, val);
    }),
    removeItem: vi.fn(async (key: string) => {
      mockStorage.delete(key);
    }),
  },
}));

describe('API base URL & LAN configuration', () => {
  const originalEnv = process.env.EXPO_PUBLIC_API_URL;

  beforeEach(() => {
    mockStorage.clear();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalEnv;
    }
  });

  it('defaults API_BASE_URL to http://127.0.0.1:8000 when EXPO_PUBLIC_API_URL is unset', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    const { API_BASE_URL } = await import('../planEngine');
    expect(API_BASE_URL).toBe('http://127.0.0.1:8000');
  });

  it('uses EXPO_PUBLIC_API_URL when set (including stripping trailing slashes)', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.42:8000/';
    const { API_BASE_URL } = await import('../planEngine');
    expect(API_BASE_URL).toBe('http://192.168.1.42:8000');
  });

  it('loads the exercise library from API_BASE_URL and caches approved exercises', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.42:8000';
    const sampleBundle = {
      version: '1.0',
      exercises: [
        {
          id: 'march-in-place',
          name: 'March in place',
          category: 'cardio',
          group: 'cardio',
          difficulty: 'beginner',
          primary: ['hips'],
          secondary: {},
          position: 'standing',
          floor_work: false,
          equipment: [],
          format: 'timed',
          seated_ok: false,
          seated_version: 'seated-march',
          cautions: ['Land softly'],
          review: 'approved',
        },
      ],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => sampleBundle,
    });
    global.fetch = fetchMock as any;

    const { loadExerciseLibrary } = await import('../../data/exercisesData');
    const result = await loadExerciseLibrary();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('http://192.168.1.42:8000/v1/content/bundle');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('march-in-place');
  });

  it('falls back to cached exercise bundle when offline even when LAN API_BASE_URL is configured', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://192.168.1.42:8000';
    const cachedBundle = {
      version: '1.0',
      exercises: [
        {
          id: 'wall-push-up',
          name: 'Wall push-up',
          category: 'strength',
          group: 'push',
          difficulty: 'beginner',
          primary: ['chest'],
          secondary: {},
          position: 'standing',
          floor_work: false,
          equipment: ['wall'],
          format: 'reps',
          seated_ok: false,
          seated_version: null,
          cautions: ['Hands at chest height'],
          review: 'approved',
        },
      ],
    };
    mockStorage.set('@workout_app_content_bundle', JSON.stringify(cachedBundle));
    global.fetch = vi.fn().mockRejectedValue(new Error('Network unreachable')) as any;

    const { loadExerciseLibrary } = await import('../../data/exercisesData');
    const result = await loadExerciseLibrary();

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('wall-push-up');
  });

  it('has no hardcoded 127.0.0.1:8000 in API client modules outside planEngine default', () => {
    const webRoot = path.resolve(__dirname, '../..');
    const apiClientFiles = [
      'data/exercisesData.ts',
      'utils/offlineQueue.ts',
      'utils/focusWorkouts.ts',
      'utils/UserContext.tsx',
      'screens/YourGoalScreen.tsx',
      'screens/CheckinScreen.tsx',
      'screens/WorkoutScreen.tsx',
      'screens/HomeScreen.tsx',
    ];

    for (const rel of apiClientFiles) {
      const full = path.join(webRoot, rel);
      if (!fs.existsSync(full)) continue;
      const content = fs.readFileSync(full, 'utf-8');
      expect(content, `${rel} must not hardcode 127.0.0.1:8000`).not.toContain('127.0.0.1:8000');
      expect(content, `${rel} must not hardcode localhost:8000`).not.toContain('localhost:8000');
    }
  });
});
