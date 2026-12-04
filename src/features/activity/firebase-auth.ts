import {
  createUserWithEmailAndPassword, reload, signInWithEmailAndPassword, signOut, updateProfile, type User,
} from 'firebase/auth';
import { getFirebaseAuth } from './firebase-auth-instance';

export type Account = { id: string; name: string; email: string; photoURL?: string };
type Credentials = { email: string; password: string; name?: string };

export class FirebaseAuthError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
  }

  get sessionExpired() {
    return ['auth/invalid-user-token', 'auth/user-token-expired', 'auth/user-disabled', 'auth/user-not-found', 'auth/no-current-user'].includes(this.code);
  }
}

function firebaseError(error: unknown) {
  if (error instanceof FirebaseAuthError) return error;
  const code = error && typeof error === 'object' && 'code' in error && typeof error.code === 'string' ? error.code : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return new FirebaseAuthError(code, 'Энэ имэйл бүртгэлтэй байна.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new FirebaseAuthError(code, 'Имэйл эсвэл нууц үг буруу байна.');
    case 'auth/user-disabled':
      return new FirebaseAuthError(code, 'Энэ аккаунтыг идэвхгүй болгосон байна.');
    case 'auth/invalid-email':
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return new FirebaseAuthError(code, 'Имэйл болон нууц үгээ шалгана уу.');
    case 'auth/too-many-requests':
      return new FirebaseAuthError(code, 'Хэт олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу.');
    case 'auth/network-request-failed':
      return new FirebaseAuthError(code, 'Firebase-тэй холбогдож чадсангүй.');
    default:
      return new FirebaseAuthError(code, 'Firebase хүсэлтийг боловсруулж чадсангүй.');
  }
}

function profile(user: User): Account {
  if (!user.email) throw new Error('Firebase профайлын хариу буруу байна.');
  return { id: user.uid, email: user.email, name: user.displayName?.trim() || user.email.split('@')[0].slice(0, 24), ...(user.photoURL ? { photoURL: user.photoURL } : {}) };
}

function validatedName(name?: string) {
  const displayName = name?.trim();
  if (!displayName || displayName.length > 24) throw new Error('Нэрээ 1–24 тэмдэгтээр оруулна уу.');
  return displayName;
}

function validatedCredentials({ email, password }: Credentials) {
  email = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) {
    throw new Error('Имэйлээ шалгаж, 8–128 тэмдэгттэй нууц үг оруулна уу.');
  }
  return { email, password };
}

export async function registerFirebaseAccount(credentials: Credentials) {
  const { email, password } = validatedCredentials(credentials);
  const displayName = validatedName(credentials.name);
  try {
    const auth = getFirebaseAuth();
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await updateProfile(user, { displayName });
    } finally {
      await signOut(auth);
    }
  } catch (error) {
    throw firebaseError(error);
  }
}

export async function loginFirebaseAccount(credentials: Credentials): Promise<Account> {
  const { email, password } = validatedCredentials(credentials);
  try {
    const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
    return profile(user);
  } catch (error) {
    throw firebaseError(error);
  }
}

export async function endFirebaseSession() {
  await signOut(getFirebaseAuth());
}

async function currentUser() {
  const auth = getFirebaseAuth();
  await auth.authStateReady();
  return auth.currentUser;
}

export async function restoreFirebaseAccount() {
  const user = await currentUser();
  return user ? profile(user) : null;
}

async function requireUser() {
  const user = await currentUser();
  if (!user) throw new FirebaseAuthError('auth/no-current-user', 'Дахин нэвтэрнэ үү.');
  return user;
}

export async function readFirebaseProfile() {
  try {
    const user = await requireUser();
    await reload(user);
    return profile(user);
  } catch (error) {
    throw firebaseError(error);
  }
}

export async function updateFirebaseProfile(name: string) {
  const displayName = validatedName(name);
  try {
    const user = await requireUser();
    await updateProfile(user, { displayName });
    return profile(user);
  } catch (error) {
    throw firebaseError(error);
  }
}
