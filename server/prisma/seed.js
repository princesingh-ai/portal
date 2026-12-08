const {prisma} = require('../prisma');
const {uniqueUsername} = require('../usernames');

const at = minutesAgo => new Date(Date.now() - minutesAgo * 60_000);
const DAY_MS = 86_400_000;

const startOfUtcDay = date =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );

const daysAgo = days => startOfUtcDay(new Date(Date.now() - days * DAY_MS));

// Demo identity: log in with demo@prabodh.app (OTP prints in the server console).
const USERS = [
  {
    key: 'me',
    email: 'demo@prabodh.app',
    name: 'Rohan Kapoor',
    username: 'rohan_k',
    bio: 'Building Projectile from a hostel room in Pune. Ships fast, sleeps later.',
  },
  {
    key: 'aarav',
    email: 'aarav@prabodh.app',
    name: 'Aarav Mehta',
    username: 'aarav_m',
    bio: 'Pitch decks, cold emails and filter coffee. Team Aura.',
  },
  {
    key: 'diya',
    email: 'diya@prabodh.app',
    name: 'Diya Sharma',
    username: 'diya_s',
    bio: 'Onboarding nerd. Turning drop-offs into daily habits.',
  },
  {
    key: 'riya',
    email: 'riya@prabodh.app',
    name: 'Riya Nair',
    username: 'riya_n',
    bio: 'Hiring React Native interns. Portfolio over DSA, always.',
  },
];

// Accepted friendships and one incoming request make the social screens
// demoable right after seeding.
const FRIENDSHIPS = [
  {requester: 'me', addressee: 'aarav', status: 'ACCEPTED'},
  {requester: 'riya', addressee: 'me', status: 'ACCEPTED'},
  {requester: 'diya', addressee: 'me', status: 'PENDING'},
];

// Deliberately uneven: the grid should show quiet days, warm days and hot days.
const ACTIVITY_PATTERN = [
  4, 2, 0, 5, 1, 3, 0, 2, 5, 4, 1, 0, 3, 2, 4, 1, 5, 0, 2, 3, 4, 1, 0, 5, 2, 3,
  1, 4, 0, 2, 5, 3, 1, 4, 2,
];

const POSTS = [
  {
    id: 'seed-post-01',
    author: 'me',
    type: 'TEXT',
    hoursAgo: 1,
    content:
      'Shipped our first Android build to 120 beta users from the VIT campus. Crash-free rate is already 99.2%.',
  },
  {
    id: 'seed-post-02',
    author: 'aarav',
    type: 'MILESTONE',
    hoursAgo: 3,
    content:
      'Milestone: Projectile crossed 1,000 daily active students across six campuses.',
  },
  {
    id: 'seed-post-03',
    author: 'diya',
    type: 'TEXT',
    hoursAgo: 5,
    content:
      "Anyone in Bengaluru this Saturday? We're hosting a founder coffee at Church Street at 11 AM. Two seats left.",
  },
  {
    id: 'seed-post-04',
    author: 'me',
    type: 'TEXT',
    hoursAgo: 8,
    content:
      'Our pitch deck finally has real numbers. TAM is 4,000 students, not 40,000.',
  },
  {
    id: 'seed-post-05',
    author: 'riya',
    type: 'TEXT',
    hoursAgo: 12,
    content:
      'Recruiting two React Native interns for the summer. Stipend ₹25k/month, remote-first. Portfolio beats DSA rounds for us.',
  },
  {
    id: 'seed-post-06',
    author: 'diya',
    type: 'TEXT',
    hoursAgo: 16,
    content:
      'Fixed the onboarding drop-off. Completion is up from 41% to 68% in one week. Small wins.',
  },
  {
    id: 'seed-post-07',
    author: 'aarav',
    type: 'TEXT',
    hoursAgo: 20,
    content:
      'Reminder: Startup India registration closes on the 15th. Happy to walk anyone through the form after class.',
  },
  {
    id: 'seed-post-08',
    author: 'riya',
    type: 'MILESTONE',
    hoursAgo: 26,
    content:
      "Milestone: we won the campus round of the Smart India Hackathon. The demo crashed twice, then didn't.",
  },
  {
    id: 'seed-post-09',
    author: 'me',
    type: 'TEXT',
    hoursAgo: 31,
    content:
      'The 2 AM mess food is undefeated. Productivity hack or health hazard, you decide.',
  },
  {
    id: 'seed-post-10',
    author: 'aarav',
    type: 'TEXT',
    hoursAgo: 38,
    content:
      'Looking for a React Native dev who has actually shipped to the Play Store. DM me, this is for a paid gig.',
  },
  {
    id: 'seed-post-11',
    author: 'riya',
    type: 'IMAGE',
    hoursAgo: 46,
    content:
      'Demo day at IIT Delhi was wild. Three VCs, one working prototype, zero slides.',
  },
  {
    id: 'seed-post-12',
    author: 'diya',
    type: 'TEXT',
    hoursAgo: 52,
    content:
      "Standups move to 9:30 AM from Monday. Reply with a coffee emoji if you're in.",
  },
  {
    id: 'seed-post-13',
    author: 'aarav',
    type: 'TEXT',
    hoursAgo: 60,
    content:
      'A cold email got us a call with a Sequoia scout. Proof that 47 follow-ups is not too many.',
  },
  {
    id: 'seed-post-14',
    author: 'me',
    type: 'TEXT',
    hoursAgo: 70,
    content:
      "Reading 'The Psychology of Money' with the team. Half of us now have an emergency fund.",
  },
  {
    id: 'seed-post-15',
    author: 'diya',
    type: 'TEXT',
    hoursAgo: 80,
    content:
      'Campus hiring tip: code reviews beat DSA rounds for early-stage teams every single time.',
  },
  {
    id: 'seed-post-16',
    author: 'riya',
    type: 'MILESTONE',
    hoursAgo: 92,
    content:
      'Milestone: 10,000 messages sent on Projectile this week. The group chats are alive.',
  },
  {
    id: 'seed-post-17',
    author: 'me',
    type: 'TEXT',
    hoursAgo: 104,
    content:
      'Anyone selling a used 24-inch monitor in Pune? 1080p is fine, will pick up this weekend.',
  },
  {
    id: 'seed-post-18',
    author: 'aarav',
    type: 'TEXT',
    hoursAgo: 118,
    content:
      'Our first paid customer renewed today. ₹499/month, but it means everything.',
  },
];

async function upsertUsers() {
  const users = {};
  for (const user of USERS) {
    users[user.key] = await prisma.user.upsert({
      where: {email: user.email},
      create: {
        email: user.email,
        name: user.name,
        username: user.username,
        bio: user.bio,
      },
      update: {name: user.name, username: user.username, bio: user.bio},
    });
  }
  return users;
}

/** Backfill handles for accounts created before usernames existed. */
async function backfillUsernames() {
  const users = await prisma.user.findMany({
    where: {username: null},
    select: {id: true, email: true},
  });
  for (const user of users) {
    const username = await uniqueUsername(prisma, user.email);
    await prisma.user.update({where: {id: user.id}, data: {username}});
  }
  if (users.length > 0) {
    console.log('Backfilled usernames for', users.length, 'existing users.');
  }
}

async function seedFriendships(users) {
  for (const friendship of FRIENDSHIPS) {
    await prisma.friendship.upsert({
      where: {
        requesterId_addresseeId: {
          requesterId: users[friendship.requester].id,
          addresseeId: users[friendship.addressee].id,
        },
      },
      create: {
        requesterId: users[friendship.requester].id,
        addresseeId: users[friendship.addressee].id,
        status: friendship.status,
      },
      update: {status: friendship.status},
    });
  }
  console.log('Seeded', FRIENDSHIPS.length, 'friendships.');
}

async function seedChats(users) {
  if ((await prisma.thread.count()) > 0) {
    console.log('Chat seed skipped: database already contains threads.');
    return;
  }

  const {me, aarav, diya, riya} = users;

  await prisma.thread.create({
    data: {
      id: 'seed-team-aura',
      isGroup: true,
      name: 'Team Aura',
      category: 'team',
      lastMessageAt: at(3),
      members: {
        create: [me, aarav, diya, riya].map(user => ({userId: user.id})),
      },
      messages: {
        create: [
          {
            senderId: aarav.id,
            text: 'Kickoff call at 5? Bring the wireframes.',
            status: 'READ',
            createdAt: at(4420),
          },
          {
            senderId: me.id,
            text: 'On my way, five minutes late',
            status: 'READ',
            createdAt: at(4410),
          },
          {
            senderId: me.id,
            text: 'Deck v2 is in the drive. Need eyes on slide 7.',
            status: 'READ',
            createdAt: at(48),
          },
          {
            senderId: aarav.id,
            text: 'Slide 7 still says 40,000 students. Our TAM is 4,000.',
            status: 'READ',
            createdAt: at(44),
          },
          {
            senderId: diya.id,
            text: 'I will fix the numbers tonight.',
            status: 'SENT',
            createdAt: at(40),
          },
          {
            senderId: aarav.id,
            text: 'Pitch deck v3 is up. Roast it before midnight.',
            status: 'SENT',
            createdAt: at(3),
          },
        ],
      },
    },
  });

  await prisma.thread.create({
    data: {
      id: 'seed-aarav',
      isGroup: false,
      name: null,
      category: 'team',
      lastMessageAt: at(5),
      members: {create: [{userId: me.id}, {userId: aarav.id}]},
      messages: {
        create: [
          {
            senderId: aarav.id,
            text: 'Bro, did you see the mentor feedback?',
            status: 'READ',
            createdAt: at(20),
          },
          {
            senderId: me.id,
            text: 'Just read it. They want a working demo, not slides.',
            status: 'READ',
            createdAt: at(15),
          },
          {
            senderId: aarav.id,
            text: 'Library at 4? I will bring the laptop.',
            status: 'SENT',
            createdAt: at(5),
          },
        ],
      },
    },
  });

  await prisma.thread.create({
    data: {
      id: 'seed-campus-gossip',
      isGroup: true,
      name: 'Campus Gossip',
      category: 'college',
      lastMessageAt: at(12),
      members: {
        create: [me, diya, aarav].map(user => ({userId: user.id})),
      },
      messages: {
        create: [
          {
            senderId: diya.id,
            text: 'Did anyone get the fest passes?',
            status: 'READ',
            createdAt: at(30),
          },
          {
            senderId: me.id,
            text: 'Who is DJing anyway?',
            status: 'READ',
            createdAt: at(20),
          },
          {
            senderId: diya.id,
            text: 'Some guy from Delhi. Lineup drops tomorrow.',
            status: 'SENT',
            createdAt: at(12),
          },
        ],
      },
    },
  });

  console.log('Seeded 3 demo threads.');
}

async function seedActivity(user) {
  for (let offset = 0; offset < ACTIVITY_PATTERN.length; offset += 1) {
    const date = daysAgo(offset);
    const actionCount = ACTIVITY_PATTERN[offset];
    await prisma.userActivity.upsert({
      where: {userId_date: {userId: user.id, date}},
      create: {userId: user.id, date, actionCount},
      update: {actionCount},
    });
  }
  console.log('Seeded 35 days of activity for', user.name);
}

async function seedPosts(users) {
  for (const post of POSTS) {
    const author = users[post.author];
    const createdAt = new Date(Date.now() - post.hoursAgo * 3_600_000);
    await prisma.post.upsert({
      where: {id: post.id},
      create: {
        id: post.id,
        authorId: author.id,
        content: post.content,
        type: post.type,
        createdAt,
      },
      update: {
        authorId: author.id,
        content: post.content,
        type: post.type,
      },
    });
  }
  console.log('Seeded', POSTS.length, 'feed posts.');
}

const ROOMS = [
  {
    id: 'seed-room-campus-gossip',
    title: 'Campus Gossip Hour 🗣️',
    topic: 'Fest passes, hostel tea and who is DJing tonight',
    host: 'riya',
    category: 'campus',
    listenersCount: 6,
  },
  {
    id: 'seed-room-pitch-roast',
    title: 'Pitch Deck Roast',
    topic: 'Bring your slides, leave your ego',
    host: 'aarav',
    category: 'startups',
    listenersCount: 5,
  },
  {
    id: 'seed-room-late-night-coding',
    title: 'Late Night Coding',
    topic: 'Shipping the last feature before sunrise',
    host: 'diya',
    category: 'tech',
    listenersCount: 4,
  },
  {
    id: 'seed-room-dsa-doubt-dump',
    title: 'DSA Doubt Dump',
    topic: 'Graphs, DP and last-minute panic',
    host: 'diya',
    category: 'campus',
    listenersCount: 3,
  },
  {
    id: 'seed-room-founder-coffee',
    title: 'Founder Coffee: Bengaluru',
    topic: 'Cold emails, warm filter coffee',
    host: 'riya',
    category: 'startups',
    listenersCount: 5,
  },
];

async function seedRooms(users) {
  for (const room of ROOMS) {
    await prisma.room.upsert({
      where: {id: room.id},
      create: {
        id: room.id,
        title: room.title,
        topic: room.topic,
        category: room.category,
        listenersCount: room.listenersCount,
        hostId: users[room.host].id,
      },
      update: {
        title: room.title,
        topic: room.topic,
        category: room.category,
        hostId: users[room.host].id,
        isLive: true,
      },
    });
  }
  console.log('Seeded', ROOMS.length, 'live rooms.');
}

async function main() {
  const users = await upsertUsers();
  await backfillUsernames();
  await seedFriendships(users);
  await seedChats(users);
  await seedActivity(users.me);
  await seedPosts(users);
  await seedRooms(users);
  console.log('Seed complete. Log in as demo@prabodh.app.');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
