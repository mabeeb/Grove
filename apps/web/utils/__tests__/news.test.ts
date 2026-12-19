import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  os: { OS: 'ios' }, expoGo: true, address: 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]', allowed: true,
  scheduled: new Map<string, any>(), calls: [] as { path: string; method: string; body: any }[],
  answer: { cards: [] as any[], upcoming: [] as any[] }, phoneStatus: 200,
  app: { expo: { version: '1.0.0', extra: {} as any } }, storage: new Map<string, string>(),
}));
vi.mock('expo', () => ({ Platform: h.os, isRunningInExpoGo: () => h.expoGo }));
vi.mock('react-native', () => ({ AppState: { addEventListener: vi.fn() } }));
vi.mock('../../app.json', () => ({ default: h.app }));
vi.mock('expo-notifications', () => ({
  getExpoPushTokenAsync: async () => ({ data: h.address }),
  getAllScheduledNotificationsAsync: async () => [...h.scheduled.keys()].map((identifier) => ({ identifier })),
  scheduleNotificationAsync: async (n: any) => { h.scheduled.set(n.identifier, n); },
  cancelScheduledNotificationAsync: async (id: string) => { h.scheduled.delete(id); },
  setNotificationChannelAsync: vi.fn(),
  SchedulableTriggerInputTypes: { DATE: 'date' }, AndroidImportance: { DEFAULT: 3, MAX: 5 },
}));
vi.mock('../reminders', () => ({ NEWS_ALERT: 'news:', requestReminderPermission: async () => h.allowed }));
vi.mock('../planEngine', () => ({ API_BASE_URL: '' }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async (k: string) => h.storage.get(k) ?? null, setItem: async (k: string, v: string) => { h.storage.set(k, v); } },
}));
vi.mock('../auth', () => ({
  authFetch: async (path: string, _t: string, init: any) => {
    h.calls.push({ path, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    const ok = path !== '/v1/push/phone' || h.phoneStatus === 200;
    return { ok, json: async () => h.answer };
  },
}));

const soon = (id: string, hours = 2) => ({ id, title: `T ${id}`, body: 'B', at: Math.floor(Date.now() / 1000) + hours * 3600 });
const card = (id: string) => ({ id, title: `T ${id}`, body: 'B', at: 1 });
const ids = () => [...h.scheduled.keys()].sort();

describe('news from Grove', () => {
  let news: typeof import('../news');
  beforeEach(async () => {
    vi.resetModules();
    h.storage.clear(); h.scheduled.clear(); h.calls.length = 0;
    Object.assign(h, { expoGo: true, allowed: true, phoneStatus: 200, answer: { cards: [], upcoming: [] } });
    h.app.expo.extra = {};
    news = await import('../news');
  });

  it('sets nothing on a phone that did not ask for alerts', async () => {
    h.answer.upcoming = [soon('a')];
    await news.refreshNews('t');
    expect(ids()).toEqual([]);
  });

  it('in Expo Go the phone sets the alerts itself, once, and drops cancelled ones', async () => {
    h.scheduled.set('morning', {});
    h.answer.upcoming = [soon('a'), soon('b')];
    expect(await news.turnNews(true, 't')).toBe(true);
    await news.refreshNews('t');
    expect(ids()).toEqual(['morning', 'news:a', 'news:b']);
    h.answer.upcoming = [soon('b')];
    await news.refreshNews('t');
    expect(ids()).toEqual(['morning', 'news:b']);
    expect(h.calls.some((c) => c.path === '/v1/push/phone')).toBe(false);
    await news.turnNews(false, 't');
    expect(ids()).toEqual(['morning']);
  });

  it('in a real build the server sends them, so the phone never shows one twice', async () => {
    Object.assign(h, { expoGo: false });
    h.app.expo.extra = { eas: { projectId: 'p' } };
    h.answer.upcoming = [soon('a')];
    await news.turnNews(true, 't');
    expect(ids()).toEqual([]);
    expect(h.calls.find((c) => c.path === '/v1/push/phone')?.body).toEqual({ token: h.address });
    const { tellSigningOut } = await import('../signingOut');
    expect(await tellSigningOut()).toBe(h.address);
  });

  it('falls back to its own alerts when the server refuses the phone', async () => {
    Object.assign(h, { expoGo: false, phoneStatus: 403 });
    h.app.expo.extra = { eas: { projectId: 'p' } };
    h.answer.upcoming = [soon('a')];
    await news.turnNews(true, 't');
    expect(ids()).toEqual(['news:a']);
  });

  it('stays off when the phone says no', async () => {
    h.allowed = false;
    h.answer.upcoming = [soon('a')];
    expect(await news.turnNews(true, 't')).toBe(false);
    await news.refreshNews('t');
    expect(ids()).toEqual([]);
  });

  it('a closed card never comes back, even if the server never heard', async () => {
    h.answer.cards = [card('a'), card('b')];
    await news.refreshNews('t');
    await news.closeNews('a', 't');
    await news.refreshNews('t');
    expect(JSON.parse(h.storage.get('@workout_app_news')!).closed).toEqual(['a']);
    expect(h.calls.filter((c) => c.path === '/v1/announcements/a/seen')[0].body).toEqual({ closed: true });
  });
});
