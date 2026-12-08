import {createNavigationContainerRef} from '@react-navigation/native';

import type {RootStackParamList} from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingThreadId: string | null = null;

/**
 * Opens a chat from a notification. A cold start can deliver the press before
 * the navigator exists, so remember it and replay once navigation is ready.
 */
export function openThread(threadId: string) {
  if (!navigationRef.isReady()) {
    pendingThreadId = threadId;
    return;
  }
  navigationRef.navigate('Tabs', {
    screen: 'Chats',
    params: {screen: 'ChatDetail', params: {threadId}},
  });
}

export function flushPendingNavigation() {
  if (pendingThreadId && navigationRef.isReady()) {
    const threadId = pendingThreadId;
    pendingThreadId = null;
    openThread(threadId);
  }
}
