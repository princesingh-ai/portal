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

const formatPhone = (phone: string) => {
  const digits = phone.replace(/^91/, '');
  return digits.replace(/^(\d{5})(\d{5})$/, '$1 $2');
};

export function OtpScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Otp'>) {
  const insets = useSafeAreaInsets();
  const [otp, setOtp] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const pendingPhone = useAuthStore(state => state.pendingPhone);
  const busy = useAuthStore(state => state.busy);
  const error = useAuthStore(state => state.error);
  const verifyOtp = useAuthStore(state => state.verifyOtp);
  const requestOtp = useAuthStore(state => state.requestOtp);
  const changePhone = useAuthStore(state => state.changePhone);
  const clearError = useAuthStore(state => state.clearError);

  const canVerify = otp.length === 6 && !busy;

  const handleChange = (value: string) => {
    setOtp(value.replace(/\D/g, '').slice(0, 6));
    setNotice(null);
    if (error) {
      clearError();
    }
  };

  const handleVerify = async () => {
    if (!canVerify) {
      return;
    }
    await verifyOtp(otp);
  };

  const handleResend = async () => {
    if (!pendingPhone || busy) {
      return;
    }
    if (await requestOtp(pendingPhone)) {
      setNotice('A new code is on its way.');
    }
  };

  const handleChangeNumber = () => {
    changePhone();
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
            accessibilityLabel="Change phone number"
            hitSlop={spacing.md}
            onPress={handleChangeNumber}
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
                name="chatbubble-ellipses-outline"
                size={26}
                color={colors.accentPrimary}
              />
            </View>

            <Text style={styles.title}>Enter the code</Text>
            <Text style={styles.subtitle}>
              We sent a six-digit code to{' '}
              <Text style={styles.phone}>
                +91 {formatPhone(pendingPhone ?? '')}
              </Text>
            </Text>

            <View style={styles.inputWrap}>
              <TextInput
                value={otp}
                onChangeText={handleChange}
                onSubmitEditing={handleVerify}
                placeholder="000000"
                placeholderTextColor={colors.border}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                returnKeyType="done"
                style={styles.input}
                accessibilityLabel="One-time code"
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
  phone: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  inputWrap: {
    marginTop: spacing.xl,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  input: {
    height: 68,
    paddingHorizontal: spacing.md,
    paddingVertical: 0,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: 10,
    textAlign: 'center',
    color: colors.textPrimary,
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
