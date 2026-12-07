import axios from 'axios';
import {create} from 'zustand';

import {API_URL} from '../services/api';
import type {Post, UserActivity} from '../types';
import {useAuthStore} from './useAuthStore';

const messageOf = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as {error?: string} | undefined;
    return data?.error ?? error.message;
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
};

const authHeaders = () => {
  const token = useAuthStore.getState().token;
  return token ? {Authorization: `Bearer ${token}`} : {};
};

type HubState = {
  posts: Post[];
  streakData: UserActivity[];
  /** Local-only likes, keyed by post id so recycled cards cannot leak state. */
  likedPostIds: string[];
  loadingFeed: boolean;
  loadingStreaks: boolean;
  error: string | null;
  fetchFeed: () => Promise<void>;
  fetchStreaks: () => Promise<void>;
  refresh: () => Promise<void>;
  toggleLike: (postId: string) => void;
  reset: () => void;
};

export const useHubStore = create<HubState>((set, get) => ({
  posts: [],
  streakData: [],
  likedPostIds: [],
  loadingFeed: false,
  loadingStreaks: false,
  error: null,

  fetchFeed: async () => {
    set({
      loadingFeed: get().posts.length === 0,
      error: null,
    });
    try {
      const {data} = await axios.get<Post[]>(`${API_URL}/api/posts`, {
        headers: authHeaders(),
      });
      set({posts: data, loadingFeed: false});
    } catch (error) {
      set({loadingFeed: false, error: messageOf(error)});
    }
  },

  fetchStreaks: async () => {
    set({
      loadingStreaks: get().streakData.length === 0,
      error: null,
    });
    try {
      const {data} = await axios.get<UserActivity[]>(`${API_URL}/api/streaks`, {
        headers: authHeaders(),
      });
      set({streakData: data, loadingStreaks: false});
    } catch (error) {
      set({loadingStreaks: false, error: messageOf(error)});
    }
  },

  refresh: async () => {
    await Promise.all([get().fetchFeed(), get().fetchStreaks()]);
  },

  toggleLike: postId => {
    set(state => ({
      likedPostIds: state.likedPostIds.includes(postId)
        ? state.likedPostIds.filter(id => id !== postId)
        : [...state.likedPostIds, postId],
    }));
  },

  reset: () =>
    set({
      posts: [],
      streakData: [],
      likedPostIds: [],
      loadingFeed: false,
      loadingStreaks: false,
      error: null,
    }),
}));
