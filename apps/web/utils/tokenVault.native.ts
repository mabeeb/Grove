// Where the sign-in (user id and access token) is kept on an iPhone or Android phone: the iPhone
// Keychain, or the Android Keystore, through expo-secure-store. Other apps can't read it, and with
// "THIS_DEVICE_ONLY" it isn't copied to backups or to a new phone, so a restored phone signs in again.
// The browser version is tokenVault.ts (a browser has no keychain an app can use).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { STORAGE_KEYS } from './storage';

// Keychain names may only use letters, digits, ".", "-" and "_".
const VAULT_KEY = 'workout_app_auth';
const VAULT_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};
// The iPhone keeps Keychain items after an app is deleted, but app storage is wiped. This mark in app
// storage shows the Keychain sign-in belongs to this install, so deleting the app also signs out.
const IN_VAULT_MARK = '@workout_app_auth_in_vault';

export async function readAuthRecord<T>(): Promise<T | null> {
  const [text, mark] = await Promise.all([
    SecureStore.getItemAsync(VAULT_KEY, VAULT_OPTIONS),
    AsyncStorage.getItem(IN_VAULT_MARK),
  ]);
  if (text && mark) {
    try {
      return JSON.parse(text) as T;
    } catch {
      // A damaged entry: drop it and sign in again.
    }
  }
  if (text) await SecureStore.deleteItemAsync(VAULT_KEY, VAULT_OPTIONS).catch(() => {});

  // A sign-in saved by an older version of the app, in plain app storage: move it once.
  const oldText = await AsyncStorage.getItem(STORAGE_KEYS.AUTH);
  if (!oldText) return null;
  let old: T;
  try {
    old = JSON.parse(oldText) as T;
  } catch {
    await AsyncStorage.removeItem(STORAGE_KEYS.AUTH).catch(() => {});
    return null;
  }
  try {
    await writeAuthRecord(old as object);
  } catch {
    // The Keychain didn't take it: leave it where it was and try again next time.
  }
  return old;
}

export async function writeAuthRecord(value: object): Promise<void> {
  await SecureStore.setItemAsync(VAULT_KEY, JSON.stringify(value), VAULT_OPTIONS);
  await AsyncStorage.setItem(IN_VAULT_MARK, '1');
  await AsyncStorage.removeItem(STORAGE_KEYS.AUTH); // never leave a plain copy behind
}

export async function deleteAuthRecord(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(VAULT_KEY, VAULT_OPTIONS),
    AsyncStorage.removeItem(IN_VAULT_MARK),
    AsyncStorage.removeItem(STORAGE_KEYS.AUTH),
  ]);
}
