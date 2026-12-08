import React, {useCallback, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useFocusEffect} from '@react-navigation/native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import type {RootStackParamList} from '../navigation/types';
import {useSocialStore} from '../store/useSocialStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';
import type {FriendRequest} from '../types';

export function RequestsScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Requests'>) {
  const insets = useSafeAreaInsets();
  const pendingRequests = useSocialStore(state => state.pendingRequests);
  const fetchRequests = useSocialStore(state => state.fetchRequests);
  const acceptRequest = useSocialStore(state => state.acceptRequest);
  const declineRequest = useSocialStore(state => state.declineRequest);

  const [busyId, setBusyId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
    }, [fetchRequests]),
  );

  const handleAccept = useCallback(
    async (requestId: string) => {
      setBusyId(requestId);
      await acceptRequest(requestId);
      setBusyId(null);
    },
    [acceptRequest],
  );

  const handleDecline = useCallback(
    async (requestId: string) => {
      setBusyId(requestId);
      await declineRequest(requestId);
      setBusyId(null);
    },
    [declineRequest],
  );

  const renderItem = useCallback(
    ({item}: {item: FriendRequest}) => {
      const name = item.user.name?.trim() || 'Projectile member';
      const busy = busyId === item.id;

      return (
        <Animated.View entering={FadeInDown.duration(220)} style={styles.row}>
          <Avatar name={name} url={item.user.avatarUrl} size={46} />
          <View style={styles.rowBody}>
            <Text numberOfLines={1} style={styles.name}>
              {name}
            </Text>
            <Text numberOfLines={1} style={styles.username}>
              {item.user.username
                ? `@${item.user.username}`
                : 'wants to connect'}
            </Text>
          </View>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Decline ${name}`}
              disabled={busy}
              onPress={() => handleDecline(item.id)}
              style={({pressed}) => [
                styles.decline,
                pressed && styles.pressed,
              ]}>
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Accept ${name}`}
              disabled={busy}
              onPress={() => handleAccept(item.id)}
              style={({pressed}) => [styles.accept, pressed && styles.pressed]}>
              {busy ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={styles.acceptText}>Accept</Text>
              )}
            </Pressable>
          </View>
        </Animated.View>
      );
    },
    [busyId, handleAccept, handleDecline],
  );

  return (
    <View style={styles.root}>
      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={spacing.sm}
          onPress={() => navigation.goBack()}
          style={({pressed}) => [styles.back, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Friend requests</Text>
        <View style={styles.back} />
      </View>

      <FlashList
        data={pendingRequests}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        estimatedItemSize={74}
        contentContainerStyle={{paddingBottom: insets.bottom + spacing.xxl}}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="people-outline"
                size={26}
                color={colors.accentPrimary}
              />
            </View>
            <Text style={styles.emptyTitle}>All caught up</Text>
            <Text style={styles.emptyText}>
              New friend requests will land here. Go to Discover to add people.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.md,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  rowBody: {
    flex: 1,
  },
  name: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  username: {
    marginTop: 1,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  decline: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
  },
  accept: {
    minWidth: 78,
    height: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  acceptText: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    color: colors.onAccent,
  },
  empty: {
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    marginBottom: spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
  },
  emptyTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: fontSizes.sm,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
