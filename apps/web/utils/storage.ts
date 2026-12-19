import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  USER_ANSWERS: '@workout_app_answers',
  CURRENT_PLAN: '@workout_app_plan',
  PLAN_METADATA: '@workout_app_plan_metadata',
  AVATAR: '@workout_app_avatar',            // the avatar's look (not a health answer)
  ACTIVITY: '@workout_app_activity',        // streaks: start day, finished days, protected days
  STREAKS_CACHE: '@workout_app_streaks',    // the last streak result, for offline use
  TODAY_OVERRIDE: '@workout_app_today_override', // today-only changes (D1-D7); never mutates the weekly plan
  AUTH: '@workout_app_auth',                // user id and access token once the user signs in
  PROGRESSION_STATE: '@workout_app_progression_state',
  PROGRESSION_CLIENT_ID: '@workout_app_progression_client_id',
  LAST_REVIEWED_WEEK: '@workout_app_last_reviewed_week',
  LAST_RETURN_HANDLED: '@workout_app_last_return_handled',
  LESSON_PROGRESS: '@workout_app_lesson_progress',
  PENDING_HARDER: '@workout_app_pending_harder',
  REMINDERS: '@workout_app_reminders',
  SETTINGS: '@workout_app_settings',        // Me › Settings (utils/settings.ts)
  MORNING_SHEET_SHOWN: '@workout_app_morning_sheet_shown',
  TIPS: '@workout_app_tips',
  PHOTOS: '@workout_app_progress_photos',
  PHOTO_SETTINGS: '@workout_app_photo_settings',
  FOOD_RECENTS: '@workout_app_food_recents',
  RUNS: '@workout_app_runs',
  POINTS: '@workout_app_points',            // points ledger (Batch D): each award once, weekly limits
};

// Called after every successful local save. Account sync uses this so it
// catches every change, however it was made, without touching each caller.
type StorageWriteListener = (key: string, value: any) => void;
const writeListeners = new Set<StorageWriteListener>();

export const onStorageWrite = (listener: StorageWriteListener): (() => void) => {
  writeListeners.add(listener);
  return () => {
    writeListeners.delete(listener);
  };
};

// Save a key-value pair
export const saveData = async (key: string, value: any): Promise<void> => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
    writeListeners.forEach((listener) => {
      try {
        listener(key, value);
      } catch (e) {
        console.error('Storage listener failed', e);
      }
    });
  } catch (e) {
    console.error('Error saving data to local storage', e);
    throw e;
  }
};

// Retrieve data by key
export const getData = async <T = any>(key: string): Promise<T | null> => {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    return jsonValue != null ? JSON.parse(jsonValue) : null;
  } catch (e) {
    console.error('Error reading data from local storage', e);
    throw e;
  }
};

// Remove a key
export const removeData = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
  } catch (e) {
    console.error('Error removing data from local storage', e);
    throw e;
  }
};

export { STORAGE_KEYS };