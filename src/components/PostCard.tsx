import React, {memo, useCallback, useState} from 'react';
import {Pressable, Share, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import FastImage from 'react-native-fast-image';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import {colors, layout, radii, shadow, spacing, type} from '../theme';
import {toast} from '../store/useToastStore';
import {useHubStore} from '../store/useHubStore';
import type {Post} from '../types';
import {formatChatTime} from '../utils/time';
import {Avatar} from './Avatar';
import {CommentsSheet} from './CommentsSheet';

type PostCardProps = {
  post: Post;
  liked: boolean;
  reposted: boolean;
  onToggleLike: (postId: string) => void;
  onRepost: (postId: string) => Promise<boolean>;
  /** When set, the avatar and name open the author's profile. */
  onPressAuthor?: (authorId: string) => void;
};

export const PostCard = memo(function PostCard({
  post,
  liked,
  reposted,
  onToggleLike,
  onRepost,
  onPressAuthor,
}: PostCardProps) {
  const heartScale = useSharedValue(1);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const incrementCommentCount = useHubStore(
    state => state.incrementCommentCount,
  );

  const heartStyle = useAnimatedStyle(() => ({
    transform: [{scale: heartScale.value}],
  }));

  const toggleLike = useCallback(() => {
    if (!liked) {
      heartScale.value = withSequence(
        withSpring(1.4, {damping: 8, stiffness: 280}),
        withSpring(1, {damping: 12, stiffness: 220}),
      );
    }
    onToggleLike(post.id);
  }, [heartScale, liked, onToggleLike, post.id]);

  const repost = useCallback(async () => {
    const ok = await onRepost(post.id);
    if (!ok) {
      toast('Could not repost. Check your connection.');
    }
  }, [onRepost, post.id]);

  const share = useCallback(() => {
    Share.share({
      message: `${post.content}\n\nShared from Projectile`,
    }).catch(() => {});
  }, [post.content]);

  const milestone = post.type === 'MILESTONE';
  const image = post.type === 'IMAGE';
  const timestamp = new Date(post.createdAt).getTime();
  const commentCount = post.commentCount ?? 0;
  const likeCount = post.likeCount ?? 0;
  const repostCount = (post.repostCount ?? 0) + (reposted ? 1 : 0);

  return (
    <View style={[styles.card, milestone && styles.milestoneCard]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole={onPressAuthor ? 'button' : undefined}
          accessibilityLabel={
            onPressAuthor ? `View ${post.authorName}'s profile` : undefined
          }
          disabled={!onPressAuthor}
          onPress={() => onPressAuthor?.(post.authorId)}
          style={styles.headerIdentity}>
          <Avatar
            name={post.authorName}
            url={post.author.avatarUrl}
            size={42}
          />

          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <Text numberOfLines={1} style={styles.name}>
                {post.authorName}
              </Text>
              <View style={styles.teamBadge}>
                <Text style={styles.teamText}>TEAM</Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {formatChatTime(timestamp)} · Projectile
            </Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Post options"
          hitSlop={spacing.sm}
          style={({pressed}) => pressed && styles.pressed}>
          <Ionicons
            name="ellipsis-horizontal"
            size={18}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>

      {milestone ? (
        <View style={styles.milestoneBanner}>
          <Text style={styles.milestoneText}>🚀 MILESTONE</Text>
        </View>
      ) : null}

      {post.content ? <Text style={styles.body}>{post.content}</Text> : null}

      {image ? (
        post.imageUrl ? (
          <FastImage
            source={{uri: post.imageUrl, priority: 'normal'}}
            style={styles.photo}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.media}>
            <View style={styles.mediaIcon}>
              <Ionicons
                name="image-outline"
                size={24}
                color={colors.accentPrimary}
              />
            </View>
            <Text style={styles.mediaLabel}>CAMPUS MOMENT</Text>
          </View>
        )
      ) : null}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Unlike post' : 'Like post'}
          accessibilityState={{selected: liked}}
          onPress={toggleLike}
          style={styles.action}>
          <Animated.View style={heartStyle}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={19}
              color={liked ? colors.danger : colors.textSecondary}
            />
          </Animated.View>
          <Text style={[styles.actionText, liked && styles.likedText]}>
            {likeCount > 0 ? likeCount : liked ? 'Liked' : 'Like'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Comment on post"
          onPress={() => setCommentsOpen(true)}
          style={({pressed}) => [styles.action, pressed && styles.pressed]}>
          <Ionicons
            name="chatbubble-outline"
            size={18}
            color={colors.textSecondary}
          />
          <Text style={styles.actionText}>
            {commentCount > 0 ? commentCount : 'Comment'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={reposted ? 'Reposted' : 'Repost'}
          accessibilityState={{selected: reposted}}
          onPress={repost}
          style={({pressed}) => [styles.action, pressed && styles.pressed]}>
          <Ionicons
            name="repeat"
            size={19}
            color={reposted ? colors.accentPrimary : colors.textSecondary}
          />
          <Text style={[styles.actionText, reposted && styles.repostedText]}>
            {repostCount > 0 ? repostCount : 'Repost'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share post"
          onPress={share}
          style={({pressed}) => [styles.action, pressed && styles.pressed]}>
          <Ionicons
            name="paper-plane-outline"
            size={18}
            color={colors.textSecondary}
          />
          <Text style={styles.actionText}>Share</Text>
        </Pressable>
      </View>

      <CommentsSheet
        postId={post.id}
        visible={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        onCommentAdded={() => incrementCommentCount(post.id)}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.md + 2,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
    ...shadow.composer,
  },
  milestoneCard: {
    borderColor: colors.accentLight,
    borderWidth: 1.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  identity: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    flexShrink: 1,
    fontSize: type.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  teamBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  teamText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: colors.accentPrimary,
  },
  meta: {
    marginTop: 2,
    fontSize: type.xs,
    color: colors.textSecondary,
  },
  milestoneBanner: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  milestoneText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.accentPrimary,
  },
  body: {
    marginTop: spacing.md,
    fontSize: type.md,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  media: {
    height: 150,
    marginTop: spacing.md,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceHighlight,
  },
  photo: {
    height: 230,
    marginTop: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  mediaIcon: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  mediaLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: type.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  likedText: {
    color: colors.danger,
  },
  repostedText: {
    color: colors.accentPrimary,
  },
  pressed: {
    opacity: 0.6,
  },
});
