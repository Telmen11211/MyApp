# Dayly on Expo Go

The Expo app uses four Firebase services through the JavaScript SDK: **Authentication,
Cloud Firestore, Realtime Database, and Cloud Storage**. Start Expo with `npm start` and open the
project in Expo Go.

1. Enable **Email/Password** in Firebase Console under **Authentication → Sign-in method**.
2. In `.env.local`, set `EXPO_PUBLIC_FIREBASE_API_KEY` to your Firebase Web API key
   and `EXPO_PUBLIC_FIREBASE_PROJECT_ID` to your Firebase project ID.
3. Start or restart Expo. Sign in once with your existing Firebase account to migrate
   from the older session format. Data keyed by the same Firebase UID remains available.

| Access | Firebase SDK call | Where the app uses it |
| --- | --- | --- |
| Public | Firestore Lite `getDoc` | Open Today or refresh suggestions |
| Public | Auth `createUserWithEmailAndPassword` | Create an account |
| Public | Auth `signInWithEmailAndPassword` | Sign in |
| Private | Auth `reload` | Refresh the signed-in user's profile |
| Private | Auth `updateProfile` | Save the signed-in user's name |

The Firebase SDK attaches tokens to authenticated requests and refreshes them.
Expo Go persists SDK session data in SecureStore. Habit progress stays on the device.

## Profile photos and cloud progress

1. In Firebase Console, create a **Realtime Database** in locked mode. Copy its exact
   database URL (including its region) into `EXPO_PUBLIC_FIREBASE_DATABASE_URL` in `.env.local`.
2. Merge [database.rules.json](firebase/database.rules.json) into your Realtime Database
   rules and publish. Each signed-in user can read/write only their own `users/{uid}/progress`.
3. Enable **Storage**, creating a bucket in the same Firebase project. Complete any billing
   setup requested by the Console. Set `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` to its exact
   bucket name, without `gs://` (for example, `your-project.firebasestorage.app`).
4. Merge [storage.rules](firebase/storage.rules) into Storage rules and publish.
   Existing broad access rules must not override these user-specific restrictions.
5. Restart Expo after changing environment variables. Sign in and open **Аккаунт**.
   Use **Профайлын зураг солих** to choose and upload an image up to 5 MB. The download
   URL is saved to the user's Auth profile. Treat this tokenized URL as shareable: anyone
   who has it can view the photo.
6. Complete a habit, then select **Ахиц үүлэнд хадгалах**. This explicitly replaces the
   cloud summary with this device's total points, completed entries and active habit count.
   The profile subscribes to Realtime Database updates and displays the saved summary live.
   Detailed habit history remains local; this is a summary, not a history backup or merge.

The code does not create cloud resources or publish security rules automatically.
Verify both actions with your Firebase account after completing the Console setup.

References: [Expo Firebase guide](https://docs.expo.dev/guides/using-firebase/),
[Expo SDK 58 ImagePicker](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/).

## Publish the public habit suggestions

In **Firestore Database**, create the default database if needed. Create collection
`public` with document ID `habits`. Add a **string** field named `catalog` and paste
the contents of [habit-catalog.json](src/features/activity/habit-catalog.json) into it.
Add the following document match inside your existing Firestore
`match /databases/{database}/documents` rules block and publish the rules.
This grants public single-document reads of the suggestions. Keep any other
collection rules you already use.

```text
match /public/habits {
  allow get: if true;
}
```

The app displays bundled suggestions if that public document is unavailable.

---


# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
<!-- minor update -->
<!-- minor update -->
<!-- minor update -->
<!-- minor update -->x