import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

import type {RootStackParamList} from '../navigation/types';
import {getMe} from '../services/api';
import {useAuthStore} from '../store/useAuthStore';
import {useSocialStore} from '../store/useSocialStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = {damping: 14, stiffness: 240};

export function EditProfileScreen({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'EditProfile'>) {
  const insets = useSafeAreaInsets();
  const cachedUser = useAuthStore(state => state.user);
  const updateProfile = useSocialStore(state => state.updateProfile);
  const error = useSocialStore(state => state.error);

  const [name, setName] = useState(cachedUser?.name ?? '');
  const [username, setUsername] = useState(cachedUser?.username ?? '');
  const [bio, setBio] = useState(cachedUser?.bio ?? '');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getMe()
      .then(({user}) => {
        if (!active) {
          return;
        }
        setName(user.name ?? '');
        setUsername(user.username ?? '');
        setBio(user.bio ?? '');
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const scale = useSharedValue(1);
  const saveStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const save = useCallback(async () => {
    setSaving(true);
    const ok = await updateProfile({
      name: name.trim(),
      username: username.trim().replace(/^@/, ''),
      bio: bio.trim(),
    });
    setSaving(false);
    if (ok) {
      navigation.goBack();
    }
  }, [bio, name, navigation, updateProfile, username]);

  return (
    <ScrollView
      style={styles.root}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + spacing.sm,
          paddingBottom: insets.bottom + spacing.xxl,
        },
      ]}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={spacing.sm}
          onPress={() => navigation.goBack()}
          style={({pressed}) => [styles.back, pressed && styles.pressed]}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Edit profile</Text>
        <View style={styles.back} />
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
        />

        <Text style={[styles.label, styles.labelSpaced]}>Username</Text>
        <View style={styles.usernameRow}>
          <Text style={styles.at}>@</Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="your_handle"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            style={styles.usernameInput}
          />
        </View>
        <Text style={styles.hint}>
          3-20 letters, numbers or underscores. This is how friends find you.
        </Text>

        <Text style={[styles.label, styles.labelSpaced]}>Bio</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          placeholder="What are you building?"
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={160}
          style={[styles.input, styles.bioInput]}
        />
        <Text style={styles.counter}>{bio.length}/160</Text>
      </View>

      {error ? (
        <View style={styles.errorBar}>
          <Text numberOfLines={2} style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : null}

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel="Save changes"
        accessibilityState={{disabled: saving || loading}}
        disabled={saving || loading}
        onPress={save}
        onPressIn={() => {
          scale.value = withSpring(0.97, SPRING);
        }}
        onPressOut={() => {
          scale.value = withSpring(1, SPRING);
        }}
        style={[
          styles.save,
          (saving || loading) && styles.saveDisabled,
          saveStyle,
        ]}>
        {saving ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Text style={styles.saveText}>Save changes</Text>
        )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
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
  card: {
    padding: spacing.lg,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  label: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  labelSpaced: {
    marginTop: spacing.lg,
  },
  input: {
    height: 48,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
  },
  bioInput: {
    height: 110,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  at: {
    fontSize: fontSizes.md,
    fontWeight: '800',
    color: colors.accentPrimary,
  },
  usernameInput: {
    flex: 1,
    height: '100%',
    marginLeft: 2,
    fontSize: fontSizes.md,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  hint: {
    marginTop: spacing.sm,
    fontSize: fontSizes.xs,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  counter: {
    marginTop: spacing.xs,
    fontSize: fontSizes.xs,
    textAlign: 'right',
    color: colors.textSecondary,
  },
  errorBar: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  errorText: {
    fontSize: fontSizes.xs,
    color: colors.danger,
  },
  save: {
    height: 54,
    marginTop: spacing.xl,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
    ...shadow.card,
  },
  saveDisabled: {
    opacity: 0.7,
  },
  saveText: {
    fontSize: fontSizes.md,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
});
