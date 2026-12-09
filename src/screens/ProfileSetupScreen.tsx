import React, {useCallback, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {launchImageLibrary} from 'react-native-image-picker';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Avatar} from '../components/Avatar';
import {uploadMedia} from '../services/api';
import {useAuthStore} from '../store/useAuthStore';
import {useSocialStore} from '../store/useSocialStore';
import {colors, layout, radii, spacing, type} from '../theme';

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

type ProfileSetupScreenProps = {
  onDone: () => void;
};

export function ProfileSetupScreen({onDone}: ProfileSetupScreenProps) {
  const insets = useSafeAreaInsets();
  const cachedUser = useAuthStore(state => state.user);
  const updateProfile = useSocialStore(state => state.updateProfile);
  const error = useSocialStore(state => state.error);

  const [name, setName] = useState(cachedUser?.name ?? '');
  const [username, setUsername] = useState(cachedUser?.username ?? '');
  const [bio, setBio] = useState(cachedUser?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(cachedUser?.avatarUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handle = username.trim().replace(/^@/, '').toLowerCase();
  const validHandle = USERNAME_RE.test(handle);
  const canFinish = validHandle && !saving && !uploading;

  const pickAvatar = useCallback(async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.8,
      maxWidth: 1200,
      maxHeight: 1200,
    });
    const asset = result.assets?.[0];
    if (!asset?.uri) {
      return;
    }
    setUploading(true);
    try {
      setAvatarUrl(
        await uploadMedia(
          asset.uri,
          asset.fileName ?? `avatar-${Date.now()}.jpg`,
          asset.type ?? 'image/jpeg',
        ),
      );
    } catch {
      // Keep the form usable; the user can retry or skip the photo.
    } finally {
      setUploading(false);
    }
  }, []);

  const finish = useCallback(async () => {
    if (!canFinish) {
      return;
    }
    setSaving(true);
    const ok = await updateProfile({
      name: name.trim(),
      username: handle,
      bio: bio.trim(),
      ...(avatarUrl ? {avatarUrl} : {}),
    });
    setSaving(false);
    if (ok) {
      onDone();
    }
  }, [avatarUrl, bio, canFinish, handle, name, onDone, updateProfile]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.xl,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.kicker}>ONE LAST THING</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip profile setup"
            hitSlop={spacing.sm}
            onPress={onDone}
            style={({pressed}) => pressed && styles.pressed}>
            <Text style={styles.skip}>Skip for now</Text>
          </Pressable>
        </View>

        <Animated.View entering={FadeInDown.duration(320)}>
          <Text style={styles.title}>Make it{'\n'}yours.</Text>
          <Text style={styles.subtitle}>
            Friends find you by name and @handle. You can change both later.
          </Text>
        </Animated.View>

        <View style={styles.photoRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add a profile photo"
            onPress={pickAvatar}
            disabled={uploading}
            style={({pressed}) => [
              styles.photoButton,
              pressed && styles.pressed,
            ]}>
            <View style={styles.photoRing}>
              <Avatar name={name || 'You'} url={avatarUrl} size={84} />
              <View style={styles.photoBadge}>
                {uploading ? (
                  <ActivityIndicator size="small" color={colors.onAccent} />
                ) : (
                  <Ionicons name="camera" size={16} color={colors.onAccent} />
                )}
              </View>
            </View>
            <View style={styles.photoCopy}>
              <Text style={styles.photoTitle}>Add a real photo</Text>
              <Text style={styles.photoHint}>
                Faces build trust. A clear, warm shot works best.
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="words"
            maxLength={60}
            style={styles.input}
            accessibilityLabel="Name"
          />

          <Text style={[styles.label, styles.labelSpaced]}>Username</Text>
          <View style={styles.handleRow}>
            <Text style={styles.at}>@</Text>
            <TextInput
              value={username}
              onChangeText={value => setUsername(value.toLowerCase())}
              placeholder="your_handle"
              placeholderTextColor={colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              style={styles.handleInput}
              accessibilityLabel="Username"
            />
          </View>
          <Text style={styles.hint}>3-20 letters, numbers or underscores.</Text>

          <Text style={[styles.label, styles.labelSpaced]}>Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="What are you building?"
            placeholderTextColor={colors.textSecondary}
            multiline
            maxLength={160}
            style={[styles.input, styles.bioInput]}
            accessibilityLabel="Bio"
          />
          <Text style={styles.counter}>{bio.length}/160</Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Finish profile setup"
          accessibilityState={{disabled: !canFinish}}
          disabled={!canFinish}
          onPress={finish}
          style={({pressed}) => [
            styles.finish,
            !canFinish && styles.finishDisabled,
            pressed && canFinish && styles.pressed,
          ]}>
          {saving ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Text style={styles.finishText}>Finish</Text>
              <Ionicons name="checkmark" size={20} color={colors.onAccent} />
            </>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: colors.accentPrimary,
  },
  skip: {
    fontSize: type.sm,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  title: {
    marginTop: spacing.lg,
    fontSize: 46,
    lineHeight: 48,
    fontWeight: '900',
    letterSpacing: -2,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.md,
    maxWidth: 330,
    fontSize: type.md,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  photoRow: {
    marginTop: spacing.xl,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.accentLight,
    backgroundColor: colors.surface,
  },
  photoRing: {
    padding: 3,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.accentPrimary,
  },
  photoBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
    backgroundColor: colors.accentPrimary,
  },
  photoCopy: {
    flex: 1,
  },
  photoTitle: {
    fontSize: type.md,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  photoHint: {
    marginTop: 3,
    fontSize: type.xs,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  card: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  label: {
    fontSize: type.xs,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  labelSpaced: {
    marginTop: spacing.lg,
  },
  input: {
    height: 50,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    fontSize: type.md,
    color: colors.textPrimary,
  },
  bioInput: {
    height: 100,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  handleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  at: {
    fontSize: type.md,
    fontWeight: '800',
    color: colors.accentPrimary,
  },
  handleInput: {
    flex: 1,
    height: '100%',
    marginLeft: 2,
    paddingVertical: 0,
    fontSize: type.md,
    color: colors.textPrimary,
  },
  hint: {
    marginTop: spacing.sm,
    fontSize: type.xs,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  counter: {
    marginTop: spacing.xs,
    fontSize: type.xs,
    textAlign: 'right',
    color: colors.textSecondary,
  },
  error: {
    marginTop: spacing.md,
    fontSize: type.sm,
    color: colors.danger,
  },
  finish: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 62,
    marginTop: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  finishDisabled: {
    opacity: 0.45,
  },
  finishText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.7,
  },
});
