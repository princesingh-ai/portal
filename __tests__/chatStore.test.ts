import {beforeEach, expect, it, jest} from '@jest/globals';

import {useChatStore} from '../src/store/useChatStore';
import type {ChatThread} from '../src/types';

jest.mock('../src/services/socket', () => ({getSocket: () => null}));

const thread = (id: string, lastMessageAt: number): ChatThread => ({
  id,
  name: id,
  avatarUrl: null,
  isGroup: false,
  category: 'team',
  unreadCount: 0,
  membersCount: 2,
  members: {},
  messages: [],
  lastMessageAt,
});

beforeEach(() => {
  useChatStore.getState().reset();
});

it('inserts a socket-created thread once, newest first', () => {
  const store = useChatStore.getState();

  store.receiveThread(thread('older', 1_000));
  store.receiveThread(thread('newer', 3_000));
  // A reconnect or duplicate event must not add the same chat twice.
  store.receiveThread(thread('newer', 3_000));

  expect(useChatStore.getState().threads.map(item => item.id)).toEqual([
    'newer',
    'older',
  ]);
});
