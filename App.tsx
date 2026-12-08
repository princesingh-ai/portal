import React, {useEffect} from 'react';
import {ActivityIndicator, StatusBar, StyleSheet, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {AuthStackNavigator} from './src/navigation/AuthStackNavigator';
import {
  flushPendingNavigation,
  navigationRef,
} from './src/navigation/navigationRef';
import {RootNavigator} from './src/navigation/RootNavigator';
import {
  registerForegroundNotifications,
  setupNotifications,
} from './src/services/notifications';
import {useSocketSync} from './src/services/useSocketSync';
import {ToastHost} from './src/components/ToastHost';
import {useAuthStore} from './src/store/useAuthStore';
import {useChatStore} from './src/store/useChatStore';
import {useHubStore} from './src/store/useHubStore';
import {useRoomStore} from './src/store/useRoomStore';
import {useSocialStore} from './src/store/useSocialStore';
import {colors, navigationTheme} from './src/theme';

export default function App() {
  const hydrated = useAuthStore(state => state.hydrated);
  const token = useAuthStore(state => state.token);
  const hydrate = useAuthStore(state => state.hydrate);
  const resetChats = useChatStore(state => state.reset);
  const resetHub = useHubStore(state => state.reset);
  const resetRooms = useRoomStore(state => state.reset);
  const resetSocial = useSocialStore(state => state.reset);

  useSocketSync();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    setupNotifications();
    return registerForegroundNotifications();
  }, []);

  // Signing out must not leave the previous account's data on screen.
  useEffect(() => {
    if (!token) {
      resetChats();
      resetHub();
      resetRooms();
      resetSocial();
    }
  }, [resetChats, resetHub, resetRooms, resetSocial, token]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar
          barStyle="dark-content"
          backgroundColor="transparent"
          translucent
        />
        {hydrated ? (
          <NavigationContainer
            ref={navigationRef}
            theme={navigationTheme}
            onReady={flushPendingNavigation}>
            {token ? <RootNavigator /> : <AuthStackNavigator />}
          </NavigationContainer>
        ) : (
          <View style={styles.splash}>
            <ActivityIndicator color={colors.accentPrimary} />
          </View>
        )}
        <ToastHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
