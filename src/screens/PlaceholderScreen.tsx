import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useRoute} from '@react-navigation/native';

import {colors, type as fontSizes, layout, spacing} from '../theme';

/**
 * Temporary stand-in so navigation and the glass dock can be reviewed on device.
 * shortcut: replaced by the real Home/Chats/Rooms/Profile screens in the next step.
 */
export function PlaceholderScreen() {
  const route = useRoute();

  return (
    <View style={styles.root}>
      <Text style={styles.title}>{route.name}</Text>
      <Text style={styles.caption}>Coming up next</Text>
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
});
