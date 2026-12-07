const express = require('express');

const {prisma} = require('../prisma');
const {requireAuth} = require('../auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const userId = req.user.id;

  const memberships = await prisma.threadMember.findMany({
    where: {userId},
    include: {
      thread: {
        include: {
          members: {
            include: {
              user: {select: {id: true, name: true, phoneNumber: true}},
            },
          },
          messages: {orderBy: {createdAt: 'desc'}, take: 1},
        },
      },
    },
  });

  const threadIds = memberships.map(membership => membership.threadId);
  const unreadRows =
    threadIds.length === 0
      ? []
      : await prisma.message.groupBy({
          by: ['threadId'],
          where: {
            threadId: {in: threadIds},
            senderId: {not: userId},
            status: {not: 'READ'},
          },
          _count: {_all: true},
        });
  const unreadByThread = new Map(
    unreadRows.map(row => [row.threadId, row._count._all]),
  );

  const threads = memberships
    .map(({thread}) => ({
      id: thread.id,
      name: thread.name,
      avatarUrl: null,
      isGroup: thread.isGroup,
      category: thread.category,
      lastMessageAt: thread.lastMessageAt,
      unreadCount: unreadByThread.get(thread.id) ?? 0,
      membersCount: thread.members.length,
      members: Object.fromEntries(
        thread.members.map(({user}) => [
          user.id,
          user.name ?? user.phoneNumber,
        ]),
      ),
      lastMessage: thread.messages[0] ?? null,
    }))
    .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));

  res.json(threads);
});

router.get('/:id/messages', async (req, res) => {
  const {id: threadId} = req.params;
  const membership = await prisma.threadMember.findUnique({
    where: {threadId_userId: {threadId, userId: req.user.id}},
  });
  if (!membership) {
    return res.status(404).json({error: 'Thread not found.'});
  }

  // shortcut: returns the full history; add cursor pagination once a thread
  // carries more than a few hundred messages.
  const messages = await prisma.message.findMany({
    where: {threadId},
    orderBy: {createdAt: 'asc'},
  });

  res.json(messages);
});

module.exports = router;
