import {Platform} from 'react-native';

import type {
  ChatCategory,
  ChatThread,
  Message,
  MessageStatus,
  SessionUser,
} from '../types';

/**
 * Android emulators reach the host machine through 10.0.2.2; localhost points
 * at the emulator itself. iOS simulators share the host network.
 */
export const API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

let authToken: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

export type ApiMessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export type ApiMessage = {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  status: ApiMessageStatus;
  replyToId: string | null;
  createdAt: string;
};

export type ApiThread = {
  id: string;
  name: string | null;
  avatarUrl: string | null;
  isGroup: boolean;
  category: string;
  lastMessageAt: string;
  unreadCount: number;
  membersCount: number;
  members: Record<string, string>;
  lastMessage: ApiMessage | null;
};

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
};

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body ? {'Content-Type': 'application/json'} : {}),
      ...(authToken ? {Authorization: `Bearer ${authToken}`} : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? `Request failed (${response.status}).`);
  }
  return data as T;
}

export const requestOtp = (phoneNumber: string) =>
  request<{ok: true}>('/auth/request-otp', {
    method: 'POST',
    body: {phoneNumber},
  });

export const verifyOtp = (phoneNumber: string, otp: string) =>
  request<{token: string; user: SessionUser}>('/auth/verify-otp', {
    method: 'POST',
    body: {phoneNumber, otp},
  });

export const getThreads = () => request<ApiThread[]>('/threads');

export const getMessages = (threadId: string) =>
  request<ApiMessage[]>(`/threads/${threadId}/messages`);

export const mapMessage = (message: ApiMessage): Message => ({
  id: message.id,
  threadId: message.threadId,
  senderId: message.senderId,
  text: message.text,
  timestamp: new Date(message.createdAt).getTime(),
  status: message.status.toLowerCase() as MessageStatus,
  replyToId: message.replyToId ?? undefined,
});

export const mapThread = (thread: ApiThread, myUserId: string): ChatThread => {
  // The UI names direct chats after the other person and never lists you in
  // the member stack.
  const members = Object.fromEntries(
    Object.entries(thread.members).filter(([id]) => id !== myUserId),
  );
  const directName = !thread.isGroup ? Object.values(members)[0] : null;

  return {
    id: thread.id,
    name: thread.name ?? directName ?? 'Chat',
    avatarUrl: thread.avatarUrl,
    isGroup: thread.isGroup,
    category: (thread.category === 'college'
      ? 'college'
      : 'team') as ChatCategory,
    unreadCount: thread.unreadCount,
    membersCount: thread.membersCount,
    members,
    messages: thread.lastMessage ? [mapMessage(thread.lastMessage)] : [],
  };
};
