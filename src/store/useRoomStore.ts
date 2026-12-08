import {create} from 'zustand';

import {
  getRooms as apiGetRooms,
  joinRoom as apiJoinRoom,
} from '../services/api';
import type {Room} from '../types';

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

type RoomState = {
  rooms: Room[];
  activeRoomId: string | null;
  isMuted: boolean;
  handRaised: boolean;
  loading: boolean;
  joiningRoomId: string | null;
  error: string | null;
  fetchRooms: () => Promise<void>;
  joinRoom: (id: string) => Promise<boolean>;
  leaveRoom: () => void;
  toggleMute: () => void;
  raiseHand: () => void;
  lowerHand: () => void;
  reset: () => void;
};

export const useRoomStore = create<RoomState>((set, get) => ({
  rooms: [],
  activeRoomId: null,
  isMuted: false,
  handRaised: false,
  loading: false,
  joiningRoomId: null,
  error: null,

  fetchRooms: async () => {
    set({loading: get().rooms.length === 0, error: null});
    try {
      set({rooms: await apiGetRooms(), loading: false});
    } catch (error) {
      set({loading: false, error: messageOf(error)});
    }
  },

  joinRoom: async id => {
    // The lobby already joins before navigating; the live room calls this
    // again on mount, so skip the duplicate POST.
    if (get().activeRoomId === id) {
      return true;
    }
    set({joiningRoomId: id, error: null});
    try {
      const joined = await apiJoinRoom(id);
      set(state => ({
        rooms: state.rooms.map(room => (room.id === id ? joined : room)),
        activeRoomId: id,
        isMuted: false,
        handRaised: false,
        joiningRoomId: null,
      }));
      return true;
    } catch (error) {
      set({joiningRoomId: null, error: messageOf(error)});
      return false;
    }
  },

  leaveRoom: () => set({activeRoomId: null, isMuted: false, handRaised: false}),

  toggleMute: () => set(state => ({isMuted: !state.isMuted})),

  raiseHand: () => set({handRaised: true}),

  lowerHand: () => set({handRaised: false}),

  reset: () =>
    set({
      rooms: [],
      activeRoomId: null,
      isMuted: false,
      handRaised: false,
      loading: false,
      joiningRoomId: null,
      error: null,
    }),
}));

export const useRoom = (roomId: string | null) =>
  useRoomStore(state =>
    roomId ? state.rooms.find(room => room.id === roomId) : undefined,
  );
