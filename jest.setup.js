/* eslint-env jest */

require('react-native-gesture-handler/jestSetup');

// RN 0.74's iOS BackHandler is an UnimplementedView; navigation needs the API.
jest.mock('react-native/Libraries/Utilities/BackHandler', () => ({
  addEventListener: jest.fn(() => ({remove: jest.fn()})),
  removeEventListener: jest.fn(),
  exitApp: jest.fn(),
}));
jest.mock('react-native/Libraries/Utilities/BackHandler.ios', () => ({
  addEventListener: jest.fn(() => ({remove: jest.fn()})),
  removeEventListener: jest.fn(),
  exitApp: jest.fn(),
}));

jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    requestPermission: jest.fn(),
    createChannel: jest.fn(),
    displayNotification: jest.fn(),
    onBackgroundEvent: jest.fn(),
    onForegroundEvent: jest.fn(() => () => {}),
  },
  AndroidImportance: {HIGH: 4},
  EventType: {PRESS: 1, ACTION_PRESS: 2},
}));

jest.mock('react-native-fast-image', () => {
  const {Image} = require('react-native');
  return {__esModule: true, default: Image};
});

jest.mock('react-native-video', () => {
  const {View} = require('react-native');
  return {__esModule: true, default: View, Video: View};
});

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(async () => ({assets: []})),
  launchCamera: jest.fn(async () => ({assets: []})),
}));

jest.mock('react-native-audio-recorder-player', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    startRecorder: jest.fn().mockResolvedValue('file:///tmp/voice.m4a'),
    stopRecorder: jest.fn().mockResolvedValue('file:///tmp/voice.m4a'),
    startPlayer: jest.fn(),
    stopPlayer: jest.fn(),
    addRecordBackListener: jest.fn(),
    removeRecordBackListener: jest.fn(),
    addPlayBackListener: jest.fn(),
    removePlayBackListener: jest.fn(),
  })),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const insets = {top: 0, right: 0, bottom: 0, left: 0};
  const frame = {x: 0, y: 0, width: 390, height: 844};
  const SafeAreaInsetsContext = React.createContext(insets);
  const SafeAreaFrameContext = React.createContext(frame);
  return {
    SafeAreaProvider: ({children}) => children,
    SafeAreaView: ({children}) => children,
    SafeAreaInsetsContext,
    SafeAreaFrameContext,
    SafeAreaConsumer: SafeAreaInsetsContext.Consumer,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => frame,
    initialWindowMetrics: {insets, frame},
  };
});
