import type {
  ChatCategory,
  ChatThread,
  FriendRequest,
  Message,
  MessageStatus,
  Post,
  PostComment,
  PostType,
  Profile,
  Room,
  RoomCategory,
  SessionUser,
  SocialUser,
  UserProfile,
} from '../types';

/** Live backend used by the release build (REST and sockets). */
export const API_URL = 'http://54.206.47.53:3000';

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
  type?: string;
  mediaUrl?: string | null;
  durationMs?: number | null;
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
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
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

export const requestOtp = (email: string) =>
  request<{ok: true}>('/api/auth/request-otp', {
    method: 'POST',
    body: {email},
  });

export const verifyOtp = (email: string, otp: string) =>
  request<{token: string; user: SessionUser}>('/api/auth/verify-otp', {
    method: 'POST',
    body: {email, otp},
  });

export const getMe = () => request<Profile>('/api/me');

export const updateProfile = (data: {
  name?: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
}) => request<SessionUser>('/api/users/profile', {method: 'PUT', body: data});

export const searchUsers = (query: string) =>
  request<SocialUser[]>(`/api/users/search?q=${encodeURIComponent(query)}`);

export const sendFriendRequest = (userId: string) =>
  request<{id: string; status: string}>('/api/users/friend-request', {
    method: 'POST',
    body: {userId},
  });

export const acceptFriendRequest = (requestId: string) =>
  request<{id: string; status: string}>(
    `/api/users/friend-request/${requestId}/accept`,
    {method: 'POST'},
  );

export const declineFriendRequest = (requestId: string) =>
  request<{ok: true}>(`/api/users/friend-request/${requestId}`, {
    method: 'DELETE',
  });

export const getFriends = () => request<SocialUser[]>('/api/users/friends');

export const getFriendRequests = () =>
  request<FriendRequest[]>('/api/users/requests');

export const getUserProfile = (userId: string) =>
  request<UserProfile>(`/api/users/${userId}`);

/** Returns the existing direct thread with this user, or creates one. */
export const getOrCreateDirectThread = (userId: string) =>
  request<{id: string}>('/threads/direct', {method: 'POST', body: {userId}});

export const createPost = (
  content: string,
  type: PostType = 'TEXT',
  imageUrl?: string,
) =>
  request<Post>('/api/posts', {
    method: 'POST',
    body: {content, type, ...(imageUrl ? {imageUrl} : {})},
  });

export const getComments = (postId: string) =>
  request<PostComment[]>(`/api/posts/${postId}/comments`);

export const createComment = (postId: string, content: string) =>
  request<PostComment>(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: {content},
  });

export const repostPost = (postId: string) =>
  request<{repostCount: number}>(`/api/posts/${postId}/repost`, {
    method: 'POST',
  });

export const likePost = (postId: string) =>
  request<{liked: boolean; likeCount: number}>(`/api/posts/${postId}/like`, {
    method: 'POST',
  });

const ROOM_CATEGORIES: RoomCategory[] = ['campus', 'startups', 'tech'];

/** The API sends a plain string; keep the UI on the known categories. */
type ApiRoom = Omit<Room, 'category'> & {category: string};

const mapRoom = (room: ApiRoom): Room => ({
  ...room,
  category: ROOM_CATEGORIES.includes(room.category as RoomCategory)
    ? (room.category as RoomCategory)
    : 'campus',
});

export const getRooms = () =>
  request<ApiRoom[]>('/api/rooms').then(rooms => rooms.map(mapRoom));

export const joinRoom = (roomId: string) =>
  request<ApiRoom>(`/api/rooms/${roomId}/join`, {method: 'POST'}).then(mapRoom);

export const getThreads = () => request<ApiThread[]>('/threads');

export const getMessages = (threadId: string) =>
  request<ApiMessage[]>(`/threads/${threadId}/messages`);

export const mapMessage = (message: ApiMessage): Message => ({
  id: message.id,
  threadId: message.threadId,
  senderId: message.senderId,
  text: message.text,
  type:
    message.type === 'audio' || message.type === 'gif' ? message.type : 'text',
  timestamp: new Date(message.createdAt).getTime(),
  status: message.status.toLowerCase() as MessageStatus,
  mediaUrl: message.mediaUrl ?? undefined,
  durationMs: message.durationMs ?? undefined,
  replyToId: message.replyToId ?? undefined,
});

/** Uploads a local file (voice note) and returns its public URL. */
export async function uploadMedia(
  uri: string,
  name: string,
  mimeType: string,
): Promise<string> {
  const form = new FormData();
  // React Native's FormData accepts a {uri, name, type} file descriptor.
  form.append('file', {uri, name, type: mimeType} as unknown as Blob);

  const response = await fetch(`${API_URL}/api/uploads`, {
    method: 'POST',
    headers: authToken ? {Authorization: `Bearer ${authToken}`} : {},
    body: form,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.url) {
    throw new Error(data?.error ?? 'Could not upload the file.');
  }
  return data.url as string;
}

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
    lastMessageAt: new Date(thread.lastMessageAt).getTime(),
  };
};
