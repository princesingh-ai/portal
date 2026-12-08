import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import {LiveRoomScreen} from '../screens/LiveRoomScreen';
import {RoomsLobbyScreen} from '../screens/RoomsLobbyScreen';
import {colors} from '../theme';
import type {RoomsStackParamList} from './types';

const Stack = createNativeStackNavigator<RoomsStackParamList>();

export function RoomsStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: colors.background},
      }}>
      <Stack.Screen name="RoomsLobby" component={RoomsLobbyScreen} />
      <Stack.Screen
        name="LiveRoom"
        component={LiveRoomScreen}
        options={{
          animation: 'fade',
          contentStyle: {backgroundColor: colors.liveBackground},
        }}
      />
    </Stack.Navigator>
  );
}
