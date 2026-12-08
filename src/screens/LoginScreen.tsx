import React, {useState} from 'react';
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
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import type {AuthStackParamList} from '../navigation/types';
import {useAuthStore} from '../store/useAuthStore';
import {
  colors,
  layout,
  radii,
  shadow,
  spacing,
  type as fontSizes,
} from '../theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');

  const busy = useAuthStore(state => state.busy);
  const error = useAuthStore(state => state.error);
  const requestOtp = useAuthStore(state => state.requestOtp);
  const clearError = useAuthStore(state => state.clearError);

  const trimmed = email.trim();
  const canSend = EMAIL_RE.test(trimmed) && !busy;

  const handleChange = (value: string) => {
    setEmail(value);
    if (error) {
      clearError();
    }
  };

  const handleSend = async () => {
    if (!canSend) {
      return;
    }
    if (await requestOtp(trimmed.toLowerCase())) {
      navigation.navigate('Otp');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />

      <KeyboardAvoidingView
        style={layout.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + spacing.xxl,
              paddingBottom: insets.bottom + spacing.xl,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Ionicons name="paper-plane" size={22} color={colors.onAccent} />
            </View>
            <Text style={styles.kicker}>PROJECTILE</Text>
          </View>

          <Animated.View entering={FadeInDown.duration(420)}>
            <Text style={styles.title}>Good to see{'\n'}you again.</Text>
            <Text style={styles.subtitle}>
              No passwords, no phone numbers. Drop your email and we'll send a
              six-digit code.
            </Text>

            <View style={styles.card}>
              <Text style={styles.label}>Email address</Text>
              <View
                style={[styles.inputRow, error ? styles.inputRowError : null]}>
                <View style={styles.iconCircle}>
                  <Ionicons
                    name="mail-outline"
                    size={19}
                    color={colors.accentPrimary}
                  />
                </View>
                <TextInput
                  value={email}
                  onChangeText={handleChange}
                  onSubmitEditing={handleSend}
                  placeholder="you@college.edu"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="go"
                  style={styles.input}
                  accessibilityLabel="Email address"
                />
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send code"
                accessibilityState={{disabled: !canSend}}
                disabled={!canSend}
                onPress={handleSend}
                style={({pressed}) => [
                  styles.button,
                  !canSend && styles.buttonDisabled,
                  pressed && canSend && styles.pressed,
                ]}>
                {busy ? (
                  <ActivityIndicator color={colors.onAccent} />
                ) : (
                  <>
                    <Text style={styles.buttonText}>Send my code</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color={colors.onAccent}
                    />
                  </>
                )}
              </Pressable>
            </View>

            <View style={styles.perks}>
              <View style={styles.perk}>
                <Ionicons
                  name="flash-outline"
                  size={14}
                  color={colors.accentPrimary}
                />
                <Text style={styles.perkText}>Takes 30 seconds</Text>
              </View>
              <View style={styles.perk}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={14}
                  color={colors.accentPrimary}
                />
                <Text style={styles.perkText}>No password to forget</Text>
              </View>
            </View>
          </Animated.View>

          {__DEV__ ? (
            <View style={styles.demo}>
              <Ionicons
                name="sparkles-outline"
                size={15}
                color={colors.accentPrimary}
              />
              <Text style={styles.demoText}>
                Demo login:{' '}
                <Text style={styles.demoStrong}>demo@prabodh.app</Text>
                {'\n'}The code prints in the backend terminal.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  glowTop: {
    position: 'absolute',
    top: -110,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: colors.surfaceHighlight,
  },
  glowBottom: {
    position: 'absolute',
    bottom: -140,
    left: -90,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.goldSoft,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  brandMark: {
    width: 48,
    height: 48,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
    ...shadow.card,
  },
  kicker: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 3.2,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: spacing.xl,
    fontSize: fontSizes.xxl,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.md,
    maxWidth: 320,
    fontSize: fontSizes.md,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  card: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  label: {
    marginBottom: spacing.sm,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 60,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceHighlight,
  },
  inputRowError: {
    borderColor: colors.danger,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontSize: fontSizes.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  error: {
    marginTop: spacing.sm,
    fontSize: fontSizes.sm,
    color: colors.danger,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 54,
    marginTop: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    letterSpacing: 0.3,
    color: colors.onAccent,
  },
  pressed: {
    opacity: 0.82,
  },
  perks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  perkText: {
    fontSize: fontSizes.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  demo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  demoText: {
    flex: 1,
    fontSize: fontSizes.xs,
    lineHeight: 17,
    color: colors.textPrimary,
  },
  demoStrong: {
    fontWeight: '800',
    color: colors.accentPrimary,
  },
});
