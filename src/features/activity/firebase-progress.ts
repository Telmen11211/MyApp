import { getDatabase, onValue, ref, serverTimestamp, set } from 'firebase/database';
import { getFirebaseApp } from './firebase-app';
import { getFirebaseAuth } from './firebase-auth-instance';

export type ProgressSummary = { totalPoints: number; completedCount: number; habitCount: number };

function progressRef() {
  const uid = getFirebaseAuth().currentUser?.uid;
  if (!uid) throw new Error('Дахин нэвтэрнэ үү.');
  const url = process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL?.trim();
  if (!url) throw new Error('Ахицын үүлэн хадгалалт тохируулагдаагүй байна.');
  return ref(getDatabase(getFirebaseApp(), url), `users/${uid}/progress`);
}

export function watchFirebaseProgress(onProgress: (value: ProgressSummary | null) => void, onError: () => void) {
  return onValue(progressRef(), snapshot => {
    const value = snapshot.val();
    if (value === null) { onProgress(null); return; }
    if (!['totalPoints', 'completedCount', 'habitCount'].every(key => Number.isFinite(value[key]) && value[key] >= 0)) {
      onError(); return;
    }
    onProgress({ totalPoints: value.totalPoints, completedCount: value.completedCount, habitCount: value.habitCount });
  }, onError);
}

export async function saveFirebaseProgress(summary: ProgressSummary) {
  await set(progressRef(), { ...summary, updatedAt: serverTimestamp() });
}
