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
    select: {id: true, name: true, avatarUrl: true},
  },
  likes: {select: {userId: true}},
  _count: {select: {comments: true, likes: true}},
};

/** Keep the API shape flat enough for the cards, without leaking private fields. */
const serializePost = (post, viewerId) => ({
  id: post.id,
  authorId: post.authorId,
  content: post.content,
  type: post.type,
  imageUrl: post.imageUrl ?? null,
  createdAt: post.createdAt,
  author: {
    id: post.author.id,
    name: post.author.name,
    avatarUrl: post.author.avatarUrl,
  },
  authorName: post.author.name ?? 'Projectile member',
  commentCount: post._count?.comments ?? 0,
  likeCount: post._count?.likes ?? 0,
  likedByMe: viewerId
    ? (post.likes ?? []).some(like => like.userId === viewerId)
    : false,
  repostCount: post.repostCount ?? 0,
});

const serializeComment = comment => ({
  id: comment.id,
  postId: comment.postId,
  content: comment.content,
  createdAt: comment.createdAt,
  author: {
    id: comment.author.id,
    name: comment.author.name,
    avatarUrl: comment.author.avatarUrl,
  },
  authorName: comment.author.name ?? 'Projectile member',
});

router.get('/posts', async (req, res) => {
  const posts = await prisma.post.findMany({
    orderBy: {createdAt: 'desc'},
    take: 50,
    include: {
      ...authorInclude,
      likes: {where: {userId: req.user.id}, select: {userId: true}},
    },
  });
  res.json(posts.map(post => serializePost(post, req.user.id)));
});

router.post('/posts', async (req, res) => {
  const content = String(req.body?.content ?? '').trim();
  const type = String(req.body?.type ?? 'TEXT').toUpperCase();
  const rawImageUrl = String(req.body?.imageUrl ?? '').trim();
  const imageUrl = rawImageUrl || null;

  if (!content && !imageUrl) {
    return res
      .status(400)
      .json({error: 'Post content or a photo is required.'});
  }
  if (content.length > 1000) {
    return res.status(400).json({error: 'Post is too long.'});
  }
  if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
    return res.status(400).json({error: 'Photo URL is invalid.'});
  }
  if (!POST_TYPES.includes(type)) {
    return res.status(400).json({error: 'Unknown post type.'});
  }

  const post = await prisma.post.create({
    data: {
      authorId: req.user.id,
      content,
      type: imageUrl ? 'IMAGE' : type,
      imageUrl,
    },
    include: authorInclude,
  });
  res.status(201).json(serializePost(post, req.user.id));
});

router.post('/posts/:id/like', async (req, res) => {
  const postId = req.params.id;
  const userId = req.user.id;

  const post = await prisma.post.findUnique({
    where: {id: postId},
    select: {id: true},
  });
  if (!post) {
    return res.status(404).json({error: 'Post not found.'});
  }

  const existing = await prisma.like.findUnique({
    where: {postId_userId: {postId, userId}},
    select: {id: true},
  });

  if (existing) {
    await prisma.like.delete({where: {id: existing.id}});
  } else {
    await prisma.like.create({data: {postId, userId}});
  }

  const likeCount = await prisma.like.count({where: {postId}});
  res.json({liked: !existing, likeCount});
});

router.get('/posts/:id/comments', async (req, res) => {
  const post = await prisma.post.findUnique({
    where: {id: req.params.id},
    select: {id: true},
  });
  if (!post) {
    return res.status(404).json({error: 'Post not found.'});
  }

  const comments = await prisma.comment.findMany({
    where: {postId: post.id},
    orderBy: {createdAt: 'asc'},
    take: 100,
    include: {author: {select: {id: true, name: true, avatarUrl: true}}},
  });
  res.json(comments.map(serializeComment));
});

router.post('/posts/:id/comments', async (req, res) => {
  const content = String(req.body?.content ?? '').trim();
  if (!content) {
    return res.status(400).json({error: 'Comment cannot be empty.'});
  }
  if (content.length > 500) {
    return res.status(400).json({error: 'Comment is too long.'});
  }

  const post = await prisma.post.findUnique({
    where: {id: req.params.id},
    select: {id: true},
  });
  if (!post) {
    return res.status(404).json({error: 'Post not found.'});
  }

  const comment = await prisma.comment.create({
    data: {postId: post.id, authorId: req.user.id, content},
    include: {author: {select: {id: true, name: true, avatarUrl: true}}},
  });
  res.status(201).json(serializeComment(comment));
});

router.post('/posts/:id/repost', async (req, res) => {
  const post = await prisma.post.findUnique({
    where: {id: req.params.id},
    select: {id: true},
  });
  if (!post) {
    return res.status(404).json({error: 'Post not found.'});
  }

  // shortcut: counts a repost but does not copy it into the user's own feed.
  const updated = await prisma.post.update({
    where: {id: post.id},
    data: {repostCount: {increment: 1}},
    select: {repostCount: true},
  });
  res.json(updated);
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

router.get('/me', async (req, res) => {
  const userId = req.user.id;
  const [user, totalPosts, activities, posts, team] = await Promise.all([
    prisma.user.findUnique({
      where: {id: userId},
      select: {
        id: true,
        email: true,
        name: true,
        username: true,
        bio: true,
        avatarUrl: true,
      },
    }),
    prisma.post.count({where: {authorId: userId}}),
    prisma.userActivity.findMany({
      where: {userId, actionCount: {gt: 0}},
      orderBy: {date: 'desc'},
      take: 366,
    }),
    prisma.post.findMany({
      where: {authorId: userId},
      orderBy: {createdAt: 'desc'},
      take: 30,
      include: authorInclude,
    }),
    prisma.thread.findFirst({
      where: {
        isGroup: true,
        category: 'team',
        members: {some: {userId}},
      },
      orderBy: {lastMessageAt: 'desc'},
      select: {name: true},
    }),
  ]);

  if (!user) {
    return res.status(404).json({error: 'User not found.'});
  }

  const activeDays = new Set(
    activities.map(row => row.date.toISOString().slice(0, 10)),
  );
  const keyOf = date => date.toISOString().slice(0, 10);
  const today = startOfUtcDay(new Date());

  // A streak survives until today ends, so a quiet morning is not a reset.
  let cursor = activeDays.has(keyOf(today))
    ? today
    : new Date(today.getTime() - DAY_MS);
  let currentStreak = 0;
  while (activeDays.has(keyOf(cursor))) {
    currentStreak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }

  const totalActions = activities.reduce(
    (sum, row) => sum + row.actionCount,
    0,
  );

  const badges = [];
  if (totalPosts >= 1) {
    badges.push({id: 'first-post', label: 'First Post'});
  }
  if (totalPosts >= 10) {
    badges.push({id: 'prolific', label: 'Prolific'});
  }
  if (currentStreak >= 7) {
    badges.push({id: 'week-warrior', label: 'Week Warrior'});
  }
  if (currentStreak >= 30) {
    badges.push({id: 'month-strong', label: 'Month Strong'});
  }
  if (totalActions >= 100) {
    badges.push({id: 'centurion', label: 'Centurion'});
  }

  res.json({
    user,
    totalPosts,
    currentStreak,
    totalActions,
    badges,
    posts: posts.map(post => serializePost(post, userId)),
    team: team?.name?.trim() || null,
  });
});

module.exports = router;
module.exports.serializePost = serializePost;
