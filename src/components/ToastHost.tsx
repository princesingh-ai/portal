import React from 'react';
import {StyleSheet, Text} from 'react-native';
import Animated, {FadeInDown, FadeOutDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useToastStore} from '../store/useToastStore';
import {colors, radii, shadow, spacing, type} from '../theme';

/** Non-blocking feedback that never captures taps. */
export function ToastHost() {
  const message = useToastStore(state => state.message);
  const insets = useSafeAreaInsets();

  if (!message) {
    return null;
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(180)}
      exiting={FadeOutDown.duration(140)}
      pointerEvents="none"
      style={[styles.host, {bottom: insets.bottom + 96}]}>
      <Text numberOfLines={3} style={styles.text}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.xl,
    right: spacing.xl,
    alignItems: 'center',
  },
  text: {
    overflow: 'hidden',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.bubbleSender,
    fontSize: type.sm,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.onAccent,
    ...shadow.dock,
  },
});
