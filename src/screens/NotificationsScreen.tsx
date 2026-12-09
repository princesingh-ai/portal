import React, {useCallback, useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  FadeInDown,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import type {RootStackParamList} from '../navigation/types';
import {getFriendRequests} from '../services/api';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';
import type {FriendRequest} from '../types';

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

function Skeleton({pulse}: {pulse: SharedValue<number>}) {
  const style = useAnimatedStyle(() => ({opacity: 0.45 + pulse.value * 0.4}));

  return (
    <View style={styles.skeletonWrap}>
      {[0, 1, 2, 3].map(row => (
        <Animated.View key={row} style={[styles.skeletonRow, style]}>
          <View style={styles.skeletonAvatar} />
          <View style={styles.skeletonCopy}>
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

export function NotificationsScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'Notifications'>) {
  const insets = useSafeAreaInsets();
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, {duration: 850}), -1, true);
  }, [pulse]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRequests(await getFriendRequests());
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={styles.root}>
      <View style={[styles.header, {paddingTop: insets.top + spacing.sm}]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={spacing.sm}
          onPress={() => navigation.goBack()}
          style={({pressed}) => [styles.back, pressed && styles.pressed]}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>THE CIRCLE</Text>
          <Text style={styles.title}>Notifications</Text>
        </View>
        <View style={styles.back} />
      </View>

      {loading ? (
        <Skeleton pulse={pulse} />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.list,
            {paddingBottom: insets.bottom + spacing.xxl},
          ]}
          showsVerticalScrollIndicator={false}>
          {error ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading notifications"
              onPress={load}
              style={styles.errorBar}>
              <Text style={styles.errorText}>{error}</Text>
              <Text style={styles.retry}>Retry</Text>
            </Pressable>
          ) : null}

          {requests.length === 0 && !error ? (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="notifications-outline"
                  size={28}
                  color={colors.accentPrimary}
                />
              </View>
              <Text style={styles.emptyTitle}>All quiet. For now.</Text>
              <Text style={styles.emptyText}>
                Friend requests and circle updates land here.
              </Text>
            </View>
          ) : null}

          {requests.map((request, index) => {
            const name = request.user.name?.trim() || 'Projectile member';
            return (
              <Animated.View
                key={request.id}
                entering={FadeInDown.delay(index * 60).duration(260)}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open request from ${name}`}
                  onPress={() => navigation.navigate('Requests')}
                  style={({pressed}) => [
                    styles.row,
                    pressed && styles.rowPressed,
                  ]}>
                  <Avatar name={name} url={request.user.avatarUrl} size={46} />
                  <View style={styles.rowBody}>
                    <Text numberOfLines={1} style={styles.rowTitle}>
                      {name} wants to connect
                    </Text>
                    <Text numberOfLines={1} style={styles.rowText}>
                      {request.user.username
                        ? `@${request.user.username} · tap to accept`
                        : 'Tap to accept the request'}
                    </Text>
                  </View>
                  <View style={styles.rowBadge}>
                    <Ionicons
                      name="person-add"
                      size={15}
                      color={colors.accentPrimary}
                    />
                  </View>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>
      )}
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
    gap: spacing.md,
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
  headerCopy: {
    flex: 1,
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: 2,
    fontSize: fontSizes.xxl,
    lineHeight: 38,
    fontWeight: '900',
    letterSpacing: -1.2,
    color: colors.textPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
  list: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  rowPressed: {
    backgroundColor: colors.surfaceHighlight,
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  rowText: {
    marginTop: 2,
    fontSize: fontSizes.xs,
    color: colors.textSecondary,
  },
  rowBadge: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
  },
  skeletonWrap: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  skeletonAvatar: {
    width: 46,
    height: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  skeletonCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.surfaceHighlight,
  },
  skeletonLineShort: {
    width: '55%',
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  errorText: {
    flex: 1,
    fontSize: fontSizes.xs,
    color: colors.danger,
  },
  retry: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    color: colors.accentPrimary,
  },
  empty: {
    alignItems: 'center',
    paddingTop: spacing.xxl * 1.5,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 64,
    height: 64,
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
  },
  emptyText: {
    fontSize: fontSizes.sm,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textSecondary,
  },
});
