const {prisma} = require('./prisma');
const {verifyToken} = require('./auth');

const roomFor = threadId => `thread:${threadId}`;
const userRoom = userId => `user:${userId}`;

const isMember = (threadId, userId) =>
  prisma.threadMember
    .findUnique({where: {threadId_userId: {threadId, userId}}})
    .then(Boolean);

function registerSocketHandlers(io) {
  io.use((socket, next) => {
    const header = socket.handshake.headers.authorization || '';
    const token =
      socket.handshake.auth?.token ||
      (header.startsWith('Bearer ') ? header.slice(7) : '');

    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid or missing auth token.'));
    }
  });

  io.on('connection', socket => {
    const userId = socket.data.userId;
    // Personal room so a brand-new thread can reach this user before it is
    // in their thread list.
    socket.join(userRoom(userId));

    socket.on('join_threads', async (_payload, ack) => {
      try {
        const memberships = await prisma.threadMember.findMany({
          where: {userId},
          select: {threadId: true},
        });
        const threadIds = memberships.map(membership => membership.threadId);
        await Promise.all(threadIds.map(id => socket.join(roomFor(id))));
        ack?.({threadIds});
      } catch {
        ack?.({error: 'Could not join threads.'});
      }
    });

    socket.on('send_message', async (payload, ack) => {
      try {
        const threadId = payload?.threadId;
        const text = String(payload?.text ?? '').trim();
        const type = String(payload?.type ?? 'text').toLowerCase();
        const mediaUrl =
          typeof payload?.mediaUrl === 'string' ? payload.mediaUrl : null;
        const durationMs = Number.isFinite(payload?.durationMs)
          ? Math.round(payload.durationMs)
          : null;
        const replyToId =
          typeof payload?.replyToId === 'string'
            ? payload.replyToId
            : undefined;

        if (!threadId) {
          return ack?.({error: 'threadId is required.'});
        }
        if (!['text', 'audio', 'gif'].includes(type)) {
          return ack?.({error: 'Unknown message type.'});
        }
        if (type === 'text' && !text) {
          return ack?.({error: 'Message text is required.'});
        }
        if (type !== 'text' && !mediaUrl) {
          return ack?.({error: 'Attachment URL is required.'});
        }
        if (text.length > 4000) {
          return ack?.({error: 'Message is too long.'});
        }
        if (!(await isMember(threadId, userId))) {
          return ack?.({error: 'You are not a member of this thread.'});
        }

        const message = await prisma.message.create({
          data: {
            threadId,
            senderId: userId,
            text,
            type,
            mediaUrl,
            durationMs,
            replyToId,
          },
        });
        await prisma.thread.update({
          where: {id: threadId},
          data: {lastMessageAt: message.createdAt},
        });

        io.to(roomFor(threadId)).emit('new_message', message);

        const delivered = await prisma.message.update({
          where: {id: message.id},
          data: {status: 'DELIVERED'},
        });
        io.to(roomFor(threadId)).emit('message_status', {
          messageId: message.id,
          threadId,
          status: delivered.status,
        });
        ack?.({message: delivered});
      } catch {
        ack?.({error: 'Could not send message.'});
      }
    });

    socket.on('mark_read', async (payload, ack) => {
      try {
        const threadId = payload?.threadId;
        if (!threadId) {
          return ack?.({error: 'threadId is required.'});
        }
        if (!(await isMember(threadId, userId))) {
          return ack?.({error: 'You are not a member of this thread.'});
        }

        const {count} = await prisma.message.updateMany({
          where: {threadId, senderId: {not: userId}, status: {not: 'READ'}},
          data: {status: 'READ'},
        });
        io.to(roomFor(threadId)).emit('messages_read', {
          threadId,
          readerId: userId,
          count,
        });
        ack?.({ok: true, count});
      } catch {
        ack?.({error: 'Could not mark messages read.'});
      }
    });
  });
}

module.exports = {registerSocketHandlers, userRoom};
