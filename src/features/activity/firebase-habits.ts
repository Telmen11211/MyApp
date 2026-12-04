import { doc, getDoc, getFirestore } from 'firebase/firestore/lite';
import { getFirebaseApp } from './firebase-app';
import { decodeHabits } from './api';
import catalog from './habit-catalog.json';
import { dateKey } from './model';

function getPage(value: unknown, page: number) {
  if (!value || typeof value !== 'object' || !('habits' in value) || !Array.isArray(value.habits)) {
    throw new Error('Invalid catalog');
  }
  const habits = decodeHabits({ habits: value.habits.map(habit => ({ ...habit, created: dateKey() })) });
  if (!habits.length) return [];
  const start = (page % Math.ceil(habits.length / 3)) * 3;
  return habits.slice(start, start + 3);
}

export function bundledHabits(page: number) {
  return getPage(catalog, page);
}

export async function fetchFirebaseHabits(page: number, signal: AbortSignal) {
  if (signal.aborted) throw new Error('Request cancelled');
  const firestore = getFirestore(getFirebaseApp());
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new Error('Firestore request timed out')), 10_000);
  });
  try {
    const snapshot = await Promise.race([getDoc(doc(firestore, 'public', 'habits')), deadline]);
    const value = snapshot.data()?.catalog;
    if (typeof value !== 'string') throw new Error('Missing Firestore habit catalog');
    return getPage(JSON.parse(value), page);
  } finally {
    clearTimeout(timeout);
  }
}
