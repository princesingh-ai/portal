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
