import { browserSessionPersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirebaseApp } from './firebase-app';

let auth: Auth | undefined;

export function getFirebaseAuth() {
  return auth ??= initializeAuth(getFirebaseApp(), { persistence: browserSessionPersistence });
}
