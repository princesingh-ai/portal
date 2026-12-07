import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {HubHeader} from '../components/HubHeader';
import {PostCard} from '../components/PostCard';
import {StreakGrid} from '../components/StreakGrid';
import {useHubStore} from '../store/useHubStore';
import {colors, layout, radii, spacing, type} from '../theme';
import type {Post} from '../types';

const keyExtractor = (post: Post) => post.id;

export function HubScreen() {
  const insets = useSafeAreaInsets();
  const posts = useHubStore(state => state.posts);
  const streakData = useHubStore(state => state.streakData);
  const loadingFeed = useHubStore(state => state.loadingFeed);
  const error = useHubStore(state => state.error);
  const fetchFeed = useHubStore(state => state.fetchFeed);
  const fetchStreaks = useHubStore(state => state.fetchStreaks);
  const refresh = useHubStore(state => state.refresh);

  const [refreshing, setRefreshing] = useState(false);
  const likedPostIds = useHubStore(state => state.likedPostIds);
  const toggleLike = useHubStore(state => state.toggleLike);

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

  const renderItem = useCallback(
    ({item}: {item: Post}) => (
      <PostCard
        post={item}
        liked={likedPostIds.includes(item.id)}
        onToggleLike={toggleLike}
      />
    ),
    [likedPostIds, toggleLike],
  );

  const header = (
    <View>
      <HubHeader />
      <StreakGrid data={streakData} />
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
        extraData={likedPostIds}
        ListHeaderComponent={header}
        estimatedItemSize={230}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        progressViewOffset={insets.top}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{paddingBottom: 100 + insets.bottom}}
        ListEmptyComponent={
          <View style={styles.empty}>
            {loadingFeed ? (
              <ActivityIndicator color={colors.accentPrimary} />
            ) : (
              <Text style={styles.emptyText}>
                {error ? 'The feed is taking a break.' : 'No posts yet.'}
              </Text>
            )}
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
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyText: {
    fontSize: type.sm,
    color: colors.textSecondary,
  },
});
