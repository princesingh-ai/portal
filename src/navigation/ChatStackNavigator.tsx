import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import {ChatDetailScreen} from '../screens/ChatDetailScreen';
import {ChatListScreen} from '../screens/ChatListScreen';
import {colors} from '../theme';
import type {ChatStackParamList} from './types';

const Stack = createNativeStackNavigator<ChatStackParamList>();

export function ChatStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: colors.background},
      }}>
      <Stack.Screen name="ChatList" component={ChatListScreen} />
      <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
    </Stack.Navigator>
  );
}
