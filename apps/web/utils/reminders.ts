import { Platform } from 'expo';
import * as Notifications from 'expo-notifications';
import { FormattedScheduleDay, localIsoDate, PlanResult, UserAnswers } from './planEngine';
import { whenForgetting } from './signingOut';
import { getData, saveData, STORAGE_KEYS } from './storage';
import {
  canGetPhotoReminder,
  getPhotoSettings,
  getProgressPhotos,
  nextPhotoDate,
} from './photos';
import {
  buildTipContext,
  getTipForToday,
  getTipHistory,
  getTipLibrary,
  TipCheckinState,
  TipHistory,
} from './tips';

export interface ReminderSettings {
  morning: boolean;
  checkin: boolean;
  /** The hour they come, 5 to 11 in the morning. 8 until the person chooses (19 Dec 2026). */
  hour?: number;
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

export const REMINDER_HOURS = [5, 6, 7, 8, 9, 10, 11];
const reminderHour = (hour: unknown) => (REMINDER_HOURS.includes(hour as number) ? (hour as number) : 8);
/** "8:00 am" */
export const hourText = (hour: unknown) => `${reminderHour(hour)}:00 am`;

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { morning: false, checkin: false };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Alerts for announcements (utils/news.ts) start with this; setting the week's reminders leaves them. */
export const NEWS_ALERT = 'news:';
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
  return { morning: saved.morning === true, checkin: saved.checkin === true, hour: reminderHour(saved.hour) };
}

export async function loadReminderSettings(): Promise<ReminderSettings> {
  return (await getSavedReminderSettings()) || { ...DEFAULT_REMINDER_SETTINGS };
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await saveData(STORAGE_KEYS.REMINDERS, {
    morning: settings.morning === true,
    checkin: settings.checkin === true,
    hour: reminderHour(settings.hour),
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

export function nextMorningDates(now: Date = new Date(), count = 7, hour = 8): Date[] {
  const dates: Date[] = [];
  for (let offset = 0; dates.length < count; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, 0, 0, 0);
    if (date.getTime() >= now.getTime()) dates.push(date);
  }
  return dates;
}

export function previousIsoDate(now: Date = new Date()): string {
  return localIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

export function reminderCopyForDay(
  day: FormattedScheduleDay | undefined,
  tip?: { title: string; text: string } | null,
): { title: string; body: string } {
  const base = day
    ? {
      title: day.name,
      body: `Your ${Math.round(day.minutes)} min session is ready. Check in first so it fits how you feel.`,
    }
    : {
      title: 'Rest day',
      body: 'Rest day. A 1-minute check-in keeps your streak on track.',
    };
  if (tip) {
    return {
      title: tip.title,
      body: `${tip.text}\n\n${base.body}`,
    };
  }
  return base;
}

export async function scheduleWeek(
  plan: Pick<PlanResult, 'status' | 'schedule'> | null | undefined,
  settings: ReminderSettings
): Promise<void> {
  if (isWeb()) return;
  setHandler();
  for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!identifier.startsWith(NEWS_ALERT)) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (!settings.morning && !settings.checkin) return;
  if (!plan || plan.status !== 'plan') return;

  const schedule = plan.schedule || [];
  const [answers, lastCheckIn, history] = await Promise.all([
    getData<UserAnswers>(STORAGE_KEYS.USER_ANSWERS),
    getData<TipCheckinState>('@workout_app_last_checkin').catch(() => null),
    getTipHistory().catch(() => ({ shown: {} } as TipHistory)),
  ]);
  const tipHistory: TipHistory = history || { shown: {} };
  const usedTipIds = new Set(Object.values(tipHistory.shown));
  const tipLibrary = getTipLibrary();
  for (const date of nextMorningDates(new Date(), 7, reminderHour(settings.hour))) {
    const weekday = weekdayForDate(date);
    const day = schedule.find((item) => item.weekday === weekday);
    const context = buildTipContext({
      answers: answers || ({} as UserAnswers),
      plan: plan as PlanResult,
      workout: Boolean(day),
      lastCheckIn,
      now: date,
    });
    const dateKey = localIsoDate(date);
    const availableLibrary = tipHistory.shown[dateKey]
      ? tipLibrary
      : {
        ...tipLibrary,
        tips: tipLibrary.tips.filter((item) => !usedTipIds.has(item.id)),
      };
    const tip = getTipForToday(context, date, tipHistory, availableLibrary);
    if (tip) {
      usedTipIds.add(tip.id);
      tipHistory.shown[dateKey] = tip.id;
    }
    const content = reminderCopyForDay(day, tip);
    await Notifications.scheduleNotificationAsync({
      content: { title: content.title, body: content.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
      },
    });
  }

  const [photoSettings, photos] = await Promise.all([getPhotoSettings(), getProgressPhotos()]);
  if (photoSettings.enabled && canGetPhotoReminder(answers)) {
    const dueIso = nextPhotoDate(photos);
    if (photoSettings.lastSkipped !== dueIso) {
      const [year, month, dayNumber] = dueIso.split('-').map(Number);
      const dueDate = new Date(year, month - 1, dayNumber, reminderHour(settings.hour), 0, 0, 0);
      if (dueDate.getTime() > Date.now()) {
        await Notifications.scheduleNotificationAsync({
          content: { title: 'Progress photo day', body: 'Front, left side and right side in one album. Same place and light.' },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: dueDate,
          },
        });
      }
    }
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
  hour?: number;
}): MorningSheetDecision | null {
  const { now, todayIso, lastShownDate, doneToday, onHold, session, lastCheckin } = input;
  if (now.getHours() < reminderHour(input.hour) || lastShownDate === todayIso || doneToday || onHold) return null;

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

// The next person on this phone must not get reminders for someone else's plan.
whenForgetting(() => scheduleWeek(null, DEFAULT_REMINDER_SETTINGS));
