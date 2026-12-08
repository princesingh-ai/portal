import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {FadeIn, FadeInDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import type {AuthStackParamList} from '../navigation/types';
import {colors, layout, radii, spacing, type} from '../theme';

export function WelcomeScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Welcome'>) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <View style={styles.glow} pointerEvents="none" />
      <Animated.View entering={FadeIn.duration(600)} style={styles.copy}>
        <Text style={styles.logo}>👋 Projectile</Text>
        <Text style={styles.tagline}>
          The campus network for people who ship.
        </Text>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(220).duration(420)}
        style={[styles.footer, {paddingBottom: insets.bottom + spacing.xl}]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Get started"
          onPress={() => navigation.navigate('Email')}
          style={({pressed}) => [styles.cta, pressed && styles.ctaPressed]}>
          <Text style={styles.ctaText}>🚀 Get started</Text>
          <Ionicons
            name="arrow-forward"
            size={20}
            color={colors.terracottaDeep}
          />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.terracottaDeep,
  },
  glow: {
    position: 'absolute',
    top: -120,
    right: -120,
    width: 340,
    height: 340,
    borderRadius: radii.pill,
    backgroundColor: colors.accentPrimary,
    opacity: 0.55,
  },
  copy: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  logo: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '900',
    letterSpacing: -1.6,
    color: colors.onAccent,
  },
  tagline: {
    marginTop: spacing.md,
    maxWidth: 300,
    fontSize: type.lg,
    lineHeight: 26,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.78)',
  },
  footer: {
    paddingHorizontal: spacing.xl,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 68,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    backgroundColor: colors.onAccent,
  },
  ctaPressed: {
    opacity: 0.86,
    transform: [{scale: 0.99}],
  },
  ctaText: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.2,
    color: colors.terracottaDeep,
  },
});
