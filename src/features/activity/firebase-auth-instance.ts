import { getItemAsync, setItemAsync, deleteItemAsync } from 'expo-secure-store';
import * as authSdk from 'firebase/auth';
import { getFirebaseApp } from './firebase-app';

function storageKey(key: string) {
  return 'dayly.sdk.' + key.replace(/[^a-zA-Z0-9_-]/g, character => `.${character.charCodeAt(0)}.`);
}

const secureStorage = {
  getItem: (key: string) => getItemAsync(storageKey(key)),
  setItem: (key: string, value: string) => setItemAsync(storageKey(key), value),
  removeItem: (key: string) => deleteItemAsync(storageKey(key)),
};

// Metro uses Firebase's React Native export. Its shared web types omit this helper.
const nativeAuth = authSdk as typeof authSdk & {
  getReactNativePersistence: (storage: typeof secureStorage) => authSdk.Persistence;
};
let auth: authSdk.Auth | undefined;

export function getFirebaseAuth() {
  return auth ??= authSdk.initializeAuth(getFirebaseApp(), {
    persistence: nativeAuth.getReactNativePersistence(secureStorage),
  });
}
