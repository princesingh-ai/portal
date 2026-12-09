import React, {useEffect} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import type {RootStackParamList} from '../navigation/types';
import {useAuthStore} from '../store/useAuthStore';
import {useSocialStore} from '../store/useSocialStore';
import {colors, layout, radii, shadow, spacing, type} from '../theme';

const greetingForHour = (hour: number) => {
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
};

export function HubHeader() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore(state => state.user);
  const pendingRequests = useSocialStore(state => state.pendingRequests);
  const fetchRequests = useSocialStore(state => state.fetchRequests);
  const displayName = user?.name?.trim() || 'Projectile member';
  const firstName = displayName.split(/\s+/)[0];

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  return (
    <View style={[styles.root, {paddingTop: insets.top + spacing.md}]}>
      <View style={styles.copy}>
        <Text style={styles.greeting}>
          {greetingForHour(new Date().getHours())},
        </Text>
        <Text numberOfLines={1} style={styles.name}>
          {firstName}
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          hitSlop={spacing.sm}
          onPress={() => navigation.navigate('Notifications')}
          style={({pressed}) => [styles.bell, pressed && styles.pressed]}>
          <Ionicons
            name="notifications-outline"
            size={22}
            color={colors.textPrimary}
          />
          {pendingRequests.length > 0 ? <View style={styles.dot} /> : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.lg,
  },
  copy: {
    flex: 1,
    paddingRight: spacing.md,
  },
  greeting: {
    fontSize: type.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  name: {
    marginTop: 2,
    fontSize: type.xxl,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  dot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.danger,
  },
  pressed: {
    opacity: 0.65,
  },
});
