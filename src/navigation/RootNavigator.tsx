import React, {useState} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import {getFocusedRouteNameFromRoute} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';

import {GlassDock} from '../components/GlassDock';
import {ChatStackNavigator} from './ChatStackNavigator';
import {EditProfileScreen} from '../screens/EditProfileScreen';
import {HubScreen} from '../screens/HubScreen';
import {NotificationsScreen} from '../screens/NotificationsScreen';
import {ProfileScreen} from '../screens/ProfileScreen';
import {ProfileSetupScreen} from '../screens/ProfileSetupScreen';
import {RequestsScreen} from '../screens/RequestsScreen';
import {RoomsStackNavigator} from './RoomsStackNavigator';
import {SearchScreen} from '../screens/SearchScreen';
import {UserProfileScreen} from '../screens/UserProfileScreen';
import {useAuthStore} from '../store/useAuthStore';
import {colors} from '../theme';
import type {RootStackParamList, RootTabParamList} from './types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

/** Detail screens take the full screen, so the dock slides away. */
const FULL_SCREEN_ROUTES = ['ChatDetail', 'LiveRoom'];

const renderTabBar = (props: BottomTabBarProps) => {
  const focusedRoute = props.state.routes[props.state.index];
  const nestedRoute = getFocusedRouteNameFromRoute(focusedRoute) ?? '';
  return (
    <GlassDock {...props} visible={!FULL_SCREEN_ROUTES.includes(nestedRoute)} />
  );
};

function TabsNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Chats"
      screenOptions={{headerShown: false}}
      sceneContainerStyle={{backgroundColor: colors.background}}
      tabBar={renderTabBar}>
      <Tab.Screen name="Home" component={HubScreen} />
      <Tab.Screen name="Discover" component={SearchScreen} />
      <Tab.Screen name="Chats" component={ChatStackNavigator} />
      <Tab.Screen name="Rooms" component={RoomsStackNavigator} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const username = useAuthStore(state => state.user?.username);
  const [setupDismissed, setSetupDismissed] = useState(false);

  // A fresh OTP signup has no handle yet; keep them here until they set one.
  if (!username && !setupDismissed) {
    return <ProfileSetupScreen onDone={() => setSetupDismissed(true)} />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: {backgroundColor: colors.background},
      }}>
      <Stack.Screen name="Tabs" component={TabsNavigator} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Requests" component={RequestsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
    </Stack.Navigator>
  );
}
