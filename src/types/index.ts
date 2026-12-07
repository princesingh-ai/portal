/** The signed-in student. All mock threads are conversations involving this id. */
export const ME = 'me';

export type MessageStatus = 'sent' | 'delivered' | 'read';

export interface Message {
  id: string;
  senderId: string;
  text: string;
  /** Epoch millis. */
  timestamp: number;
  status: MessageStatus;
  /** Optional image attachment. */
  mediaUrl?: string;
  /** Message this one quotes, set by swipe-to-reply. */
  replyToId?: string;
  /** Emoji reaction picked by the reader. */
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
  messages: Message[];
}
