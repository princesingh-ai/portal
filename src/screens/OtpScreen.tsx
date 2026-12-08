import React, {useRef, useState} from 'react';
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
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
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

const OTP_LENGTH = 6;
const BOXES = Array.from({length: OTP_LENGTH});

export function OtpScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Otp'>) {
  const insets = useSafeAreaInsets();
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<TextInput>(null);
  const shakeX = useSharedValue(0);

  const pendingEmail = useAuthStore(state => state.pendingEmail);
  const busy = useAuthStore(state => state.busy);
  const error = useAuthStore(state => state.error);
  const verifyOtp = useAuthStore(state => state.verifyOtp);
  const requestOtp = useAuthStore(state => state.requestOtp);
  const changeEmail = useAuthStore(state => state.changeEmail);
  const clearError = useAuthStore(state => state.clearError);

  const canVerify = otp.length === OTP_LENGTH && !busy;

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{translateX: shakeX.value}],
  }));

  const shake = () => {
    shakeX.value = withSequence(
      withTiming(-12, {duration: 55}),
      withTiming(12, {duration: 55}),
      withTiming(-9, {duration: 55}),
      withTiming(9, {duration: 55}),
      withTiming(0, {duration: 55}),
    );
  };

  const handleChange = (value: string) => {
    setOtp(value.replace(/\D/g, '').slice(0, OTP_LENGTH));
    setNotice(null);
    if (error) {
      clearError();
    }
  };

  const handleVerify = async () => {
    if (!canVerify) {
      return;
    }
    const ok = await verifyOtp(otp);
    if (!ok) {
      shake();
      setOtp('');
      inputRef.current?.focus();
    }
  };

  const handleResend = async () => {
    if (!pendingEmail || busy) {
      return;
    }
    if (await requestOtp(pendingEmail)) {
      setNotice('A new code is on its way.');
    }
  };

  const handleChangeEmail = () => {
    changeEmail();
    navigation.goBack();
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
              paddingTop: insets.top + spacing.md,
              paddingBottom: insets.bottom + spacing.xl,
            },
          ]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change email address"
            hitSlop={spacing.md}
            onPress={handleChangeEmail}
            style={({pressed}) => [styles.back, pressed && styles.pressed]}>
            <Ionicons
              name="chevron-back"
              size={24}
              color={colors.textPrimary}
            />
          </Pressable>

          <View style={styles.body}>
            <View style={styles.badge}>
              <Ionicons
                name="mail-unread-outline"
                size={26}
                color={colors.accentPrimary}
              />
            </View>

            <Text style={styles.title}>Check your inbox</Text>
            <Text style={styles.subtitle}>
              We sent a six-digit code to{' '}
              <Text style={styles.email}>{pendingEmail ?? 'your email'}</Text>
            </Text>

            <View style={styles.inputWrap}>
              <Animated.View style={[styles.boxes, shakeStyle]}>
                {BOXES.map((_, index) => {
                  const digit = otp[index];
                  const active =
                    focused &&
                    (index === otp.length ||
                      (otp.length === OTP_LENGTH && index === OTP_LENGTH - 1));
                  return (
                    <View
                      key={index}
                      style={[
                        styles.box,
                        active && styles.boxActive,
                        error ? styles.boxError : null,
                      ]}>
                      <Text style={styles.boxText}>{digit ?? ''}</Text>
                    </View>
                  );
                })}
              </Animated.View>

              <TextInput
                ref={inputRef}
                value={otp}
                onChangeText={handleChange}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSubmitEditing={handleVerify}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                autoFocus
                caretHidden
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                returnKeyType="done"
                style={styles.hiddenInput}
                accessibilityLabel="Six-digit code"
              />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Verify code"
              accessibilityState={{disabled: !canVerify}}
              disabled={!canVerify}
              onPress={handleVerify}
              style={({pressed}) => [
                styles.button,
                !canVerify && styles.buttonDisabled,
                pressed && canVerify && styles.pressed,
              ]}>
              {busy ? (
                <ActivityIndicator color={colors.onAccent} />
              ) : (
                <Text style={styles.buttonText}>Verify</Text>
              )}
            </Pressable>

            <View style={styles.resendRow}>
              <Text style={styles.resendLabel}>Didn't get it?</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Resend code"
                hitSlop={spacing.sm}
                onPress={handleResend}>
                <Text style={styles.resendAction}>Resend code</Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.footnote}>
            Dev build: the code also appears in your backend terminal.
          </Text>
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
    ...layout.fill,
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
  body: {
    flex: 1,
    justifyContent: 'center',
  },
  badge: {
    width: 60,
    height: 60,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  title: {
    marginTop: spacing.lg,
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.sm,
    fontSize: fontSizes.md,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  email: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  inputWrap: {
    marginTop: spacing.xl,
  },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  box: {
    flex: 1,
    height: 64,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  boxActive: {
    borderColor: colors.accentPrimary,
    backgroundColor: colors.surfaceHighlight,
  },
  boxError: {
    borderColor: colors.danger,
  },
  boxText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },
  error: {
    marginTop: spacing.sm,
    fontSize: fontSizes.sm,
    color: colors.danger,
  },
  notice: {
    marginTop: spacing.sm,
    fontSize: fontSizes.sm,
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  button: {
    height: 54,
    marginTop: spacing.lg,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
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
    opacity: 0.7,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.lg,
  },
  resendLabel: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  resendAction: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.accentPrimary,
  },
  footnote: {
    fontSize: fontSizes.xs,
    textAlign: 'center',
    color: colors.textSecondary,
  },
});
