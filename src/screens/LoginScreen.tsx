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

export function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');

  const busy = useAuthStore(state => state.busy);
  const error = useAuthStore(state => state.error);
  const requestOtp = useAuthStore(state => state.requestOtp);
  const clearError = useAuthStore(state => state.clearError);

  const digits = phone.replace(/\D/g, '');
  const canSend = digits.length === 10 && !busy;

  const handleChange = (value: string) => {
    setPhone(value.replace(/\D/g, '').slice(0, 10));
    if (error) {
      clearError();
    }
  };

  const handleSend = async () => {
    if (!canSend) {
      return;
    }
    if (await requestOtp(`91${digits}`)) {
      navigation.navigate('Otp');
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.glow} />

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
          <View style={styles.brandMark}>
            <Ionicons name="paper-plane" size={24} color={colors.onAccent} />
          </View>
          <Text style={styles.kicker}>PROJECTILE</Text>

          <Text style={styles.title}>Hey, welcome{'\n'}back.</Text>
          <Text style={styles.subtitle}>
            Enter your mobile number and we'll text you a six-digit code.
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>Mobile number</Text>
            <View style={styles.inputRow}>
              <Text style={styles.prefix}>+91</Text>
              <View style={styles.divider} />
              <TextInput
                value={phone}
                onChangeText={handleChange}
                onSubmitEditing={handleSend}
                placeholder="98765 43210"
                placeholderTextColor={colors.textSecondary}
                keyboardType="number-pad"
                maxLength={10}
                returnKeyType="done"
                style={styles.input}
                accessibilityLabel="Mobile number"
              />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send OTP"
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
                <Text style={styles.buttonText}>Send OTP</Text>
              )}
            </Pressable>
          </View>

          <Text style={styles.footnote}>
            We only use this number to verify your account.
          </Text>

          {__DEV__ ? (
            <View style={styles.demo}>
              <Text style={styles.demoText}>
                Demo login: 99999 99999 · the code prints in the backend
                terminal.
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
  glow: {
    position: 'absolute',
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.surfaceHighlight,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    justifyContent: 'center',
  },
  brandMark: {
    width: 56,
    height: 56,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentPrimary,
    ...shadow.card,
  },
  kicker: {
    marginTop: spacing.lg,
    fontSize: fontSizes.xs,
    fontWeight: '700',
    letterSpacing: 3,
    color: colors.accentPrimary,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: fontSizes.xxl,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: spacing.md,
    maxWidth: 300,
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
    height: 56,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  prefix: {
    fontSize: fontSizes.md,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  divider: {
    width: 1,
    height: 22,
    marginHorizontal: spacing.md,
    backgroundColor: colors.border,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontSize: fontSizes.lg,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.textPrimary,
  },
  error: {
    marginTop: spacing.sm,
    fontSize: fontSizes.sm,
    color: colors.danger,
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
    opacity: 0.8,
  },
  footnote: {
    marginTop: spacing.xl,
    fontSize: fontSizes.xs,
    textAlign: 'center',
    color: colors.textSecondary,
  },
  demo: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceHighlight,
  },
  demoText: {
    fontSize: fontSizes.xs,
    lineHeight: 17,
    textAlign: 'center',
    color: colors.textPrimary,
  },
});
