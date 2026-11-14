import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  USER_ANSWERS: '@workout_app_answers',
  CURRENT_PLAN: '@workout_app_plan',
};

// Save a key-value pair
export const saveData = async (key: string, value: any) => {
  try {
    const jsonValue = JSON.stringify(value);
    await AsyncStorage.setItem(key, jsonValue);
  } catch (e) {
    console.error('Error saving data to local storage', e);
  }
};

// Retrieve data by key
export const getData = async (key: string) => {
  try {
    const jsonValue = await AsyncStorage.getItem(key);
    return jsonValue != null ? JSON.parse(jsonValue) : null;
  } catch (e) {
    console.error('Error reading data from local storage', e);
    return null;
  }
};

export { STORAGE_KEYS };