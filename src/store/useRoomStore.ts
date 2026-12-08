import {create} from 'zustand';

import type {Room, User} from '../types';

const person = (
  name: string,
  options: Partial<Pick<User, 'isSpeaking' | 'isMuted'>> = {},
): User => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  name,
  avatarUrl: null,
  isSpeaking: false,
  isMuted: false,
  ...options,
});

const listener = (name: string) => person(name, {isMuted: true});

const MOCK_ROOMS: Room[] = [
  {
    id: 'room-campus-gossip',
    title: 'Campus Gossip Hour 🗣️',
    topic: 'Fest passes, hostel tea and who is DJing tonight',
    host: person('Riya Nair'),
    speakers: [
      person('Aarav Mehta', {isSpeaking: true}),
      person('Diya Sharma'),
    ],
    listeners: [
      listener('Kabir Shah'),
      listener('Meera Iyer'),
      listener('Ishaan Rao'),
      listener('Ananya Bose'),
      listener('Neha Kulkarni'),
      listener('Rohan Kapoor'),
    ],
    isLive: true,
    category: 'campus',
  },
  {
    id: 'room-pitch-roast',
    title: 'Pitch Deck Roast',
    topic: 'Bring your slides, leave your ego',
    host: person('Aarav Mehta'),
    speakers: [
      person('Rohan Kapoor', {isSpeaking: true}),
      person('Meera Iyer'),
    ],
    listeners: [
      listener('Diya Sharma'),
      listener('Kabir Shah'),
      listener('Riya Nair'),
      listener('Ishaan Rao'),
      listener('Ananya Bose'),
    ],
    isLive: true,
    category: 'startups',
  },
  {
    id: 'room-late-night-coding',
    title: 'Late Night Coding',
    topic: 'Shipping the last feature before sunrise',
    host: person('Kabir Shah'),
    speakers: [
      person('Rohan Kapoor', {isSpeaking: true}),
      person('Ananya Bose'),
    ],
    listeners: [
      listener('Aarav Mehta'),
      listener('Neha Kulkarni'),
      listener('Ishaan Rao'),
      listener('Riya Nair'),
    ],
    isLive: true,
    category: 'tech',
  },
  {
    id: 'room-dsa-doubt-dump',
    title: 'DSA Doubt Dump',
    topic: 'Graphs, DP and last-minute panic',
    host: person('Diya Sharma'),
    speakers: [
      person('Ishaan Rao', {isSpeaking: true}),
      person('Neha Kulkarni'),
    ],
    listeners: [
      listener('Rohan Kapoor'),
      listener('Aarav Mehta'),
      listener('Meera Iyer'),
      listener('Kabir Shah'),
    ],
    isLive: true,
    category: 'campus',
  },
  {
    id: 'room-founder-coffee',
    title: 'Founder Coffee: Bengaluru',
    topic: 'Cold emails, warm filter coffee',
    host: person('Meera Iyer'),
    speakers: [person('Aarav Mehta', {isSpeaking: true}), person('Riya Nair')],
    listeners: [
      listener('Diya Sharma'),
      listener('Kabir Shah'),
      listener('Ishaan Rao'),
      listener('Neha Kulkarni'),
      listener('Ananya Bose'),
    ],
    isLive: true,
    category: 'startups',
  },
  {
    id: 'room-ai-agents',
    title: 'AI Agents After Hours',
    topic: 'MCPs, evals and what actually works',
    host: person('Ishaan Rao'),
    speakers: [person('Kabir Shah', {isSpeaking: true}), person('Ananya Bose')],
    listeners: [
      listener('Rohan Kapoor'),
      listener('Diya Sharma'),
      listener('Meera Iyer'),
      listener('Aarav Mehta'),
    ],
    isLive: true,
    category: 'tech',
  },
];

type RoomState = {
  rooms: Room[];
  activeRoomId: string | null;
  isMuted: boolean;
  handRaised: boolean;
  joinRoom: (id: string) => void;
  leaveRoom: () => void;
  toggleMute: () => void;
  raiseHand: () => void;
  lowerHand: () => void;
  setSpeakerSpeaking: (
    roomId: string,
    userId: string,
    isSpeaking: boolean,
  ) => void;
};

export const useRoomStore = create<RoomState>(set => ({
  rooms: MOCK_ROOMS,
  activeRoomId: null,
  isMuted: false,
  handRaised: false,

  joinRoom: id => set({activeRoomId: id, isMuted: false, handRaised: false}),

  leaveRoom: () => set({activeRoomId: null, isMuted: false, handRaised: false}),

  toggleMute: () => set(state => ({isMuted: !state.isMuted})),

  raiseHand: () => set({handRaised: true}),

  lowerHand: () => set({handRaised: false}),

  // One green ring at a time keeps the stage readable.
  setSpeakerSpeaking: (roomId, userId, isSpeaking) =>
    set(state => ({
      rooms: state.rooms.map(room =>
        room.id === roomId
          ? {
              ...room,
              speakers: room.speakers.map(speaker => ({
                ...speaker,
                isSpeaking:
                  speaker.id === userId
                    ? isSpeaking
                    : isSpeaking
                    ? false
                    : speaker.isSpeaking,
              })),
            }
          : room,
      ),
    })),
}));

export const useRoom = (roomId: string | null) =>
  useRoomStore(state =>
    roomId ? state.rooms.find(room => room.id === roomId) : undefined,
  );
