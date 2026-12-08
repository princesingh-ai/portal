import React, {useEffect, useRef, useState} from 'react';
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
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import type {AuthStackParamList} from '../navigation/types';
import {useAuthStore} from '../store/useAuthStore';
import {colors, layout, radii, spacing, type as fontSizes} from '../theme';

const OTP_LENGTH = 6;
const BOXES = Array.from({length: OTP_LENGTH});
const RESEND_SECONDS = 30;

type OtpBoxProps = {
  digit?: string;
  active: boolean;
  hasError: boolean;
};

function OtpBox({digit, active, hasError}: OtpBoxProps) {
  const focus = useSharedValue(0);
  const digitScale = useSharedValue(1);

  useEffect(() => {
    focus.value = withSpring(active ? 1 : 0, {
      damping: 13,
      stiffness: 220,
    });
  }, [active, focus]);

  useEffect(() => {
    if (!digit) {
      digitScale.value = 1;
      return;
    }
    digitScale.value = withSequence(
      withTiming(0.4, {duration: 60}),
      withSpring(1, {damping: 7, stiffness: 260}),
    );
  }, [digit, digitScale]);

  const boxStyle = useAnimatedStyle(() => ({
    transform: [{scale: 1 + focus.value * 0.05}],
    borderColor: interpolateColor(
      focus.value,
      [0, 1],
      [hasError ? colors.danger : colors.border, colors.accentPrimary],
    ),
  }));

  const digitStyle = useAnimatedStyle(() => ({
    transform: [{scale: digitScale.value}],
  }));

  return (
    <Animated.View style={[styles.box, boxStyle]}>
      <Animated.Text style={[styles.boxText, digitStyle]}>
        {digit ?? ''}
      </Animated.Text>
    </Animated.View>
  );
}

export function OtpScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Otp'>) {
  const insets = useSafeAreaInsets();
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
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

  useEffect(() => {
    if (resendIn === 0) {
      return;
    }
    const id = setTimeout(() => setResendIn(seconds => seconds - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{translateX: shakeX.value}],
  }));

  const shake = () => {
    shakeX.value = withSequence(
      withTiming(-20, {duration: 45}),
      withTiming(20, {duration: 45}),
      withTiming(-16, {duration: 45}),
      withTiming(16, {duration: 45}),
      withTiming(-10, {duration: 45}),
      withTiming(10, {duration: 45}),
      withTiming(0, {duration: 45}),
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
    if (!pendingEmail || busy || resendIn > 0) {
      return;
    }
    if (await requestOtp(pendingEmail)) {
      setNotice('A new code is on its way.');
      setResendIn(RESEND_SECONDS);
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
            <Text style={styles.kicker}>ONE LAST STEP</Text>
            <Text style={styles.title}>Check your{'\n'}inbox.</Text>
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
                    <OtpBox
                      key={index}
                      digit={digit}
                      active={active}
                      hasError={Boolean(error)}
                    />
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
              {resendIn > 0 ? (
                <Text style={styles.timer}>
                  Resend code in 0:{String(resendIn).padStart(2, '0')}
                </Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Resend code"
                  disabled={busy}
                  onPress={handleResend}>
                  <Text style={styles.resendAction}>Resend code</Text>
                </Pressable>
              )}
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
  kicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 46,
    lineHeight: 48,
    fontWeight: '900',
    letterSpacing: -2,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.md,
    maxWidth: 330,
    fontSize: fontSizes.md,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  email: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  inputWrap: {
    marginTop: spacing.xxl,
  },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  box: {
    flex: 1,
    height: 74,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHighlight,
  },
  boxText: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },
  error: {
    marginTop: spacing.md,
    fontSize: fontSizes.sm,
    textAlign: 'center',
    color: colors.danger,
  },
  notice: {
    marginTop: spacing.md,
    fontSize: fontSizes.sm,
    textAlign: 'center',
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  button: {
    height: 62,
    marginTop: spacing.xl,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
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
  pressed: {
    opacity: 0.7,
  },
  resendRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  timer: {
    fontSize: fontSizes.sm,
    fontVariant: ['tabular-nums'],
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
