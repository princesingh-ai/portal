import notifee, {
  AndroidImportance,
  EventType,
  type Event,
} from '@notifee/react-native';

import {openThread} from '../navigation/navigationRef';

const CHANNEL_ID = 'projectile-messages';

type MessageNotification = {
  threadId: string;
  title: string;
  body: string;
};

const handleEvent = ({type, detail}: Event) => {
  if (type !== EventType.PRESS && type !== EventType.ACTION_PRESS) {
    return;
  }
  const threadId = detail.notification?.data?.threadId;
  if (typeof threadId === 'string' && threadId) {
    openThread(threadId);
  }
};

/** Must run before the app renders so a cold-start press is not lost. */
export function registerBackgroundNotifications() {
  notifee.onBackgroundEvent(async event => handleEvent(event));
}

export function registerForegroundNotifications() {
  return notifee.onForegroundEvent(handleEvent);
}

export async function setupNotifications() {
  await notifee.requestPermission();
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'Messages',
    importance: AndroidImportance.HIGH,
  });
}

export async function displayMessageNotification({
  threadId,
  title,
  body,
}: MessageNotification) {
  await notifee.displayNotification({
    title,
    body,
    data: {threadId},
    android: {
      channelId: CHANNEL_ID,
      smallIcon: 'ic_launcher',
      pressAction: {id: 'default'},
    },
    ios: {sound: 'default'},
  });
}
