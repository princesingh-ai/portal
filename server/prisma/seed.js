const {prisma} = require('../prisma');

const at = minutesAgo => new Date(Date.now() - minutesAgo * 60_000);

// Demo identity: log in with 9999999999 (OTP prints in the server console).
const USERS = [
  {phoneNumber: '919999999999', name: 'You'},
  {phoneNumber: '918888888881', name: 'Aarav Mehta'},
  {phoneNumber: '918888888882', name: 'Diya Sharma'},
  {phoneNumber: '918888888883', name: 'Riya Nair'},
];

async function main() {
  if ((await prisma.thread.count()) > 0) {
    console.log('Seed skipped: database already contains threads.');
    return;
  }

  const users = {};
  for (const user of USERS) {
    users[user.name] = await prisma.user.upsert({
      where: {phoneNumber: user.phoneNumber},
      create: user,
      update: {name: user.name},
    });
  }
  const {
    You: me,
    'Aarav Mehta': aarav,
    'Diya Sharma': diya,
    'Riya Nair': riya,
  } = users;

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
            text: 'On my way, five minutes late 🙃',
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
      name: 'Campus Gossip 🗣️',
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

  console.log('Seeded demo users and 3 threads. Log in as 919999999999.');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
