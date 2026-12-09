import React, {useCallback, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import FastImage from 'react-native-fast-image';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import {StreakGrid} from '../components/StreakGrid';
import type {RootStackParamList} from '../navigation/types';
import {getMe} from '../services/api';
import {useAuthStore} from '../store/useAuthStore';
import {useHubStore} from '../store/useHubStore';
import {useSocialStore} from '../store/useSocialStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';
import type {Post, Profile} from '../types';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

function PostTile({post}: {post: Post}) {
  return (
    <View style={styles.tile}>
      {post.imageUrl ? (
        <FastImage
          source={{uri: post.imageUrl, priority: 'normal'}}
          style={styles.tileImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.tileTextWrap}>
          <View style={styles.tileBadge}>
            <Text style={styles.tileBadgeText}>
              {post.type === 'MILESTONE' ? 'MILESTONE' : 'NOTE'}
            </Text>
          </View>
          <Text numberOfLines={5} style={styles.tileContent}>
            {post.content}
          </Text>
        </View>
      )}
    </View>
  );
}

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const cachedUser = useAuthStore(state => state.user);
  const signOut = useAuthStore(state => state.signOut);
  const pendingRequests = useSocialStore(state => state.pendingRequests);
  const fetchRequests = useSocialStore(state => state.fetchRequests);
  const streakData = useHubStore(state => state.streakData);
  const fetchStreaks = useHubStore(state => state.fetchStreaks);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      setProfile(await getMe());
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      fetchRequests();
      fetchStreaks();
    }, [fetchRequests, fetchStreaks, load]),
  );

  const scale = useSharedValue(1);
  const signOutStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const displayName =
    profile?.user.name?.trim() ||
    cachedUser?.name?.trim() ||
    'Projectile member';
  const email = profile?.user.email ?? cachedUser?.email ?? '';
  const username = profile?.user.username ?? cachedUser?.username ?? null;
  const bio = profile?.user.bio ?? cachedUser?.bio ?? null;
  const avatarUrl = profile?.user.avatarUrl ?? cachedUser?.avatarUrl;
  const streak = profile?.currentStreak ?? 0;
  const level = Math.max(1, Math.floor(streak / 3) + 1);
  const posts = profile?.posts ?? [];

  const stats = useMemo(
    () => [
      {
        icon: 'flame' as IconName,
        label: 'day streak',
        value: streak,
        tint: colors.accentPrimary,
        iconStyle: styles.statIconWarm,
      },
      {
        icon: 'document-text-outline' as IconName,
        label: 'total posts',
        value: profile?.totalPosts ?? 0,
        tint: colors.textPrimary,
        iconStyle: styles.statIconPosts,
      },
      {
        icon: 'ribbon-outline' as IconName,
        label: 'badges',
        value: profile?.badges.length ?? 0,
        tint: colors.gold,
        iconStyle: styles.statIconActions,
      },
    ],
    [profile?.badges.length, profile?.totalPosts, streak],
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.md,
          paddingBottom: insets.bottom + layout.dockHeight + spacing.xxl,
        },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          tintColor={colors.accentPrimary}
        />
      }>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.kicker}>YOUR SPACE</Text>
          <Text style={styles.title}>Profile</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Friend requests"
            onPress={() => navigation.navigate('Requests')}
            style={({pressed}) => [
              styles.iconButton,
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name="notifications-outline"
              size={21}
              color={colors.textPrimary}
            />
            {pendingRequests.length > 0 ? (
              <View style={styles.iconDot} />
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={() => navigation.navigate('EditProfile')}
            style={({pressed}) => [
              styles.editButton,
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name="create-outline"
              size={17}
              color={colors.accentPrimary}
            />
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroBlob} pointerEvents="none" />
        <View style={styles.heroTape}>
          <Text style={styles.heroTapeText}>THE MAIN CHARACTER</Text>
        </View>

        <View style={styles.heroTop}>
          <View style={styles.heroCopy}>
            <Text numberOfLines={2} style={styles.name}>
              {displayName}
            </Text>
            {username ? (
              <Text numberOfLines={1} style={styles.username}>
                @{username}
              </Text>
            ) : null}
            <View style={styles.emailRow}>
              <Ionicons
                name="mail-outline"
                size={13}
                color="rgba(255,255,255,0.6)"
              />
              <Text numberOfLines={1} style={styles.email}>
                {email}
              </Text>
            </View>
          </View>

          <View style={styles.avatarRing}>
            <Avatar name={displayName} url={avatarUrl} size={82} />
            <View style={styles.levelPill}>
              <Text style={styles.levelText}>LVL {level}</Text>
            </View>
          </View>
        </View>

        {bio ? <Text style={styles.bio}>{bio}</Text> : null}

        <View style={styles.heroFooter}>
          <View style={styles.memberBadge}>
            <Ionicons
              name={profile?.team ? 'people-outline' : 'rocket-outline'}
              size={13}
              color={colors.terracottaDeep}
            />
            <Text style={styles.memberBadgeText}>
              {profile?.team ?? 'Solo Founder'}
            </Text>
          </View>
          <Text style={styles.heroStreak}>
            {streak > 0 ? `🔥 ${streak}-day streak` : 'Start your first streak'}
          </Text>
        </View>
      </View>

      {loading && !profile ? (
        <ActivityIndicator style={styles.loader} color={colors.accentPrimary} />
      ) : null}

      {error ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading profile"
          onPress={() => load()}
          style={styles.errorBar}>
          <Text numberOfLines={2} style={styles.errorText}>
            {error}
          </Text>
          <Text style={styles.retry}>Retry</Text>
        </Pressable>
      ) : null}

      <View style={styles.statsRow}>
        {stats.map(stat => (
          <View key={stat.label} style={styles.statCard}>
            <View style={[styles.statIcon, stat.iconStyle]}>
              <Ionicons name={stat.icon} size={17} color={stat.tint} />
            </View>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      <StreakGrid data={streakData} />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Your posts</Text>
        <Text style={styles.sectionMeta}>{posts.length} recent</Text>
      </View>

      {posts.length > 0 ? (
        <View style={styles.grid}>
          {posts.map(post => (
            <PostTile key={post.id} post={post} />
          ))}
        </View>
      ) : (
        <View style={styles.emptyPosts}>
          <Ionicons
            name="images-outline"
            size={20}
            color={colors.textSecondary}
          />
          <Text style={styles.emptyPostsText}>
            Post a win or a photo and it lands here.
          </Text>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Badges</Text>
        <Text style={styles.sectionMeta}>
          {profile?.badges.length ?? 0} earned
        </Text>
      </View>

      {profile?.badges.length ? (
        <View style={styles.badgeWrap}>
          {profile.badges.map(badge => (
            <View key={badge.id} style={styles.badge}>
              <Ionicons name="ribbon-outline" size={15} color={colors.gold} />
              <Text style={styles.badgeText}>{badge.label}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyBadges}>
          <Ionicons
            name="ribbon-outline"
            size={18}
            color={colors.textSecondary}
          />
          <Text style={styles.emptyBadgesText}>
            Post and keep your streak alive to earn badges.
          </Text>
        </View>
      )}

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel="Sign out"
        onPress={signOut}
        onPressIn={() => {
          scale.value = withSpring(0.97, {damping: 14, stiffness: 260});
        }}
        onPressOut={() => {
          scale.value = withSpring(1, {damping: 14, stiffness: 220});
        }}
        style={[styles.signOut, signOutStyle]}>
        <Ionicons name="log-out-outline" size={19} color={colors.danger} />
        <Text style={styles.signOutText}>Sign out</Text>
      </AnimatedPressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: layout.screenPadding,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  iconDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accentPrimary,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  editText: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    color: colors.accentPrimary,
  },
  pressed: {
    opacity: 0.6,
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
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  hero: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.terracottaDeep,
    overflow: 'hidden',
    ...shadow.card,
  },
  heroBlob: {
    position: 'absolute',
    top: -70,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
    opacity: 0.55,
  },
  heroTape: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: colors.accentLight,
    transform: [{rotate: '-2deg'}],
  },
  heroTapeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
    color: colors.terracottaDeep,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  heroCopy: {
    flex: 1,
  },
  name: {
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
    letterSpacing: -1.4,
    color: colors.onAccent,
  },
  username: {
    marginTop: 4,
    fontSize: fontSizes.sm,
    fontWeight: '800',
    color: colors.accentLight,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.sm,
  },
  email: {
    maxWidth: 190,
    fontSize: fontSizes.xs,
    color: 'rgba(255,255,255,0.6)',
  },
  avatarRing: {
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.accentLight,
    backgroundColor: colors.surface,
  },
  levelPill: {
    position: 'absolute',
    bottom: -8,
    alignSelf: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  levelText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: colors.onAccent,
  },
  bio: {
    marginTop: spacing.lg,
    fontSize: fontSizes.sm,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.78)',
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.accentLight,
  },
  memberBadgeText: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 0.3,
    color: colors.terracottaDeep,
  },
  heroStreak: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.72)',
  },
  loader: {
    marginTop: spacing.lg,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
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
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statIconWarm: {
    backgroundColor: colors.surfaceHighlight,
  },
  statIconPosts: {
    backgroundColor: colors.iconCircle,
  },
  statIconActions: {
    backgroundColor: colors.goldSoft,
  },
  statValue: {
    marginTop: spacing.sm,
    fontSize: fontSizes.xl,
    fontWeight: '800',
    letterSpacing: -0.5,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tile: {
    width: '48%',
    height: 160,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileTextWrap: {
    flex: 1,
    padding: spacing.md,
    backgroundColor: colors.surfaceHighlight,
  },
  tileBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: colors.accentPrimary,
  },
  tileBadgeText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: colors.onAccent,
  },
  tileContent: {
    marginTop: spacing.sm,
    fontSize: fontSizes.sm,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  emptyPosts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  emptyPostsText: {
    flex: 1,
    fontSize: fontSizes.xs,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.goldSoft,
  },
  badgeText: {
    fontSize: fontSizes.xs,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  emptyBadgesText: {
    flex: 1,
    fontSize: fontSizes.xs,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 56,
    marginTop: spacing.xxl,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  signOutText: {
    fontSize: fontSizes.md,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.danger,
  },
});
