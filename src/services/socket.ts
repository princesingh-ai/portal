import {io, type Socket} from 'socket.io-client';

import {API_URL} from './api';

let socket: Socket | null = null;

/** One shared connection for the whole app. */
export const connectSocket = (token: string): Socket => {
  if (socket) {
    socket.auth = {token};
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  socket = io(API_URL, {auth: {token}, transports: ['websocket']});
  // Rooms are per-connection on the server, so rejoin after every reconnect.
  socket.on('connect', () => socket?.emit('join_threads'));
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
