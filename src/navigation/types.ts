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

/** Signed-out stack: phone number, then the OTP code. */
export type AuthStackParamList = {
  Login: undefined;
  Otp: undefined;
};
