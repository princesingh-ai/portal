import {beforeEach, expect, it, jest} from '@jest/globals';

import {createPost as apiCreatePost, repostPost} from '../src/services/api';
import {useAuthStore} from '../src/store/useAuthStore';
import {useHubStore} from '../src/store/useHubStore';
import type {Post} from '../src/types';

jest.mock('../src/services/api', () => ({
  API_URL: 'http://test.local',
  createPost: jest.fn(),
  repostPost: jest.fn(),
}));

const mockedCreatePost = jest.mocked(apiCreatePost);
const mockedRepostPost = jest.mocked(repostPost);

const serverPost: Post = {
  id: 'server-post',
  authorId: 'user-1',
  content: 'Shipped the demo',
  type: 'TEXT',
  createdAt: '2026-12-08T10:00:00.000Z',
  author: {id: 'user-1', name: 'Rohan', avatarUrl: null},
  authorName: 'Rohan',
  commentCount: 0,
  repostCount: 0,
};

beforeEach(() => {
  useAuthStore.setState({
    user: {
      id: 'user-1',
      email: 'demo@prabodh.app',
      name: 'Rohan',
      avatarUrl: null,
    },
  });
  useHubStore.getState().reset();
  mockedCreatePost.mockReset();
  mockedRepostPost.mockReset();
});

it('adds an optimistic post before the request resolves', async () => {
  mockedCreatePost.mockResolvedValue(serverPost);

  const pending = useHubStore.getState().createPost('Shipped the demo');

  expect(useHubStore.getState().posts[0]).toMatchObject({
    content: 'Shipped the demo',
    authorName: 'Rohan',
  });
  expect(useHubStore.getState().posts[0].id).toMatch(/^local-/);

  await pending;

  const saved = useHubStore.getState().posts[0];
  expect(saved.id).toMatch(/^local-/);
  expect(saved.createdAt).toBe(serverPost.createdAt);
});

it('removes the optimistic post when the request fails', async () => {
  mockedCreatePost.mockRejectedValue(new Error('offline'));

  await expect(
    useHubStore.getState().createPost('Will not publish'),
  ).resolves.toBe(false);

  expect(useHubStore.getState().posts).toEqual([]);
  expect(useHubStore.getState().error).toBe('offline');
});

it('counts a repost once and rolls back when the request fails', async () => {
  mockedRepostPost.mockResolvedValue({repostCount: 1});

  await expect(useHubStore.getState().repost('server-post')).resolves.toBe(
    true,
  );
  await useHubStore.getState().repost('server-post');

  expect(useHubStore.getState().repostedPostIds).toEqual(['server-post']);
  expect(mockedRepostPost).toHaveBeenCalledTimes(1);

  mockedRepostPost.mockRejectedValue(new Error('offline'));
  await expect(useHubStore.getState().repost('another-post')).resolves.toBe(
    false,
  );

  expect(useHubStore.getState().repostedPostIds).toEqual(['server-post']);
});
