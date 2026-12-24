/**
 * Persistent storage: SecureStore for the JWT on native, localStorage on web, AsyncStorage for the profile cache.
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'creatorbook.creator.token.v1';
const CACHE_KEY = 'creatorbook.creator.cache.v1';

/**
 * Token storage.
 *
 * SecureStore encrypts the JWT on native, while the (larger, non-sensitive)
 * profile cache stays in AsyncStorage because iOS rejects large SecureStore
 * payloads. Web uses localStorage for both since SecureStore is native-only.
 */
export async function readToken(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(TOKEN_KEY);
    }
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function writeToken(value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.setItem(TOKEN_KEY, value);
      return;
    }
    await SecureStore.setItemAsync(TOKEN_KEY, value);
  } catch {
    // Storage failures should never crash the app.
  }
}

export async function clearToken(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.removeItem(TOKEN_KEY);
      return;
    }
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Ignore.
  }
}

export async function readCache<T>(): Promise<T | null> {
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof window !== 'undefined'
          ? window.localStorage.getItem(CACHE_KEY)
          : null
        : await AsyncStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function writeCache(value: unknown): Promise<void> {
  try {
    const raw = JSON.stringify(value);
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.setItem(CACHE_KEY, raw);
      return;
    }
    await AsyncStorage.setItem(CACHE_KEY, raw);
  } catch {
    // Ignore.
  }
}

export async function clearCache(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.removeItem(CACHE_KEY);
      return;
    }
    await AsyncStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore.
  }
}

export async function clearAll(): Promise<void> {
  await Promise.all([clearToken(), clearCache()]);
}
