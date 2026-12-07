import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {getFocusedRouteNameFromRoute} from '@react-navigation/native';

import {GlassDock} from '../components/GlassDock';
import {ChatStackNavigator} from './ChatStackNavigator';
import {HubScreen} from '../screens/HubScreen';
import {PlaceholderScreen} from '../screens/PlaceholderScreen';
import {RoomsStackNavigator} from './RoomsStackNavigator';
import {colors} from '../theme';
import type {RootTabParamList} from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();

/** Detail screens take the full screen, so the dock slides away. */
const FULL_SCREEN_ROUTES = ['ChatDetail', 'LiveRoom'];

const renderTabBar = (props: BottomTabBarProps) => {
  const focusedRoute = props.state.routes[props.state.index];
  const nestedRoute = getFocusedRouteNameFromRoute(focusedRoute) ?? '';
  return (
    <GlassDock {...props} visible={!FULL_SCREEN_ROUTES.includes(nestedRoute)} />
  );
};

export function RootNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Chats"
      screenOptions={{headerShown: false}}
      sceneContainerStyle={{backgroundColor: colors.background}}
      tabBar={renderTabBar}>
      <Tab.Screen name="Home" component={HubScreen} />
      <Tab.Screen name="Chats" component={ChatStackNavigator} />
      <Tab.Screen name="Rooms" component={RoomsStackNavigator} />
      <Tab.Screen name="Profile" component={PlaceholderScreen} />
    </Tab.Navigator>
  );
}
