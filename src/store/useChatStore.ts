import {create} from 'zustand';

import {mockChats} from '../services/mockChats';
import {ME} from '../types';
import type {ChatThread, Message, MessageStatus} from '../types';

type ChatState = {
  threads: ChatThread[];
  activeThreadId: string | null;
  /** Id of the message just sent, so its bubble can animate in once. */
  lastSentId: string | null;
  setActiveThread: (threadId: string | null) => void;
  sendMessage: (threadId: string, text: string, replyToId?: string) => void;
  reactToMessage: (threadId: string, messageId: string, emoji: string) => void;
  markRead: (threadId: string) => void;
};

const withStatus = (
  threads: ChatThread[],
  messageId: string,
  status: MessageStatus,
): ChatThread[] =>
  threads.map(thread =>
    thread.messages.some(message => message.id === messageId)
      ? {
          ...thread,
          messages: thread.messages.map(message =>
            message.id === messageId ? {...message, status} : message,
          ),
        }
      : thread,
  );

export const useChatStore = create<ChatState>(set => ({
  threads: mockChats,
  activeThreadId: null,
  lastSentId: null,

  setActiveThread: threadId => set({activeThreadId: threadId}),

  markRead: threadId =>
    set(state => ({
      threads: state.threads.map(thread =>
        thread.id === threadId ? {...thread, unreadCount: 0} : thread,
      ),
    })),

  sendMessage: (threadId, text, replyToId) => {
    const body = text.trim();
    if (!body) {
      return;
    }

    const message: Message = {
      id: `local-${Date.now()}`,
      senderId: ME,
      text: body,
      timestamp: Date.now(),
      status: 'sent',
      replyToId,
    };

    set(state => ({
      lastSentId: message.id,
      threads: state.threads.map(thread =>
        thread.id === threadId
          ? {...thread, messages: [...thread.messages, message]}
          : thread,
      ),
    }));

    // shortcut: fake delivery receipts here; move to the socket/service layer
    // once a backend exists.
    setTimeout(
      () =>
        set(state => ({
          threads: withStatus(state.threads, message.id, 'delivered'),
        })),
      900,
    );
    setTimeout(
      () =>
        set(state => ({
          threads: withStatus(state.threads, message.id, 'read'),
        })),
      2400,
    );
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
