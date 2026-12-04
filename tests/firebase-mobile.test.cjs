const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

test('the Expo client delegates accounts, sessions and suggestions to the Firebase SDK', async () => {
  const directory = path.join(__dirname, '../src/features/activity');
  const user = { uid: 'firebase-uid', displayName: 'Tester', email: 'test@example.com' };
  const auth = { currentUser: null, authStateReady: async () => {} };
  const app = {};
  const firestore = {};
  const calls = [];
  const modules = {
    'firebase/app': {
      getApps: () => [],
      initializeApp: options => {
        assert.deepEqual(options, { apiKey: 'test-key', projectId: 'test-project' });
        return app;
      },
    },
    'firebase/auth': {
      createUserWithEmailAndPassword: async (sdkAuth, email, password) => {
        assert.equal(sdkAuth, auth);
        assert.equal(email, user.email);
        assert.equal(password, 'test-password');
        sdkAuth.currentUser = user;
        calls.push('register');
        return { user };
      },
      signInWithEmailAndPassword: async (sdkAuth, email, password) => {
        assert.equal(sdkAuth, auth);
        assert.equal(email, user.email);
        assert.equal(password, 'test-password');
        sdkAuth.currentUser = user;
        calls.push('login');
        return { user };
      },
      signOut: async sdkAuth => {
        sdkAuth.currentUser = null;
        calls.push('logout');
      },
      reload: async sdkUser => {
        assert.equal(sdkUser, user);
        calls.push('read profile');
      },
      updateProfile: async (sdkUser, { displayName }) => {
        assert.equal(sdkUser, user);
        sdkUser.displayName = displayName;
        calls.push('update profile');
      },
    },
    'firebase/firestore/lite': {
      getFirestore: sdkApp => {
        assert.equal(sdkApp, app);
        return firestore;
      },
      doc: (db, collection, id) => {
        assert.equal(db, firestore);
        return [collection, id];
      },
      getDoc: async reference => {
        assert.deepEqual(reference, ['public', 'habits']);
        calls.push('read habits');
        const catalog = fs.readFileSync(path.join(directory, 'habit-catalog.json'), 'utf8');
        return { data: () => ({ catalog }) };
      },
    },
  };
  const cache = new Map();

  function load(name) {
    if (name === 'firebase-auth-instance') return { getFirebaseAuth: () => auth };
    if (name in modules) return modules[name];
    if (name.endsWith('.json')) return require(path.join(directory, name));
    if (cache.has(name)) return cache.get(name);
    const mod = { exports: {} };
    const source = fs.readFileSync(path.join(directory, name + '.ts'), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    });
    const env = { EXPO_PUBLIC_FIREBASE_API_KEY: 'test-key', EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'test-project' };
    const disallowFetch = () => { throw new Error('Use the Firebase SDK instead of calling fetch directly'); };
    new Function('exports', 'require', 'fetch', 'process', outputText)(
      mod.exports, dependency => load(dependency.startsWith('./') ? dependency.slice(2) : dependency),
      disallowFetch, { env },
    );
    cache.set(name, mod.exports);
    return mod.exports;
  }

  const habits = load('firebase-habits');
  assert.deepEqual(await habits.fetchFirebaseHabits(1, new AbortController().signal), habits.bundledHabits(1));
  const { decodeHabits } = load('api');
  const [habit] = habits.bundledHabits(0);
  assert.deepEqual(decodeHabits({ habits: [] }), []);
  assert.throws(() => decodeHabits({ habits: [habit, habit] }), /Invalid habit/);
  assert.throws(() => decodeHabits({ habits: [{ ...habit, points: '100' }] }), /Invalid habit/);
  assert.throws(() => decodeHabits({ habits: [null] }), /Invalid habit/);

  let client = load('firebase-auth');
  const credentials = { name: 'Tester', email: user.email, password: 'test-password' };
  await client.registerFirebaseAccount(credentials);
  assert.equal(auth.currentUser, null);
  const account = await client.loginFirebaseAccount(credentials);
  assert.equal(account.id, user.uid);
  assert.equal((await client.readFirebaseProfile()).name, 'Tester');
  assert.equal((await client.updateFirebaseProfile(' Updated ')).name, 'Updated');

  cache.delete('firebase-auth');
  client = load('firebase-auth');
  assert.equal((await client.restoreFirebaseAccount()).name, 'Updated');
  await client.endFirebaseSession();
  assert.equal(await client.restoreFirebaseAccount(), null);
  assert.deepEqual(calls, ['read habits', 'register', 'update profile', 'logout', 'login', 'read profile', 'update profile', 'logout']);
});
