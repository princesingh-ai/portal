import {create} from 'zustand';

import {
  acceptFriendRequest,
  declineFriendRequest,
  getFriendRequests,
  getFriends,
  getOrCreateDirectThread,
  searchUsers as apiSearchUsers,
  sendFriendRequest,
  updateProfile as apiUpdateProfile,
} from '../services/api';
import type {FriendRequest, SocialUser} from '../types';
import {useAuthStore} from './useAuthStore';
import {useChatStore} from './useChatStore';

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

/** Discards responses from a search the user has already typed past. */
let searchToken = 0;

type SocialState = {
  searchResults: SocialUser[];
  friends: SocialUser[];
  pendingRequests: FriendRequest[];
  loadingSearch: boolean;
  loadingFriends: boolean;
  error: string | null;
  searchUsers: (query: string) => Promise<void>;
  sendRequest: (userId: string) => Promise<boolean>;
  acceptRequest: (requestId: string) => Promise<void>;
  declineRequest: (requestId: string) => Promise<void>;
  updateProfile: (data: {
    name?: string;
    username?: string;
    bio?: string;
    avatarUrl?: string;
  }) => Promise<boolean>;
  fetchFriends: () => Promise<void>;
  fetchRequests: () => Promise<void>;
  /** Opens (or creates) the direct chat with a friend and returns its id. */
  startDM: (userId: string) => Promise<string | null>;
  reset: () => void;
};

export const useSocialStore = create<SocialState>((set, get) => ({
  searchResults: [],
  friends: [],
  pendingRequests: [],
  loadingSearch: false,
  loadingFriends: false,
  error: null,

  searchUsers: async query => {
    const trimmed = query.trim();
    if (!trimmed) {
      searchToken += 1;
      set({searchResults: [], loadingSearch: false, error: null});
      return;
    }

    const token = ++searchToken;
    set({loadingSearch: true, error: null});
    try {
      const results = await apiSearchUsers(trimmed);
      if (token === searchToken) {
        set({searchResults: results, loadingSearch: false});
      }
    } catch (error) {
      if (token === searchToken) {
        set({loadingSearch: false, error: messageOf(error)});
      }
    }
  },

  sendRequest: async userId => {
    // Flip the button instantly; roll back if the server refuses the request.
    const previous = get().searchResults;
    set(state => ({
      error: null,
      searchResults: state.searchResults.map(user =>
        user.id === userId ? {...user, friendshipStatus: 'pending'} : user,
      ),
    }));

    try {
      await sendFriendRequest(userId);
      return true;
    } catch (error) {
      set({searchResults: previous, error: messageOf(error)});
      return false;
    }
  },

  acceptRequest: async requestId => {
    const request = get().pendingRequests.find(item => item.id === requestId);
    try {
      await acceptFriendRequest(requestId);
      set(state => ({
        error: null,
        pendingRequests: state.pendingRequests.filter(
          item => item.id !== requestId,
        ),
        searchResults: request
          ? state.searchResults.map(user =>
              user.id === request.user.id
                ? {...user, friendshipStatus: 'friends', requestId: null}
                : user,
            )
          : state.searchResults,
      }));
      await get().fetchFriends();
    } catch (error) {
      set({error: messageOf(error)});
    }
  },

  declineRequest: async requestId => {
    try {
      await declineFriendRequest(requestId);
      set(state => ({
        error: null,
        pendingRequests: state.pendingRequests.filter(
          item => item.id !== requestId,
        ),
      }));
    } catch (error) {
      set({error: messageOf(error)});
    }
  },

  updateProfile: async data => {
    try {
      const user = await apiUpdateProfile(data);
      await useAuthStore.getState().updateUser(user);
      set({error: null});
      return true;
    } catch (error) {
      set({error: messageOf(error)});
      return false;
    }
  },

  fetchFriends: async () => {
    set({loadingFriends: true, error: null});
    try {
      set({friends: await getFriends(), loadingFriends: false});
    } catch (error) {
      set({loadingFriends: false, error: messageOf(error)});
    }
  },

  fetchRequests: async () => {
    try {
      set({pendingRequests: await getFriendRequests(), error: null});
    } catch (error) {
      set({error: messageOf(error)});
    }
  },

  startDM: async userId => {
    try {
      const thread = await getOrCreateDirectThread(userId);
      const me = useAuthStore.getState().user;
      if (me) {
        await useChatStore.getState().fetchThreads(me.id);
      }
      return thread.id;
    } catch (error) {
      set({error: messageOf(error)});
      return null;
    }
  },

  reset: () => {
    searchToken += 1;
    set({
      searchResults: [],
      friends: [],
      pendingRequests: [],
      loadingSearch: false,
      loadingFriends: false,
      error: null,
    });
  },
}));
