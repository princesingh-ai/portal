import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  FadeInDown,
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const insets = useSafeAreaInsets();
  const {width, height} = useWindowDimensions();
  const [email, setEmail] = useState('');
  const [launching, setLaunching] = useState(false);

  const busy = useAuthStore(state => state.busy);
  const error = useAuthStore(state => state.error);
  const requestOtp = useAuthStore(state => state.requestOtp);
  const clearError = useAuthStore(state => state.clearError);

  const trimmed = email.trim();
  const validEmail = EMAIL_RE.test(trimmed);
  const canSend = validEmail && !busy && !launching;

  const focusProgress = useSharedValue(0);
  const armed = useSharedValue(0);
  const buttonScale = useSharedValue(1);
  const planeX = useSharedValue(0);
  const planeY = useSharedValue(0);
  const planeRotate = useSharedValue(0);
  const planeScale = useSharedValue(1);
  const planeOpacity = useSharedValue(1);

  useEffect(() => {
    armed.value = withSpring(validEmail ? 1 : 0, {
      damping: 14,
      stiffness: 180,
    });
    if (validEmail) {
      buttonScale.value = withSequence(
        withSpring(1.05, {damping: 9, stiffness: 220}),
        withSpring(1, {damping: 12, stiffness: 200}),
      );
    }
  }, [armed, buttonScale, validEmail]);

  // Returning from the OTP screen must restore the plane tucked in the input.
  useEffect(
    () =>
      navigation.addListener('focus', () => {
        setLaunching(false);
        planeX.value = 0;
        planeY.value = 0;
        planeRotate.value = 0;
        planeScale.value = 1;
        planeOpacity.value = 1;
      }),
    [navigation, planeOpacity, planeRotate, planeScale, planeX, planeY],
  );

  const inputStyle = useAnimatedStyle(() => ({
    borderColor: error
      ? colors.danger
      : interpolateColor(
          focusProgress.value,
          [0, 1],
          ['rgba(214, 90, 42, 0)', colors.accentPrimary],
        ),
    transform: [{scale: 1 + focusProgress.value * 0.012}],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      armed.value,
      [0, 1],
      [colors.accentLight, colors.accentPrimary],
    ),
    opacity: 0.5 + armed.value * 0.5,
    transform: [{scale: buttonScale.value}],
  }));

  const planeStyle = useAnimatedStyle(() => ({
    opacity: planeOpacity.value,
    transform: [
      {translateX: planeX.value},
      {translateY: planeY.value},
      {rotate: `${planeRotate.value}deg`},
      {scale: planeScale.value},
    ],
  }));

  const handleChange = (value: string) => {
    setEmail(value);
    if (error) {
      clearError();
    }
  };

  const launchPlane = () => {
    planeX.value = 0;
    planeY.value = 0;
    planeRotate.value = 0;
    planeScale.value = 1;
    planeOpacity.value = 1;

    planeX.value = withTiming(width, {duration: 720});
    planeY.value = withTiming(-height * 0.6, {duration: 720});
    planeRotate.value = withTiming(-38, {duration: 720});
    planeScale.value = withTiming(1.7, {duration: 720});
    planeOpacity.value = withSequence(
      withTiming(1, {duration: 460}),
      withTiming(0, {duration: 260}),
    );
  };

  const handleSend = async () => {
    if (!canSend) {
      return;
    }
    if (await requestOtp(trimmed.toLowerCase())) {
      setLaunching(true);
      launchPlane();
      setTimeout(() => navigation.navigate('Otp'), 640);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.watermark}>PROJECTILE</Text>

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
            <View style={styles.brandDot} />
            <Text style={styles.kicker}>PROJECTILE</Text>
          </View>

          <Animated.View entering={FadeInDown.duration(420)}>
            <Text style={styles.title}>Ready to{'\n'}launch?</Text>
            <Text style={styles.subtitle}>
              Drop your email. No passwords, just vibes.
            </Text>

            <Text style={styles.label}>Email address</Text>
            <Animated.View style={[styles.inputRow, inputStyle]}>
              <Animated.View
                pointerEvents="none"
                style={[styles.inputIcon, planeStyle]}>
                <Ionicons
                  name="paper-plane"
                  size={22}
                  color={colors.accentPrimary}
                />
              </Animated.View>
              <TextInput
                value={email}
                onChangeText={handleChange}
                onSubmitEditing={handleSend}
                onFocus={() => {
                  focusProgress.value = withTiming(1, {duration: 180});
                }}
                onBlur={() => {
                  focusProgress.value = withTiming(0, {duration: 180});
                }}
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
            </Animated.View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Send code"
              accessibilityState={{disabled: !canSend}}
              disabled={!canSend}
              onPress={handleSend}
              onPressIn={() => {
                buttonScale.value = withSpring(0.95, {
                  damping: 15,
                  stiffness: 400,
                });
              }}
              onPressOut={() => {
                buttonScale.value = withSpring(1, {
                  damping: 12,
                  stiffness: 220,
                });
              }}
              style={[styles.button, buttonStyle]}>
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
            </AnimatedPressable>
          </Animated.View>

          {__DEV__ ? (
            <Text style={styles.demo}>
              Dev: <Text style={styles.demoStrong}>demo@prabodh.app</Text> · the
              code prints in your backend terminal.
            </Text>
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
  watermark: {
    position: 'absolute',
    top: 150,
    left: -42,
    fontSize: 88,
    fontWeight: '900',
    letterSpacing: 3,
    color: colors.accentLight,
    opacity: 0.1,
    transform: [{rotate: '-16deg'}],
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
  },
  kicker: {
    fontSize: fontSizes.xs,
    fontWeight: '800',
    letterSpacing: 3.2,
    color: colors.textPrimary,
  },
  title: {
    marginTop: spacing.xxl,
    fontSize: 52,
    lineHeight: 54,
    fontWeight: '900',
    letterSpacing: -2.2,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.lg,
    maxWidth: 320,
    fontSize: fontSizes.lg,
    lineHeight: 26,
    color: colors.textSecondary,
  },
  label: {
    marginTop: spacing.xxl,
    marginBottom: spacing.sm,
    marginLeft: spacing.md,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 64,
    paddingHorizontal: spacing.lg + 2,
    borderRadius: radii.pill,
    borderWidth: 2,
    backgroundColor: colors.surfaceHighlight,
  },
  inputIcon: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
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
    height: 64,
    marginTop: spacing.xl,
    borderRadius: radii.pill,
    shadowColor: colors.accentPrimary,
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: {width: 0, height: 10},
    elevation: 6,
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.onAccent,
  },
  demo: {
    marginTop: spacing.xxl,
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
