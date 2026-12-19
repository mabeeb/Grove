import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const platform = vi.hoisted(() => ({ OS: 'ios' }));
const notifications = vi.hoisted(() => ({
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(),
  requestPermissionsAsync: vi.fn(),
  getAllScheduledNotificationsAsync: vi.fn(async () => [{ identifier: 'old' }, { identifier: 'news:ann_1' }]),
  cancelScheduledNotificationAsync: vi.fn(async () => {}),
  scheduleNotificationAsync: vi.fn(async () => 'notification-id'),
  IosAuthorizationStatus: { DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date', DAILY: 'daily' },
}));

const mockStorage = new Map<string, string>();
vi.mock('expo', () => ({ Platform: platform }));
vi.mock('react-native', () => ({ Platform: platform }));
vi.mock('expo-notifications', () => notifications);
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, value: string) => { mockStorage.set(key, value); }),
    removeItem: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
}));

import {
  getMorningSheetDecision,
  getSavedReminderSettings,
  loadReminderSettings,
  nextMorningDates,
  notificationPermissionDenied,
  reminderCopyForDay,
  requestReminderPermission,
  saveReminderSettings,
  scheduleWeek,
} from '../reminders';

const granted = {
  granted: true,
  status: 'granted',
  canAskAgain: true,
  expires: 'never',
  ios: { status: notifications.IosAuthorizationStatus.AUTHORIZED },
};
const denied = {
  granted: false,
  status: 'denied',
  canAskAgain: false,
  expires: 'never',
  ios: { status: notifications.IosAuthorizationStatus.DENIED },
};

const plan = {
  status: 'plan' as const,
  schedule: [
    { weekday: 'Mon', name: 'Strength', minutes: 20 },
    { weekday: 'Wed', name: 'Balance', minutes: 15 },
  ],
} as any;

const session = { weekday: 'Sun', name: 'Strength', minutes: 20 } as any;

const baseInput = () => ({
  now: new Date(2026, 10, 29, 8, 0, 0, 0),
  todayIso: '2026-11-29',
  lastShownDate: null,
  doneToday: false,
  onHold: false,
  session,
  lastCheckin: null,
});

beforeEach(() => {
  platform.OS = 'ios';
  mockStorage.clear();
  vi.clearAllMocks();
  notifications.getPermissionsAsync.mockResolvedValue(granted);
  notifications.requestPermissionsAsync.mockResolvedValue(granted);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('reminder settings', () => {
  it('starts with both reminders off and saves a choice', async () => {
    expect(await getSavedReminderSettings()).toBeNull();
    expect(await loadReminderSettings()).toEqual({ morning: false, checkin: false });
    await saveReminderSettings({ morning: true, checkin: false });
    expect(await getSavedReminderSettings()).toEqual({ morning: true, checkin: false, hour: 8 });
    expect(await loadReminderSettings()).toEqual({ morning: true, checkin: false, hour: 8 });
  });
});

describe('permissions', () => {
  it('uses an existing grant without asking again', async () => {
    expect(await requestReminderPermission()).toBe(true);
    expect(notifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(await notificationPermissionDenied()).toBe(false);
  });

  it('asks when permission is not granted', async () => {
    notifications.getPermissionsAsync.mockResolvedValue({ ...granted, granted: false });
    notifications.requestPermissionsAsync.mockResolvedValue(granted);
    expect(await requestReminderPermission()).toBe(true);
    expect(notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('reports denied phone settings', async () => {
    notifications.getPermissionsAsync.mockResolvedValue(denied);
    expect(await notificationPermissionDenied()).toBe(true);
  });
});

describe('scheduleWeek', () => {
  it('schedules seven 8:00 notifications with one per morning', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 29, 9, 30, 0, 0));
    await scheduleWeek(plan, { morning: true, checkin: true });
    expect(notifications.cancelScheduledNotificationAsync.mock.calls).toEqual([['old']]); // never an announcement
    expect(notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(7);
    const calls = notifications.scheduleNotificationAsync.mock.calls as any[];
    expect(calls.map((call) => call[0].trigger.date.getHours())).toEqual([8, 8, 8, 8, 8, 8, 8]);
    expect(calls.map((call) => call[0].trigger.date.getDate())).toEqual([30, 1, 2, 3, 4, 5, 6]);
    expect(calls[0][0].content.body).toContain('Your 20 min session is ready. Check in first so it fits how you feel.');
    expect(calls[1][0].content.body).toContain('Rest day. A 1-minute check-in keeps your streak on track.');
    expect(new Set(calls.map((call) => call[0].content.title)).size).toBe(7);
    expect(new Set(calls.map((call) => call[0].content.body)).size).toBe(7);
  });

  it('comes at the hour the person chose', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 29, 5, 30, 0, 0));
    await scheduleWeek(plan, { morning: true, checkin: true, hour: 6 });
    const dates = (notifications.scheduleNotificationAsync.mock.calls as any[]).map((call) => call[0].trigger.date as Date);
    expect([dates[0].getDate(), dates[0].getHours()]).toEqual([29, 6]);
    expect(getMorningSheetDecision({ ...baseInput(), now: new Date(2026, 10, 29, 6, 30), hour: 7 })).toBeNull();
    expect(getMorningSheetDecision({ ...baseInput(), now: new Date(2026, 10, 29, 7, 30), hour: 7 })?.mainAction).toBe('checkin');
  });

  it('cancels earlier reminders when both settings are off', async () => {
    await scheduleWeek(plan, { morning: false, checkin: false });
    expect(notifications.cancelScheduledNotificationAsync.mock.calls).toEqual([['old']]); // never an announcement
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('does nothing on the web', async () => {
    platform.OS = 'web';
    await scheduleWeek(plan, { morning: true, checkin: true });
    expect(notifications.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });
});

describe('reminder copy', () => {
  it('uses the tip as the headline and keeps the full tip in the body', () => {
    expect(reminderCopyForDay(session, { title: 'Example tip', text: 'Example tip text.' })).toEqual({
      title: 'Example tip',
      body: 'Example tip text.\n\nYour 20 min session is ready. Check in first so it fits how you feel.',
    });
  });
});

describe('morning dates', () => {
  it('starts with the next 8:00 morning', () => {
    const dates = nextMorningDates(new Date(2026, 10, 29, 9, 30, 0, 0));
    expect(dates).toHaveLength(7);
    expect(dates[0].getFullYear()).toBe(2026);
    expect(dates[0].getMonth()).toBe(10);
    expect(dates[0].getDate()).toBe(30);
    expect(dates[0].getHours()).toBe(8);
  });
});

describe('morning sheet', () => {
  it('opens at 8:00 with one main action', () => {
    expect(getMorningSheetDecision(baseInput())).toEqual({
      kind: 'session',
      say: 'Today: Strength, 20 min',
      mainLabel: 'Check in',
      mainAction: 'checkin',
    });
  });

  it('waits for 8:00 and shows once a day', () => {
    expect(getMorningSheetDecision({ ...baseInput(), now: new Date(2026, 10, 29, 7, 59) })).toBeNull();
    expect(getMorningSheetDecision({ ...baseInput(), lastShownDate: '2026-11-29' })).toBeNull();
  });

  it('never opens over the on-hold card or after today is done', () => {
    expect(getMorningSheetDecision({ ...baseInput(), onHold: true })).toBeNull();
    expect(getMorningSheetDecision({ ...baseInput(), doneToday: true })).toBeNull();
  });

  it('offers the workout once checked in', () => {
    const decision = getMorningSheetDecision({
      ...baseInput(),
      lastCheckin: { date: '2026-11-29', body: 'fine', energy: 4, evaluated_for_today: true },
    });
    expect(decision?.mainLabel).toBe('Start workout');
    expect(decision?.mainAction).toBe('workout');
  });

  it('shows a check-in rest day with no workout button', () => {
    const decision = getMorningSheetDecision({
      ...baseInput(),
      session: null,
      lastCheckin: { date: '2026-11-29', body: 'unwell', evaluated_for_today: true, rest_day: true },
    });
    expect(decision?.say).toBe('Rest day for your health. Your streak is safe.');
    expect(decision?.mainLabel).toBeNull();
  });

  it('asks how you feel after yesterday pain or safety stop', () => {
    const decision = getMorningSheetDecision({
      ...baseInput(),
      lastCheckin: { date: '2026-11-28', body: 'pain', safety_stop: true },
    });
    expect(decision?.kind).toBe('yesterday_stop');
    expect(decision?.say).toBe('How are you feeling today?');
    expect(decision?.mainLabel).toBe('Check in');
    expect(decision?.mainAction).toBe('checkin');
  });
});
