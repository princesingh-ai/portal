import axios from 'axios';
import {create} from 'zustand';

import {
  API_URL,
  createPost as apiCreatePost,
  likePost,
  repostPost,
} from '../services/api';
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
  /** Liked post ids, seeded from the feed and toggled optimistically. */
  likedPostIds: string[];
  /** Posts reposted in this session; the count adds one until the next fetch. */
  repostedPostIds: string[];
  loadingFeed: boolean;
  loadingStreaks: boolean;
  /** The optimistic post that should slide into the feed. */
  justCreatedId: string | null;
  error: string | null;
  fetchFeed: () => Promise<void>;
  fetchStreaks: () => Promise<void>;
  refresh: () => Promise<void>;
  createPost: (content: string, imageUrl?: string) => Promise<boolean>;
  toggleLike: (postId: string) => Promise<void>;
  repost: (postId: string) => Promise<boolean>;
  /** Bumps a card's comment count after a comment is accepted by the server. */
  incrementCommentCount: (postId: string) => void;
  reset: () => void;
};

export const useHubStore = create<HubState>((set, get) => ({
  posts: [],
  streakData: [],
  likedPostIds: [],
  repostedPostIds: [],
  loadingFeed: false,
  loadingStreaks: false,
  justCreatedId: null,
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
      set({
        posts: data,
        likedPostIds: data.filter(post => post.likedByMe).map(post => post.id),
        loadingFeed: false,
        repostedPostIds: [],
      });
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

  createPost: async (content, imageUrl) => {
    const author = useAuthStore.getState().user;
    const optimisticId = `local-${Date.now()}`;
    const optimistic: Post = {
      id: optimisticId,
      authorId: author?.id ?? '',
      content,
      type: imageUrl ? 'IMAGE' : 'TEXT',
      imageUrl: imageUrl ?? null,
      createdAt: new Date().toISOString(),
      author: {
        id: author?.id ?? '',
        name: author?.name ?? null,
        avatarUrl: author?.avatarUrl ?? null,
      },
      authorName: author?.name?.trim() || 'You',
      commentCount: 0,
      repostCount: 0,
    };

    set(state => ({
      posts: [optimistic, ...state.posts],
      justCreatedId: optimisticId,
      error: null,
    }));

    try {
      const created = await apiCreatePost(
        content,
        imageUrl ? 'IMAGE' : 'TEXT',
        imageUrl,
      );
      // shortcut: the optimistic row keeps its local id until the next feed
      // refresh, so the slide-in is not interrupted by a remount.
      set(state => ({
        posts: state.posts.map(post =>
          post.id === optimisticId ? {...created, id: optimisticId} : post,
        ),
        justCreatedId: null,
      }));
      return true;
    } catch (error) {
      set(state => ({
        posts: state.posts.filter(post => post.id !== optimisticId),
        justCreatedId: null,
        error: messageOf(error),
      }));
      return false;
    }
  },

  toggleLike: async postId => {
    const wasLiked = get().likedPostIds.includes(postId);
    const previousIds = get().likedPostIds;
    const previousCount =
      get().posts.find(post => post.id === postId)?.likeCount ?? 0;

    set(state => ({
      error: null,
      likedPostIds: wasLiked
        ? state.likedPostIds.filter(id => id !== postId)
        : [...state.likedPostIds, postId],
      posts: state.posts.map(post =>
        post.id === postId
          ? {
              ...post,
              likeCount: Math.max(0, previousCount + (wasLiked ? -1 : 1)),
              likedByMe: !wasLiked,
            }
          : post,
      ),
    }));

    try {
      const result = await likePost(postId);
      set(state => ({
        likedPostIds: result.liked
          ? [...new Set([...state.likedPostIds, postId])]
          : state.likedPostIds.filter(id => id !== postId),
        posts: state.posts.map(post =>
          post.id === postId
            ? {...post, likeCount: result.likeCount, likedByMe: result.liked}
            : post,
        ),
      }));
    } catch (error) {
      set(state => ({
        likedPostIds: previousIds,
        posts: state.posts.map(post =>
          post.id === postId
            ? {...post, likeCount: previousCount, likedByMe: wasLiked}
            : post,
        ),
        error: messageOf(error),
      }));
    }
  },

  incrementCommentCount: postId =>
    set(state => ({
      posts: state.posts.map(post =>
        post.id === postId
          ? {...post, commentCount: post.commentCount + 1}
          : post,
      ),
    })),

  repost: async postId => {
    if (get().repostedPostIds.includes(postId)) {
      return true;
    }
    set(state => ({
      repostedPostIds: [...state.repostedPostIds, postId],
      error: null,
    }));

    try {
      await repostPost(postId);
      return true;
    } catch (error) {
      set(state => ({
        repostedPostIds: state.repostedPostIds.filter(id => id !== postId),
        error: messageOf(error),
      }));
      return false;
    }
  },

  reset: () =>
    set({
      posts: [],
      streakData: [],
      likedPostIds: [],
      repostedPostIds: [],
      loadingFeed: false,
      loadingStreaks: false,
      justCreatedId: null,
      error: null,
    }),
}));
