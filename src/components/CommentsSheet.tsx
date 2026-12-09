import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {FlashList} from '@shopify/flash-list';
import {BlurView} from '@react-native-community/blur';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {SlideInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {createComment, getComments} from '../services/api';
import {colors, layout, radii, shadow, spacing, type} from '../theme';
import type {PostComment} from '../types';
import {formatChatTime} from '../utils/time';
import {Avatar} from './Avatar';

type CommentsSheetProps = {
  postId: string;
  visible: boolean;
  onClose: () => void;
  onCommentAdded?: () => void;
};

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

export function CommentsSheet({
  postId,
  visible,
  onClose,
  onCommentAdded,
}: CommentsSheetProps) {
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);

    getComments(postId)
      .then(rows => {
        if (active) {
          setComments(rows);
          setLoading(false);
        }
      })
      .catch(err => {
        if (active) {
          setError(messageOf(err));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [postId, visible]);

  const send = useCallback(async () => {
    const body = draft.trim();
    if (!body || sending) {
      return;
    }
    setSending(true);
    setDraft('');
    try {
      const comment = await createComment(postId, body);
      setComments(current => [...current, comment]);
      setError(null);
      onCommentAdded?.();
    } catch (err) {
      // Never lose what the user typed.
      setDraft(body);
      setError(messageOf(err));
    } finally {
      setSending(false);
    }
  }, [draft, onCommentAdded, postId, sending]);

  const renderItem = useCallback(
    ({item}: {item: PostComment}) => (
      <View style={styles.comment}>
        <Avatar name={item.authorName} url={item.author.avatarUrl} size={34} />
        <View style={styles.commentBody}>
          <View style={styles.commentHead}>
            <Text numberOfLines={1} style={styles.commentName}>
              {item.authorName}
            </Text>
            <Text style={styles.commentTime}>
              {formatChatTime(new Date(item.createdAt).getTime())}
            </Text>
          </View>
          <Text style={styles.commentText}>{item.content}</Text>
        </View>
      </View>
    ),
    [],
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      {visible ? (
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close comments"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            entering={SlideInDown.duration(240)}
            style={[styles.sheet, {paddingBottom: insets.bottom + spacing.sm}]}>
            <BlurView
              style={StyleSheet.absoluteFill}
              blurType="light"
              blurAmount={30}
              reducedTransparencyFallbackColor={colors.background}
            />
            <View style={[StyleSheet.absoluteFill, styles.sheetTint]} />
            <View style={styles.handle} />
            <View style={styles.header}>
              <Text style={styles.title}>Comments</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close comments"
                hitSlop={spacing.sm}
                onPress={onClose}>
                <Ionicons name="close" size={22} color={colors.textPrimary} />
              </Pressable>
            </View>

            <FlashList
              data={comments}
              renderItem={renderItem}
              keyExtractor={item => item.id}
              estimatedItemSize={72}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              ListEmptyComponent={
                <View style={styles.empty}>
                  {loading ? (
                    <ActivityIndicator color={colors.accentPrimary} />
                  ) : (
                    <Text style={styles.emptyText}>
                      No comments yet. Start the thread.
                    </Text>
                  )}
                </View>
              }
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.composer}>
              <TextInput
                value={draft}
                onChangeText={value => {
                  setDraft(value);
                  if (error) {
                    setError(null);
                  }
                }}
                placeholder="Add a comment..."
                placeholderTextColor={colors.textSecondary}
                maxLength={500}
                returnKeyType="send"
                onSubmitEditing={send}
                style={styles.input}
                accessibilityLabel="Comment"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Post comment"
                disabled={!draft.trim() || sending}
                onPress={send}
                style={({pressed}) => [
                  styles.send,
                  (!draft.trim() || sending) && styles.sendDisabled,
                  pressed && styles.pressed,
                ]}>
                {sending ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Ionicons name="arrow-up" size={18} color={colors.onAccent} />
                )}
              </Pressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...layout.fill,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(42, 33, 29, 0.35)',
  },
  sheet: {
    height: '76%',
    paddingTop: spacing.sm,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    backgroundColor: colors.background,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderColor: colors.glassBorder,
  },
  sheetTint: {
    backgroundColor: 'rgba(249, 247, 243, 0.72)',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.screenPadding,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: type.lg,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  list: {
    paddingHorizontal: layout.screenPadding,
    paddingBottom: spacing.sm,
  },
  comment: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  commentBody: {
    flex: 1,
  },
  commentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  commentName: {
    flexShrink: 1,
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  commentTime: {
    fontSize: type.xs,
    color: colors.textSecondary,
  },
  commentText: {
    marginTop: 2,
    fontSize: type.sm,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  empty: {
    paddingTop: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: type.sm,
    color: colors.textSecondary,
  },
  error: {
    marginHorizontal: layout.screenPadding,
    marginBottom: spacing.xs,
    fontSize: type.xs,
    color: colors.danger,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    ...shadow.composer,
  },
  input: {
    flex: 1,
    paddingVertical: spacing.sm,
    fontSize: type.sm,
    color: colors.textPrimary,
  },
  send: {
    width: 38,
    height: 38,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
  },
  sendDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
});
