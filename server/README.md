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

Demo login: phone `919999999999` (the 6-digit OTP is printed in the server console).

## REST

| Method | Path | Body / notes |
| --- | --- | --- |
| GET | `/health` | liveness |
| POST | `/auth/request-otp` | `{ "phoneNumber": "919999999999" }` |
| POST | `/auth/verify-otp` | `{ "phoneNumber", "otp" }` → `{ token, user }` |
| GET | `/threads` | `Authorization: Bearer <token>` |
| GET | `/threads/:id/messages` | `Authorization: Bearer <token>` |
| GET | `/api/posts` | Feed with author names, newest first |
| POST | `/api/posts` | `{ "content": "...", "type?": "TEXT" \| "MILESTONE" \| "IMAGE" }` |
| GET | `/api/streaks` | Last 35 days of activity for the current user |

Phones are normalized to digits only (spaces, `+`, `-`, `(`, `)` removed). OTPs expire after 5 minutes and live in memory, so they reset when the server restarts.

## Sockets

Connect with `auth: { token }` (or an `Authorization: Bearer <token>` header).

| Event (client → server) | Payload | Server emits |
| --- | --- | --- |
| `join_threads` | none | ack `{ threadIds }` |
| `send_message` | `{ threadId, text, replyToId? }` | `new_message`, `message_status` to `thread:<id>` (ack `{ message }`) |
| `mark_read` | `{ threadId }` | `messages_read` to `thread:<id>` (ack `{ ok, count }`) |

Android emulator: use `http://10.0.2.2:3000` instead of `localhost`.
