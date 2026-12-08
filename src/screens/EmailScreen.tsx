import React, {useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import type {AuthStackParamList} from '../navigation/types';
import {useAuthStore} from '../store/useAuthStore';
import {colors, layout, radii, spacing, type as fontSizes} from '../theme';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EmailScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Email'>) {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [launching, setLaunching] = useState(false);

  const busy = useAuthStore(state => state.busy);
  const error = useAuthStore(state => state.error);
  const requestOtp = useAuthStore(state => state.requestOtp);
  const clearError = useAuthStore(state => state.clearError);

  const trimmed = email.trim();
  const validEmail = EMAIL_RE.test(trimmed);
  const canSend = validEmail && !busy && !launching;

  const focus = useSharedValue(0);
  const inputStyle = useAnimatedStyle(() => ({
    borderColor: error
      ? colors.danger
      : interpolateColor(
          focus.value,
          [0, 1],
          ['rgba(214, 90, 42, 0)', colors.accentPrimary],
        ),
  }));

  const handleSend = async () => {
    if (!canSend) {
      return;
    }
    setLaunching(true);
    if (await requestOtp(trimmed.toLowerCase())) {
      navigation.navigate('Otp');
    }
    setLaunching(false);
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={layout.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View
          style={[
            styles.content,
            {
              paddingTop: insets.top + spacing.sm,
              paddingBottom: insets.bottom + spacing.xl,
            },
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={spacing.md}
            onPress={() => navigation.goBack()}
            style={({pressed}) => [styles.back, pressed && styles.pressed]}>
            <Ionicons
              name="chevron-back"
              size={24}
              color={colors.textPrimary}
            />
          </Pressable>

          <View style={styles.body}>
            <Text style={styles.kicker}>YOUR EMAIL</Text>
            <Text style={styles.title}>
              Where should we{'\n'}send the code?
            </Text>
            <Text style={styles.subtitle}>
              No passwords. We'll email you a six-digit code.
            </Text>

            <Animated.View style={[styles.inputRow, inputStyle]}>
              <Ionicons
                name="mail-outline"
                size={20}
                color={colors.accentPrimary}
              />
              <TextInput
                value={email}
                onChangeText={value => {
                  setEmail(value);
                  if (error) {
                    clearError();
                  }
                }}
                onSubmitEditing={handleSend}
                onFocus={() => {
                  focus.value = withTiming(1, {duration: 160});
                }}
                onBlur={() => {
                  focus.value = withTiming(0, {duration: 160});
                }}
                placeholder="you@college.edu"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="go"
                autoFocus
                style={styles.input}
                accessibilityLabel="Email address"
              />
            </Animated.View>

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
                    size={19}
                    color={colors.onAccent}
                  />
                </>
              )}
            </Pressable>
          </View>

          {__DEV__ ? (
            <Text style={styles.demo}>
              Dev: <Text style={styles.demoStrong}>demo@prabodh.app</Text> · the
              code prints in your backend terminal.
            </Text>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: layout.screenPadding,
  },
  back: {
    width: 40,
    height: 40,
    marginLeft: -spacing.sm,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
  },
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 42,
    lineHeight: 46,
    fontWeight: '900',
    letterSpacing: -1.8,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.md,
    maxWidth: 320,
    fontSize: fontSizes.md,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 64,
    marginTop: spacing.xxl,
    paddingHorizontal: spacing.lg + 2,
    borderRadius: radii.pill,
    borderWidth: 2,
    backgroundColor: colors.surfaceHighlight,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontSize: fontSizes.lg,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  error: {
    marginTop: spacing.sm,
    marginLeft: spacing.md,
    fontSize: fontSizes.sm,
    color: colors.danger,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 62,
    marginTop: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
  demo: {
    fontSize: fontSizes.xs,
    lineHeight: 17,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  demoStrong: {
    fontWeight: '800',
    color: colors.accentPrimary,
  },
});
