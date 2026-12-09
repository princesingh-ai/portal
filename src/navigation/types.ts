import type {NavigatorScreenParams} from '@react-navigation/native';

/** Screens pushed above the tabs: profile view, edit form, requests. */
export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList> | undefined;
  UserProfile: {userId: string};
  EditProfile: undefined;
  Requests: undefined;
  Notifications: undefined;
};

/** Route params for the floating-dock tabs. */
export type RootTabParamList = {
  Home: undefined;
  Discover: undefined;
  Chats: NavigatorScreenParams<ChatStackParamList> | undefined;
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

/** Signed-out stack: welcome, email address, then the OTP code. */
export type AuthStackParamList = {
  Welcome: undefined;
  Email: undefined;
  Otp: undefined;
};
