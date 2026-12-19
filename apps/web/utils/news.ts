// News from Grove (admin, Announcements): cards on Today and, if the person wants them, alerts outside
// the app like any other notification.
//
// A real build of Grove gets alerts from the server (Expo push). Expo Go can't, so there the phone sets
// the announcements still to come as its own alerts each time the app opens. Those show with the app
// closed too, but only for announcements scheduled before it was last opened.
import { isRunningInExpoGo, Platform } from 'expo';
import * as Notifications from 'expo-notifications';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import appJson from '../app.json';
import { authFetch } from './auth';
import { API_BASE_URL } from './planEngine';
import { NEWS_ALERT, requestReminderPermission } from './reminders';
import { whenSigningOut } from './signingOut';
import { getData, saveData } from './storage';

export interface NewsCard { id: string; title: string; body: string; at: number }
interface Saved {
  on: boolean;
  token: string | null; // this phone's push address, once the server has it
  closed: string[]; // cards closed here: works offline, and for teens nothing is sent
}
interface State { cards: NewsCard[]; on: boolean }

const KEY = '@workout_app_news'; // this phone only: permission belongs to the phone, not the account
const CHANNEL = 'news';
const NOTHING: Saved = { on: false, token: null, closed: [] };

let state: State = { cards: [], on: false };
const listeners = new Set<() => void>();
const seenNow = new Set<string>();
function show(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((tell) => tell());
}

async function load(): Promise<Saved> {
  return { ...NOTHING, ...(await getData<Saved>(KEY).catch(() => null)) };
}

// One at a time: closing a card, the switch and a refresh can happen together.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

const call = (path: string, token: string, method: string, body?: object) =>
  authFetch(`${API_BASE_URL}${path}`, token, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

function projectId(): string | null {
  return (appJson as any).expo.extra?.eas?.projectId ?? null;
}

/** The push address, or null where push can't work (the web, Expo Go, no Expo project yet). */
async function pushAddress(): Promise<string | null> {
  const id = projectId();
  if (Platform.OS === 'web' || isRunningInExpoGo() || !id) return null;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
  } catch {
    return null;
  }
}

/** Set the alerts still to come on this phone, and drop the ones that were cancelled. */
async function setLocalAlerts(upcoming: NewsCard[]): Promise<void> {
  if (Platform.OS === 'web') return;
  const wanted = new Map(upcoming.map((n) => [`${NEWS_ALERT}${n.id}`, n]));
  for (const { identifier } of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!identifier.startsWith(NEWS_ALERT)) continue;
    if (!wanted.delete(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  for (const [identifier, n] of wanted) {
    if (n.at * 1000 <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: n.title, body: n.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.at * 1000), channelId: CHANNEL },
    });
  }
}

/** Server alerts where they work, otherwise the phone's own. */
async function setUpAlerts(saved: Saved, accessToken: string, upcoming: NewsCard[]): Promise<Saved> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'News from Grove', importance: Notifications.AndroidImportance.DEFAULT });
    // For people who also work for Grove: a request is waiting (apps/api/staff_alerts.py). Rings like a message.
    await Notifications.setNotificationChannelAsync('staff', { name: 'Grove staff requests', importance: Notifications.AndroidImportance.MAX, sound: 'default', vibrationPattern: [0, 300, 150, 300, 150, 300] });
  }
  const address = await pushAddress();
  const registered = address
    ? (await call('/v1/push/phone', accessToken, 'PUT', { token: address }).catch(() => null))?.ok === true
    : false;
  await setLocalAlerts(registered ? [] : upcoming);
  return { ...saved, token: registered ? address : null };
}

export function refreshNews(accessToken: string): Promise<void> {
  return inTurn(async () => {
    const saved = await load();
    show({ on: saved.on });
    const res = await call('/v1/announcements', accessToken, 'GET').catch(() => null);
    if (!res?.ok) return; // offline: the cards and alerts already here stay
    const { cards, upcoming } = (await res.json()) as { cards: NewsCard[]; upcoming: NewsCard[] };
    show({ cards: cards.filter((c) => !saved.closed.includes(c.id)) });
    if (saved.on) await saveData(KEY, await setUpAlerts(saved, accessToken, upcoming));
  });
}

/** The switch in Me. False when the phone's own settings say no. */
export async function turnNews(on: boolean, accessToken: string): Promise<boolean> {
  if (on && !(await requestReminderPermission().catch(() => false))) return false;
  await inTurn(async () => {
    const saved = await load();
    if (!on) {
      await setLocalAlerts([]);
      if (saved.token) await call('/v1/push/phone/remove', accessToken, 'POST', { token: saved.token }).catch(() => null);
    }
    await saveData(KEY, { ...saved, on, token: on ? saved.token : null });
    show({ on });
  });
  if (on) await refreshNews(accessToken);
  return true;
}

export function closeNews(id: string, accessToken: string): Promise<void> {
  show({ cards: state.cards.filter((c) => c.id !== id) });
  return inTurn(async () => {
    const saved = await load();
    await saveData(KEY, { ...saved, closed: [...saved.closed, id].slice(-100) });
    await call(`/v1/announcements/${id}/seen`, accessToken, 'POST', { closed: true }).catch(() => null);
  });
}

export function newsWasSeen(id: string, accessToken: string) {
  if (seenNow.has(id)) return;
  seenNow.add(id);
  void call(`/v1/announcements/${id}/seen`, accessToken, 'POST', { closed: false }).catch(() => {});
}

/** Signing out: no more alerts here. Returns this phone's push address, so the server forgets it too. */
function forgetNews(): Promise<string | null> {
  return inTurn(async () => {
    const saved = await load();
    await setLocalAlerts([]).catch(() => {});
    await saveData(KEY, NOTHING).catch(() => {});
    seenNow.clear();
    show({ cards: [], on: false });
    return saved.token;
  });
}

whenSigningOut(forgetNews);

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => { listeners.delete(tell); };
};
export function useNews(): State {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** While someone is signed in: at the start, when the app is opened again and when an alert arrives. */
export function useNewsUpdates(accessToken: string | null | undefined) {
  useEffect(() => {
    if (!accessToken) return;
    const look = () => { void refreshNews(accessToken).catch(() => {}); };
    look();
    const opened = AppState.addEventListener('change', (s) => { if (s === 'active') look(); });
    const arrived = Platform.OS === 'web' ? null : Notifications.addNotificationReceivedListener(look);
    return () => {
      opened.remove();
      arrived?.remove();
    };
  }, [accessToken]);
}
