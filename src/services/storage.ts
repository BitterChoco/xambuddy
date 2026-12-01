import AsyncStorage from "@react-native-async-storage/async-storage";

export const storage = AsyncStorage;

/** Stable key/value storage boundary used by app features. */
export async function getStoredValue(key: string): Promise<string | null> {
  return AsyncStorage.getItem(key);
}

export async function setStoredValue(
  key: string,
  value: string,
): Promise<void> {
  await AsyncStorage.setItem(key, value);
}

export async function removeStoredValue(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}

export async function getStoredJson<T>(key: string): Promise<T | null> {
  const value = await AsyncStorage.getItem(key);
  if (value === null) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export async function setStoredJson<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getStoredNumber(
  key: string,
  fallback = 0,
): Promise<number> {
  const value = await AsyncStorage.getItem(key);
  if (value === null) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}

export async function setStoredNumber(
  key: string,
  value: number,
): Promise<void> {
  await AsyncStorage.setItem(key, String(value));
}
