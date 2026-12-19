// Me › Settings: how workouts behave. Saved with the account, so a new phone has them too. Reminders
// keep their own record (utils/reminders.ts).
import { useEffect, useState } from 'react';
import { Platform, Vibration } from 'react-native';
import * as Speech from 'expo-speech';
import { getData, onStorageWrite, saveData, STORAGE_KEYS } from './storage';

export const REST_CHOICES = [15, 30, 45, 60, 90];

export interface Settings {
  /** Seconds between sets. The player's own value until 19 Dec 2026 was 30. */
  rest: number;
  /** Shake the phone when a timer ends. Phones only. */
  shake: boolean;
  /** Say it out loud when a timer ends. */
  speak: boolean;
  /** Keep the screen on during a workout. */
  awake: boolean;
}

export const DEFAULT_SETTINGS: Settings = { rest: 30, shake: true, speak: false, awake: true };

/** What's saved may come from an older or newer version, so each value is checked. */
export function readSettings(saved: unknown): Settings {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Settings>;
  const yes = (value: unknown, normal: boolean) => (typeof value === 'boolean' ? value : normal);
  return {
    rest: REST_CHOICES.includes(s.rest as number) ? (s.rest as number) : DEFAULT_SETTINGS.rest,
    shake: yes(s.shake, DEFAULT_SETTINGS.shake),
    speak: yes(s.speak, DEFAULT_SETTINGS.speak),
    awake: yes(s.awake, DEFAULT_SETTINGS.awake),
  };
}

export const loadSettings = async () => readSettings(await getData(STORAGE_KEYS.SETTINGS).catch(() => null));

export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  useEffect(() => {
    let open = true;
    void loadSettings().then((s) => { if (open) setSettings(s); });
    const stop = onStorageWrite((key, value) => { if (key === STORAGE_KEYS.SETTINGS) setSettings(readSettings(value)); });
    return () => { open = false; stop(); };
  }, []);
  const change = (part: Partial<Settings>) => {
    const next = { ...settings, ...part };
    setSettings(next);
    void saveData(STORAGE_KEYS.SETTINGS, next).catch(() => {});
  };
  return [settings, change];
}

/** A timer reached zero. Never throws: a phone without a voice must not stop a workout. */
export function timerEnded({ shake, speak }: Pick<Settings, 'shake' | 'speak'>, words: string) {
  if (shake && Platform.OS !== 'web') Vibration.vibrate(400);
  if (speak) {
    try {
      Speech.speak(words, { rate: 0.95 });
    } catch {
      // No voice here.
    }
  }
}
