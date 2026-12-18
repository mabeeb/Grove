import { beforeEach, describe, expect, it, vi } from 'vitest';

const saved = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async (k: string) => saved.get(k) ?? null, setItem: async (k: string, v: string) => { saved.set(k, v); } },
}));
vi.mock('react-native', () => ({ AppState: { addEventListener: vi.fn() } }));
vi.mock('../planEngine', () => ({ API_BASE_URL: 'http://test', localIsoDate: () => '2026-12-18' }));

const load = async () => ({ config: await import('../appConfig'), points: await import('../points') });

describe('app config', () => {
  beforeEach(() => { vi.resetModules(); saved.clear(); });

  it('compares versions as numbers', async () => {
    const { isOlder } = (await load()).config;
    expect([isOlder('1.0.0', '1.0.1'), isOlder('1.10.0', '1.9.0'), isOlder('1.0.0', '1.0.0'), isOlder('1.0.0', ''), isOlder('1.0.0', 'x')])
      .toEqual([true, false, false, false, false]);
  });

  it('never locks or hides anything because of a broken answer', async () => {
    const { readConfig, DEFAULT_CONFIG } = (await load()).config;
    for (const raw of [null, 'oops', [], { min_version: 5, points: 'x', signups: 'no' }]) expect(readConfig(raw)).toEqual(DEFAULT_CONFIG);
  });

  it('uses new points values, and still has them offline after a restart', async () => {
    const rules = { session_week: 90, checkin: 4, checkin_limit: 2, review: 3, lesson: 2, lesson_limit: 3, quiz: 3, quiz_limit: 3 };
    const answer = { signups: true, rankings: false, min_version: '', message: 'Hi', points: [{ from: '2026-01-05', rules }] };
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => answer })));
    let app = await load();
    await app.config.refreshAppConfig();
    expect(app.points.rulesFor().checkin).toBe(4);
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    app = await load();
    expect(app.points.rulesFor().checkin).toBe(1);
    await app.config.refreshAppConfig();
    expect(app.points.rulesFor()).toEqual(rules);
    vi.unstubAllGlobals();
  });
});
