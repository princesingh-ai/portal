import {beforeEach, expect, it, jest} from '@jest/globals';

import * as api from '../src/services/api';
import {useAuthStore} from '../src/store/useAuthStore';
import {useSocialStore} from '../src/store/useSocialStore';
import type {SessionUser, SocialUser} from '../src/types';

jest.mock('../src/services/api', () => ({
  setAuthToken: jest.fn(),
  requestOtp: jest.fn(),
  verifyOtp: jest.fn(),
  searchUsers: jest.fn(),
  sendFriendRequest: jest.fn(),
  acceptFriendRequest: jest.fn(),
  declineFriendRequest: jest.fn(),
  getFriends: jest.fn(),
  getFriendRequests: jest.fn(),
  getOrCreateDirectThread: jest.fn(),
  updateProfile: jest.fn(),
}));

jest.mock('../src/store/useChatStore', () => ({
  useChatStore: {getState: () => ({fetchThreads: jest.fn()})},
}));

const me: SessionUser = {
  id: 'user-1',
  email: 'demo@prabodh.app',
  name: 'Rohan',
  username: 'rohan_k',
  bio: null,
  avatarUrl: null,
};

const aarav: SocialUser = {
  id: 'user-2',
  name: 'Aarav',
  username: 'aarav_m',
  avatarUrl: null,
  bio: null,
  friendshipStatus: 'none',
  requestId: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  useSocialStore.getState().reset();
  useAuthStore.setState({token: 'token', user: me});
});

it('marks a search hit as pending after sending a request', async () => {
  jest.mocked(api.searchUsers).mockResolvedValue([aarav]);
  jest
    .mocked(api.sendFriendRequest)
    .mockResolvedValue({id: 'friendship-1', status: 'PENDING'});

  await useSocialStore.getState().searchUsers('aarav');
  expect(useSocialStore.getState().searchResults).toHaveLength(1);

  await useSocialStore.getState().sendRequest('user-2');
  expect(useSocialStore.getState().searchResults[0].friendshipStatus).toBe(
    'pending',
  );
});

it('rolls back the optimistic request when the server rejects it', async () => {
  jest.mocked(api.searchUsers).mockResolvedValue([aarav]);
  jest.mocked(api.sendFriendRequest).mockRejectedValue(new Error('offline'));

  await useSocialStore.getState().searchUsers('aarav');
  await expect(useSocialStore.getState().sendRequest('user-2')).resolves.toBe(
    false,
  );

  expect(useSocialStore.getState().searchResults[0].friendshipStatus).toBe(
    'none',
  );
  expect(useSocialStore.getState().error).toBe('offline');
});

it('accepts a request and refreshes the friend list', async () => {
  jest
    .mocked(api.getFriendRequests)
    .mockResolvedValue([
      {id: 'friendship-1', createdAt: '2026-12-08T10:00:00.000Z', user: aarav},
    ]);
  jest
    .mocked(api.acceptFriendRequest)
    .mockResolvedValue({id: 'friendship-1', status: 'ACCEPTED'});
  jest
    .mocked(api.getFriends)
    .mockResolvedValue([{...aarav, friendshipStatus: 'friends'}]);

  await useSocialStore.getState().fetchRequests();
  await useSocialStore.getState().acceptRequest('friendship-1');

  expect(useSocialStore.getState().pendingRequests).toEqual([]);
  expect(useSocialStore.getState().friends).toHaveLength(1);
});

it('keeps the auth session in sync after a profile edit', async () => {
  jest
    .mocked(api.updateProfile)
    .mockResolvedValue({...me, name: 'Rohan K', bio: 'Shipping fast'});

  const ok = await useSocialStore.getState().updateProfile({
    name: 'Rohan K',
    username: 'rohan_k',
    bio: 'Shipping fast',
  });

  expect(ok).toBe(true);
  expect(useAuthStore.getState().user).toMatchObject({
    name: 'Rohan K',
    bio: 'Shipping fast',
  });
});
