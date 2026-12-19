import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ os: { OS: 'ios' }, vibrate: vi.fn(), speak: vi.fn(), store: new Map<string, string>() }));
vi.mock('react-native', () => ({ Platform: h.os, Vibration: { vibrate: h.vibrate }, Linking: { openURL: vi.fn() } }));
vi.mock('expo-speech', () => ({ speak: h.speak }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => h.store.get(k) ?? null,
    setItem: async (k: string, v: string) => { h.store.set(k, v); },
    removeItem: async (k: string) => { h.store.delete(k); },
    multiRemove: async (keys: string[]) => { keys.forEach((k) => h.store.delete(k)); },
  },
}));

import { HELP } from '../../data/help';
import { clearLocalSyncState } from '../cloudSync';
import { goodbye } from '../privacy';
import { DEFAULT_SETTINGS, readSettings, timerEnded } from '../settings';
import { whenForgetting } from '../signingOut';

beforeEach(() => { h.os.OS = 'ios'; h.vibrate.mockClear(); h.speak.mockReset(); h.store.clear(); });

describe('settings', () => {
  it('only takes values the app knows', () => {
    expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(readSettings({ rest: 5000, shake: 'yes', speak: true, awake: false })).toEqual({ rest: 30, shake: true, speak: true, awake: false });
    expect(readSettings({ rest: 90 }).rest).toBe(90);
  });

  it('tells the person the way they chose, and a missing voice never stops a workout', () => {
    timerEnded({ shake: true, speak: false }, 'Rest is over.');
    expect([h.vibrate.mock.calls.length, h.speak.mock.calls.length]).toEqual([1, 0]);
    h.speak.mockImplementation(() => { throw new Error('no voice'); });
    h.os.OS = 'web';
    expect(() => timerEnded({ shake: true, speak: true }, 'Rest is over.')).not.toThrow();
    expect(h.vibrate).toHaveBeenCalledTimes(1);
  });
});

describe('signing out on a shared phone', () => {
  it('leaves nothing about the person behind', async () => {
    const theirs = ['answers', 'plan', 'last_checkin', 'last_log', 'checkin_queue', 'workout_queue', 'progress_photos', 'settings', 'reminders', 'runs', 'streaks', 'quick_log'];
    theirs.forEach((k) => h.store.set(`@workout_app_${k}`, '{}'));
    h.store.set('@workout_app_config', '{}');
    const forget = vi.fn(async () => { throw new Error('one that fails does not stop the rest'); });
    const next = vi.fn(async () => {});
    whenForgetting(forget);
    whenForgetting(next);
    await clearLocalSyncState();
    expect([...h.store.keys()]).toEqual(['@workout_app_config']);
    expect(next).toHaveBeenCalled();
  });
});

describe('words', () => {
  it('says until when they can change their mind', () => {
    expect(goodbye({ status: 'waiting', delete_at: Date.UTC(2026, 11, 26, 12) / 1000 })).toContain('Saturday 26 December');
    expect(goodbye({ status: 'deleted' })).toContain('deleted');
  });

  it('has no question twice', () => {
    const all = HELP.flatMap((g) => g.items.map((i) => i.q));
    expect(new Set(all).size).toBe(all.length);
  });
});
