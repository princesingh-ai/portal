import React, {useState} from 'react';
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
import FastImage from 'react-native-fast-image';
import {launchImageLibrary} from 'react-native-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {SlideInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {uploadMedia} from '../services/api';
import {useAuthStore} from '../store/useAuthStore';
import {colors, layout, radii, spacing, type} from '../theme';
import {Avatar} from './Avatar';

const MAX_LENGTH = 500;

type PickedImage = {
  uri: string;
  fileName?: string;
  type?: string;
};

type CreatePostModalProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (content: string, imageUrl?: string) => Promise<boolean>;
};

export function CreatePostModal({
  visible,
  onClose,
  onSubmit,
}: CreatePostModalProps) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);
  const displayName = user?.name?.trim() || 'Projectile member';
  const [content, setContent] = useState('');
  const [image, setImage] = useState<PickedImage | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = content.trim();
  const canPost = (trimmed.length > 0 || Boolean(image)) && !submitting;

  const reset = () => {
    setContent('');
    setImage(null);
    setError(null);
  };

  const close = () => {
    if (submitting) {
      return;
    }
    reset();
    onClose();
  };

  const pickPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.8,
      maxWidth: 1600,
      maxHeight: 1600,
    });
    const asset = result.assets?.[0];
    if (asset?.uri) {
      setImage({
        uri: asset.uri,
        fileName: asset.fileName ?? undefined,
        type: asset.type ?? undefined,
      });
      setError(null);
    }
  };

  const handlePost = async () => {
    if (!canPost) {
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      let imageUrl: string | undefined;
      if (image) {
        imageUrl = await uploadMedia(
          image.uri,
          image.fileName ?? `post-${Date.now()}.jpg`,
          image.type ?? 'image/jpeg',
        );
      }
      const ok = await onSubmit(trimmed, imageUrl);
      if (ok) {
        reset();
        onClose();
      } else {
        setError(
          "Couldn't post just now. Check your connection and try again.",
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not upload the photo.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}>
      {visible ? (
        <Animated.View
          entering={SlideInDown.duration(280)}
          style={styles.sheet}>
          <KeyboardAvoidingView
            style={layout.fill}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View
              style={[
                styles.content,
                {
                  paddingTop: insets.top + spacing.md,
                  paddingBottom: insets.bottom + spacing.lg,
                },
              ]}>
              <View style={styles.header}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close new post"
                  hitSlop={spacing.sm}
                  onPress={close}
                  style={({pressed}) => [
                    styles.close,
                    pressed && styles.pressed,
                  ]}>
                  <Ionicons name="close" size={23} color={colors.textPrimary} />
                </Pressable>
                <Text style={styles.headerTitle}>New post</Text>
                <View style={styles.headerSpacer} />
              </View>

              <Text style={styles.title}>What's on{'\n'}your mind?</Text>

              <View style={styles.authorRow}>
                <Avatar name={displayName} url={user?.avatarUrl} size={40} />
                <View>
                  <Text style={styles.authorName}>{displayName}</Text>
                  <Text style={styles.authorMeta}>Sharing with the circle</Text>
                </View>
              </View>

              <TextInput
                value={content}
                onChangeText={value => {
                  setContent(value);
                  if (error) {
                    setError(null);
                  }
                }}
                placeholder="Share a win, a blocker, or a wild idea..."
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
                multiline
                autoFocus={!image}
                maxLength={MAX_LENGTH}
                textAlignVertical="top"
                accessibilityLabel="Post content"
              />

              {image ? (
                <View style={styles.previewWrap}>
                  <FastImage
                    source={{uri: image.uri}}
                    style={styles.preview}
                    resizeMode="cover"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove photo"
                    hitSlop={spacing.sm}
                    onPress={() => setImage(null)}
                    style={styles.removePhoto}>
                    <Ionicons name="close" size={16} color={colors.onAccent} />
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.footerRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add a photo"
                  onPress={pickPhoto}
                  disabled={submitting}
                  style={({pressed}) => [
                    styles.attach,
                    pressed && styles.pressed,
                  ]}>
                  <Ionicons
                    name="image-outline"
                    size={17}
                    color={colors.accentPrimary}
                  />
                  <Text style={styles.attachText}>
                    {image ? 'Change photo' : 'Add photo'}
                  </Text>
                </Pressable>
                <Text style={styles.count}>
                  {content.length}/{MAX_LENGTH}
                </Text>
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Publish post"
                accessibilityState={{disabled: !canPost}}
                disabled={!canPost}
                onPress={handlePost}
                style={({pressed}) => [
                  styles.postButton,
                  !canPost && styles.postButtonDisabled,
                  pressed && canPost && styles.pressed,
                ]}>
                {submitting ? (
                  <ActivityIndicator color={colors.onAccent} />
                ) : (
                  <>
                    <Text style={styles.postText}>Post to the feed</Text>
                    <Ionicons
                      name="paper-plane"
                      size={18}
                      color={colors.onAccent}
                    />
                  </>
                )}
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: layout.screenPadding,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: {
    width: 40,
    height: 40,
    marginLeft: -spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: type.sm,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  headerSpacer: {
    width: 32,
  },
  title: {
    marginTop: spacing.xl,
    fontSize: 42,
    lineHeight: 44,
    fontWeight: '900',
    letterSpacing: -1.8,
    color: colors.textPrimary,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  authorName: {
    fontSize: type.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  authorMeta: {
    marginTop: 1,
    fontSize: type.xs,
    color: colors.textSecondary,
  },
  input: {
    flex: 1,
    marginTop: spacing.lg,
    padding: spacing.lg,
    minHeight: 140,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surfaceHighlight,
    fontSize: type.lg,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  previewWrap: {
    marginTop: spacing.md,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: 180,
    backgroundColor: colors.surfaceHighlight,
  },
  removePhoto: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(42, 33, 29, 0.62)',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  attach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceHighlight,
  },
  attachText: {
    fontSize: type.xs,
    fontWeight: '700',
    color: colors.accentPrimary,
  },
  count: {
    fontSize: type.xs,
    fontVariant: ['tabular-nums'],
    color: colors.textSecondary,
  },
  error: {
    marginTop: spacing.sm,
    fontSize: type.sm,
    color: colors.danger,
  },
  postButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 60,
    marginTop: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  postButtonDisabled: {
    opacity: 0.4,
  },
  postText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.7,
  },
});
