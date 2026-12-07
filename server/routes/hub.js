const express = require('express');

const {prisma} = require('../prisma');
const {requireAuth} = require('../auth');

const router = express.Router();
router.use(requireAuth);

const DAY_MS = 86_400_000;
const POST_TYPES = ['TEXT', 'MILESTONE', 'IMAGE'];

const startOfUtcDay = date =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );

const authorInclude = {
  author: {
    select: {id: true, name: true, avatarUrl: true, phoneNumber: true},
  },
};

/** Keep the API shape flat enough for the cards, without leaking phone numbers. */
const serializePost = post => ({
  id: post.id,
  authorId: post.authorId,
  content: post.content,
  type: post.type,
  createdAt: post.createdAt,
  author: {
    id: post.author.id,
    name: post.author.name,
    avatarUrl: post.author.avatarUrl,
  },
  authorName: post.author.name ?? 'Projectile member',
});

router.get('/posts', async (_req, res) => {
  const posts = await prisma.post.findMany({
    orderBy: {createdAt: 'desc'},
    take: 50,
    include: authorInclude,
  });
  res.json(posts.map(serializePost));
});

router.post('/posts', async (req, res) => {
  const content = String(req.body?.content ?? '').trim();
  const type = String(req.body?.type ?? 'TEXT').toUpperCase();

  if (!content) {
    return res.status(400).json({error: 'Post content is required.'});
  }
  if (content.length > 1000) {
    return res.status(400).json({error: 'Post is too long.'});
  }
  if (!POST_TYPES.includes(type)) {
    return res.status(400).json({error: 'Unknown post type.'});
  }

  const post = await prisma.post.create({
    data: {authorId: req.user.id, content, type},
    include: authorInclude,
  });
  res.status(201).json(serializePost(post));
});

router.get('/streaks', async (req, res) => {
  const today = startOfUtcDay(new Date());
  const start = new Date(today.getTime() - 34 * DAY_MS);

  const rows = await prisma.userActivity.findMany({
    where: {userId: req.user.id, date: {gte: start, lte: today}},
    orderBy: {date: 'asc'},
  });
  const byDay = new Map(
    rows.map(row => [row.date.toISOString().slice(0, 10), row]),
  );

  // Always return exactly 35 days so the grid never shifts or has holes.
  const days = Array.from({length: 35}, (_, index) => {
    const date = new Date(start.getTime() + index * DAY_MS);
    const key = date.toISOString().slice(0, 10);
    const activity = byDay.get(key);
    return {
      id: activity?.id ?? `day-${key}`,
      userId: req.user.id,
      date: date.toISOString(),
      actionCount: activity?.actionCount ?? 0,
    };
  });

  res.json(days);
});

module.exports = router;
