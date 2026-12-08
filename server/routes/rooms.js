const express = require('express');

const {prisma} = require('../prisma');
const {requireAuth} = require('../auth');

const router = express.Router();
router.use(requireAuth);

const hostInclude = {
  host: {select: {id: true, name: true, avatarUrl: true}},
};

const serializeRoom = room => ({
  id: room.id,
  title: room.title,
  topic: room.topic,
  hostId: room.hostId,
  isLive: room.isLive,
  listenersCount: room.listenersCount,
  category: room.category,
  host: {
    id: room.host.id,
    name: room.host.name ?? 'Projectile host',
    avatarUrl: room.host.avatarUrl,
  },
});

router.get('/', async (_req, res) => {
  const rooms = await prisma.room.findMany({
    where: {isLive: true},
    orderBy: [{listenersCount: 'desc'}, {createdAt: 'asc'}],
    include: hostInclude,
  });
  res.json(rooms.map(serializeRoom));
});

router.post('/:id/join', async (req, res) => {
  try {
    const room = await prisma.room.update({
      where: {id: req.params.id},
      data: {listenersCount: {increment: 1}},
      include: hostInclude,
    });
    res.json(serializeRoom(room));
  } catch {
    res.status(404).json({error: 'Room not found.'});
  }
});

module.exports = router;
