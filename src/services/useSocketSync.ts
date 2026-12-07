import {useEffect} from 'react';

import {
  mapMessage,
  type ApiMessage,
  type ApiMessageStatus,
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
      applyMessageStatus,
      applyMessagesRead,
    } = useChatStore.getState();

    setConnectionStatus(socket.connected ? 'connected' : 'connecting');

    const onConnect = () => setConnectionStatus('connected');
    const onDisconnect = () => setConnectionStatus('disconnected');
    const onNewMessage = (message: ApiMessage) =>
      receiveMessage(mapMessage(message), userId);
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

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('new_message', onNewMessage);
    socket.on('message_status', onMessageStatus);
    socket.on('messages_read', onMessagesRead);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('new_message', onNewMessage);
      socket.off('message_status', onMessageStatus);
      socket.off('messages_read', onMessagesRead);
      disconnectSocket();
      setConnectionStatus('disconnected');
    };
  }, [token, userId]);
}
