export type MessageStatus = 'sent' | 'delivered' | 'read';

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  /** Epoch millis. */
  timestamp: number;
  status: MessageStatus;
  /** Optional image attachment. */
  mediaUrl?: string;
  /** Message this one quotes, set by swipe-to-reply. */
  replyToId?: string;
  /** Emoji reaction picked by the reader. Local-only for now. */
  reaction?: string;
}

export type ChatCategory = 'team' | 'college';

export type ChatFilter = 'all' | 'unread' | 'team' | 'college';

export interface ChatThread {
  id: string;
  name: string;
  avatarUrl: string | null;
  isGroup: boolean;
  category: ChatCategory;
  unreadCount: number;
  membersCount: number;
  /** senderId -> display name, used for group sender labels and avatar stacks. */
  members: Record<string, string>;
  /** Last message on the list screen; full history once the thread is opened. */
  messages: Message[];
}

/** The signed-in user returned by the backend. */
export interface SessionUser {
  id: string;
  phoneNumber: string;
  name: string | null;
  avatarUrl: string | null;
}
