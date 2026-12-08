require('dotenv').config();

const http = require('http');
const path = require('path');
const cors = require('cors');
const express = require('express');
const {Server} = require('socket.io');

const {prisma} = require('./prisma');
const {router: authRouter} = require('./routes/auth');
const threadsRouter = require('./routes/threads');
const hubRouter = require('./routes/hub');
const roomsRouter = require('./routes/rooms');
const uploadsRouter = require('./routes/uploads');
const usersRouter = require('./routes/users');
const {registerSocketHandlers} = require('./socket');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/health', (_req, res) => res.json({ok: true}));
app.use('/api/auth', authRouter);
app.use('/threads', threadsRouter);
app.use('/api/rooms', roomsRouter);
app.use('/api/users', usersRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api', hubRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({error: 'Server error.'});
});

const server = http.createServer(app);
const io = new Server(server, {cors: {origin: '*'}});
app.set('io', io);
registerSocketHandlers(io);

const port = Number(process.env.PORT) || 3000;
// 0.0.0.0 so the Android emulator can reach it via 10.0.2.2.
server.listen(port, '0.0.0.0', () => {
  console.log(`Projectile API + sockets listening on port ${port}`);
});

const shutdown = async () => {
  await prisma.$disconnect();
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
