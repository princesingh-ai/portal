# Projectile

A React Native chat app with phone + OTP login, backed by Express, Prisma/Postgres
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

The server prints a one-time code to its terminal whenever you tap **Send OTP**.

## 2. Start the app

In a second terminal, from the project root:

```bash
npm install
npm start                     # Metro
npm run android               # or: npm run ios
```

## 3. Log in

1. Enter the demo number **99999 99999** (or any 10-digit number).
2. Tap **Send OTP**.
3. Read the six-digit code from the backend terminal.
4. Enter it and tap **Verify**.

The demo number is pre-seeded with three chats. Any other number creates a new
account with an empty chat list.

To get back to the login screen later, open the **Profile** tab and tap
**Sign out**.

## Checks

```bash
npm run tsc                   # TypeScript
npm run lint                  # ESLint
npm test -- --ci              # Jest
```

Server API, socket events and demo data are documented in
[server/README.md](server/README.md).
