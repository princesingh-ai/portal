/** Route params for the floating-dock tabs. */
export type RootTabParamList = {
  Home: undefined;
  Chats: undefined;
  Rooms: undefined;
  Profile: undefined;
};

/** Stack nested inside the Chats tab. */
export type ChatStackParamList = {
  ChatList: undefined;
  ChatDetail: {threadId: string};
};

/** Stack nested inside the Rooms tab. */
export type RoomsStackParamList = {
  RoomsLobby: undefined;
  LiveRoom: {roomId: string};
};

/** Signed-out stack: email address, then the OTP code. */
export type AuthStackParamList = {
  Login: undefined;
  Otp: undefined;
};
