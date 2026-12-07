import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useRoute} from '@react-navigation/native';

import {useAuthStore} from '../store/useAuthStore';
import {colors, type as fontSizes, layout, radii, spacing} from '../theme';

/**
 * Temporary stand-in so navigation and the glass dock can be reviewed on device.
 * shortcut: replaced by the real Home/Chats/Rooms/Profile screens in the next step.
 */
export function PlaceholderScreen() {
  const route = useRoute();
  const user = useAuthStore(state => state.user);
  const signOut = useAuthStore(state => state.signOut);

  return (
    <View style={styles.root}>
      <Text style={styles.title}>{route.name}</Text>
      <Text style={styles.caption}>Coming up next</Text>

      {route.name === 'Profile' && user ? (
        <View style={styles.account}>
          <Text style={styles.phone}>+{user.phoneNumber}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            onPress={signOut}
            style={({pressed}) => [styles.signOut, pressed && styles.pressed]}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...layout.fill,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.screenPadding,
  },
  title: {
    fontSize: fontSizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  caption: {
    marginTop: spacing.xs,
    fontSize: fontSizes.md,
    color: colors.textSecondary,
  },
  account: {
    marginTop: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  phone: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  signOut: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
  },
  signOutText: {
    fontSize: fontSizes.sm,
    fontWeight: '700',
    color: colors.danger,
  },
  pressed: {
    opacity: 0.6,
  },
});
