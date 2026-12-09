const express = require('express');

const {prisma} = require('../prisma');
const {requireAuth} = require('../auth');
const {serializePost} = require('./hub');

const router = express.Router();
router.use(requireAuth);

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const USER_SELECT = {
  id: true,
  name: true,
  username: true,
  avatarUrl: true,
  bio: true,
};

const publicUser = user => ({
  id: user.id,
  name: user.name,
  username: user.username,
  avatarUrl: user.avatarUrl,
  bio: user.bio,
});

const statusOf = (friendship, me) => {
  if (!friendship) {
    return 'none';
  }
  if (friendship.status === 'ACCEPTED') {
    return 'friends';
  }
  return friendship.requesterId === me ? 'pending' : 'incoming';
};

router.get('/search', async (req, res) => {
  const me = req.user.id;
  const q = String(req.query.q ?? '').trim();
  if (!q) {
    return res.json([]);
  }

  const users = await prisma.user.findMany({
    where: {
      id: {not: me},
      OR: [
        {name: {contains: q, mode: 'insensitive'}},
        {username: {contains: q, mode: 'insensitive'}},
      ],
    },
    select: USER_SELECT,
    take: 20,
  });

  if (users.length === 0) {
    return res.json([]);
  }

  const ids = users.map(user => user.id);
  const friendships = await prisma.friendship.findMany({
    where: {
      OR: [
        {requesterId: me, addresseeId: {in: ids}},
        {addresseeId: me, requesterId: {in: ids}},
      ],
    },
  });
  const byOther = new Map(
    friendships.map(friendship => [
      friendship.requesterId === me
        ? friendship.addresseeId
        : friendship.requesterId,
      friendship,
    ]),
  );

  res.json(
    users.map(user => {
      const friendship = byOther.get(user.id);
      return {
        ...publicUser(user),
        friendshipStatus: statusOf(friendship, me),
        // Lets the UI accept an incoming request straight from search.
        requestId:
          friendship &&
          friendship.status === 'PENDING' &&
          friendship.addresseeId === me
            ? friendship.id
            : null,
      };
    }),
  );
});

router.get('/friends', async (req, res) => {
  const me = req.user.id;
  const rows = await prisma.friendship.findMany({
    where: {
      status: 'ACCEPTED',
      OR: [{requesterId: me}, {addresseeId: me}],
    },
    include: {
      requester: {select: USER_SELECT},
      addressee: {select: USER_SELECT},
    },
    orderBy: {createdAt: 'desc'},
  });

  res.json(
    rows.map(row => ({
      ...publicUser(row.requesterId === me ? row.addressee : row.requester),
      friendshipStatus: 'friends',
    })),
  );
});

router.get('/requests', async (req, res) => {
  const rows = await prisma.friendship.findMany({
    where: {addresseeId: req.user.id, status: 'PENDING'},
    include: {requester: {select: USER_SELECT}},
    orderBy: {createdAt: 'desc'},
  });

  res.json(
    rows.map(row => ({
      id: row.id,
      createdAt: row.createdAt,
      user: publicUser(row.requester),
    })),
  );
});

router.put('/profile', async (req, res) => {
  const me = req.user.id;
  const data = {};

  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length > 60) {
      return res.status(400).json({error: 'Name is too long.'});
    }
    data.name = name || null;
  }

  if (req.body?.bio !== undefined) {
    const bio = String(req.body.bio).trim();
    if (bio.length > 160) {
      return res
        .status(400)
        .json({error: 'Bio must be 160 characters or less.'});
    }
    data.bio = bio || null;
  }

  if (req.body?.avatarUrl !== undefined) {
    const avatarUrl = String(req.body.avatarUrl).trim();
    if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
      return res.status(400).json({error: 'Photo URL is invalid.'});
    }
    data.avatarUrl = avatarUrl || null;
  }

  if (req.body?.username !== undefined) {
    const username = String(req.body.username)
      .trim()
      .replace(/^@/, '')
      .toLowerCase();
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({
        error: 'Username must be 3-20 letters, numbers or underscores.',
      });
    }
    data.username = username;
  }

  try {
    const user = await prisma.user.update({
      where: {id: me},
      data,
      select: {...USER_SELECT, email: true},
    });
    res.json(user);
  } catch (error) {
    if (error?.code === 'P2002') {
      return res.status(409).json({error: 'That username is taken.'});
    }
    throw error;
  }
});

router.post('/friend-request', async (req, res) => {
  const me = req.user.id;
  const userId = String(req.body?.userId ?? '');

  if (!userId || userId === me) {
    return res.status(400).json({error: 'Pick someone else to add.'});
  }

  const target = await prisma.user.findUnique({
    where: {id: userId},
    select: {id: true},
  });
  if (!target) {
    return res.status(404).json({error: 'User not found.'});
  }

  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        {requesterId: me, addresseeId: userId},
        {requesterId: userId, addresseeId: me},
      ],
    },
  });
  if (existing) {
    return res.status(409).json({
      error:
        existing.status === 'ACCEPTED'
          ? 'You are already friends.'
          : 'A request is already pending.',
    });
  }

  const friendship = await prisma.friendship.create({
    data: {requesterId: me, addresseeId: userId, status: 'PENDING'},
    select: {id: true, status: true},
  });
  res.status(201).json(friendship);
});

router.post('/friend-request/:id/accept', async (req, res) => {
  const friendship = await prisma.friendship.findUnique({
    where: {id: req.params.id},
  });
  if (!friendship || friendship.addresseeId !== req.user.id) {
    return res.status(404).json({error: 'Request not found.'});
  }

  const updated = await prisma.friendship.update({
    where: {id: friendship.id},
    data: {status: 'ACCEPTED'},
    select: {id: true, status: true},
  });
  res.json(updated);
});

router.delete('/friend-request/:id', async (req, res) => {
  const friendship = await prisma.friendship.findUnique({
    where: {id: req.params.id},
  });
  if (
    !friendship ||
    (friendship.requesterId !== req.user.id &&
      friendship.addresseeId !== req.user.id)
  ) {
    return res.status(404).json({error: 'Request not found.'});
  }

  await prisma.friendship.delete({where: {id: friendship.id}});
  res.json({ok: true});
});

router.get('/:id', async (req, res) => {
  const me = req.user.id;
  const userId = req.params.id;

  const user = await prisma.user.findUnique({
    where: {id: userId},
    select: USER_SELECT,
  });
  if (!user) {
    return res.status(404).json({error: 'User not found.'});
  }

  const [friendsCount, posts, friendship] = await Promise.all([
    prisma.friendship.count({
      where: {
        status: 'ACCEPTED',
        OR: [{requesterId: userId}, {addresseeId: userId}],
      },
    }),
    prisma.post.findMany({
      where: {authorId: userId},
      orderBy: {createdAt: 'desc'},
      take: 20,
      include: {
        author: {select: {id: true, name: true, avatarUrl: true}},
        likes: {where: {userId: me}, select: {userId: true}},
        _count: {select: {comments: true, likes: true}},
      },
    }),
    prisma.friendship.findFirst({
      where: {
        OR: [
          {requesterId: me, addresseeId: userId},
          {requesterId: userId, addresseeId: me},
        ],
      },
    }),
  ]);

  res.json({
    ...publicUser(user),
    isSelf: userId === me,
    friendsCount,
    friendshipStatus: userId === me ? 'self' : statusOf(friendship, me),
    posts: posts.map(post => serializePost(post, me)),
  });
});

module.exports = router;
