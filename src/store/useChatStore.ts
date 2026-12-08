import {create} from 'zustand';

import {getMessages, getThreads, mapMessage, mapThread} from '../services/api';
import {getSocket} from '../services/socket';
import type {ChatThread, Message, MessageStatus} from '../types';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export type MessageAttachment = {
  type: 'audio' | 'gif';
  mediaUrl: string;
  durationMs?: number;
};

type ChatState = {
  threads: ChatThread[];
  activeThreadId: string | null;
  /** Id of the message just sent, so its bubble can animate in once. */
  lastSentId: string | null;
  loadingThreads: boolean;
  connectionStatus: ConnectionStatus;
  error: string | null;
  reset: () => void;
  setActiveThread: (threadId: string | null) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  fetchThreads: (myUserId: string) => Promise<void>;
  fetchMessages: (threadId: string) => Promise<void>;
  sendMessage: (
    threadId: string,
    text: string,
    replyToId?: string,
    attachment?: MessageAttachment,
  ) => Promise<boolean>;
  receiveMessage: (message: Message, myUserId: string) => void;
  /** Inserts a thread created on another device / by the other person. */
  receiveThread: (thread: ChatThread) => void;
  applyMessageStatus: (messageId: string, status: MessageStatus) => void;
  applyMessagesRead: (
    threadId: string,
    readerId: string,
    myUserId: string,
  ) => void;
  markRead: (threadId: string) => void;
  reactToMessage: (threadId: string, messageId: string, emoji: string) => void;
};

const STATUS_RANK: Record<MessageStatus, number> = {
  sent: 0,
  delivered: 1,
  read: 2,
};

const newestFirst = (a: ChatThread, b: ChatThread) =>
  lastTimestamp(b) - lastTimestamp(a);

const lastTimestamp = (thread: ChatThread) =>
  thread.messages[thread.messages.length - 1]?.timestamp ??
  thread.lastMessageAt ??
  0;

/** Adds a message or refreshes the copy we already have with the same id. */
const upsertMessage = (messages: Message[], message: Message): Message[] => {
  const index = messages.findIndex(existing => existing.id === message.id);
  if (index === -1) {
    return [...messages, message].sort((a, b) => a.timestamp - b.timestamp);
  }
  const current = messages[index];
  const next = [...messages];
  next[index] = {
    ...current,
    ...message,
    // Events can arrive out of order; never walk a tick backwards.
    status:
      STATUS_RANK[message.status] >= STATUS_RANK[current.status]
        ? message.status
        : current.status,
  };
  return next;
};

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

export const useChatStore = create<ChatState>((set, get) => ({
  threads: [],
  activeThreadId: null,
  lastSentId: null,
  loadingThreads: false,
  connectionStatus: 'connecting',
  error: null,

  reset: () =>
    set({
      threads: [],
      activeThreadId: null,
      lastSentId: null,
      loadingThreads: false,
      error: null,
    }),

  setActiveThread: threadId => set({activeThreadId: threadId}),

  setConnectionStatus: status => set({connectionStatus: status}),

  fetchThreads: async myUserId => {
    set({loadingThreads: true, error: null});
    try {
      const threads = (await getThreads())
        .map(thread => mapThread(thread, myUserId))
        .sort(newestFirst);
      set({threads, loadingThreads: false});
    } catch (error) {
      set({loadingThreads: false, error: messageOf(error)});
    }
  },

  fetchMessages: async threadId => {
    try {
      const messages = (await getMessages(threadId)).map(mapMessage);
      set(state => ({
        threads: state.threads.map(thread =>
          thread.id === threadId ? {...thread, messages} : thread,
        ),
      }));
    } catch (error) {
      set({error: messageOf(error)});
    }
  },

  sendMessage: async (threadId, text, replyToId, attachment) => {
    const body = text.trim();
    const socket = getSocket();
    if (!body && !attachment) {
      return false;
    }
    if (!socket?.connected) {
      set({error: 'You are offline. Reconnecting…'});
      return false;
    }

    try {
      const ack = await socket.timeout(10_000).emitWithAck('send_message', {
        threadId,
        text: body,
        replyToId,
        ...(attachment ?? {}),
      });
      if (ack?.error) {
        throw new Error(ack.error);
      }

      const message = mapMessage(ack.message);
      set(state => ({
        lastSentId: message.id,
        error: null,
        threads: state.threads.map(thread =>
          thread.id === threadId
            ? {...thread, messages: upsertMessage(thread.messages, message)}
            : thread,
        ),
      }));
      return true;
    } catch (error) {
      set({error: messageOf(error)});
      return false;
    }
  },

  receiveMessage: (message, myUserId) => {
    const {activeThreadId} = get();
    const mine = message.senderId === myUserId;
    const active = activeThreadId === message.threadId;

    set(state => ({
      threads: state.threads
        .map(thread =>
          thread.id === message.threadId
            ? {
                ...thread,
                messages: upsertMessage(thread.messages, message),
                unreadCount:
                  mine || active ? thread.unreadCount : thread.unreadCount + 1,
              }
            : thread,
        )
        .sort(newestFirst),
    }));

    if (!mine && active) {
      get().markRead(message.threadId);
    }
  },

  receiveThread: thread =>
    set(state =>
      state.threads.some(existing => existing.id === thread.id)
        ? state
        : {threads: [thread, ...state.threads].sort(newestFirst)},
    ),

  applyMessageStatus: (messageId, status) =>
    set(state => ({
      threads: state.threads.map(thread => {
        const index = thread.messages.findIndex(
          message => message.id === messageId,
        );
        if (index === -1) {
          return thread;
        }
        if (STATUS_RANK[status] <= STATUS_RANK[thread.messages[index].status]) {
          return thread;
        }
        const messages = [...thread.messages];
        messages[index] = {...messages[index], status};
        return {...thread, messages};
      }),
    })),

  applyMessagesRead: (threadId, readerId, myUserId) => {
    // Your own mark_read means you read their messages; there is nothing new
    // to show on your outgoing ticks.
    if (readerId === myUserId) {
      return;
    }
    set(state => ({
      threads: state.threads.map(thread =>
        thread.id === threadId
          ? {
              ...thread,
              messages: thread.messages.map(message =>
                message.senderId === myUserId && message.status !== 'read'
                  ? {...message, status: 'read'}
                  : message,
              ),
            }
          : thread,
      ),
    }));
  },

  markRead: threadId => {
    set(state => ({
      threads: state.threads.map(thread =>
        thread.id === threadId ? {...thread, unreadCount: 0} : thread,
      ),
    }));
    getSocket()?.emit('mark_read', {threadId});
  },

  reactToMessage: (threadId, messageId, emoji) =>
    set(state => ({
      threads: state.threads.map(thread =>
        thread.id === threadId
          ? {
              ...thread,
              messages: thread.messages.map(existing =>
                existing.id === messageId
                  ? {
                      ...existing,
                      reaction: existing.reaction === emoji ? undefined : emoji,
                    }
                  : existing,
              ),
            }
          : thread,
      ),
    })),
}));

export const useThread = (threadId: string) =>
  useChatStore(state => state.threads.find(thread => thread.id === threadId));
