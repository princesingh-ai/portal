import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import {PostCard} from '../components/PostCard';
import type {RootStackParamList} from '../navigation/types';
import {getUserProfile} from '../services/api';
import {useHubStore} from '../store/useHubStore';
import {useSocialStore} from '../store/useSocialStore';
import {toast} from '../store/useToastStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';
import type {UserProfile} from '../types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = {damping: 14, stiffness: 240};

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

export function UserProfileScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'UserProfile'>) {
  const {userId} = route.params;
  const insets = useSafeAreaInsets();
  const likedPostIds = useHubStore(state => state.likedPostIds);
  const repostedPostIds = useHubStore(state => state.repostedPostIds);
  const toggleLike = useHubStore(state => state.toggleLike);
  const repost = useHubStore(state => state.repost);
  const startDM = useSocialStore(state => state.startDM);
  const sendRequest = useSocialStore(state => state.sendRequest);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProfile(await getUserProfile(userId));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const scale = useSharedValue(1);
  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const openChat = useCallback(async () => {
    setBusy(true);
    const threadId = await startDM(userId);
    setBusy(false);
    if (threadId) {
      navigation.navigate('Tabs', {
        screen: 'Chats',
        params: {screen: 'ChatDetail', params: {threadId}},
      });
    }
  }, [navigation, startDM, userId]);

  const addFriend = useCallback(async () => {
    setProfile(current =>
      current ? {...current, friendshipStatus: 'pending'} : current,
    );
    const ok = await sendRequest(userId);
    if (!ok) {
      setProfile(current =>
        current ? {...current, friendshipStatus: 'none'} : current,
      );
      toast(useSocialStore.getState().error ?? 'Could not send request.');
    }
  }, [sendRequest, userId]);

  const name = profile?.name?.trim() || 'Projectile member';
  const status = profile?.friendshipStatus;

  const action =
    status === 'friends'
      ? {label: 'Message', icon: 'chatbubble-ellipses' as const, run: openChat}
      : status === 'pending'
      ? {label: 'Request Sent', icon: 'time-outline' as const, run: undefined}
      : status === 'incoming'
      ? {
          label: 'Accept in requests',
          icon: 'mail-unread-outline' as const,
          run: undefined,
        }
      : status === 'self'
      ? {
          label: 'Edit profile',
          icon: 'create-outline' as const,
          run: () => navigation.navigate('EditProfile'),
        }
      : status === 'none'
      ? {
          label: 'Add Friend',
          icon: 'person-add-outline' as const,
          run: addFriend,
        }
      : null;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + spacing.xxl,
        }}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={spacing.sm}
            onPress={() => navigation.goBack()}
            style={({pressed}) => [styles.back, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.back} />
        </View>

        {loading && !profile ? (
          <ActivityIndicator
            style={styles.loader}
            color={colors.accentPrimary}
          />
        ) : null}

        {error && !profile ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading profile"
            onPress={load}
            style={styles.errorBar}>
            <Text numberOfLines={2} style={styles.errorText}>
              {error}
            </Text>
            <Text style={styles.retry}>Retry</Text>
          </Pressable>
        ) : null}

        {profile ? (
          <>
            <View style={styles.hero}>
              <View style={styles.avatarRing}>
                <Avatar name={name} url={profile.avatarUrl} size={88} />
              </View>
              <Text numberOfLines={1} style={styles.name}>
                {name}
              </Text>
              {profile.username ? (
                <Text style={styles.username}>@{profile.username}</Text>
              ) : null}
              {profile.bio ? (
                <Text style={styles.bio}>{profile.bio}</Text>
              ) : null}

              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{profile.friendsCount}</Text>
                  <Text style={styles.statLabel}>friends</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{profile.posts.length}</Text>
                  <Text style={styles.statLabel}>recent posts</Text>
                </View>
              </View>

              {action ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  disabled={!action.run || busy}
                  onPress={action.run}
                  onPressIn={() => {
                    scale.value = withSpring(0.97, SPRING);
                  }}
                  onPressOut={() => {
                    scale.value = withSpring(1, SPRING);
                  }}
                  style={[
                    styles.action,
                    !action.run && styles.actionMuted,
                    busy && styles.actionMuted,
                    buttonStyle,
                  ]}>
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.onAccent} />
                  ) : (
                    <>
                      <Ionicons
                        name={action.icon}
                        size={18}
                        color={colors.onAccent}
                      />
                      <Text style={styles.actionText}>{action.label}</Text>
                    </>
                  )}
                </AnimatedPressable>
              ) : null}
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent posts</Text>
              <Text style={styles.sectionMeta}>{profile.posts.length}</Text>
            </View>

            {profile.posts.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={colors.textSecondary}
                />
                <Text style={styles.emptyText}>
                  No posts yet. Check back after their next win.
                </Text>
              </View>
            ) : (
              profile.posts.map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  liked={likedPostIds.includes(post.id)}
                  reposted={repostedPostIds.includes(post.id)}
                  onToggleLike={toggleLike}
                  onRepost={repost}
                />
              ))
            )}
          </>
        ) : null}
      </ScrollView>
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
  headerTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  loader: {
    marginTop: spacing.xxl,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenPadding,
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
  hero: {
    alignItems: 'center',
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.lg,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  avatarRing: {
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.accentLight,
    backgroundColor: colors.surface,
  },
  name: {
    marginTop: spacing.md,
    fontSize: fontSizes.xl,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  username: {
    marginTop: 2,
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.accentPrimary,
  },
  bio: {
    marginTop: spacing.md,
    fontSize: fontSizes.sm,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  stat: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: colors.border,
  },
  statValue: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statLabel: {
    marginTop: 1,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    color: colors.textSecondary,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 48,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  actionMuted: {
    backgroundColor: colors.accentLight,
  },
  actionText: {
    fontSize: fontSizes.sm,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  sectionMeta: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenPadding,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  emptyText: {
    flex: 1,
    fontSize: fontSizes.xs,
    lineHeight: 17,
    color: colors.textSecondary,
  },
});
