import { getApp, getApps, initializeApp } from 'firebase/app';

export function getFirebaseApp() {
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim();
  const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  if (!apiKey || !projectId) throw new Error('Firebase тохиргоо дутуу байна.');
  return getApps().length ? getApp() : initializeApp({ apiKey, projectId });
}
