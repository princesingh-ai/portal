import type {ChatThread} from '../types';

export const threadPreview = (thread: ChatThread): string => {
  const last = thread.messages[thread.messages.length - 1];
  if (!last) {
    return '';
  }
  if (!last.text && last.mediaUrl) {
    return '📷 Photo';
  }
  return last.text;
};

export const threadTimestamp = (thread: ChatThread): number =>
  thread.messages[thread.messages.length - 1]?.timestamp ??
  thread.lastMessageAt ??
  0;
