export type MessageStatus = 'sent' | 'delivered' | 'read';

export type MessageType = 'text' | 'audio' | 'gif';

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  type: MessageType;
  /** Epoch millis. */
  timestamp: number;
  status: MessageStatus;
  /** Image, GIF or voice-note URL. */
  mediaUrl?: string;
  /** Voice-note length in milliseconds. */
  durationMs?: number;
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
  /** Epoch millis of the thread's last activity, even when it has no messages. */
  lastMessageAt?: number;
}

/** The signed-in user returned by the backend. */
export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  username?: string | null;
  bio?: string | null;
  avatarUrl: string | null;
}

/** How the signed-in user relates to someone in search or on a profile. */
export type FriendshipStatus =
  | 'none'
  | 'pending'
  | 'incoming'
  | 'friends'
  | 'self';

/** Another user as returned by the social endpoints. */
export interface SocialUser {
  id: string;
  name: string | null;
  username: string | null;
  avatarUrl: string | null;
  bio: string | null;
  friendshipStatus: FriendshipStatus;
  /** Present on incoming search hits so the request can be accepted inline. */
  requestId?: string | null;
}

/** A pending incoming friend request. */
export interface FriendRequest {
  id: string;
  createdAt: string;
  user: Omit<SocialUser, 'friendshipStatus'>;
}

/** Payload of GET /api/users/:id. */
export interface UserProfile extends Omit<SocialUser, 'friendshipStatus'> {
  isSelf: boolean;
  friendsCount: number;
  friendshipStatus: FriendshipStatus;
  posts: Post[];
}

/** Hub feed post type, matching the Prisma enum. */
export type PostType = 'TEXT' | 'MILESTONE' | 'IMAGE';

export interface PostAuthor {
  id: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface Post {
  id: string;
  authorId: string;
  content: string;
  type: PostType;
  /** Uploaded image URL for IMAGE posts. */
  imageUrl?: string | null;
  /** ISO timestamp from the API. */
  createdAt: string;
  author: PostAuthor;
  /** Author name (or a safe fallback) ready to render. */
  authorName: string;
  commentCount: number;
  repostCount: number;
  likeCount?: number;
  likedByMe?: boolean;
}

export interface PostComment {
  id: string;
  postId: string;
  content: string;
  createdAt: string;
  author: PostAuthor;
  authorName: string;
}

/** One day in the 35-day streak grid. */
export interface UserActivity {
  id: string;
  userId: string;
  /** ISO timestamp at UTC midnight. */
  date: string;
  actionCount: number;
}

export type RoomCategory = 'campus' | 'startups' | 'tech';

export interface RoomHost {
  id: string;
  name: string;
  avatarUrl: string | null;
}

/** Live audio room as returned by GET /api/rooms. */
export interface Room {
  id: string;
  title: string;
  topic: string;
  hostId: string;
  host: RoomHost;
  isLive: boolean;
  listenersCount: number;
  category: RoomCategory;
}

export interface ProfileBadge {
  id: string;
  label: string;
}

/** Payload of GET /api/me. */
export interface Profile {
  user: SessionUser;
  totalPosts: number;
  currentStreak: number;
  totalActions: number;
  badges: ProfileBadge[];
  /** The signed-in user's most recent posts, newest first. */
  posts: Post[];
  /** Name of the user's team thread, or null for a solo founder. */
  team: string | null;
}
