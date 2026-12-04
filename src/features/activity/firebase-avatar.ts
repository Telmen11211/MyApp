import { updateProfile } from 'firebase/auth';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { getFirebaseApp } from './firebase-app';
import { getFirebaseAuth } from './firebase-auth-instance';
import { readFirebaseProfile } from './firebase-auth';

export async function uploadFirebaseAvatar(uri: string) {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error('Дахин нэвтэрнэ үү.');
  const bucket = process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();
  if (!bucket) throw new Error('Зургийн үүлэн хадгалалт тохируулагдаагүй байна.');
  const response = await fetch(uri);
  const blob = await response.blob();
  try {
    if (!blob.type.startsWith('image/') || blob.size > 5 * 1024 * 1024 || blob.size === 0) {
      throw new Error('5 MB-аас бага хэмжээтэй зураг сонгоно уу.');
    }
    const image = ref(getStorage(getFirebaseApp(), `gs://${bucket}`), `users/${user.uid}/avatar`);
    const uploaded = await uploadBytes(image, blob, { contentType: blob.type });
    const photoURL = await getDownloadURL(uploaded.ref);
    if (getFirebaseAuth().currentUser?.uid !== user.uid) throw new Error('Дахин нэвтэрнэ үү.');
    await updateProfile(user, { photoURL });
    return await readFirebaseProfile();
  } finally {
    // React Native blobs expose close() to release their native memory.
    (blob as Blob & { close?: () => void }).close?.();
  }
}
