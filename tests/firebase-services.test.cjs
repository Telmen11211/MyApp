const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(name, modules, env = {}, fetcher = () => { throw new Error('Unexpected fetch'); }) {
  const source = fs.readFileSync(path.join(__dirname, '../src/features/activity', name + '.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const mod = { exports: {} };
  new Function('exports', 'require', 'process', 'fetch', outputText)(mod.exports, key => {
    assert.ok(key in modules, `Missing mock: ${key}`);
    return modules[key];
  }, { env }, fetcher);
  return mod.exports;
}

test('Realtime Database uses the authenticated user path, subscribes and saves a server timestamp', async () => {
  const auth = { currentUser: { uid: 'alice' } };
  const summary = { totalPoints: 100, completedCount: 1, habitCount: 3 };
  let listener;
  let unsubscribed = false;
  const client = load('firebase-progress', {
    './firebase-auth-instance': { getFirebaseAuth: () => auth },
    './firebase-app': { getFirebaseApp: () => 'app' },
    'firebase/database': {
      getDatabase: (app, url) => { assert.equal(url, 'https://test.firebaseio.com'); return 'db'; },
      ref: (db, key) => { assert.equal(key, 'users/alice/progress'); return key; },
      onValue: (ref, next) => { listener = next; return () => { unsubscribed = true; }; },
      serverTimestamp: () => ({ '.sv': 'timestamp' }),
      set: async (ref, value) => assert.deepEqual(value, { ...summary, updatedAt: { '.sv': 'timestamp' } }),
    },
  }, { EXPO_PUBLIC_FIREBASE_DATABASE_URL: 'https://test.firebaseio.com' });
  let observed;
  let errors = 0;
  const stop = client.watchFirebaseProgress(value => { observed = value; }, () => { errors++; });
  listener({ val: () => null });
  assert.equal(observed, null);
  listener({ val: () => summary });
  assert.deepEqual(observed, summary);
  listener({ val: () => ({ ...summary, totalPoints: -1 }) });
  assert.equal(errors, 1);
  await client.saveFirebaseProgress(summary);
  stop(); assert.equal(unsubscribed, true);
  auth.currentUser = null;
  await assert.rejects(client.saveFirebaseProgress(summary), /Дахин нэвтэрнэ/);
});

test('Storage validates photos, uploads to the owner path and persists the download URL to Auth', async () => {
  const user = { uid: 'alice' };
  let size = 1024;
  let uploads = 0;
  let closes = 0;
  const client = load('firebase-avatar', {
    './firebase-auth-instance': { getFirebaseAuth: () => ({ currentUser: user }) },
    './firebase-app': { getFirebaseApp: () => 'app' },
    './firebase-auth': { readFirebaseProfile: async () => ({ id: 'alice', photoURL: 'https://test/avatar' }) },
    'firebase/auth': { updateProfile: async (actual, value) => { assert.equal(actual, user); assert.equal(value.photoURL, 'https://test/avatar'); } },
    'firebase/storage': {
      getStorage: (app, bucket) => { assert.equal(bucket, 'gs://test.firebasestorage.app'); return 'storage'; },
      ref: (storage, key) => { assert.equal(key, 'users/alice/avatar'); return key; },
      uploadBytes: async (ref, blob, metadata) => { uploads++; assert.equal(metadata.contentType, 'image/jpeg'); return { ref }; },
      getDownloadURL: async () => 'https://test/avatar',
    },
  }, { EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'test.firebasestorage.app' }, async () => ({ blob: async () => ({ type: 'image/jpeg', size, close: () => { closes++; } }) }));
  assert.equal((await client.uploadFirebaseAvatar('file:///photo.jpg')).photoURL, 'https://test/avatar');
  size = 6 * 1024 * 1024;
  await assert.rejects(client.uploadFirebaseAvatar('file:///large.jpg'), /5 MB/);
  assert.equal(uploads, 1);
  assert.equal(closes, 2);
});
