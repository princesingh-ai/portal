import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {SlideInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import {CreatePostModal} from '../components/CreatePostModal';
import {HubHeader} from '../components/HubHeader';
import {PostCard} from '../components/PostCard';
import {StreakGrid} from '../components/StreakGrid';
import {useAuthStore} from '../store/useAuthStore';
import {useHubStore} from '../store/useHubStore';
import {colors, layout, radii, shadow, spacing, type} from '../theme';
import type {Post} from '../types';
import type {RootStackParamList} from '../navigation/types';

const keyExtractor = (post: Post) => post.id;

export function HubScreen() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAuthStore(state => state.user);
  const posts = useHubStore(state => state.posts);
  const streakData = useHubStore(state => state.streakData);
  const loadingFeed = useHubStore(state => state.loadingFeed);
  const justCreatedId = useHubStore(state => state.justCreatedId);
  const error = useHubStore(state => state.error);
  const fetchFeed = useHubStore(state => state.fetchFeed);
  const fetchStreaks = useHubStore(state => state.fetchStreaks);
  const refresh = useHubStore(state => state.refresh);
  const createPost = useHubStore(state => state.createPost);

  const [refreshing, setRefreshing] = useState(false);
  const [composing, setComposing] = useState(false);
  const likedPostIds = useHubStore(state => state.likedPostIds);
  const repostedPostIds = useHubStore(state => state.repostedPostIds);
  const toggleLike = useHubStore(state => state.toggleLike);
  const repost = useHubStore(state => state.repost);

  useEffect(() => {
    fetchFeed();
    fetchStreaks();
  }, [fetchFeed, fetchStreaks]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const handleCreate = useCallback(
    async (content: string, imageUrl?: string) => {
      const ok = await createPost(content, imageUrl);
      if (ok) {
        setComposing(false);
      }
      return ok;
    },
    [createPost],
  );

  const openProfile = useCallback(
    (authorId: string) =>
      navigation.navigate('UserProfile', {userId: authorId}),
    [navigation],
  );

  const renderItem = useCallback(
    ({item}: {item: Post}) => (
      <Animated.View
        entering={
          item.id === justCreatedId
            ? SlideInDown.springify().damping(18).stiffness(180)
            : undefined
        }>
        <PostCard
          post={item}
          liked={likedPostIds.includes(item.id)}
          reposted={repostedPostIds.includes(item.id)}
          onToggleLike={toggleLike}
          onRepost={repost}
          onPressAuthor={openProfile}
        />
      </Animated.View>
    ),
    [
      justCreatedId,
      likedPostIds,
      openProfile,
      repost,
      repostedPostIds,
      toggleLike,
    ],
  );

  const displayName = user?.name?.trim() || 'Projectile member';
  const extraData = useMemo(
    () => ({likedPostIds, repostedPostIds}),
    [likedPostIds, repostedPostIds],
  );

  const header = (
    <View>
      <HubHeader />
      <StreakGrid data={streakData} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create a post"
        onPress={() => setComposing(true)}
        style={({pressed}) => [
          styles.composer,
          pressed && styles.composerPressed,
        ]}>
        <Avatar name={displayName} url={user?.avatarUrl} size={36} />
        <Text numberOfLines={1} style={styles.composerText}>
          What's on your mind?
        </Text>
        <View style={styles.composerAdd}>
          <Ionicons name="add" size={20} color={colors.onAccent} />
        </View>
      </Pressable>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>The feed</Text>
        <Text style={styles.sectionSubtitle}>What your circle is building</Text>
      </View>
      {error ? (
        <View style={styles.errorBar}>
          <Text numberOfLines={2} style={styles.errorText}>
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading the feed"
            onPress={handleRefresh}>
            <Text style={styles.retry}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={styles.root}>
      <FlashList
        data={posts}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        extraData={extraData}
        ListHeaderComponent={header}
        estimatedItemSize={260}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        progressViewOffset={insets.top}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{paddingBottom: 100 + insets.bottom}}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loadingFeed ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : error ? (
              <Text style={styles.emptyText}>The feed is taking a break.</Text>
            ) : (
              <>
                <View style={styles.emptyIcon}>
                  <Ionicons
                    name="rocket-outline"
                    size={28}
                    color={colors.accentPrimary}
                  />
                </View>
                <Text style={styles.emptyTitle}>Your journey starts here.</Text>
                <Text style={styles.emptyText}>
                  Make your first post and tell the circle what you're building.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create your first post"
                  onPress={() => setComposing(true)}
                  style={({pressed}) => [
                    styles.emptyAction,
                    pressed && styles.composerPressed,
                  ]}>
                  <Text style={styles.emptyActionText}>
                    Make your first post
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={16}
                    color={colors.onAccent}
                  />
                </Pressable>
              </>
            )}
          </View>
        }
      />

      <CreatePostModal
        visible={composing}
        onClose={() => setComposing(false)}
        onSubmit={handleCreate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.xl,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  composerPressed: {
    opacity: 0.75,
  },
  composerText: {
    flex: 1,
    fontSize: type.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  composerAdd: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  section: {
    marginBottom: spacing.md,
    paddingHorizontal: layout.screenPadding,
  },
  sectionTitle: {
    fontSize: type.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  sectionSubtitle: {
    marginTop: 2,
    fontSize: type.sm,
    color: colors.textSecondary,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  errorText: {
    flex: 1,
    fontSize: type.xs,
    color: colors.danger,
  },
  retry: {
    fontSize: type.xs,
    fontWeight: '800',
    color: colors.accentPrimary,
  },
  empty: {
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xxl,
    alignItems: 'center',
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
    fontSize: type.lg,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: type.sm,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  emptyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    height: 44,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  emptyActionText: {
    fontSize: type.sm,
    fontWeight: '800',
    color: colors.onAccent,
  },
});
