# Projectile server

Node + Express + PostgreSQL (Prisma) + Socket.IO backend with OTP login.

## Run

```bash
cd server
npm install
createdb projectile          # once, or use Docker Postgres
npm run db:push              # create tables from prisma/schema.prisma
npm run db:seed              # optional demo users + threads
node index.js                # http://localhost:3000
```

Copy `.env.example` to `.env` if you need to change `DATABASE_URL`, `JWT_SECRET` or `PORT`.

Demo login: `demo@prabodh.app`. The 6-digit OTP is printed in the server console, or emailed when `GMAIL_USER` / `GMAIL_PASS` are set.

## REST

| Method | Path | Body / notes |
| --- | --- | --- |
| GET | `/health` | liveness |
| POST | `/api/auth/request-otp` | `{ "email": "demo@prabodh.app" }` |
| POST | `/api/auth/verify-otp` | `{ "email", "otp" }` → `{ token, user }` |
| GET | `/api/me` | Profile, posts, streak and badges for the current user |
| GET | `/threads` | `Authorization: Bearer <token>` |
| GET | `/threads/:id/messages` | `Authorization: Bearer <token>` |
| GET | `/api/posts` | Feed with author names, newest first |
| POST | `/api/posts` | `{ "content": "...", "type?": "TEXT" \| "MILESTONE" \| "IMAGE" }` |
| GET | `/api/streaks` | Last 35 days of activity for the current user |
| GET | `/api/rooms` | Live rooms with host and listener count |
| POST | `/api/rooms/:id/join` | Increment the listener count and return the room |

Emails are trimmed and lowercased. OTPs expire after 5 minutes and live in memory, so they reset when the server restarts.

## Sockets

Connect with `auth: { token }` (or an `Authorization: Bearer <token>` header).

| Event (client → server) | Payload | Server emits |
| --- | --- | --- |
| `join_threads` | none | ack `{ threadIds }` |
| `send_message` | `{ threadId, text, replyToId? }` | `new_message`, `message_status` to `thread:<id>` (ack `{ message }`) |
| `mark_read` | `{ threadId }` | `messages_read` to `thread:<id>` (ack `{ ok, count }`) |

Android emulator: use `http://10.0.2.2:3000` instead of `localhost`.
