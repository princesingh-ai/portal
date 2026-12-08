import {useEffect} from 'react';
import {AppState} from 'react-native';

import {displayMessageNotification} from './notifications';
import {
  mapMessage,
  mapThread,
  type ApiMessage,
  type ApiMessageStatus,
  type ApiThread,
} from '../services/api';
import {connectSocket, disconnectSocket} from '../services/socket';
import {useAuthStore} from '../store/useAuthStore';
import {useChatStore} from '../store/useChatStore';
import type {MessageStatus} from '../types';

/** Owns the socket lifecycle and pushes server events into the chat store. */
export function useSocketSync() {
  const token = useAuthStore(state => state.token);
  const userId = useAuthStore(state => state.user?.id ?? null);

  useEffect(() => {
    if (!token || !userId) {
      return;
    }

    const socket = connectSocket(token);
    const {
      setConnectionStatus,
      receiveMessage,
      receiveThread,
      applyMessageStatus,
      applyMessagesRead,
    } = useChatStore.getState();

    setConnectionStatus(socket.connected ? 'connected' : 'connecting');

    const onConnect = () => setConnectionStatus('connected');
    const onDisconnect = () => setConnectionStatus('disconnected');
    const onNewMessage = (message: ApiMessage) => {
      const mapped = mapMessage(message);
      receiveMessage(mapped, userId);

      if (message.senderId === userId || AppState.currentState === 'active') {
        return;
      }
      const thread = useChatStore
        .getState()
        .threads.find(item => item.id === message.threadId);
      displayMessageNotification({
        threadId: message.threadId,
        title: thread?.name ?? 'New message',
        body: message.text || 'Sent an attachment',
      });
    };
    const onMessageStatus = (payload: {
      messageId: string;
      status: ApiMessageStatus;
    }) =>
      applyMessageStatus(
        payload.messageId,
        payload.status.toLowerCase() as MessageStatus,
      );
    const onMessagesRead = (payload: {threadId: string; readerId: string}) =>
      applyMessagesRead(payload.threadId, payload.readerId, userId);
    const onThreadCreated = (thread: ApiThread) => {
      receiveThread(mapThread(thread, userId));
      // The initial join_threads snapshot predates this room.
      socket.emit('join_threads');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('new_message', onNewMessage);
    socket.on('message_status', onMessageStatus);
    socket.on('messages_read', onMessagesRead);
    socket.on('thread_created', onThreadCreated);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('new_message', onNewMessage);
      socket.off('message_status', onMessageStatus);
      socket.off('messages_read', onMessagesRead);
      socket.off('thread_created', onThreadCreated);
      disconnectSocket();
      setConnectionStatus('disconnected');
    };
  }, [token, userId]);
}
