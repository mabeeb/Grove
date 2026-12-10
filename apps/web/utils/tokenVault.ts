// Where the sign-in (user id and access token) is kept in a web browser: the browser's storage for
// this site, as before. A browser has no keychain an app can use; phones use tokenVault.native.ts
// (the iPhone Keychain or Android Keystore), which the app bundler picks on iOS and Android.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './storage';

export async function readAuthRecord<T>(): Promise<T | null> {
  const text = await AsyncStorage.getItem(STORAGE_KEYS.AUTH);
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function writeAuthRecord(value: object): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(value));
}

export async function deleteAuthRecord(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEYS.AUTH);
}
