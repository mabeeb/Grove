import { Platform } from 'expo';
import * as Notifications from 'expo-notifications';
import { FormattedScheduleDay, localIsoDate, PlanResult } from './planEngine';
import { getData, saveData, STORAGE_KEYS } from './storage';

export interface ReminderSettings {
  morning: boolean;
  checkin: boolean;
}

export interface ReminderCheckin {
  date?: string;
  body?: string;
  energy?: number | null;
  evaluated_for_today?: boolean;
  rest_day?: boolean;
  safety_stop?: boolean;
}

export interface MorningSheetDecision {
  kind: 'session' | 'checked_in' | 'rest' | 'checked_in_rest' | 'yesterday_stop';
  say: string;
  mainLabel: 'Check in' | 'Start workout' | null;
  mainAction: 'checkin' | 'workout' | null;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { morning: false, checkin: false };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
let handlerSet = false;

function isWeb(): boolean {
  return Platform.OS === 'web';
}

function setHandler(): void {
  if (handlerSet) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  handlerSet = true;
}

export async function getSavedReminderSettings(): Promise<ReminderSettings | null> {
  const saved = await getData<Partial<ReminderSettings>>(STORAGE_KEYS.REMINDERS);
  if (!saved || typeof saved !== 'object') return null;
  return { morning: saved.morning === true, checkin: saved.checkin === true };
}

export async function loadReminderSettings(): Promise<ReminderSettings> {
  return (await getSavedReminderSettings()) || { ...DEFAULT_REMINDER_SETTINGS };
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await saveData(STORAGE_KEYS.REMINDERS, {
    morning: settings.morning === true,
    checkin: settings.checkin === true,
  });
}

function hasPermission(status: Notifications.NotificationPermissionsStatus): boolean {
  return status.granted || status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function requestReminderPermission(): Promise<boolean> {
  if (isWeb()) return false;
  setHandler();
  const existing = await Notifications.getPermissionsAsync();
  if (hasPermission(existing)) return true;
  const next = await Notifications.requestPermissionsAsync();
  return hasPermission(next);
}

export async function notificationPermissionDenied(): Promise<boolean> {
  if (isWeb()) return false;
  const status = await Notifications.getPermissionsAsync();
  return !hasPermission(status) && (
    status.status === 'denied' ||
    status.ios?.status === Notifications.IosAuthorizationStatus.DENIED ||
    !status.canAskAgain
  );
}

export function weekdayForDate(date: Date): string {
  return WEEKDAYS[(date.getDay() + 6) % 7];
}

export function nextMorningDates(now: Date = new Date(), count = 7): Date[] {
  const dates: Date[] = [];
  for (let offset = 0; dates.length < count; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 8, 0, 0, 0);
    if (date.getTime() >= now.getTime()) dates.push(date);
  }
  return dates;
}

export function previousIsoDate(now: Date = new Date()): string {
  return localIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

export function reminderCopyForDay(day: FormattedScheduleDay | undefined): { title: string; body: string } {
  if (day) {
    return {
      title: day.name,
      body: `Your ${Math.round(day.minutes)} min session is ready. Check in first so it fits how you feel.`,
    };
  }
  return {
    title: 'Rest day',
    body: 'Rest day. A 1-minute check-in keeps your streak on track.',
  };
}

export async function scheduleWeek(
  plan: Pick<PlanResult, 'status' | 'schedule'> | null | undefined,
  settings: ReminderSettings
): Promise<void> {
  if (isWeb()) return;
  setHandler();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!settings.morning && !settings.checkin) return;
  if (!plan || plan.status !== 'plan') return;

  const schedule = plan.schedule || [];
  for (const date of nextMorningDates()) {
    const weekday = weekdayForDate(date);
    const day = schedule.find((item) => item.weekday === weekday);
    const content = reminderCopyForDay(day);
    await Notifications.scheduleNotificationAsync({
      content: { title: content.title, body: content.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
      },
    });
  }
}

export async function rescheduleReminders(): Promise<void> {
  if (isWeb()) return;
  const [plan, settings] = await Promise.all([
    getData<PlanResult>(STORAGE_KEYS.CURRENT_PLAN),
    loadReminderSettings(),
  ]);
  await scheduleWeek(plan, settings);
}

export async function getMorningSheetShown(): Promise<string | null> {
  return getData<string>(STORAGE_KEYS.MORNING_SHEET_SHOWN);
}

export async function markMorningSheetShown(isoDate: string = localIsoDate()): Promise<void> {
  await saveData(STORAGE_KEYS.MORNING_SHEET_SHOWN, isoDate);
}

export function getMorningSheetDecision(input: {
  now: Date;
  todayIso: string;
  lastShownDate: string | null;
  doneToday: boolean;
  onHold: boolean;
  session: FormattedScheduleDay | null;
  lastCheckin: ReminderCheckin | null;
}): MorningSheetDecision | null {
  const { now, todayIso, lastShownDate, doneToday, onHold, session, lastCheckin } = input;
  if (now.getHours() < 8 || lastShownDate === todayIso || doneToday || onHold) return null;

  const todayCheckin = lastCheckin?.date === todayIso ? lastCheckin : null;
  const yesterdayCheckin = lastCheckin?.date === previousIsoDate(now) ? lastCheckin : null;
  if (
    yesterdayCheckin &&
    (yesterdayCheckin.body === 'pain' ||
      yesterdayCheckin.body === 'unwell' ||
      yesterdayCheckin.rest_day === true ||
      yesterdayCheckin.safety_stop === true)
  ) {
    return {
      kind: 'yesterday_stop',
      say: 'How are you feeling today?',
      mainLabel: 'Check in',
      mainAction: 'checkin',
    };
  }

  if (todayCheckin?.rest_day === true || todayCheckin?.safety_stop === true) {
    return {
      kind: 'checked_in_rest',
      say: 'Rest day for your health. Your streak is safe.',
      mainLabel: null,
      mainAction: null,
    };
  }

  if (!session) {
    return { kind: 'rest', say: 'Today: Rest day', mainLabel: null, mainAction: null };
  }

  const todayLine = `Today: ${session.name}, ${Math.round(session.minutes)} min`;
  if (todayCheckin?.evaluated_for_today === true || todayCheckin?.date === todayIso) {
    return { kind: 'checked_in', say: todayLine, mainLabel: 'Start workout', mainAction: 'workout' };
  }
  return { kind: 'session', say: todayLine, mainLabel: 'Check in', mainAction: 'checkin' };
}
