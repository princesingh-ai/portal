import {beforeEach, expect, it, jest} from '@jest/globals';

import {getSocket} from '../src/services/socket';
import {useChatStore} from '../src/store/useChatStore';
import type {ChatThread} from '../src/types';

jest.mock('../src/services/socket', () => ({
  getSocket: jest.fn(() => null),
}));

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
  jest.mocked(getSocket).mockReturnValue(null);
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

it('sends a GIF attachment without text and renders it as a GIF', async () => {
  const emitWithAck = jest.fn(async (_event: string, _payload: unknown) => ({
    message: {
      id: 'message-1',
      threadId: 'thread-1',
      senderId: 'me',
      text: '',
      type: 'gif',
      mediaUrl: 'https://example.com/fun.gif',
      status: 'SENT',
      replyToId: null,
      createdAt: '2026-12-08T10:00:00.000Z',
    },
  }));
  const socket = {
    connected: true,
    timeout: () => ({emitWithAck}),
  };

  jest
    .mocked(getSocket)
    .mockReturnValue(socket as unknown as ReturnType<typeof getSocket>);
  useChatStore.setState({threads: [thread('thread-1', 0)]});

  await expect(
    useChatStore.getState().sendMessage('thread-1', '', undefined, {
      type: 'gif',
      mediaUrl: 'https://example.com/fun.gif',
    }),
  ).resolves.toBe(true);

  expect(emitWithAck).toHaveBeenCalledWith(
    'send_message',
    expect.objectContaining({
      type: 'gif',
      mediaUrl: 'https://example.com/fun.gif',
    }),
  );
  expect(useChatStore.getState().threads[0].messages[0]).toMatchObject({
    type: 'gif',
    mediaUrl: 'https://example.com/fun.gif',
  });
});
