import type {ChatThread, Message, MessageStatus} from '../types';
import {ME} from '../types';

const now = Date.now();
const at = (minutesAgo: number) => now - minutesAgo * 60_000;

const mine = (
  id: string,
  text: string,
  minutesAgo: number,
  status: MessageStatus = 'read',
): Message => ({id, senderId: ME, text, timestamp: at(minutesAgo), status});

const theirs = (
  id: string,
  senderId: string,
  text: string,
  minutesAgo: number,
): Message => ({
  id,
  senderId,
  text,
  timestamp: at(minutesAgo),
  status: 'read',
});

const image = (
  id: string,
  senderId: string,
  minutesAgo: number,
  mediaUrl: string,
): Message => ({
  id,
  senderId,
  text: '',
  timestamp: at(minutesAgo),
  status: 'read',
  mediaUrl,
});

/** Hand-written campus + startup chatter. Newest thread first. */
export const mockChats: ChatThread[] = [
  {
    id: 'team-aura',
    name: 'Team Aura',
    avatarUrl: null,
    isGroup: true,
    category: 'team',
    unreadCount: 2,
    membersCount: 5,
    members: {
      aarav: 'Aarav Mehta',
      diya: 'Diya Sharma',
      ishaan: 'Ishaan Verma',
      riya: 'Riya Nair',
    },
    messages: [
      theirs(
        'aura-0a',
        'aarav',
        'Kickoff call at 5? Bring the wireframes.',
        4420,
      ),
      mine('aura-0b', 'On my way, five minutes late 🙃', 4410),
      theirs('aura-0c', 'riya', 'Deck v1 is out. Tear it apart.', 1550),
      theirs('aura-0d', 'diya', 'Finally 😭 Sending the link now.', 1540),
      mine('aura-1', 'Deck v2 is in the drive. Need eyes on slide 7.', 48),
      theirs(
        'aura-2',
        'aarav',
        'Slide 7 still says 40,000 students. Our TAM is 4,000.',
        44,
      ),
      theirs('aura-3', 'diya', 'I will fix the numbers tonight.', 40),
      theirs(
        'aura-4',
        'ishaan',
        'Also the logo is still the old one on slide 1 😭',
        36,
      ),
      theirs('aura-5', 'riya', 'Guys, Prabodh review is tomorrow at 10 am.', 8),
      theirs(
        'aura-6',
        'aarav',
        'Pitch deck v3 is up. Roast it before midnight.',
        3,
      ),
    ],
  },
  {
    id: 'aarav',
    name: 'Aarav Mehta',
    avatarUrl: null,
    isGroup: false,
    category: 'team',
    unreadCount: 0,
    membersCount: 2,
    members: {
      aarav: 'Aarav Mehta',
    },
    messages: [
      theirs('aarav-1', 'aarav', 'Bro, did you see the mentor feedback?', 20),
      mine(
        'aarav-2',
        'Just read it. They want a working demo, not slides.',
        15,
      ),
      theirs('aarav-3', 'aarav', 'Library at 4? I will bring the laptop.', 5),
      image('aarav-4', ME, 4, 'https://picsum.photos/400/300'),
    ],
  },
  {
    id: 'campus-gossip',
    name: 'Campus Gossip 🗣️',
    avatarUrl: null,
    isGroup: true,
    category: 'college',
    unreadCount: 5,
    membersCount: 48,
    members: {
      diya: 'Diya Sharma',
      kabir: 'Kabir Sethi',
      ishaan: 'Ishaan Verma',
    },
    messages: [
      theirs('gossip-1', 'diya', 'Did anyone get the fest passes?', 30),
      theirs(
        'gossip-2',
        'kabir',
        'They are selling them at the library counter, 200 bucks.',
        28,
      ),
      theirs('gossip-3', 'ishaan', '200 for a DJ night is robbery', 25),
      mine('gossip-4', 'Who is DJing anyway?', 20),
      theirs(
        'gossip-5',
        'diya',
        'Some guy from Delhi. Lineup drops tomorrow.',
        14,
      ),
      theirs(
        'gossip-6',
        'kabir',
        'Security is checking IDs at the gate this year.',
        12,
      ),
    ],
  },
  {
    id: 'diya',
    name: 'Diya Sharma',
    avatarUrl: null,
    isGroup: false,
    category: 'team',
    unreadCount: 0,
    membersCount: 2,
    members: {
      diya: 'Diya Sharma',
    },
    messages: [
      mine('diya-1', 'Send me the references when you get a sec.', 60),
      theirs(
        'diya-2',
        'diya',
        'Sending now, they are all glassy and warm.',
        28,
      ),
      theirs('diya-3', 'diya', 'Sent you the design references', 26),
      image('diya-4', 'diya', 25, 'https://picsum.photos/400/300'),
    ],
  },
  {
    id: 'prabodh-mentors',
    name: 'Prabodh Mentors',
    avatarUrl: null,
    isGroup: true,
    category: 'team',
    unreadCount: 0,
    membersCount: 6,
    members: {
      meera: 'Meera Raghavan',
      saarthak: 'Saarthak Jain',
      riya: 'Riya Nair',
    },
    messages: [
      theirs('mentor-1', 'meera', 'Reminder: office hours today.', 90),
      theirs(
        'mentor-2',
        'saarthak',
        'Can we move it to 6:30? Lab review till 6.',
        70,
      ),
      theirs('mentor-3', 'meera', '6:30 works. Same room, 4th floor.', 48),
    ],
  },
  {
    id: 'ishaan',
    name: 'Ishaan Verma',
    avatarUrl: null,
    isGroup: false,
    category: 'team',
    unreadCount: 0,
    membersCount: 2,
    members: {
      ishaan: 'Ishaan Verma',
    },
    messages: [
      theirs('ishaan-1', 'ishaan', 'Bro the demo went INSANE', 75),
      mine('ishaan-2', 'No way, what did they say?', 70),
      theirs(
        'ishaan-3',
        'ishaan',
        'They asked for a follow-up on Friday 😭🔥',
        60,
      ),
    ],
  },
  {
    id: 'placement-cell',
    name: 'Placement Cell',
    avatarUrl: null,
    isGroup: true,
    category: 'college',
    unreadCount: 1,
    membersCount: 12,
    members: {
      tps: 'TPS Office',
      anjali: 'Dr. Anjali Rao',
    },
    messages: [
      theirs(
        'place-1',
        'tps',
        'Zomato shortlist is out. Check the sheet.',
        150,
      ),
      mine('place-2', 'Congrats to everyone who made it 🙌', 140),
      theirs('place-3', 'tps', 'Interviews from Monday. Formals only.', 120),
    ],
  },
  {
    id: 'riya',
    name: 'Riya Nair',
    avatarUrl: null,
    isGroup: false,
    category: 'team',
    unreadCount: 0,
    membersCount: 2,
    members: {
      riya: 'Riya Nair',
    },
    messages: [
      theirs('riya-1', 'riya', 'Investor call at 11. Do not be late.', 190),
      mine('riya-2', 'Already in the call room.', 185, 'delivered'),
      theirs('riya-3', 'riya', 'You are the only one on time, as usual.', 180),
    ],
  },
  {
    id: 'hostel-c',
    name: 'Hostel Block C',
    avatarUrl: null,
    isGroup: true,
    category: 'college',
    unreadCount: 0,
    membersCount: 90,
    members: {
      warden: 'Warden Office',
      rohan: 'Rohan Gupta',
    },
    messages: [
      theirs(
        'hostel-1',
        'warden',
        'Water supply tomorrow only 7 to 9 am.',
        1560,
      ),
      theirs('hostel-2', 'rohan', 'Again??', 1550),
    ],
  },
  {
    id: 'design-club',
    name: 'Design Club DMA',
    avatarUrl: null,
    isGroup: true,
    category: 'college',
    unreadCount: 3,
    membersCount: 64,
    members: {
      meher: 'Meher Kapoor',
      kabir: 'Kabir Sethi',
    },
    messages: [
      theirs(
        'design-1',
        'meher',
        'Poster submissions close Friday 11:59 pm.',
        1810,
      ),
      mine('design-2', 'Can we submit two entries?', 1800),
      theirs('design-3', 'meher', 'Two max per person.', 1790),
    ],
  },
  {
    id: 'anjali-rao',
    name: 'Dr. Anjali Rao',
    avatarUrl: null,
    isGroup: false,
    category: 'college',
    unreadCount: 0,
    membersCount: 2,
    members: {
      anjali: 'Dr. Anjali Rao',
    },
    messages: [
      theirs(
        'anjali-1',
        'anjali',
        'Your abstract is decent but the methodology is missing.',
        4330,
      ),
      mine('anjali-2', "Adding it tonight, ma'am.", 4320),
    ],
  },
  {
    id: 'kabir-rohan',
    name: 'Kabir & Rohan',
    avatarUrl: null,
    isGroup: true,
    category: 'team',
    unreadCount: 0,
    membersCount: 3,
    members: {
      rohan: 'Rohan Gupta',
      kabir: 'Kabir Sethi',
    },
    messages: [
      theirs('kr-1', 'rohan', 'Pushed the auth fix to main.', 7210),
      theirs('kr-2', 'kabir', 'Legend. Deploying now.', 7200),
    ],
  },
];
