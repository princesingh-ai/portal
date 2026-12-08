# Projectile

A React Native chat app with email OTP login, backed by Express, Prisma/Postgres
and Socket.IO. The app is signed out by default, so it opens on the login screen.

## What you need

- Node.js 18+
- PostgreSQL running locally
- Android Studio emulator (or Xcode simulator)
- React Native environment set up: <https://reactnative.dev/docs/environment-setup>

## 1. Start the backend

```bash
cd server
npm install
cp .env.example .env          # first time only; adjust DATABASE_URL if needed
createdb projectile           # first time only
npm run db:push               # create/update tables
npm run db:seed               # optional demo users + threads
npm start                     # http://localhost:3000
```

The server prints a one-time code to its terminal whenever you tap **Send my
code**. Set `GMAIL_USER` and `GMAIL_PASS` in `server/.env` to deliver it by email.

## 2. Start the app

In a second terminal, from the project root:

```bash
npm install
npm start                     # Metro
npm run android               # or: npm run ios
```

## 3. Log in

1. Enter the demo email **demo@prabodh.app** (or any valid email).
2. Tap **Send my code**.
3. Read the six-digit code from the backend terminal.
4. Enter it and tap **Verify**.

The demo account is pre-seeded with chats, posts, activity and live rooms. Any
other email creates a new account with empty data.

To get back to the login screen later, open the **Profile** tab and tap
**Sign out**.

## 4. Build a shareable Android APK

```bash
cd android
./gradlew assembleRelease
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.
The release build currently uses the debug keystore so it can be sideloaded for
demos; generate a private keystore before publishing to the Play Store.

The app talks to the backend through `src/services/api.ts`. `10.0.2.2` only
works from the Android emulator. To use a physical phone, point `API_URL` at a
LAN address or deployed HTTPS backend that the phone can reach, then rebuild.

## Checks

```bash
npm run tsc                   # TypeScript
npm run lint                  # ESLint
npm test -- --ci              # Jest
```

Server API, socket events and demo data are documented in
[server/README.md](server/README.md).
